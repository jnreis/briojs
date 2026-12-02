import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needsSiteBuild } from '../scripts/site-changes.mjs';

test('website changes include generated reference inputs, staged demos, runtime, and delivery configuration', () => {
    for (const path of [
        'site/src/pages/index.astro',
        'src/dom/mount.ts',
        'tests/apps/dashboard/app.js',
        'tests/site/website.spec.js',
        'tests/site-content.test.js',
        'scripts/build.js',
        'scripts/directives.mjs',
        'scripts/site-changes.mjs',
        '.github/workflows/site.yml',
        'vite.config.ts',
        'tsconfig.json',
        'DOCUMENTATION.md',
        'CHANGELOG.md',
        'package.json',
        'pnpm-lock.yaml',
        'pnpm-workspace.yaml',
    ]) assert.equal(needsSiteBuild([path]), true, path);
});

test('framework-only changes do not require the website build', () => {
    for (const paths of [
        ['tests/reactivity.test.js'],
        ['tests/scenarios/board.spec.js'],
        ['CONTRIBUTING.md', 'AGENTS.md'],
        ['.github/workflows/ci.yml'],
    ]) assert.equal(needsSiteBuild(paths), false, paths.join(', '));
});

test('test-only package scripts do not require the website build', () => {
    const before = {
        version: '5.1.1',
        scripts: { build: 'node scripts/build.js', 'test:scenario': 'old' },
        devDependencies: { vite: '5.4.11' },
    };
    const after = {
        ...before,
        scripts: { ...before.scripts, 'test:scenario': 'new', 'test:new': 'node test' },
    };
    assert.equal(needsSiteBuild(['package.json', 'tests/scenario.test.js'], {
        before,
        after,
    }), false);
    assert.equal(needsSiteBuild(['package.json'], {
        before,
        after: { ...after, devDependencies: { vite: '8.0.0' } },
    }), true);
    assert.equal(needsSiteBuild(['package.json'], {
        before,
        after: { ...after, version: '5.2.0' },
    }), true);
    assert.equal(needsSiteBuild(['package.json'], {
        before,
        after: { ...after, type: 'commonjs' },
    }), true);
});
