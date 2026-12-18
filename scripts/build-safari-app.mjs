import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

if (process.platform !== 'darwin') throw new Error('The Safari app needs macOS and the Swift compiler.');

const { version } = JSON.parse(readFileSync('build/safari/manifest.json', 'utf8'));
const identity = process.env.SAFARI_SIGN_IDENTITY || '-';
const bundle = process.env.SAFARI_BUNDLE_ID || 'ru.cloud.cloudhood';
const testBuild = identity === '-';
const deployment = '14.0';
const run = (tool, ...args) => execFileSync(tool, args, { stdio: 'inherit' });
const work = mkdtempSync(resolve('build', 'safari-app-'));
const app = resolve('build/Cloudhood.app');
const extension = app + '/Contents/PlugIns/Cloudhood.appex';
const dmg = resolve(`build/Cloudhood-${version}${testBuild ? '-test' : ''}.dmg`);

function plist(path, value) {
  writeFileSync(path, JSON.stringify(value));
  run('plutil', '-convert', 'xml1', path);
}

function compile(path, source, properties, flags) {
  mkdirSync(path + '/Contents/MacOS', { recursive: true });
  mkdirSync(path + '/Contents/Resources', { recursive: true });
  plist(path + '/Contents/Info.plist', {
    CFBundleExecutable: 'Cloudhood',
    CFBundleName: 'Cloudhood',
    CFBundleDisplayName: 'Cloudhood',
    CFBundleInfoDictionaryVersion: '6.0',
    CFBundleShortVersionString: version,
    CFBundleVersion: version,
    LSMinimumSystemVersion: deployment,
    ...properties,
  });
  const binaries = ['arm64', 'x86_64'].map(arch => {
    const output = work + '/' + arch;
    run(
      'xcrun',
      'swiftc',
      '-O',
      '-parse-as-library',
      '-target',
      arch + '-apple-macosx' + deployment,
      ...flags,
      source,
      '-o',
      output,
    );
    return output;
  });
  run('xcrun', 'lipo', '-create', ...binaries, '-output', path + '/Contents/MacOS/Cloudhood');
}

function sign(path) {
  run(
    'codesign',
    '--force',
    '--sign',
    identity,
    '--options',
    'runtime',
    '--entitlements',
    work + '/sandbox.plist',
    ...(testBuild ? [] : ['--timestamp']),
    path,
  );
}

try {
  rmSync(app, { recursive: true, force: true });
  compile(
    app,
    'safari/Cloudhood.swift',
    {
      CFBundleIdentifier: bundle,
      CFBundlePackageType: 'APPL',
      CFBundleIconFile: 'Cloudhood.icns',
      CloudhoodTestBuild: testBuild,
      NSPrincipalClass: 'NSApplication',
    },
    [],
  );
  compile(
    extension,
    'safari/Handler.swift',
    {
      CFBundleIdentifier: bundle + '.Extension',
      CFBundlePackageType: 'XPC!',
      NSExtension: {
        NSExtensionPointIdentifier: 'com.apple.Safari.web-extension',
        NSExtensionPrincipalClass: 'CloudhoodHandler',
      },
    },
    ['-application-extension', '-Xlinker', '-e', '-Xlinker', '_NSExtensionMain'],
  );
  run(
    'rsync',
    '-a',
    '--exclude=*.map',
    '--exclude=.DS_Store',
    '--exclude=/src/',
    'build/safari/',
    extension + '/Contents/Resources/',
  );
  const icons = work + '/Cloudhood.iconset';
  mkdirSync(icons);
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const px = String(size * scale);
      run(
        'sips',
        '-z',
        px,
        px,
        'src/assets/img/main-icon-128.png',
        '--out',
        icons + '/icon_' + size + 'x' + size + (scale === 2 ? '@2x' : '') + '.png',
      );
    }
  }
  run('iconutil', '-c', 'icns', icons, '-o', app + '/Contents/Resources/Cloudhood.icns');
  plist(work + '/sandbox.plist', { 'com.apple.security.app-sandbox': true });
  sign(extension);
  sign(app);
  run('codesign', '--verify', '--deep', '--strict', app);
  mkdirSync(work + '/disk');
  symlinkSync('/Applications', work + '/disk/Applications');
  run('ditto', app, work + '/disk/Cloudhood.app');
  run('hdiutil', 'create', '-ov', '-volname', 'Cloudhood', '-srcfolder', work + '/disk', '-format', 'UDZO', dmg);
  if (!testBuild) run('codesign', '--sign', identity, '--timestamp', dmg);
  console.log(
    testBuild
      ? 'Ad hoc test build. Safari requires Allow unsigned extensions.'
      : 'Signed build. Notarization required.',
    dmg,
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
