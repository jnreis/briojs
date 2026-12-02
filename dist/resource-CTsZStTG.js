import { m as getLength, u as createError } from "./native-acuBzVuv.js";
import { n as effect, p as onDispose, t as batch, u as createScope } from "./effect-YQuf7ZAl.js";
import { i as trigger, r as track, t as signal } from "./state-BTYi62MA.js";
// src/core/scheduler.ts
var scheduledQueue = [];
var isFlushing = false;
function queueTask(task) {
	scheduledQueue.push(task);
	if (!isFlushing) {
		isFlushing = true;
		queueMicrotask(flushQueue);
	}
}
function flushQueue() {
	try {
		const queue = scheduledQueue;
		scheduledQueue = [];
		for (let i = 0; i < getLength(queue); i++) queue[i]();
	} finally {
		isFlushing = false;
		if (getLength(scheduledQueue)) queueMicrotask(flushQueue);
	}
}
// src/reactivity/computed.ts
function computed(getter) {
	let dirty = true;
	let computing = false;
	let cachedValue;
	const holder = {};
	const runner = effect(getter, {
		lazy: true,
		scheduler: () => {
			if (!dirty) {
				dirty = true;
				trigger(holder, "value", "set");
			}
		}
	});
	const dispose = () => {
		if (!runner.active) return;
		runner();
	};
	return {
		get value() {
			if (!runner.active) throw createError("Cannot read a disposed Brio computed value.");
			track(holder, "value");
			if (dirty) {
				if (computing) throw createError("Circular Brio computed dependency.");
				computing = true;
				try {
					cachedValue = runner.run();
					dirty = false;
				} finally {
					computing = false;
				}
			}
			return cachedValue;
		},
		dispose
	};
}
// src/reactivity/resource.ts
function resource(fetcher) {
	const data = signal(void 0);
	const loading = signal(true);
	const error = signal(void 0);
	const scope = createScope();
	let current;
	onDispose(scope, () => {
		const pending = current;
		current = void 0;
		pending?.abort();
		loading.value = false;
	});
	const run = async () => {
		if (scope.disposed) throw createError("Cannot refetch a disposed Brio resource.");
		const previous = current;
		const controller = new AbortController();
		current = controller;
		previous?.abort();
		if (scope.disposed || current !== controller) return;
		batch(() => {
			loading.value = true;
			error.value = void 0;
		});
		if (scope.disposed || current !== controller) return;
		let value;
		let failure;
		let failed = false;
		try {
			value = await fetcher(controller.signal);
		} catch (err) {
			failed = true;
			failure = err;
		}
		if (scope.disposed || current !== controller) return;
		current = void 0;
		batch(() => {
			if (failed) error.value = failure;
			else data.value = value;
			loading.value = false;
		});
	};
	scope.run(() => {
		effect(() => {
			run();
		});
	});
	return {
		data,
		loading,
		error,
		refetch: run,
		dispose: () => scope.dispose()
	};
}
export { computed as n, queueTask as r, resource as t };

//# sourceMappingURL=resource-CTsZStTG.js.map