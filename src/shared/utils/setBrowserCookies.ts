import browser from 'webextension-polyfill';

import type { Profile } from '#entities/request-profile/types';
import { BrowserStorageKey } from '#shared/constants';

import { validateCookie } from './cookies';

type Target = { url: string; name: string; value: string; path: string };
type ManagedCookie = { url: string; applied: browser.Cookies.Cookie; original: browser.Cookies.Cookie | null };

// Survive event-page suspension without writing site cookies to disk or debug exports.
const sessionKey = 'managedRequestCookiesV1';

function cookieTarget(filter: string) {
  // The URL parser accepts extra slashes and promotes the first path segment to a host.
  // Check for an explicit authority before normalizing bare domains and wildcard schemes.
  const target = filter.replace(/^(?:https?|\*):\/\//i, '');
  const [authority] = target.split(/[/?#]/, 1);
  if (!authority || authority.endsWith(':') || /[\s\\@]/.test(authority)) {
    throw new Error('A cookie filter needs a concrete host');
  }
  const url = new URL(`https://${target}`);
  if (url.hostname.includes('*')) {
    throw new Error('A cookie filter needs a concrete host');
  }
  // Match the default directory path of cookies.set, without turning a path wildcard into a host.
  const path = url.pathname.split('*')[0];
  const directory = path.slice(0, path.lastIndexOf('/')) || '/';
  // Cookies are shared across ports. Read over HTTPS to see Secure cookies even for HTTP filters.
  return { url: `https://${url.hostname}${directory}`, path: directory };
}

function key(url: string, name: string) {
  return JSON.stringify([url, name]);
}

function unchanged(current: browser.Cookies.Cookie | null, applied: browser.Cookies.Cookie) {
  return (
    current &&
    current.value === applied.value &&
    current.domain === applied.domain &&
    current.path === applied.path &&
    current.hostOnly === applied.hostOnly &&
    current.secure === applied.secure &&
    current.httpOnly === applied.httpOnly &&
    current.sameSite === applied.sameSite &&
    current.session === applied.session &&
    current.expirationDate === applied.expirationDate &&
    current.storeId === applied.storeId
  );
}

function attributes(cookie: browser.Cookies.Cookie) {
  return {
    path: cookie.path,
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
    sameSite: cookie.sameSite,
    storeId: cookie.storeId,
  };
}

export async function setBrowserCookies(result: Record<string, unknown>) {
  const targets = new Map<string, Target>();
  let failed = false;
  if (!result[BrowserStorageKey.IsPaused]) {
    const raw = result[BrowserStorageKey.Profiles];
    const parsed: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const profiles: Profile[] = Array.isArray(parsed) ? parsed : [];
    const profile = profiles.find(p => p.id === result[BrowserStorageKey.SelectedProfile]) ?? profiles[0];
    const cookies = profile?.requestCookies?.filter(c => !c.disabled && validateCookie(c.name, c.value)) ?? [];
    if (cookies.length) {
      for (const filter of profile?.urlFilters ?? []) {
        if (filter.disabled || !filter.value.trim()) continue;
        try {
          const target = cookieTarget(filter.value.trim());
          for (const { name, value } of cookies) {
            targets.set(key(target.url, name), { ...target, name, value });
          }
        } catch {
          failed = true;
        }
      }
    }
  }

  const storage = browser.storage.session;
  if (!storage) return { failed: targets.size > 0 || failed };
  const previous = (await storage.get(sessionKey))[sessionKey];
  const saved: ManagedCookie[] = Array.isArray(previous) ? previous : [];
  const managed: ManagedCookie[] = [];
  for (const entry of saved) {
    const { url, original, applied } = entry;
    const id = key(url, applied.name);
    const target = targets.get(id);
    try {
      const lookup = { url, name: applied.name, storeId: applied.storeId };
      const current = await browser.cookies.get(lookup);
      // A server refresh or logout takes precedence over our previous value.
      if (!unchanged(current, applied)) {
        targets.delete(id);
        failed ||= Boolean(target);
        continue;
      }
      if (target?.value === applied.value) {
        managed.push(entry);
        targets.delete(id);
        continue;
      }
      if (original) {
        const restored = await browser.cookies.set({ ...lookup, ...attributes(original), value: original.value });
        if (!restored) throw new Error('Cookie restore failed');
      } else {
        await browser.cookies.remove(lookup);
      }
    } catch {
      managed.push(entry);
      targets.delete(id);
      failed = true;
    }
  }

  const created: ManagedCookie[] = [];
  let wroteBackup = false;
  for (const { url, name, value, path } of targets.values()) {
    try {
      const original = await browser.cookies.get({ url, name });
      // Never replace a persistent cookie with a session cookie. Its backup would be
      // lost at browser exit. Avoid overriding broader or partitioned scopes as well.
      if (
        original &&
        (!original.session ||
          !original.hostOnly ||
          original.domain !== new URL(url).hostname ||
          original.path !== path ||
          original.partitionKey ||
          original.firstPartyDomain)
      ) {
        failed = true;
        continue;
      }
      if (original?.value === value) continue;
      if (original) {
        // Persist the rollback record before replacing an existing site cookie.
        const rollback = { url, original, applied: { ...original, value } };
        await storage.set({ [sessionKey]: [...managed, rollback] });
        wroteBackup = true;
      }
      const applied = await browser.cookies.set({ url, name, value, path, ...(original && attributes(original)) });
      if (!applied || applied.value !== value) throw new Error('Cookie write failed');
      const entry = { url, applied, original: original ?? null };
      managed.push(entry);
      if (!original) created.push(entry);
    } catch {
      failed = true;
    }
  }

  if (wroteBackup || managed.length || saved.length) {
    try {
      await storage.set({ [sessionKey]: managed });
    } catch {
      // Only new cookies lack a pre-write rollback record. Recheck ownership before removal.
      failed = true;
      await Promise.allSettled(
        created.map(async ({ url, applied }) => {
          const lookup = { url, name: applied.name, storeId: applied.storeId };
          if (unchanged(await browser.cookies.get(lookup), applied)) await browser.cookies.remove(lookup);
        }),
      );
    }
  }
  return { failed };
}
