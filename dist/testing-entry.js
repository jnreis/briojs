import { C as isString, u as createError } from "./native-acuBzVuv.js";
import { i as flush } from "./effect-YQuf7ZAl.js";
import { t as createApp } from "./create-app-Dp8-4ucm.js";
// src/testing-entry.ts
/**
* Mounts markup with a fresh app for a test. Needs a DOM on `globalThis`, such as jsdom or happy-dom.
*
* ```js
* const view = renderBrio('<button b-copy="\'hi\'">Copy</button>', { plugins: [copyPlugin] });
* view.click('button');
* view.cleanup();
* ```
*/
function renderBrio(html, options = {}) {
	const document = globalThis.document;
	if (!document) throw createError("renderBrio needs a DOM on globalThis. Run tests with jsdom or happy-dom (for example, the \"global-jsdom\" package).");
	const root = document.createElement("div");
	root.innerHTML = html;
	document.body.append(root);
	const app = createApp(options);
	let handle;
	try {
		handle = app.mount(root);
	} catch (error) {
		app.dispose();
		root.remove();
		throw error;
	}
	flush();
	const get = (selector) => {
		const element = root.querySelector(selector);
		if (!element) throw createError(`renderBrio: nothing matches "${selector}".`);
		return element;
	};
	const element = (target) => isString(target) ? get(target) : target;
	return {
		root,
		app,
		handle,
		flush,
		get,
		type(target, value) {
			const control = element(target);
			control.value = value;
			const view = control.ownerDocument.defaultView;
			control.dispatchEvent(new view.Event("input", { bubbles: true }));
			control.dispatchEvent(new view.Event("change", { bubbles: true }));
			flush();
		},
		click(target) {
			element(target).click();
			flush();
		},
		cleanup() {
			app.dispose();
			root.remove();
		}
	};
}
export { renderBrio };

//# sourceMappingURL=testing-entry.js.map