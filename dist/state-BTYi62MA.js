import { C as isString, E as ownKeys, S as isObjectType, a as ObjectConstructor, f as createTypeError, g as isArray, i as GET_OWN_PROPERTY_DESCRIPTOR, m as getLength, o as ReflectApi, y as isFunction } from "./native-acuBzVuv.js";
import { a as getActiveEffect, o as leaveBatch, r as enterBatch, s as queueEffect, t as batch } from "./effect-YQuf7ZAl.js";
// src/reactivity/state.ts
var targetMap = /* @__PURE__ */ new WeakMap();
var proxyCache = /* @__PURE__ */ new WeakMap();
var rawCache = /* @__PURE__ */ new WeakMap();
var ITERATE = Symbol("brio.iterate");
var arrayMutators = /* @__PURE__ */ new Set([
	"copyWithin",
	"fill",
	"pop",
	"push",
	"reverse",
	"shift",
	"sort",
	"splice",
	"unshift"
]);
var arrayMethodCache = /* @__PURE__ */ new WeakMap();
var settingDepth = 0;
var isObject = (value) => value !== null && isObjectType(value);
var toRaw = (value) => {
	if (!isObject(value)) return value;
	return rawCache.get(value) ?? value;
};
var track = (target, key) => {
	const activeEffect = getActiveEffect();
	if (!activeEffect?.active) return;
	let dependencies = targetMap.get(target);
	if (!dependencies) targetMap.set(target, dependencies = /* @__PURE__ */ new Map());
	let effects = dependencies.get(key);
	if (!effects) dependencies.set(key, effects = /* @__PURE__ */ new Set());
	if (effects.has(activeEffect)) return;
	effects.add(activeEffect);
	activeEffect.deps.push(effects);
};
var isArrayIndex = (key) => isString(key) && /^(0|[1-9]\d*)$/.test(key) && Number(key) < 4294967295;
var queueDependency = (dependency, activeEffect) => {
	if (dependency) {
		for (const eff of dependency) if (eff !== activeEffect) queueEffect(eff);
	}
};
var trigger = (target, key, type, newValue, oldValue) => {
	const dependencies = targetMap.get(target);
	if (!dependencies) return;
	const activeEffect = getActiveEffect();
	enterBatch();
	try {
		queueDependency(dependencies.get(key), activeEffect);
		if (type !== "set") queueDependency(dependencies.get(ITERATE), activeEffect);
		if (isArray(target) && key === "length") {
			const length = Number(newValue);
			if (!(Number(oldValue) <= length)) {
				for (const [dependencyKey, dependency] of dependencies) if (isArrayIndex(dependencyKey) && Number(dependencyKey) >= length) queueDependency(dependency, activeEffect);
			}
		} else if (isArray(target) && type === "add" && isArrayIndex(key)) queueDependency(dependencies.get("length"), activeEffect);
	} finally {
		leaveBatch();
	}
};
var firstChangedIndex = (key, target, args) => {
	const length = getLength(target);
	if (key === "push") return length;
	if (key === "pop") return length ? length - 1 : 0;
	if (key !== "splice") return 0;
	if (!getLength(args)) return length;
	const relative = Math.trunc(Number(args[0])) || 0;
	return relative < 0 ? Math.max(length + relative, 0) : Math.min(relative, length);
};
var triggerArrayChanges = (target, before, from, oldLength) => {
	const dependencies = targetMap.get(target);
	if (!dependencies) return;
	const activeEffect = getActiveEffect();
	const newLength = getLength(target);
	enterBatch();
	try {
		for (let index = from, end = oldLength > newLength ? oldLength : newLength; index < end; index++) {
			const previous = index - from;
			if (!ObjectConstructor.is(before[previous], target[index]) || previous in before !== index in target) queueDependency(dependencies.get(String(index)), activeEffect);
		}
		if (oldLength !== newLength) {
			queueDependency(dependencies.get("length"), activeEffect);
			queueDependency(dependencies.get(ITERATE), activeEffect);
		}
	} finally {
		leaveBatch();
	}
};
var observe = (value) => isObject(value) && canObserve(value) ? state(value) : value;
var canObserve = (value) => {
	if (isArray(value)) return true;
	const prototype = ObjectConstructor.getPrototypeOf(value);
	return prototype === ObjectConstructor.prototype || prototype === null;
};
function state(target) {
	if (!isObject(target)) throw createTypeError("Brio state() requires a plain object or array.");
	if (!canObserve(target)) throw createTypeError("Brio state() only observes plain objects and arrays.");
	const raw = toRaw(target);
	const existing = proxyCache.get(raw);
	if (existing) return existing;
	const proxy = new Proxy(raw, {
		get(current, key, receiver) {
			track(current, key);
			const value = ReflectApi.get(current, key, receiver);
			if (isFunction(value)) {
				if (!isArray(current) || !arrayMutators.has(key)) return value;
				let methods = arrayMethodCache.get(current);
				if (!methods) arrayMethodCache.set(current, methods = /* @__PURE__ */ new Map());
				let method = methods.get(key);
				if (!method) {
					method = (...args) => batch(() => {
						const oldLength = getLength(current);
						const from = firstChangedIndex(key, current, args);
						const before = current.slice(from);
						const comparator = args[0];
						const input = key === "sort" ? isFunction(comparator) ? [(a, b) => comparator(observe(a), observe(b))] : args : args.map(toRaw);
						const result = ReflectApi.apply(value, current, input);
						triggerArrayChanges(current, before, from, oldLength);
						return result === current ? receiver : isArray(result) ? result.map(observe) : observe(result);
					});
					methods.set(key, method);
				}
				return method;
			}
			if (!isObject(value)) return value;
			const descriptor = ReflectApi[GET_OWN_PROPERTY_DESCRIPTOR](current, key);
			if (descriptor && !descriptor.configurable && !descriptor.writable) return value;
			return canObserve(value) ? state(value) : value;
		},
		has(current, key) {
			track(current, key);
			return ReflectApi.has(current, key);
		},
		set(current, key, incoming, receiver) {
			const value = toRaw(incoming);
			const hadKey = ObjectConstructor.prototype.hasOwnProperty.call(current, key);
			const previous = ReflectApi.get(current, key, receiver);
			if (ObjectConstructor.is(toRaw(previous), value)) return true;
			settingDepth++;
			let succeeded;
			try {
				succeeded = ReflectApi.set(current, key, value, receiver);
			} finally {
				settingDepth--;
			}
			if (succeeded) trigger(current, key, hadKey ? "set" : "add", value, previous);
			return succeeded;
		},
		defineProperty(current, key, descriptor) {
			if (settingDepth) return ReflectApi.defineProperty(current, key, descriptor);
			const previous = ReflectApi[GET_OWN_PROPERTY_DESCRIPTOR](current, key);
			const nextDescriptor = { ...descriptor };
			if ("value" in nextDescriptor) nextDescriptor.value = toRaw(nextDescriptor.value);
			const succeeded = ReflectApi.defineProperty(current, key, nextDescriptor);
			if (!succeeded) return succeeded;
			const next = ReflectApi[GET_OWN_PROPERTY_DESCRIPTOR](current, key);
			const type = previous ? "set" : "add";
			if (!previous || !next || !ObjectConstructor.is(toRaw(previous.value), toRaw(next.value)) || previous.enumerable !== next.enumerable || previous.configurable !== next.configurable || previous.writable !== next.writable) trigger(current, key, type, next?.value, previous?.value);
			return succeeded;
		},
		deleteProperty(current, key) {
			const hadKey = ObjectConstructor.prototype.hasOwnProperty.call(current, key);
			const succeeded = ReflectApi.deleteProperty(current, key);
			if (succeeded && hadKey) trigger(current, key, "delete");
			return succeeded;
		},
		ownKeys(current) {
			track(current, ITERATE);
			return ownKeys(current);
		}
	});
	const cached = proxy;
	proxyCache.set(raw, proxy);
	rawCache.set(cached, raw);
	return proxy;
}
function signal(initialValue) {
	let value = initialValue;
	const holder = {};
	return {
		get value() {
			track(holder, "value");
			return isObject(value) && canObserve(value) ? state(value) : value;
		},
		set value(next) {
			if (ObjectConstructor.is(toRaw(value), toRaw(next))) return;
			value = next;
			trigger(holder, "value", "set");
		}
	};
}
export { trigger as i, state as n, track as r, signal as t };

//# sourceMappingURL=state-BTYi62MA.js.map