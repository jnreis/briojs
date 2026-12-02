import { D as removeElement, l as arrayFrom, m as getLength, p as deleteItem } from "./native-acuBzVuv.js";
import { T as causedError, n as effect, y as installDevtoolsBridge } from "./effect-YQuf7ZAl.js";
// src/plugins/devtools.ts
var effectsCreated = 0;
var activeEffects = 0;
var apps = /* @__PURE__ */ new Map();
var subscribers = /* @__PURE__ */ new Set();
var notifySubscribers = () => {
	for (const subscriber of [...subscribers]) subscriber();
};
var getSnapshot = () => {
	const appSnapshots = arrayFrom(apps, ([app, record]) => ({
		app,
		roots: arrayFrom(record.roots, (root) => {
			const id = root.id ? `#${root.id}` : "";
			const classes = getLength(root.classList) ? `.${arrayFrom(root.classList).join(".")}` : "";
			return `${root.tagName.toLowerCase()}${id}${classes}`;
		}),
		state: record.state
	}));
	return {
		appCount: apps.size,
		mountedRoots: appSnapshots.reduce((total, record) => total + getLength(record.roots), 0),
		effectsCreated,
		activeEffects,
		apps: appSnapshots
	};
};
var enabled = false;
var bridge = {
	appCreated(app, appState) {
		const record = {
			state: void 0,
			roots: /* @__PURE__ */ new Set(),
			snapshot: () => {}
		};
		record.snapshot = effect(() => {
			try {
				record.state = JSON.parse(JSON.stringify(appState));
			} catch (error) {
				record.state = causedError("Unable to snapshot app state in Brio devtools.", error);
			}
			notifySubscribers();
		});
		apps.set(app, record);
		notifySubscribers();
	},
	appDisposed(app) {
		apps.get(app)?.snapshot();
		deleteItem(apps, app);
		notifySubscribers();
	},
	rootMounted(app, root) {
		const record = apps.get(app);
		if (!record) return;
		record.roots.add(root);
		notifySubscribers();
	},
	rootUnmounted(app, root) {
		const record = apps.get(app);
		if (!record) return;
		deleteItem(record.roots, root);
		notifySubscribers();
	},
	effectCreated() {
		effectsCreated++;
		activeEffects++;
		notifySubscribers();
	},
	effectDisposed() {
		activeEffects--;
		notifySubscribers();
	}
};
function enableDevtools() {
	if (enabled) return;
	enabled = true;
	installDevtoolsBridge(bridge);
}
var devtools = {
	subscribe(callback) {
		subscribers.add(callback);
		callback();
		return () => deleteItem(subscribers, callback);
	},
	getSnapshot,
	reset() {
		effectsCreated = 0;
		activeEffects = 0;
		apps.clear();
		subscribers.clear();
	}
};
function inspectDevtools() {
	return getSnapshot();
}
function devtoolsPanel(container) {
	const panel = document.createElement("pre");
	panel.setAttribute("data-brio-devtools", "");
	container.replaceChildren(panel);
	const update = () => {
		const snapshot = getSnapshot();
		panel.textContent = [
			`Apps: ${snapshot.appCount}`,
			`Mounted roots: ${snapshot.mountedRoots}`,
			`Effects active: ${snapshot.activeEffects}/${snapshot.effectsCreated}`,
			...snapshot.apps.map(({ roots, state: appState }) => `${roots.join(", ") || "(not mounted)"}\n${JSON.stringify(appState, null, 2)}`)
		].join("\n\n");
	};
	subscribers.add(update);
	update();
	return () => {
		deleteItem(subscribers, update);
		removeElement(panel);
	};
}
export { inspectDevtools as i, devtoolsPanel as n, enableDevtools as r, devtools as t };

//# sourceMappingURL=devtools-CxRuppQm.js.map