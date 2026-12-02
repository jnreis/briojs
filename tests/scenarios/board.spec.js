import { test, expect } from '@playwright/test';

let pageErrors;

test.beforeEach(async ({ page }) => {
    pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('/tests/scenarios/board.html');
});

test.afterEach(() => {
    expect(pageErrors).toEqual([]);
});

test('keyed live rows survive sorting, filtering, batching and optimistic visibility changes', async ({ page }) => {
    const alpha = page.locator('[data-id="a"]');
    await expect(page.locator('#total')).toHaveText('5');
    const original = await alpha.elementHandle();

    await page.getByRole('button', { name: 'Reverse' }).click();
    await expect(page.locator('#items > li').first()).toHaveAttribute('data-id', 'c');
    expect(await page.locator('[data-id="a"]').evaluate((node, handle) => node === handle, original)).toBe(true);

    await page.getByLabel('Filter').fill('beta');
    await expect(page.locator('#items > li')).toHaveCount(1);
    await expect(page.locator('[data-id="b"]')).toContainText('Beta');
    await page.getByRole('button', { name: 'Complete visible' }).click();
    await expect(page.locator('#total')).toHaveText('7');

    await page.getByLabel('Filter').fill('');
    await page.locator('[data-id="b"] .row-hide').click();
    await expect(page.locator('[data-id="b"]')).toHaveCount(0);
    await page.evaluate(() => {
        window.boardScenario.rows.items.find(item => item.id === 'b').visible = true;
        brio.flush();
    });
    await expect(page.locator('[data-id="b"]')).toBeVisible();

    await page.getByRole('button', { name: 'Add item' }).click();
    await expect(page.locator('[data-id^="item-"]')).toHaveCount(1);
    await expect.poll(() => page.locator('#mutation-count').textContent()).not.toBe('0');
    await expect(page.locator('#removed-count')).not.toHaveText('0');
});

test('hide and detach preserve drafts, real observers report changes, and resource retry recovers', async ({ page }) => {
    await expect(page.locator('#viewport')).not.toHaveText('0');
    await expect(page.locator('#intersection-count')).toHaveText('1');

    await page.locator('#hidden-draft').fill('temporary hidden');
    await page.getByRole('button', { name: 'Toggle hidden' }).click();
    await page.getByRole('button', { name: 'Toggle hidden' }).click();
    await expect(page.locator('#hidden-draft')).toHaveValue('temporary hidden');

    await page.locator('#detached-draft').fill('temporary detached');
    await page.getByRole('button', { name: 'Toggle detached' }).click();
    await page.getByRole('button', { name: 'Toggle detached' }).click();
    await expect(page.locator('#detached-draft')).toHaveValue('temporary detached');

    await expect(page.locator('#feed-items')).toContainText('Update 1');
    await page.evaluate(() => window.boardScenario.failFeed());
    await page.getByRole('button', { name: 'Refresh feed' }).click();
    await expect(page.getByRole('alert')).toHaveText('Feed unavailable.');
    await page.evaluate(() => window.boardScenario.resumeFeed());
    await page.getByRole('button', { name: 'Refresh feed' }).click();
    await expect(page.locator('#feed-items')).toContainText('Update 3');

    await page.locator('#filter').fill('Alpha');
    await expect(page.locator('#empty')).toHaveCount(0);
    await page.getByRole('button', { name: 'Alpha' }).click();
    await expect.poll(() => page.evaluate(() => window.boardScenario.app.state.selected)).toBe('a');
});
