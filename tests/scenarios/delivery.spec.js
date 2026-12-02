import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const origin = 'https://delivery.brio.test';
const dist = name => readFileSync(new URL(`../../dist/${name}`, import.meta.url), 'utf8');

const standardPage = core => `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Delivery scenario</title></head>
<body>
<main id="app">
    <p id="page-count" b-text="$data.count"></p>
    <button id="page-toggle" b-on-click="$data.count++">Page increment</button>
    <scenario-panel start="4">
        <span id="slot-value" b-text="'slot ' + $data.count"></span>
    </scenario-panel>
</main>
<script src="/${core}"></script>
<script src="/app.js"></script>
</body>
</html>`;

const appScript = `
const app = brio.createApp({ state: () => ({ count: 1 }) });
app.component('scenario-panel', {
    props: { start: Number },
    template: \`
        <section>
            <p id="panel-value" b-text="$data.value + ':' + $props.start"></p>
            <button id="panel-toggle" b-on-click="$data.value++; $emit('changed', $data.value)">Panel increment</button>
            <div b-if="$data.value % 2 === 1">
                <slot></slot>
            </div>
            <p b-else id="panel-even">Even</p>
        </section>\`,
    setup: ({ $props }) => ({ value: $props.start }),
});
document.addEventListener('changed', event => {
    document.body.dataset.lastChange = String(event.detail);
});
app.mount('#app');
window.deliveryScenario = { app, brio };
`;

async function serve(page, core, headers = {}) {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(`${origin}/**`, route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') return route.fulfill({
            contentType: 'text/html',
            headers,
            body: standardPage(core),
        });
        if (path === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: appScript });
        return route.fulfill({ contentType: 'text/javascript', body: dist(path.slice(1)) });
    });
    await page.goto(`${origin}/`);
    return errors;
}

for (const core of ['brio.min.js', 'brio.dev.min.js']) {
    test(`${core} delivers the same composed component and page behavior`, async ({ page }) => {
        const errors = await serve(page, core);
        await expect(page.locator('#page-count')).toHaveText('1');
        await expect(page.locator('#panel-value')).toHaveText('4:4');
        await page.locator('#page-toggle').click();
        await page.locator('#panel-toggle').click();
        await expect(page.locator('#page-count')).toHaveText('2');
        await expect(page.locator('#panel-value')).toHaveText('5:4');
        await expect(page.locator('#slot-value')).toHaveText('slot 2');
        await expect(page.locator('body')).toHaveAttribute('data-last-change', '5');
        expect(errors).toEqual([]);

        if (core.includes('.dev.')) {
            expect(await page.evaluate(() => window.deliveryScenario.brio.inspectDevtools().appCount)).toBe(1);
        }
    });
}

test('the CSP build keeps registered component flows live while page-authored expressions stay inert', async ({ page }) => {
    const violations = [];
    await page.exposeFunction('reportScenarioViolation', value => violations.push(value));
    await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', event => {
            window.reportScenarioViolation(`${event.violatedDirective} ${event.sample}`);
        });
    });
    const errors = await serve(page, 'brio.csp.min.js', {
        'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'",
    });
    await expect(page.locator('#page-count')).toHaveText('');
    await expect(page.locator('#page-count')).toHaveAttribute('b-text', '$data.count');
    await expect(page.locator('#panel-value')).toHaveText('4:4');
    await page.locator('#page-toggle').click();
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#page-count')).toHaveText('');
    await expect(page.locator('#panel-value')).toHaveText('5:4');
    await expect(page.locator('#slot-value')).toHaveText('');
    await expect(page.locator('#slot-value')).toHaveAttribute('b-text', "'slot ' + $data.count");
    await expect(page.locator('body')).toHaveAttribute('data-last-change', '5');
    expect(errors).toEqual([]);
    expect(violations).toEqual([]);
});
