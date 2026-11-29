import { test, expect } from '@playwright/test';

for (const expired of [true, false]) {
  test(expired ? 'expired coding data is unavailable, not zero minutes' : 'a current idle snapshot still shows a genuine zero', async ({ page }) => {
    const updated = new Date().toISOString();
    const fetchedAt = new Date(Date.now() - (expired ? 16 * 86400000 : 0)).toISOString();
    await page.route('**/portfolio-sync/activity.json', (route) => route.fulfill({ json: { version: 1, projects: {} } }));
    await page.route('https://now.ethanqiu.ca/api/**', (route) => {
      if (!route.request().url().endsWith('/activity')) return route.fulfill({ status: 503, body: '{}' });
      return route.fulfill({ json: { schema_version: 2, updated, data: {
        coding: { source: 'activitywatch', total_seconds: 0, stale: expired, fetched_at: fetchedAt,
          apps: [{ name: 'Orca', seconds: 0 }, { name: 'VS Code', seconds: 0 }] },
      } } });
    });
    await page.goto('/?view=human');
    const card = page.getByText('Coding · last 7 days (UTC)', { exact: true }).locator('..');
    if (expired) {
      await expect(card.getByText('Data unavailable', { exact: true })).toBeVisible();
      await expect(card.getByText('0 min', { exact: true })).toHaveCount(0);
      await expect(card.getByText('Active apps', { exact: true })).toHaveCount(0);
    } else {
      await expect(card.getByText('0 min', { exact: true })).toHaveCount(3);
      await expect(card.getByText('Data unavailable', { exact: true })).toHaveCount(0);
    }
  });
}
