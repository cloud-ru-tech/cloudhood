import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import process from 'node:process';

const rootDir = resolve(process.cwd());
const requestedBrowsers = process.argv.slice(2);
const knownBrowsers = new Set(['chrome', 'firefox', 'safari']);
const browsers = requestedBrowsers.length ? requestedBrowsers : [...knownBrowsers];
const errors = [];

function readManifest(browser) {
  const manifestPath = resolve(rootDir, `build/${browser}/manifest.json`);

  if (!existsSync(manifestPath)) {
    const buildScript = browser === 'chrome' ? 'chromium' : browser;
    errors.push(`Missing build/${browser}/manifest.json. Run pnpm build:${buildScript} first.`);
    return null;
  }

  try {
    return JSON.parse(readFileSync(manifestPath, 'utf-8'));
  } catch (error) {
    errors.push(`Invalid build/${browser}/manifest.json: ${error.message}`);
    return null;
  }
}

function checkCommonBuild(browser, manifest) {
  const backgroundPath = resolve(rootDir, `build/${browser}/background.bundle.js`);
  const optionsPath = resolve(rootDir, `build/${browser}/options.html`);

  if (!existsSync(backgroundPath)) {
    errors.push(`Missing build/${browser}/background.bundle.js.`);
  }

  if (!existsSync(optionsPath)) {
    errors.push(`Missing build/${browser}/options.html.`);
  }

  if (manifest?.options_ui?.page !== 'options.html') {
    errors.push(`${browser} manifest must register options_ui.page as options.html.`);
  }

  if (manifest?.manifest_version !== 3) {
    errors.push(`${browser} manifest must use manifest_version 3.`);
  }

  if (!manifest?.name) {
    errors.push(`${browser} manifest must include name.`);
  }

  if (!manifest?.version) {
    errors.push(`${browser} manifest must include version.`);
  }
}

function checkChromeBuild() {
  const manifest = readManifest('chrome');
  checkCommonBuild('chrome', manifest);

  if (!manifest) {
    return;
  }

  if (manifest.background?.service_worker !== 'background.bundle.js') {
    errors.push('Chrome manifest must reference background.bundle.js in background.service_worker.');
  }

  if (manifest.browser_specific_settings) {
    errors.push('Chrome manifest must not include browser_specific_settings.');
  }
}

function checkFirefoxBuild() {
  const manifest = readManifest('firefox');
  checkCommonBuild('firefox', manifest);

  if (!manifest) {
    return;
  }

  const dataCollectionPermissions =
    manifest.browser_specific_settings?.gecko?.data_collection_permissions;

  if (!dataCollectionPermissions) {
    errors.push(
      'Missing browser_specific_settings.gecko.data_collection_permissions in Firefox manifest.'
    );
  } else if (
    !Array.isArray(dataCollectionPermissions.required) ||
    !dataCollectionPermissions.required.includes('none')
  ) {
    errors.push(
      'Firefox manifest must declare browser_specific_settings.gecko.data_collection_permissions.required with "none".'
    );
  }

  const expectedExtensionId = process.env.FIREFOX_EXTENSION_ID;
  const actualExtensionId = manifest.browser_specific_settings?.gecko?.id;

  if (expectedExtensionId && actualExtensionId !== expectedExtensionId) {
    errors.push(
      `Firefox extension ID mismatch: manifest has "${actualExtensionId ?? 'missing'}", expected "${expectedExtensionId}".`
    );
  }

  const backgroundScripts = manifest.background?.scripts;
  if (!Array.isArray(backgroundScripts) || !backgroundScripts.includes('background.bundle.js')) {
    errors.push('Firefox manifest must reference background.bundle.js in background.scripts.');
  }
}

// Follow the local URLs emitted by Vite, including lazy chunks and CSS font assets.
// This also runs on the macOS packaging runner without node_modules.
function checkSafariResources(manifest) {
  const root = resolve(rootDir, 'build/safari');
  const pending = new Set([
    'popup.html', 'options.html', 'background.bundle.js', 'img/paused-icon-38.png',
    ...Object.values(manifest.icons ?? {}), ...Object.values(manifest.action?.default_icon ?? {}),
  ]);
  if (!manifest.icons?.[128] || !manifest.action?.default_icon?.[38]) {
    errors.push('Missing Safari application or toolbar icon in manifest.');
  }

  for (const name of pending) {
    const path = resolve(root, name);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!path.startsWith(root + sep) || !stat?.isFile() || !stat.size) {
      errors.push(`Missing or empty Safari resource: ${name}`);
      continue;
    }
    if (!/\.(html|js|css)$/.test(name)) continue;
    const source = readFileSync(path, 'utf8');
    const base = new URL(name, 'https://extension.invalid/');
    function add(reference) {
      const url = new URL(reference, base);
      if (url.origin !== base.origin) {
        errors.push(`Non-local resource in ${name}`);
        return;
      }
      pending.add(decodeURIComponent(url.pathname.slice(1)));
    }
    if (name.endsWith('.html')) {
      const entry = name.replace('.html', '.bundle.js');
      const scripts = [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)];
      if (!scripts.some(([, src]) => new URL(src, base).pathname === '/' + entry)) {
        errors.push(`Missing ${entry} script in ${name}`);
      }
      for (const [, src] of scripts) add(src);
      for (const [, href] of source.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["']/gi)) add(href);
    } else if (name.endsWith('.js')) {
      for (const [, chunk] of source.matchAll(/["'](\.\.?\/[^"'\s]+\.chunk\.js)["']/g)) add(chunk);
    } else {
      for (const [, asset] of source.matchAll(/url\(\s*["']?([^)"'\s]+)["']?\s*\)/g)) {
        if (!asset.startsWith('data:') && !asset.startsWith('#')) add(asset);
      }
    }
  }
}

function checkSafariBuild() {
  const manifest = readManifest('safari');
  checkCommonBuild('safari', manifest);
  if (!manifest) return;

  checkSafariResources(manifest);
  if (!manifest.description || manifest.browser_specific_settings) {
    errors.push('Safari needs a description and a browser-neutral manifest.');
  }
  if (manifest.background?.persistent !== false || !manifest.background?.scripts?.includes('background.bundle.js')) {
    errors.push('Safari needs a nonpersistent background script.');
  }
  if (manifest.action?.default_popup !== 'popup.html' || !existsSync(resolve(rootDir, 'build/safari/popup.html'))) {
    errors.push('Missing Safari popup.');
  }
  if (!manifest.host_permissions?.includes('<all_urls>') ||
      !['storage', 'declarativeNetRequestWithHostAccess', 'tabs', 'cookies'].every(key => manifest.permissions?.includes(key))) {
    errors.push('Missing Safari extension permissions.');
  }
}

for (const browser of browsers) {
  if (!knownBrowsers.has(browser)) {
    errors.push(`Unknown browser "${browser}". Expected one of: chrome, firefox, safari.`);
    continue;
  }

  if (browser === 'chrome') {
    checkChromeBuild();
  } else if (browser === 'safari') {
    checkSafariBuild();
  } else {
    checkFirefoxBuild();
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

process.stdout.write(`Extension build checks OK: ${browsers.join(', ')}.\n`);
