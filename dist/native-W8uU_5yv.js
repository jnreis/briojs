// src/dom/native.ts
var getParent = (node) => node.parentNode;
var getNextSibling = (node) => node.nextSibling;
var getOwnerDocument = (node) => node.ownerDocument;
var getChildNodes = (node) => node.childNodes;
var getNodeType = (node) => node.nodeType;
var removeAttribute = (element, name) => element.removeAttribute(name);
var getAttribute = (element, name) => element.getAttribute(name);
var insertBefore = (parent, node, reference) => parent.insertBefore(node, reference);
var removeChild = (parent, node) => parent?.removeChild(node);
function addEventListener(target, ...args) {
	target.addEventListener(...args);
}
function removeEventListener(target, ...args) {
	target.removeEventListener(...args);
}
export { getNodeType as a, insertBefore as c, removeEventListener as d, getNextSibling as i, removeAttribute as l, getAttribute as n, getOwnerDocument as o, getChildNodes as r, getParent as s, addEventListener as t, removeChild as u };

//# sourceMappingURL=native-W8uU_5yv.js.map