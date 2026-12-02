import { C as isString, D as removeElement, E as ownKeys, O as snapshotList, S as isObjectType, T as objectKeys, _ as isBoolean, a as ObjectConstructor, b as isInstanceOf, c as TEMPLATE, d as createSyntaxError, f as createTypeError, g as isArray, h as includesItem, i as GET_OWN_PROPERTY_DESCRIPTOR, k as startsWith, l as arrayFrom, m as getLength, n as ATTRIBUTES, o as ReflectApi, p as deleteItem, r as B_TELEPORT, s as TELEPORT, t as $PARENT, u as createError, v as isBrioError, w as objectEntries, x as isNumber, y as isFunction } from "./native-acuBzVuv.js";
import { a as getNodeType, c as insertBefore, d as removeEventListener, i as getNextSibling, l as removeAttribute, n as getAttribute, o as getOwnerDocument, r as getChildNodes, s as getParent, t as addEventListener, u as removeChild } from "./native-W8uU_5yv.js";
import { C as notifyRootUnmounted, E as combinedError, N as setScopeNode, O as directiveError, S as notifyRootMounted, T as causedError, b as notifyAppCreated, c as untrack, d as getCurrentScope, f as onCleanup, i as flush, j as locate, k as errorText, n as effect, p as onDispose, t as batch, u as createScope, v as devtoolsEnabled, w as notifyUnknownDirective, x as notifyAppDisposed } from "./effect-YQuf7ZAl.js";
import { a as ENGINE, c as createExpressionScope, d as execute, l as evaluate, n as createProvidedValues, o as assign, r as emptyContextValues, t as copyContextValues, u as evaluateFunction } from "./context-values-CqsQaqN7.js";
import { i as trigger, n as state, r as track } from "./state-BTYi62MA.js";
// src/dom/types.ts
/**
* Set on a context whose markup did not come from a component template. Descendant contexts inherit it;
* component contexts reset it. Hydration then only mounts registered components in that markup.
*/
var UNTRUSTED = Symbol("brio.untrusted");
var trustedMarkup = Symbol("brio.trustedMarkup");
function trustedHTML(markup) {
	return { [trustedMarkup]: markup };
}
function isTrustedHTML(value) {
	return value !== null && isObjectType(value) && trustedMarkup in value;
}
function getTrustedHTMLString(value) {
	return value[trustedMarkup];
}
// src/core/scoped-state.ts
var sources = /* @__PURE__ */ new WeakMap();
function createScopedState(source, parent) {
	const observed = state(sources.get(source) ?? source);
	if (ReflectApi.has(observed, "$parent")) throw createTypeError($PARENT + " is reserved for Brio scope ancestry.");
	const readOnly = () => {
		throw createTypeError("Brio scope $parent is read-only.");
	};
	const view = new Proxy(observed, {
		get(target, key, receiver) {
			return key === "$parent" ? parent : ReflectApi.get(target, key, receiver);
		},
		has(target, key) {
			return key === "$parent" || ReflectApi.has(target, key);
		},
		set(target, key, value, receiver) {
			if (key === "$parent") return readOnly();
			return ReflectApi.set(target, key, value, receiver);
		},
		deleteProperty(target, key) {
			if (key === "$parent") return readOnly();
			return ReflectApi.deleteProperty(target, key);
		},
		defineProperty(target, key, descriptor) {
			if (key === "$parent") return readOnly();
			return ReflectApi.defineProperty(target, key, descriptor);
		}
	});
	sources.set(view, observed);
	return view;
}
// src/dom/ownership.ts
var owners = /* @__PURE__ */ new WeakMap();
var hydratingNodes = [];
var hydratingCallbacks = [];
var getPendingHydration = (node) => {
	const index = hydratingNodes.lastIndexOf(node);
	return index < 0 ? void 0 : hydratingCallbacks[index] ??= /* @__PURE__ */ new Set();
};
function withHydration(node, hydrate) {
	if (includesItem(hydratingNodes, node)) {
		hydrate();
		return;
	}
	const depth = hydratingNodes.push(node) - 1;
	hydratingCallbacks[depth] = void 0;
	const pop = () => {
		const callbacks = hydratingCallbacks[depth];
		hydratingNodes.length = depth;
		hydratingCallbacks.length = depth;
		return callbacks;
	};
	try {
		hydrate();
	} catch (error) {
		pop();
		throw error;
	}
	pop()?.forEach((callback) => callback());
}
function getNodeOwner(node) {
	const owner = owners.get(node);
	if (owner?.scope.disposed) {
		deleteItem(owners, node);
		return;
	}
	return owner;
}
function ownNode(node, context, runtime) {
	const scope = getCurrentScope();
	if (!scope) throw createError("DOM hydration requires an active Brio scope.");
	const owner = {
		context,
		runtime,
		scope
	};
	owners.set(node, owner);
	return owner;
}
function disposeNodes(nodes) {
	const scopes = /* @__PURE__ */ new Set();
	const selected = (node) => nodes.some((root) => root === node || root.contains(node));
	const visit = (node) => {
		const owner = getNodeOwner(node);
		if (owner) scopes.add(owner.scope);
		visitChildren(arrayFrom(getChildNodes(node)));
	};
	const visitChildren = (children) => {
		for (let index = 0; index < getLength(children); index++) {
			const child = children[index];
			const portal = getNodeOwner(child)?.[TELEPORT];
			if (portal && !selected(portal.source)) {
				const end = children.indexOf(portal.end, index);
				if (end !== -1) {
					index = end;
					continue;
				}
			}
			visit(child);
		}
	};
	visitChildren(nodes);
	const errors = [];
	for (const scope of scopes) try {
		scope.dispose();
	} catch (error) {
		errors.push(error);
	}
	if (getLength(errors)) throw combinedError("Brio DOM content cleanup failed.", errors);
}
// src/dom/refs.ts
var registries = /* @__PURE__ */ new WeakMap();
var keys = Symbol("brio.refs");
function createRefs() {
	const values = ObjectConstructor.create(null);
	const readOnly = () => {
		throw createTypeError("$ref names are read-only.");
	};
	const refs = new Proxy(values, {
		get(target, key) {
			track(target, key);
			return ReflectApi.get(target, key);
		},
		has(target, key) {
			track(target, key);
			return ReflectApi.has(target, key);
		},
		ownKeys(target) {
			track(target, keys);
			return ownKeys(target);
		},
		[GET_OWN_PROPERTY_DESCRIPTOR](target, key) {
			track(target, key);
			const descriptor = ReflectApi[GET_OWN_PROPERTY_DESCRIPTOR](target, key);
			return descriptor && {
				...descriptor,
				writable: false
			};
		},
		set: readOnly,
		deleteProperty: readOnly,
		defineProperty: readOnly,
		setPrototypeOf: readOnly,
		preventExtensions: readOnly
	});
	registries.set(refs, values);
	return refs;
}
/** Defines a `$ref` registry on `context` that is created on first read; most loop rows never use refs. */
function defineLazyRefs(context) {
	let refs;
	return ObjectConstructor.defineProperty(context, "$ref", {
		enumerable: true,
		configurable: true,
		get: () => refs ??= createRefs(),
		set(value) {
			ObjectConstructor.defineProperty(this, "$ref", {
				value,
				writable: true,
				enumerable: true,
				configurable: true
			});
		}
	});
}
function registerRef(refs, name, element) {
	const values = registries.get(refs);
	if (!values) throw createTypeError("b-ref requires a Brio ref registry.");
	if (ObjectConstructor.prototype.hasOwnProperty.call(values, name)) throw createSyntaxError(`Duplicate b-ref name "${name}" in the same scope.`);
	const notify = () => batch(() => {
		trigger(values, name, "set");
		trigger(values, keys, "set");
	});
	values[name] = element;
	onCleanup(() => {
		if (values[name] !== element) return;
		delete values[name];
		notify();
	});
	notify();
}
// src/dom/value.ts
/**
* Writes `value` to an element's `value` property. When the element is a focused text field, the selection
* stays on the same characters: text changed before it shifts it, text changed after it leaves it alone.
* Browsers otherwise move the cursor to the end whenever a script changes the value.
*/
var writeValue = (element, value) => {
	const field = element;
	const root = element.getRootNode();
	if (!(isInstanceOf(element, HTMLInputElement) || isInstanceOf(element, HTMLTextAreaElement)) || root.activeElement !== element) {
		field.value = value;
		return;
	}
	const previous = field.value;
	let start = null;
	let end = null;
	let direction = null;
	try {
		({selectionStart: start, selectionEnd: end, selectionDirection: direction} = field);
	} catch {}
	field.value = value;
	const next = field.value;
	if (start === null || end === null || next === previous) return;
	const before = getLength(previous);
	const after = getLength(next);
	const shortest = Math.min(before, after);
	let prefix = 0;
	while (prefix < shortest && previous[prefix] === next[prefix]) prefix++;
	let suffix = 0;
	while (suffix < shortest - prefix && previous[before - 1 - suffix] === next[after - 1 - suffix]) suffix++;
	const map = (offset) => offset <= prefix ? offset : offset >= before - suffix ? offset + after - before : after - suffix;
	try {
		field.setSelectionRange(map(start), map(end), direction ?? void 0);
	} catch {}
};
// src/dom/directives/bind.ts
var staticClasses = /* @__PURE__ */ new WeakMap();
var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
var svgAttributeNames = "attributeName attributeType baseFrequency calcMode clipPathUnits diffuseConstant edgeMode filterUnits gradientTransform gradientUnits kernelMatrix kernelUnitLength keyPoints keySplines keyTimes lengthAdjust limitingConeAngle markerHeight markerUnits markerWidth maskContentUnits maskUnits numOctaves pathLength patternContentUnits patternTransform patternUnits pointsAtX pointsAtY pointsAtZ preserveAlpha preserveAspectRatio primitiveUnits refX refY repeatCount repeatDur requiredExtensions specularConstant specularExponent spreadMethod startOffset stdDeviation stitchTiles surfaceScale systemLanguage tableValues targetX targetY textLength viewBox xChannelSelector yChannelSelector";
var svgNames;
var findProperty = (element, name) => {
	for (let target = element; target; target = ObjectConstructor.getPrototypeOf(target)) {
		const descriptor = ObjectConstructor[GET_OWN_PROPERTY_DESCRIPTOR](target, name);
		if (descriptor) return descriptor;
	}
};
/** Recovers the casing the HTML parser removed from the attribute name. */
var resolveBindTarget = (element, name, forceProp) => {
	if (forceProp) {
		if (name in element) return name;
		for (let target = element; target; target = ObjectConstructor.getPrototypeOf(target)) for (const key of ObjectConstructor.getOwnPropertyNames(target)) if (key.toLowerCase() === name) return key;
		return name;
	}
	if (element.namespaceURI !== SVG_NAMESPACE) return name;
	svgNames ??= new Map(svgAttributeNames.split(" ").map((attribute) => [attribute.toLowerCase(), attribute]));
	return svgNames.get(name) ?? name;
};
var dynamicStyles = /* @__PURE__ */ new WeakMap();
var dynamicClasses = /* @__PURE__ */ new WeakMap();
/** Strings, arrays, and `{ name: enabled }` objects nest freely: `['card', { active: on }]`. */
var collectClasses = (entry, into) => {
	if (isArray(entry)) for (const item of entry) collectClasses(item, into);
	else if (entry && isObjectType(entry)) {
		for (const [className, enabled] of objectEntries(entry)) if (enabled) collectClasses(className, into);
	} else if (entry && entry !== true) {
		for (const name of String(entry).split(/\s+/)) if (name) into.add(name);
	}
};
var setBoundValue = (element, name, value, forceProp = false) => {
	if (name === "class") {
		let staticNames = staticClasses.get(element);
		if (!staticNames) {
			staticNames = new Set((getAttribute(element, "class") ?? "").split(/\s+/).filter(Boolean));
			staticClasses.set(element, staticNames);
		}
		const currentDynamic = /* @__PURE__ */ new Set();
		collectClasses(value, currentDynamic);
		const { classList } = element;
		for (const className of dynamicClasses.get(element) ?? []) if (!currentDynamic.has(className) && !staticNames.has(className)) classList.remove(className);
		for (const className of currentDynamic) if (!classList.contains(className)) classList.add(className);
		dynamicClasses.set(element, currentDynamic);
		if (!getLength(classList) && getAttribute(element, "class") !== null) removeAttribute(element, "class");
		return;
	}
	if (name === "style" && value && isObjectType(value)) {
		const style = element.style;
		const previousProperties = dynamicStyles.get(element) ?? /* @__PURE__ */ new Set();
		const currentProperties = /* @__PURE__ */ new Set();
		const properties = objectEntries(value);
		for (const [property] of properties) {
			const normalized = property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
			currentProperties.add(normalized);
			deleteItem(previousProperties, normalized);
		}
		for (const property of previousProperties) style.removeProperty(property);
		for (const [property, propertyValue] of properties) {
			const normalized = property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
			if (propertyValue === null || propertyValue === void 0 || propertyValue === false) style.removeProperty(normalized);
			else style.setProperty(normalized, String(propertyValue));
		}
		dynamicStyles.set(element, currentProperties);
		return;
	}
	const aria = startsWith(name, "aria-");
	if (aria && (value === true || value === false)) value = String(value);
	const descriptor = forceProp || aria || startsWith(name, "data-") || !(name in element) ? void 0 : findProperty(element, name);
	if (forceProp || descriptor?.set || descriptor?.writable) try {
		if (name === "value") writeValue(element, value);
		else element[name] = value;
		return;
	} catch (error) {
		throw causedError(`Unable to bind property "${name}" on <${element.tagName.toLowerCase()}>: ${errorText(error)}`, error);
	}
	if (value === null || value === void 0 || value === false) removeAttribute(element, name);
	else element.setAttribute(name, value === true ? "" : String(value));
};
function handleBind(element, attrName, expression, modifiers, context) {
	const rawTarget = attrName.slice(getLength("b-bind-"));
	if (!rawTarget) throw createSyntaxError(`Brio binding directive "${attrName}" has no target.`);
	const forceProp = Boolean(modifiers.prop);
	const target = resolveBindTarget(element, rawTarget, forceProp);
	let last;
	let written = false;
	const start = () => effect(() => {
		const value = evaluate(expression, context, attrName, element);
		if (written && ObjectConstructor.is(value, last) && (value === null || !isObjectType(value))) return;
		setBoundValue(element, target, value, forceProp);
		last = value;
		written = true;
	});
	if (target === "value" && isInstanceOf(element, HTMLSelectElement)) {
		const observer = new MutationObserver(() => written && setBoundValue(element, target, last, forceProp));
		observer.observe(element, {
			childList: true,
			subtree: true
		});
		onCleanup(() => observer.disconnect());
		return start;
	}
	start();
}
// src/dom/directives/modifier.ts
var noModifiers = ObjectConstructor.freeze({});
var parsedNames = /* @__PURE__ */ new Map();
function extractModifiers(attrName) {
	let parsed = parsedNames.get(attrName);
	if (parsed) return parsed;
	if (attrName.indexOf(".") === -1) parsed = {
		baseName: attrName,
		modifiers: noModifiers
	};
	else {
		const parts = attrName.split(".");
		const modifiers = {};
		for (let i = 1; i < getLength(parts); i++) modifiers[parts[i]] = true;
		parsed = {
			baseName: parts[0],
			modifiers: ObjectConstructor.freeze(modifiers)
		};
	}
	if (parsedNames.size > 1e3) parsedNames.clear();
	parsedNames.set(attrName, ObjectConstructor.freeze(parsed));
	return parsed;
}
// src/dom/directives/on.ts
var keyNames = {
	enter: "Enter",
	esc: "Escape",
	space: " ",
	tab: "Tab",
	up: "ArrowUp",
	down: "ArrowDown",
	left: "ArrowLeft",
	right: "ArrowRight",
	delete: "Delete,Backspace"
};
var systemKeys = [
	"ctrl",
	"alt",
	"shift",
	"meta"
];
/** The event whose Brio handler is running, so `.outside` listeners it creates can ignore that same event. */
var dispatching;
var eventModifiers = [
	"prevent",
	"stop",
	"self",
	"outside",
	"window",
	"document",
	"debounce",
	"throttle",
	"capture",
	"passive",
	"once",
	"ctrl",
	"alt",
	"shift",
	"meta",
	"enter",
	"esc",
	"space",
	"tab",
	"up",
	"down",
	"left",
	"right",
	"delete"
];
function handleOn(element, attrName, expression, modifiers, context, options = {}) {
	const rawTarget = attrName.slice(getLength("b-on-"));
	if (!rawTarget) throw createSyntaxError(`Brio event directive "${attrName}" has no event name.`);
	const names = objectKeys(modifiers);
	for (const name of names) if (!includesItem(eventModifiers, name)) throw createSyntaxError(`Unknown event modifier ".${name}" on "${attrName}". Supported: .${eventModifiers.join(", .")}.`);
	const settings = {
		...modifiers,
		...options
	};
	for (const name of objectKeys(options)) {
		const value = options[name];
		const timed = name === "debounce" || name === "throttle";
		if (!isBoolean(value) && !(timed && isNumber(value) && value >= 0 && value < Infinity)) throw createTypeError(`${attrName}.options ${name} must be ${timed ? "a boolean or non-negative milliseconds" : "a boolean"}.`);
	}
	const delay = (value) => value === true ? 150 : value;
	const keys = objectKeys(settings).flatMap((name) => settings[name] && keyNames[name]?.split(",") || []);
	const required = systemKeys.filter((name) => settings[name]);
	let target = element;
	const opener = settings.outside ? dispatching ?? globalThis.event : void 0;
	if (settings.outside) target = document;
	else if (settings.window) target = window;
	else if (settings.document) target = document;
	let debounceTimer;
	let throttleTimer;
	const handler = (event) => {
		if (getLength(keys) && !includesItem(keys, event.key)) return;
		if (required.some((name) => !event[`${name}Key`])) return;
		if (settings.prevent) event.preventDefault();
		if (settings.stop) event.stopPropagation();
		if (settings.self && event.target !== element) return;
		if (settings.outside && (event === opener || element.contains(event.target) || !element.isConnected)) return;
		if (settings.once) removeEventListener(target, rawTarget, handler, listenerOptions);
		const invoke = () => {
			const previous = dispatching;
			dispatching = event;
			try {
				batch(() => execute(expression, context, event, attrName, element));
			} finally {
				dispatching = previous;
			}
		};
		if (settings.debounce) {
			clearTimeout(debounceTimer);
			debounceTimer = setTimeout(invoke, delay(settings.debounce));
			return;
		}
		if (settings.throttle) {
			if (throttleTimer) return;
			throttleTimer = setTimeout(() => {
				throttleTimer = null;
			}, delay(settings.throttle));
			invoke();
			return;
		}
		invoke();
	};
	const listenerOptions = {
		capture: Boolean(settings.capture),
		passive: Boolean(settings.passive)
	};
	addEventListener(target, rawTarget, handler, listenerOptions);
	onCleanup(() => {
		clearTimeout(debounceTimer);
		clearTimeout(throttleTimer);
		removeEventListener(target, rawTarget, handler, listenerOptions);
	});
}
// src/dom/directives/registry.ts
var observerPattern = /^b-on-(?:enter|exit|resize|addednodes|removednodes|attrs|text)$/;
var addonFor = (name) => name === "b-mask" || name === "b-form" ? "inputs" : name === "b-router-outlet" ? "router" : observerPattern.test(name) ? "observers" : void 0;
function addonError(attrName, addon) {
	return createError(addon === "router" ? "b-router-outlet requires a router on the Brio app." : `${attrName} needs the Brio ${addon} add-on. Load brio.${addon}.min.js after brio.min.js, or call app.use(${addon}Plugin) with ${addon}Plugin from @jnreis/briojs/${addon}.`);
}
var namePattern = /^b-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
var reservedDirectives = "b-data b-provide b-id b-text b-html b-model b-if b-else-if b-else b-for b-key b-template b-teleport b-transition b-effect b-script b-ignore b-cloak b-app b-app-props b-props b-slot".split(" ");
var reservedPrefixes = [
	"b-on",
	"b-bind",
	"b-prop",
	"b-attr",
	"b-ref",
	"b-router"
];
var hooks = [
	"scope",
	"mount",
	"ready"
];
var createRegistry = () => ({
	exact: /* @__PURE__ */ new Map(),
	withArg: [],
	scoped: false
});
function registerDirective(registry, definition, owner) {
	if (!definition || !isObjectType(definition)) throw createTypeError("A directive definition must be an object.");
	const { name, arg } = definition;
	if (!isString(name) || !namePattern.test(name)) throw createTypeError(`Directive name "${String(name)}" must be "b-" followed by lowercase kebab-case, such as "b-tooltip".`);
	const addon = addonFor(name);
	if (addon ? owner !== `plugin "brio-${addon}"` : includesItem(reservedDirectives, name) || reservedPrefixes.some((stem) => name === stem || startsWith(name, stem + "-")) || arg && reservedDirectives.some((reserved) => startsWith(reserved, name + "-"))) throw createTypeError(`"${name}" is reserved by ${addon ? `the official Brio ${addon} add-on` : "a built-in Brio directive"}; choose another name.`);
	if (definition.modifiers && includesItem(definition.modifiers, "options")) throw createTypeError(`Directive "${name}" cannot declare an "options" modifier; .options is reserved for configuration.`);
	if (!hooks.some((hook) => isFunction(definition[hook]))) throw createTypeError(`Directive "${name}" needs a scope, mount, or ready function.`);
	for (const other of [...registry.exact.values(), ...registry.withArg]) {
		const otherName = other.definition.name;
		if (otherName === name || other.definition.arg && startsWith(name, otherName + "-") || arg && startsWith(otherName, name + "-")) throw createError(`Directive "${name}" from ${owner} conflicts with "${otherName}" from ${other.owner}.`);
	}
	const entry = {
		definition,
		owner
	};
	if (arg) registry.withArg.push(entry);
	else registry.exact.set(name, entry);
	if (definition.scope) registry.scoped = true;
}
function findPluginDirective(registry, baseName) {
	if (!registry) return;
	const entry = registry.exact.get(baseName);
	if (entry) return { definition: entry.definition };
	for (const { definition } of registry.withArg) {
		if (baseName === definition.name) return { definition };
		if (startsWith(baseName, definition.name + "-")) return {
			definition,
			arg: baseName.slice(getLength(definition.name) + 1)
		};
	}
}
/** Collects an element's `name.options` attributes by directive base name. */
function collectOptions(element) {
	const sources = /* @__PURE__ */ new Map();
	for (const { name, value } of arrayFrom(element[ATTRIBUTES])) {
		const { baseName, modifiers } = extractModifiers(name);
		if (!modifiers.options) continue;
		if (getLength(objectKeys(modifiers)) > 1) throw createSyntaxError(`${name}: .options cannot be combined with other modifiers.`);
		sources.set(baseName, { expression: value });
	}
	return sources;
}
/** Evaluates the `.options` object for a directive, checking it against the keys the directive accepts. */
function readOptions(sources, baseName, allowed, context, element) {
	const source = sources.get(baseName);
	if (!source) return {};
	if (!allowed) throw createSyntaxError(`${baseName} does not take options.`);
	source.used = true;
	const label = baseName + ".options";
	const value = evaluate(source.expression, context, label, element);
	if (!value || !isObjectType(value) || isArray(value)) throw createTypeError(`${label} must evaluate to an object.`);
	for (const key of objectKeys(value)) if (!includesItem(allowed, key)) throw createTypeError(`${label} has an unknown option "${key}". Supported: ${allowed.join(", ")}.`);
	return value;
}
/** Reports `.options` attributes that no directive read; `names` are the element's directive base names. */
function checkOptionsUsed(sources, names) {
	for (const [baseName, { used }] of sources) if (!used) throw createSyntaxError(includesItem(names, baseName) ? `${baseName} does not take options.` : `${baseName}.options needs a ${baseName} attribute on the same element.`);
}
function createBinding(element, attrName, expression, modifiers, options, match, app, hydrate) {
	const { definition } = match;
	for (const modifier of objectKeys(modifiers)) if (definition.modifiers && !includesItem(definition.modifiers, modifier)) throw createSyntaxError(getLength(definition.modifiers) ? `${attrName} does not support the "${modifier}" modifier. Supported: ${definition.modifiers.join(", ")}.` : `${definition.name} does not support modifiers.`);
	if (definition.value === "none" && expression.trim()) throw createSyntaxError(`${definition.name} does not take a value.`);
	const scope = (locals) => locals ? createExpressionScope(locals, binding.context) : binding.context;
	const binding = {
		directive: definition.name,
		name: attrName,
		arg: match.arg,
		modifiers,
		options: {},
		expression,
		get context() {
			return getNodeOwner(element).context;
		},
		app,
		hydrate,
		value: () => definition.value === "text" ? expression : evaluate(expression, binding.context, attrName, element),
		evaluate: (source, locals) => evaluate(source, scope(locals), attrName, element),
		run: (locals) => execute(expression, scope(locals), void 0, attrName, element),
		assign: (next) => assign(expression, binding.context, next, attrName, element),
		effect: (fn) => effect(fn),
		on(target, type, listener, options) {
			addEventListener(target, type, listener, options);
			onCleanup(() => removeEventListener(target, type, listener, options));
		},
		onCleanup(cleanup) {
			onCleanup(cleanup);
		}
	};
	binding.options = readOptions(options, attrName.split(".")[0], definition.options, binding.context, element);
	return binding;
}
/** Runs one hook. Failures from plugin code are wrapped with the attribute and element; Brio errors pass through. */
function runHook(hook, element, binding) {
	try {
		return hook(element, binding);
	} catch (error) {
		throw isBrioError(error) ? error : directiveError("Brio directive failed", error, binding.name, element);
	}
}
function keepCleanup(result, binding) {
	if (isFunction(result)) onCleanup(result);
	else if (result !== void 0) throw createTypeError(`${binding.name} mount and ready hooks may only return a cleanup function.`);
}
// src/dom/directives/transition.ts
var names = /* @__PURE__ */ new WeakMap();
var running = /* @__PURE__ */ new WeakMap();
function prepareTransition(element, expression) {
	names.set(element, expression.trim().replace(/^['"]|['"]$/g, "") || "brio");
}
function getTransitionName(element) {
	return names.get(element);
}
function cancelTransition(element) {
	running.get(element)?.();
}
function transitionTimeout(element) {
	const style = getOwnerDocument(element).defaultView.getComputedStyle(element);
	const milliseconds = (value) => (parseFloat(value) || 0) * (value.trim().endsWith("ms") ? 1 : 1e3);
	const durations = style.transitionDuration.split(",").map(milliseconds);
	const delays = style.transitionDelay.split(",").map(milliseconds);
	return Math.max(0, ...style.transitionProperty.split(",").map((property, index) => property.trim() === "none" ? 0 : durations[index % getLength(durations)] + delays[index % getLength(delays)]));
}
function runTransition(element, name, phase, onDone) {
	const interrupted = running.has(element);
	cancelTransition(element);
	const view = getOwnerDocument(element).defaultView;
	const classes = [
		`${name}-${phase}`,
		`${name}-${phase}-active`,
		`${name}-${phase}-to`
	];
	const pending = /* @__PURE__ */ new Set();
	let started = false;
	let activated = false;
	let settled = false;
	let frame = 0;
	let completionFrame = 0;
	let timer;
	const cleanup = () => {
		if (settled) return;
		settled = true;
		view.cancelAnimationFrame(frame);
		view.cancelAnimationFrame(completionFrame);
		clearTimeout(timer);
		removeEventListener(element, "transitionrun", onRun);
		removeEventListener(element, "transitionend", onEnd);
		removeEventListener(element, "transitioncancel", onEnd);
		element.classList.remove(...classes);
		if (running.get(element) === cleanup) deleteItem(running, element);
	};
	const finish = () => {
		if (settled) return;
		cleanup();
		onDone?.();
	};
	const isOwnEvent = (event) => event.target === element && !event.pseudoElement;
	const onRun = (event) => {
		const transition = event;
		if (!activated || !isOwnEvent(transition)) return;
		started = true;
		pending.add(transition.propertyName);
	};
	const onEnd = (event) => {
		const transition = event;
		if (!activated || !isOwnEvent(transition)) return;
		deleteItem(pending, transition.propertyName);
		if (started && pending.size === 0) {
			view.cancelAnimationFrame(completionFrame);
			completionFrame = view.requestAnimationFrame(() => {
				if (pending.size === 0) finish();
			});
		}
	};
	running.set(element, cleanup);
	addEventListener(element, "transitionrun", onRun);
	addEventListener(element, "transitionend", onEnd);
	addEventListener(element, "transitioncancel", onEnd);
	const activate = () => {
		activated = true;
		element.classList.remove(classes[0]);
		element.classList.add(classes[1], classes[2]);
		const timeout = transitionTimeout(element);
		if (timeout > 0) timer = setTimeout(finish, timeout + 50);
		else finish();
	};
	if (interrupted) activate();
	else {
		element.classList.add(classes[0], classes[1]);
		frame = view.requestAnimationFrame(() => {
			frame = view.requestAnimationFrame(activate);
		});
	}
}
function enterTransition(element, name = "brio") {
	runTransition(element, name, "enter");
}
function leaveTransition(element, name = "brio", onDone) {
	runTransition(element, name, "leave", onDone);
}
var moving = /* @__PURE__ */ new WeakMap();
/** Positions of keyed rows that animate moves, read before the DOM changes. */
function measureMoves(elements) {
	const rects = /* @__PURE__ */ new Map();
	for (const element of elements) if (getTransitionName(element) && element.isConnected) rects.set(element, element.getBoundingClientRect());
	return rects;
}
/** FLIP: rows that shifted start at their old position and transition to the new one under `${name}-move`. */
function moveTransitions(before) {
	if (!before.size) return;
	for (const element of before.keys()) moving.get(element)?.();
	const shifted = [];
	for (const [element, rect] of before) {
		const name = getTransitionName(element);
		if (!name || !element.isConnected) continue;
		const after = element.getBoundingClientRect();
		const dx = rect.left - after.left;
		const dy = rect.top - after.top;
		if (!dx && !dy) continue;
		const { style } = element;
		shifted.push([
			element,
			name,
			style.transitionDuration
		]);
		style.transitionDuration = "0s";
		style.transform = `translate(${dx}px, ${dy}px)`;
	}
	if (!getLength(shifted)) return;
	getOwnerDocument(shifted[0][0]).body?.offsetHeight;
	for (const [element, name, duration] of shifted) {
		const moveClass = `${name}-move`;
		const { style } = element;
		let timer;
		const done = () => {
			clearTimeout(timer);
			removeEventListener(element, "transitionend", onEnd);
			removeEventListener(element, "transitioncancel", onEnd);
			element.classList.remove(moveClass);
			if (moving.get(element) === done) deleteItem(moving, element);
		};
		const onEnd = (event) => {
			if (event.target === element && event.propertyName === "transform") done();
		};
		moving.set(element, () => {
			done();
			style.transform = "";
		});
		addEventListener(element, "transitionend", onEnd);
		addEventListener(element, "transitioncancel", onEnd);
		element.classList.add(moveClass);
		style.transitionDuration = duration;
		style.transform = "";
		const timeout = transitionTimeout(element);
		if (timeout > 0) timer = setTimeout(done, timeout + 50);
		else done();
	}
}
function handleTransition(element, expression, _modifiers, _context) {
	prepareTransition(element, expression);
	onCleanup(() => {
		cancelTransition(element);
		deleteItem(names, element);
	});
	if (element.isConnected) {
		for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) if (ancestor.style?.display === "none") return;
		enterTransition(element, getTransitionName(element));
	}
}
// src/dom/range.ts
function moveNode(parent, node, reference) {
	const move = parent.moveBefore;
	if (move && node.isConnected && parent.isConnected) try {
		return move.call(parent, node, reference);
	} catch {}
	insertBefore(parent, node, reference);
}
function portalPosition({ target, placement }) {
	const parent = placement === "before" || placement === "after" ? getParent(target) : target;
	if (!parent || getNodeType(parent) !== Node.ELEMENT_NODE && getNodeType(parent) !== Node.DOCUMENT_FRAGMENT_NODE) throw createError(B_TELEPORT + " placement requires an element or fragment container.");
	return {
		parent,
		reference: placement === "before" ? target : placement === "after" ? getNextSibling(target) : placement === "prepend" ? target.firstChild : null
	};
}
function createDomRange(document, name) {
	const start = document.createComment(`brio:${name}`);
	const end = document.createComment(`/brio:${name}`);
	document.createDocumentFragment().append(start, end);
	const portals = /* @__PURE__ */ new Set();
	const homes = /* @__PURE__ */ new Map();
	let detached = false;
	let destination;
	let source;
	let redirected;
	let pendingRedirect = false;
	let resume;
	const detachPortal = (portal) => {
		const home = document.createComment("brio:portal");
		insertBefore(getParent(portal.start), home, portal.start);
		homes.set(portal, home);
		portal.detach();
	};
	const nodes = (includeAnchors = false) => {
		const result = [];
		if (getParent(start) && getParent(start) === getParent(end)) {
			let current = includeAnchors ? start : getNextSibling(start);
			while (current && current !== end) {
				result.push(current);
				current = getNextSibling(current);
			}
			if (includeAnchors) result.push(end);
		}
		return result;
	};
	return {
		start,
		end,
		get detached() {
			return detached;
		},
		get destination() {
			return destination;
		},
		nodes,
		moveBefore(parent, reference) {
			const resuming = detached && getNodeType(parent) !== Node.DOCUMENT_FRAGMENT_NODE;
			if (resuming && pendingRedirect && source) {
				if (destination) ({parent, reference} = portalPosition(destination));
				else if (getParent(source)) {
					parent = getParent(source);
					reference = getNextSibling(source);
				}
			} else if (resuming && resume && (!resume.reference || getParent(resume.reference) === resume.parent)) ({parent, reference} = resume);
			if (reference === start && parent === getParent(start)) return;
			if (getParent(start) !== parent || getNextSibling(end) !== reference) {
				const contents = nodes(true);
				if (reference && includesItem(contents, reference)) throw createError("Cannot move a Brio range inside itself.");
				for (const node of contents) moveNode(parent, node, reference);
			}
			if (resuming) {
				detached = false;
				pendingRedirect = false;
				resume = void 0;
				for (const [portal, home] of homes) {
					if (getParent(home)) portal.moveBefore(getParent(home), home);
					removeElement(home);
				}
				homes.clear();
			}
		},
		detach() {
			if (!detached) {
				if (source && destination && getParent(start)) resume = {
					parent: getParent(start),
					reference: getNextSibling(end)
				};
				detached = true;
				portals.forEach(detachPortal);
			}
			this.moveBefore(document.createDocumentFragment(), null);
		},
		remove() {
			resume = void 0;
			portals.forEach(removeElement);
			homes.forEach(removeElement);
			homes.clear();
			for (const node of nodes(true)) removeChild(getParent(node), node);
		},
		addPortal(portal) {
			portals.add(portal);
			if (detached) detachPortal(portal);
		},
		removePortal(portal) {
			deleteItem(portals, portal);
			removeElement(homes.get(portal));
			deleteItem(homes, portal);
			removeElement(portal);
		},
		redirect(next, home) {
			destination = next;
			source = home;
			if (detached) pendingRedirect = true;
			if (redirected) redirected();
			else if (!detached) {
				if (destination) {
					const { parent, reference } = portalPosition(destination);
					this.moveBefore(parent, reference);
				} else if (getParent(source)) this.moveBefore(getParent(source), getNextSibling(source));
			}
		},
		onRedirect(callback) {
			redirected = callback;
		}
	};
}
var ElementRange = class {
	start;
	end;
	detached = false;
	destination = void 0;
	constructor(start) {
		this.start = start;
		this.end = start;
	}
	nodes() {
		return getParent(this.start) ? [this.start] : [];
	}
	moveBefore(parent, reference) {
		const { start } = this;
		if (reference === start) return;
		if (getParent(start) !== parent || getNextSibling(start) !== reference) moveNode(parent, start, reference);
	}
	detach() {
		removeElement(this.start);
	}
	remove() {
		removeElement(this.start);
	}
	addPortal() {
		throw createError("Single-element Brio ranges cannot host portals.");
	}
	removePortal() {}
	redirect() {
		throw createError("Single-element Brio ranges cannot be redirected.");
	}
	onRedirect() {}
};
var createElementRange = (element) => new ElementRange(element);
var outputs = /* @__PURE__ */ new WeakMap();
function ownElementRange(element, context, runtime) {
	const existing = outputs.get(element);
	if (existing) return existing;
	const parent = getParent(element);
	if (!parent) throw createError("Brio rendered output requires an element with a parent node.");
	const range = createDomRange(getOwnerDocument(element), "range");
	insertBefore(parent, range.start, element);
	insertBefore(parent, range.end, getNextSibling(element));
	outputs.set(element, range);
	ownNode(range.start, context, runtime);
	ownNode(range.end, context, runtime);
	onCleanup(() => {
		deleteItem(outputs, element);
		removeElement(range);
	});
	return range;
}
// src/dom/components.ts
var projectedContexts = /* @__PURE__ */ new WeakMap();
var slotSources = Symbol("brio.slots");
function takeProjectedContext(node) {
	const context = projectedContexts.get(node);
	deleteItem(projectedContexts, node);
	return context;
}
var projectionFree = /* @__PURE__ */ new WeakSet();
var copyProjected = (source, target) => {
	const context = projectedContexts.get(source);
	let found = !!context;
	if (context) projectedContexts.set(target, context);
	for (let child = source.firstChild, copy = target.firstChild; child && copy; child = child.nextSibling, copy = copy.nextSibling) found = copyProjected(child, copy) || found;
	if (isInstanceOf(source, HTMLTemplateElement) && isInstanceOf(target, HTMLTemplateElement)) found = copyProjected(source.content, target.content) || found;
	return found;
};
function cloneProjectedNode(node) {
	const clone = node.cloneNode(true);
	if (!projectionFree.has(node) && !copyProjected(node, clone)) projectionFree.add(node);
	return clone;
}
/** A `<template>` carrying any `b-` directive (other than b-cloak, and unless b-ignore) renders in place, like `b-template`. */
var isFragmentTemplate = (element) => element.localName === "template" && !element.hasAttribute("b-ignore") && arrayFrom(element["attributes"]).some(({ name }) => startsWith(name, "b-") && name !== "b-cloak");
function findSlots(root) {
	return arrayFrom(root.querySelectorAll("slot, template")).flatMap((node) => isInstanceOf(node, HTMLTemplateElement) ? isFragmentTemplate(node) ? findSlots(node.content) : [] : [node]);
}
function fillSlots(host, template, context) {
	const slots = /* @__PURE__ */ new Map();
	for (const child of arrayFrom(getChildNodes(host))) {
		const name = isInstanceOf(child, Element) ? getAttribute(child, "slot") ?? "" : "";
		const content = slots.get(name) ?? [];
		content.push(child);
		slots.set(name, content);
	}
	for (const outlet of findSlots(template)) {
		if (arrayFrom(outlet["attributes"]).some((attribute) => ["b-slot", "b-bind-name"].includes(extractModifiers(attribute.name).baseName))) continue;
		const name = getAttribute(outlet, "name") ?? "";
		const content = slots.get(name);
		if (!content?.length) {
			outlet.replaceWith(...arrayFrom(getChildNodes(outlet)));
			continue;
		}
		for (const node of content) projectedContexts.set(node, context);
		outlet.replaceWith(...content);
		deleteItem(slots, name);
	}
	for (const remaining of slots.values()) for (const node of remaining) removeChild(getParent(node), node);
}
function hydrateScopedSlot(element, context, runtime, hydrate) {
	const sources = context[slotSources];
	if (!sources) throw createError("b-slot requires a component template.");
	const values = state({});
	effect(() => {
		const value = evaluate(getAttribute(element, "b-slot"), context, "b-slot", element);
		if (!value || !isObjectType(value) || isArray(value)) throw createTypeError("b-slot must evaluate to a non-null, non-array object.");
		const next = Object.fromEntries(objectEntries(value));
		untrack(() => batch(() => {
			for (const key of Object.keys(values)) if (!Object.hasOwn(next, key)) delete values[key];
			for (const [key, entry] of objectEntries(next)) Object.defineProperty(values, key, {
				value: entry,
				enumerable: true,
				configurable: true,
				writable: true
			});
		}));
	});
	const range = ownElementRange(element, context, runtime);
	const supplied = sources.nodes.get(getAttribute(element, "name") ?? "");
	const nodes = (supplied ?? arrayFrom(getChildNodes(element))).map((node) => cloneProjectedNode(node));
	const projected = supplied ? createExpressionScope({ $slot: values }, sources.context) : context;
	const parent = range.end.parentNode;
	element.remove();
	withHydration(parent, () => {
		for (const node of nodes) parent.insertBefore(node, range.end);
		for (const node of nodes) if (node.parentNode === parent) hydrate(node, projected, runtime);
	});
}
var parsedTemplates$1 = /* @__PURE__ */ new WeakMap();
var templateSelector = /^#[A-Za-z][\w-]*$/;
var instantiateTemplate = (definition, host) => {
	const ownerDocument = getOwnerDocument(host);
	const source = definition.template;
	let parsed = parsedTemplates$1.get(definition);
	if (!parsed || parsed.document !== ownerDocument) {
		let template = source;
		if (isString(source)) {
			if (templateSelector.test(source)) {
				template = ownerDocument.getElementById(source.slice(1));
				if (template?.localName !== "template") throw createError(`Component <${host.localName}> template "${source}" does not match a <template> element.`);
			} else {
				template = ownerDocument.createElement(TEMPLATE);
				template.innerHTML = source;
			}
		}
		const content = template.content.cloneNode(true);
		parsedTemplates$1.set(definition, parsed = {
			document: ownerDocument,
			content
		});
	}
	return parsed.content.cloneNode(true);
};
function mountComponent(element, definition, context, runtime, hydrateNodeFn, pageHost = false) {
	const propsObject = Object.create(null);
	const declared = definition.props ?? {};
	for (const [name, type] of objectEntries(declared)) if (type === Boolean) propsObject[name] = false;
	for (const attribute of arrayFrom(element[ATTRIBUTES])) {
		const { name, value } = attribute;
		if (startsWith(name, "b-")) continue;
		const type = declared[name];
		propsObject[name] = type === Boolean ? value !== "false" : type === Number ? Number(value) : value;
	}
	const attributes = arrayFrom(element[ATTRIBUTES]);
	const propBindings = pageHost ? [] : attributes.filter((attribute) => startsWith(attribute.name, "b-prop-")).map((attribute) => {
		const raw = attribute.name.slice(getLength("b-prop-"));
		if (!/^[a-z][a-z0-9-]*$/.test(raw)) throw createSyntaxError(`Invalid component prop directive "${attribute.name}". Props do not support modifiers.`);
		return {
			name: raw,
			directive: attribute.name,
			expression: attribute.value
		};
	});
	const $props = state({ ...propsObject });
	const $ref = createRefs();
	const componentScope = createScope();
	onCleanup(() => componentScope.dispose());
	const $emit = (name, detail) => {
		if (!/^[a-z][a-z0-9-]*$/.test(name)) throw createTypeError(`Invalid component event name "${name}".`);
		element.dispatchEvent(new CustomEvent(name, {
			detail,
			bubbles: true
		}));
	};
	componentScope.run(() => {
		const options = pageHost ? /* @__PURE__ */ new Map() : collectOptions(element);
		const names = [];
		if (!pageHost) for (const attribute of arrayFrom(element[ATTRIBUTES])) {
			const { baseName, modifiers } = extractModifiers(attribute.name);
			if (modifiers.options) continue;
			names.push(baseName);
			if (startsWith(attribute.name, "b-on-")) {
				if (!/^b-on-[a-z-]+$/.test(baseName)) throw createSyntaxError(`Invalid component event directive "${attribute.name}".`);
				handleOn(element, baseName, attribute.value, modifiers, context, readOptions(options, baseName, eventModifiers, context, element));
			} else if (startsWith(attribute.name, "b-bind-")) handleBind(element, baseName, attribute.value, modifiers, context);
			else if (startsWith(attribute.name, "b-attr-")) throw createSyntaxError(`${attribute.name} has been removed. Use b-bind-* for DOM bindings.`);
			else if (extractModifiers(attribute.name).baseName === "b-transition") handleTransition(element, attribute.value, {}, context);
			else if (startsWith(attribute.name, "b-") && baseName !== "b-props" && !startsWith(attribute.name, "b-prop-")) throw createError(`Directive "${attribute.name}" is not supported on component hosts.`);
			else if (baseName === "b-props" && attribute.name !== "b-props") throw createSyntaxError("b-props does not support modifiers.");
		}
		if (!pageHost) checkOptionsUsed(options, names);
		const named = state(Object.fromEntries(propBindings.map((binding) => [binding.name, void 0])));
		for (const binding of propBindings) effect(() => {
			named[binding.name] = evaluate(binding.expression, context, binding.directive, element);
		});
		const spreadSource = pageHost ? null : getAttribute(element, "b-props");
		effect(() => {
			const next = {
				...propsObject,
				...named
			};
			if (spreadSource !== null) {
				const spread = evaluate(spreadSource, context, "b-props", element);
				if (!spread || !isObjectType(spread) || isArray(spread)) throw createTypeError("b-props must evaluate to a non-null, non-array object.");
				for (const [key, value] of objectEntries(spread)) Object.defineProperty(next, key, {
					value,
					enumerable: true,
					configurable: true,
					writable: true
				});
			}
			untrack(() => batch(() => {
				for (const key of Object.keys($props)) if (!Object.hasOwn(next, key)) delete $props[key];
				for (const [key, value] of objectEntries(next)) Object.defineProperty($props, key, {
					value,
					enumerable: true,
					configurable: true,
					writable: true
				});
			}));
		});
		const local = createScopedState(definition.setup?.({
			el: element,
			$props,
			$emit,
			app: runtime.app,
			$stores: context.$stores ?? emptyContextValues,
			$provided: context.$provided ?? emptyContextValues,
			$ref,
			route: runtime.router?.route
		}) ?? {}, context.$data);
		const slotNodes = /* @__PURE__ */ new Map();
		for (const node of arrayFrom(getChildNodes(element))) {
			const name = isInstanceOf(node, Element) ? getAttribute(node, "slot") ?? "" : "";
			const nodes = slotNodes.get(name) ?? [];
			nodes.push(cloneProjectedNode(node));
			slotNodes.set(name, nodes);
		}
		const componentContext = createExpressionScope({
			$data: local,
			$el: element,
			$props,
			$emit,
			$ref,
			[UNTRUSTED]: false,
			[slotSources]: {
				nodes: slotNodes,
				context
			}
		}, context);
		const owner = getNodeOwner(element);
		if (owner) owner.context = componentContext;
		else ownNode(element, componentContext, runtime);
		const content = instantiateTemplate(definition, element);
		fillSlots(element, content, context);
		element.replaceChildren(content);
		withHydration(element, () => {
			for (const child of arrayFrom(getChildNodes(element))) if (getParent(child) === element && !getNodeOwner(child)) hydrateNodeFn(child, componentContext, runtime);
		});
		for (const attribute of arrayFrom(element[ATTRIBUTES])) if (startsWith(attribute.name, "b-")) removeAttribute(element, attribute.name);
	});
}
// src/dom/insert.ts
var placements = /* @__PURE__ */ new Set([
	"before",
	"after",
	"prepend",
	"append",
	"replaceWith",
	"replaceChildren",
	"textContent"
]);
function createInsert(runtime) {
	return (target, placement, content, options = {}) => {
		const root = runtime.root;
		if (!root || getNodeOwner(root)?.runtime !== runtime) throw createError("$insert requires an active mounted Brio root.");
		const node = isString(target) ? root.matches(target) ? root : root.querySelector(target) : target;
		if (!isInstanceOf(node, Node) || !root.contains(node) && getNodeOwner(node)?.runtime.root !== root) throw createTypeError("$insert target must resolve to a node inside this app root.");
		const targetOwner = getNodeOwner(node);
		if (targetOwner && targetOwner.runtime.app !== runtime.app) throw createError("$insert cannot target content owned by another Brio app.");
		if (!options || !isObjectType(options) || isArray(options)) throw createTypeError("$insert options must be an object.");
		if (!placements.has(placement)) throw createTypeError(`Invalid $insert placement "${placement}".`);
		const siblingPlacement = placement === "before" || placement === "after" || placement === "replaceWith";
		if (siblingPlacement && node === root) throw createError("$insert cannot insert beside or replace a mount root.");
		if ((placement === "before" || placement === "after") && targetOwner?.loopRow) throw createError("$insert cannot insert beside a b-for row; insert inside the row or into the list container instead.");
		if (placement === "replaceWith" && targetOwner?.structuralRoot) throw createError("$insert cannot replace a root managed by b-if or b-for; replace its enclosing container instead.");
		const container = siblingPlacement ? getParent(node) : node;
		if (!isInstanceOf(container, Element)) throw createTypeError("This $insert placement requires an element container.");
		const containerOwner = getNodeOwner(container);
		if (!containerOwner || containerOwner.runtime.app !== runtime.app || containerOwner.scope.disposed) throw createError("$insert destination has no active context owned by this app.");
		if (containerOwner.controlsChildren) throw createError("$insert cannot modify a container whose content is controlled by a directive.");
		if (!isString(content) && !isInstanceOf(content, Node)) throw createTypeError("$insert content must be an HTML string or a node to clone.");
		const document = getOwnerDocument(container);
		const fragment = document.createDocumentFragment();
		if (placement === "textContent") fragment.append(document.createTextNode(isString(content) ? content : content.textContent ?? ""));
		else if (isString(content)) {
			const template = document.createElement(TEMPLATE);
			template.innerHTML = getTrustedHTMLString(trustedHTML(content));
			fragment.append(template.content);
		} else {
			const supportedTypes = [
				Node.ELEMENT_NODE,
				Node.TEXT_NODE,
				Node.COMMENT_NODE,
				Node.DOCUMENT_FRAGMENT_NODE
			];
			if (!includesItem(supportedTypes, getNodeType(content))) throw createTypeError("$insert can clone elements, text, comments, or document fragments.");
			fragment.append(document.importNode(content, true));
		}
		let context = options.data === void 0 ? containerOwner.context : createExpressionScope({ $data: createScopedState(options.data, containerOwner.context.$data) }, containerOwner.context);
		if (containerOwner.runtime.untrusted) context = createExpressionScope({ [UNTRUSTED]: true }, context);
		const previous = placement === "replaceWith" ? [node] : placement === "replaceChildren" || placement === "textContent" ? arrayFrom(getChildNodes(container)) : [];
		const reference = placement === "before" ? node : placement === "after" || placement === "replaceWith" ? getNextSibling(node) : placement === "prepend" ? container.firstChild : null;
		disposeNodes(previous);
		const range = createDomRange(document, "insert");
		const { start, end } = range;
		const children = arrayFrom(getChildNodes(fragment));
		fragment.prepend(start);
		fragment.append(end);
		const scope = createScope(containerOwner.scope);
		let removed = false;
		const handle = {
			get nodes() {
				return range.nodes();
			},
			get removed() {
				return removed;
			},
			remove() {
				scope.dispose();
			}
		};
		onDispose(scope, () => {
			removed = true;
			const current = range.nodes();
			try {
				disposeNodes(current);
			} finally {
				removeElement(range);
			}
		});
		try {
			if (placement === "replaceChildren" || placement === "textContent") container.replaceChildren(fragment);
			else {
				insertBefore(container, fragment, reference?.parentNode === container ? reference : null);
				previous.forEach((child) => removeChild(getParent(child), child));
			}
			scope.run(() => {
				ownNode(start, context, containerOwner.runtime);
				ownNode(end, context, containerOwner.runtime);
				if (placement !== "textContent") withHydration(container, () => {
					for (const child of children) if (getParent(child) === container) hydrateNode(child, context, containerOwner.runtime);
				});
			});
		} catch (error) {
			try {
				removeElement(handle);
			} catch (cleanupError) {
				throw combinedError("Brio insertion and cleanup both failed.", [error, cleanupError]);
			}
			throw error;
		}
		return handle;
	};
}
// src/dom/interpolation.ts
var interpolationRegex = /\$\{([^}]+)\}/g;
var parsedTemplates = /* @__PURE__ */ new Map();
var parse = (text) => {
	let parts = parsedTemplates.get(text);
	if (!parts) {
		parts = text.split(interpolationRegex);
		parsedTemplates.set(text, parts);
		if (parsedTemplates.size > 500) deleteItem(parsedTemplates, parsedTemplates.keys().next().value);
	}
	return parts;
};
function interpolateText(text, context) {
	const parts = parse(text);
	let result = parts[0];
	for (let index = 1; index < getLength(parts); index += 2) {
		const value = evaluate(parts[index], context, "text interpolation");
		result += (value === null || value === void 0 ? "" : String(value)) + parts[index + 1];
	}
	return result;
}
// src/dom/directives/model.ts
function handleModel(element, expression, modifiers, context) {
	if (!(isInstanceOf(element, HTMLInputElement) || isInstanceOf(element, HTMLTextAreaElement) || isInstanceOf(element, HTMLSelectElement))) throw createTypeError("b-model can only be used on input, textarea, and select elements.");
	const isLazy = Boolean(modifiers.lazy);
	const isTrim = Boolean(modifiers.trim);
	const isNumber = Boolean(modifiers.number);
	const formatValue = (val) => {
		let res = isTrim ? val.trim() : val;
		if (isNumber) {
			const parsed = parseFloat(res);
			return isNaN(parsed) ? res : parsed;
		}
		return res;
	};
	const updateState = () => {
		const input = element;
		const current = evaluate(expression, context, "b-model", element);
		if (isInstanceOf(element, HTMLSelectElement) && element.multiple) assign(expression, context, arrayFrom(element.selectedOptions, (option) => formatValue(option.value)), "b-model", element);
		else if (input.type === "checkbox" && isArray(current)) {
			const values = current.slice();
			const formattedVal = formatValue(input.value);
			const index = values.indexOf(formattedVal);
			if (input.checked && index < 0) values.push(formattedVal);
			else if (!input.checked && index >= 0) values.splice(index, 1);
			assign(expression, context, values, "b-model", element);
		} else if (input.type === "checkbox") assign(expression, context, input.checked, "b-model", element);
		else if (input.type === "radio") {
			if (input.checked) assign(expression, context, formatValue(input.value), "b-model", element);
		} else assign(expression, context, formatValue(element.value), "b-model", element);
	};
	const eventName = isLazy ? "change" : "input";
	addEventListener(element, eventName, updateState);
	if (!isLazy && (isInstanceOf(element, HTMLInputElement) && (element.type === "checkbox" || element.type === "radio") || isInstanceOf(element, HTMLSelectElement))) addEventListener(element, "change", updateState);
	onCleanup(() => {
		removeEventListener(element, eventName, updateState);
		removeEventListener(element, "change", updateState);
	});
	const updateElement = (value) => {
		const input = element;
		if (isInstanceOf(element, HTMLSelectElement) && element.multiple && isArray(value)) {
			const selected = new Set(value.map(String));
			for (const option of arrayFrom(element.options)) option.selected = selected.has(option.value);
		} else if (input.type === "checkbox") input.checked = isArray(value) ? includesItem(value, formatValue(input.value)) : Boolean(value);
		else if (input.type === "radio") input.checked = ObjectConstructor.is(value, formatValue(input.value));
		else if (element.value !== String(value ?? "")) writeValue(element, String(value ?? ""));
	};
	const start = () => {
		effect(() => updateElement(evaluate(expression, context, "b-model", element)));
	};
	if (isInstanceOf(element, HTMLSelectElement)) {
		const observer = new MutationObserver(() => updateElement(evaluate(expression, context, "b-model", element)));
		observer.observe(element, {
			childList: true,
			subtree: true
		});
		onCleanup(() => observer.disconnect());
		return start;
	}
	start();
}
// src/dom/directives/if.ts
function handleIf(element, expression, modifiers, context, runtime, hydrateNodeFn) {
	const parent = getParent(element);
	if (!parent) throw createError("b-if requires an element with a parent node.");
	if (objectKeys(modifiers).some((name) => !includesItem(["hide", "detach"], name))) throw createSyntaxError("b-if supports only .hide and .detach modifiers.");
	if (modifiers.hide && modifiers.detach) throw createSyntaxError("b-if.hide and b-if.detach cannot be combined.");
	const preserved = Boolean(modifiers.hide || modifiers.detach);
	const branches = [];
	const originals = [];
	const addBranch = (node, condition) => {
		const attributes = arrayFrom(node[ATTRIBUTES]);
		const conditional = attributes.filter((attribute) => includesItem([
			"b-if",
			"b-else-if",
			"b-else"
		], extractModifiers(attribute.name).baseName));
		if (getLength(conditional) !== 1) throw createSyntaxError("An element can have only one conditional directive.");
		if (node !== element && getLength(objectKeys(extractModifiers(conditional[0].name).modifiers))) throw createSyntaxError("Conditional modifiers belong only on the leading b-if, not b-else-if or b-else.");
		if (modifiers.hide && (node.localName === "template" || attributes.some((attribute) => includesItem([
			"b-for",
			"b-template",
			"template"
		], extractModifiers(attribute.name).baseName)))) throw createSyntaxError("b-if.hide requires a concrete branch element; wrap b-for or b-template in another element or use .detach.");
		const template = cloneProjectedNode(node);
		removeAttribute(template, conditional[0].name);
		if (template.localName === "template") template.setAttribute("b-template", "");
		originals.push(node);
		branches.push({
			template,
			expression: condition
		});
	};
	addBranch(element, expression);
	const nextBranch = (node) => {
		let next = getNextSibling(node);
		while (next && (getNodeType(next) === Node.COMMENT_NODE || getNodeType(next) === Node.TEXT_NODE && !next.textContent?.trim())) next = getNextSibling(next);
		return next?.nodeType === Node.ELEMENT_NODE ? next : null;
	};
	let sibling = nextBranch(element);
	let ended = false;
	while (sibling) {
		const conditional = arrayFrom(sibling[ATTRIBUTES]).find((attribute) => includesItem(["b-else-if", "b-else"], extractModifiers(attribute.name).baseName));
		if (!conditional) break;
		if (ended) throw createSyntaxError("b-else must be the last branch of a b-if chain.");
		ended = extractModifiers(conditional.name).baseName === "b-else";
		addBranch(sibling, ended ? void 0 : conditional.value);
		sibling = nextBranch(sibling);
	}
	const output = ownElementRange(element, context, runtime);
	const placeholder = output.start;
	removeElement(element);
	originals.slice(1).forEach(removeElement);
	let stopCondition;
	onCleanup(() => stopCondition?.());
	const selectBranch = () => branches.findIndex((candidate) => candidate.expression === void 0 || Boolean(evaluate(candidate.expression, context, candidate === branches[0] ? "b-if" : "b-else-if", candidate.template)));
	const instances = /* @__PURE__ */ new Map();
	const anchors = [];
	let active;
	let activeBranch = -1;
	let initialized = false;
	const createAnchor = () => {
		const anchor = getOwnerDocument(element).createComment("brio:if:branch");
		ownNode(anchor, context, runtime);
		anchors.push(anchor);
		return anchor;
	};
	const destroy = (instance) => {
		deleteItem(instances, instance.index);
		cancelTransition(instance.element);
		try {
			instance.scope.dispose();
		} finally {
			removeElement(instance.output);
		}
	};
	onCleanup(() => {
		const errors = [];
		for (const instance of instances.values()) try {
			destroy(instance);
		} catch (error) {
			errors.push(error);
		}
		anchors.forEach(removeElement);
		removeElement(placeholder);
		if (getLength(errors)) throw combinedError("Conditional branch cleanup failed.", errors);
	});
	const deactivate = (instance, animate) => {
		const current = instance.element;
		const name = getTransitionName(current);
		const finish = () => {
			if (!preserved) destroy(instance);
			else if (modifiers.hide) current.style.display = "none";
			else instance.output.detach();
		};
		if (animate && name && current.isConnected) leaveTransition(current, name, finish);
		else {
			cancelTransition(current);
			finish();
		}
	};
	const createInstance = (index, visible, anchor = placeholder) => {
		const current = cloneProjectedNode(branches[index].template);
		const scope = createScope();
		const destination = visible || modifiers.hide ? getParent(anchor) : getOwnerDocument(element).createDocumentFragment();
		insertBefore(destination, current, destination === getParent(anchor) ? getNextSibling(anchor) : null);
		const range = scope.run(() => ownElementRange(current, context, runtime));
		const instance = {
			index,
			element: current,
			scope,
			anchor,
			output: range,
			display: current.style.display === "none" ? "" : current.style.display
		};
		instances.set(index, instance);
		if (modifiers.hide) current.style.display = visible ? instance.display : "none";
		try {
			instance.scope.run(() => hydrateNodeFn(current, context, runtime));
			const owner = getNodeOwner(current);
			if (owner) owner.structuralRoot = true;
			if (preserved && range.start.isConnected && !includesItem(output.nodes(), range.start)) {
				instance.anchor = createAnchor();
				range.start.before(instance.anchor);
			}
			if (!visible) deactivate(instance, false);
			return instance;
		} catch (error) {
			try {
				destroy(instance);
			} catch (cleanupError) {
				throw combinedError("Conditional hydration and cleanup both failed.", [error, cleanupError]);
			}
			throw error;
		}
	};
	const activate = (index, animate) => {
		const instance = instances.get(index);
		if (!instance) return createInstance(index, true);
		const current = instance.element;
		if (modifiers.hide) current.style.display = instance.display;
		else if (getParent(instance.output.start)?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && getParent(instance.anchor)) instance.output.moveBefore(getParent(instance.anchor), getNextSibling(instance.anchor));
		const name = getTransitionName(current);
		if (animate && name) enterTransition(current, name);
		else cancelTransition(current);
		return instance;
	};
	stopCondition = effect(() => {
		let selected = selectBranch();
		const initial = !initialized;
		initialized = true;
		if (initial && preserved) {
			let cursor = placeholder;
			for (const index of branches.keys()) {
				const anchor = createAnchor();
				insertBefore(parent, anchor, getNextSibling(cursor));
				const instance = createInstance(index, index === selected, anchor);
				cursor = getParent(instance.output.end) === parent ? instance.output.end : anchor;
			}
			activeBranch = selected;
			active = instances.get(selected);
			selected = selectBranch();
		}
		if (selected === activeBranch) return;
		const previous = active;
		active = void 0;
		activeBranch = selected;
		if (previous) deactivate(previous, !initial);
		if (selected >= 0) active = activate(selected, !initial);
	});
}
// src/dom/directives/for.ts
/** Indexes of a longest strictly increasing run of non-negative positions (O(n log n)). */
var longestIncreasing = (positions) => {
	const tails = [];
	const previous = [];
	positions.forEach((position, index) => {
		if (position < 0) return;
		let low = 0;
		let high = getLength(tails);
		while (low < high) {
			const middle = low + high >> 1;
			if (positions[tails[middle]] < position) low = middle + 1;
			else high = middle;
		}
		previous[index] = low ? tails[low - 1] : -1;
		tails[low] = index;
	});
	const stable = /* @__PURE__ */ new Set();
	for (let index = getLength(tails) ? tails[getLength(tails) - 1] : -1; index >= 0; index = previous[index]) stable.add(index);
	return stable;
};
var enumerate = (value) => {
	if (value === null || value === void 0) return { items: [] };
	if (isArray(value) || isObjectType(value) && Symbol.iterator in value) return { items: arrayFrom(value) };
	if (isObjectType(value)) {
		const entries = objectEntries(value);
		return {
			keys: entries.map((entry) => entry[0]),
			items: entries.map((entry) => entry[1])
		};
	}
	if (isNumber(value) && Number.isInteger(value) && value >= 0) return { items: arrayFrom({ length: value }, (_, index) => index + 1) };
	throw createTypeError("b-for expects an array, iterable, object, or non-negative integer.");
};
function handleFor(element, expression, _modifiers, context, runtime, hydrateNodeFn) {
	if (!getParent(element)) throw createError("b-for requires an element with a parent node.");
	const parsed = /^\s*([A-Za-z_$][\w$]*)(?:\s*,\s*([A-Za-z_$][\w$]*))?\s+in\s+([\s\S]+)$/.exec(expression);
	if (!parsed) throw createSyntaxError(`Invalid b-for expression "${expression}". Use "item in $data.items".`);
	const [, itemName, indexName = "$index", collectionExpression] = parsed;
	if (itemName === "$parent" || indexName === "$parent") throw createSyntaxError($PARENT + " is reserved for Brio loop ancestry.");
	const keyExpression = getAttribute(element, "b-key");
	const output = ownElementRange(element, context, runtime);
	const placeholder = output.start;
	const template = cloneProjectedNode(element);
	removeAttribute(template, "b-for");
	removeAttribute(template, "b-key");
	if (template.localName === "template") template.setAttribute("b-template", "");
	removeElement(element);
	const anchorless = template.localName !== "template" && !arrayFrom(template["attributes"]).some(({ name }) => {
		const { baseName } = extractModifiers(name);
		return baseName === "b-teleport" || baseName === "b-template";
	});
	const animated = arrayFrom(template[ATTRIBUTES]).some(({ name }) => {
		const { baseName } = extractModifiers(name);
		return baseName === "b-transition";
	});
	const rows = /* @__PURE__ */ new Map();
	const portals = [];
	let ordered = [];
	let placed = /* @__PURE__ */ new Map();
	let reconciling = false;
	const reconcilePositions = () => {
		if (reconciling) return;
		const used = /* @__PURE__ */ new Set();
		const destinations = /* @__PURE__ */ new Map();
		for (const row of ordered) {
			const destination = row.output.destination;
			if (!destination) continue;
			let portal = portals.find((candidate) => candidate.destination.target === destination.target && candidate.destination.placement === destination.placement);
			if (!portal) {
				const range = createDomRange(getOwnerDocument(element), "for:portal");
				range.redirect(destination, output.end);
				portal = {
					destination,
					range
				};
				portals.push(portal);
				output.addPortal(range);
			}
			used.add(portal.range);
			destinations.set(row, portal.range);
		}
		const references = /* @__PURE__ */ new Map([[output, output.end]]);
		for (const portal of portals) references.set(portal.range, portal.range.end);
		const stable = longestIncreasing(ordered.map((row) => destinations.has(row) || row.output.detached ? -1 : placed.get(row) ?? -1));
		const doc = getOwnerDocument(element);
		const active = doc.activeElement;
		let selection;
		try {
			if (active) selection = [
				active.selectionStart,
				active.selectionEnd,
				active.selectionDirection
			];
		} catch {}
		for (let index = getLength(ordered) - 1; index >= 0; index--) {
			const row = ordered[index];
			const destination = destinations.get(row) ?? output;
			if (!stable.has(index)) row.output.moveBefore(getParent(destination.end), references.get(destination) ?? null);
			references.set(destination, row.output.start);
		}
		if (active && active !== doc.activeElement && active.isConnected) {
			active.focus({ preventScroll: true });
			try {
				if (selection && selection[0] !== null) active.setSelectionRange(selection[0], selection[1], selection[2] ?? void 0);
			} catch {}
		}
		placed = /* @__PURE__ */ new Map();
		for (const row of ordered) if (!destinations.has(row)) placed.set(row, placed.size);
		for (let index = getLength(portals) - 1; index >= 0; index--) if (!used.has(portals[index].range)) {
			output.removePortal(portals[index].range);
			portals.splice(index, 1);
		}
	};
	const clearAll = () => {
		const host = getParent(output.end);
		const kept = [];
		let blank = true;
		for (let node = host.firstChild; node; node = getNextSibling(node)) {
			if (node === output.start) node = output.end;
			else if (node.nodeType !== Node.TEXT_NODE || (node.nodeValue ?? "").trim()) {
				blank = false;
				break;
			}
			kept.push(node);
			if (getLength(kept) > 16) {
				blank = false;
				break;
			}
		}
		if (!blank || getLength(getChildNodes(host)) !== rows.size + getLength(kept) + 1) return;
		try {
			for (const row of rows.values()) row.scope.dispose();
		} finally {
			rows.clear();
			host.textContent = "";
			for (const node of kept) {
				if (node === output.end) host.appendChild(output.start);
				host.appendChild(node);
			}
		}
	};
	onCleanup(() => {
		const errors = [];
		for (const row of rows.values()) try {
			row.scope.dispose();
		} catch (error) {
			errors.push(error);
		} finally {
			removeElement(row.output);
		}
		rows.clear();
		removeElement(placeholder);
		if (getLength(errors)) throw new AggregateError(errors, "One or more repeated items failed to dispose.");
	});
	effect(() => {
		reconciling = true;
		const before = animated ? measureMoves(arrayFrom(rows.values(), (row) => row.element)) : void 0;
		try {
			const { items, keys } = enumerate(evaluate(collectionExpression, context, "b-for", element));
			const nextKeys = /* @__PURE__ */ new Set();
			const probe = { $parent: context.$for };
			const keyContext = keyExpression ? createExpressionScope({ $for: probe }, context) : void 0;
			const rowKeys = [];
			let survivors = 0;
			for (let position = 0; position < getLength(items); position++) {
				let evaluatedKey = keys ? keys[position] : position;
				if (keyContext) {
					probe[itemName] = items[position];
					probe[indexName] = evaluatedKey;
					evaluatedKey = evaluate(keyExpression, keyContext, "b-key", element);
				}
				if (!isString(evaluatedKey) && !isNumber(evaluatedKey)) throw createTypeError("b-key must evaluate to a string or number.");
				if (nextKeys.has(evaluatedKey)) throw createError(`Duplicate b-for key "${evaluatedKey}" from b-key="${keyExpression}".`);
				nextKeys.add(evaluatedKey);
				rowKeys.push(evaluatedKey);
				if (rows.has(evaluatedKey)) survivors++;
			}
			if (!survivors && rows.size && anchorless && !getLength(portals)) clearAll();
			ordered = [];
			for (let position = 0; position < getLength(items); position++) {
				const item = items[position];
				const index = keys ? keys[position] : position;
				const evaluatedKey = rowKeys[position];
				let row = rows.get(evaluatedKey);
				if (!row) {
					const rowState = createScopedState({
						[itemName]: item,
						[indexName]: index
					}, context.$for);
					const rowContext = defineLazyRefs(createExpressionScope({ $for: rowState }, context));
					const rowElement = cloneProjectedNode(template);
					const rowScope = createScope();
					insertBefore(getParent(output.end), rowElement, output.end);
					const range = anchorless ? createElementRange(rowElement) : rowScope.run(() => ownElementRange(rowElement, rowContext, runtime));
					range.onRedirect(reconcilePositions);
					row = {
						element: rowElement,
						context: rowContext,
						values: rowState,
						item,
						index,
						scope: rowScope,
						key: evaluatedKey,
						output: range
					};
					rows.set(evaluatedKey, row);
					try {
						rowScope.run(() => hydrateNodeFn(rowElement, rowContext, runtime));
					} catch (error) {
						deleteItem(rows, evaluatedKey);
						try {
							rowScope.dispose();
						} catch (cleanupError) {
							throw combinedError("Loop hydration and cleanup both failed.", [error, cleanupError]);
						} finally {
							removeElement(range);
						}
						throw error;
					}
					const owner = getNodeOwner(rowElement);
					if (owner) owner.structuralRoot = owner.loopRow = true;
				} else {
					if (row.item !== item) row.values[itemName] = row.item = item;
					if (row.index !== index) row.values[indexName] = row.index = index;
				}
				ordered.push(row);
			}
			for (const [key, row] of rows) {
				if (nextKeys.has(key)) continue;
				try {
					row.scope.dispose();
				} finally {
					removeElement(row.output);
					deleteItem(rows, key);
				}
			}
		} finally {
			reconciling = false;
		}
		reconcilePositions();
		if (before) moveTransitions(before);
	});
}
// src/dom/directives/html.ts
function handleHtml(element, expression, modifiers, context, runtime, hydrateChildrenFn) {
	let contentScope;
	onCleanup(() => contentScope?.dispose());
	effect(() => {
		const html = evaluate(expression, context, "b-html", element);
		if (modifiers.hydrate && !isTrustedHTML(html)) throw createTypeError("b-html.hydrate requires a trustedHTML() value.");
		const htmlStr = isTrustedHTML(html) ? getTrustedHTMLString(html) : String(html ?? "");
		contentScope?.dispose();
		contentScope = void 0;
		const template = document.createElement(TEMPLATE);
		template.innerHTML = htmlStr;
		element.replaceChildren(template.content);
		if (modifiers.hydrate) {
			contentScope = createScope();
			const content = runtime.untrusted ? createExpressionScope({ [UNTRUSTED]: true }, context) : context;
			contentScope.run(() => hydrateChildrenFn(element, content, runtime));
		}
	});
}
function handleText(element, expression, context) {
	let last;
	effect(() => {
		const value = evaluate(expression, context, "b-text", element);
		const text = value === null || value === void 0 ? "" : String(value);
		if (text !== last) element.textContent = last = text;
	});
}
// src/dom/directives/data.ts
function handleData(element, expression, _modifiers, parentContext) {
	const context = createExpressionScope({ $el: element }, parentContext);
	if (!expression.trim()) return context;
	const data = evaluate(expression, context, "b-data", element);
	if (data === null || !isObjectType(data)) throw createTypeError("b-data must evaluate to an object.");
	const scopeObj = {
		$data: createScopedState(data, parentContext.$data),
		$el: element
	};
	return createExpressionScope(scopeObj, parentContext);
}
// src/dom/directives/provide.ts
function handleProvide(expression, context) {
	const $provided = createProvidedValues(() => evaluate(expression, context, "b-provide"), context.$provided);
	return createExpressionScope({ $provided }, context);
}
// src/dom/directives/id.ts
var idSeq = 0;
var activeIds = /* @__PURE__ */ new Set();
function handleId(_element, expression, _modifiers, context) {
	const evaluated = expression ? evaluate(expression, context, "b-id") : ["id"];
	const idList = isArray(evaluated) ? evaluated : [String(evaluated)];
	const idMap = {};
	for (const name of idList) {
		const generated = `brio-${++idSeq}`;
		activeIds.add(generated);
		idMap[name] = generated;
	}
	onCleanup(() => {
		for (const val of ObjectConstructor.values(idMap)) deleteItem(activeIds, val);
	});
	return createExpressionScope({ $id: idMap }, context);
}
// src/dom/directives/teleport.ts
function handleTeleport(element, expression, modifiers, context) {
	if (getLength(objectKeys(modifiers))) throw createSyntaxError(B_TELEPORT + " does not support modifiers.");
	const owner = getNodeOwner(element);
	if (!owner) throw createError(B_TELEPORT + " requires an owned Brio element.");
	const range = ownElementRange(element, context, owner.runtime);
	const placeholder = getOwnerDocument(element).createComment("brio:" + TELEPORT);
	ownNode(placeholder, owner.context, owner.runtime);
	getParent(range.start)?.insertBefore(placeholder, range.start);
	getNodeOwner(range.start)[TELEPORT] = {
		source: placeholder,
		end: range.end
	};
	let stop;
	let cancelPending;
	onCleanup(() => {
		stop?.();
		cancelPending?.();
		removeElement(range);
		removeElement(placeholder);
	});
	let lastTarget;
	let lastPlacement;
	let missingSelector;
	stop = effect(() => {
		cancelPending?.();
		cancelPending = void 0;
		const value = evaluate(expression, context, B_TELEPORT, element);
		let target = value;
		let placement = "after";
		if (isArray(value)) {
			if (getLength(value) !== 2) throw createTypeError(B_TELEPORT + " expects a [target, placement] pair.");
			[target, placement] = value;
		}
		if (placement !== "before" && placement !== "after" && placement !== "prepend" && placement !== "append") throw createTypeError(B_TELEPORT + " placement must be before, after, prepend, or append.");
		if (isString(target)) {
			const selector = target;
			target = getOwnerDocument(element).querySelector(selector);
			if (!target) {
				if (missingSelector !== selector) console.warn(B_TELEPORT + ` target "${selector}" not found.`);
				missingSelector = selector;
			} else missingSelector = void 0;
		} else missingSelector = void 0;
		if (target !== null && target !== void 0 && !isInstanceOf(target, getOwnerDocument(element).defaultView.Element)) throw createTypeError(B_TELEPORT + " target must be an Element, selector string, null, or undefined.");
		const resolved = target;
		if (resolved) {
			if (range.nodes(true).some((node) => node === resolved || node.contains(resolved))) throw createError(B_TELEPORT + " cannot target its own rendered output.");
			if ((placement === "append" || placement === "prepend") && resolved.localName === "template") throw createError(B_TELEPORT + " cannot insert children into a native template.");
			const { parent } = portalPosition({
				target: resolved,
				placement
			});
			if (getNodeOwner(parent)?.controlsChildren) throw createError(B_TELEPORT + " cannot insert into a container whose content is controlled by a directive.");
			const targetOwner = getNodeOwner(resolved);
			let pending = getPendingHydration(resolved);
			if (!targetOwner) for (let ancestor = getParent(resolved); ancestor && !pending; ancestor = getParent(ancestor)) pending = getPendingHydration(ancestor);
			if (pending) {
				const retry = () => stop?.run();
				pending.add(retry);
				cancelPending = () => {
					deleteItem(pending, retry);
				};
				return;
			}
		}
		if (lastTarget === resolved && lastPlacement === placement) return;
		range.redirect(resolved ? {
			target: resolved,
			placement
		} : void 0, placeholder);
		lastTarget = resolved;
		lastPlacement = placement;
	});
}
// src/dom/directives/template.ts
function handleTemplate(element, _expression, _modifiers, context, runtime, hydrateNodeFn) {
	ownElementRange(element, context, runtime);
	const isTemplateTag = element.tagName.toLowerCase() === TEMPLATE;
	const fragment = isTemplateTag ? cloneProjectedNode(element.content) : getOwnerDocument(element).createDocumentFragment();
	if (!isTemplateTag) while (element.firstChild) fragment.appendChild(element.firstChild);
	const parent = getParent(element);
	if (!parent) throw createError("b-template requires an element with a parent node.");
	const insertedNodes = arrayFrom(getChildNodes(fragment));
	insertBefore(parent, fragment, element);
	removeElement(element);
	withHydration(parent, () => {
		for (const node of insertedNodes) if (getParent(node) === parent) hydrateNodeFn(node, context, runtime);
	});
}
// src/dom/directives/effect.ts
function handleEffect(element, expression, _modifiers, context) {
	effect(() => {
		evaluate(expression, context, "b-effect", element);
	});
}
// src/dom/directives/script.ts
function handleScript(element, _expression, _modifiers, context) {
	if (element.tagName.toLowerCase() !== "script") throw createTypeError("b-script can only be used on script elements.");
	const raw = (element.textContent || "").trim();
	if (!raw) throw createSyntaxError("b-script requires a function expression.");
	const $context = createExpressionScope({ onCleanup }, context);
	try {
		const result = evaluateFunction(raw, $context, element)($context);
		if (isInstanceOf(result, Promise)) return result.then(() => {}, (error) => {
			throw directiveError("Brio b-script execution failed", error, "b-script", element);
		});
	} catch (error) {
		throw directiveError("Brio b-script execution failed", error, "b-script", element);
	}
}
// src/dom/bindings.ts
var inserts = /* @__PURE__ */ new WeakMap();
var getInsert = (runtime) => {
	let insert = inserts.get(runtime);
	if (!insert) inserts.set(runtime, insert = createInsert(runtime));
	return insert;
};
var componentNamePattern$1 = /^[a-z][a-z0-9]*-[a-z0-9-]+$/;
var conditionalNames = /* @__PURE__ */ new Set([
	"b-if",
	"b-else-if",
	"b-else"
]);
var childControllingNames = /* @__PURE__ */ new Set([
	"b-text",
	"b-html",
	"b-router-outlet"
]);
var fragmentNames = /* @__PURE__ */ new Set([
	"b-template",
	"b-teleport",
	"b-effect"
]);
var passiveNames = /* @__PURE__ */ new Set([
	"b-key",
	"b-app",
	"b-app-props"
]);
function hydrateChildren(element, context, runtime) {
	withHydration(element, () => {
		for (const child of snapshotList(getChildNodes(element))) if (getParent(child) === element && !getNodeOwner(child)) hydrateNode(child, context, runtime);
	});
}
function hydrateTextNode(node, context) {
	const raw = node.nodeValue ?? "";
	if (!raw.includes("${")) return;
	let last;
	effect(() => {
		const text = interpolateText(raw, context);
		if (text !== last) node.nodeValue = last = text;
	});
}
function hydrateNode(node, parentContext, runtime) {
	if (getNodeOwner(node)) throw createError("Cannot hydrate an already hydrated Brio node.");
	const type = getNodeType(node);
	if (type !== Node.ELEMENT_NODE && (type !== Node.TEXT_NODE || runtime.textInterpolation === false || !(node.nodeValue ?? "").includes("${"))) return;
	parentContext = takeProjectedContext(node) ?? parentContext;
	if (type === Node.TEXT_NODE && parentContext[UNTRUSTED]) return;
	if (!("$ref" in parentContext)) parentContext = createExpressionScope({ $ref: createRefs() }, parentContext);
	const scope = createScope();
	setScopeNode(scope, node);
	try {
		withHydration(node, () => scope.run(() => {
			ownNode(node, parentContext, runtime);
			hydrateOwnedNode(node, parentContext, runtime);
		}));
	} catch (error) {
		throw locate(error, node);
	}
}
function elementContext(element, parentContext, runtime) {
	const own = { $el: element };
	if (!parentContext.$stores) own.$stores = emptyContextValues;
	if (!parentContext.$provided) own.$provided = emptyContextValues;
	if (runtime.root) {
		const insert = getInsert(runtime);
		if (parentContext.$insert !== insert) own.$insert = insert;
	}
	return createExpressionScope(own, parentContext);
}
function hydrateOwnedNode(node, parentContext, runtime) {
	if (getNodeType(node) === Node.TEXT_NODE) {
		hydrateTextNode(node, parentContext);
		return;
	}
	if (getNodeType(node) !== Node.ELEMENT_NODE) return;
	const element = node;
	if (parentContext[UNTRUSTED]) {
		runtime.untrusted(element, parentContext, runtime);
		return;
	}
	if (!getLength(element["attributes"]) && !element.localName.includes("-") && element.localName !== "script") {
		const context = elementContext(element, parentContext, runtime);
		getNodeOwner(element).context = context;
		hydrateChildren(element, context, runtime);
		return;
	}
	removeAttribute(element, "b-cloak");
	if (element.hasAttribute("b-ignore") || element.hasAttribute("ignore")) {
		getNodeOwner(element).controlsChildren = true;
		return;
	}
	const attributes = snapshotList(element[ATTRIBUTES]);
	const parsed = attributes.map((attribute) => extractModifiers(attribute.name));
	const conditionalAttributes = attributes.filter((_, index) => conditionalNames.has(parsed[index].baseName));
	if (getLength(conditionalAttributes) > 1) throw createSyntaxError("An element can have only one conditional directive.");
	const ifAttr = conditionalAttributes[0];
	if (ifAttr && extractModifiers(ifAttr.name).baseName === "b-if") {
		handleIf(element, ifAttr.value, extractModifiers(ifAttr.name).modifiers, parentContext, runtime, hydrateNode);
		return;
	}
	if (ifAttr) throw createSyntaxError("b-else-if and b-else require an adjacent preceding b-if branch.");
	const fragmentTemplate = isFragmentTemplate(element);
	let context = elementContext(element, parentContext, runtime);
	const dataAttr = getAttribute(element, "b-data");
	if (dataAttr !== null) {
		context = handleData(element, dataAttr, {}, context);
		context = createExpressionScope({ $ref: createRefs() }, context);
		removeAttribute(element, "b-data");
	}
	getNodeOwner(element).context = context;
	const forAttr = getAttribute(element, "b-for");
	if (forAttr !== null) {
		const { modifiers } = extractModifiers("b-for");
		handleFor(element, forAttr, modifiers, context, runtime, hydrateNode);
		return;
	}
	const idAttr = getAttribute(element, "b-id");
	if (idAttr !== null) {
		context = handleId(element, idAttr, {}, context);
		removeAttribute(element, "b-id");
		getNodeOwner(element).context = context;
	}
	const provideAttr = getAttribute(element, "b-provide");
	if (provideAttr !== null) {
		context = handleProvide(provideAttr, context);
		removeAttribute(element, "b-provide");
		getNodeOwner(element).context = context;
	}
	const templateAttr = getAttribute(element, "b-template");
	for (const attribute of attributes) {
		const { baseName } = extractModifiers(attribute.name);
		if (baseName === "b-slot" && (element.localName !== "slot" || attribute.name !== "b-slot")) throw createSyntaxError("b-slot requires a <slot> outlet and does not support modifiers.");
	}
	if (element.localName === "slot" && attributes.some((attribute) => extractModifiers(attribute.name).baseName === "b-bind-name")) throw createSyntaxError("Dynamic slot names are not supported. Use a literal name and b-slot to expose values through $slot.");
	if (element.localName === "slot" && element.hasAttribute("b-slot")) {
		hydrateScopedSlot(element, context, runtime, hydrateNode);
		return;
	}
	if (parsed.some(({ baseName }) => childControllingNames.has(baseName))) getNodeOwner(element).controlsChildren = true;
	const refAttributes = attributes.filter((attribute, index) => parsed[index].baseName === "b-ref" || startsWith(attribute.name, "b-ref-"));
	if (getLength(refAttributes)) {
		if (getLength(refAttributes) !== 1 || refAttributes[0].name !== "b-ref") throw createSyntaxError("b-ref does not support arguments or modifiers.");
		const name = refAttributes[0].value.trim();
		if (!name) throw createSyntaxError("b-ref requires a nonempty literal name.");
		if (templateAttr !== null || element.tagName.toLowerCase() === "template") throw createTypeError("b-ref requires a concrete element, not a template wrapper.");
		registerRef(context.$ref, name, element);
		removeAttribute(element, "b-ref");
	}
	if (templateAttr !== null || fragmentTemplate) {
		for (const attribute of arrayFrom(element[ATTRIBUTES])) {
			const { baseName } = extractModifiers(attribute.name);
			if (fragmentNames.has(baseName)) continue;
			if (startsWith(baseName, "b-")) throw createSyntaxError(`${baseName} needs a concrete element, but ${templateAttr !== null ? "b-template" : "<template>"} renders its contents in place without one. Put it on an element inside.`);
		}
		handleTemplate(element, templateAttr ?? "", {}, context, runtime, hydrateNode);
		for (const attribute of arrayFrom(element[ATTRIBUTES])) {
			const { baseName, modifiers } = extractModifiers(attribute.name);
			if (baseName === "b-teleport") handleTeleport(element, attribute.value, modifiers, context);
			else if (baseName === "b-effect") handleEffect(element, attribute.value, modifiers, context);
		}
		return;
	}
	const tagName = element.tagName.toLowerCase();
	const definition = componentNamePattern$1.test(tagName) ? runtime.components.get(tagName) : void 0;
	const registry = runtime.directives;
	const options = collectOptions(element);
	const names = parsed.map(({ baseName, modifiers }) => modifiers.options ? "" : baseName);
	const matches = names.map((name) => findPluginDirective(registry, name));
	const bind = (index) => createBinding(element, attributes[index].name, attributes[index].value, parsed[index].modifiers, options, matches[index], runtime.app, (node) => hydrateNode(node, getNodeOwner(element).context, runtime));
	if (definition) {
		for (let index = 0; index < getLength(attributes); index++) if (matches[index]) throw createSyntaxError(`${attributes[index].name} cannot be used on a component host. Put it on an element inside the component.`);
		mountComponent(element, definition, context, runtime, hydrateNode);
		return;
	}
	for (const attribute of attributes) {
		const { baseName } = extractModifiers(attribute.name);
		if (baseName === "b-props" || startsWith(baseName, "b-prop-")) throw createSyntaxError(`${attribute.name} requires a registered Brio component.`);
		if (startsWith(baseName, "b-attr-")) throw createSyntaxError(`${attribute.name} has been removed. Use b-bind-* for DOM bindings.`);
	}
	const bindings = [];
	if (registry?.scoped) for (let index = 0; index < getLength(attributes); index++) {
		const scope = matches[index]?.definition.scope;
		if (!scope) continue;
		const { name } = attributes[index];
		const added = runHook(scope, element, bindings[index] = bind(index));
		if (added === void 0) continue;
		if (!added || !isObjectType(added)) throw createTypeError(`${name} scope hook must return an object of names or nothing.`);
		context = createExpressionScope(added, context);
		getNodeOwner(element).context = context;
	}
	let skipChildren = false;
	const afterChildren = [];
	const transitionAttr = attributes.find((_, index) => names[index] === "b-transition");
	if (transitionAttr) prepareTransition(element, transitionAttr.value);
	for (let index = 0; index < getLength(attributes); index++) {
		const attribute = attributes[index];
		const attrName = attribute.name;
		const attrValue = attribute.value;
		const { baseName, modifiers } = parsed[index];
		const match = matches[index];
		const addon = match ? void 0 : addonFor(names[index]);
		if (modifiers.options) removeAttribute(element, attrName);
		else if (addon) throw addonError(attrName, addon);
		else if (match) {
			const { definition } = match;
			const binding = bindings[index] ?? bind(index);
			if (definition.children === false) {
				getNodeOwner(element).controlsChildren = true;
				skipChildren = true;
			}
			if (definition.mount) keepCleanup(runHook(definition.mount, element, binding), binding);
			const ready = definition.ready;
			if (ready) afterChildren.push(() => keepCleanup(runHook(ready, element, binding), binding));
			removeAttribute(element, attrName);
		} else if (startsWith(baseName, "b-on-")) {
			handleOn(element, baseName, attrValue, modifiers, context, readOptions(options, baseName, eventModifiers, context, element));
			removeAttribute(element, attrName);
		} else if (startsWith(baseName, "b-bind-")) {
			const start = handleBind(element, baseName, attrValue, modifiers, context);
			if (start) afterChildren.push(start);
			removeAttribute(element, attrName);
		} else if (baseName === "b-model") {
			const start = handleModel(element, attrValue, modifiers, context);
			if (start) afterChildren.push(start);
			removeAttribute(element, attrName);
		} else if (baseName === "b-text") {
			getNodeOwner(element).controlsChildren = true;
			handleText(element, attrValue, context);
			removeAttribute(element, attrName);
			skipChildren = true;
		} else if (baseName === "b-html") {
			getNodeOwner(element).controlsChildren = true;
			handleHtml(element, attrValue, modifiers, context, runtime, hydrateChildren);
			removeAttribute(element, attrName);
			skipChildren = true;
		} else if (baseName === "b-teleport") {
			handleTeleport(element, attrValue, modifiers, context);
			removeAttribute(element, attrName);
		} else if (baseName === "b-transition") {
			handleTransition(element, attrValue, modifiers, context);
			removeAttribute(element, attrName);
		} else if (baseName === "b-effect") {
			handleEffect(element, attrValue, modifiers, context);
			removeAttribute(element, attrName);
		} else if (baseName === "b-script") {
			if (runtime.untrusted) throw createError("b-script is not available in the Brio CSP build. Move the code into component setup.");
			handleScript(element, attrValue, modifiers, context);
			removeAttribute(element, attrName);
		} else if (devtoolsEnabled && startsWith(baseName, "b-") && !passiveNames.has(baseName)) notifyUnknownDirective(attrName, element);
	}
	checkOptionsUsed(options, names);
	if (!skipChildren && tagName !== "script") hydrateChildren(element, context, runtime);
	afterChildren.forEach((start) => start());
}
// src/dom/mount.ts
function hydrateRoot(root, context, runtime) {
	hydrateNode(root, context, runtime);
}
// src/core/shared-plugins.ts
/** Plugins added with the browser global `brio.use()`; every app created afterwards installs them first. */
var sharedPlugins = [];
function checkPlugin(plugin) {
	if (!isFunction(plugin) && !(plugin && isObjectType(plugin))) throw createTypeError("A Brio plugin must be a function or a plugin object.");
}
// src/core/app.ts
var componentNamePattern = /^[a-z][a-z0-9]*-[a-z0-9-]+$/;
var activeMountRoots = /* @__PURE__ */ new Set();
var helperPattern = /^\$[A-Za-z_][\w]*$/;
var reservedHelpers = "$data $el $emit $event $index $props $provided $ref $route $stores $value".split(" ");
/** Builds an app in the given mode. The public `createApp` functions supply the mode for their build. */
function buildApp(mode, options = {}) {
	const { engine, untrusted, checkComponent } = mode;
	const { textInterpolation = true } = options;
	if (!isBoolean(textInterpolation)) throw createTypeError("createApp textInterpolation must be true or false.");
	const appState = state(options.state?.() ?? {});
	const stores = ObjectConstructor.freeze(copyContextValues(options.stores === void 0 ? {} : options.stores, "Brio stores"));
	const components = /* @__PURE__ */ new Map();
	const roots = /* @__PURE__ */ new Set();
	const appScope = createScope();
	let disposed = false;
	const plugins = /* @__PURE__ */ new Set();
	const pluginNames = /* @__PURE__ */ new Set();
	const helpers = {};
	const mountHooks = [];
	let registry;
	let mounted = false;
	const beforeMount = (what) => {
		if (disposed) throw createError(`Cannot register ${what} on a disposed Brio app.`);
		if (mounted) throw createError(`Register ${what} before the app mounts, so every root hydrates with the same directives and helpers.`);
	};
	const installObject = (plugin) => {
		const { name } = plugin;
		if (!isString(name) || !name.trim()) throw createTypeError("A Brio plugin object needs a name.");
		if (pluginNames.has(name)) throw createError(`A different Brio plugin named "${name}" is already installed.`);
		const saved = [
			registry && {
				...registry,
				exact: new Map(registry.exact),
				withArg: [...registry.withArg]
			},
			{ ...helpers },
			new Map(components),
			getLength(mountHooks)
		];
		try {
			for (const definition of plugin.directives ?? []) addDirective(definition, `plugin "${name}"`);
			for (const [helper, value] of objectEntries(plugin.helpers ?? {})) app.helper(helper, value);
			for (const [component, definition] of objectEntries(plugin.components ?? {})) app.component(component, definition);
			if (plugin.onMount) mountHooks.push(plugin.onMount);
			plugin.setup?.(app);
			pluginNames.add(name);
		} catch (error) {
			registry = runtime.directives = saved[0];
			for (const key in helpers) delete helpers[key];
			ObjectConstructor.assign(helpers, saved[1]);
			components.clear();
			saved[2].forEach((definition, key) => components.set(key, definition));
			mountHooks.length = saved[3];
			throw error;
		}
	};
	const addDirective = (definition, owner) => {
		beforeMount("directives");
		registerDirective(registry ??= runtime.directives = createRegistry(), definition, owner);
	};
	const runtime = {
		app: void 0,
		state: appState,
		components,
		router: options.router,
		textInterpolation,
		untrusted
	};
	const app = {
		state: appState,
		get stores() {
			return stores;
		},
		components,
		router: options.router,
		get roots() {
			return roots;
		},
		component(name, definition) {
			if (disposed) throw createError("Cannot register a component on a disposed Brio app.");
			const normalized = name.toLowerCase();
			if (!componentNamePattern.test(normalized)) throw createTypeError(`Component name "${name}" must be a custom-element name such as "user-card".`);
			if (components.has(normalized)) throw createError(`Component "${normalized}" is already registered.`);
			const template = definition.template;
			if (isString(template) ? !template.trim() : template?.localName !== "template") throw createTypeError(`Component "${normalized}" requires a non-empty template string, "#id" selector, or <template> element.`);
			checkComponent?.(normalized, template);
			for (const [prop, type] of objectEntries(definition.props ?? {})) if (!includesItem([
				Boolean,
				Number,
				String
			], type)) throw createTypeError(`Component "${normalized}" prop "${prop}" must be declared as Boolean, Number, or String.`);
			components.set(normalized, definition);
			return app;
		},
		directive(definition) {
			addDirective(definition, "the app");
			return app;
		},
		helper(name, value) {
			beforeMount("helpers");
			if (!isString(name) || !helperPattern.test(name)) throw createTypeError(`Helper name "${String(name)}" must start with "$", such as "$format".`);
			if (includesItem(reservedHelpers, name) || name in helpers) throw createError(`Helper "${name}" is already defined${includesItem(reservedHelpers, name) ? " by Brio" : ""}.`);
			helpers[name] = value;
			return app;
		},
		use(plugin) {
			if (disposed) throw createError("Cannot install a plugin on a disposed Brio app.");
			if (plugins.has(plugin)) return app;
			checkPlugin(plugin);
			plugins.add(plugin);
			const scope = createScope(appScope);
			try {
				scope.run(() => isFunction(plugin) ? plugin(app) : installObject(plugin));
			} catch (error) {
				deleteItem(plugins, plugin);
				try {
					scope.dispose();
				} catch (cleanupError) {
					throw combinedError("Brio plugin installation and cleanup both failed.", [error, cleanupError]);
				}
				throw error;
			}
			return app;
		},
		insert(target, placement, content, insertOptions) {
			if (disposed) throw createError("Cannot insert into a disposed Brio app.");
			const matches = [...roots].filter((handle) => isString(target) ? handle.root.matches(target) || Boolean(handle.root.querySelector(target)) : isInstanceOf(target, Node) && (handle.root.contains(target) || getNodeOwner(target)?.runtime.root === handle.root));
			if (getLength(matches) !== 1) throw createError("Brio insert target must belong to exactly one mounted root of this app.");
			const owner = getNodeOwner(matches[0].root);
			if (!owner) throw createError("Brio insert requires an active mounted Brio root.");
			return createInsert(owner.runtime)(target, placement, content, insertOptions);
		},
		mount(target) {
			if (disposed) throw createError("Cannot mount a disposed Brio app.");
			const root = isString(target) ? document.querySelector(target) : target;
			if (!isInstanceOf(root, Element)) throw createTypeError(`Brio mount target "${String(target)}" did not resolve to an element.`);
			if ([...activeMountRoots].some((mounted) => mounted.contains(root) || root.contains(mounted))) throw createError("Brio mount roots cannot be equal or nested; use one app root with child components.");
			if (arrayFrom(root["attributes"]).some((attribute) => includesItem([
				"b-if",
				"b-for",
				"b-template"
			], attribute.name.split(".")[0]))) throw createError("b-if, b-for and b-template require a container root; wrap the structural directive in another element.");
			const originalAttributes = arrayFrom(root[ATTRIBUTES]).map((attribute) => [attribute.name, attribute.value]);
			const originalChildren = arrayFrom(getChildNodes(root), (child) => child.cloneNode(true));
			const scope = createScope(appScope);
			let unmounted = false;
			const handle = {
				root,
				get unmounted() {
					return unmounted;
				},
				unmount(options = {}) {
					if (unmounted) return;
					unmounted = true;
					try {
						scope.dispose();
					} finally {
						deleteItem(roots, handle);
						deleteItem(activeMountRoots, root);
						notifyRootUnmounted(app, root);
						if (options.restore !== false) {
							for (const attribute of arrayFrom(root.attributes)) removeAttribute(root, attribute.name);
							for (const [name, value] of originalAttributes) root.setAttribute(name, value);
							root.replaceChildren(...originalChildren.map((child) => child.cloneNode(true)));
						}
					}
				}
			};
			mounted = true;
			roots.add(handle);
			activeMountRoots.add(root);
			notifyRootMounted(app, root);
			const context = createExpressionScope({
				...helpers,
				$data: createScopedState(appState),
				$stores: stores,
				$provided: emptyContextValues,
				$ref: createRefs(),
				$route: options.router?.route,
				trustedHTML,
				flush,
				[ENGINE]: engine,
				...untrusted ? { [UNTRUSTED]: true } : {}
			});
			try {
				scope.run(() => {
					if (options.router) {
						const stopRouter = options.router.start(root);
						onCleanup(stopRouter);
					}
					hydrateRoot(root, context, {
						...runtime,
						root
					});
					for (const hook of mountHooks) {
						const cleanup = hook(root, app);
						if (isFunction(cleanup)) onCleanup(cleanup);
					}
				});
			} catch (error) {
				try {
					handle.unmount();
				} catch (cleanupError) {
					throw combinedError("Brio mounting and cleanup both failed.", [error, cleanupError]);
				}
				throw error;
			}
			return handle;
		},
		unmount(options) {
			const errors = [];
			for (const root of [...roots]) try {
				root.unmount(options);
			} catch (error) {
				errors.push(error);
			}
			if (getLength(errors)) throw combinedError("One or more Brio app roots failed to unmount.", errors);
		},
		dispose(options) {
			if (disposed) return;
			let failure;
			try {
				app.unmount(options);
			} catch (error) {
				failure = error;
			}
			disposed = true;
			try {
				appScope.dispose();
			} catch (error) {
				failure = failure === void 0 ? error : combinedError("Brio app unmount and disposal both failed.", [failure, error]);
			}
			components.clear();
			notifyAppDisposed(app);
			if (failure !== void 0) throw failure;
		}
	};
	runtime.app = app;
	try {
		for (const [name, definition] of objectEntries(options.components ?? {})) app.component(name, definition);
		for (const plugin of [
			...sharedPlugins,
			options.router?.plugin,
			...options.plugins ?? []
		]) if (plugin) app.use(plugin);
	} catch (error) {
		try {
			app.dispose();
		} catch (cleanupError) {
			throw combinedError("Brio app initialization and cleanup both failed.", [error, cleanupError]);
		}
		throw error;
	}
	appScope.run(() => notifyAppCreated(app, appState));
	return app;
}
export { hydrateChildren as a, createBinding as c, runHook as d, extractModifiers as f, elementContext as i, findPluginDirective as l, trustedHTML as m, hydrateRoot as n, hydrateNode as o, getNodeOwner as p, componentNamePattern$1 as r, mountComponent as s, buildApp as t, keepCleanup as u };

//# sourceMappingURL=app-C3r9V4kP.js.map