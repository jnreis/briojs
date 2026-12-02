import { m as getLength } from "./native-acuBzVuv.js";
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
export { queueTask as t };

//# sourceMappingURL=scheduler-LAfL4RAT.js.map