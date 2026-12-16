import { expect, test } from '@playwright/test';
import { cachedKeys, patchData, signIn, watchErrors } from './helpers.js';

test('changing the range asks the server for that many days', async ({ page }) => {
  await signIn(page);
  await page.getByRole('tab', { name: 'Recovery' }).click();
  const request = page.waitForRequest((r) => r.url().includes('/api/data?days=30'));
  await page.getByLabel('Chart range').selectOption('30');
  await request;
});

test('signing out clears the cached data and a reload stays signed out', async ({ page }) => {
  await signIn(page);
  expect(await cachedKeys(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  expect(await cachedKeys(page)).toBe(0);
  await page.reload();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
});

test('a failed refresh shows the saved copy with a Retry that returns focus to the tab', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/data*', (route) => route.abort());
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.getByText(/Showing data saved/)).toBeVisible();
  await page.unroute('**/api/data*');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText(/Showing data saved/)).toBeHidden();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeFocused();
});

test('with nothing cached, a failed first load shows the error view and Try again recovers', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => localStorage.clear());
  await page.route('**/api/data*', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('heading', { name: "Can't reach the dashboard" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
  await page.unroute('**/api/data*');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeFocused();
});

test('a 401 mid-session shows login and unlocking returns to the same tab', async ({ page }) => {
  await signIn(page);
  await page.getByRole('tab', { name: 'Activity' }).click();
  await page.route('**/api/data*', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await page.getByRole('button', { name: 'Refresh' }).click();
  const password = page.getByLabel('Password', { exact: true });
  await expect(password).toBeVisible();
  await page.unroute('**/api/data*');
  await password.fill(process.env.E2E_PASSWORD ?? 'e2e-password');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
});

test('records Garmin sent without a date are reported, not hidden', async ({ page }) => {
  await patchData(page, (json) => {
    json.skipped = { daily: 2, hrv: 0, sleep: 0, activities: 0 };
  });
  await signIn(page);
  await expect(page.getByText('2 Garmin records had no date and were left out.')).toBeVisible();
});

test('a Session row opens its page, and Back returns to the list', async ({ page }) => {
  await signIn(page);
  await page.getByRole('tab', { name: 'Activity' }).click();
  await page.locator('#load #sessions li a').first().click();
  await expect(page).toHaveURL(/#\/activity\/(running|strength)\/\d+$/);
  await expect(page.locator('#session-h')).toBeVisible();
  await expect(page.getByText('Average heart rate')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/activity$/);
});

test('a Session under the wrong Sport redirects to its own, and an unknown id to the Sport page', async ({ page }) => {
  await signIn(page);
  await page.getByRole('tab', { name: 'Activity' }).click();
  await page.locator('#load #sessions li a').first().click();
  const [, sport, id] = /#\/activity\/(\w+)\/(\d+)$/.exec(page.url())!;
  const other = sport === 'running' ? 'strength' : 'running';
  await page.goto(`/#/activity/${other}/${id}`);
  await expect(page).toHaveURL(new RegExp(`#/activity/(${sport}/${id}|${other})$`));
  await page.goto(`/#/activity/${sport}/999999999`);
  await expect(page).toHaveURL(new RegExp(`#/activity/${sport}$`));
});

test('a running Session shows its pace and heart rate charts, laps and ratings', async ({ page }) => {
  await signIn(page);
  await page.goto('/#/activity/running');
  await page.locator('#sessions li a').first().click();
  await expect(page.getByRole('img', { name: /^Pace over the run/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Heart rate over the run/ })).toBeVisible();
  await expect(page.locator('table.laps tbody tr')).toHaveCount(5);
  await expect(page.getByText('Decoupling', { exact: true })).toBeVisible();
  await expect(page.getByText('RPE', { exact: true })).toBeVisible();
});

test('the Running page draws Zone 2, weekly and effort charts', async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await page.goto('/#/activity/running');
  for (const name of [/^Pace in Zone 2/, /^Heart rate in Zone 2/, /^Weekly distance/, /^Weekly load from runs/, /^Heart rate by run/, /^RPE by run/, /^Feel by run/]) {
    const chart = page.getByRole('img', { name });
    await expect(chart).toBeVisible();
    await expect(chart.locator('path.ln, rect.bar').first()).toBeAttached();
  }
  await expect(page.getByText("Couldn't draw this view")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a strength Session shows its sets, reps and volume by exercise category', async ({ page }) => {
  await signIn(page);
  await page.goto('/#/activity/strength');
  await page.locator('#sessions li a').first().click();
  const table = page.locator('table.laps');
  await expect(table.getByRole('columnheader', { name: 'Volume' })).toBeVisible();
  await expect(table.locator('tbody tr').first()).toBeVisible();
  await expect(table.locator('tfoot')).toContainText('Total');
});

test('the Strength page draws weekly Sessions, a month table, a body map and the chosen group trend', async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await page.goto('/#/activity/strength');
  await expect(page.getByRole('img', { name: /^Strength Sessions per week/ }).locator('rect.bar').first()).toBeAttached();
  const groups = page.getByRole('list', { name: 'Muscle groups' }).getByRole('button');
  await expect(groups).toHaveCount(9);
  await groups.filter({ hasText: 'Calves' }).click();
  // Only the chosen group is coloured: the calves, front and back.
  await expect(page.locator('svg.bodymap .region.on')).toHaveCount(2);
  await expect(page.locator('svg.bodymap .region.on:not([data-muscle="calves"])')).toHaveCount(0);
  await expect(page.getByRole('img', { name: /^Calves: weekly sets, counting 1 per set/ })).toBeVisible();
  await expect(page.getByRole('table').filter({ hasText: 'By month' }).locator('tbody tr').first()).toBeVisible();
  await expect(page.getByText(/Pelland et al\., 2025/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('a Session shows its next-night Impact, and each Sport page the aggregate, labelled as association', async ({ page }) => {
  await signIn(page);
  for (const sport of ['running', 'strength']) {
    await page.goto(`/#/activity/${sport}`);
    await expect(page.locator('#impact-sport-h')).toBeVisible();
    await expect(page.locator('section.impact').getByText(/association, not cause/)).toBeVisible();
  }
  // A run a few days old, so its night after is in the data.
  const id = await page.evaluate(async () => {
    const { days, activities } = (await (await fetch('/api/data?days=30')).json()) as { days: { date: string }[]; activities: { id: number; date: string; type: string }[] };
    return activities.findLast((a) => a.type === 'running' && a.date < days[days.length - 3].date)?.id; // newest such run, inside any chart range
  });
  await page.goto(`/#/activity/running/${id}`);
  await expect(page.getByRole('heading', { name: 'The night after' })).toBeVisible();
  await expect(page.getByText(/^(Better|Worse|About usual)$/).first()).toBeVisible();
});

for (const sport of ['running', 'strength']) test(`the ${sport} list pages 10 at a time, and the page size can change`, async ({ page }) => {
  await signIn(page);
  await page.goto(`/#/activity/${sport}`);
  await page.getByLabel('Chart range').selectOption('90');
  const rows = page.locator('#sessions > li');
  const pager = page.getByRole('navigation', { name: 'Session pages' });
  await expect(rows).toHaveCount(10);
  await pager.getByRole('button', { name: 'Next' }).click();
  await expect(pager.getByText(/^11–/)).toBeVisible();
  await pager.getByLabel('Per page').selectOption('20');
  await expect(pager.getByRole('button', { name: 'Previous' })).toBeDisabled();
  expect(await rows.count()).toBeGreaterThan(10);
});
