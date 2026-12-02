import { C as isString, T as objectKeys, a as ObjectConstructor, b as isInstanceOf, f as createTypeError, h as includesItem, k as startsWith, m as getLength, p as deleteItem, u as createError } from "./native-acuBzVuv.js";
import { d as removeEventListener, t as addEventListener } from "./native-W8uU_5yv.js";
import { c as untrack, n as effect, t as batch, u as createScope } from "./effect-YQuf7ZAl.js";
import { n as state, t as signal } from "./state-BTYi62MA.js";
// src/core/define.ts
/** Identity helper that types a directive definition for `app.directive()` or a plugin's `directives`. */
var defineDirective = (definition) => definition;
/** Identity helper that types a plugin object for `app.use()`. */
var definePlugin = (plugin) => plugin;
// src/plugins/router.ts
var routerPlugin = {
	name: "brio-router",
	directives: [defineDirective({
		name: "b-router-outlet",
		value: "none",
		children: false,
		mount(element, binding) {
			const app = binding.app;
			const router = app.router;
			if (!router) throw createError("b-router-outlet requires a router on the Brio app.");
			let childScope;
			let child;
			let mountedKey;
			const clear = () => {
				try {
					childScope?.dispose();
				} finally {
					child?.remove();
					childScope = child = mountedKey = void 0;
				}
			};
			binding.onCleanup(clear);
			binding.effect(() => {
				const route = router.current.value;
				const key = route && `${route.component} ${route.path}`;
				if (key === mountedKey) return;
				clear();
				if (!route?.component) return;
				if (!app.components.has(route.component)) throw createError(`No component registered for route "${route.component}".`);
				const page = child = element.ownerDocument.createElement(route.component);
				const scope = childScope = createScope();
				mountedKey = key;
				element.append(page);
				untrack(() => scope.run(() => binding.hydrate(page)));
			});
		}
	})]
};
var MAX_REDIRECTS = 10;
var FALLBACK = "*";
var origin = () => globalThis.location?.origin ?? "http://localhost";
var isAbsolutePath = (path) => isString(path) && startsWith(path, "/") && !startsWith(path, "//") && !/[\\\u0000-\u001f\u007f]/u.test(path);
var hasDotSegments = (path) => path.split("/").some((segment) => includesItem([".", ".."], segment.replace(/%2e/gi, ".")));
var sameRecord = (left, right) => getLength(objectKeys(left)) === getLength(objectKeys(right)) && objectKeys(left).every((key) => left[key] === right[key]);
function normalizeBase(base) {
	if (!isAbsolutePath(base) || /[ ?#]/u.test(base) || hasDotSegments(base) || base.includes("//")) throw createTypeError("Router base must be an absolute pathname without an origin, query, fragment, or dot segments.");
	const pathname = new URL(base, "http://localhost").pathname;
	return pathname.endsWith("/") ? pathname : `${pathname}/`;
}
var parsePath = (path) => path.split("/").filter(Boolean).map((part) => {
	if (startsWith(part, ":")) {
		const value = part.slice(1);
		if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(value)) throw createTypeError(`Invalid route parameter "${part}" in "${path}".`);
		return {
			value,
			parameter: true
		};
	}
	try {
		return {
			value: decodeURIComponent(part),
			parameter: false
		};
	} catch (error) {
		throw new TypeError(`Invalid encoded path segment "${part}" in "${path}".`, { cause: error });
	}
});
function createRouter(routes, options = {}) {
	const hashMode = options.mode === "hash";
	if (options.mode !== void 0 && !hashMode && options.mode !== "history") throw createTypeError("Router mode must be \"history\" or \"hash\".");
	const base = normalizeBase(options.base ?? "/");
	const prefix = base === "/" ? "" : base.slice(0, -1);
	const appPath = (pathname) => {
		if (pathname === `${base}index.html`) return "/";
		if (!prefix) return pathname;
		if (pathname === prefix) return "/";
		return startsWith(pathname, base) ? pathname.slice(getLength(prefix)) : null;
	};
	const href = (path) => {
		if (!isAbsolutePath(path)) throw createTypeError("Router application paths must start with a single \"/\" and contain no origin or backslashes.");
		const url = new URL(`${prefix}${path}`, origin());
		if (appPath(url.pathname) === null) throw createTypeError("Router application path cannot escape its base.");
		if (hashMode) return `#${url.pathname.slice(getLength(prefix)) || "/"}${url.search}${url.hash}`;
		return `${url.pathname}${url.search}${url.hash}`;
	};
	const seenPaths = /* @__PURE__ */ new Set();
	let fallback;
	const compiled = [];
	for (const route of routes) {
		if (route.component !== void 0 && (!isString(route.component) || !route.component)) throw createTypeError(`Route "${route.path}" component must be a non-empty component name.`);
		if (route.path === FALLBACK) {
			if (fallback) throw createError("Duplicate route pattern \"*\".");
			fallback = {
				route,
				segments: []
			};
			continue;
		}
		if (!isAbsolutePath(route.path) || route.path.includes("?") || route.path.includes("#") || hasDotSegments(route.path)) throw createTypeError(`Route path "${route.path}" must be "*" or an absolute pathname without a query or fragment.`);
		const segments = parsePath(route.path);
		const signature = segments.map((segment) => segment.parameter ? ":" : segment.value).join("/");
		if (seenPaths.has(signature)) throw createError(`Duplicate route pattern "${route.path}".`);
		seenPaths.add(signature);
		compiled.push({
			route,
			segments
		});
	}
	const staticCount = (entry) => getLength(entry.segments.filter((segment) => !segment.parameter));
	compiled.sort((left, right) => staticCount(right) - staticCount(left));
	const guarded = Boolean(options.guard) || routes.some((route) => route.guard);
	const current = signal(null);
	const route = state({
		matched: false,
		component: "",
		path: "",
		params: {},
		query: {},
		hash: "",
		fullPath: ""
	});
	const mountedRoots = /* @__PURE__ */ new Set();
	let listening = false;
	let stopGuards;
	/** Resolves a browser URL to an application URL (pathname relative to the base), or null when outside the app. */
	const toApp = (input) => {
		if (hashMode && isAbsolutePath(input)) return new URL(input, origin());
		const url = new URL(input, globalThis.location?.href ?? "http://localhost/");
		if (url.origin !== origin()) return null;
		if (hashMode) {
			const here = globalThis.location;
			if (here && (url.pathname !== here.pathname || url.search !== here.search)) return null;
			const fragment = url.hash.slice(1);
			if (fragment && !startsWith(fragment, "/")) return null;
			return new URL(fragment || "/", origin());
		}
		const pathname = appPath(url.pathname);
		return pathname === null ? null : new URL(`${pathname}${url.search}${url.hash}`, origin());
	};
	/** Validates an application path and returns it as an application URL. */
	const appUrl = (path) => {
		const target = href(path);
		return hashMode ? new URL(target.slice(1), origin()) : toApp(new URL(target, origin()).href);
	};
	const find = (url) => {
		const pathname = url.pathname;
		const requested = pathname.split("/").filter(Boolean);
		const create = (candidate, params) => {
			const hash = hashMode ? "" : url.hash;
			return [{
				path: pathname,
				params,
				query: ObjectConstructor.fromEntries(url.searchParams),
				hash,
				fullPath: `${pathname}${url.search}${hash}`,
				component: candidate.route.component ?? ""
			}, candidate.route];
		};
		for (const candidate of compiled) {
			if (getLength(candidate.segments) !== getLength(requested)) continue;
			const params = {};
			let valid = true;
			for (let index = 0; index < getLength(requested); index++) {
				const part = candidate.segments[index];
				let decoded;
				try {
					decoded = decodeURIComponent(requested[index]);
				} catch {
					valid = false;
					break;
				}
				if (!part.parameter) {
					if (part.value !== decoded) {
						valid = false;
						break;
					}
					continue;
				}
				params[part.value] = decoded;
			}
			if (valid) return create(candidate, params);
		}
		return fallback ? create(fallback, {}) : null;
	};
	const check = (to, definition) => {
		for (const guard of [options.guard, definition.guard]) {
			const verdict = guard?.(to) ?? true;
			if (verdict !== true) return verdict;
		}
		return true;
	};
	/** Follows redirect routes and guards; `false` means blocked, `null` means unmatched. */
	const resolve = (url) => {
		let redirected = false;
		for (let hops = 0; hops <= MAX_REDIRECTS; hops++) {
			const found = find(url);
			if (!found) return null;
			const [match, definition] = found;
			const target = definition.redirect === void 0 ? check(match, definition) : isString(definition.redirect) ? definition.redirect : definition.redirect(match);
			if (target === true) return {
				match,
				url,
				redirected
			};
			if (target === false) return false;
			url = appUrl(target);
			redirected = true;
		}
		throw createError(`Brio router redirected more than ${MAX_REDIRECTS} times; check route guards and redirects for a loop.`);
	};
	const show = (match) => batch(() => {
		const previous = current.value;
		if (previous && match && previous.fullPath === match.fullPath && previous.component === match.component) return;
		current.value = match;
		const writable = route;
		writable.matched = Boolean(match);
		writable.component = match?.component ?? "";
		writable.path = match?.path ?? "";
		writable.hash = match?.hash ?? "";
		writable.fullPath = match?.fullPath ?? "";
		if (!sameRecord(route.params, match?.params ?? {})) writable.params = match?.params ?? {};
		if (!sameRecord(route.query, match?.query ?? {})) writable.query = match?.query ?? {};
	});
	const write = (url, replace) => {
		const target = href(`${url.pathname}${url.search}${url.hash}`);
		if (replace) history.replaceState(history.state, "", target);
		else history.pushState(null, "", target);
	};
	const sync = () => {
		let url = toApp(location.href);
		if (!url && hashMode) {
			if (current.value) return;
			url = new URL("/", origin());
		}
		if (!url) return show(null);
		const result = untrack(() => resolve(url));
		if (result && (result.redirected || location.pathname === `${base}index.html`)) write(result.url, true);
		show(result ? result.match : null);
	};
	const onClick = (event) => {
		if (!isInstanceOf(event, MouseEvent) || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const target = event.target;
		if (!isInstanceOf(target, Element)) return;
		const anchor = target.closest("a[href]");
		if (!isInstanceOf(anchor, HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download")) return;
		if (![...mountedRoots].some((root) => root.contains(anchor))) return;
		const url = new URL(anchor.href, location.href);
		if (!hashMode && url.pathname === location.pathname && url.search === location.search && url.hash) return;
		const app = toApp(url.href);
		if (!app || !find(app)) return;
		event.preventDefault();
		commit(app, false);
	};
	const match = (path) => {
		const url = toApp(path);
		return url ? find(url)?.[0] ?? null : null;
	};
	const commit = (url, replace) => {
		const result = untrack(() => resolve(url));
		if (!result) return false;
		write(result.url, replace || result.redirected);
		show(result.match);
		return true;
	};
	const navigate = (path, options = {}) => commit(appUrl(path), Boolean(options.replace));
	const start = (root) => {
		mountedRoots.add(root);
		if (!listening) {
			listening = true;
			addEventListener(globalThis, "popstate", sync);
			if (hashMode) addEventListener(globalThis, "hashchange", sync);
			addEventListener(document, "click", onClick);
			sync();
			if (guarded) stopGuards = effect(() => {
				const to = current.value;
				if (!to) return;
				const found = find(new URL(to.fullPath, origin()));
				const verdict = found ? check(to, found[1]) : true;
				if (verdict === true) return;
				untrack(() => verdict === false ? show(null) : navigate(verdict, { replace: true }));
			});
		}
		return () => {
			deleteItem(mountedRoots, root);
			if (!mountedRoots.size && listening) {
				listening = false;
				stopGuards?.();
				stopGuards = void 0;
				removeEventListener(globalThis, "popstate", sync);
				removeEventListener(globalThis, "hashchange", sync);
				removeEventListener(document, "click", onClick);
			}
		};
	};
	return {
		base,
		mode: hashMode ? "hash" : "history",
		current,
		route,
		href,
		match,
		navigate,
		start,
		plugin: routerPlugin
	};
}
export { defineDirective as n, definePlugin as r, createRouter as t };

//# sourceMappingURL=router-C3Rr5emh.js.map