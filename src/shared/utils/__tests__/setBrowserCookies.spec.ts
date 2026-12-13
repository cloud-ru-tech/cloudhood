import { beforeEach, describe, expect, it, vi } from 'vitest';
import browser from 'webextension-polyfill';

import { BrowserStorageKey } from '#shared/constants';

import { setBrowserCookies } from '../setBrowserCookies';

vi.mock('webextension-polyfill', () => ({
  default: {
    storage: { session: { get: vi.fn(), set: vi.fn() } },
    cookies: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
  },
}));

const original = {
  name: 'theme',
  value: 'site',
  domain: 'cloudhood.invalid',
  path: '/',
  hostOnly: true,
  session: true,
  secure: true,
  httpOnly: true,
  sameSite: 'strict' as const,
  storeId: 'default',
  firstPartyDomain: '',
};
const apply = (filter = '*://cloudhood.invalid/*') =>
  setBrowserCookies({
    [BrowserStorageKey.Profiles]: [
      {
        id: 'one',
        requestCookies: [{ name: 'theme', value: 'demo' }],
        urlFilters: [{ value: filter }, { value: filter }],
      },
    ],
  });
const pause = () => setBrowserCookies({ [BrowserStorageKey.IsPaused]: true });

describe('filtered request cookies', () => {
  const cookies = vi.mocked(browser.cookies);
  let current: browser.Cookies.Cookie | null;
  beforeEach(() => {
    vi.resetAllMocks();
    current = { ...original };
    let saved = {};
    vi.mocked(browser.storage.session.get).mockImplementation(async () => structuredClone(saved));
    vi.mocked(browser.storage.session.set).mockImplementation(async data => {
      saved = structuredClone(data);
    });
    cookies.get.mockImplementation(async () => current);
    cookies.remove.mockImplementation(async details => {
      current = null;
      return { name: details.name, url: details.url, storeId: original.storeId, firstPartyDomain: '' };
    });
    cookies.set.mockImplementation(async details => {
      current = { ...original, value: details.value ?? '' };
      return current;
    });
  });

  it('deduplicates wildcard scheme filters and restores the original cookie with its attributes', async () => {
    expect(await apply()).toEqual({ failed: false });
    expect(cookies.set).toHaveBeenCalledTimes(1);
    expect(cookies.set).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://cloudhood.invalid/', value: 'demo' }),
    );
    await apply();
    await pause();
    expect(cookies.set).toHaveBeenCalledTimes(2);
    expect(cookies.set).toHaveBeenLastCalledWith(
      expect.objectContaining({
        value: 'site',
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'strict',
        storeId: 'default',
      }),
    );
    expect(cookies.remove).not.toHaveBeenCalled();
  });

  it('leaves a site refresh or logout alone', async () => {
    await apply();
    current = { ...original, value: 'refreshed' };
    await pause();
    expect(current.value).toBe('refreshed');
    await apply();
    current = null;
    await pause();
    expect(cookies.set).toHaveBeenCalledTimes(2);
    expect(cookies.remove).not.toHaveBeenCalled();
  });

  it('removes only a cookie created by this profile', async () => {
    current = null;
    await apply();
    await pause();
    expect(cookies.remove).toHaveBeenCalledTimes(1);
  });

  it('does not replace a persistent cookie or write when the backup fails', async () => {
    current = { ...original, session: false, expirationDate: Date.now() / 1000 + 500 };
    expect((await apply()).failed).toBe(true);
    current = original;
    vi.mocked(browser.storage.session.set).mockRejectedValueOnce(new Error('quota'));
    expect((await apply()).failed).toBe(true);
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it.each([
    '/api.example.org/*',
    '//api.example.org/*',
    'https:///api.example.org/*',
    'https:/api.example.org/*',
    '\\api.example.org/*',
  ])('does not promote a path to a cookie host for %s', async filter => {
    expect(await apply(filter)).toEqual({ failed: true });
    expect(cookies.get).not.toHaveBeenCalled();
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it.each([
    ['https://cloudhood.invalid?next=https://another.invalid', '/'],
    ['https://cloudhood.invalid/my folder/*', '/my%20folder'],
  ])('checks only the authority when resolving %s', async (filter, path) => {
    current = null;
    expect(await apply(filter)).toEqual({ failed: false });
    expect(cookies.set).toHaveBeenCalledWith(
      expect.objectContaining({ url: `https://cloudhood.invalid${path}`, path }),
    );
  });

  it('rolls back a newly created cookie when session storage rejects the cleanup record', async () => {
    current = null;
    vi.mocked(browser.storage.session.set).mockRejectedValueOnce(new Error('quota'));
    expect(await apply()).toEqual({ failed: true });
    expect(cookies.set).toHaveBeenCalledTimes(1);
    expect(cookies.remove).toHaveBeenCalledTimes(1);
    expect(current).toBeNull();
    expect(await pause()).toEqual({ failed: false });
    expect(current).toBeNull();
  });

  it('preserves a cookie refreshed by the site during a failed save', async () => {
    current = null;
    vi.mocked(browser.storage.session.set).mockImplementationOnce(async () => {
      current = { ...original, value: 'server' };
      throw new Error('quota');
    });
    expect(await apply()).toEqual({ failed: true });
    await pause();
    expect(cookies.remove).not.toHaveBeenCalled();
    expect(current).toMatchObject({ value: 'server' });
  });

  it('reports invalid hosts and synchronous errors without removing site cookies on pause', async () => {
    expect((await apply('https://*.invalid/*')).failed).toBe(true);
    expect(cookies.set).not.toHaveBeenCalled();
    cookies.set.mockImplementationOnce(() => {
      throw new Error('Rejected');
    });
    expect((await apply()).failed).toBe(true);
    await pause();
    expect(cookies.remove).not.toHaveBeenCalled();
  });
});
