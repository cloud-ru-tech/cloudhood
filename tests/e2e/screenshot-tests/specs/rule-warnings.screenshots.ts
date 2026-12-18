import { expect } from '../../fixtures';
import { createScreenshotTest } from '../factories';

for (const { name, health, overflow } of [
  {
    name: 'combined-rule-errors',
    health: { cookieFailure: true, headerFailure: true },
    overflow: false,
  },
  {
    name: 'rejected-headers-overflow',
    health: { rejectedHeaders: Array.from({ length: 32 }, (_, i) => `X-Example-Request-Header-${i + 1}`) },
    overflow: true,
  },
]) {
  createScreenshotTest({
    area: 'headers',
    name,
    description: `CloudHood Extension - Rule warning banner - ${name}`,
    setup: async ({ page, headersTab }) => {
      await headersTab.activate();
      await page.evaluate(async data => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        const { chrome } = globalThis as unknown as { chrome: typeof import('webextension-polyfill') };
        await chrome.storage.local.set({ dnrHealthV1: { ok: false, stuckRuleIds: [], ...data } });
      }, health);

      const banner = page.locator('[data-test-id="dnr-warning-banner"]');
      await expect(banner).toBeVisible();
      if (overflow) {
        await expect(banner).toContainText('X-Example-Request-Header-32');
      } else {
        await expect(banner).toContainText('Some cookies');
        await expect(banner).toContainText('Some header rules');
      }

      const dimensions = await banner.evaluate(element => ({
        overflows: element.scrollHeight > element.clientHeight,
        bottom: element.getBoundingClientRect().bottom,
      }));
      expect(dimensions.overflows).toBe(overflow);
      const tabs = page.locator('[data-test-id="profile-actions-tab-bar"]');
      await expect(tabs).toBeInViewport();
      expect((await tabs.boundingBox())?.y).toBeGreaterThanOrEqual(dimensions.bottom);
    },
  });
}
