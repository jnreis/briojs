import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import {
    addDisposer,
    causedError,
    combinedError,
    createScope,
    describeNode,
    directiveError,
    errorText,
    getScopeNode,
    locate,
    mark,
    queueTask,
    removeDisposer,
    runUnscoped,
    setActiveScope,
    setEffectFrame,
    setScopeNode,
} from '@jnreis/briojs';

test('public error helpers retain causes, locations and combined failures', () => {
    const dom = new JSDOM('<main><user-card><button id="save" class="primary extra">Save</button></user-card></main>');
    const button = dom.window.document.querySelector('button');
    const failure = new TypeError('Broken');
    assert.equal(errorText(failure), 'TypeError: Broken');
    assert.equal(errorText('plain'), 'plain');
    assert.equal(describeNode(button.firstChild), '<button#save.primary.extra> inside <user-card>');

    const caused = causedError('Unable to save.', failure);
    assert.equal(caused.cause, failure);
    const directed = directiveError('Brio update failed', failure, 'b-on-click', button, ' Try again.');
    assert.equal(directed.cause, failure);
    assert.equal(directed.element, button);
    assert.equal(directed.directive, 'b-on-click');
    assert.match(directed.message, /Brio update failed in b-on-click on <button#save\.primary\.extra> inside <user-card>/);
    assert.match(directed.message, /TypeError: Broken Try again\.$/);

    const marked = mark(new Error('hydration failed'));
    assert.equal(locate(marked, button), marked);
    assert.equal(marked.element, undefined);
    assert.match(marked.message, /hydration failed$/);

    const combined = combinedError('More than one cleanup failed.', [failure, 'nope']);
    assert.deepEqual(combined.errors, [failure, 'nope']);
    assert.match(combined.message, /TypeError: Broken/);
    assert.match(combined.message, /nope/);
    dom.window.close();
});

test('public scope controls support early removal, node metadata and unscoped work', () => {
    const scope = createScope();
    const node = new JSDOM('<div></div>').window.document.querySelector('div');
    setScopeNode(scope, node);
    assert.equal(getScopeNode(scope), node);

    const calls = [];
    const removed = () => calls.push('removed');
    const retained = () => calls.push('retained');
    addDisposer(scope, removed);
    addDisposer(scope, retained);
    removeDisposer(scope, removed);

    const previous = setActiveScope(scope);
    assert.equal(previous, undefined);
    try {
        assert.equal(runUnscoped(() => setActiveScope(undefined)), undefined);
    } finally {
        setActiveScope(previous);
    }

    const frame = { scope, cleanups: [] };
    assert.equal(setEffectFrame(frame), undefined);
    assert.equal(setEffectFrame(undefined), frame);
    scope.dispose();
    scope.dispose();
    assert.deepEqual(calls, ['retained']);
});

test('public scheduler preserves FIFO order and drains tasks queued during a flush', async () => {
    const order = [];
    queueTask(() => {
        order.push('first');
        queueTask(() => order.push('later'));
    });
    queueTask(() => order.push('second'));
    await Promise.resolve();
    await Promise.resolve();
    assert.deepEqual(order, ['first', 'second', 'later']);
});
