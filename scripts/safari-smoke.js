async function smoke() {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const results = [];
  const find = id => document.querySelector(`[data-test-id="${id}"]`);
  async function check(name, condition) {
    for (let i = 0; i < 40; ++i) {
      if (await condition()) {
        results.push(name);
        return;
      }
      await wait(100);
    }
    throw new Error(name);
  }
  async function click(id) {
    await check(id, () => find(id));
    find(id).click();
    await wait(180);
  }
  function fill(el, value) {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const rules = () => browser.declarativeNetRequest.getDynamicRules();
  const profiles = () => document.querySelectorAll('[data-test-id=profile-select]');
  const cookie = { url: 'https://cloudhood.invalid/', name: 'cloudhood_smoke' };
  try {
    await check('popup', () => profiles().length === 1);
    await click('add-profile-button');
    await check('profile creation', () => profiles().length === 2);
    await click('profile-name-edit-button');
    const input = id => find(id).querySelector('input') || find(id);
    fill(input('profile-name-input'), 'Extra');
    await click('profile-name-edit-button');
    await check('rename', () => document.body.innerText.includes('Extra'));
    await click('remove-profile-button');
    await check('profile deletion', () => profiles().length === 1);
    await click('theme-toggle-button');
    await click('sidebar-theme-dark');
    await check('dark mode', async () => (await browser.storage.local.get('themeMode')).themeMode === 'dark');
    await click('profile-actions-menu-button');
    await browser.cookies.set({ ...cookie, value: 'original' });
    await click('profile-action-import');
    await check('import dialog', () => document.querySelector('textarea'));
    fill(
      document.querySelector('textarea'),
      JSON.stringify([
        {
          name: 'Safari smoke',
          requestHeaders: [{ name: 'cp-front-header', value: 'FF-0000', disabled: false }],
          requestCookies: [{ name: cookie.name, value: 'demo', disabled: false }],
          urlFilters: [{ value: 'https://cloudhood.invalid/*', disabled: false }],
        },
      ]),
    );
    await wait(200);
    Array.from(document.querySelectorAll('button'))
      .find(el => el.innerText.trim() === 'Import')
      .click();
    await check('JSON import', () => profiles().length === 2);
    profiles()[1].click();
    await check('filtered custom header', async () =>
      (await rules()).some(
        rule =>
          rule.condition.urlFilter === 'https://cloudhood.invalid/*' &&
          rule.action.requestHeaders?.[0].value === 'FF-0000',
      ),
    );
    await check('filtered cookie', async () => (await browser.cookies.get(cookie))?.value === 'demo');
    await click('pause-button');
    await check(
      'pause',
      async () => !(await rules()).length && (await browser.cookies.get(cookie))?.value === 'original',
    );
    await click('pause-button');
    await check(
      'resume',
      async () => (await rules()).length === 1 && (await browser.cookies.get(cookie))?.value === 'demo',
    );
    profiles()[0].click();
    await check(
      'switch to empty profile',
      async () => !(await rules()).length && (await browser.cookies.get(cookie))?.value === 'original',
    );
    profiles()[1].click();
    await check('restore selected rules', async () => (await rules()).length === 1);
    fill(input('header-value-input'), 'FF-1111');
    await check('edit header', async () => (await rules())[0]?.action.requestHeaders[0].value === 'FF-1111');

    fill(input('header-name-input'), 'Host');
    await check('protected header warning', () => {
      const banner = find('dnr-warning-banner');
      return banner?.innerText.includes('Host') && !banner.innerText.includes('Technology Preview');
    });
    await document.fonts.ready;
    await check('warning font', () => {
      const text = find('dnr-warning-banner').querySelector('span');
      return getComputedStyle(text).fontFamily === getComputedStyle(find('profile-headers-section')).fontFamily;
    });
    fill(input('header-name-input'), 'cp-front-header');
    await check('clear warning', async () => !find('dnr-warning-banner') && (await rules()).length === 1);

    input('request-header-checkbox').click();
    await check('disable header', async () => !(await rules()).length);
    input('request-header-checkbox').click();
    await check('enable header', async () => (await rules()).length === 1);
    await click('cookies-tab');
    await check('cookie UI', () => find('cookie-name-input'));
    await click('url-filters-tab');
    await check('filter UI', () => find('url-filter-input'));
    input('url-filter-checkbox').click();
    await check('unfiltered cookie append', async () =>
      (await rules()).some(rule => rule.action.requestHeaders?.[0].operation === 'append'),
    );
    input('url-filter-checkbox').click();
    await check(
      're-enable filter',
      async () => (await rules()).length === 1 && (await browser.cookies.get(cookie))?.value === 'demo',
    );
    const filter = input('url-filter-input');
    fill(filter, '*://cloudhood.invalid/*');
    await check(
      'wildcard cookie',
      async () => (await rules())[0]?.condition.regexFilter && (await browser.cookies.get(cookie))?.value === 'demo',
    );
    for (const paused of [true, false, true, false]) {
      await click('pause-button');
      await check(
        paused ? 'wildcard pause' : 'wildcard resume',
        async () =>
          (await rules()).length === (paused ? 0 : 1) &&
          (await browser.cookies.get(cookie))?.value === (paused ? 'original' : 'demo'),
      );
    }
    await browser.cookies.set({ ...cookie, value: 'site-refresh' });
    await click('pause-button');
    await check(
      'keep refreshed cookie',
      async () => !(await rules()).length && (await browser.cookies.get(cookie))?.value === 'site-refresh',
    );
    await click('pause-button');
    await check('restore after refresh', async () => (await rules()).length === 1);
    fill(filter, 'https://cloudhood.invalid/тест/');
    await check(
      'Unicode filter',
      async () =>
        (await rules())[0]?.condition.urlFilter === 'https://cloudhood.invalid/' + encodeURIComponent('тест') + '/',
    );
    fill(filter, 'https://cloudhood.invalid/*');
    await check(
      'restore ASCII filter',
      async () =>
        (await rules())[0]?.condition.urlFilter === 'https://cloudhood.invalid/*' && !find('dnr-warning-banner'),
    );
    fill(filter, 'https://*.invalid/*');
    await check(
      'cookie failure visible',
      async () => (await rules()).length === 1 && find('dnr-warning-banner')?.innerText.includes('cookies'),
    );
    await click('pause-button');
    await check('partial failure pause', async () => !(await rules()).length && !find('dnr-warning-banner'));
    await click('pause-button');
    await check('partial failure resume', async () => (await rules()).length === 1 && find('dnr-warning-banner'));
    await click('pause-button');
    await check(
      'second pause clears partial update',
      async () => !(await rules()).length && !find('dnr-warning-banner'),
    );
    await click('pause-button');
    fill(filter, 'https://cloudhood.invalid/*');
    await check(
      'recover cookie filter',
      async () => !find('dnr-warning-banner') && (await browser.cookies.get(cookie))?.value === 'demo',
    );
    await click('headers-tab');
    await click('profile-actions-menu-button');
    await click('profile-action-export');
    await check('JSON export', () =>
      Array.from(document.querySelectorAll('textarea')).some(el => el.value.includes('FF-1111')),
    );
    await check(
      'debug logs',
      async () => (await browser.runtime.sendMessage({ type: 'export-debug-logs', scope: 'general' }))?.ok,
    );
    return results.join(', ');
  } catch (e) {
    return 'FAIL ' + e + ' after ' + results.join(', ') + ' ' + document.body.innerText.slice(0, 400);
  }
}
