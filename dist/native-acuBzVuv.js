// src/core/native.ts
var GET_OWN_PROPERTY_DESCRIPTOR = "getOwnPropertyDescriptor";
var $PARENT = "$parent";
var TEMPLATE = "template";
var TELEPORT = "teleport";
var B_TELEPORT = "b-teleport";
var ATTRIBUTES = "attributes";
var ObjectConstructor = Object;
var ReflectApi = Reflect;
var isArray = (value) => Array.isArray(value);
var objectKeys = (value) => ObjectConstructor.keys(value);
var objectEntries = (value) => ObjectConstructor.entries(value);
var ownKeys = (value) => ReflectApi.ownKeys(value);
function arrayFrom(items, map, thisArg) {
	return getLength(arguments) === 1 ? Array.from(items) : Array.from(items, map, thisArg);
}
/** Indexed copy of a live list (attributes, child nodes); far cheaper than iterating a NodeList or NamedNodeMap. */
var snapshotList = (list) => {
	const length = getLength(list);
	const copy = new Array(length);
	for (let index = 0; index < length; index++) copy[index] = list[index];
	return copy;
};
var brioError = /* @__PURE__ */ Symbol.for("brio.error");
var isBrioError = (error) => error?.[brioError] === true;
var ownError = (error) => ObjectConstructor.defineProperty(error, brioError, { value: true });
var createError = (message) => ownError(new Error(message));
var createTypeError = (message) => ownError(new TypeError(message));
var createSyntaxError = (message) => ownError(new SyntaxError(message));
var isString = (value) => typeof value === "string";
var isObjectType = (value) => typeof value === "object";
var isNumber = (value) => typeof value === "number";
var isBoolean = (value) => typeof value === "boolean";
var isFunction = (value) => typeof value === "function";
var getLength = (value) => value.length;
var isInstanceOf = (value, constructor) => value instanceof constructor;
var removeElement = (element) => element?.remove();
var deleteItem = (collection, item) => collection?.delete(item);
var includesItem = (collection, item) => collection.includes(item);
var startsWith = (value, prefix) => value.startsWith(prefix);
export { isString as C, removeElement as D, ownKeys as E, snapshotList as O, isObjectType as S, objectKeys as T, isBoolean as _, ObjectConstructor as a, isInstanceOf as b, TEMPLATE as c, createSyntaxError as d, createTypeError as f, isArray as g, includesItem as h, GET_OWN_PROPERTY_DESCRIPTOR as i, startsWith as k, arrayFrom as l, getLength as m, ATTRIBUTES as n, ReflectApi as o, deleteItem as p, B_TELEPORT as r, TELEPORT as s, $PARENT as t, createError as u, isBrioError as v, objectEntries as w, isNumber as x, isFunction as y };

//# sourceMappingURL=native-acuBzVuv.js.map