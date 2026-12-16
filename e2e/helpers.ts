import { expect, type Page } from '@playwright/test';

export const PASSWORD = process.env.E2E_PASSWORD ?? 'e2e-password';
export const LEGACY = !!process.env.E2E_LEGACY;
export const TAB_NAMES = ['Home', 'Activity', 'Recovery'] as const;

type DataJson = { days: Record<string, unknown>[]; skipped?: Record<string, number> };

export async function signIn(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('tab', { name: 'Recovery' })).toBeVisible();
}

// Collects uncaught page errors and console errors. Failed network requests are ignored: the
// pre-login 401 and the requests the specs abort on purpose both log "Failed to load resource".
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text());
  });
  return errors;
}

// Lets a spec edit the real /api/data payload on its way to the page. Install before signIn.
export async function patchData(page: Page, edit: (json: DataJson) => void): Promise<void> {
  await page.route('**/api/data*', async (route) => {
    const res = await route.fetch();
    if (res.status() !== 200) return route.fulfill({ response: res });
    const json = (await res.json()) as DataJson;
    edit(json);
    return route.fulfill({ response: res, json });
  });
}

// The chart grid's visx charts: each is labelled for screen readers and has drawn its svg at the current width.
export async function expectPlots(page: Page, count: number): Promise<void> {
  const plots = page.locator('.grid [role="img"]:visible');
  await expect(plots).toHaveCount(count);
  for (const plot of await plots.all()) {
    await expect(plot).toHaveAttribute('aria-label', /\S/);
    await expect(plot.locator('svg').first()).toBeVisible();
  }
}

export const cachedKeys =(page: Page): Promise<number> =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gc:data:')).length);

// Every screen worth a look: the three tabs plus the Running page, which no tab reaches directly.
export const VIEWS = [...TAB_NAMES, 'Running'] as const;

export async function showView(page: Page, view: (typeof VIEWS)[number]): Promise<void> {
  if (view === 'Running') {
    await page.goto('/#/activity/running');
    await expect(page.getByRole('img', { name: /^Weekly distance/ })).toBeVisible();
    // The saved copy shows first: wait for the fresh load to replace it and the charts to measure their width.
    await expect(page.locator('#refresh')).toBeEnabled();
    await expect(page.locator('rect.hover').first()).toBeVisible();
    return;
  }
  await page.getByRole('tab', { name: view }).click();
  await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
}
