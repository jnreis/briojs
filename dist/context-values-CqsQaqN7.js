import { E as ownKeys, S as isObjectType, T as objectKeys, a as ObjectConstructor, d as createSyntaxError, f as createTypeError, h as includesItem, i as GET_OWN_PROPERTY_DESCRIPTOR, m as getLength, o as ReflectApi, u as createError, y as isFunction } from "./native-acuBzVuv.js";
import { D as describeNode, M as mark, O as directiveError, c as untrack, n as effect } from "./effect-YQuf7ZAl.js";
import { i as trigger, r as track } from "./state-BTYi62MA.js";
// src/core/expression.ts
var $CONTEXT = "$context";
var contextNames = [
	"$data",
	"$el",
	"$event",
	"$id",
	"$ref",
	"$for",
	"$mutations",
	"$size",
	"$entry",
	"$props",
	"$slot",
	"$emit",
	"$insert",
	"$stores",
	"$provided",
	"$route",
	"trustedHTML",
	"flush",
	"onCleanup"
];
/** The engine an app's contexts use; apps set it on their base context so every derived context inherits it. */
var ENGINE = Symbol("brio.engine");
var defaultEngine;
/** Sets the engine for contexts that carry none, such as plain objects passed to `evaluate`. */
var setDefaultEngine = (engine) => {
	defaultEngine = engine;
};
var getDefaultEngine = () => defaultEngine;
function evaluateFunction(source, context, node) {
	const result = compile("function", source, context, "b-script", node)(context);
	if (!isFunction(result)) throw createTypeError(`b-script must contain a function expression, such as (${$CONTEXT}) => { ... }.`);
	return result;
}
/**
* Earlier sources win. The last source becomes the prototype instead of being copied, so a child context costs
* only its own keys; `Object.keys($context)` therefore lists own keys while reads see the whole chain.
*/
function createExpressionScope(...sources) {
	const last = getLength(sources) - 1;
	let scope = last < 1 ? ObjectConstructor.assign(ObjectConstructor.create(null), sources[0]) : sources[last];
	for (let index = last - 1; index >= 0; index--) scope = ObjectConstructor.assign(ObjectConstructor.create(scope), sources[index]);
	return scope;
}
var compile = (kind, source, scope, directive, node) => {
	const engine = scope[ENGINE] ?? defaultEngine;
	if (!engine) throw createError("No Brio expression engine is installed. Import createApp from @jnreis/briojs or @jnreis/briojs/csp.");
	const make = engine[kind];
	if (!make) throw mark(createError(`${directive ?? "This expression"} is not available in the Brio CSP build. Move the code into component setup.`), node, directive);
	try {
		return make(source, scope);
	} catch (error) {
		throw mark(createSyntaxError(`Invalid Brio expression "${source}"${directive ? ` in ${directive}` : ""}${node ? ` on ${describeNode(node)}` : ""}: ${String(error)}`), node, directive);
	}
};
var holds = (value, name) => value !== null && typeof value === "object" && name in value;
/** Suggests the context path for a bare name that is a loop variable, state key, or prop. */
var referenceHint = (error, scope) => {
	const name = error instanceof ReferenceError && /^(\S+) is not defined$/.exec(error.message)?.[1];
	if (!name) return "";
	return untrack(() => {
		try {
			for (let loop = scope.$for, path = "$for."; loop; loop = loop.$parent, path += "$parent.") if (holds(loop, name)) return `. Loop variables are read through $for: use ${path}${name}.`;
			for (const owner of ["$props", "$data"]) if (holds(scope[owner], name)) return `. Use ${owner}.${name}.`;
		} catch {}
		const hint = error.hint;
		return hint ? `. ${hint}` : "";
	});
};
/**
* `directive` names the attribute (e.g. `b-bind-href`) and `node` the element it sits on, so failures read
* `Brio expression failed: "…" in b-bind-href on <a.nav>: TypeError: …`. The node defaults to `$el`.
*/
function evaluate(source, scope, directive, node = scope.$el) {
	const fn = compile("value", source, scope, directive, node);
	try {
		return fn(scope);
	} catch (error) {
		throw directiveError(`Brio expression failed: "${source}"`, error, directive, node, referenceHint(error, scope));
	}
}
function execute(source, scope, event, directive, node = scope.$el) {
	const fn = compile("statement", source, scope, directive, node);
	try {
		fn(event === void 0 ? scope : createExpressionScope({ $event: event }, scope));
	} catch (error) {
		throw directiveError(`Brio event expression failed: "${source}"`, error, directive, node, referenceHint(error, scope));
	}
}
function assign(source, scope, value, directive, node = scope.$el) {
	const fn = compile("assign", source, scope, directive, node);
	try {
		fn(scope, value);
	} catch (error) {
		throw directiveError(`Brio model expression failed: "${source}"`, error, directive, node, referenceHint(error, scope));
	}
}
// src/core/context-values.ts
function copyContextValues(value, label) {
	if (value === null || !isObjectType(value) || !includesItem([ObjectConstructor.prototype, null], ObjectConstructor.getPrototypeOf(value))) throw createTypeError(`${label} must be a synchronous plain object.`);
	const result = ObjectConstructor.create(null);
	for (const key of objectKeys(value)) {
		if (!("value" in ObjectConstructor["getOwnPropertyDescriptor"](value, key))) throw createTypeError(`${label} must contain data properties, not accessors.`);
		result[key] = ReflectApi.get(value, key);
	}
	return result;
}
var emptyContextValues = ObjectConstructor.freeze(ObjectConstructor.create(null));
function createProvidedValues(getValues, parent = emptyContextValues) {
	let values = ObjectConstructor.create(null);
	const holder = {};
	effect(() => {
		values = copyContextValues(getValues(), "b-provide");
		trigger(holder, "values", "set");
	});
	const readOnly = () => {
		throw createTypeError("$provided names are read-only.");
	};
	const hasOwn = (key) => ObjectConstructor.prototype.hasOwnProperty.call(values, key);
	return new Proxy(ObjectConstructor.create(null), {
		get(_target, key) {
			track(holder, "values");
			return hasOwn(key) ? ReflectApi.get(values, key) : ReflectApi.get(parent, key);
		},
		has(_target, key) {
			track(holder, "values");
			return hasOwn(key) || ReflectApi.has(parent, key);
		},
		ownKeys() {
			track(holder, "values");
			return [.../* @__PURE__ */ new Set([...ownKeys(parent), ...ownKeys(values)])];
		},
		[GET_OWN_PROPERTY_DESCRIPTOR](_target, key) {
			track(holder, "values");
			if (!hasOwn(key) && !ObjectConstructor.prototype.hasOwnProperty.call(parent, key)) return;
			return {
				configurable: true,
				enumerable: true,
				writable: false,
				value: hasOwn(key) ? ReflectApi.get(values, key) : ReflectApi.get(parent, key)
			};
		},
		set: readOnly,
		deleteProperty: readOnly,
		defineProperty: readOnly,
		setPrototypeOf: readOnly,
		preventExtensions: readOnly
	});
}
export { ENGINE as a, createExpressionScope as c, execute as d, getDefaultEngine as f, $CONTEXT as i, evaluate as l, createProvidedValues as n, assign as o, setDefaultEngine as p, emptyContextValues as r, contextNames as s, copyContextValues as t, evaluateFunction as u };

//# sourceMappingURL=context-values-CqsQaqN7.js.map