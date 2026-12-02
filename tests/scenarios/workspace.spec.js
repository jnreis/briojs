import { test, expect } from '@playwright/test';

let pageErrors;

test.beforeEach(async ({ page }) => {
    pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('/tests/scenarios/workspace.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
});

test.afterEach(() => {
    expect(pageErrors).toEqual([]);
});

test('an authenticated workflow composes routing, stores, forms, components, refs, steps and persistence', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Operations home' })).toBeVisible();
    await page.getByRole('link', { name: 'Open protected account' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page).toHaveURL(/#\/login/);

    await page.getByRole('button', { name: 'Focus name' }).click();
    await expect(page.getByLabel('Name')).toBeFocused();
    await page.getByLabel('Name').fill('Ada');
    await page.getByLabel('Email').fill('disabled@invalid.test');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Account disabled.');

    await page.getByLabel('Email').fill('ada@example.test');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Account 42' })).toBeVisible();
    await expect(page.locator('#account-tab')).toHaveText('profile');
    await expect(page.locator('#session-user')).toHaveText('Ada');
    await expect(page.getByText('Available: $12,500.00')).toBeVisible();

    await page.getByRole('button', { name: 'Inspect' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Account 42 selected.');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Activity' }).click();
    await expect(page.locator('#account-tab')).toHaveText('activity');
    await page.goBack();
    await expect(page.locator('#account-tab')).toHaveText('profile');

    await page.reload();
    await expect(page.locator('#session-user')).toHaveText('Ada');
    await expect(page.getByRole('heading', { name: 'Account 42' })).toBeVisible();
});

test('outside, window, keyboard and setup-step interactions cooperate without stale state', async ({ page }) => {
    await page.getByRole('button', { name: 'Account menu' }).click();
    await expect(page.locator('#account-menu')).toBeVisible();
    await page.getByRole('heading', { name: 'Operations home' }).click();
    await expect(page.locator('#account-menu')).toHaveCount(0);
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#account-menu')).toHaveCount(0);

    await page.getByRole('link', { name: 'New team' }).click();
    await page.getByLabel('Team name').fill('Research');
    await page.getByLabel('Team name').press('Enter');
    await expect(page.locator('#step-name')).toHaveText('billing');
    await page.getByLabel('Monthly budget').fill('25.5');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.locator('#setup-summary')).toHaveText('Research: $25.50');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.locator('#step-name')).toHaveText('billing');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#step-name')).toHaveText('identity');
});
