import { test, expect } from '@playwright/test';

let pageErrors;

test.beforeEach(async ({ page }) => {
    pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('/tests/scenarios/ownership.html');
});

test.afterEach(() => {
    expect(pageErrors).toEqual([]);
});

test('plugins, helpers, insertion, ignored widgets and trusted HTML share one owned runtime', async ({ page }) => {
    await expect(page.locator('#helper-value')).toHaveText('OWNED');
    await expect(page.locator('#helper-value')).toHaveAttribute('data-value', '0');
    await page.locator('#helper-value').click();
    await page.getByRole('button', { name: 'Increment' }).click();
    await expect(page.locator('#helper-value')).toHaveAttribute('data-value', '1');

    await page.getByRole('button', { name: 'External button' }).click();
    await expect(page.getByRole('button', { name: 'External button' })).toHaveAttribute('data-clicked', 'yes');
    await expect(page.locator('#external-widget span')).toHaveText('server-owned');
    await expect(page.locator('#external-widget span')).toHaveAttribute('b-text', '$data.label');

    await page.locator('#inert-action').click();
    await page.locator('#hydrated-action').click();
    await expect(page.locator('#helper-value')).toHaveAttribute('data-value', '2');

    await page.getByRole('button', { name: 'Insert from HTML' }).click();
    await page.getByRole('button', { name: 'Inserted' }).click();
    await expect(page.locator('#helper-value')).toHaveAttribute('data-value', '3');

    await page.evaluate(() => window.ownershipScenario.insert());
    await page.getByRole('button', { name: 'Programmatic' }).click();
    await expect(page.locator('#helper-value')).toHaveAttribute('data-value', '4');
    await page.evaluate(() => window.ownershipScenario.removeInsert());
    await expect(page.locator('.programmatic')).toHaveCount(0);

    await page.evaluate(() => window.dispatchEvent(new Event('ownership:pulse')));
    expect(await page.evaluate(() => window.ownershipScenario.app.state.scriptPulses)).toBe(1);
    expect(await page.evaluate(() => window.ownershipScenario.diagnostics.directiveClicks)).toBe(1);
});

test('unmount, remount and disposal release every owned effect while restoration is selectable', async ({ page }) => {
    expect(await page.evaluate(() => window.ownershipScenario.app.roots.size)).toBe(2);
    await page.evaluate(() => window.ownershipScenario.unmountSecondary());
    expect(await page.evaluate(() => window.ownershipScenario.app.roots.size)).toBe(1);
    expect(await page.evaluate(() => document.querySelector('#secondary').innerHTML))
        .toBe(await page.evaluate(() => window.ownershipScenario.originalSecondary));

    await page.evaluate(() => window.ownershipScenario.remountSecondary());
    await page.locator('#secondary span').click();
    await page.evaluate(() => window.ownershipScenario.unmountSecondary({ restore: false }));
    expect(await page.locator('#secondary span').evaluate(node => node.hasAttribute('b-text'))).toBe(false);

    const before = await page.evaluate(() => window.ownershipScenario.app.state.scriptPulses);
    await page.evaluate(() => window.ownershipScenario.dispose());
    await page.evaluate(() => window.dispatchEvent(new Event('ownership:pulse')));
    expect(await page.evaluate(() => window.ownershipScenario.app.state.scriptPulses)).toBe(before);
    expect(await page.evaluate(() => window.ownershipScenario.diagnostics)).toEqual({
        directiveClicks: 0,
        directiveCleanups: 1,
        pluginMounts: 3,
        pluginUnmounts: 3,
        appPluginCleanups: 1,
    });
    expect(await page.evaluate(() => window.ownershipScenario.app.roots.size)).toBe(0);
});
