import e from "./paint79.mjs";
// src/model/locale.ts
var t = [
	"en",
	"ja",
	"zh-CN",
	"zh-TW",
	"ar",
	"hi",
	"es",
	"fr",
	"bn",
	"ru",
	"pt",
	"ur",
	"id",
	"de",
	"ko",
	"vi"
];
function n(e) {
	let [n = "", ...r] = e.trim().toLowerCase().split(/[-_]/);
	if (n === "zh") {
		let e = 0;
		for (; e < 3 && /^[a-z]{3}$/.test(r[e] ?? "");) e++;
		let t = /^[a-z]{4}$/.test(r[e] ?? "") ? r[e++] : void 0, n = /^([a-z]{2}|\d{3})$/.test(r[e] ?? "") ? r[e] : void 0;
		return t === "hant" || n === "tw" || n === "hk" || n === "mo" ? "zh-TW" : "zh-CN";
	}
	return t.find((e) => e === n) ?? "en";
}
function r(e, t = "locale") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (e.trim() === "") throw RangeError(`${t} に空文字列は指定できません`);
	return n(e);
}
function i(e) {
	return e === "ar" || e === "ur";
}
// src/editor/dom.ts
function a(e, t = {}, n = []) {
	let r = document.createElement(e);
	for (let [e, n] of Object.entries(t)) n !== !1 && n != null && r.setAttribute(e, n === !0 ? "" : String(n));
	return r.append(...n), r;
}
var o = "http://www.w3.org/2000/svg";
function s(e) {
	let t = document.createElementNS(o, "svg");
	t.setAttribute("viewBox", "0 0 24 24"), t.setAttribute("aria-hidden", "true"), t.setAttribute("focusable", "false");
	let n = document.createElementNS(o, "path");
	return n.setAttribute("d", e), t.appendChild(n), t;
}
function c(e, t) {
	let n = e.querySelector(t);
	if (!n) throw Error(`要素が見つかりません: ${t}`);
	return n;
}
var l = {
	pen: "M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3",
	eraser: "M4 16l8-8 6 6-6 6H8l-4-4zM9 11l6 6M12 20h8",
	eyedropper: "M16 3l5 5-3 3-5-5zM14 7l-9 9v3h3l9-9",
	undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12",
	redo: "M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12",
	layers: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
	more: "M12 5.5v.01M12 12v.01M12 18.5v.01",
	add: "M12 5v14M5 12h14",
	duplicate: "M8 8h11v11H8zM5 16V5h11",
	remove: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
	mergeDown: "M12 4v10M7 9l5 5 5-5M5 20h14",
	moveUp: "M12 19V5M6 11l6-6 6 6",
	moveDown: "M12 5v14M6 13l6 6 6-6",
	rename: "M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4",
	lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
	close: "M6 6l12 12M18 6L6 18",
	zoomIn: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20M10.5 7.5v6M7.5 10.5h6",
	zoomOut: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20M7.5 10.5h6",
	zoomFit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
	zoom100: "M5 5h14v14H5zM9 9h6v6H9z",
	imageSize: "M4 12h8v8H4zM14 4h6v6M20 4l-8 8"
};
function u(e, t, n, r, i = !1) {
	t.addEventListener(n, r, {
		signal: e,
		capture: i
	});
}
// src/model/resize.ts
var d = [
	"top-left",
	"top",
	"top-right",
	"left",
	"center",
	"right",
	"bottom-left",
	"bottom",
	"bottom-right"
], f = ["smooth", "nearest"], p = [
	"normal",
	"multiply",
	"screen",
	"overlay",
	"darken",
	"lighten"
];
function m(e, t) {
	return e >= 640 && t >= 480 ? "standard" : "compact";
}
function h(e, t, n, r) {
	return Math.max(0, Math.min(1, e / n, t / r));
}
var g = [
	.1,
	.25,
	1 / 3,
	.5,
	2 / 3,
	1,
	1.5,
	2,
	3,
	4,
	6,
	8,
	12,
	16
], _ = .1;
function v(e, t) {
	return t > 0 ? g.find((t) => t > e * 1.000000001) ?? null : [...g].reverse().find((t) => t < e * .999999999) ?? null;
}
function y(e, t, n) {
	return e * t - n > .001;
}
function b(e, t, n, r) {
	let i = t * n;
	return y(t, n, r) ? Math.min(0, Math.max(r - i, e)) : (r - i) / 2;
}
function x(e, t, n) {
	return {
		scale: e.scale,
		x: b(e.x, n.width, e.scale, t.width),
		y: b(e.y, n.height, e.scale, t.height)
	};
}
function S(e, t, n, r) {
	let i = t / e.scale;
	return {
		scale: t,
		x: n - (n - e.x) * i,
		y: r - (r - e.y) * i
	};
}
function C(e, t) {
	return Math.min(16, Math.max(Math.min(_, t), e));
}
function w(e, t) {
	return x({
		scale: h(e.width, e.height, t.width, t.height),
		x: 0,
		y: 0
	}, e, t);
}
function T(e, t, n) {
	return t === 1 ? e * 16 : t === 2 ? e * n : e;
}
function E(e, t, n) {
	return Math.exp(-T(e, t, n) * .002);
}
function D(e, t, n, r, i) {
	let a = T(e, n, i), o = T(t, n, i);
	return r && a === 0 && ([a, o] = [o, 0]), {
		dx: 0 - a,
		dy: 0 - o
	};
}
function O(e, t, n) {
	return e * t / n >= 2;
}
function k(e, t) {
	return new Intl.NumberFormat(t, {
		style: "percent",
		maximumFractionDigits: 0
	}).format(e);
}
function A(e) {
	if (/^[a-z]$/i.test(e.key)) return e.key.toLowerCase();
	let t = /^Key([A-Z])$/.exec(e.code);
	return t ? t[1].toLowerCase() : null;
}
function ee(e) {
	if (/^[0-9]$/.test(e.key)) return e.key;
	let t = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
	return t ? t[1] : null;
}
function j(e) {
	if ([
		"+",
		"=",
		";"
	].includes(e.key)) return "zoomIn";
	if (e.shiftKey) return null;
	if (e.key === "-") return "zoomOut";
	let t = ee(e);
	return t === "0" ? "zoomFit" : t === "1" ? "zoom100" : null;
}
function M(e, t) {
	if (e.isComposing || e.inTextField || e.altKey) return null;
	let n = t ? e.metaKey : e.ctrlKey, r = t ? e.ctrlKey : e.metaKey;
	if (e.key === "Escape") return n || r || e.shiftKey ? null : "escape";
	if (n && !r) {
		let t = j(e);
		if (t) return t;
	}
	let i = A(e);
	return i === null ? null : !t && e.ctrlKey && !e.metaKey && !e.shiftKey && i === "y" ? "redo" : r ? null : n ? i === "z" ? e.shiftKey ? "redo" : "undo" : null : e.shiftKey ? null : i === "b" ? "pen" : i === "e" ? "eraser" : i === "i" ? "eyedropper" : null;
}
function N(e) {
	return e.isComposing || e.inTextField || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ? !1 : e.key === " ";
}
function P(e, t, n) {
	let r = e.findIndex((e) => e.id === t), i = !n && r >= 0, a = i && r > 0;
	return {
		add: !n,
		duplicate: i,
		remove: i && e.length > 1,
		mergeDown: a,
		moveUp: i && r < e.length - 1,
		moveDown: a,
		edit: i
	};
}
function F(e) {
	return Math.min(100, Math.max(1, Math.round(e)));
}
function I(e) {
	return Math.round(e * 100);
}
function L(e) {
	return e / 100;
}
var R = (e) => e.toString(16).padStart(2, "0");
function z(e) {
	if (/^#[0-9a-f]{6}$/i.test(e)) return e.toLowerCase();
	let t = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(e);
	return t ? `#${[
		t[1],
		t[2],
		t[3]
	].map((e) => R(Math.min(255, Number(e)))).join("")}` : "#000000";
}
var B = [
	"auto",
	"light",
	"dark"
];
function V(e, t = "colorScheme") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (!B.includes(e)) throw RangeError(`${t} には auto, light, dark のいずれかを指定してください: ${e}`);
	return e;
}
function H(e, t, n, r) {
	return n === "Home" ? 0 : n === "End" ? t - 1 : n === (r ? "ArrowLeft" : "ArrowRight") ? (e + 1) % t : n === (r ? "ArrowRight" : "ArrowLeft") ? (e - 1 + t) % t : null;
}
function U(e) {
	let t = e.trim();
	if (!/^[0-9]+$/.test(t)) return null;
	let n = Number(t);
	return Number.isSafeInteger(n) && n >= 1 ? n : null;
}
function W(e, t, n) {
	let [r, i] = e === "width" ? [n.height, n.width] : [n.width, n.height];
	return Math.max(1, Math.round(t * r / i));
}
function G(e) {
	return e.tool !== "eyedropper" || !e.onCanvas || e.pointerType === "mouse" && e.button !== 0 || !e.pointerTypes.includes(e.pointerType) || e.palmRejection && e.pointerType === "touch" && e.penDetected ? !1 : e.activeType === null || e.palmRejection && e.activeType === "touch" && e.pointerType === "pen";
}
// src/editor/ImageSizeDialog.ts
var K = ["scale", "canvas"], q = class {
	ctx;
	el;
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l;
	#u;
	#d = {
		width: 1,
		height: 1
	};
	constructor(e) {
		this.ctx = e;
		let t = (t, n, r) => u(e.signal, t, n, r), n = () => a("input", {
			type: "number",
			min: 1,
			step: 1,
			inputmode: "numeric",
			autocomplete: "off"
		}), r = (e, t) => a("label", { class: `field ${e}` }, [a("span", { class: "field-label" }), t]), i = (e) => a("span", { class: "size-input" }, [e, a("span", {
			class: "unit",
			"aria-hidden": "true"
		}, ["px"])]), o = (e, t) => a("label", { class: `check ${t}` }, [e, a("span")]);
		this.#e = a("h2", { id: "image-size-heading" }), this.#t = a("p", { class: "current-size" }), this.#n = n(), this.#r = n(), this.#i = a("input", { type: "checkbox" }), this.#a = new Map(K.map((e) => [e, a("input", {
			type: "radio",
			name: "mode",
			value: e
		})])), this.#o = a("select", {}, f.map((e) => a("option", { value: e }))), this.#c = new Map(d.map((e) => [e, a("input", {
			type: "radio",
			name: "anchor",
			value: e
		})])), this.#s = a("div", {
			class: "anchor-grid",
			role: "radiogroup"
		}, [...this.#c.values()].map((e) => a("label", { class: "anchor-cell" }, [e]))), this.#l = a("p", {
			class: "dialog-error",
			role: "alert",
			hidden: !0
		}), this.#u = a("form", {
			class: "dialog-form",
			novalidate: !0
		}, [
			this.#t,
			a("div", { class: "size-fields" }, [r("width-field", i(this.#n)), r("height-field", i(this.#r))]),
			o(this.#i, "keep-aspect"),
			a("fieldset", { class: "modes" }, [a("legend", { class: "field-label" }), ...[...this.#a].map(([e, t]) => o(t, `mode-${e}`))]),
			a("div", { class: "method-options" }, [r("interpolation-field", this.#o), a("div", { class: "field anchor-field" }, [a("span", {
				class: "field-label anchor-label",
				"aria-hidden": "true"
			}), this.#s])]),
			this.#l,
			a("div", { class: "rename-buttons" }, [a("button", {
				type: "button",
				class: "btn cancel"
			}), a("button", {
				type: "submit",
				class: "btn primary ok"
			})])
		]), this.el = a("div", {
			class: "popup dialog image-size",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "image-size-heading",
			tabindex: -1
		}, [this.#e, this.#u]), t(this.#n, "input", () => this.#g("width")), t(this.#r, "input", () => this.#g("height")), t(this.#i, "change", () => this.#g("width"));
		for (let e of this.#a.values()) t(e, "change", () => this.#p());
		t(this.#u, "submit", (e) => {
			e.preventDefault(), this.#_();
		}), t(c(this.#u, ".cancel"), "click", () => e.popups.close()), t(this.el, "keydown", (t) => {
			t.key !== "Escape" || t.isComposing || (t.preventDefault(), t.stopPropagation(), e.popups.close());
		});
	}
	get isOpen() {
		return this.ctx.popups.isOpen(this.el);
	}
	open(e) {
		this.#d = this.ctx.paint79.getSize(), this.#f(), this.#n.value = String(this.#d.width), this.#r.value = String(this.#d.height), this.#i.checked = !0, this.#a.get("scale").checked = !0, this.#o.value = "smooth", this.#c.get("center").checked = !0, this.#v(null), this.#p(), this.ctx.popups.open(this.el, e, {
			anchored: !1,
			focus: this.#n
		}), this.#n.select();
	}
	refreshSize() {
		if (this.isOpen) {
			try {
				this.#d = this.ctx.paint79.getSize();
			} catch {
				return;
			}
			this.#f();
		}
	}
	applyLocale() {
		let e = this.ctx.t;
		this.#e.textContent = e("imageSize"), c(this.#u, ".width-field .field-label").textContent = e("width"), c(this.#u, ".height-field .field-label").textContent = e("height"), c(this.#u, ".keep-aspect span").textContent = e("keepAspectRatio"), c(this.#u, ".modes legend").textContent = e("resizeMethod");
		for (let t of K) c(this.#u, `.mode-${t} span`).textContent = e(`resize.${t}`);
		c(this.#u, ".interpolation-field .field-label").textContent = e("interpolation");
		for (let t of this.#o.options) t.textContent = e(`interpolation.${t.value}`);
		c(this.#u, ".anchor-label").textContent = e("anchor"), this.#s.setAttribute("aria-label", e("anchor"));
		for (let [t, n] of this.#c) {
			let r = e(`anchor.${t}`);
			n.setAttribute("aria-label", r), n.title = r;
		}
		c(this.#u, ".ok").textContent = e("ok"), c(this.#u, ".cancel").textContent = e("cancel"), this.#f(), this.#l.dataset.key && (this.#l.textContent = e(this.#l.dataset.key));
	}
	focusables() {
		return [...this.el.querySelectorAll("input, select, button")].filter((e) => !e.disabled && e.getClientRects().length > 0 && !(e instanceof HTMLInputElement && e.type === "radio" && !e.checked));
	}
	#f() {
		this.#t.textContent = this.ctx.t("currentSize", {
			width: String(this.#d.width),
			height: String(this.#d.height)
		});
	}
	#p() {
		let e = this.#m() === "scale";
		this.#o.disabled = !e;
		for (let t of this.#c.values()) t.disabled = e;
		this.#s.setAttribute("aria-disabled", String(e));
	}
	#m() {
		for (let [e, t] of this.#a) if (t.checked) return e;
		return "scale";
	}
	#h() {
		for (let [e, t] of this.#c) if (t.checked) return e;
		return "center";
	}
	#g(e) {
		if (!this.#i.checked) return;
		let t = U((e === "width" ? this.#n : this.#r).value);
		if (t === null) return;
		let n = W(e, t, this.#d);
		(e === "width" ? this.#r : this.#n).value = String(n);
	}
	#_() {
		let e = U(this.#n.value), t = U(this.#r.value);
		if (e === null || t === null) {
			this.#v("invalidSize");
			return;
		}
		let n = this.ctx.paint79, r = n.getSize();
		try {
			n.resize(e, t, {
				mode: this.#m(),
				anchor: this.#h(),
				interpolation: this.#o.value
			});
		} catch (e) {
			let t = n.getSize();
			if (t.width !== r.width || t.height !== r.height) throw this.ctx.popups.close(), e;
			this.#v("sizeTooLarge");
			return;
		}
		this.ctx.popups.close();
	}
	#v(e) {
		e ? (this.#l.dataset.key = e, this.#l.textContent = this.ctx.t(e), this.#l.hidden = !1) : (delete this.#l.dataset.key, this.#l.textContent = "", this.#l.hidden = !0);
	}
}, J = [
	[
		"add",
		"addLayer",
		l.add
	],
	[
		"duplicate",
		"duplicateLayer",
		l.duplicate
	],
	[
		"remove",
		"removeLayer",
		l.remove
	],
	[
		"mergeDown",
		"mergeDown",
		l.mergeDown
	],
	[
		"moveUp",
		"moveUp",
		l.moveUp
	],
	[
		"moveDown",
		"moveDown",
		l.moveDown
	]
], Y = class {
	ctx;
	el;
	closeButton;
	#e;
	#t;
	#n = /* @__PURE__ */ new Map();
	#r;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l;
	#u = null;
	constructor(e) {
		this.ctx = e;
		let t = () => e.paint79, n = (t, n, r) => u(e.signal, t, n, r), r = (e, t) => a("button", {
			type: "button",
			class: `btn icon-only ${e}`
		}, [s(t)]);
		this.#e = a("h2", { id: "layer-panel-heading" }), this.closeButton = r("close compact-only", l.close), this.#t = a("ul", { class: "layer-list" }), n(this.#t, "change", (e) => {
			let n = e.target;
			n instanceof HTMLInputElement && n.dataset.part === "visible" && n.dataset.layerId && t().setLayerProperties(n.dataset.layerId, { visible: n.checked });
		}), n(this.#t, "click", (e) => {
			let n = e.target instanceof Element ? e.target.closest("[data-part=\"select\"]") : null;
			n instanceof HTMLElement && n.dataset.layerId && t().setActiveLayer(n.dataset.layerId);
		});
		let i = a("div", { class: "layer-actions" });
		for (let [e, , t] of J) {
			let a = r(e, t);
			n(a, "click", () => this.#d(e)), this.#n.set(e, a), i.append(a);
		}
		this.#r = r("rename", l.rename), n(this.#r, "click", () => this.#f()), this.#i = r("lock", l.lock), n(this.#i, "click", () => {
			let e = t().getActiveLayerId();
			t().setLayerProperties(e, { locked: !t().getLayer(e).locked });
		}), i.append(this.#r, this.#i), this.#a = a("input", {
			type: "range",
			min: 0,
			max: 100,
			step: 1
		}), this.#o = a("output"), n(this.#a, "input", () => {
			this.#o.textContent = `${this.#a.value}%`;
		}), n(this.#a, "change", () => {
			t().setLayerProperties(t().getActiveLayerId(), { opacity: L(Number(this.#a.value)) });
		}), this.#s = a("select", {}, p.map((e) => a("option", { value: e }))), n(this.#s, "change", () => {
			let e = p.find((e) => e === this.#s.value);
			e && t().setLayerProperties(t().getActiveLayerId(), { blendMode: e });
		});
		let o = a("div", { class: "layer-props" }, [a("div", { class: "field" }, [a("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [a("span", { class: "opacity-label" }), this.#o]), this.#a]), a("div", { class: "field" }, [a("span", {
			class: "field-label blend-label",
			"aria-hidden": "true"
		}), this.#s])]);
		this.#l = a("input", {
			type: "text",
			autocomplete: "off"
		}), this.#c = a("form", {
			class: "rename-form",
			hidden: !0
		}, [this.#l, a("div", { class: "rename-buttons" }, [a("button", {
			type: "button",
			class: "btn cancel"
		}), a("button", {
			type: "submit",
			class: "btn primary ok"
		})])]), n(this.#c, "submit", (e) => {
			e.preventDefault(), this.#p(!0);
		}), n(c(this.#c, ".cancel"), "click", () => this.#p(!1)), n(this.#l, "keydown", (e) => {
			e.key !== "Escape" || e.isComposing || (e.stopPropagation(), this.#p(!1));
		}), this.el = a("section", {
			class: "panel",
			"aria-labelledby": "layer-panel-heading",
			id: "layer-panel",
			tabindex: -1
		}, [
			a("div", { class: "panel-header" }, [this.#e, this.closeButton]),
			this.#t,
			i,
			this.#c,
			o
		]);
	}
	focusables() {
		return [...this.el.querySelectorAll("button, input, select, [tabindex]")].filter((e) => !e.disabled && e.getClientRects().length > 0);
	}
	firstFocusable() {
		return this.#t.querySelector("[aria-current=\"true\"]") ?? this.focusables()[0] ?? null;
	}
	applyLocale() {
		let e = this.ctx.t;
		this.#e.textContent = e("layers");
		let t = (t, n) => {
			t.setAttribute("aria-label", e(n)), t.title = e(n);
		};
		t(this.closeButton, "close");
		for (let [e, n] of J) t(this.#n.get(e), n);
		t(this.#r, "rename"), t(this.#i, "lock"), this.#a.setAttribute("aria-label", e("opacity")), c(this.el, ".opacity-label").textContent = e("opacity"), this.#s.setAttribute("aria-label", e("blendMode")), c(this.el, ".blend-label").textContent = e("blendMode");
		for (let t of this.#s.options) t.textContent = e(`blend.${t.value}`);
		this.#l.setAttribute("aria-label", e("layerName")), c(this.#c, ".ok").textContent = e("ok"), c(this.#c, ".cancel").textContent = e("cancel"), this.render();
	}
	render() {
		let e = this.ctx.paint79, t = this.ctx.t, n = e.getLayers(), r = e.getActiveLayerId(), i = e.isReadOnly(), o = P(n, r, i), c = this.el.getRootNode().activeElement, u = c instanceof HTMLElement && this.#t.contains(c) ? {
			id: c.dataset.layerId,
			part: c.dataset.part
		} : null;
		this.#t.replaceChildren(...[...n].reverse().map((e) => {
			let n = e.id === r, i = a("input", {
				type: "checkbox",
				"aria-label": t("showLayer", { name: e.name }),
				"data-layer-id": e.id,
				"data-part": "visible",
				disabled: !o.edit
			});
			i.checked = e.visible;
			let c = a("button", {
				type: "button",
				class: "btn select",
				"aria-current": n ? "true" : null,
				"data-layer-id": e.id,
				"data-part": "select"
			}, [a("span", {}, [e.name])]);
			return a("li", {
				class: "layer",
				"data-active": n
			}, [
				a("label", { class: "visible" }, [i]),
				c,
				e.locked ? a("span", {
					class: "locked",
					role: "img",
					"aria-label": t("lock")
				}, [s(l.lock)]) : ""
			]);
		})), u && [...this.#t.querySelectorAll("[data-layer-id]")].find((e) => e.dataset.layerId === u.id && e.dataset.part === u.part)?.focus();
		for (let [e] of J) this.#n.get(e).disabled = !o[e];
		this.#r.disabled = !o.edit, this.#i.disabled = !o.edit, this.#a.disabled = !o.edit, this.#s.disabled = !o.edit;
		let d = n.find((e) => e.id === r);
		this.#i.setAttribute("aria-pressed", String(d.locked));
		let f = String(I(d.opacity));
		this.#a.value = f, this.#o.textContent = `${f}%`, this.#s.value = d.blendMode, this.#u !== null && (i || !e.getLayer(this.#u)) && this.#p(!1);
	}
	#d(e) {
		let t = this.ctx.paint79, n = t.getActiveLayerId(), r = t.getLayers().findIndex((e) => e.id === n);
		switch (e) {
			case "add":
				t.setActiveLayer(t.addLayer());
				break;
			case "duplicate":
				t.setActiveLayer(t.duplicateLayer(n));
				break;
			case "remove":
				t.removeLayer(n);
				break;
			case "mergeDown":
				t.mergeDown(n);
				break;
			case "moveUp":
				t.moveLayer(n, r + 1);
				break;
			case "moveDown": t.moveLayer(n, r - 1);
		}
	}
	#f() {
		let e = this.ctx.paint79;
		this.#u = e.getActiveLayerId(), this.#l.value = e.getLayer(this.#u).name, this.#c.hidden = !1, this.#l.focus(), this.#l.select();
	}
	#p(e) {
		let t = this.#u;
		if (t === null) return;
		this.#u = null, this.#c.hidden = !0;
		let n = this.#l.value.trim(), r = this.ctx.paint79;
		e && n !== "" && r.getLayer(t) && r.setLayerProperties(t, { name: n }), this.#r.focus();
	}
}, X = {
	ja: {
		toolbar: "ツールバー",
		pen: "ペン",
		eraser: "消しゴム",
		eyedropper: "スポイト",
		color: "描画色",
		lineWidth: "線の太さ",
		undo: "元に戻す",
		redo: "やり直す",
		layers: "レイヤー",
		more: "その他",
		drawingArea: "描画エリア",
		addLayer: "レイヤーを追加",
		duplicateLayer: "レイヤーを複製",
		removeLayer: "レイヤーを削除",
		mergeDown: "下のレイヤーと統合",
		moveUp: "上へ移動",
		moveDown: "下へ移動",
		rename: "名前を変更",
		layerName: "レイヤー名",
		showLayer: "{name} を表示",
		lock: "ロック",
		opacity: "不透明度",
		blendMode: "合成モード",
		close: "閉じる",
		ok: "決定",
		cancel: "キャンセル",
		"blend.normal": "通常",
		"blend.multiply": "乗算",
		"blend.screen": "スクリーン",
		"blend.overlay": "オーバーレイ",
		"blend.darken": "比較(暗)",
		"blend.lighten": "比較(明)",
		zoom: "表示倍率",
		zoomLevel: "表示倍率 {value}",
		zoomIn: "拡大",
		zoomOut: "縮小",
		zoomFit: "画面に合わせる",
		imageSize: "画像サイズ",
		currentSize: "現在のサイズ: {width} × {height} px",
		width: "幅",
		height: "高さ",
		keepAspectRatio: "縦横比を保つ",
		resizeMethod: "方法",
		"resize.scale": "拡大・縮小",
		"resize.canvas": "余白を足す・端を切る",
		interpolation: "補間",
		"interpolation.smooth": "なめらか",
		"interpolation.nearest": "ドット(補間しない)",
		anchor: "基準点",
		"anchor.top-left": "左上",
		"anchor.top": "上",
		"anchor.top-right": "右上",
		"anchor.left": "左",
		"anchor.center": "中央",
		"anchor.right": "右",
		"anchor.bottom-left": "左下",
		"anchor.bottom": "下",
		"anchor.bottom-right": "右下",
		invalidSize: "1 以上の整数を入力してください",
		sizeTooLarge: "画像が大きすぎるため、変更できません",
		palette: "パレット",
		standardPalette: "標準",
		currentColor: "現在の色",
		colorCode: "カラーコード",
		invalidColorCode: "#rrggbb の形式で入力してください",
		editPalette: "編集",
		newPalette: "新しいパレット",
		paletteCopyName: "{name} のコピー",
		editPaletteHeading: "パレットを編集",
		paletteName: "パレット名",
		resetPalette: "標準に戻す",
		delete: "削除",
		save: "保存",
		loading: "読み込み中",
		paletteImageError: "このパレットを読み込めません",
		paletteSetError: "パレットを読み込めません",
		confirmDiscard: "変更を破棄しますか？",
		discard: "破棄",
		keepEditing: "編集を続ける",
		confirmDeletePalette: "「{name}」を削除しますか？",
		confirmResetPalette: "標準パレットに戻しますか？ 元に戻す履歴も消えます。"
	},
	en: {
		toolbar: "Toolbar",
		pen: "Pen",
		eraser: "Eraser",
		eyedropper: "Eyedropper",
		color: "Color",
		lineWidth: "Line width",
		undo: "Undo",
		redo: "Redo",
		layers: "Layers",
		more: "More",
		drawingArea: "Drawing area",
		addLayer: "Add layer",
		duplicateLayer: "Duplicate layer",
		removeLayer: "Delete layer",
		mergeDown: "Merge down",
		moveUp: "Move up",
		moveDown: "Move down",
		rename: "Rename",
		layerName: "Layer name",
		showLayer: "Show {name}",
		lock: "Lock",
		opacity: "Opacity",
		blendMode: "Blend mode",
		close: "Close",
		ok: "OK",
		cancel: "Cancel",
		"blend.normal": "Normal",
		"blend.multiply": "Multiply",
		"blend.screen": "Screen",
		"blend.overlay": "Overlay",
		"blend.darken": "Darken",
		"blend.lighten": "Lighten",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Zoom in",
		zoomOut: "Zoom out",
		zoomFit: "Fit to screen",
		imageSize: "Image size",
		currentSize: "Current size: {width} × {height} px",
		width: "Width",
		height: "Height",
		keepAspectRatio: "Keep aspect ratio",
		resizeMethod: "Method",
		"resize.scale": "Scale",
		"resize.canvas": "Extend or crop",
		interpolation: "Interpolation",
		"interpolation.smooth": "Smooth",
		"interpolation.nearest": "Nearest neighbor",
		anchor: "Anchor",
		"anchor.top-left": "Top left",
		"anchor.top": "Top",
		"anchor.top-right": "Top right",
		"anchor.left": "Left",
		"anchor.center": "Center",
		"anchor.right": "Right",
		"anchor.bottom-left": "Bottom left",
		"anchor.bottom": "Bottom",
		"anchor.bottom-right": "Bottom right",
		invalidSize: "Enter a whole number of 1 or more",
		sizeTooLarge: "The image is too large to resize",
		palette: "Palette",
		standardPalette: "Standard",
		currentColor: "Current color",
		colorCode: "Color code",
		invalidColorCode: "Enter a color code such as #rrggbb",
		editPalette: "Edit",
		newPalette: "New palette",
		paletteCopyName: "Copy of {name}",
		editPaletteHeading: "Edit palette",
		paletteName: "Palette name",
		resetPalette: "Reset to standard",
		delete: "Delete",
		save: "Save",
		loading: "Loading",
		paletteImageError: "This palette could not be loaded",
		paletteSetError: "The palettes could not be loaded",
		confirmDiscard: "Discard your changes?",
		discard: "Discard",
		keepEditing: "Keep editing",
		confirmDeletePalette: "Delete \"{name}\"?",
		confirmResetPalette: "Reset to the standard palette? The undo history will also be cleared."
	},
	"zh-CN": {
		toolbar: "工具栏",
		pen: "画笔",
		eraser: "橡皮擦",
		eyedropper: "吸管",
		color: "颜色",
		lineWidth: "线条粗细",
		undo: "撤销",
		redo: "重做",
		layers: "图层",
		more: "更多",
		drawingArea: "绘图区域",
		addLayer: "添加图层",
		duplicateLayer: "复制图层",
		removeLayer: "删除图层",
		mergeDown: "向下合并",
		moveUp: "上移",
		moveDown: "下移",
		rename: "重命名",
		layerName: "图层名称",
		showLayer: "显示 {name}",
		lock: "锁定",
		opacity: "不透明度",
		blendMode: "混合模式",
		close: "关闭",
		ok: "确定",
		cancel: "取消",
		"blend.normal": "正常",
		"blend.multiply": "正片叠底",
		"blend.screen": "滤色",
		"blend.overlay": "叠加",
		"blend.darken": "变暗",
		"blend.lighten": "变亮",
		zoom: "缩放",
		zoomLevel: "缩放 {value}",
		zoomIn: "放大",
		zoomOut: "缩小",
		zoomFit: "适合屏幕",
		imageSize: "图像大小",
		currentSize: "当前大小：{width} × {height} px",
		width: "宽度",
		height: "高度",
		keepAspectRatio: "保持宽高比",
		resizeMethod: "方式",
		"resize.scale": "缩放",
		"resize.canvas": "扩展或裁剪",
		interpolation: "插值",
		"interpolation.smooth": "平滑",
		"interpolation.nearest": "最近邻",
		anchor: "锚点",
		"anchor.top-left": "左上",
		"anchor.top": "上",
		"anchor.top-right": "右上",
		"anchor.left": "左",
		"anchor.center": "居中",
		"anchor.right": "右",
		"anchor.bottom-left": "左下",
		"anchor.bottom": "下",
		"anchor.bottom-right": "右下",
		invalidSize: "请输入大于或等于 1 的整数",
		sizeTooLarge: "图像过大，无法调整大小",
		palette: "调色板",
		standardPalette: "标准",
		currentColor: "当前颜色",
		colorCode: "颜色代码",
		invalidColorCode: "请输入 #rrggbb 格式的颜色代码",
		editPalette: "编辑",
		newPalette: "新建调色板",
		paletteCopyName: "{name} 的副本",
		editPaletteHeading: "编辑调色板",
		paletteName: "调色板名称",
		resetPalette: "恢复为标准",
		delete: "删除",
		save: "保存",
		loading: "正在加载",
		paletteImageError: "无法加载此调色板",
		paletteSetError: "无法加载调色板",
		confirmDiscard: "要放弃更改吗？",
		discard: "放弃",
		keepEditing: "继续编辑",
		confirmDeletePalette: "要删除“{name}”吗？",
		confirmResetPalette: "要恢复为标准调色板吗？撤销记录也将被清除。"
	},
	"zh-TW": {
		toolbar: "工具列",
		pen: "畫筆",
		eraser: "橡皮擦",
		eyedropper: "滴管",
		color: "顏色",
		lineWidth: "線條粗細",
		undo: "復原",
		redo: "重做",
		layers: "圖層",
		more: "更多",
		drawingArea: "繪圖區域",
		addLayer: "新增圖層",
		duplicateLayer: "複製圖層",
		removeLayer: "刪除圖層",
		mergeDown: "向下合併",
		moveUp: "上移",
		moveDown: "下移",
		rename: "重新命名",
		layerName: "圖層名稱",
		showLayer: "顯示 {name}",
		lock: "鎖定",
		opacity: "不透明度",
		blendMode: "混合模式",
		close: "關閉",
		ok: "確定",
		cancel: "取消",
		"blend.normal": "正常",
		"blend.multiply": "色彩增值",
		"blend.screen": "濾色",
		"blend.overlay": "覆蓋",
		"blend.darken": "變暗",
		"blend.lighten": "變亮",
		zoom: "縮放",
		zoomLevel: "縮放 {value}",
		zoomIn: "放大",
		zoomOut: "縮小",
		zoomFit: "符合螢幕",
		imageSize: "影像大小",
		currentSize: "目前大小：{width} × {height} px",
		width: "寬度",
		height: "高度",
		keepAspectRatio: "保持長寬比",
		resizeMethod: "方式",
		"resize.scale": "縮放",
		"resize.canvas": "擴展或裁切",
		interpolation: "內插",
		"interpolation.smooth": "平滑",
		"interpolation.nearest": "最近鄰",
		anchor: "錨點",
		"anchor.top-left": "左上",
		"anchor.top": "上",
		"anchor.top-right": "右上",
		"anchor.left": "左",
		"anchor.center": "置中",
		"anchor.right": "右",
		"anchor.bottom-left": "左下",
		"anchor.bottom": "下",
		"anchor.bottom-right": "右下",
		invalidSize: "請輸入大於或等於 1 的整數",
		sizeTooLarge: "影像過大，無法調整大小",
		palette: "調色盤",
		standardPalette: "標準",
		currentColor: "目前顏色",
		colorCode: "色碼",
		invalidColorCode: "請以 #rrggbb 格式輸入色碼",
		editPalette: "編輯",
		newPalette: "新增調色盤",
		paletteCopyName: "{name} 的副本",
		editPaletteHeading: "編輯調色盤",
		paletteName: "調色盤名稱",
		resetPalette: "還原為標準",
		delete: "刪除",
		save: "儲存",
		loading: "載入中",
		paletteImageError: "無法載入此調色盤",
		paletteSetError: "無法載入調色盤",
		confirmDiscard: "要捨棄變更嗎？",
		discard: "捨棄",
		keepEditing: "繼續編輯",
		confirmDeletePalette: "要刪除「{name}」嗎？",
		confirmResetPalette: "要還原為標準調色盤嗎？復原記錄也會被清除。"
	},
	ar: {
		toolbar: "شريط الأدوات",
		pen: "قلم",
		eraser: "ممحاة",
		eyedropper: "قطارة",
		color: "اللون",
		lineWidth: "سُمك الخط",
		undo: "تراجع",
		redo: "إعادة",
		layers: "الطبقات",
		more: "المزيد",
		drawingArea: "منطقة الرسم",
		addLayer: "إضافة طبقة",
		duplicateLayer: "تكرار الطبقة",
		removeLayer: "حذف الطبقة",
		mergeDown: "دمج مع الطبقة السفلية",
		moveUp: "نقل للأعلى",
		moveDown: "نقل للأسفل",
		rename: "إعادة التسمية",
		layerName: "اسم الطبقة",
		showLayer: "إظهار {name}",
		lock: "قفل",
		opacity: "العتامة",
		blendMode: "وضع المزج",
		close: "إغلاق",
		ok: "موافق",
		cancel: "إلغاء",
		"blend.normal": "عادي",
		"blend.multiply": "ضرب",
		"blend.screen": "شاشة",
		"blend.overlay": "تراكب",
		"blend.darken": "تغميق",
		"blend.lighten": "تفتيح",
		zoom: "التكبير",
		zoomLevel: "التكبير {value}",
		zoomIn: "تكبير",
		zoomOut: "تصغير",
		zoomFit: "ملاءمة الشاشة",
		imageSize: "حجم الصورة",
		currentSize: "الحجم الحالي: {width} × {height} px",
		width: "العرض",
		height: "الارتفاع",
		keepAspectRatio: "الحفاظ على نسبة العرض إلى الارتفاع",
		resizeMethod: "الطريقة",
		"resize.scale": "تحجيم",
		"resize.canvas": "توسيع أو قص",
		interpolation: "الاستيفاء",
		"interpolation.smooth": "سلس",
		"interpolation.nearest": "أقرب جار",
		anchor: "نقطة الارتكاز",
		"anchor.top-left": "أعلى اليسار",
		"anchor.top": "أعلى",
		"anchor.top-right": "أعلى اليمين",
		"anchor.left": "اليسار",
		"anchor.center": "الوسط",
		"anchor.right": "اليمين",
		"anchor.bottom-left": "أسفل اليسار",
		"anchor.bottom": "أسفل",
		"anchor.bottom-right": "أسفل اليمين",
		invalidSize: "أدخل عددًا صحيحًا يساوي 1 أو أكبر",
		sizeTooLarge: "الصورة كبيرة جدًا بحيث يتعذر تغيير حجمها",
		palette: "لوحة الألوان",
		standardPalette: "قياسية",
		currentColor: "اللون الحالي",
		colorCode: "رمز اللون",
		invalidColorCode: "أدخل رمز لون مثل #rrggbb",
		editPalette: "تعديل",
		newPalette: "لوحة ألوان جديدة",
		paletteCopyName: "نسخة من {name}",
		editPaletteHeading: "تعديل لوحة الألوان",
		paletteName: "اسم لوحة الألوان",
		resetPalette: "إعادة إلى القياسية",
		delete: "حذف",
		save: "حفظ",
		loading: "جارٍ التحميل",
		paletteImageError: "تعذّر تحميل لوحة الألوان هذه",
		paletteSetError: "تعذّر تحميل لوحات الألوان",
		confirmDiscard: "هل تريد تجاهل التغييرات؟",
		discard: "تجاهل",
		keepEditing: "متابعة التعديل",
		confirmDeletePalette: "هل تريد حذف \"{name}\"؟",
		confirmResetPalette: "هل تريد الإعادة إلى لوحة الألوان القياسية؟ سيتم أيضًا مسح سجل التراجع."
	},
	hi: {
		toolbar: "टूलबार",
		pen: "पेन",
		eraser: "इरेज़र",
		eyedropper: "आईड्रॉपर",
		color: "रंग",
		lineWidth: "रेखा की मोटाई",
		undo: "पूर्ववत करें",
		redo: "फिर से करें",
		layers: "लेयर",
		more: "और",
		drawingArea: "ड्रॉइंग क्षेत्र",
		addLayer: "लेयर जोड़ें",
		duplicateLayer: "लेयर की कॉपी बनाएँ",
		removeLayer: "लेयर हटाएँ",
		mergeDown: "नीचे वाली लेयर में मिलाएँ",
		moveUp: "ऊपर ले जाएँ",
		moveDown: "नीचे ले जाएँ",
		rename: "नाम बदलें",
		layerName: "लेयर का नाम",
		showLayer: "{name} दिखाएँ",
		lock: "लॉक",
		opacity: "अपारदर्शिता",
		blendMode: "ब्लेंड मोड",
		close: "बंद करें",
		ok: "ठीक है",
		cancel: "रद्द करें",
		"blend.normal": "सामान्य",
		"blend.multiply": "मल्टीप्लाई",
		"blend.screen": "स्क्रीन",
		"blend.overlay": "ओवरले",
		"blend.darken": "डार्कन",
		"blend.lighten": "लाइटन",
		zoom: "ज़ूम",
		zoomLevel: "ज़ूम {value}",
		zoomIn: "ज़ूम इन",
		zoomOut: "ज़ूम आउट",
		zoomFit: "स्क्रीन में फ़िट करें",
		imageSize: "छवि का आकार",
		currentSize: "वर्तमान आकार: {width} × {height} px",
		width: "चौड़ाई",
		height: "ऊँचाई",
		keepAspectRatio: "पक्षानुपात बनाए रखें",
		resizeMethod: "तरीका",
		"resize.scale": "स्केल करें",
		"resize.canvas": "बढ़ाएँ या काटें",
		interpolation: "इंटरपोलेशन",
		"interpolation.smooth": "स्मूद",
		"interpolation.nearest": "निकटतम पड़ोसी",
		anchor: "एंकर",
		"anchor.top-left": "ऊपर बाएँ",
		"anchor.top": "ऊपर",
		"anchor.top-right": "ऊपर दाएँ",
		"anchor.left": "बाएँ",
		"anchor.center": "बीच में",
		"anchor.right": "दाएँ",
		"anchor.bottom-left": "नीचे बाएँ",
		"anchor.bottom": "नीचे",
		"anchor.bottom-right": "नीचे दाएँ",
		invalidSize: "1 या उससे बड़ी पूर्ण संख्या दर्ज करें",
		sizeTooLarge: "छवि इतनी बड़ी है कि उसका आकार नहीं बदला जा सकता",
		palette: "पैलेट",
		standardPalette: "मानक",
		currentColor: "वर्तमान रंग",
		colorCode: "रंग कोड",
		invalidColorCode: "#rrggbb जैसा रंग कोड दर्ज करें",
		editPalette: "संपादित करें",
		newPalette: "नया पैलेट",
		paletteCopyName: "{name} की प्रति",
		editPaletteHeading: "पैलेट संपादित करें",
		paletteName: "पैलेट का नाम",
		resetPalette: "मानक पर रीसेट करें",
		delete: "हटाएँ",
		save: "सहेजें",
		loading: "लोड हो रहा है",
		paletteImageError: "यह पैलेट लोड नहीं हो सका",
		paletteSetError: "पैलेट लोड नहीं हो सके",
		confirmDiscard: "क्या आप अपने बदलाव छोड़ना चाहते हैं?",
		discard: "छोड़ें",
		keepEditing: "संपादन जारी रखें",
		confirmDeletePalette: "\"{name}\" हटाएँ?",
		confirmResetPalette: "मानक पैलेट पर रीसेट करें? पूर्ववत करने का इतिहास भी साफ़ हो जाएगा।"
	},
	es: {
		toolbar: "Barra de herramientas",
		pen: "Lápiz",
		eraser: "Borrador",
		eyedropper: "Cuentagotas",
		color: "Color",
		lineWidth: "Grosor del trazo",
		undo: "Deshacer",
		redo: "Rehacer",
		layers: "Capas",
		more: "Más",
		drawingArea: "Área de dibujo",
		addLayer: "Añadir capa",
		duplicateLayer: "Duplicar capa",
		removeLayer: "Eliminar capa",
		mergeDown: "Combinar hacia abajo",
		moveUp: "Subir",
		moveDown: "Bajar",
		rename: "Cambiar nombre",
		layerName: "Nombre de la capa",
		showLayer: "Mostrar {name}",
		lock: "Bloquear",
		opacity: "Opacidad",
		blendMode: "Modo de fusión",
		close: "Cerrar",
		ok: "Aceptar",
		cancel: "Cancelar",
		"blend.normal": "Normal",
		"blend.multiply": "Multiplicar",
		"blend.screen": "Trama",
		"blend.overlay": "Superponer",
		"blend.darken": "Oscurecer",
		"blend.lighten": "Aclarar",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Acercar",
		zoomOut: "Alejar",
		zoomFit: "Ajustar a la pantalla",
		imageSize: "Tamaño de la imagen",
		currentSize: "Tamaño actual: {width} × {height} px",
		width: "Ancho",
		height: "Alto",
		keepAspectRatio: "Mantener la proporción",
		resizeMethod: "Método",
		"resize.scale": "Escalar",
		"resize.canvas": "Ampliar o recortar",
		interpolation: "Interpolación",
		"interpolation.smooth": "Suave",
		"interpolation.nearest": "Vecino más cercano",
		anchor: "Punto de anclaje",
		"anchor.top-left": "Arriba a la izquierda",
		"anchor.top": "Arriba",
		"anchor.top-right": "Arriba a la derecha",
		"anchor.left": "Izquierda",
		"anchor.center": "Centro",
		"anchor.right": "Derecha",
		"anchor.bottom-left": "Abajo a la izquierda",
		"anchor.bottom": "Abajo",
		"anchor.bottom-right": "Abajo a la derecha",
		invalidSize: "Introduce un número entero igual o mayor que 1",
		sizeTooLarge: "La imagen es demasiado grande para cambiar su tamaño",
		palette: "Paleta",
		standardPalette: "Estándar",
		currentColor: "Color actual",
		colorCode: "Código de color",
		invalidColorCode: "Introduce un código de color como #rrggbb",
		editPalette: "Editar",
		newPalette: "Nueva paleta",
		paletteCopyName: "Copia de {name}",
		editPaletteHeading: "Editar paleta",
		paletteName: "Nombre de la paleta",
		resetPalette: "Restablecer a estándar",
		delete: "Eliminar",
		save: "Guardar",
		loading: "Cargando",
		paletteImageError: "No se pudo cargar esta paleta",
		paletteSetError: "No se pudieron cargar las paletas",
		confirmDiscard: "¿Descartar los cambios?",
		discard: "Descartar",
		keepEditing: "Seguir editando",
		confirmDeletePalette: "¿Eliminar «{name}»?",
		confirmResetPalette: "¿Restablecer a la paleta estándar? También se borrará el historial de deshacer."
	},
	fr: {
		toolbar: "Barre d'outils",
		pen: "Stylo",
		eraser: "Gomme",
		eyedropper: "Pipette",
		color: "Couleur",
		lineWidth: "Épaisseur du trait",
		undo: "Annuler",
		redo: "Rétablir",
		layers: "Calques",
		more: "Plus",
		drawingArea: "Zone de dessin",
		addLayer: "Ajouter un calque",
		duplicateLayer: "Dupliquer le calque",
		removeLayer: "Supprimer le calque",
		mergeDown: "Fusionner avec le calque inférieur",
		moveUp: "Monter",
		moveDown: "Descendre",
		rename: "Renommer",
		layerName: "Nom du calque",
		showLayer: "Afficher {name}",
		lock: "Verrouiller",
		opacity: "Opacité",
		blendMode: "Mode de fusion",
		close: "Fermer",
		ok: "OK",
		cancel: "Abandonner",
		"blend.normal": "Normal",
		"blend.multiply": "Produit",
		"blend.screen": "Écran",
		"blend.overlay": "Incrustation",
		"blend.darken": "Obscurcir",
		"blend.lighten": "Éclaircir",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Zoom avant",
		zoomOut: "Zoom arrière",
		zoomFit: "Ajuster à l’écran",
		imageSize: "Taille de l’image",
		currentSize: "Taille actuelle : {width} × {height} px",
		width: "Largeur",
		height: "Hauteur",
		keepAspectRatio: "Conserver les proportions",
		resizeMethod: "Méthode",
		"resize.scale": "Mettre à l’échelle",
		"resize.canvas": "Agrandir ou rogner",
		interpolation: "Interpolation",
		"interpolation.smooth": "Lissée",
		"interpolation.nearest": "Plus proche voisin",
		anchor: "Point d’ancrage",
		"anchor.top-left": "En haut à gauche",
		"anchor.top": "En haut",
		"anchor.top-right": "En haut à droite",
		"anchor.left": "À gauche",
		"anchor.center": "Au centre",
		"anchor.right": "À droite",
		"anchor.bottom-left": "En bas à gauche",
		"anchor.bottom": "En bas",
		"anchor.bottom-right": "En bas à droite",
		invalidSize: "Saisissez un nombre entier supérieur ou égal à 1",
		sizeTooLarge: "L’image est trop grande pour être redimensionnée",
		palette: "Palette",
		standardPalette: "Standard",
		currentColor: "Couleur actuelle",
		colorCode: "Code couleur",
		invalidColorCode: "Saisissez un code couleur comme #rrggbb",
		editPalette: "Modifier",
		newPalette: "Nouvelle palette",
		paletteCopyName: "Copie de {name}",
		editPaletteHeading: "Modifier la palette",
		paletteName: "Nom de la palette",
		resetPalette: "Rétablir la palette standard",
		delete: "Supprimer",
		save: "Enregistrer",
		loading: "Chargement",
		paletteImageError: "Impossible de charger cette palette",
		paletteSetError: "Impossible de charger les palettes",
		confirmDiscard: "Abandonner les modifications ?",
		discard: "Abandonner",
		keepEditing: "Continuer la modification",
		confirmDeletePalette: "Supprimer « {name} » ?",
		confirmResetPalette: "Rétablir la palette standard ? L'historique d'annulation sera également effacé."
	},
	bn: {
		toolbar: "টুলবার",
		pen: "কলম",
		eraser: "ইরেজার",
		eyedropper: "আইড্রপার",
		color: "রং",
		lineWidth: "রেখার পুরুত্ব",
		undo: "পূর্বাবস্থায় ফেরান",
		redo: "পুনরায় করুন",
		layers: "লেয়ার",
		more: "আরও",
		drawingArea: "আঁকার জায়গা",
		addLayer: "লেয়ার যোগ করুন",
		duplicateLayer: "লেয়ারের প্রতিলিপি তৈরি করুন",
		removeLayer: "লেয়ার মুছুন",
		mergeDown: "নিচের লেয়ারের সাথে মেশান",
		moveUp: "উপরে সরান",
		moveDown: "নিচে সরান",
		rename: "নাম পরিবর্তন করুন",
		layerName: "লেয়ারের নাম",
		showLayer: "{name} দেখান",
		lock: "লক",
		opacity: "অস্বচ্ছতা",
		blendMode: "ব্লেন্ড মোড",
		close: "বন্ধ করুন",
		ok: "ঠিক আছে",
		cancel: "বাতিল করুন",
		"blend.normal": "সাধারণ",
		"blend.multiply": "মাল্টিপ্লাই",
		"blend.screen": "স্ক্রিন",
		"blend.overlay": "ওভারলে",
		"blend.darken": "ডার্কেন",
		"blend.lighten": "লাইটেন",
		zoom: "জুম",
		zoomLevel: "জুম {value}",
		zoomIn: "জুম ইন",
		zoomOut: "জুম আউট",
		zoomFit: "স্ক্রিনে মানানসই করুন",
		imageSize: "ছবির আকার",
		currentSize: "বর্তমান আকার: {width} × {height} px",
		width: "প্রস্থ",
		height: "উচ্চতা",
		keepAspectRatio: "অনুপাত বজায় রাখুন",
		resizeMethod: "পদ্ধতি",
		"resize.scale": "স্কেল করুন",
		"resize.canvas": "বাড়ান বা ক্রপ করুন",
		interpolation: "ইন্টারপোলেশন",
		"interpolation.smooth": "মসৃণ",
		"interpolation.nearest": "নিকটতম প্রতিবেশী",
		anchor: "অ্যাঙ্কর",
		"anchor.top-left": "উপরে বামে",
		"anchor.top": "উপরে",
		"anchor.top-right": "উপরে ডানে",
		"anchor.left": "বামে",
		"anchor.center": "মাঝখানে",
		"anchor.right": "ডানে",
		"anchor.bottom-left": "নিচে বামে",
		"anchor.bottom": "নিচে",
		"anchor.bottom-right": "নিচে ডানে",
		invalidSize: "1 বা তার বেশি একটি পূর্ণসংখ্যা লিখুন",
		sizeTooLarge: "ছবিটি এত বড় যে আকার পরিবর্তন করা যাবে না",
		palette: "প্যালেট",
		standardPalette: "স্ট্যান্ডার্ড",
		currentColor: "বর্তমান রং",
		colorCode: "রঙের কোড",
		invalidColorCode: "#rrggbb এর মতো রঙের কোড লিখুন",
		editPalette: "সম্পাদনা",
		newPalette: "নতুন প্যালেট",
		paletteCopyName: "{name}-এর অনুলিপি",
		editPaletteHeading: "প্যালেট সম্পাদনা করুন",
		paletteName: "প্যালেটের নাম",
		resetPalette: "স্ট্যান্ডার্ডে ফিরিয়ে আনুন",
		delete: "মুছুন",
		save: "সংরক্ষণ করুন",
		loading: "লোড হচ্ছে",
		paletteImageError: "এই প্যালেটটি লোড করা যায়নি",
		paletteSetError: "প্যালেটগুলি লোড করা যায়নি",
		confirmDiscard: "পরিবর্তনগুলি বাতিল করবেন?",
		discard: "বাতিল করুন",
		keepEditing: "সম্পাদনা চালিয়ে যান",
		confirmDeletePalette: "\"{name}\" মুছবেন?",
		confirmResetPalette: "স্ট্যান্ডার্ড প্যালেটে ফিরিয়ে আনবেন? পূর্বাবস্থায় ফেরানোর ইতিহাসও মুছে যাবে।"
	},
	ru: {
		toolbar: "Панель инструментов",
		pen: "Перо",
		eraser: "Ластик",
		eyedropper: "Пипетка",
		color: "Цвет",
		lineWidth: "Толщина линии",
		undo: "Отменить",
		redo: "Повторить",
		layers: "Слои",
		more: "Ещё",
		drawingArea: "Область рисования",
		addLayer: "Добавить слой",
		duplicateLayer: "Дублировать слой",
		removeLayer: "Удалить слой",
		mergeDown: "Объединить с нижним",
		moveUp: "Переместить вверх",
		moveDown: "Переместить вниз",
		rename: "Переименовать",
		layerName: "Имя слоя",
		showLayer: "Показать {name}",
		lock: "Заблокировать",
		opacity: "Непрозрачность",
		blendMode: "Режим наложения",
		close: "Закрыть",
		ok: "OK",
		cancel: "Отмена",
		"blend.normal": "Обычный",
		"blend.multiply": "Умножение",
		"blend.screen": "Экран",
		"blend.overlay": "Перекрытие",
		"blend.darken": "Замена тёмным",
		"blend.lighten": "Замена светлым",
		zoom: "Масштаб",
		zoomLevel: "Масштаб {value}",
		zoomIn: "Увеличить",
		zoomOut: "Уменьшить",
		zoomFit: "По размеру экрана",
		imageSize: "Размер изображения",
		currentSize: "Текущий размер: {width} × {height} px",
		width: "Ширина",
		height: "Высота",
		keepAspectRatio: "Сохранять пропорции",
		resizeMethod: "Способ",
		"resize.scale": "Масштабировать",
		"resize.canvas": "Расширить или обрезать",
		interpolation: "Интерполяция",
		"interpolation.smooth": "Сглаживание",
		"interpolation.nearest": "Ближайший сосед",
		anchor: "Точка привязки",
		"anchor.top-left": "Сверху слева",
		"anchor.top": "Сверху",
		"anchor.top-right": "Сверху справа",
		"anchor.left": "Слева",
		"anchor.center": "По центру",
		"anchor.right": "Справа",
		"anchor.bottom-left": "Снизу слева",
		"anchor.bottom": "Снизу",
		"anchor.bottom-right": "Снизу справа",
		invalidSize: "Введите целое число не меньше 1",
		sizeTooLarge: "Изображение слишком большое для изменения размера",
		palette: "Палитра",
		standardPalette: "Стандартная",
		currentColor: "Текущий цвет",
		colorCode: "Код цвета",
		invalidColorCode: "Введите код цвета в формате #rrggbb",
		editPalette: "Изменить",
		newPalette: "Новая палитра",
		paletteCopyName: "Копия {name}",
		editPaletteHeading: "Изменить палитру",
		paletteName: "Название палитры",
		resetPalette: "Сбросить до стандартной",
		delete: "Удалить",
		save: "Сохранить",
		loading: "Загрузка",
		paletteImageError: "Не удалось загрузить эту палитру",
		paletteSetError: "Не удалось загрузить палитры",
		confirmDiscard: "Отменить изменения?",
		discard: "Не сохранять",
		keepEditing: "Продолжить редактирование",
		confirmDeletePalette: "Удалить «{name}»?",
		confirmResetPalette: "Сбросить до стандартной палитры? История отмены также будет очищена."
	},
	pt: {
		toolbar: "Barra de ferramentas",
		pen: "Caneta",
		eraser: "Borracha",
		eyedropper: "Conta-gotas",
		color: "Cor",
		lineWidth: "Espessura da linha",
		undo: "Desfazer",
		redo: "Refazer",
		layers: "Camadas",
		more: "Mais",
		drawingArea: "Área de desenho",
		addLayer: "Adicionar camada",
		duplicateLayer: "Duplicar camada",
		removeLayer: "Excluir camada",
		mergeDown: "Mesclar para baixo",
		moveUp: "Mover para cima",
		moveDown: "Mover para baixo",
		rename: "Renomear",
		layerName: "Nome da camada",
		showLayer: "Mostrar {name}",
		lock: "Bloquear",
		opacity: "Opacidade",
		blendMode: "Modo de mesclagem",
		close: "Fechar",
		ok: "OK",
		cancel: "Cancelar",
		"blend.normal": "Normal",
		"blend.multiply": "Multiplicação",
		"blend.screen": "Tela",
		"blend.overlay": "Sobreposição",
		"blend.darken": "Escurecer",
		"blend.lighten": "Clarear",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Ampliar",
		zoomOut: "Reduzir",
		zoomFit: "Ajustar à tela",
		imageSize: "Tamanho da imagem",
		currentSize: "Tamanho atual: {width} × {height} px",
		width: "Largura",
		height: "Altura",
		keepAspectRatio: "Manter proporção",
		resizeMethod: "Método",
		"resize.scale": "Dimensionar",
		"resize.canvas": "Ampliar ou recortar",
		interpolation: "Interpolação",
		"interpolation.smooth": "Suave",
		"interpolation.nearest": "Vizinho mais próximo",
		anchor: "Âncora",
		"anchor.top-left": "Superior esquerdo",
		"anchor.top": "Superior",
		"anchor.top-right": "Superior direito",
		"anchor.left": "Esquerda",
		"anchor.center": "Centro",
		"anchor.right": "Direita",
		"anchor.bottom-left": "Inferior esquerdo",
		"anchor.bottom": "Inferior",
		"anchor.bottom-right": "Inferior direito",
		invalidSize: "Digite um número inteiro maior ou igual a 1",
		sizeTooLarge: "A imagem é grande demais para ser redimensionada",
		palette: "Paleta",
		standardPalette: "Padrão",
		currentColor: "Cor atual",
		colorCode: "Código de cor",
		invalidColorCode: "Insira um código de cor como #rrggbb",
		editPalette: "Editar",
		newPalette: "Nova paleta",
		paletteCopyName: "Cópia de {name}",
		editPaletteHeading: "Editar paleta",
		paletteName: "Nome da paleta",
		resetPalette: "Restaurar padrão",
		delete: "Excluir",
		save: "Salvar",
		loading: "Carregando",
		paletteImageError: "Não foi possível carregar esta paleta",
		paletteSetError: "Não foi possível carregar as paletas",
		confirmDiscard: "Descartar as alterações?",
		discard: "Descartar",
		keepEditing: "Continuar editando",
		confirmDeletePalette: "Excluir \"{name}\"?",
		confirmResetPalette: "Restaurar a paleta padrão? O histórico de desfazer também será apagado."
	},
	ur: {
		toolbar: "ٹول بار",
		pen: "قلم",
		eraser: "ربڑ",
		eyedropper: "آئی ڈراپر",
		color: "رنگ",
		lineWidth: "لکیر کی موٹائی",
		undo: "کالعدم کریں",
		redo: "دوبارہ کریں",
		layers: "لیئرز",
		more: "مزید",
		drawingArea: "ڈرائنگ کا علاقہ",
		addLayer: "لیئر شامل کریں",
		duplicateLayer: "لیئر کی نقل بنائیں",
		removeLayer: "لیئر حذف کریں",
		mergeDown: "نیچے والی لیئر میں ضم کریں",
		moveUp: "اوپر منتقل کریں",
		moveDown: "نیچے منتقل کریں",
		rename: "نام تبدیل کریں",
		layerName: "لیئر کا نام",
		showLayer: "{name} دکھائیں",
		lock: "لاک",
		opacity: "غیر شفافیت",
		blendMode: "بلینڈ موڈ",
		close: "بند کریں",
		ok: "ٹھیک ہے",
		cancel: "منسوخ کریں",
		"blend.normal": "عام",
		"blend.multiply": "ملٹی پلائی",
		"blend.screen": "اسکرین",
		"blend.overlay": "اوورلے",
		"blend.darken": "ڈارکن",
		"blend.lighten": "لائٹن",
		zoom: "زوم",
		zoomLevel: "زوم {value}",
		zoomIn: "زوم اِن",
		zoomOut: "زوم آؤٹ",
		zoomFit: "اسکرین کے مطابق کریں",
		imageSize: "تصویر کا سائز",
		currentSize: "موجودہ سائز: {width} × {height} px",
		width: "چوڑائی",
		height: "اونچائی",
		keepAspectRatio: "تناسب برقرار رکھیں",
		resizeMethod: "طریقہ",
		"resize.scale": "اسکیل کریں",
		"resize.canvas": "بڑھائیں یا کاٹیں",
		interpolation: "انٹرپولیشن",
		"interpolation.smooth": "ہموار",
		"interpolation.nearest": "قریب ترین پڑوسی",
		anchor: "اینکر",
		"anchor.top-left": "اوپر بائیں",
		"anchor.top": "اوپر",
		"anchor.top-right": "اوپر دائیں",
		"anchor.left": "بائیں",
		"anchor.center": "درمیان",
		"anchor.right": "دائیں",
		"anchor.bottom-left": "نیچے بائیں",
		"anchor.bottom": "نیچے",
		"anchor.bottom-right": "نیچے دائیں",
		invalidSize: "1 یا اس سے بڑا مکمل عدد درج کریں",
		sizeTooLarge: "تصویر اتنی بڑی ہے کہ اس کا سائز تبدیل نہیں کیا جا سکتا",
		palette: "پیلیٹ",
		standardPalette: "معیاری",
		currentColor: "موجودہ رنگ",
		colorCode: "رنگ کوڈ",
		invalidColorCode: "#rrggbb جیسا رنگ کوڈ درج کریں",
		editPalette: "ترمیم کریں",
		newPalette: "نیا پیلیٹ",
		paletteCopyName: "{name} کی نقل",
		editPaletteHeading: "پیلیٹ میں ترمیم کریں",
		paletteName: "پیلیٹ کا نام",
		resetPalette: "معیاری پر بحال کریں",
		delete: "حذف کریں",
		save: "محفوظ کریں",
		loading: "لوڈ ہو رہا ہے",
		paletteImageError: "یہ پیلیٹ لوڈ نہیں ہو سکا",
		paletteSetError: "پیلیٹس لوڈ نہیں ہو سکے",
		confirmDiscard: "کیا آپ تبدیلیاں رد کرنا چاہتے ہیں؟",
		discard: "رد کریں",
		keepEditing: "ترمیم جاری رکھیں",
		confirmDeletePalette: "\"{name}\" حذف کریں؟",
		confirmResetPalette: "معیاری پیلیٹ پر بحال کریں؟ کالعدم کرنے کی تاریخ بھی صاف ہو جائے گی۔"
	},
	id: {
		toolbar: "Bilah alat",
		pen: "Pena",
		eraser: "Penghapus",
		eyedropper: "Pipet",
		color: "Warna",
		lineWidth: "Ketebalan garis",
		undo: "Urungkan",
		redo: "Ulangi",
		layers: "Lapisan",
		more: "Lainnya",
		drawingArea: "Area menggambar",
		addLayer: "Tambah lapisan",
		duplicateLayer: "Duplikat lapisan",
		removeLayer: "Hapus lapisan",
		mergeDown: "Gabungkan ke bawah",
		moveUp: "Pindah ke atas",
		moveDown: "Pindah ke bawah",
		rename: "Ganti nama",
		layerName: "Nama lapisan",
		showLayer: "Tampilkan {name}",
		lock: "Kunci",
		opacity: "Opasitas",
		blendMode: "Mode campuran",
		close: "Tutup",
		ok: "OK",
		cancel: "Batal",
		"blend.normal": "Normal",
		"blend.multiply": "Multiply",
		"blend.screen": "Screen",
		"blend.overlay": "Overlay",
		"blend.darken": "Darken",
		"blend.lighten": "Lighten",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Perbesar",
		zoomOut: "Perkecil",
		zoomFit: "Sesuaikan dengan layar",
		imageSize: "Ukuran gambar",
		currentSize: "Ukuran saat ini: {width} × {height} px",
		width: "Lebar",
		height: "Tinggi",
		keepAspectRatio: "Pertahankan rasio aspek",
		resizeMethod: "Metode",
		"resize.scale": "Skalakan",
		"resize.canvas": "Perluas atau pangkas",
		interpolation: "Interpolasi",
		"interpolation.smooth": "Halus",
		"interpolation.nearest": "Tetangga terdekat",
		anchor: "Titik jangkar",
		"anchor.top-left": "Kiri atas",
		"anchor.top": "Atas",
		"anchor.top-right": "Kanan atas",
		"anchor.left": "Kiri",
		"anchor.center": "Tengah",
		"anchor.right": "Kanan",
		"anchor.bottom-left": "Kiri bawah",
		"anchor.bottom": "Bawah",
		"anchor.bottom-right": "Kanan bawah",
		invalidSize: "Masukkan bilangan bulat 1 atau lebih",
		sizeTooLarge: "Gambar terlalu besar untuk diubah ukurannya",
		palette: "Palet",
		standardPalette: "Standar",
		currentColor: "Warna saat ini",
		colorCode: "Kode warna",
		invalidColorCode: "Masukkan kode warna seperti #rrggbb",
		editPalette: "Edit",
		newPalette: "Palet baru",
		paletteCopyName: "Salinan {name}",
		editPaletteHeading: "Edit palet",
		paletteName: "Nama palet",
		resetPalette: "Kembalikan ke standar",
		delete: "Hapus",
		save: "Simpan",
		loading: "Memuat",
		paletteImageError: "Palet ini tidak dapat dimuat",
		paletteSetError: "Palet tidak dapat dimuat",
		confirmDiscard: "Buang perubahan?",
		discard: "Buang",
		keepEditing: "Lanjutkan mengedit",
		confirmDeletePalette: "Hapus \"{name}\"?",
		confirmResetPalette: "Kembalikan ke palet standar? Riwayat urungkan juga akan dihapus."
	},
	de: {
		toolbar: "Werkzeugleiste",
		pen: "Stift",
		eraser: "Radiergummi",
		eyedropper: "Pipette",
		color: "Farbe",
		lineWidth: "Linienstärke",
		undo: "Rückgängig",
		redo: "Wiederholen",
		layers: "Ebenen",
		more: "Mehr",
		drawingArea: "Zeichenbereich",
		addLayer: "Ebene hinzufügen",
		duplicateLayer: "Ebene duplizieren",
		removeLayer: "Ebene löschen",
		mergeDown: "Auf darunterliegende Ebene reduzieren",
		moveUp: "Nach oben verschieben",
		moveDown: "Nach unten verschieben",
		rename: "Umbenennen",
		layerName: "Ebenenname",
		showLayer: "{name} anzeigen",
		lock: "Sperren",
		opacity: "Deckkraft",
		blendMode: "Füllmethode",
		close: "Schließen",
		ok: "OK",
		cancel: "Abbrechen",
		"blend.normal": "Normal",
		"blend.multiply": "Multiplizieren",
		"blend.screen": "Negativ multiplizieren",
		"blend.overlay": "Ineinanderkopieren",
		"blend.darken": "Abdunkeln",
		"blend.lighten": "Aufhellen",
		zoom: "Zoom",
		zoomLevel: "Zoom {value}",
		zoomIn: "Vergrößern",
		zoomOut: "Verkleinern",
		zoomFit: "An Bildschirm anpassen",
		imageSize: "Bildgröße",
		currentSize: "Aktuelle Größe: {width} × {height} px",
		width: "Breite",
		height: "Höhe",
		keepAspectRatio: "Seitenverhältnis beibehalten",
		resizeMethod: "Methode",
		"resize.scale": "Skalieren",
		"resize.canvas": "Erweitern oder zuschneiden",
		interpolation: "Interpolation",
		"interpolation.smooth": "Glatt",
		"interpolation.nearest": "Nächster Nachbar",
		anchor: "Bezugspunkt",
		"anchor.top-left": "Oben links",
		"anchor.top": "Oben",
		"anchor.top-right": "Oben rechts",
		"anchor.left": "Links",
		"anchor.center": "Mitte",
		"anchor.right": "Rechts",
		"anchor.bottom-left": "Unten links",
		"anchor.bottom": "Unten",
		"anchor.bottom-right": "Unten rechts",
		invalidSize: "Geben Sie eine ganze Zahl ab 1 ein",
		sizeTooLarge: "Das Bild ist zu groß, um die Größe zu ändern",
		palette: "Palette",
		standardPalette: "Standard",
		currentColor: "Aktuelle Farbe",
		colorCode: "Farbcode",
		invalidColorCode: "Geben Sie einen Farbcode wie #rrggbb ein",
		editPalette: "Bearbeiten",
		newPalette: "Neue Palette",
		paletteCopyName: "Kopie von {name}",
		editPaletteHeading: "Palette bearbeiten",
		paletteName: "Palettenname",
		resetPalette: "Auf Standard zurücksetzen",
		delete: "Löschen",
		save: "Speichern",
		loading: "Wird geladen",
		paletteImageError: "Diese Palette konnte nicht geladen werden",
		paletteSetError: "Die Paletten konnten nicht geladen werden",
		confirmDiscard: "Änderungen verwerfen?",
		discard: "Verwerfen",
		keepEditing: "Weiter bearbeiten",
		confirmDeletePalette: "„{name}“ löschen?",
		confirmResetPalette: "Auf die Standardpalette zurücksetzen? Der Rückgängig-Verlauf wird ebenfalls gelöscht."
	},
	ko: {
		toolbar: "도구 모음",
		pen: "펜",
		eraser: "지우개",
		eyedropper: "스포이트",
		color: "색상",
		lineWidth: "선 굵기",
		undo: "실행 취소",
		redo: "다시 실행",
		layers: "레이어",
		more: "더 보기",
		drawingArea: "그리기 영역",
		addLayer: "레이어 추가",
		duplicateLayer: "레이어 복제",
		removeLayer: "레이어 삭제",
		mergeDown: "아래 레이어와 병합",
		moveUp: "위로 이동",
		moveDown: "아래로 이동",
		rename: "이름 바꾸기",
		layerName: "레이어 이름",
		showLayer: "{name} 표시",
		lock: "잠금",
		opacity: "불투명도",
		blendMode: "혼합 모드",
		close: "닫기",
		ok: "확인",
		cancel: "취소",
		"blend.normal": "표준",
		"blend.multiply": "곱하기",
		"blend.screen": "스크린",
		"blend.overlay": "오버레이",
		"blend.darken": "어둡게 하기",
		"blend.lighten": "밝게 하기",
		zoom: "확대/축소",
		zoomLevel: "확대/축소 {value}",
		zoomIn: "확대",
		zoomOut: "축소",
		zoomFit: "화면에 맞추기",
		imageSize: "이미지 크기",
		currentSize: "현재 크기: {width} × {height} px",
		width: "너비",
		height: "높이",
		keepAspectRatio: "가로세로 비율 유지",
		resizeMethod: "방법",
		"resize.scale": "확대/축소",
		"resize.canvas": "여백 추가 또는 자르기",
		interpolation: "보간",
		"interpolation.smooth": "부드럽게",
		"interpolation.nearest": "최근접 이웃",
		anchor: "기준점",
		"anchor.top-left": "왼쪽 위",
		"anchor.top": "위",
		"anchor.top-right": "오른쪽 위",
		"anchor.left": "왼쪽",
		"anchor.center": "가운데",
		"anchor.right": "오른쪽",
		"anchor.bottom-left": "왼쪽 아래",
		"anchor.bottom": "아래",
		"anchor.bottom-right": "오른쪽 아래",
		invalidSize: "1 이상의 정수를 입력하세요",
		sizeTooLarge: "이미지가 너무 커서 크기를 변경할 수 없습니다",
		palette: "팔레트",
		standardPalette: "표준",
		currentColor: "현재 색",
		colorCode: "색상 코드",
		invalidColorCode: "#rrggbb 형식으로 색상 코드를 입력하세요",
		editPalette: "편집",
		newPalette: "새 팔레트",
		paletteCopyName: "{name} 사본",
		editPaletteHeading: "팔레트 편집",
		paletteName: "팔레트 이름",
		resetPalette: "표준으로 되돌리기",
		delete: "삭제",
		save: "저장",
		loading: "불러오는 중",
		paletteImageError: "이 팔레트를 불러올 수 없습니다",
		paletteSetError: "팔레트를 불러올 수 없습니다",
		confirmDiscard: "변경 사항을 버리시겠습니까?",
		discard: "버리기",
		keepEditing: "계속 편집",
		confirmDeletePalette: "\"{name}\"을(를) 삭제하시겠습니까?",
		confirmResetPalette: "표준 팔레트로 되돌리시겠습니까? 실행 취소 기록도 지워집니다."
	},
	vi: {
		toolbar: "Thanh công cụ",
		pen: "Bút",
		eraser: "Tẩy",
		eyedropper: "Hút màu",
		color: "Màu",
		lineWidth: "Độ dày nét",
		undo: "Hoàn tác",
		redo: "Làm lại",
		layers: "Lớp",
		more: "Khác",
		drawingArea: "Vùng vẽ",
		addLayer: "Thêm lớp",
		duplicateLayer: "Nhân bản lớp",
		removeLayer: "Xóa lớp",
		mergeDown: "Gộp xuống",
		moveUp: "Di chuyển lên",
		moveDown: "Di chuyển xuống",
		rename: "Đổi tên",
		layerName: "Tên lớp",
		showLayer: "Hiện {name}",
		lock: "Khóa",
		opacity: "Độ mờ đục",
		blendMode: "Chế độ hòa trộn",
		close: "Đóng",
		ok: "OK",
		cancel: "Hủy",
		"blend.normal": "Bình thường",
		"blend.multiply": "Nhân",
		"blend.screen": "Màn hình",
		"blend.overlay": "Phủ",
		"blend.darken": "Tối hơn",
		"blend.lighten": "Sáng hơn",
		zoom: "Thu phóng",
		zoomLevel: "Thu phóng {value}",
		zoomIn: "Phóng to",
		zoomOut: "Thu nhỏ",
		zoomFit: "Vừa màn hình",
		imageSize: "Kích thước ảnh",
		currentSize: "Kích thước hiện tại: {width} × {height} px",
		width: "Chiều rộng",
		height: "Chiều cao",
		keepAspectRatio: "Giữ tỷ lệ khung hình",
		resizeMethod: "Phương pháp",
		"resize.scale": "Co giãn",
		"resize.canvas": "Mở rộng hoặc cắt",
		interpolation: "Nội suy",
		"interpolation.smooth": "Mượt",
		"interpolation.nearest": "Láng giềng gần nhất",
		anchor: "Điểm neo",
		"anchor.top-left": "Trên cùng bên trái",
		"anchor.top": "Trên cùng",
		"anchor.top-right": "Trên cùng bên phải",
		"anchor.left": "Bên trái",
		"anchor.center": "Giữa",
		"anchor.right": "Bên phải",
		"anchor.bottom-left": "Dưới cùng bên trái",
		"anchor.bottom": "Dưới cùng",
		"anchor.bottom-right": "Dưới cùng bên phải",
		invalidSize: "Nhập số nguyên từ 1 trở lên",
		sizeTooLarge: "Ảnh quá lớn để thay đổi kích thước",
		palette: "Bảng màu",
		standardPalette: "Tiêu chuẩn",
		currentColor: "Màu hiện tại",
		colorCode: "Mã màu",
		invalidColorCode: "Nhập mã màu dạng #rrggbb",
		editPalette: "Chỉnh sửa",
		newPalette: "Bảng màu mới",
		paletteCopyName: "Bản sao của {name}",
		editPaletteHeading: "Chỉnh sửa bảng màu",
		paletteName: "Tên bảng màu",
		resetPalette: "Đặt lại về tiêu chuẩn",
		delete: "Xóa",
		save: "Lưu",
		loading: "Đang tải",
		paletteImageError: "Không thể tải bảng màu này",
		paletteSetError: "Không thể tải các bảng màu",
		confirmDiscard: "Hủy các thay đổi?",
		discard: "Hủy bỏ",
		keepEditing: "Tiếp tục chỉnh sửa",
		confirmDeletePalette: "Xóa \"{name}\"?",
		confirmResetPalette: "Đặt lại về bảng màu tiêu chuẩn? Lịch sử hoàn tác cũng sẽ bị xóa."
	}
};
function Z(e, t, n = {}) {
	return X[e][t].replace(/\{(\w+)\}/g, (e, t) => n[t] ?? e);
}
// src/editor/popup.ts
var Q = class {
	root;
	shadow;
	#e = null;
	#t = [];
	constructor(e, t) {
		this.root = e, this.shadow = t;
	}
	get current() {
		return this.#e?.el ?? null;
	}
	isOpen(e) {
		return this.#e?.el === e;
	}
	toggle(e, t, n = {}) {
		this.isOpen(e) ? this.close() : this.open(e, t, n);
	}
	open(e, t, n = {}) {
		this.close({ restoreFocus: !1 }), this.#e = {
			el: e,
			trigger: t,
			previousFocus: this.shadow.activeElement,
			...n
		}, e.hidden = !1, e.dataset.open = "", t.setAttribute("aria-expanded", "true"), n.anchored !== !1 && this.#r(e, t), this.#n(), n.focus?.focus(), e.contains(this.shadow.activeElement) || e.focus();
	}
	close({ restoreFocus: e = !0 } = {}) {
		let t = this.#e;
		if (t && (this.#e = null, this.#t.forEach((e) => e()), this.#t = [], t.anchored !== !1 && (t.el.hidden = !0), delete t.el.dataset.open, t.trigger.setAttribute("aria-expanded", "false"), t.onClose?.(), e)) {
			let e = t.previousFocus instanceof HTMLElement ? t.previousFocus : t.trigger, n = this.shadow.activeElement;
			(!n || t.el.contains(n) || n === t.trigger) && e.focus();
		}
	}
	handlePointerDown(e, t) {
		let n = this.#e;
		return !n || n.el.contains(e) || n.trigger.contains(e) ? !1 : (this.close(), t.contains(e));
	}
	#n() {
		let e = this.shadow.host;
		for (;;) {
			let t = e.getRootNode(), n = e, r = (e) => {
				e.composedPath().includes(n) || this.close();
			};
			if (t.addEventListener("pointerdown", r, !0), this.#t.push(() => t.removeEventListener("pointerdown", r, !0)), !(t instanceof ShadowRoot)) break;
			e = t.host;
		}
	}
	reposition() {
		let e = this.#e;
		e && e.anchored !== !1 && this.#r(e.el, e.trigger);
	}
	#r(e, t) {
		let n = this.root.getBoundingClientRect(), r = t.getBoundingClientRect(), i = getComputedStyle(this.root).direction === "rtl";
		e.style.top = `${r.bottom - n.top + 4}px`, e.style.left = "0px";
		let a = e.offsetWidth, o = i ? r.right - n.left - a : r.left - n.left;
		e.style.left = `${Math.max(4, Math.min(o, n.width - a - 4))}px`;
	}
}, te = "\n/* ホスト要素には、利用者のページの CSS(#container > * 等)も当たる。通常の宣言では外側の CSS が\n   優先されるが、!important の宣言は Shadow DOM の内側が優先されるため、すべて !important にする */\n:host {\n  all: initial !important;\n  display: block !important;\n  width: 100% !important;\n  height: 100% !important;\n  /* 各言語の文字を、利用者のページと同じ書体で表示するため、書体だけは container から継承する */\n  font-family: inherit !important;\n}\n\n.root {\n  --bg: #f3f3f5;\n  --surface: #ffffff;\n  --text: #1f1f24;\n  --muted: #5f6068;\n  --border: #d0d0d7;\n  --accent: #2563eb;\n  --accent-text: #ffffff;\n  --danger: #c62828;\n  --selected: #dbe6fd;\n  --hover: rgba(0, 0, 0, 0.06);\n  --area: #e2e2e7;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.18);\n  color-scheme: light;\n  container-type: size;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  box-sizing: border-box;\n  color: var(--text);\n  background: var(--bg);\n  font-size: 14px;\n  line-height: 1.4;\n  -webkit-tap-highlight-color: transparent;\n}\n\n.root[data-scheme='dark'] {\n  --bg: #1e1f24;\n  --surface: #2a2b31;\n  --text: #ececf1;\n  --muted: #a3a4ad;\n  --border: #44454e;\n  --accent: #7aa2ff;\n  --accent-text: #10131a;\n  --danger: #ff8a80;\n  --selected: #2c3a5e;\n  --hover: rgba(255, 255, 255, 0.08);\n  --area: #141518;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n  color-scheme: dark;\n}\n\n@media (prefers-color-scheme: dark) {\n  .root[data-scheme='auto'] {\n    --bg: #1e1f24;\n    --surface: #2a2b31;\n    --text: #ececf1;\n    --muted: #a3a4ad;\n    --border: #44454e;\n    --accent: #7aa2ff;\n    --accent-text: #10131a;\n    --danger: #ff8a80;\n    --selected: #2c3a5e;\n    --hover: rgba(255, 255, 255, 0.08);\n    --area: #141518;\n    --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n    color-scheme: dark;\n  }\n}\n\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}\n\n/* ペンで描く手のひらが UI に触れたまま止まると、iOS はそれを長押しとして扱って選択を始め、\n   その後のペンの入力が描画に届かなくなるため、選択と長押しのメニューを抑止する\n   (docs/specs/editor.md の「選択の抑止」)。WebKit では user-select と -webkit-user-select が別に扱われ、\n   古い Safari は接頭辞付きにしか対応していないため、両方を指定する */\n.root,\n.root * {\n  -webkit-user-select: none;\n  user-select: none;\n  -webkit-touch-callout: none;\n}\n\n/* 文字を入力する欄では、入力した文字を選択・編集できるようにする。iOS では、選択を抑止した欄に\n   文字を入力できなくなることもある */\n.root input[type='number'],\n.root input[type='text'] {\n  -webkit-user-select: text;\n  user-select: text;\n  -webkit-touch-callout: default;\n}\n\nbutton,\ninput,\nselect {\n  font: inherit;\n  color: inherit;\n}\n\n[hidden] {\n  display: none !important;\n}\n\n.editor {\n  position: absolute;\n  inset: 0;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-rows: auto minmax(0, 1fr);\n  grid-template-areas:\n    'toolbar toolbar'\n    'area panel';\n}\n\n/* ---- ツールバー ---- */\n\n.toolbar {\n  grid-area: toolbar;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  min-height: 52px;\n  padding: 4px;\n  overflow-x: auto;\n  background: var(--surface);\n  border-block-end: 1px solid var(--border);\n}\n\n.toolbar .separator {\n  width: 1px;\n  height: 28px;\n  margin-inline: 4px;\n  background: var(--border);\n  flex: none;\n}\n\n.btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0 10px;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  cursor: pointer;\n  flex: none;\n}\n\n.btn.icon-only {\n  padding: 0;\n}\n\n.btn:hover:not(:disabled) {\n  background: var(--hover);\n}\n\n.btn:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.btn[aria-pressed='true'],\n.btn[aria-expanded='true'] {\n  background: var(--selected);\n  color: var(--accent);\n}\n\n.btn svg {\n  width: 22px;\n  height: 22px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n  flex: none;\n}\n\n:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 1px;\n}\n\n.color {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  flex: none;\n}\n\n.color input {\n  width: 30px;\n  height: 30px;\n  padding: 0;\n  border: 1px solid var(--border);\n  border-radius: 50%;\n  background: none;\n  cursor: pointer;\n}\n\n.color input::-webkit-color-swatch-wrapper {\n  padding: 0;\n}\n\n.color input::-webkit-color-swatch {\n  border: 0;\n  border-radius: 50%;\n}\n\n.color input::-moz-color-swatch {\n  border: 0;\n  border-radius: 50%;\n}\n\n.width-value {\n  min-width: 2ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.zoom-value {\n  min-width: 5ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.compact-only {\n  display: none !important;\n}\n\n/* ---- 描画エリア ---- */\n\n.area {\n  grid-area: area;\n  position: relative;\n  overflow: hidden;\n  background: var(--area);\n  touch-action: none;\n}\n\n.area[data-hand],\n.area[data-hand] * {\n  cursor: grab;\n}\n\n.area[data-panning],\n.area[data-panning] * {\n  cursor: grabbing;\n}\n\n.area:focus-visible {\n  outline-offset: -2px;\n}\n\n.stage {\n  position: absolute;\n  top: 0;\n  left: 0;\n  transform-origin: 0 0;\n  /* 枠線は、表示倍率(--zoom。scale() で拡縮される)によらず 1 CSS ピクセルにする */\n  box-shadow: 0 0 0 calc(1px / var(--zoom, 1)) var(--border);\n  /* キャンバスの内容は、右から左の言語でも反転しない */\n  direction: ltr;\n}\n\n/* ---- レイヤーパネル ---- */\n\n.panel {\n  grid-area: panel;\n  display: flex;\n  flex-direction: column;\n  width: 280px;\n  min-height: 0;\n  /* 高さが足りない場合は、一覧を最小の高さまで縮めた上で、パネル全体をスクロールする。\n     下部の操作(不透明度・合成モード等)が、エディタの範囲の外で切れないようにするため */\n  overflow-y: auto;\n  background: var(--surface);\n  border-inline-start: 1px solid var(--border);\n}\n\n.panel-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 44px;\n  padding: 0 4px 0 12px;\n  padding-inline: 12px 4px;\n  border-block-end: 1px solid var(--border);\n}\n\n.panel-header h2 {\n  margin: 0;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.layer-list {\n  flex: 1 1 auto;\n  min-height: 88px;\n  margin: 0;\n  padding: 4px;\n  overflow-y: auto;\n  list-style: none;\n}\n\n.layer {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  border-radius: 8px;\n}\n\n.layer[data-active] {\n  background: var(--selected);\n}\n\n.layer .visible {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  flex: none;\n}\n\n.layer .visible input {\n  width: 18px;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.layer .select {\n  flex: 1 1 auto;\n  min-width: 0;\n  justify-content: flex-start;\n  padding-inline: 4px;\n  text-align: start;\n}\n\n.layer .select span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.layer .locked {\n  display: inline-flex;\n  width: 28px;\n  justify-content: center;\n  color: var(--muted);\n  flex: none;\n}\n\n.layer .locked svg {\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n}\n\n.layer-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 2px;\n  padding: 4px;\n  border-block-start: 1px solid var(--border);\n}\n\n.layer-props {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.field {\n  display: grid;\n  gap: 4px;\n}\n\n.field-label {\n  display: flex;\n  justify-content: space-between;\n  color: var(--muted);\n}\n\n.field input[type='range'] {\n  width: 100%;\n  min-height: 44px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.field select {\n  /* Safari は標準の見た目の select に min-height を適用しないため、標準の見た目を使わない */\n  appearance: none;\n  -webkit-appearance: none;\n  min-height: 44px;\n  padding-block: 0;\n  padding-inline: 8px 28px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background-color: var(--surface);\n  /* 開閉を示す矢印 */\n  background-image:\n    linear-gradient(45deg, transparent 50%, currentColor 50%),\n    linear-gradient(135deg, currentColor 50%, transparent 50%);\n  background-position:\n    calc(100% - 16px) 50%,\n    calc(100% - 11px) 50%;\n  background-size: 5px 5px;\n  background-repeat: no-repeat;\n}\n\n.root[dir='rtl'] .field select {\n  background-position:\n    11px 50%,\n    16px 50%;\n}\n\n.rename-form {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.rename-form input {\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n}\n\n.rename-buttons {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n\n.rename-buttons .btn {\n  border: 1px solid var(--border);\n}\n\n.rename-buttons .btn.primary {\n  border-color: var(--accent);\n  background: var(--accent);\n  color: var(--accent-text);\n}\n\n/* ---- ポップオーバー・メニュー ---- */\n\n.popup {\n  position: absolute;\n  z-index: 20;\n  min-width: 200px;\n  padding: 8px;\n  border: 1px solid var(--border);\n  border-radius: 10px;\n  background: var(--surface);\n  box-shadow: var(--shadow);\n}\n\n.menu {\n  min-width: 160px;\n  padding: 4px;\n}\n\n.menu .btn {\n  width: 100%;\n  justify-content: flex-start;\n}\n\n.zoom-heading {\n  gap: 16px;\n  padding: 6px 10px;\n  font-variant-numeric: tabular-nums;\n}\n\n/* ---- 画像サイズのダイアログ ---- */\n\n.dialog {\n  /* エディタの中央に表示する。収まらない場合はダイアログの中をスクロールする */\n  inset: 0;\n  width: min(360px, calc(100% - 16px));\n  height: fit-content;\n  max-height: calc(100% - 16px);\n  margin: auto;\n  overflow-y: auto;\n  box-sizing: border-box;\n  padding: 12px 16px;\n}\n\n.dialog:not([data-open]) {\n  display: none;\n}\n\n.dialog h2 {\n  margin: 0 0 8px;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.dialog-form {\n  display: grid;\n  gap: 10px;\n}\n\n.dialog-form p {\n  margin: 0;\n}\n\n.current-size {\n  color: var(--muted);\n  font-variant-numeric: tabular-nums;\n}\n\n.size-fields {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.size-input {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.size-input .unit {\n  color: var(--muted);\n}\n\n.size-fields input {\n  flex: 1 1 auto;\n  width: 0;\n  min-width: 0;\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n  font-variant-numeric: tabular-nums;\n}\n\n.dialog .check {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 44px;\n  cursor: pointer;\n}\n\n.dialog .check input {\n  width: 18px;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.dialog .modes {\n  display: flex;\n  flex-wrap: wrap;\n  column-gap: 16px;\n  margin: 0;\n  padding: 0;\n  border: 0;\n}\n\n.dialog .modes legend {\n  padding: 0;\n}\n\n.method-options {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  align-items: start;\n  gap: 12px;\n}\n\n.anchor-grid {\n  display: grid;\n  grid-template-columns: repeat(3, 44px);\n  grid-auto-rows: 44px;\n  justify-content: start;\n  /* キャンバスの内容は、右から左の言語でも反転しないため、基準点の並びも反転しない */\n  direction: ltr;\n}\n\n.anchor-cell {\n  display: flex;\n  cursor: pointer;\n}\n\n.anchor-grid input {\n  width: 18px;\n  height: 18px;\n  margin: auto;\n  accent-color: var(--accent);\n  cursor: pointer;\n}\n\n.anchor-cell:has(input:disabled) {\n  cursor: default;\n}\n\n.anchor-grid input:disabled,\n.dialog select:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.dialog-error {\n  color: var(--danger);\n}\n\n/* ---- コンパクトレイアウト ---- */\n\n@container (width < 640px) or (height < 480px) {\n  .editor {\n    grid-template-columns: minmax(0, 1fr);\n    grid-template-areas:\n      'toolbar'\n      'area';\n  }\n\n  .toolbar {\n    gap: 0;\n  }\n\n  .toolbar .separator,\n  .standard-only {\n    display: none !important;\n  }\n\n  .compact-only {\n    display: inline-flex !important;\n  }\n\n  .panel {\n    position: absolute;\n    z-index: 10;\n    inset-block: 52px 0;\n    inset-inline-end: 0;\n    width: min(320px, 100%);\n    border-inline-start: 1px solid var(--border);\n    box-shadow: var(--shadow);\n  }\n\n  .panel:not([data-open]) {\n    display: none;\n  }\n}\n";
function ne() {
	let e = new CSSStyleSheet();
	return e.replaceSync(te), e;
}
// src/editor/Toolbar.ts
var $ = [
	{
		action: "zoomOut",
		icon: l.zoomOut,
		label: "zoomOut"
	},
	{
		action: "zoomIn",
		icon: l.zoomIn,
		label: "zoomIn"
	},
	{
		action: "zoomFit",
		icon: l.zoomFit,
		label: "zoomFit"
	},
	{
		action: "zoom100",
		icon: l.zoom100,
		label: null
	}
], re = class e {
	ctx;
	el;
	widthPopover;
	layersButton;
	moreMenu;
	zoomPopover;
	#e;
	#t;
	#n;
	#r = null;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l;
	#u;
	#d;
	#f;
	#p;
	#m;
	#h;
	#g;
	#_;
	#v = e.#y();
	static #y() {
		let e = document.createElement("canvas");
		return e.width = 1, e.height = 1, e.getContext("2d", { willReadFrequently: !0 });
	}
	constructor(e) {
		this.ctx = e;
		let t = () => e.paint79, n = (t, n, r) => u(e.signal, t, n, r), r = (e, t) => a("button", {
			type: "button",
			class: `btn icon-only ${e}`
		}, [s(t)]);
		this.#c = r("pen", l.pen), this.#l = r("eraser", l.eraser), this.#u = r("eyedropper", l.eyedropper), this.#d = a("input", { type: "color" }), this.#p = a("span", { class: "width-value" }), this.#f = a("button", {
			type: "button",
			class: "btn width",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [s("M4 7h16M4 12h16M4 17h16"), this.#p]), this.#g = r("undo", l.undo), this.#_ = r("redo standard-only", l.redo), this.layersButton = a("button", {
			type: "button",
			class: "btn icon-only layers compact-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false",
			"aria-controls": "layer-panel"
		}, [s(l.layers)]), this.#i = a("button", {
			type: "button",
			class: "btn icon-only more compact-only",
			"aria-haspopup": "menu",
			"aria-expanded": "false"
		}, [s(l.more)]), this.#a = a("button", {
			type: "button",
			class: "btn",
			role: "menuitem"
		}, [s(l.redo), a("span")]);
		let i = (e) => new Map($.map(({ action: t, icon: n }) => [t, a("button", {
			type: "button",
			class: "btn",
			role: e
		}, [s(n), a("span")])]));
		this.#t = i(null), this.#n = i("menuitem"), this.#o = a("button", {
			type: "button",
			class: "btn icon-only image-size standard-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [s(l.imageSize)]), this.#s = a("button", {
			type: "button",
			class: "btn",
			role: "menuitem",
			"aria-haspopup": "dialog"
		}, [s(l.imageSize), a("span")]), this.moreMenu = a("div", {
			class: "popup menu",
			role: "menu",
			tabindex: -1,
			hidden: !0
		}, [
			this.#a,
			...this.#n.values(),
			this.#s
		]), this.#e = a("button", {
			type: "button",
			class: "btn zoom standard-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [a("span", { class: "zoom-value" })]), this.zoomPopover = a("div", {
			class: "popup menu",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [a("div", {
			class: "field-label zoom-heading",
			"aria-hidden": "true"
		}, [a("span", { class: "zoom-label" }), a("span", { class: "zoom-heading-value" })]), ...this.#t.values()]), this.el = a("div", {
			class: "toolbar",
			role: "toolbar"
		}, [
			this.#c,
			this.#l,
			this.#u,
			a("label", { class: "color" }, [this.#d]),
			this.#f,
			a("span", {
				class: "separator",
				"aria-hidden": "true"
			}),
			this.#g,
			this.#_,
			this.#e,
			this.#o,
			this.layersButton,
			this.#i
		]), this.#m = a("input", {
			type: "range",
			min: 1,
			max: 100,
			step: 1
		}), this.#h = a("output", { class: "width-value" }), this.widthPopover = a("div", {
			class: "popup",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [a("div", { class: "field" }, [a("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [a("span", { class: "width-label" }), this.#h]), this.#m])]), n(this.#c, "click", () => t().setTool("pen")), n(this.#l, "click", () => t().setTool("eraser")), n(this.#u, "click", () => t().setTool("eyedropper")), n(this.#d, "input", () => t().setColor(this.#d.value)), n(this.#f, "click", () => e.popups.toggle(this.widthPopover, this.#f, { focus: this.#m })), n(this.#m, "input", () => {
			t().setLineWidth(Number(this.#m.value));
		}), n(this.el, "keydown", (e) => this.#S(e)), n(this.el, "focusin", (e) => {
			e.target instanceof HTMLElement && this.#b().includes(e.target) && this.#x(e.target);
		}), n(this.#g, "click", () => t().undo()), n(this.#_, "click", () => t().redo()), n(this.#i, "click", () => e.popups.toggle(this.moreMenu, this.#i, { focus: this.#a })), n(this.#a, "click", () => {
			t().redo(), e.popups.close();
		}), n(this.#e, "click", () => e.popups.toggle(this.zoomPopover, this.#e, { focus: this.#t.get("zoomIn") ?? null }));
		for (let [t, r] of this.#t) n(r, "click", () => e.zoom(t));
		n(this.#o, "click", () => e.openImageSize(this.#o)), n(this.#s, "click", () => {
			e.popups.close(), e.openImageSize(this.#s);
		});
		for (let [t, r] of this.#n) n(r, "click", () => {
			e.zoom(t), e.popups.close();
		});
	}
	applyLocale() {
		let e = this.ctx.t;
		this.el.setAttribute("aria-label", e("toolbar"));
		let t = (t, n) => {
			t.setAttribute("aria-label", e(n)), t.title = e(n);
		};
		t(this.#c, "pen"), t(this.#l, "eraser"), t(this.#u, "eyedropper"), t(this.#d, "color"), t(this.#f, "lineWidth"), t(this.#g, "undo"), t(this.#_, "redo"), t(this.layersButton, "layers"), t(this.#i, "more"), t(this.#o, "imageSize"), c(this.#s, "span").textContent = e("imageSize"), this.moreMenu.setAttribute("aria-label", e("more")), c(this.#a, "span").textContent = e("redo"), this.zoomPopover.setAttribute("aria-label", e("zoom")), c(this.zoomPopover, ".zoom-label").textContent = e("zoom"), this.#e.title = e("zoom");
		for (let { action: t, label: n } of $) if (n) for (let r of [this.#t, this.#n]) c(r.get(t), "span").textContent = e(n);
		this.#r && this.renderZoom(this.#r), this.widthPopover.setAttribute("aria-label", e("lineWidth")), this.#m.setAttribute("aria-label", e("lineWidth")), c(this.widthPopover, ".width-label").textContent = e("lineWidth");
	}
	renderTool() {
		let e = this.ctx.paint79, t = e.getTool();
		this.#c.setAttribute("aria-pressed", String(t === "pen")), this.#l.setAttribute("aria-pressed", String(t === "eraser")), this.#u.setAttribute("aria-pressed", String(t === "eyedropper")), this.#d.value = this.#C(e.getColor());
		let n = String(F(e.getLineWidth()));
		this.#p.textContent = n, this.#h.textContent = n, this.#m.value !== n && (this.#m.value = n);
	}
	renderZoom(e) {
		this.#r = e, c(this.#e, ".zoom-value").textContent = e.value, c(this.zoomPopover, ".zoom-heading-value").textContent = e.value, this.#e.setAttribute("aria-label", this.ctx.t("zoomLevel", { value: e.value }));
		for (let t of [this.#t, this.#n]) {
			c(t.get("zoom100"), "span").textContent = e.actual;
			let n = t.get("zoomIn"), r = t.get("zoomOut");
			e.canZoomIn && (n.disabled = !1), e.canZoomOut && (r.disabled = !1);
			let i = this.el.getRootNode();
			!e.canZoomIn && i.activeElement === n && r.focus(), !e.canZoomOut && i.activeElement === r && n.focus(), n.disabled = !e.canZoomIn, r.disabled = !e.canZoomOut;
		}
	}
	renderHistory(e) {
		let t = this.ctx.paint79;
		this.#g.disabled = e || !t.canUndo(), this.#_.disabled = e || !t.canRedo(), this.#a.disabled = this.#_.disabled, this.#o.disabled = e, this.#s.disabled = e, this.updateRoving();
	}
	#b() {
		return [...this.el.querySelectorAll("button, input")].filter((e) => !e.disabled && e.getClientRects().length > 0);
	}
	#x(e) {
		for (let t of this.el.querySelectorAll("button, input")) t.tabIndex = t === e ? 0 : -1, t === e ? t.dataset.roving = "" : delete t.dataset.roving;
	}
	updateRoving() {
		let e = this.#b(), t = this.el.querySelector("[data-roving]"), n = t && e.includes(t) ? t : e[0];
		n && this.#x(n);
	}
	#S(e) {
		let t = this.#b(), n = e.target;
		if (!(n instanceof HTMLElement)) return;
		let r = t.indexOf(n);
		if (r < 0) return;
		let i = getComputedStyle(this.el).direction === "rtl", a = H(r, t.length, e.key, i);
		a !== null && (e.preventDefault(), this.#x(t[a]), t[a].focus());
	}
	#C(e) {
		let t = this.#v;
		if (!t) return "#000000";
		t.fillStyle = "#000000", t.fillStyle = e;
		let n = String(t.fillStyle);
		if (/^(#|rgba?\()/i.test(n)) return z(n);
		t.fillStyle = "#000000", t.fillStyle = `color(from ${e} srgb r g b / 1)`, String(t.fillStyle) === "#000000" && (t.fillStyle = n), t.clearRect(0, 0, 1, 1), t.fillRect(0, 0, 1, 1);
		let [r = 0, i = 0, a = 0, o = 0] = t.getImageData(0, 0, 1, 1).data;
		return o === 0 ? "#000000" : z(`rgb(${r}, ${i}, ${a})`);
	}
};
// src/editor/Paint79Editor.ts
function ie(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function ae() {
	return typeof navigator < "u" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}
function oe(e) {
	return e instanceof HTMLTextAreaElement ? !0 : e instanceof HTMLInputElement ? ![
		"button",
		"checkbox",
		"color",
		"radio",
		"range",
		"submit",
		"reset"
	].includes(e.type) : e instanceof HTMLElement && e.isContentEditable;
}
function se() {
	let e = typeof navigator < "u" ? navigator.language : "";
	return e && e.trim() ? r(e) : "en";
}
// src/editor.ts
var ce = class {
	#e;
	#t;
	#n;
	#r;
	#i;
	#a = "standard";
	#o;
	#s;
	#c;
	#l;
	#u;
	#d = [];
	#f = new AbortController();
	#p;
	#m;
	#h = !1;
	#g = 1;
	#_ = {
		pointerTypes: [
			"mouse",
			"touch",
			"pen"
		],
		palmRejection: !1,
		penDetected: !1
	};
	#v = "";
	#y = {
		scale: 1,
		x: 0,
		y: 0
	};
	#b = !0;
	#x = null;
	#S = {
		width: 0,
		height: 0
	};
	#C = null;
	#w = !1;
	#T = /* @__PURE__ */ new Map();
	#E = null;
	#D = !1;
	#O = !1;
	#k = null;
	#A = null;
	constructor(t, n) {
		if (!(t instanceof HTMLElement)) throw TypeError("container には HTMLElement を指定してください");
		if (n ??= {}, !ie(n)) throw TypeError("options にはオブジェクトを指定してください");
		let { colorScheme: i, ...o } = n;
		this.#m = i === void 0 ? "auto" : V(i), this.#p = o.locale === void 0 ? se() : r(o.locale), this.#e = document.createElement("paint79-editor");
		let s = this.#e.attachShadow({ mode: "open" });
		s.adoptedStyleSheets = [ne()];
		let c = a("div", { class: "stage" });
		this.#r = c, this.#n = a("div", {
			class: "area",
			role: "group",
			tabindex: 0
		}, [c]);
		let l = a("div", { class: "editor" }, [this.#n]);
		this.#t = a("div", { class: "root" }, [l]), s.appendChild(this.#t), this.#s = new Q(this.#t, s);
		let u = () => this.#o, d = {
			get paint79() {
				return u();
			},
			popups: this.#s,
			signal: this.#f.signal,
			t: this.#j,
			zoom: (e) => this.#$(e),
			openImageSize: (e) => this.#ie(e)
		};
		this.#c = new re(d), this.#l = new Y(d), this.#u = new q(d), l.prepend(this.#c.el), l.append(this.#l.el), this.#t.append(this.#c.widthPopover, this.#c.zoomPopover, this.#c.moreMenu, this.#u.el), this.#ce(), t.appendChild(this.#e);
		let f = typeof devicePixelRatio == "number" ? devicePixelRatio : 0;
		this.#g = o.pixelRatio === void 0 ? f > 0 ? f : 1 : o.pixelRatio;
		let p = (e, t) => e > 0 ? Math.max(1, Math.floor(e * this.#g)) : t;
		try {
			this.#o = new e(c, {
				...o,
				width: o.width === void 0 ? p(this.#n.clientWidth, 300) : o.width,
				height: o.height === void 0 ? p(this.#n.clientHeight, 150) : o.height,
				locale: this.#p
			});
		} catch (e) {
			throw this.#e.remove(), e;
		}
		o.pointerTypes !== void 0 && (this.#_.pointerTypes = [...o.pointerTypes]), this.#_.palmRejection = o.palmRejection ?? !1, this.#se(), this.#M(), this.#ne(), this.#K(), this.#Y(), this.#i = new ResizeObserver(() => {
			this.#K(), this.#Y(), this.#s.reposition();
		}), this.#i.observe(this.#t), this.#i.observe(this.#n);
	}
	getPaint79() {
		return this.#oe(), this.#o;
	}
	setLocale(e) {
		this.#oe(), this.#p = r(e), this.#o.setLocale(this.#p), this.#se();
	}
	getLocale() {
		return this.#oe(), this.#p;
	}
	setColorScheme(e) {
		this.#oe(), this.#m = V(e, "scheme"), this.#ce();
	}
	getColorScheme() {
		return this.#oe(), this.#m;
	}
	destroy() {
		if (!this.#h) {
			this.#h = !0, this.#d.forEach((e) => e()), this.#d.length = 0, this.#f.abort(), this.#s.close({ restoreFocus: !1 }), this.#i.disconnect();
			try {
				this.#o.destroy();
			} catch {}
			this.#e.remove();
		}
	}
	#j = (e, t) => Z(this.#p, e, t);
	#M() {
		let e = this.#o, t = (t, n) => {
			e.on(t, n), this.#d.push(() => {
				try {
					e.off(t, n);
				} catch {}
			});
		};
		t("toolchange", () => this.#c.renderTool()), t("historychange", () => this.#ae()), t("layerchange", () => this.#l.render()), t("readonlychange", () => this.#ne()), t("strokestart", () => this.#w = !0), t("strokeend", () => this.#C = null), t("change", () => {
			this.#Y(), this.#u.refreshSize();
		});
		let n = (e, t, n, r = !1) => {
			e.addEventListener(t, n, r), this.#d.push(() => e.removeEventListener(t, n, r));
		};
		n(this.#t, "pointerdown", (e) => {
			let t = e.composedPath()[0];
			t instanceof Node && this.#s.handlePointerDown(t, this.#n) && (e.stopPropagation(), e.preventDefault(), e.pointerType === "touch" && this.#z(e));
		}, !0), n(this.#n, "pointerdown", () => this.#v = this.#o.getTool(), !0), n(this.#n, "pointerdown", (e) => {
			this.#n.focus({ preventScroll: !0 });
			let t = e.composedPath()[0] === this.#o.getCanvas();
			t && e.pointerType === "pen" && (this.#_.penDetected = !0);
			let n = G({
				tool: this.#v,
				onCanvas: t,
				pointerType: e.pointerType,
				button: e.button,
				...this.#_,
				activeType: this.#C?.type ?? null
			});
			(this.#w || n) && (this.#C = {
				id: e.pointerId,
				type: e.pointerType
			}, this.#E = null), this.#w = !1;
		}), n(this.#n, "pointerdown", (e) => this.#I(e), !0), n(this.#n, "pointermove", (e) => this.#L(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => this.#R(e), !0);
		n(this.#n, "pointerdown", (e) => this.#B(e), !0), n(this.#n, "pointermove", (e) => this.#V(e), !0);
		for (let e of ["pointerup", "pointercancel"]) n(this.#n, e, (e) => this.#H(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => {
			this.#C?.id === e.pointerId && (this.#C = null);
		});
		n(this.#n, "pointermove", (e) => {
			this.#C?.id === e.pointerId && e.pointerType === "mouse" && e.buttons === 0 && (this.#C = null);
		}), n(this.#t, "keydown", (e) => this.#N(e)), n(this.#t, "keyup", (e) => {
			e.key === " " && this.#F(!1);
		}), n(this.#n, "focusout", () => this.#F(!1));
		let r = this.#e.ownerDocument.defaultView;
		if (r) {
			let e = () => this.#F(!1);
			r.addEventListener("blur", e), this.#d.push(() => r.removeEventListener("blur", e));
		}
		let i = (e) => this.#G(e);
		this.#n.addEventListener("wheel", i, { passive: !1 }), this.#d.push(() => this.#n.removeEventListener("wheel", i));
		for (let e of [
			"gesturestart",
			"gesturechange",
			"gestureend"
		]) {
			let t = (e) => this.#W(e);
			this.#n.addEventListener(e, t), this.#d.push(() => this.#n.removeEventListener(e, t));
		}
		n(this.#c.layersButton, "click", () => this.#s.toggle(this.#l.el, this.#c.layersButton, {
			anchored: !1,
			focus: this.#l.firstFocusable()
		})), n(this.#l.closeButton, "click", () => this.#s.close());
	}
	#N(e) {
		let t = e.composedPath()[0], n = {
			key: e.key,
			code: e.code,
			ctrlKey: e.ctrlKey,
			metaKey: e.metaKey,
			shiftKey: e.shiftKey,
			altKey: e.altKey,
			isComposing: e.isComposing,
			inTextField: oe(t)
		}, r = this.#u.isOpen;
		if (!r && t === this.#n && N(n)) {
			e.preventDefault(), this.#F(!0);
			return;
		}
		let i = M(n, ae());
		if (i === "escape") {
			if (!this.#s.current) return;
			e.preventDefault(), this.#s.close();
			return;
		}
		if (i !== null && !r) {
			e.preventDefault();
			let t = this.#o, n = t.isReadOnly();
			i === "undo" && !n ? t.undo() : i === "redo" && !n ? t.redo() : i === "pen" || i === "eraser" || i === "eyedropper" ? t.setTool(i) : i !== "undo" && i !== "redo" && this.#$(i);
			return;
		}
		if (e.key !== "Tab") return;
		let a = this.#u.isOpen ? this.#u.focusables() : this.#a === "compact" && this.#s.isOpen(this.#l.el) ? this.#l.focusables() : null;
		if (!a || a.length === 0) return;
		e.preventDefault();
		let o = this.#e.shadowRoot.activeElement, s = o instanceof HTMLElement ? a.indexOf(o) : -1;
		a[e.shiftKey ? s <= 0 ? a.length - 1 : s - 1 : s < 0 || s === a.length - 1 ? 0 : s + 1].focus();
	}
	#P(e, t) {
		let n = this.#n.getBoundingClientRect();
		return {
			x: e - n.left - this.#n.clientLeft,
			y: t - n.top - this.#n.clientTop
		};
	}
	#F(e) {
		this.#O = e, e ? this.#n.dataset.hand = "" : delete this.#n.dataset.hand;
	}
	#I(e) {
		if (this.#O && (e.stopPropagation(), e.preventDefault(), !(this.#k && this.#k.id !== e.pointerId) && !(e.pointerType === "touch" && this.#D && !e.isPrimary) && (e.pointerType !== "mouse" || e.button === 0))) {
			try {
				this.#n.setPointerCapture(e.pointerId);
			} catch {}
			this.#k = {
				id: e.pointerId,
				x: e.clientX,
				y: e.clientY
			}, this.#n.dataset.panning = "";
		}
	}
	#L(e) {
		let t = this.#k;
		if (!t || e.pointerId !== t.id) return;
		if (e.stopPropagation(), e.pointerType === "mouse" && e.buttons === 0) {
			this.#R(e);
			return;
		}
		let n = e.clientX - t.x, r = e.clientY - t.y;
		if (t.x = e.clientX, t.y = e.clientY, this.#C) return;
		let i = this.#y;
		this.#X({
			scale: i.scale,
			x: i.x + n,
			y: i.y + r
		});
	}
	#R(e) {
		this.#k?.id === e.pointerId && (e.stopPropagation(), this.#k = null, delete this.#n.dataset.panning);
	}
	#z(e) {
		e.isPrimary && (this.#T.clear(), this.#E = null, this.#D = !1), this.#T.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
	}
	#B(e) {
		if (e.pointerType !== "touch") return;
		if (this.#z(e), this.#D) {
			e.stopPropagation(), e.preventDefault();
			return;
		}
		if (this.#T.size < 2 || this.#C && this.#C.type !== "touch") return;
		e.stopPropagation(), e.preventDefault(), this.#C &&= (this.#o.cancelStroke(), null);
		let [t] = this.#T.keys(), n = [t, e.pointerId];
		for (let e of n) try {
			this.#n.setPointerCapture(e);
		} catch {}
		this.#k && (this.#k = null, delete this.#n.dataset.panning);
		let r = this.#U(n);
		this.#E = {
			ids: n,
			dist: r.dist,
			mid: r.mid,
			view: this.#y
		}, this.#D = !0;
	}
	#V(e) {
		if (!this.#T.has(e.pointerId) || (this.#T.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		}), !this.#D)) return;
		e.stopPropagation();
		let t = this.#E;
		if (!t || !t.ids.includes(e.pointerId)) return;
		let { dist: n, mid: r } = this.#U(t.ids), i = t.view, a = C(i.scale * n / Math.max(1, t.dist), this.#Z());
		if (i.scale <= 0) return;
		let o = (t.mid.x - i.x) / i.scale, s = (t.mid.y - i.y) / i.scale;
		this.#X({
			scale: a,
			x: r.x - o * a,
			y: r.y - s * a
		});
	}
	#H(e) {
		this.#T.delete(e.pointerId) && (this.#E?.ids.includes(e.pointerId) && (this.#E = null), this.#T.size === 0 && (this.#D = !1));
	}
	#U(e) {
		let t = this.#T.get(e[0]), n = this.#T.get(e[1]);
		return {
			dist: Math.hypot(t.x - n.x, t.y - n.y),
			mid: this.#P((t.x + n.x) / 2, (t.y + n.y) / 2)
		};
	}
	#W(e) {
		if (e.preventDefault(), e.type === "gestureend") {
			this.#A = null;
			return;
		}
		e.type !== "gesturestart" && this.#A || (this.#A = {
			scale: this.#y.scale,
			base: e.scale || 1,
			ignored: !1
		});
		let t = this.#A;
		if ((this.#T.size > 0 || this.#C) && (t.ignored = !0), t.ignored || e.type === "gesturestart") return;
		let n = this.#P(e.clientX, e.clientY);
		this.#Q(t.scale * e.scale / t.base, n.x, n.y);
	}
	#G(e) {
		let t = this.#x;
		if (!t) return;
		let n = this.#J();
		if (e.ctrlKey || e.metaKey || e.altKey) {
			if (e.preventDefault(), this.#C || this.#A) return;
			let t = E(e.deltaY, e.deltaMode, n.height), r = this.#P(e.clientX, e.clientY);
			this.#Q(this.#y.scale * t, r.x, r.y);
			return;
		}
		let { dx: r, dy: i } = D(e.deltaX, e.deltaY, e.deltaMode, e.shiftKey, n.height), a = this.#y, o = r !== 0 && y(t.width, a.scale, n.width), s = i !== 0 && y(t.height, a.scale, n.height);
		(o || s) && (e.preventDefault(), this.#C || this.#X({
			scale: a.scale,
			x: a.x + (o ? r : 0),
			y: a.y + (s ? i : 0)
		}));
	}
	#K() {
		let e = getComputedStyle(this.#t), t = m(parseFloat(e.width) || 0, parseFloat(e.height) || 0);
		if (t === this.#a && this.#t.dataset.layout) return;
		this.#a = t, this.#t.dataset.layout = t, this.#re({ restoreFocus: !1 });
		let n = this.#l.el;
		this.#c.updateRoving(), t === "compact" ? (n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "true")) : (n.removeAttribute("role"), n.removeAttribute("aria-modal"));
	}
	#q() {
		try {
			return this.#o.getSize();
		} catch {
			return null;
		}
	}
	#J() {
		return {
			width: this.#n.clientWidth,
			height: this.#n.clientHeight
		};
	}
	#Y() {
		let e = this.#q();
		if (!e) return;
		let t = {
			width: e.width / this.#g,
			height: e.height / this.#g
		}, n = this.#J(), r = this.#x;
		if (r && r.width === t.width && r.height === t.height || (this.#b = !0), this.#b) this.#y = w(n, t);
		else {
			let e = this.#y, r = (n.width - this.#S.width) / 2, i = (n.height - this.#S.height) / 2, a = {
				scale: e.scale,
				x: e.x + r,
				y: e.y + i
			}, o = C(e.scale, w(n, t).scale), s = o === e.scale || e.scale <= 0 ? a : S(a, o, n.width / 2, n.height / 2);
			this.#y = x(s, n, t);
		}
		this.#x = t, this.#S = n, this.#ee();
	}
	#X(e) {
		let t = this.#x;
		t && (this.#b = !1, this.#y = x(e, this.#J(), t), this.#ee());
	}
	#Z() {
		let e = this.#x;
		return e ? w(this.#J(), e).scale : 1;
	}
	#Q(e, t, n) {
		let r = C(e, this.#Z()), i = this.#J(), a = this.#y;
		a.scale <= 0 ? this.#X({
			scale: r,
			x: 0,
			y: 0
		}) : this.#X(S(a, r, t ?? i.width / 2, n ?? i.height / 2));
	}
	#$(e) {
		if (this.#C) return;
		if (e === "zoomFit") {
			this.#b = !0, this.#Y();
			return;
		}
		if (e === "zoom100") {
			this.#Q(1);
			return;
		}
		let t = v(this.#y.scale, e === "zoomIn" ? 1 : -1);
		t !== null && this.#Q(t);
	}
	#ee() {
		let { scale: e, x: t, y: n } = this.#y, r = this.#r.style;
		r.transform = `translate(${t}px, ${n}px) scale(${e})`, r.setProperty("--zoom", String(Math.max(e, 1e-6))), r.imageRendering = O(e, typeof devicePixelRatio == "number" ? devicePixelRatio : 1, this.#g) ? "pixelated" : "", this.#te();
	}
	#te() {
		let e = this.#y.scale;
		this.#c.renderZoom({
			value: k(e, this.#p),
			actual: k(1, this.#p),
			canZoomIn: v(e, 1) !== null,
			canZoomOut: v(e, -1) !== null
		});
	}
	#ne() {
		this.#c.renderTool(), this.#l.render(), this.#ae(), this.#o.isReadOnly() && this.#u.isOpen && this.#re();
	}
	#re(e) {
		let t = this.#s.current;
		if (!t) return;
		let n = this.#e.shadowRoot, r = t.contains(n.activeElement);
		this.#s.close(e);
		let i = n.activeElement, a = i instanceof HTMLElement && i.getClientRects().length > 0 && !i.disabled;
		r && !a && this.#n.focus({ preventScroll: !0 });
	}
	#ie(e) {
		this.#u.isOpen ? this.#s.close() : this.#o.isReadOnly() || this.#u.open(e);
	}
	#ae() {
		this.#c.renderHistory(this.#o.isReadOnly());
	}
	#oe() {
		if (this.#h) throw Error("この Paint79Editor インスタンスは destroy() 済みです");
	}
	#se() {
		let e = this.#p;
		this.#t.lang = e, this.#t.dir = i(e) ? "rtl" : "ltr", this.#n.setAttribute("aria-label", Z(e, "drawingArea")), this.#c.applyLocale(), this.#te(), this.#l.applyLocale(), this.#u.applyLocale(), this.#s.reposition();
	}
	#ce() {
		this.#t.dataset.scheme = this.#m;
	}
};
export { ce as default };

//# sourceMappingURL=paint79-editor.mjs.map