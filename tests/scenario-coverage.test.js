import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as brio from '@jnreis/briojs';
import { directives } from '../scripts/directives.mjs';
import { coverage } from './scenarios/coverage.mjs';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function assertOwnerPaths(section) {
    for (const [surface, owners] of Object.entries(section)) {
        assert.equal(typeof owners, 'string', `${surface} needs an owner`);
        for (const path of owners.split(' + ')) {
            assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), true, `${surface} owner ${path} exists`);
        }
    }
}

test('scenario coverage accounts for every manifest directive and modifier', () => {
    assert.deepEqual(Object.keys(coverage.directives).sort(), directives.map(item => item.name).sort());
    for (const directive of directives) {
        assert.ok(coverage.directives[directive.name]);
        const modifierOwners = coverage.modifierPatterns[directive.name] ?? {};
        assert.deepEqual(Object.keys(modifierOwners).sort(), (directive.modifiers ?? []).map(item => item.name).sort(),
            `${directive.name} modifier coverage`);
        assertOwnerPaths(modifierOwners);
        const optionOwners = coverage.optionPatterns[directive.name] ?? {};
        assert.deepEqual(Object.keys(optionOwners).sort(), (directive.options ?? []).map(item => item.name).sort(),
            `${directive.name} option coverage`);
        assertOwnerPaths(optionOwners);
    }
    assertOwnerPaths(coverage.directives);
});

test('scenario coverage accounts for every public main export and app lifecycle method', async () => {
    assert.deepEqual(Object.keys(coverage.runtimeExports).sort(), Object.keys(brio).sort());
    assertOwnerPaths(coverage.runtimeExports);

    const app = brio.createApp();
    try {
        const methods = Object.keys(app).filter(key =>
            typeof app[key] === 'function' && ['unmount', 'dispose'].includes(key) === false);
        methods.push('unmount', 'dispose', 'mountHandle.unmount', 'insertHandle.remove');
        assert.deepEqual(Object.keys(coverage.appMethods).sort(), methods.sort());
        assertOwnerPaths(coverage.appMethods);
    } finally {
        app.dispose();
    }
});

test('scenario coverage accounts for every package export', () => {
    assert.deepEqual(Object.keys(coverage.packageEntries).sort(), Object.keys(packageJson.exports).sort());
    assertOwnerPaths(coverage.packageEntries);
});
