import { S as isObjectType, a as ObjectConstructor, b as isInstanceOf, m as getLength, p as deleteItem, u as createError, v as isBrioError } from "./native-acuBzVuv.js";
// src/core/errors.ts
var located = /* @__PURE__ */ new WeakSet();
var define = (error, name, value) => ObjectConstructor.defineProperty(error, name, {
	configurable: true,
	value
});
var errorText = (error) => error && isObjectType(error) && "message" in error ? `${error.name}: ${error.message}` : String(error);
var elementOf = (node) => {
	const element = node.nodeType === 1 ? node : node.parentNode;
	return element?.nodeType === 1 ? element : null;
};
/** Short, human-readable location such as `<button#save.primary> inside <user-card>`. */
var describeNode = (node) => {
	const element = elementOf(node);
	if (!element) return "a detached node";
	const tag = (el) => el.tagName.toLowerCase();
	const classes = (element.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
	let text = `<${tag(element)}${element.id ? "#" + element.id : ""}${classes.map((name) => "." + name).join("")}>`;
	for (let parent = element.parentElement; parent; parent = parent.parentElement) if (tag(parent).includes("-")) return `${text} inside <${tag(parent)}>`;
	return text;
};
var mark = (error, node, directive) => {
	located.add(error);
	const element = node && elementOf(node);
	if (element) define(error, "element", element);
	if (directive) define(error, "directive", directive);
	return error;
};
function causedError(message, cause) {
	const error = createError(message);
	define(error, "cause", cause);
	return error;
}
/** Wraps a failure with the directive and element that triggered it, keeping the original as `cause`. */
var directiveError = (message, cause, directive, node, hint = "") => mark(causedError(`${message}${directive ? ` in ${directive}` : ""}${node ? ` on ${describeNode(node)}` : ""}: ${errorText(cause)}${hint}`, cause), node, directive);
/** Appends the element being hydrated or updated to a Brio-raised error that has no location yet. */
var locate = (error, node) => {
	if (node && isBrioError(error) && !located.has(error)) {
		error.message += ` (at ${describeNode(node)})`;
		mark(error, node);
	}
	return error;
};
var setScopeNode = (scope, node) => {
	if (node) scope._node = node;
};
var getScopeNode = (scope) => scope?._node;
function combinedError(message, errors) {
	const error = mark(createError(message + errors.map((item) => "\n  - " + errorText(item)).join("")));
	define(error, "errors", errors);
	return error;
}
// src/plugins/devtools-bridge.ts
var devtoolsEnabled = typeof __BRIO_DEVTOOLS__ === "undefined" || __BRIO_DEVTOOLS__;
var bridge;
function installDevtoolsBridge(next) {
	bridge = next;
}
var notifyAppCreated = (app, state) => {
	if (devtoolsEnabled) bridge?.appCreated(app, state);
};
var notifyAppDisposed = (app) => {
	if (devtoolsEnabled) bridge?.appDisposed(app);
};
var notifyRootMounted = (app, root) => {
	if (devtoolsEnabled) bridge?.rootMounted(app, root);
};
var notifyRootUnmounted = (app, root) => {
	if (devtoolsEnabled) bridge?.rootUnmounted(app, root);
};
var notifyEffectCreated = () => {
	if (!devtoolsEnabled || !bridge) return false;
	bridge.effectCreated();
	return true;
};
var notifyEffectDisposed = (tracked) => {
	if (devtoolsEnabled && tracked) bridge?.effectDisposed();
};
var warnedDirectives = /* @__PURE__ */ new Set();
/** Development only: an unrecognized b-* attribute usually means a missing plugin or a typo. */
var notifyUnknownDirective = (name, element) => {
	if (!devtoolsEnabled || !bridge || warnedDirectives.has(name)) return;
	warnedDirectives.add(name);
	console.warn(`Brio: unknown directive "${name}" on <${element.localName}>. Check the spelling, or install the plugin that provides it.`, element);
};
// src/core/scope.ts
var activeScope;
var noop = () => {};
var BrioScope = class BrioScope {
	_disposed = false;
	_cleanups;
	_parent;
	_node;
	constructor(parent) {
		if (!parent) return;
		this._node = parent._node;
		if (parent._disposed) {
			this._disposed = true;
			return;
		}
		this._parent = parent;
		(parent._cleanups ??= /* @__PURE__ */ new Set()).add(this);
	}
	get disposed() {
		return this._disposed;
	}
	run(fn) {
		if (this._disposed) throw createError("Cannot run a disposed Brio scope.");
		const previous = activeScope;
		activeScope = this;
		try {
			return fn();
		} finally {
			activeScope = previous;
		}
	}
	dispose() {
		if (this._disposed) return;
		this._disposed = true;
		const parent = this._parent;
		if (parent && !parent._disposed) deleteItem(parent._cleanups, this);
		const cleanups = this._cleanups;
		if (!cleanups) return;
		let errors;
		for (const cleanup of cleanups) try {
			if (isInstanceOf(cleanup, BrioScope)) cleanup.dispose();
			else cleanup();
		} catch (error) {
			(errors ??= []).push(error);
		}
		cleanups.clear();
		if (errors) throw combinedError("One or more Brio scope cleanups failed.", errors);
	}
};
function createScope(parent = activeScope) {
	return new BrioScope(parent);
}
function onDispose(scope, cleanup) {
	if (!scope) return noop;
	const owner = scope;
	if (owner._disposed) {
		cleanup();
		return noop;
	}
	let active = true;
	const wrapped = () => {
		if (!active) return;
		active = false;
		if (!owner._disposed) deleteItem(owner._cleanups, wrapped);
		cleanup();
	};
	(owner._cleanups ??= /* @__PURE__ */ new Set()).add(wrapped);
	return wrapped;
}
/** Registers an idempotent cleanup without a wrapper; pair with `removeDisposer` when it runs early. */
function addDisposer(scope, cleanup) {
	const owner = scope;
	if (owner._disposed) cleanup();
	else (owner._cleanups ??= /* @__PURE__ */ new Set()).add(cleanup);
}
function removeDisposer(scope, cleanup) {
	const owner = scope;
	if (!owner._disposed) deleteItem(owner._cleanups, cleanup);
}
var effectFrame;
/** Runs `fn` with no active scope, so unowned effects never adopt whichever scope triggered them. */
function runUnscoped(fn) {
	const previous = activeScope;
	activeScope = void 0;
	try {
		return fn();
	} finally {
		activeScope = previous;
	}
}
function setEffectFrame(frame) {
	const previous = effectFrame;
	effectFrame = frame;
	return previous;
}
function onCleanup(cleanup) {
	if (effectFrame && effectFrame.scope === activeScope) {
		const frame = effectFrame;
		let active = true;
		const wrapped = () => {
			if (!active) return;
			active = false;
			const index = frame.cleanups ? frame.cleanups.indexOf(wrapped) : -1;
			if (index !== -1) frame.cleanups.splice(index, 1);
			cleanup();
		};
		(frame.cleanups ??= []).push(wrapped);
		return wrapped;
	}
	if (!activeScope) throw createError("This operation requires an active Brio scope.");
	return onDispose(activeScope, cleanup);
}
function getCurrentScope() {
	return activeScope;
}
function setActiveScope(scope) {
	const prev = activeScope;
	activeScope = scope;
	return prev;
}
// src/reactivity/effect.ts
var activeEffect;
var batchDepth = 0;
var nextEffectId = 0;
var queuedEffects = /* @__PURE__ */ new Set();
var lastQueuedId = -1;
var queueInOrder = true;
var MAX_RUNS = 100;
var getActiveEffect = () => activeEffect;
var cleanupEffect = (eff) => {
	for (const dep of eff.deps) deleteItem(dep, eff);
	eff.deps.length = 0;
};
/** Runs the cleanups registered by the previous run, untracked; returns their failure instead of throwing. */
var runCleanups = (eff) => {
	const cleanups = eff.frame.cleanups;
	if (!cleanups) return;
	eff.frame.cleanups = void 0;
	const previous = activeEffect;
	activeEffect = void 0;
	const errors = [];
	for (const cleanup of cleanups) try {
		cleanup();
	} catch (error) {
		errors.push(error);
	}
	activeEffect = previous;
	if (getLength(errors)) return locate(combinedError("One or more effect cleanups failed.", errors), getScopeNode(eff.scope));
};
var runEffect = (eff) => {
	if (!eff.active || eff.scope?.disposed) return;
	if (eff.running) return void (eff.dirty = true);
	let result;
	let runs = 0;
	try {
		do {
			if (++runs > MAX_RUNS) throw locate(createError("A Brio effect keeps re-triggering itself."), getScopeNode(eff.scope));
			eff.dirty = false;
			const cleanupFailure = runCleanups(eff);
			cleanupEffect(eff);
			const previous = activeEffect;
			const previousFrame = setEffectFrame(eff.frame);
			activeEffect = eff;
			eff.running = true;
			try {
				result = eff.scope ? eff.scope.run(eff.fn) : runUnscoped(eff.fn);
			} catch (error) {
				throw locate(error, getScopeNode(eff.scope));
			} finally {
				eff.running = false;
				activeEffect = previous;
				setEffectFrame(previousFrame);
			}
			if (cleanupFailure) throw cleanupFailure;
		} while (eff.dirty && eff.active && !eff.scope?.disposed);
	} finally {
		eff.dirty = false;
	}
	return result;
};
/** Runs `fn` without subscribing the current effect or computed to anything it reads. */
function untrack(fn) {
	const previous = activeEffect;
	activeEffect = void 0;
	try {
		return fn();
	} finally {
		activeEffect = previous;
	}
}
var queueEffect = (eff) => {
	if (eff.scheduler) {
		if (eff.active && !eff.scope?.disposed) eff.scheduler();
		return;
	}
	if (eff.id < lastQueuedId) queueInOrder = false;
	lastQueuedId = eff.id;
	queuedEffects.add(eff);
	if (!batchDepth) flush();
};
/** Runs pending effects now, even inside a batch or event handler, so the DOM reflects earlier writes. */
var flush = () => {
	const errors = [];
	while (queuedEffects.size) {
		const current = [...queuedEffects];
		if (!queueInOrder) current.sort((left, right) => left.id - right.id);
		queuedEffects.clear();
		lastQueuedId = -1;
		queueInOrder = true;
		for (const eff of current) try {
			if (eff.active && !eff.scope?.disposed) runEffect(eff);
		} catch (error) {
			errors.push(error);
		}
	}
	if (getLength(errors)) throw combinedError("One or more reactive effects failed.", errors);
};
function effect(fn, options = {}) {
	const scope = getCurrentScope();
	const reactiveEffect = {
		fn,
		scheduler: options.scheduler,
		scope,
		deps: [],
		active: true,
		running: false,
		id: nextEffectId++,
		dirty: false,
		frame: {
			scope,
			cleanups: void 0
		}
	};
	const stop = (() => {
		if (!reactiveEffect.active) return;
		reactiveEffect.active = stop.active = false;
		if (scope) removeDisposer(scope, stop);
		cleanupEffect(reactiveEffect);
		if (devtoolsEnabled) notifyEffectDisposed(Boolean(reactiveEffect.devtoolsTracked));
		const cleanupFailure = runCleanups(reactiveEffect);
		if (cleanupFailure) throw cleanupFailure;
	});
	stop.active = true;
	stop.run = () => runEffect(reactiveEffect);
	if (scope) addDisposer(scope, stop);
	if (devtoolsEnabled) reactiveEffect.devtoolsTracked = notifyEffectCreated();
	if (!options.lazy) try {
		runEffect(reactiveEffect);
	} catch (error) {
		stop();
		throw error;
	}
	return stop;
}
/** Allocation-free batch bracket for hot internal paths; `leaveBatch` flushes at the outermost level. */
var enterBatch = () => {
	batchDepth++;
};
var leaveBatch = () => {
	if (!--batchDepth) flush();
};
function batch(fn) {
	batchDepth++;
	let result;
	let failure;
	let failed = false;
	try {
		result = fn();
	} catch (error) {
		failure = error;
		failed = true;
	}
	batchDepth--;
	if (!batchDepth) try {
		flush();
	} catch (error) {
		if (failed) throw combinedError("A Brio batch operation and its reactive effects failed.", [failure, error]);
		throw error;
	}
	if (failed) throw failure;
	return result;
}
export { getScopeNode as A, notifyRootUnmounted as C, describeNode as D, combinedError as E, mark as M, setScopeNode as N, directiveError as O, notifyRootMounted as S, causedError as T, setEffectFrame as _, getActiveEffect as a, notifyAppCreated as b, untrack as c, getCurrentScope as d, onCleanup as f, setActiveScope as g, runUnscoped as h, flush as i, locate as j, errorText as k, addDisposer as l, removeDisposer as m, effect as n, leaveBatch as o, onDispose as p, enterBatch as r, queueEffect as s, batch as t, createScope as u, devtoolsEnabled as v, notifyUnknownDirective as w, notifyAppDisposed as x, installDevtoolsBridge as y };

//# sourceMappingURL=effect-YQuf7ZAl.js.map