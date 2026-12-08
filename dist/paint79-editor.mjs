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
	zoom100: "M5 5h14v14H5zM9 9h6v6H9z"
};
function u(e, t, n, r, i = !1) {
	t.addEventListener(n, r, {
		signal: e,
		capture: i
	});
}
// src/editor/logic.ts
var d = [
	"normal",
	"multiply",
	"screen",
	"overlay",
	"darken",
	"lighten"
];
function f(e, t) {
	return e >= 640 && t >= 480 ? "standard" : "compact";
}
function p(e, t, n, r) {
	return Math.max(0, Math.min(1, e / n, t / r));
}
var m = [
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
], h = .1;
function g(e, t) {
	return t > 0 ? m.find((t) => t > e * 1.000000001) ?? null : [...m].reverse().find((t) => t < e * .999999999) ?? null;
}
function _(e, t, n) {
	return e * t - n > .001;
}
function v(e, t, n, r) {
	let i = t * n;
	return _(t, n, r) ? Math.min(0, Math.max(r - i, e)) : (r - i) / 2;
}
function y(e, t, n) {
	return {
		scale: e.scale,
		x: v(e.x, n.width, e.scale, t.width),
		y: v(e.y, n.height, e.scale, t.height)
	};
}
function b(e, t, n, r) {
	let i = t / e.scale;
	return {
		scale: t,
		x: n - (n - e.x) * i,
		y: r - (r - e.y) * i
	};
}
function x(e, t) {
	return Math.min(16, Math.max(Math.min(h, t), e));
}
function S(e, t) {
	return y({
		scale: p(e.width, e.height, t.width, t.height),
		x: 0,
		y: 0
	}, e, t);
}
function C(e, t, n) {
	return t === 1 ? e * 16 : t === 2 ? e * n : e;
}
function w(e, t, n) {
	return Math.exp(-C(e, t, n) * .002);
}
function T(e, t, n, r, i) {
	let a = C(e, n, i), o = C(t, n, i);
	return r && a === 0 && ([a, o] = [o, 0]), {
		dx: 0 - a,
		dy: 0 - o
	};
}
function E(e, t, n) {
	return e * t / n >= 2;
}
function D(e, t) {
	return new Intl.NumberFormat(t, {
		style: "percent",
		maximumFractionDigits: 0
	}).format(e);
}
function O(e) {
	if (/^[a-z]$/i.test(e.key)) return e.key.toLowerCase();
	let t = /^Key([A-Z])$/.exec(e.code);
	return t ? t[1].toLowerCase() : null;
}
function k(e) {
	if (/^[0-9]$/.test(e.key)) return e.key;
	let t = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
	return t ? t[1] : null;
}
function A(e) {
	if ([
		"+",
		"=",
		";"
	].includes(e.key)) return "zoomIn";
	if (e.shiftKey) return null;
	if (e.key === "-") return "zoomOut";
	let t = k(e);
	return t === "0" ? "zoomFit" : t === "1" ? "zoom100" : null;
}
function j(e, t) {
	if (e.isComposing || e.inTextField || e.altKey) return null;
	let n = t ? e.metaKey : e.ctrlKey, r = t ? e.ctrlKey : e.metaKey;
	if (e.key === "Escape") return n || r || e.shiftKey ? null : "escape";
	if (n && !r) {
		let t = A(e);
		if (t) return t;
	}
	let i = O(e);
	return i === null ? null : !t && e.ctrlKey && !e.metaKey && !e.shiftKey && i === "y" ? "redo" : r ? null : n ? i === "z" ? e.shiftKey ? "redo" : "undo" : null : e.shiftKey ? null : i === "b" ? "pen" : i === "e" ? "eraser" : null;
}
function M(e) {
	return e.isComposing || e.inTextField || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ? !1 : e.key === " ";
}
function N(e, t, n) {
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
function P(e) {
	return Math.min(100, Math.max(1, Math.round(e)));
}
function F(e) {
	return Math.round(e * 100);
}
function I(e) {
	return e / 100;
}
var L = (e) => e.toString(16).padStart(2, "0");
function R(e) {
	if (/^#[0-9a-f]{6}$/i.test(e)) return e.toLowerCase();
	let t = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(e);
	return t ? `#${[
		t[1],
		t[2],
		t[3]
	].map((e) => L(Math.min(255, Number(e)))).join("")}` : "#000000";
}
var z = [
	"auto",
	"light",
	"dark"
];
function B(e, t = "colorScheme") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (!z.includes(e)) throw RangeError(`${t} には auto, light, dark のいずれかを指定してください: ${e}`);
	return e;
}
function V(e, t, n, r) {
	return n === "Home" ? 0 : n === "End" ? t - 1 : n === (r ? "ArrowLeft" : "ArrowRight") ? (e + 1) % t : n === (r ? "ArrowRight" : "ArrowLeft") ? (e - 1 + t) % t : null;
}
// src/editor/LayerPanel.ts
var H = [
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
], U = class {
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
		for (let [e, , t] of H) {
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
			t().setLayerProperties(t().getActiveLayerId(), { opacity: I(Number(this.#a.value)) });
		}), this.#s = a("select", {}, d.map((e) => a("option", { value: e }))), n(this.#s, "change", () => {
			let e = d.find((e) => e === this.#s.value);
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
		for (let [e, n] of H) t(this.#n.get(e), n);
		t(this.#r, "rename"), t(this.#i, "lock"), this.#a.setAttribute("aria-label", e("opacity")), c(this.el, ".opacity-label").textContent = e("opacity"), this.#s.setAttribute("aria-label", e("blendMode")), c(this.el, ".blend-label").textContent = e("blendMode");
		for (let t of this.#s.options) t.textContent = e(`blend.${t.value}`);
		this.#l.setAttribute("aria-label", e("layerName")), c(this.#c, ".ok").textContent = e("ok"), c(this.#c, ".cancel").textContent = e("cancel"), this.render();
	}
	render() {
		let e = this.ctx.paint79, t = this.ctx.t, n = e.getLayers(), r = e.getActiveLayerId(), i = e.isReadOnly(), o = N(n, r, i), c = this.el.getRootNode().activeElement, u = c instanceof HTMLElement && this.#t.contains(c) ? {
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
		for (let [e] of H) this.#n.get(e).disabled = !o[e];
		this.#r.disabled = !o.edit, this.#i.disabled = !o.edit, this.#a.disabled = !o.edit, this.#s.disabled = !o.edit;
		let d = n.find((e) => e.id === r);
		this.#i.setAttribute("aria-pressed", String(d.locked));
		let f = String(F(d.opacity));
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
}, W = {
	ja: {
		toolbar: "ツールバー",
		pen: "ペン",
		eraser: "消しゴム",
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
		zoomFit: "画面に合わせる"
	},
	en: {
		toolbar: "Toolbar",
		pen: "Pen",
		eraser: "Eraser",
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
		zoomFit: "Fit to screen"
	},
	"zh-CN": {
		toolbar: "工具栏",
		pen: "画笔",
		eraser: "橡皮擦",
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
		zoomFit: "适合屏幕"
	},
	"zh-TW": {
		toolbar: "工具列",
		pen: "畫筆",
		eraser: "橡皮擦",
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
		zoomFit: "符合螢幕"
	},
	ar: {
		toolbar: "شريط الأدوات",
		pen: "قلم",
		eraser: "ممحاة",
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
		zoomFit: "ملاءمة الشاشة"
	},
	hi: {
		toolbar: "टूलबार",
		pen: "पेन",
		eraser: "इरेज़र",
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
		zoomFit: "स्क्रीन में फ़िट करें"
	},
	es: {
		toolbar: "Barra de herramientas",
		pen: "Lápiz",
		eraser: "Borrador",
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
		zoomFit: "Ajustar a la pantalla"
	},
	fr: {
		toolbar: "Barre d'outils",
		pen: "Stylo",
		eraser: "Gomme",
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
		zoomFit: "Ajuster à l’écran"
	},
	bn: {
		toolbar: "টুলবার",
		pen: "কলম",
		eraser: "ইরেজার",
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
		zoomFit: "স্ক্রিনে মানানসই করুন"
	},
	ru: {
		toolbar: "Панель инструментов",
		pen: "Перо",
		eraser: "Ластик",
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
		zoomFit: "По размеру экрана"
	},
	pt: {
		toolbar: "Barra de ferramentas",
		pen: "Caneta",
		eraser: "Borracha",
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
		zoomFit: "Ajustar à tela"
	},
	ur: {
		toolbar: "ٹول بار",
		pen: "قلم",
		eraser: "ربڑ",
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
		zoomFit: "اسکرین کے مطابق کریں"
	},
	id: {
		toolbar: "Bilah alat",
		pen: "Pena",
		eraser: "Penghapus",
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
		zoomFit: "Sesuaikan dengan layar"
	},
	de: {
		toolbar: "Werkzeugleiste",
		pen: "Stift",
		eraser: "Radiergummi",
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
		zoomFit: "An Bildschirm anpassen"
	},
	ko: {
		toolbar: "도구 모음",
		pen: "펜",
		eraser: "지우개",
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
		zoomFit: "화면에 맞추기"
	},
	vi: {
		toolbar: "Thanh công cụ",
		pen: "Bút",
		eraser: "Tẩy",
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
		zoomFit: "Vừa màn hình"
	}
};
function G(e, t, n = {}) {
	return W[e][t].replace(/\{(\w+)\}/g, (e, t) => n[t] ?? e);
}
// src/editor/popup.ts
var K = class {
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
}, q = "\n/* ホスト要素には、利用者のページの CSS(#container > * 等)も当たる。通常の宣言では外側の CSS が\n   優先されるが、!important の宣言は Shadow DOM の内側が優先されるため、すべて !important にする */\n:host {\n  all: initial !important;\n  display: block !important;\n  width: 100% !important;\n  height: 100% !important;\n  /* 各言語の文字を、利用者のページと同じ書体で表示するため、書体だけは container から継承する */\n  font-family: inherit !important;\n}\n\n.root {\n  --bg: #f3f3f5;\n  --surface: #ffffff;\n  --text: #1f1f24;\n  --muted: #5f6068;\n  --border: #d0d0d7;\n  --accent: #2563eb;\n  --accent-text: #ffffff;\n  --selected: #dbe6fd;\n  --hover: rgba(0, 0, 0, 0.06);\n  --area: #e2e2e7;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.18);\n  color-scheme: light;\n  container-type: size;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  box-sizing: border-box;\n  color: var(--text);\n  background: var(--bg);\n  font-size: 14px;\n  line-height: 1.4;\n  -webkit-tap-highlight-color: transparent;\n}\n\n.root[data-scheme='dark'] {\n  --bg: #1e1f24;\n  --surface: #2a2b31;\n  --text: #ececf1;\n  --muted: #a3a4ad;\n  --border: #44454e;\n  --accent: #7aa2ff;\n  --accent-text: #10131a;\n  --selected: #2c3a5e;\n  --hover: rgba(255, 255, 255, 0.08);\n  --area: #141518;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n  color-scheme: dark;\n}\n\n@media (prefers-color-scheme: dark) {\n  .root[data-scheme='auto'] {\n    --bg: #1e1f24;\n    --surface: #2a2b31;\n    --text: #ececf1;\n    --muted: #a3a4ad;\n    --border: #44454e;\n    --accent: #7aa2ff;\n    --accent-text: #10131a;\n    --selected: #2c3a5e;\n    --hover: rgba(255, 255, 255, 0.08);\n    --area: #141518;\n    --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n    color-scheme: dark;\n  }\n}\n\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}\n\nbutton,\ninput,\nselect {\n  font: inherit;\n  color: inherit;\n}\n\n[hidden] {\n  display: none !important;\n}\n\n.editor {\n  position: absolute;\n  inset: 0;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-rows: auto minmax(0, 1fr);\n  grid-template-areas:\n    'toolbar toolbar'\n    'area panel';\n}\n\n/* ---- ツールバー ---- */\n\n.toolbar {\n  grid-area: toolbar;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  min-height: 52px;\n  padding: 4px;\n  overflow-x: auto;\n  background: var(--surface);\n  border-block-end: 1px solid var(--border);\n}\n\n.toolbar .separator {\n  width: 1px;\n  height: 28px;\n  margin-inline: 4px;\n  background: var(--border);\n  flex: none;\n}\n\n.btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0 10px;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  cursor: pointer;\n  flex: none;\n}\n\n.btn.icon-only {\n  padding: 0;\n}\n\n.btn:hover:not(:disabled) {\n  background: var(--hover);\n}\n\n.btn:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.btn[aria-pressed='true'],\n.btn[aria-expanded='true'] {\n  background: var(--selected);\n  color: var(--accent);\n}\n\n.btn svg {\n  width: 22px;\n  height: 22px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n  flex: none;\n}\n\n:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 1px;\n}\n\n.color {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  flex: none;\n}\n\n.color input {\n  width: 30px;\n  height: 30px;\n  padding: 0;\n  border: 1px solid var(--border);\n  border-radius: 50%;\n  background: none;\n  cursor: pointer;\n}\n\n.color input::-webkit-color-swatch-wrapper {\n  padding: 0;\n}\n\n.color input::-webkit-color-swatch {\n  border: 0;\n  border-radius: 50%;\n}\n\n.color input::-moz-color-swatch {\n  border: 0;\n  border-radius: 50%;\n}\n\n.width-value {\n  min-width: 2ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.zoom-value {\n  min-width: 5ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.compact-only {\n  display: none !important;\n}\n\n/* ---- 描画エリア ---- */\n\n.area {\n  grid-area: area;\n  position: relative;\n  overflow: hidden;\n  background: var(--area);\n  touch-action: none;\n}\n\n.area[data-hand],\n.area[data-hand] * {\n  cursor: grab;\n}\n\n.area[data-panning],\n.area[data-panning] * {\n  cursor: grabbing;\n}\n\n.area:focus-visible {\n  outline-offset: -2px;\n}\n\n.stage {\n  position: absolute;\n  top: 0;\n  left: 0;\n  transform-origin: 0 0;\n  /* 枠線は、表示倍率(--zoom。scale() で拡縮される)によらず 1 CSS ピクセルにする */\n  box-shadow: 0 0 0 calc(1px / var(--zoom, 1)) var(--border);\n  /* キャンバスの内容は、右から左の言語でも反転しない */\n  direction: ltr;\n}\n\n/* ---- レイヤーパネル ---- */\n\n.panel {\n  grid-area: panel;\n  display: flex;\n  flex-direction: column;\n  width: 280px;\n  min-height: 0;\n  /* 高さが足りない場合は、一覧を最小の高さまで縮めた上で、パネル全体をスクロールする。\n     下部の操作(不透明度・合成モード等)が、エディタの範囲の外で切れないようにするため */\n  overflow-y: auto;\n  background: var(--surface);\n  border-inline-start: 1px solid var(--border);\n}\n\n.panel-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 44px;\n  padding: 0 4px 0 12px;\n  padding-inline: 12px 4px;\n  border-block-end: 1px solid var(--border);\n}\n\n.panel-header h2 {\n  margin: 0;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.layer-list {\n  flex: 1 1 auto;\n  min-height: 88px;\n  margin: 0;\n  padding: 4px;\n  overflow-y: auto;\n  list-style: none;\n}\n\n.layer {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  border-radius: 8px;\n}\n\n.layer[data-active] {\n  background: var(--selected);\n}\n\n.layer .visible {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  flex: none;\n}\n\n.layer .visible input {\n  width: 18px;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.layer .select {\n  flex: 1 1 auto;\n  min-width: 0;\n  justify-content: flex-start;\n  padding-inline: 4px;\n  text-align: start;\n}\n\n.layer .select span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.layer .locked {\n  display: inline-flex;\n  width: 28px;\n  justify-content: center;\n  color: var(--muted);\n  flex: none;\n}\n\n.layer .locked svg {\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n}\n\n.layer-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 2px;\n  padding: 4px;\n  border-block-start: 1px solid var(--border);\n}\n\n.layer-props {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.field {\n  display: grid;\n  gap: 4px;\n}\n\n.field-label {\n  display: flex;\n  justify-content: space-between;\n  color: var(--muted);\n}\n\n.field input[type='range'] {\n  width: 100%;\n  min-height: 44px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.field select {\n  /* Safari は標準の見た目の select に min-height を適用しないため、標準の見た目を使わない */\n  appearance: none;\n  -webkit-appearance: none;\n  min-height: 44px;\n  padding-block: 0;\n  padding-inline: 8px 28px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background-color: var(--surface);\n  /* 開閉を示す矢印 */\n  background-image:\n    linear-gradient(45deg, transparent 50%, currentColor 50%),\n    linear-gradient(135deg, currentColor 50%, transparent 50%);\n  background-position:\n    calc(100% - 16px) 50%,\n    calc(100% - 11px) 50%;\n  background-size: 5px 5px;\n  background-repeat: no-repeat;\n}\n\n.root[dir='rtl'] .field select {\n  background-position:\n    11px 50%,\n    16px 50%;\n}\n\n.rename-form {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.rename-form input {\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n}\n\n.rename-buttons {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n\n.rename-buttons .btn {\n  border: 1px solid var(--border);\n}\n\n.rename-buttons .btn.primary {\n  border-color: var(--accent);\n  background: var(--accent);\n  color: var(--accent-text);\n}\n\n/* ---- ポップオーバー・メニュー ---- */\n\n.popup {\n  position: absolute;\n  z-index: 20;\n  min-width: 200px;\n  padding: 8px;\n  border: 1px solid var(--border);\n  border-radius: 10px;\n  background: var(--surface);\n  box-shadow: var(--shadow);\n}\n\n.menu {\n  min-width: 160px;\n  padding: 4px;\n}\n\n.menu .btn {\n  width: 100%;\n  justify-content: flex-start;\n}\n\n.zoom-heading {\n  gap: 16px;\n  padding: 6px 10px;\n  font-variant-numeric: tabular-nums;\n}\n\n/* ---- コンパクトレイアウト ---- */\n\n@container (width < 640px) or (height < 480px) {\n  .editor {\n    grid-template-columns: minmax(0, 1fr);\n    grid-template-areas:\n      'toolbar'\n      'area';\n  }\n\n  .toolbar {\n    gap: 0;\n  }\n\n  .toolbar .separator,\n  .standard-only {\n    display: none !important;\n  }\n\n  .compact-only {\n    display: inline-flex !important;\n  }\n\n  .panel {\n    position: absolute;\n    z-index: 10;\n    inset-block: 52px 0;\n    inset-inline-end: 0;\n    width: min(320px, 100%);\n    border-inline-start: 1px solid var(--border);\n    box-shadow: var(--shadow);\n  }\n\n  .panel:not([data-open]) {\n    display: none;\n  }\n}\n";
function J() {
	let e = new CSSStyleSheet();
	return e.replaceSync(q), e;
}
// src/editor/Toolbar.ts
var Y = [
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
], X = class e {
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
	#h = e.#g();
	static #g() {
		let e = document.createElement("canvas");
		return e.width = 1, e.height = 1, e.getContext("2d", { willReadFrequently: !0 });
	}
	constructor(e) {
		this.ctx = e;
		let t = () => e.paint79, n = (t, n, r) => u(e.signal, t, n, r), r = (e, t) => a("button", {
			type: "button",
			class: `btn icon-only ${e}`
		}, [s(t)]);
		this.#o = r("pen", l.pen), this.#s = r("eraser", l.eraser), this.#c = a("input", { type: "color" }), this.#u = a("span", { class: "width-value" }), this.#l = a("button", {
			type: "button",
			class: "btn width",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [s("M4 7h16M4 12h16M4 17h16"), this.#u]), this.#p = r("undo", l.undo), this.#m = r("redo standard-only", l.redo), this.layersButton = a("button", {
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
		let i = (e) => new Map(Y.map(({ action: t, icon: n }) => [t, a("button", {
			type: "button",
			class: "btn",
			role: e
		}, [s(n), a("span")])]));
		this.#t = i(null), this.#n = i("menuitem"), this.moreMenu = a("div", {
			class: "popup menu",
			role: "menu",
			tabindex: -1,
			hidden: !0
		}, [this.#a, ...this.#n.values()]), this.#e = a("button", {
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
			this.#o,
			this.#s,
			a("label", { class: "color" }, [this.#c]),
			this.#l,
			a("span", {
				class: "separator",
				"aria-hidden": "true"
			}),
			this.#p,
			this.#m,
			this.#e,
			this.layersButton,
			this.#i
		]), this.#d = a("input", {
			type: "range",
			min: 1,
			max: 100,
			step: 1
		}), this.#f = a("output", { class: "width-value" }), this.widthPopover = a("div", {
			class: "popup",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [a("div", { class: "field" }, [a("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [a("span", { class: "width-label" }), this.#f]), this.#d])]), n(this.#o, "click", () => t().setTool("pen")), n(this.#s, "click", () => t().setTool("eraser")), n(this.#c, "input", () => t().setColor(this.#c.value)), n(this.#l, "click", () => e.popups.toggle(this.widthPopover, this.#l, { focus: this.#d })), n(this.#d, "input", () => {
			t().setLineWidth(Number(this.#d.value));
		}), n(this.el, "keydown", (e) => this.#y(e)), n(this.el, "focusin", (e) => {
			e.target instanceof HTMLElement && this.#_().includes(e.target) && this.#v(e.target);
		}), n(this.#p, "click", () => t().undo()), n(this.#m, "click", () => t().redo()), n(this.#i, "click", () => e.popups.toggle(this.moreMenu, this.#i, { focus: this.#a })), n(this.#a, "click", () => {
			t().redo(), e.popups.close();
		}), n(this.#e, "click", () => e.popups.toggle(this.zoomPopover, this.#e, { focus: this.#t.get("zoomIn") ?? null }));
		for (let [t, r] of this.#t) n(r, "click", () => e.zoom(t));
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
		t(this.#o, "pen"), t(this.#s, "eraser"), t(this.#c, "color"), t(this.#l, "lineWidth"), t(this.#p, "undo"), t(this.#m, "redo"), t(this.layersButton, "layers"), t(this.#i, "more"), this.moreMenu.setAttribute("aria-label", e("more")), c(this.#a, "span").textContent = e("redo"), this.zoomPopover.setAttribute("aria-label", e("zoom")), c(this.zoomPopover, ".zoom-label").textContent = e("zoom"), this.#e.title = e("zoom");
		for (let { action: t, label: n } of Y) if (n) for (let r of [this.#t, this.#n]) c(r.get(t), "span").textContent = e(n);
		this.#r && this.renderZoom(this.#r), this.widthPopover.setAttribute("aria-label", e("lineWidth")), this.#d.setAttribute("aria-label", e("lineWidth")), c(this.widthPopover, ".width-label").textContent = e("lineWidth");
	}
	renderTool() {
		let e = this.ctx.paint79, t = e.getTool();
		this.#o.setAttribute("aria-pressed", String(t === "pen")), this.#s.setAttribute("aria-pressed", String(t === "eraser")), this.#c.value = this.#b(e.getColor());
		let n = String(P(e.getLineWidth()));
		this.#u.textContent = n, this.#f.textContent = n, this.#d.value !== n && (this.#d.value = n);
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
		this.#p.disabled = e || !t.canUndo(), this.#m.disabled = e || !t.canRedo(), this.#a.disabled = this.#m.disabled, this.updateRoving();
	}
	#_() {
		return [...this.el.querySelectorAll("button, input")].filter((e) => !e.disabled && e.getClientRects().length > 0);
	}
	#v(e) {
		for (let t of this.el.querySelectorAll("button, input")) t.tabIndex = t === e ? 0 : -1, t === e ? t.dataset.roving = "" : delete t.dataset.roving;
	}
	updateRoving() {
		let e = this.#_(), t = this.el.querySelector("[data-roving]"), n = t && e.includes(t) ? t : e[0];
		n && this.#v(n);
	}
	#y(e) {
		let t = this.#_(), n = e.target;
		if (!(n instanceof HTMLElement)) return;
		let r = t.indexOf(n);
		if (r < 0) return;
		let i = getComputedStyle(this.el).direction === "rtl", a = V(r, t.length, e.key, i);
		a !== null && (e.preventDefault(), this.#v(t[a]), t[a].focus());
	}
	#b(e) {
		let t = this.#h;
		if (!t) return "#000000";
		t.fillStyle = "#000000", t.fillStyle = e;
		let n = String(t.fillStyle);
		if (/^(#|rgba?\()/i.test(n)) return R(n);
		t.fillStyle = "#000000", t.fillStyle = `color(from ${e} srgb r g b / 1)`, String(t.fillStyle) === "#000000" && (t.fillStyle = n), t.clearRect(0, 0, 1, 1), t.fillRect(0, 0, 1, 1);
		let [r = 0, i = 0, a = 0, o = 0] = t.getImageData(0, 0, 1, 1).data;
		return o === 0 ? "#000000" : R(`rgb(${r}, ${i}, ${a})`);
	}
};
// src/editor/Paint79Editor.ts
function Z(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function Q() {
	return typeof navigator < "u" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}
function $(e) {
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
function ee() {
	let e = typeof navigator < "u" ? navigator.language : "";
	return e && e.trim() ? r(e) : "en";
}
// src/editor.ts
var te = class {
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
	#u = [];
	#d = new AbortController();
	#f;
	#p;
	#m = !1;
	#h = 1;
	#g = {
		scale: 1,
		x: 0,
		y: 0
	};
	#_ = !0;
	#v = null;
	#y = {
		width: 0,
		height: 0
	};
	#b = null;
	#x = !1;
	#S = /* @__PURE__ */ new Map();
	#C = null;
	#w = !1;
	#T = !1;
	#E = null;
	#D = null;
	constructor(t, n) {
		if (!(t instanceof HTMLElement)) throw TypeError("container には HTMLElement を指定してください");
		if (n ??= {}, !Z(n)) throw TypeError("options にはオブジェクトを指定してください");
		let { colorScheme: i, ...o } = n;
		this.#p = i === void 0 ? "auto" : B(i), this.#f = o.locale === void 0 ? ee() : r(o.locale), this.#e = document.createElement("paint79-editor");
		let s = this.#e.attachShadow({ mode: "open" });
		s.adoptedStyleSheets = [J()];
		let c = a("div", { class: "stage" });
		this.#r = c, this.#n = a("div", {
			class: "area",
			role: "group",
			tabindex: 0
		}, [c]);
		let l = a("div", { class: "editor" }, [this.#n]);
		this.#t = a("div", { class: "root" }, [l]), s.appendChild(this.#t), this.#s = new K(this.#t, s);
		let u = () => this.#o, d = {
			get paint79() {
				return u();
			},
			popups: this.#s,
			signal: this.#d.signal,
			t: this.#O,
			zoom: (e) => this.#X(e)
		};
		this.#c = new X(d), this.#l = new U(d), l.prepend(this.#c.el), l.append(this.#l.el), this.#t.append(this.#c.widthPopover, this.#c.zoomPopover, this.#c.moreMenu), this.#re(), t.appendChild(this.#e);
		let f = typeof devicePixelRatio == "number" ? devicePixelRatio : 0;
		this.#h = o.pixelRatio === void 0 ? f > 0 ? f : 1 : o.pixelRatio;
		let p = (e, t) => e > 0 ? Math.max(1, Math.round(e * this.#h)) : t;
		try {
			this.#o = new e(c, {
				...o,
				width: o.width === void 0 ? p(this.#n.clientWidth, 300) : o.width,
				height: o.height === void 0 ? p(this.#n.clientHeight, 150) : o.height,
				locale: this.#f
			});
		} catch (e) {
			throw this.#e.remove(), e;
		}
		this.#ne(), this.#k(), this.#$(), this.#U(), this.#K(), this.#i = new ResizeObserver(() => {
			this.#U(), this.#K(), this.#s.reposition();
		}), this.#i.observe(this.#t), this.#i.observe(this.#n);
	}
	getPaint79() {
		return this.#te(), this.#o;
	}
	setLocale(e) {
		this.#te(), this.#f = r(e), this.#o.setLocale(this.#f), this.#ne();
	}
	getLocale() {
		return this.#te(), this.#f;
	}
	setColorScheme(e) {
		this.#te(), this.#p = B(e, "scheme"), this.#re();
	}
	getColorScheme() {
		return this.#te(), this.#p;
	}
	destroy() {
		if (!this.#m) {
			this.#m = !0, this.#u.forEach((e) => e()), this.#u.length = 0, this.#d.abort(), this.#s.close({ restoreFocus: !1 }), this.#i.disconnect();
			try {
				this.#o.destroy();
			} catch {}
			this.#e.remove();
		}
	}
	#O = (e, t) => G(this.#f, e, t);
	#k() {
		let e = this.#o, t = (t, n) => {
			e.on(t, n), this.#u.push(() => {
				try {
					e.off(t, n);
				} catch {}
			});
		};
		t("toolchange", () => this.#c.renderTool()), t("historychange", () => this.#ee()), t("layerchange", () => this.#l.render()), t("readonlychange", () => this.#$()), t("strokestart", () => this.#x = !0), t("strokeend", () => this.#b = null), t("change", () => this.#K());
		let n = (e, t, n, r = !1) => {
			e.addEventListener(t, n, r), this.#u.push(() => e.removeEventListener(t, n, r));
		};
		n(this.#t, "pointerdown", (e) => {
			let t = e.composedPath()[0];
			t instanceof Node && this.#s.handlePointerDown(t, this.#n) && (e.stopPropagation(), e.preventDefault(), e.pointerType === "touch" && this.#I(e));
		}, !0), n(this.#n, "pointerdown", (e) => {
			this.#n.focus({ preventScroll: !0 }), this.#x && (this.#b = {
				id: e.pointerId,
				type: e.pointerType
			}, this.#C = null), this.#x = !1;
		}), n(this.#n, "pointerdown", (e) => this.#N(e), !0), n(this.#n, "pointermove", (e) => this.#P(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => this.#F(e), !0);
		n(this.#n, "pointerdown", (e) => this.#L(e), !0), n(this.#n, "pointermove", (e) => this.#R(e), !0);
		for (let e of ["pointerup", "pointercancel"]) n(this.#n, e, (e) => this.#z(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => {
			this.#b?.id === e.pointerId && (this.#b = null);
		});
		n(this.#t, "keydown", (e) => this.#A(e)), n(this.#t, "keyup", (e) => {
			e.key === " " && this.#M(!1);
		}), n(this.#n, "focusout", () => this.#M(!1));
		let r = this.#e.ownerDocument.defaultView;
		if (r) {
			let e = () => this.#M(!1);
			r.addEventListener("blur", e), this.#u.push(() => r.removeEventListener("blur", e));
		}
		let i = (e) => this.#H(e);
		this.#n.addEventListener("wheel", i, { passive: !1 }), this.#u.push(() => this.#n.removeEventListener("wheel", i));
		for (let e of [
			"gesturestart",
			"gesturechange",
			"gestureend"
		]) {
			let t = (e) => this.#V(e);
			this.#n.addEventListener(e, t), this.#u.push(() => this.#n.removeEventListener(e, t));
		}
		n(this.#c.layersButton, "click", () => this.#s.toggle(this.#l.el, this.#c.layersButton, {
			anchored: !1,
			focus: this.#l.firstFocusable()
		})), n(this.#l.closeButton, "click", () => this.#s.close());
	}
	#A(e) {
		let t = e.composedPath()[0], n = {
			key: e.key,
			code: e.code,
			ctrlKey: e.ctrlKey,
			metaKey: e.metaKey,
			shiftKey: e.shiftKey,
			altKey: e.altKey,
			isComposing: e.isComposing,
			inTextField: $(t)
		};
		if (t === this.#n && M(n)) {
			e.preventDefault(), this.#M(!0);
			return;
		}
		let r = j(n, Q());
		if (r === "escape") {
			if (!this.#s.current) return;
			e.preventDefault(), this.#s.close();
		} else if (r !== null) {
			e.preventDefault();
			let t = this.#o, n = t.isReadOnly();
			r === "undo" && !n ? t.undo() : r === "redo" && !n ? t.redo() : r === "pen" || r === "eraser" ? t.setTool(r) : r !== "undo" && r !== "redo" && this.#X(r);
		} else if (e.key === "Tab" && this.#a === "compact" && this.#s.isOpen(this.#l.el)) {
			let t = this.#l.focusables();
			if (t.length === 0) return;
			e.preventDefault();
			let n = this.#e.shadowRoot.activeElement, r = n instanceof HTMLElement ? t.indexOf(n) : -1;
			t[e.shiftKey ? r <= 0 ? t.length - 1 : r - 1 : r < 0 || r === t.length - 1 ? 0 : r + 1].focus();
		}
	}
	#j(e, t) {
		let n = this.#n.getBoundingClientRect();
		return {
			x: e - n.left - this.#n.clientLeft,
			y: t - n.top - this.#n.clientTop
		};
	}
	#M(e) {
		this.#T = e, e ? this.#n.dataset.hand = "" : delete this.#n.dataset.hand;
	}
	#N(e) {
		if (this.#T && (e.stopPropagation(), e.preventDefault(), !(this.#E && this.#E.id !== e.pointerId) && !(e.pointerType === "touch" && this.#w && !e.isPrimary) && (e.pointerType !== "mouse" || e.button === 0))) {
			try {
				this.#n.setPointerCapture(e.pointerId);
			} catch {}
			this.#E = {
				id: e.pointerId,
				x: e.clientX,
				y: e.clientY
			}, this.#n.dataset.panning = "";
		}
	}
	#P(e) {
		let t = this.#E;
		if (!t || e.pointerId !== t.id) return;
		if (e.stopPropagation(), e.pointerType === "mouse" && e.buttons === 0) {
			this.#F(e);
			return;
		}
		let n = e.clientX - t.x, r = e.clientY - t.y;
		if (t.x = e.clientX, t.y = e.clientY, this.#b) return;
		let i = this.#g;
		this.#q({
			scale: i.scale,
			x: i.x + n,
			y: i.y + r
		});
	}
	#F(e) {
		this.#E?.id === e.pointerId && (e.stopPropagation(), this.#E = null, delete this.#n.dataset.panning);
	}
	#I(e) {
		e.isPrimary && (this.#S.clear(), this.#C = null, this.#w = !1), this.#S.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
	}
	#L(e) {
		if (e.pointerType !== "touch") return;
		if (this.#I(e), this.#w) {
			e.stopPropagation(), e.preventDefault();
			return;
		}
		if (this.#S.size < 2 || this.#b && this.#b.type !== "touch") return;
		e.stopPropagation(), e.preventDefault(), this.#b &&= (this.#o.cancelStroke(), null);
		let [t] = this.#S.keys(), n = [t, e.pointerId];
		for (let e of n) try {
			this.#n.setPointerCapture(e);
		} catch {}
		this.#E && (this.#E = null, delete this.#n.dataset.panning);
		let r = this.#B(n);
		this.#C = {
			ids: n,
			dist: r.dist,
			mid: r.mid,
			view: this.#g
		}, this.#w = !0;
	}
	#R(e) {
		if (!this.#S.has(e.pointerId) || (this.#S.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		}), !this.#w)) return;
		e.stopPropagation();
		let t = this.#C;
		if (!t || !t.ids.includes(e.pointerId)) return;
		let { dist: n, mid: r } = this.#B(t.ids), i = t.view, a = x(i.scale * n / Math.max(1, t.dist), this.#J());
		if (i.scale <= 0) return;
		let o = (t.mid.x - i.x) / i.scale, s = (t.mid.y - i.y) / i.scale;
		this.#q({
			scale: a,
			x: r.x - o * a,
			y: r.y - s * a
		});
	}
	#z(e) {
		this.#S.delete(e.pointerId) && (this.#C?.ids.includes(e.pointerId) && (this.#C = null), this.#S.size === 0 && (this.#w = !1));
	}
	#B(e) {
		let t = this.#S.get(e[0]), n = this.#S.get(e[1]);
		return {
			dist: Math.hypot(t.x - n.x, t.y - n.y),
			mid: this.#j((t.x + n.x) / 2, (t.y + n.y) / 2)
		};
	}
	#V(e) {
		if (e.preventDefault(), e.type === "gestureend") {
			this.#D = null;
			return;
		}
		e.type !== "gesturestart" && this.#D || (this.#D = {
			scale: this.#g.scale,
			base: e.scale || 1,
			ignored: !1
		});
		let t = this.#D;
		if ((this.#S.size > 0 || this.#b) && (t.ignored = !0), t.ignored || e.type === "gesturestart") return;
		let n = this.#j(e.clientX, e.clientY);
		this.#Y(t.scale * e.scale / t.base, n.x, n.y);
	}
	#H(e) {
		let t = this.#v;
		if (!t) return;
		let n = this.#G();
		if (e.ctrlKey || e.metaKey || e.altKey) {
			if (e.preventDefault(), this.#b || this.#D) return;
			let t = w(e.deltaY, e.deltaMode, n.height), r = this.#j(e.clientX, e.clientY);
			this.#Y(this.#g.scale * t, r.x, r.y);
			return;
		}
		let { dx: r, dy: i } = T(e.deltaX, e.deltaY, e.deltaMode, e.shiftKey, n.height), a = this.#g, o = r !== 0 && _(t.width, a.scale, n.width), s = i !== 0 && _(t.height, a.scale, n.height);
		(o || s) && (e.preventDefault(), this.#b || this.#q({
			scale: a.scale,
			x: a.x + (o ? r : 0),
			y: a.y + (s ? i : 0)
		}));
	}
	#U() {
		let e = getComputedStyle(this.#t), t = f(parseFloat(e.width) || 0, parseFloat(e.height) || 0);
		if (t === this.#a && this.#t.dataset.layout) return;
		this.#a = t, this.#t.dataset.layout = t, this.#s.close({ restoreFocus: !1 });
		let n = this.#l.el;
		this.#c.updateRoving(), t === "compact" ? (n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "true")) : (n.removeAttribute("role"), n.removeAttribute("aria-modal"));
	}
	#W() {
		try {
			return this.#o.getCanvas();
		} catch {
			return null;
		}
	}
	#G() {
		return {
			width: this.#n.clientWidth,
			height: this.#n.clientHeight
		};
	}
	#K() {
		let e = this.#W();
		if (!e) return;
		let t = {
			width: parseFloat(e.style.width),
			height: parseFloat(e.style.height)
		}, n = this.#G(), r = this.#v;
		if (r && r.width === t.width && r.height === t.height || (this.#_ = !0), this.#_) this.#g = S(n, t);
		else {
			let e = this.#g, r = (n.width - this.#y.width) / 2, i = (n.height - this.#y.height) / 2, a = {
				scale: e.scale,
				x: e.x + r,
				y: e.y + i
			}, o = x(e.scale, S(n, t).scale), s = o === e.scale || e.scale <= 0 ? a : b(a, o, n.width / 2, n.height / 2);
			this.#g = y(s, n, t);
		}
		this.#v = t, this.#y = n, this.#Z();
	}
	#q(e) {
		let t = this.#v;
		t && (this.#_ = !1, this.#g = y(e, this.#G(), t), this.#Z());
	}
	#J() {
		let e = this.#v;
		return e ? S(this.#G(), e).scale : 1;
	}
	#Y(e, t, n) {
		let r = x(e, this.#J()), i = this.#G(), a = this.#g;
		a.scale <= 0 ? this.#q({
			scale: r,
			x: 0,
			y: 0
		}) : this.#q(b(a, r, t ?? i.width / 2, n ?? i.height / 2));
	}
	#X(e) {
		if (this.#b) return;
		if (e === "zoomFit") {
			this.#_ = !0, this.#K();
			return;
		}
		if (e === "zoom100") {
			this.#Y(1);
			return;
		}
		let t = g(this.#g.scale, e === "zoomIn" ? 1 : -1);
		t !== null && this.#Y(t);
	}
	#Z() {
		let { scale: e, x: t, y: n } = this.#g, r = this.#r.style;
		r.transform = `translate(${t}px, ${n}px) scale(${e})`, r.setProperty("--zoom", String(Math.max(e, 1e-6))), r.imageRendering = E(e, typeof devicePixelRatio == "number" ? devicePixelRatio : 1, this.#h) ? "pixelated" : "", this.#Q();
	}
	#Q() {
		let e = this.#g.scale;
		this.#c.renderZoom({
			value: D(e, this.#f),
			actual: D(1, this.#f),
			canZoomIn: g(e, 1) !== null,
			canZoomOut: g(e, -1) !== null
		});
	}
	#$() {
		this.#c.renderTool(), this.#l.render(), this.#ee();
	}
	#ee() {
		this.#c.renderHistory(this.#o.isReadOnly());
	}
	#te() {
		if (this.#m) throw Error("この Paint79Editor インスタンスは destroy() 済みです");
	}
	#ne() {
		let e = this.#f;
		this.#t.lang = e, this.#t.dir = i(e) ? "rtl" : "ltr", this.#n.setAttribute("aria-label", G(e, "drawingArea")), this.#c.applyLocale(), this.#Q(), this.#l.applyLocale(), this.#s.reposition();
	}
	#re() {
		this.#t.dataset.scheme = this.#p;
	}
};
export { te as default };

//# sourceMappingURL=paint79-editor.mjs.map