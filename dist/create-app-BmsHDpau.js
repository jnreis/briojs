import { t as buildApp } from "./app-Cz1ZtQsB.js";
import { i as $CONTEXT, p as setDefaultEngine, s as contextNames } from "./context-values-CqsQaqN7.js";
import { h as includesItem, m as getLength, p as deleteItem } from "./native-acuBzVuv.js";
// src/core/function-engine.ts
var contextBindings = (expression, extras) => {
	const names = contextNames.filter((name) => new RegExp(`(?<![\\w$])${name.replace("$", "\\$")}(?![\\w$])`).test(expression)).concat(extras);
	return `"use strict";${getLength(names) ? ` const { ${names.join(", ")} } = ${$CONTEXT};` : ""}\n`;
};
var customNames = /* @__PURE__ */ new Map();
var presentNames = (source, scope) => {
	let names = customNames.get(source);
	if (!names) {
		names = [...new Set(source.match(/(?<![\w$])\$[\w$]+/g))].filter((name) => !includesItem(contextNames, name) && name !== "$context" && name !== "$value");
		if (customNames.size > 500) customNames.clear();
		customNames.set(source, names);
	}
	return getLength(names) ? names.filter((name) => name in scope) : names;
};
var cached = (make) => {
	const cache = /* @__PURE__ */ new Map();
	return (source, scope) => {
		const extras = presentNames(source, scope);
		const key = getLength(extras) ? `${source}\0${extras}` : source;
		let fn = cache.get(key);
		if (!fn) {
			cache.set(key, fn = make(source, contextBindings(source, extras)));
			if (cache.size > 500) deleteItem(cache, cache.keys().next().value);
		}
		return fn;
	};
};
/** Compiles expressions to native functions with `new Function`. Needs CSP `script-src 'unsafe-eval'`. */
var functionEngine = {
	value: cached((expression, bindings) => new Function($CONTEXT, `${bindings} return (${expression});`)),
	statement: cached((expression, bindings) => new Function($CONTEXT, `${bindings} ${expression}`)),
	assign: cached((expression, bindings) => new Function($CONTEXT, "$value", `${bindings} return (${expression} = $value);`)),
	function: cached((expression, bindings) => new Function($CONTEXT, `${bindings} return (${expression.replace(/;\s*$/, "")});`))
};
// src/core/create-app.ts
setDefaultEngine(functionEngine);
/** Creates an app whose expressions compile with `new Function`. */
function createApp(options) {
	return buildApp({ engine: functionEngine }, options);
}
export { createApp as t };

//# sourceMappingURL=create-app-BmsHDpau.js.map