import e from "./paint79.mjs";
// src/events/Emitter.ts
var t = class {
	names;
	listeners = /* @__PURE__ */ new Map();
	constructor(e) {
		this.names = e;
	}
	check(e) {
		if (typeof e != "string" || !this.names.includes(e)) throw TypeError(`未知のイベント名です: ${String(e)}`);
		return e;
	}
	on(e, t) {
		if (this.check(e), typeof t != "function") throw TypeError("listener には関数を指定してください");
		let n = this.listeners.get(e);
		n || this.listeners.set(e, n = /* @__PURE__ */ new Set()), n.add(t);
	}
	off(e, t) {
		this.check(e), this.listeners.get(e)?.delete(t);
	}
	emit(e, t) {
		for (let n of [...this.listeners.get(e) ?? []]) n(t);
	}
	clear() {
		this.listeners.clear();
	}
}, n = [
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
function r(e) {
	let [t = "", ...r] = e.trim().toLowerCase().split(/[-_]/);
	if (t === "zh") {
		let e = 0;
		for (; e < 3 && /^[a-z]{3}$/.test(r[e] ?? "");) e++;
		let t = /^[a-z]{4}$/.test(r[e] ?? "") ? r[e++] : void 0, n = /^([a-z]{2}|\d{3})$/.test(r[e] ?? "") ? r[e] : void 0;
		return t === "hant" || n === "tw" || n === "hk" || n === "mo" ? "zh-TW" : "zh-CN";
	}
	return n.find((e) => e === t) ?? "en";
}
function i(e, t = "locale") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (e.trim() === "") throw RangeError(`${t} に空文字列は指定できません`);
	return r(e);
}
function a(e) {
	return e === "ar" || e === "ur";
}
// src/editor/logic.ts
var o = [
	"normal",
	"multiply",
	"screen",
	"overlay",
	"darken",
	"lighten"
];
function s(e, t) {
	return e >= 640 && t >= 480 ? "standard" : "compact";
}
function c(e, t, n, r) {
	return Math.max(0, Math.min(1, e / n, t / r));
}
var l = [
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
], u = .1;
function d(e, t) {
	return t > 0 ? l.find((t) => t > e * 1.000000001) ?? null : [...l].reverse().find((t) => t < e * .999999999) ?? null;
}
function f(e, t, n) {
	return e * t - n > .001;
}
function p(e, t, n, r) {
	let i = t * n;
	return f(t, n, r) ? Math.min(0, Math.max(r - i, e)) : (r - i) / 2;
}
function m(e, t, n) {
	return {
		scale: e.scale,
		x: p(e.x, n.width, e.scale, t.width),
		y: p(e.y, n.height, e.scale, t.height)
	};
}
function h(e, t, n, r) {
	let i = t / e.scale;
	return {
		scale: t,
		x: n - (n - e.x) * i,
		y: r - (r - e.y) * i
	};
}
function g(e, t) {
	return Math.min(16, Math.max(Math.min(u, t), e));
}
function _(e, t) {
	return m({
		scale: c(e.width, e.height, t.width, t.height),
		x: 0,
		y: 0
	}, e, t);
}
function v(e, t, n) {
	return t === 1 ? e * 16 : t === 2 ? e * n : e;
}
function ee(e, t, n) {
	return Math.exp(-v(e, t, n) * .002);
}
function te(e, t, n, r, i) {
	let a = v(e, n, i), o = v(t, n, i);
	return r && a === 0 && ([a, o] = [o, 0]), {
		dx: 0 - a,
		dy: 0 - o
	};
}
function ne(e, t, n) {
	return e * t / n >= 2;
}
function y(e, t) {
	return new Intl.NumberFormat(t, {
		style: "percent",
		maximumFractionDigits: 0
	}).format(e);
}
var re = {
	z: ["undo", "redo"],
	a: ["selectAll", null],
	d: ["deselect", null],
	i: [null, "invertSelection"],
	x: ["cut", null],
	c: ["copy", "copyMerged"],
	v: ["paste", "pasteInPlace"]
}, ie = {
	b: "pen",
	e: "eraser",
	i: "eyedropper",
	m: "marquee",
	l: "lasso",
	v: "move"
};
function ae(e) {
	if (/^[a-z]$/i.test(e.key)) return e.key.toLowerCase();
	let t = /^Key([A-Z])$/.exec(e.code);
	return t ? t[1].toLowerCase() : null;
}
function oe(e) {
	if (/^[0-9]$/.test(e.key)) return e.key;
	let t = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
	return t ? t[1] : null;
}
function se(e) {
	if ([
		"+",
		"=",
		";"
	].includes(e.key)) return "zoomIn";
	if (e.shiftKey) return null;
	if (e.key === "-") return "zoomOut";
	let t = oe(e);
	return t === "0" ? "zoomFit" : t === "1" ? "zoom100" : null;
}
function ce(e, t) {
	if (e.isComposing || e.inTextField || e.altKey) return null;
	let n = t ? e.metaKey : e.ctrlKey, r = t ? e.ctrlKey : e.metaKey;
	if (e.key === "Escape") return n || r || e.shiftKey ? null : "escape";
	if (e.key === "Delete" || e.key === "Backspace") return e.ctrlKey || e.metaKey || e.shiftKey ? null : "eraseSelection";
	if (n && !r) {
		let t = se(e);
		if (t) return t;
	}
	let i = ae(e);
	if (i === null) return null;
	if (!t && e.ctrlKey && !e.metaKey && !e.shiftKey && i === "y") return "redo";
	if (r) return null;
	if (n) {
		let t = re[i];
		return t ? t[+!!e.shiftKey] : null;
	}
	return e.shiftKey ? i === "b" ? "drawingTool" : null : ie[i] ?? null;
}
function le(e) {
	if (e.isComposing || e.inTextField || e.ctrlKey || e.metaKey || e.altKey) return null;
	let t = e.shiftKey ? 10 : 1;
	switch (e.key) {
		case "ArrowLeft": return {
			dx: -t,
			dy: 0
		};
		case "ArrowRight": return {
			dx: t,
			dy: 0
		};
		case "ArrowUp": return {
			dx: 0,
			dy: -t
		};
		case "ArrowDown": return {
			dx: 0,
			dy: t
		};
		default: return null;
	}
}
var b = [
	"marquee",
	"lasso",
	"move"
];
function x(e) {
	return b.includes(e);
}
var ue = [
	"selectAll",
	"deselect",
	"invertSelection",
	"cut",
	"copy",
	"copyMerged",
	"paste",
	"pasteInPlace",
	"eraseSelection"
];
function de(e) {
	let t = !e.readOnly && e.layerDrawable && !e.outside;
	return {
		selectAll: !0,
		deselect: e.hasSelection,
		invertSelection: e.hasSelection,
		cut: t,
		copy: !e.outside,
		copyMerged: !e.outside,
		paste: !e.readOnly,
		pasteInPlace: !e.readOnly,
		eraseSelection: t && e.hasSelection
	};
}
function fe(e, t) {
	return t && e ? "internalInPlace" : t && !t.synced ? "internal" : "system";
}
function pe(e, t, n, r) {
	let i = (t.width / 2 - e.x) / e.scale * n, a = (t.height / 2 - e.y) / e.scale * n;
	return {
		x: Math.floor(i - r.width / 2),
		y: Math.floor(a - r.height / 2)
	};
}
function me(e) {
	return e.isComposing || e.inTextField || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ? !1 : e.key === " ";
}
function he(e, t, n) {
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
function ge(e) {
	return Math.min(100, Math.max(1, Math.round(e)));
}
function _e(e) {
	return Math.round(e * 100);
}
function ve(e) {
	return e / 100;
}
var ye = (e) => e.toString(16).padStart(2, "0");
function be(e) {
	if (/^#[0-9a-f]{6}$/i.test(e)) return e.toLowerCase();
	let t = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(e);
	return t ? `#${[
		t[1],
		t[2],
		t[3]
	].map((e) => ye(Math.min(255, Number(e)))).join("")}` : "#000000";
}
var xe = [
	"auto",
	"light",
	"dark"
];
function S(e, t = "colorScheme") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (!xe.includes(e)) throw RangeError(`${t} には auto, light, dark のいずれかを指定してください: ${e}`);
	return e;
}
function Se(e, t, n, r) {
	return n === "Home" ? 0 : n === "End" ? t - 1 : n === (r ? "ArrowLeft" : "ArrowRight") ? (e + 1) % t : n === (r ? "ArrowRight" : "ArrowLeft") ? (e - 1 + t) % t : null;
}
function C(e) {
	let t = e.trim();
	if (!/^[0-9]+$/.test(t)) return null;
	let n = Number(t);
	return Number.isSafeInteger(n) && n >= 1 ? n : null;
}
function Ce(e, t, n) {
	let [r, i] = e === "width" ? [n.height, n.width] : [n.width, n.height];
	return Math.max(1, Math.round(t * r / i));
}
function we(e) {
	return ![
		"eyedropper",
		"marquee",
		"lasso",
		"move"
	].includes(e.tool) || !e.onCanvas || e.tool === "move" && (e.readOnly || !e.layerDrawable) || e.pointerType === "mouse" && e.button !== 0 || !e.pointerTypes.includes(e.pointerType) || e.palmRejection && e.pointerType === "touch" && e.penDetected ? !1 : e.activeType === null || e.palmRejection && e.activeType === "touch" && e.pointerType === "pen";
}
var w = [
	"pen",
	"pencil",
	"gpen",
	"watercolor"
];
function T(e) {
	return w.includes(e);
}
function Te(e) {
	let t = w.indexOf(e);
	return t < 0 ? "pen" : w[(t + 1) % w.length];
}
function E(e) {
	return e === "pencil" || e === "gpen" || e === "watercolor";
}
var D = (e) => ({
	key: e,
	label: `brush.${e}`,
	min: 0,
	max: 100,
	unit: "percent"
}), O = (e) => ({
	key: e,
	label: `brush.${e}`,
	min: 0,
	max: 200,
	unit: "pixels"
}), k = [
	"opacity",
	"sizePressure",
	"opacityPressure",
	"smoothing"
].map(D), Ee = {
	pencil: [
		...k,
		D("grain"),
		D("tilt")
	],
	gpen: [
		...k,
		O("taperStart"),
		O("taperEnd")
	],
	watercolor: [...k, ...[
		"water",
		"mixing",
		"edge",
		"granulation",
		"tilt"
	].map(D)]
};
function De(e) {
	return Ee[e];
}
function Oe(e, t) {
	let n = Math.round(t === "percent" ? e * 100 : e);
	return Math.min(t === "percent" ? 100 : 200, Math.max(0, n));
}
function ke(e, t) {
	return t === "percent" ? e / 100 : e;
}
var Ae = {
	pencil: {
		opacity: .9,
		sizePressure: .3,
		opacityPressure: .6,
		smoothing: .1,
		grain: .85,
		tilt: .8
	},
	gpen: {
		opacity: 1,
		sizePressure: 1,
		opacityPressure: 0,
		smoothing: .3,
		taperStart: 20,
		taperEnd: 30
	},
	watercolor: {
		opacity: .6,
		sizePressure: .7,
		opacityPressure: .3,
		smoothing: .2,
		water: .6,
		mixing: .5,
		edge: .5,
		granulation: .4,
		tilt: .7
	}
};
function je(e) {
	return { ...Ae[e] };
}
// src/editor/color.ts
function Me() {
	let e = document.createElement("canvas");
	e.width = 1, e.height = 1;
	let t = e.getContext("2d", { willReadFrequently: !0 });
	return (e) => {
		if (!t) return "#000000";
		t.fillStyle = "#000000", t.fillStyle = e;
		let n = String(t.fillStyle);
		if (/^(#|rgba?\()/i.test(n)) return be(n);
		t.fillStyle = "#000000", t.fillStyle = `color(from ${e} srgb r g b / 1)`, String(t.fillStyle) === "#000000" && (t.fillStyle = n), t.clearRect(0, 0, 1, 1), t.fillRect(0, 0, 1, 1);
		let [r = 0, i = 0, a = 0, o = 0] = t.getImageData(0, 0, 1, 1).data;
		return o === 0 ? "#000000" : be(`rgb(${r}, ${i}, ${a})`);
	};
}
// src/editor/dom.ts
function A(e, t = {}, n = []) {
	let r = document.createElement(e);
	for (let [e, n] of Object.entries(t)) n !== !1 && n != null && r.setAttribute(e, n === !0 ? "" : String(n));
	return r.append(...n), r;
}
var j = "http://www.w3.org/2000/svg";
function M(e) {
	let t = document.createElementNS(j, "svg");
	t.setAttribute("viewBox", "0 0 24 24"), t.setAttribute("aria-hidden", "true"), t.setAttribute("focusable", "false");
	let n = document.createElementNS(j, "path");
	return n.setAttribute("d", e), t.appendChild(n), t;
}
function N(e, t) {
	let n = e.querySelector(t);
	if (!n) throw Error(`要素が見つかりません: ${t}`);
	return n;
}
var P = {
	pen: "M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3",
	pencil: "M3 21l2-6L16 4l4 4L9 19l-6 2zM5 15l4 4M14 6l4 4M12 8l4 4",
	gpen: "M12 21l-5-8 2-9h6l2 9-5 8zM12 21v-9M10.5 12h3",
	watercolor: "M20 3l-8 8M12 11c-2-2-6-1-6 3 0 2-1 4-3 5 3 1 8 1 10-2 1.5-1.5 1-4.5-1-6z",
	brushSettings: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4",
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
	imageSize: "M4 12h8v8H4zM14 4h6v6M20 4l-8 8",
	marquee: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4",
	lasso: "M12 15c4.4 0 8-2.5 8-5.5S16.4 4 12 4 4 6.5 4 9.5c0 1.8 1.3 3.4 3.3 4.4M7.3 13.9c-.9 1.5-.4 3.5 1.2 4.3 1.2.6 2.5.3 3.5-.7",
	move: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3",
	selection: "M4 7V4h3M10 4h3M4 10v3M4 16v1h3M17 4h3v3M14 14l6 2.5-2.5 1 -1 2.5z",
	selectAll: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M8 8h8v8H8z",
	deselect: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M9 9l6 6M15 9l-6 6",
	invertSelection: "M4 4h16v16H4zM9 9h6v6H9zM4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5",
	cut: "M6 17a2.5 2.5 0 1 0 0 .01M18 17a2.5 2.5 0 1 0 0 .01M8 15.5L17 4M16 15.5L7 4",
	copy: "M8 8h11v11H8zM5 16V5h11",
	copyMerged: "M8 8h11v11H8zM5 16V5h11M8 12h11M8 15.5h11",
	paste: "M8 5H5v15h14V5h-3M9 3h6v4H9z",
	pasteInPlace: "M8 5H5v15h14V5h-3M9 3h6v4H9zM12 11v6M9 14h6",
	eraseSelection: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M7 14l5-5 4 4-4 4H9.5z"
};
function F(e, t, n, r, i = !1) {
	t.addEventListener(n, r, {
		signal: e,
		capture: i
	});
}
// src/format/png.ts
var I = new Uint8Array([
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
]);
function Ne(e) {
	return e.length < I.length ? !1 : I.every((t, n) => e[n] === t);
}
function L(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function Pe(e, t) {
	return String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
}
function* Fe(e) {
	let t = L(e), n = I.length;
	for (; n + 8 <= e.length;) {
		let r = t.getUint32(n), i = Pe(e, n + 4), a = n + 8, o = a + r;
		if (o + 4 > e.length || (yield {
			type: i,
			data: e.subarray(a, o),
			offset: n
		}, i === "IEND")) return;
		n = o + 4;
	}
}
function Ie(e) {
	if (!Ne(e)) return null;
	let t = Fe(e).next();
	if (t.done || t.value.type !== "IHDR" || t.value.data.length !== 13) return null;
	let n = L(t.value.data);
	return {
		width: n.getUint32(0),
		height: n.getUint32(4)
	};
}
// src/model/resize.ts
var Le = [
	"top-left",
	"top",
	"top-right",
	"left",
	"center",
	"right",
	"bottom-left",
	"bottom",
	"bottom-right"
], Re = ["smooth", "nearest"], ze = "paint79-library", R = "standard", z = 16777216, Be = [
	"format",
	"version",
	"palettes"
];
function B(e) {
	return Object.fromEntries(Object.entries(e).filter(([e]) => !Be.includes(e)));
}
var V = class extends Error {};
function H(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function Ve(e, t) {
	let n = (e) => new V(`palettes[${t}] の${e}`);
	if (!H(e)) throw n("値がオブジェクトではありません");
	let { id: r, standard: i = !1, name: a, image: o } = e;
	if (typeof r != "string" || r === "") throw n("id が空でない文字列ではありません");
	if (typeof i != "boolean") throw n("standard が真偽値ではありません");
	if (i) {
		if (o !== null && typeof o != "string") throw n("image が文字列でも null でもありません");
		return {
			id: r,
			standard: i,
			name: null,
			image: o
		};
	}
	if (typeof a != "string" || a.trim() === "") throw n("name が空でない文字列ではありません");
	if (typeof o != "string") throw n("image が文字列ではありません");
	return {
		id: r,
		standard: i,
		name: a,
		image: o
	};
}
function U(e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e.charCodeAt(n);
		if (r < 128) t += 1;
		else if (r < 2048) t += 2;
		else if (r >= 55296 && r <= 56319 && n + 1 < e.length) {
			let r = e.charCodeAt(n + 1);
			r >= 56320 && r <= 57343 ? (t += 4, n++) : t += 3;
		} else t += 3;
	}
	return t;
}
function He(e) {
	if (U(e) > 16777216) throw new V(`ライブラリの大きさが ${z} バイトを超えています`);
	let t;
	try {
		t = JSON.parse(e);
	} catch {
		throw new V("JSON として解析できません");
	}
	if (!H(t)) throw new V("最上位がオブジェクトではありません");
	if (t.format !== "paint79-library") throw new V("ライブラリではありません");
	let { version: n } = t;
	if (typeof n != "number" || !Number.isInteger(n) || n < 1) throw new V("version が正の整数ではありません");
	if (n > 1) throw new V(`対応していない version です: ${n}`);
	if (!Array.isArray(t.palettes)) throw new V("palettes が配列ではありません");
	let r = t.palettes.map(Ve), i = new Set(r.map((e) => e.id));
	if (i.size !== r.length) throw new V("id が重複しています");
	let a = r.filter((e) => e.standard);
	if (a.length > 1) throw new V("標準パレットが 2 つ以上あります");
	let o = r.filter((e) => !e.standard), s = R;
	for (let e = 2; i.has(s) && a.length === 0; e++) s = `${R}-${e}`;
	let c = a[0] ?? {
		id: s,
		standard: !0,
		name: null,
		image: null
	};
	if (o.length + 1 > 32) throw new V("パレットが 32 個を超えています");
	let l = B(t);
	try {
		JSON.stringify(l);
	} catch (e) {
		throw new V("JSON として書き出せません", { cause: e });
	}
	return {
		palettes: [c, ...o],
		extras: l
	};
}
function Ue(e, t = {}) {
	return JSON.stringify({
		format: ze,
		version: 1,
		palettes: e.map((e) => e.standard ? {
			id: e.id,
			standard: !0,
			image: e.image
		} : {
			id: e.id,
			name: e.name,
			image: e.image
		}),
		...B(t)
	});
}
function We(e, t) {
	let n = "", r = 32768;
	for (let t = 0; t < e.length; t += r) n += String.fromCharCode(...e.subarray(t, t + r));
	return `data:${t};base64,${btoa(n)}`;
}
function W(e) {
	let t = /^data:([^,]*?),(.*)$/s.exec(e);
	if (!t) return null;
	let n = t[1].split(";"), r = n[n.length - 1].trim().toLowerCase() === "base64";
	r && n.pop();
	let i = n[0].trim().toLowerCase(), a = t[2];
	try {
		if (r) {
			let e = a.includes("%") ? a.replace(/%([0-9a-f]{2})/gi, (e, t) => String.fromCharCode(parseInt(t, 16))) : a, t = atob(e.replace(/[\t\n\f\r ]+/g, ""));
			return {
				mime: i,
				bytes: Uint8Array.from(t, (e) => e.charCodeAt(0))
			};
		}
		return {
			mime: i,
			bytes: new Uint8Array(Ge(a))
		};
	} catch {
		return null;
	}
}
function Ge(e) {
	let t = [], n = new TextEncoder();
	for (let r = 0; r < e.length; r++) {
		let i = e.slice(r + 1, r + 3);
		if (e[r] === "%" && /^[0-9a-f]{2}$/i.test(i)) t.push(parseInt(i, 16)), r += 2;
		else {
			let i = e.codePointAt(r);
			i > 65535 && r++, t.push(...n.encode(String.fromCodePoint(i)));
		}
	}
	return t;
}
// src/editor/palette-logic.ts
var G = {
	width: 288,
	height: 144
}, Ke = 2048, K = (e) => e.toString(16).padStart(2, "0"), qe = (e, t, n) => `#${K(e)}${K(t)}${K(n)}`;
function Je(e, t, n) {
	let r = (1 - Math.abs(2 * n - 1)) * t, i = (e % 360 + 360) % 360 / 60, a = r * (1 - Math.abs(i % 2 - 1)), [o, s, c] = i < 1 ? [
		r,
		a,
		0
	] : i < 2 ? [
		a,
		r,
		0
	] : i < 3 ? [
		0,
		r,
		a
	] : i < 4 ? [
		0,
		a,
		r
	] : i < 5 ? [
		a,
		0,
		r
	] : [
		r,
		0,
		a
	], l = n - r / 2;
	return [
		o,
		s,
		c
	].map((e) => Math.round((e + l) * 255));
}
var Ye = [
	.85,
	.7,
	.5,
	.35,
	.2
];
function Xe() {
	let e = [], t = (t, n, r) => e.push({
		x: 2 + 24 * t,
		y: 2 + 24 * n,
		width: 20,
		height: 20,
		color: r
	});
	Ye.forEach((e, n) => {
		for (let r = 0; r < 12; r++) t(r, n, qe(...Je(30 * r, 1, e)));
	});
	for (let e = 0; e < 12; e++) {
		let n = Math.round(255 * (11 - e) / 11);
		t(e, 5, qe(n, n, n));
	}
	return e;
}
function Ze(e, t, n) {
	if (t.width <= 0 || t.height <= 0) return null;
	let r = Math.floor((e.x - t.left) * n.width / t.width), i = Math.floor((e.y - t.top) * n.height / t.height);
	return r >= 0 && i >= 0 && r < n.width && i < n.height ? {
		x: r,
		y: i
	} : null;
}
function Qe(e) {
	let t = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e.trim());
	if (!t) return null;
	let n = t[1].toLowerCase();
	return n.length === 3 ? `#${[...n].map((e) => e + e).join("")}` : `#${n}`;
}
function $e(e) {
	return [...e(/* @__PURE__ */ new Uint8Array(8))].map(K).join("");
}
function et(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function tt(e) {
	if (typeof e != "object" || !e) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
}
function nt(e, t = "library") {
	if (e instanceof Blob) return {
		kind: "blob",
		blob: e
	};
	if (!tt(e)) throw TypeError(`${t} には Blob またはプレーンなオブジェクト({ palettes })を指定してください`);
	let n = e.palettes;
	if (n === void 0) return {
		kind: "input",
		items: []
	};
	if (!Array.isArray(n)) throw TypeError(`${t}.palettes には配列を指定してください`);
	let r = Array.from(n, (e, n) => {
		let r = `${t}.palettes[${n}]`;
		if (!et(e)) throw TypeError(`${r} にはオブジェクトを指定してください`);
		if (typeof e.name != "string") throw TypeError(`${r}.name には文字列を指定してください`);
		let i = e.name.trim();
		if (i === "") throw RangeError(`${r}.name に空の名前は指定できません`);
		let a = e.image;
		if (!(a instanceof Blob) && typeof a != "string") throw TypeError(`${r}.image には Blob または URL 文字列を指定してください`);
		return {
			name: i,
			image: a
		};
	});
	if (r.length > 31) throw RangeError(`${t}.palettes には 31 個までのパレットを指定してください(標準パレットを含めて 32 個まで)`);
	return {
		kind: "input",
		items: r
	};
}
function rt(e, t) {
	return e !== null && t.includes(e) ? e : t[0] ?? null;
}
function q(e, t) {
	return e > 2048 || t > 2048;
}
function it(e) {
	let t = Ie(e);
	return t !== null && q(t.width, t.height);
}
// src/editor/ImageSizeDialog.ts
var at = ["scale", "canvas"], ot = class {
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
		let t = (t, n, r) => F(e.signal, t, n, r), n = () => A("input", {
			type: "number",
			min: 1,
			step: 1,
			inputmode: "numeric",
			autocomplete: "off"
		}), r = (e, t) => A("label", { class: `field ${e}` }, [A("span", { class: "field-label" }), t]), i = (e) => A("span", { class: "size-input" }, [e, A("span", {
			class: "unit",
			"aria-hidden": "true"
		}, ["px"])]), a = (e, t) => A("label", { class: `check ${t}` }, [e, A("span")]);
		this.#e = A("h2", { id: "image-size-heading" }), this.#t = A("p", { class: "current-size" }), this.#n = n(), this.#r = n(), this.#i = A("input", { type: "checkbox" }), this.#a = new Map(at.map((e) => [e, A("input", {
			type: "radio",
			name: "mode",
			value: e
		})])), this.#o = A("select", {}, Re.map((e) => A("option", { value: e }))), this.#c = new Map(Le.map((e) => [e, A("input", {
			type: "radio",
			name: "anchor",
			value: e
		})])), this.#s = A("div", {
			class: "anchor-grid",
			role: "radiogroup"
		}, [...this.#c.values()].map((e) => A("label", { class: "anchor-cell" }, [e]))), this.#l = A("p", {
			class: "dialog-error",
			role: "alert",
			hidden: !0
		}), this.#u = A("form", {
			class: "dialog-form",
			novalidate: !0
		}, [
			this.#t,
			A("div", { class: "size-fields" }, [r("width-field", i(this.#n)), r("height-field", i(this.#r))]),
			a(this.#i, "keep-aspect"),
			A("fieldset", { class: "modes" }, [A("legend", { class: "field-label" }), ...[...this.#a].map(([e, t]) => a(t, `mode-${e}`))]),
			A("div", { class: "method-options" }, [r("interpolation-field", this.#o), A("div", { class: "field anchor-field" }, [A("span", {
				class: "field-label anchor-label",
				"aria-hidden": "true"
			}), this.#s])]),
			this.#l,
			A("div", { class: "rename-buttons" }, [A("button", {
				type: "button",
				class: "btn cancel"
			}), A("button", {
				type: "submit",
				class: "btn primary ok"
			})])
		]), this.el = A("div", {
			class: "popup dialog image-size",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "image-size-heading",
			tabindex: -1
		}, [this.#e, this.#u]), t(this.#n, "input", () => this.#g("width")), t(this.#r, "input", () => this.#g("height")), t(this.#i, "change", () => this.#g("width"));
		for (let e of this.#a.values()) t(e, "change", () => this.#p());
		t(this.#u, "submit", (e) => {
			e.preventDefault(), this.#_();
		}), t(N(this.#u, ".cancel"), "click", () => e.popups.close()), t(this.el, "keydown", (t) => {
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
		this.#e.textContent = e("imageSize"), N(this.#u, ".width-field .field-label").textContent = e("width"), N(this.#u, ".height-field .field-label").textContent = e("height"), N(this.#u, ".keep-aspect span").textContent = e("keepAspectRatio"), N(this.#u, ".modes legend").textContent = e("resizeMethod");
		for (let t of at) N(this.#u, `.mode-${t} span`).textContent = e(`resize.${t}`);
		N(this.#u, ".interpolation-field .field-label").textContent = e("interpolation");
		for (let t of this.#o.options) t.textContent = e(`interpolation.${t.value}`);
		N(this.#u, ".anchor-label").textContent = e("anchor"), this.#s.setAttribute("aria-label", e("anchor"));
		for (let [t, n] of this.#c) {
			let r = e(`anchor.${t}`);
			n.setAttribute("aria-label", r), n.title = r;
		}
		N(this.#u, ".ok").textContent = e("ok"), N(this.#u, ".cancel").textContent = e("cancel"), this.#f(), this.#l.dataset.key && (this.#l.textContent = e(this.#l.dataset.key));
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
		let t = C((e === "width" ? this.#n : this.#r).value);
		if (t === null) return;
		let n = Ce(e, t, this.#d);
		(e === "width" ? this.#r : this.#n).value = String(n);
	}
	#_() {
		let e = C(this.#n.value), t = C(this.#r.value);
		if (e === null || t === null) {
			this.#v("invalidSize");
			return;
		}
		if (this.ctx.nested && q(e, t)) {
			this.#v("sizeTooLarge");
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
		P.add
	],
	[
		"duplicate",
		"duplicateLayer",
		P.duplicate
	],
	[
		"remove",
		"removeLayer",
		P.remove
	],
	[
		"mergeDown",
		"mergeDown",
		P.mergeDown
	],
	[
		"moveUp",
		"moveUp",
		P.moveUp
	],
	[
		"moveDown",
		"moveDown",
		P.moveDown
	]
], st = class {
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
		let t = () => e.paint79, n = (t, n, r) => F(e.signal, t, n, r), r = (e, t) => A("button", {
			type: "button",
			class: `btn icon-only ${e}`
		}, [M(t)]);
		this.#e = A("h2", { id: "layer-panel-heading" }), this.closeButton = r("close compact-only", P.close), this.#t = A("ul", { class: "layer-list" }), n(this.#t, "change", (e) => {
			let n = e.target;
			n instanceof HTMLInputElement && n.dataset.part === "visible" && n.dataset.layerId && t().setLayerProperties(n.dataset.layerId, { visible: n.checked });
		}), n(this.#t, "click", (e) => {
			let n = e.target instanceof Element ? e.target.closest("[data-part=\"select\"]") : null;
			n instanceof HTMLElement && n.dataset.layerId && t().setActiveLayer(n.dataset.layerId);
		});
		let i = A("div", { class: "layer-actions" });
		for (let [e, , t] of J) {
			let a = r(e, t);
			n(a, "click", () => this.#d(e)), this.#n.set(e, a), i.append(a);
		}
		this.#r = r("rename", P.rename), n(this.#r, "click", () => this.#f()), this.#i = r("lock", P.lock), n(this.#i, "click", () => {
			let e = t().getActiveLayerId();
			t().setLayerProperties(e, { locked: !t().getLayer(e).locked });
		}), i.append(this.#r, this.#i), this.#a = A("input", {
			type: "range",
			min: 0,
			max: 100,
			step: 1
		}), this.#o = A("output"), n(this.#a, "input", () => {
			this.#o.textContent = `${this.#a.value}%`;
		}), n(this.#a, "change", () => {
			t().setLayerProperties(t().getActiveLayerId(), { opacity: ve(Number(this.#a.value)) });
		}), this.#s = A("select", {}, o.map((e) => A("option", { value: e }))), n(this.#s, "change", () => {
			let e = o.find((e) => e === this.#s.value);
			e && t().setLayerProperties(t().getActiveLayerId(), { blendMode: e });
		});
		let a = A("div", { class: "layer-props" }, [A("div", { class: "field" }, [A("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [A("span", { class: "opacity-label" }), this.#o]), this.#a]), A("div", { class: "field" }, [A("span", {
			class: "field-label blend-label",
			"aria-hidden": "true"
		}), this.#s])]);
		this.#l = A("input", {
			type: "text",
			autocomplete: "off"
		}), this.#c = A("form", {
			class: "rename-form",
			hidden: !0
		}, [this.#l, A("div", { class: "rename-buttons" }, [A("button", {
			type: "button",
			class: "btn cancel"
		}), A("button", {
			type: "submit",
			class: "btn primary ok"
		})])]), n(this.#c, "submit", (e) => {
			e.preventDefault(), this.#p(!0);
		}), n(N(this.#c, ".cancel"), "click", () => this.#p(!1)), n(this.#l, "keydown", (e) => {
			e.key !== "Escape" || e.isComposing || (e.stopPropagation(), this.#p(!1));
		}), this.el = A("section", {
			class: "panel",
			"aria-labelledby": "layer-panel-heading",
			id: "layer-panel",
			tabindex: -1
		}, [
			A("div", { class: "panel-header" }, [this.#e, this.closeButton]),
			this.#t,
			i,
			this.#c,
			a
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
		t(this.#r, "rename"), t(this.#i, "lock"), this.#a.setAttribute("aria-label", e("opacity")), N(this.el, ".opacity-label").textContent = e("opacity"), this.#s.setAttribute("aria-label", e("blendMode")), N(this.el, ".blend-label").textContent = e("blendMode");
		for (let t of this.#s.options) t.textContent = e(`blend.${t.value}`);
		this.#l.setAttribute("aria-label", e("layerName")), N(this.#c, ".ok").textContent = e("ok"), N(this.#c, ".cancel").textContent = e("cancel"), this.render();
	}
	render() {
		let e = this.ctx.paint79, t = this.ctx.t, n = e.getLayers(), r = e.getActiveLayerId(), i = e.isReadOnly(), a = he(n, r, i), o = this.el.getRootNode().activeElement, s = o instanceof HTMLElement && this.#t.contains(o) ? {
			id: o.dataset.layerId,
			part: o.dataset.part
		} : null;
		this.#t.replaceChildren(...[...n].reverse().map((e) => {
			let n = e.id === r, i = A("input", {
				type: "checkbox",
				"aria-label": t("showLayer", { name: e.name }),
				"data-layer-id": e.id,
				"data-part": "visible",
				disabled: !a.edit
			});
			i.checked = e.visible;
			let o = A("button", {
				type: "button",
				class: "btn select",
				"aria-current": n ? "true" : null,
				"data-layer-id": e.id,
				"data-part": "select"
			}, [A("span", {}, [e.name])]);
			return A("li", {
				class: "layer",
				"data-active": n
			}, [
				A("label", { class: "visible" }, [i]),
				o,
				e.locked ? A("span", {
					class: "locked",
					role: "img",
					"aria-label": t("lock")
				}, [M(P.lock)]) : ""
			]);
		})), s && [...this.#t.querySelectorAll("[data-layer-id]")].find((e) => e.dataset.layerId === s.id && e.dataset.part === s.part)?.focus();
		for (let [e] of J) this.#n.get(e).disabled = !a[e];
		this.#r.disabled = !a.edit, this.#i.disabled = !a.edit, this.#a.disabled = !a.edit, this.#s.disabled = !a.edit;
		let c = n.find((e) => e.id === r);
		this.#i.setAttribute("aria-pressed", String(c.locked));
		let l = String(_e(c.opacity));
		this.#a.value = l, this.#o.textContent = `${l}%`, this.#s.value = c.blendMode, this.#u !== null && (i || !e.getLayer(this.#u)) && this.#p(!1);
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
}, ct = {
	ja: {
		toolbar: "ツールバー",
		pen: "ペン",
		eraser: "消しゴム",
		eyedropper: "スポイト",
		marquee: "矩形選択",
		lasso: "投げ縄",
		move: "移動",
		selectionTools: "選択ツール",
		selection: "選択範囲",
		selectAll: "すべてを選択",
		deselect: "選択を解除",
		invertSelection: "選択範囲を反転",
		cut: "カット",
		copy: "コピー",
		copyMerged: "結合部分をコピー",
		paste: "ペースト",
		pasteInPlace: "同じ位置にペースト",
		eraseSelection: "消去",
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
		confirmResetPalette: "標準パレットに戻しますか？ 元に戻す履歴も消えます。",
		paletteLimit: "パレットは {max} 個までです",
		paletteSetTooLarge: "パレットが大きすぎるため保存できません",
		paletteImageTooLarge: "パレットの画像は幅・高さとも {max} ピクセルまでです",
		paletteImageNotEditable: "このパレットの画像を編集できません",
		pencil: "鉛筆",
		gpen: "Gペン",
		watercolor: "水彩",
		drawingTools: "描画ツール",
		brushSettings: "ブラシの設定",
		"brush.opacity": "濃さ",
		"brush.sizePressure": "筆圧で太さを変える",
		"brush.opacityPressure": "筆圧で濃さを変える",
		"brush.smoothing": "手ブレ補正",
		"brush.grain": "紙の凹凸",
		"brush.tilt": "傾き",
		"brush.taperStart": "入り",
		"brush.taperEnd": "抜き",
		"brush.water": "水の量",
		"brush.mixing": "混色",
		"brush.edge": "縁の色溜まり",
		"brush.granulation": "色むら",
		resetBrush: "標準に戻す"
	},
	en: {
		toolbar: "Toolbar",
		pen: "Pen",
		eraser: "Eraser",
		eyedropper: "Eyedropper",
		marquee: "Rectangle select",
		lasso: "Lasso",
		move: "Move",
		selectionTools: "Selection tools",
		selection: "Selection",
		selectAll: "Select all",
		deselect: "Deselect",
		invertSelection: "Invert selection",
		cut: "Cut",
		copy: "Copy",
		copyMerged: "Copy merged",
		paste: "Paste",
		pasteInPlace: "Paste in place",
		eraseSelection: "Clear",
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
		confirmResetPalette: "Reset to the standard palette? The undo history will also be cleared.",
		paletteLimit: "You can have up to {max} palettes",
		paletteSetTooLarge: "The palettes are too large to save",
		paletteImageTooLarge: "Palette images can be up to {max} pixels wide and high",
		paletteImageNotEditable: "This palette image cannot be edited",
		pencil: "Pencil",
		gpen: "G-pen",
		watercolor: "Watercolor",
		drawingTools: "Drawing tools",
		brushSettings: "Brush settings",
		"brush.opacity": "Opacity",
		"brush.sizePressure": "Pressure to size",
		"brush.opacityPressure": "Pressure to opacity",
		"brush.smoothing": "Stabilization",
		"brush.grain": "Paper grain",
		"brush.tilt": "Tilt",
		"brush.taperStart": "Taper in",
		"brush.taperEnd": "Taper out",
		"brush.water": "Water",
		"brush.mixing": "Color mixing",
		"brush.edge": "Edge darkening",
		"brush.granulation": "Granulation",
		resetBrush: "Reset to default"
	},
	"zh-CN": {
		toolbar: "工具栏",
		pen: "画笔",
		eraser: "橡皮擦",
		eyedropper: "吸管",
		marquee: "矩形选框",
		lasso: "套索",
		move: "移动",
		selectionTools: "选择工具",
		selection: "选区",
		selectAll: "全选",
		deselect: "取消选择",
		invertSelection: "反选",
		cut: "剪切",
		copy: "复制",
		copyMerged: "合并复制",
		paste: "粘贴",
		pasteInPlace: "原位粘贴",
		eraseSelection: "清除",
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
		confirmResetPalette: "要恢复为标准调色板吗？撤销记录也将被清除。",
		paletteLimit: "最多可以有 {max} 个调色板",
		paletteSetTooLarge: "调色板过大，无法保存",
		paletteImageTooLarge: "调色板图像的宽度和高度最多为 {max} 像素",
		paletteImageNotEditable: "无法编辑此调色板的图像",
		pencil: "铅笔",
		gpen: "G笔",
		watercolor: "水彩",
		drawingTools: "绘图工具",
		brushSettings: "笔刷设置",
		"brush.opacity": "浓度",
		"brush.sizePressure": "压感控制粗细",
		"brush.opacityPressure": "压感控制浓度",
		"brush.smoothing": "防抖",
		"brush.grain": "纸张纹理",
		"brush.tilt": "倾斜",
		"brush.taperStart": "起笔",
		"brush.taperEnd": "收笔",
		"brush.water": "水量",
		"brush.mixing": "混色",
		"brush.edge": "边缘积色",
		"brush.granulation": "颗粒感",
		resetBrush: "恢复默认"
	},
	"zh-TW": {
		toolbar: "工具列",
		pen: "畫筆",
		eraser: "橡皮擦",
		eyedropper: "滴管",
		marquee: "矩形選取",
		lasso: "套索",
		move: "移動",
		selectionTools: "選取工具",
		selection: "選取範圍",
		selectAll: "全選",
		deselect: "取消選取",
		invertSelection: "反轉選取範圍",
		cut: "剪下",
		copy: "複製",
		copyMerged: "合併複製",
		paste: "貼上",
		pasteInPlace: "貼至原位置",
		eraseSelection: "清除",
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
		confirmResetPalette: "要還原為標準調色盤嗎？復原記錄也會被清除。",
		paletteLimit: "最多可以有 {max} 個調色盤",
		paletteSetTooLarge: "調色盤過大，無法儲存",
		paletteImageTooLarge: "調色盤圖片的寬度和高度最多為 {max} 像素",
		paletteImageNotEditable: "無法編輯此調色盤的圖片",
		pencil: "鉛筆",
		gpen: "G筆",
		watercolor: "水彩",
		drawingTools: "繪圖工具",
		brushSettings: "筆刷設定",
		"brush.opacity": "濃度",
		"brush.sizePressure": "壓感控制粗細",
		"brush.opacityPressure": "壓感控制濃度",
		"brush.smoothing": "防手震",
		"brush.grain": "紙張紋理",
		"brush.tilt": "傾斜",
		"brush.taperStart": "起筆",
		"brush.taperEnd": "收筆",
		"brush.water": "水量",
		"brush.mixing": "混色",
		"brush.edge": "邊緣積色",
		"brush.granulation": "顆粒感",
		resetBrush: "恢復預設"
	},
	ar: {
		toolbar: "شريط الأدوات",
		pen: "قلم",
		eraser: "ممحاة",
		eyedropper: "قطارة",
		marquee: "تحديد مستطيل",
		lasso: "لاسو",
		move: "نقل",
		selectionTools: "أدوات التحديد",
		selection: "التحديد",
		selectAll: "تحديد الكل",
		deselect: "إلغاء التحديد",
		invertSelection: "عكس التحديد",
		cut: "قص",
		copy: "نسخ",
		copyMerged: "نسخ مدمج",
		paste: "لصق",
		pasteInPlace: "لصق في المكان نفسه",
		eraseSelection: "مسح",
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
		confirmResetPalette: "هل تريد الإعادة إلى لوحة الألوان القياسية؟ سيتم أيضًا مسح سجل التراجع.",
		paletteLimit: "يمكنك الاحتفاظ بما يصل إلى {max} من لوحات الألوان",
		paletteSetTooLarge: "لوحات الألوان كبيرة جدًا بحيث يتعذّر حفظها",
		paletteImageTooLarge: "يمكن أن يصل عرض صور لوحات الألوان وارتفاعها إلى {max} بكسل كحد أقصى",
		paletteImageNotEditable: "لا يمكن تعديل صورة لوحة الألوان هذه",
		pencil: "قلم رصاص",
		gpen: "قلم G",
		watercolor: "ألوان مائية",
		drawingTools: "أدوات الرسم",
		brushSettings: "إعدادات الفرشاة",
		"brush.opacity": "الكثافة",
		"brush.sizePressure": "الضغط يغيّر الحجم",
		"brush.opacityPressure": "الضغط يغيّر الكثافة",
		"brush.smoothing": "تثبيت الخط",
		"brush.grain": "ملمس الورق",
		"brush.tilt": "الإمالة",
		"brush.taperStart": "بداية مدببة",
		"brush.taperEnd": "نهاية مدببة",
		"brush.water": "كمية الماء",
		"brush.mixing": "مزج الألوان",
		"brush.edge": "تغميق الحواف",
		"brush.granulation": "التحبّب",
		resetBrush: "استعادة الافتراضي"
	},
	hi: {
		toolbar: "टूलबार",
		pen: "पेन",
		eraser: "इरेज़र",
		eyedropper: "आईड्रॉपर",
		marquee: "आयताकार चयन",
		lasso: "लैसो",
		move: "स्थानांतरित करें",
		selectionTools: "चयन टूल",
		selection: "चयन",
		selectAll: "सभी चुनें",
		deselect: "चयन हटाएँ",
		invertSelection: "चयन उलटें",
		cut: "काटें",
		copy: "कॉपी करें",
		copyMerged: "मर्ज करके कॉपी करें",
		paste: "पेस्ट करें",
		pasteInPlace: "उसी स्थान पर पेस्ट करें",
		eraseSelection: "साफ़ करें",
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
		confirmResetPalette: "मानक पैलेट पर रीसेट करें? पूर्ववत करने का इतिहास भी साफ़ हो जाएगा।",
		paletteLimit: "आप अधिकतम {max} पैलेट रख सकते हैं",
		paletteSetTooLarge: "पैलेट बहुत बड़े हैं, इसलिए सहेजे नहीं जा सकते",
		paletteImageTooLarge: "पैलेट की छवियों की चौड़ाई और ऊँचाई अधिकतम {max} पिक्सेल हो सकती है",
		paletteImageNotEditable: "इस पैलेट की छवि संपादित नहीं की जा सकती",
		pencil: "पेंसिल",
		gpen: "G-पेन",
		watercolor: "जलरंग",
		drawingTools: "ड्रॉइंग टूल",
		brushSettings: "ब्रश सेटिंग्स",
		"brush.opacity": "गाढ़ापन",
		"brush.sizePressure": "दबाव से आकार",
		"brush.opacityPressure": "दबाव से गाढ़ापन",
		"brush.smoothing": "स्थिरीकरण",
		"brush.grain": "कागज़ की बनावट",
		"brush.tilt": "झुकाव",
		"brush.taperStart": "शुरुआती नोक",
		"brush.taperEnd": "अंतिम नोक",
		"brush.water": "पानी की मात्रा",
		"brush.mixing": "रंग मिश्रण",
		"brush.edge": "किनारों का गहरापन",
		"brush.granulation": "दानेदारपन",
		resetBrush: "डिफ़ॉल्ट पर लौटाएँ"
	},
	es: {
		toolbar: "Barra de herramientas",
		pen: "Lápiz",
		eraser: "Borrador",
		eyedropper: "Cuentagotas",
		marquee: "Selección rectangular",
		lasso: "Lazo",
		move: "Mover",
		selectionTools: "Herramientas de selección",
		selection: "Selección",
		selectAll: "Seleccionar todo",
		deselect: "Deseleccionar",
		invertSelection: "Invertir selección",
		cut: "Cortar",
		copy: "Copiar",
		copyMerged: "Copiar combinado",
		paste: "Pegar",
		pasteInPlace: "Pegar en el mismo lugar",
		eraseSelection: "Borrar",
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
		confirmResetPalette: "¿Restablecer a la paleta estándar? También se borrará el historial de deshacer.",
		paletteLimit: "Puedes tener hasta {max} paletas",
		paletteSetTooLarge: "Las paletas son demasiado grandes para guardarlas",
		paletteImageTooLarge: "Las imágenes de las paletas pueden tener hasta {max} píxeles de ancho y de alto",
		paletteImageNotEditable: "No se puede editar la imagen de esta paleta",
		pencil: "Lápiz",
		gpen: "Plumilla G",
		watercolor: "Acuarela",
		drawingTools: "Herramientas de dibujo",
		brushSettings: "Ajustes del pincel",
		"brush.opacity": "Opacidad",
		"brush.sizePressure": "Presión al tamaño",
		"brush.opacityPressure": "Presión a la opacidad",
		"brush.smoothing": "Estabilización",
		"brush.grain": "Grano del papel",
		"brush.tilt": "Inclinación",
		"brush.taperStart": "Afinado inicial",
		"brush.taperEnd": "Afinado final",
		"brush.water": "Agua",
		"brush.mixing": "Mezcla de colores",
		"brush.edge": "Oscurecimiento de bordes",
		"brush.granulation": "Granulación",
		resetBrush: "Restablecer valores predeterminados"
	},
	fr: {
		toolbar: "Barre d'outils",
		pen: "Stylo",
		eraser: "Gomme",
		eyedropper: "Pipette",
		marquee: "Sélection rectangulaire",
		lasso: "Lasso",
		move: "Déplacer",
		selectionTools: "Outils de sélection",
		selection: "Sélection",
		selectAll: "Tout sélectionner",
		deselect: "Désélectionner",
		invertSelection: "Inverser la sélection",
		cut: "Couper",
		copy: "Copier",
		copyMerged: "Copier avec fusion",
		paste: "Coller",
		pasteInPlace: "Coller sur place",
		eraseSelection: "Effacer",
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
		confirmResetPalette: "Rétablir la palette standard ? L'historique d'annulation sera également effacé.",
		paletteLimit: "Vous pouvez avoir jusqu'à {max} palettes",
		paletteSetTooLarge: "Les palettes sont trop volumineuses pour être enregistrées",
		paletteImageTooLarge: "Les images des palettes peuvent mesurer jusqu'à {max} pixels de large et de haut",
		paletteImageNotEditable: "Impossible de modifier l'image de cette palette",
		pencil: "Crayon",
		gpen: "Plume G",
		watercolor: "Aquarelle",
		drawingTools: "Outils de dessin",
		brushSettings: "Réglages du pinceau",
		"brush.opacity": "Opacité",
		"brush.sizePressure": "Pression sur la taille",
		"brush.opacityPressure": "Pression sur l’opacité",
		"brush.smoothing": "Stabilisation",
		"brush.grain": "Grain du papier",
		"brush.tilt": "Inclinaison",
		"brush.taperStart": "Effilement initial",
		"brush.taperEnd": "Effilement final",
		"brush.water": "Eau",
		"brush.mixing": "Mélange des couleurs",
		"brush.edge": "Bords foncés",
		"brush.granulation": "Granulation",
		resetBrush: "Rétablir les valeurs par défaut"
	},
	bn: {
		toolbar: "টুলবার",
		pen: "কলম",
		eraser: "ইরেজার",
		eyedropper: "আইড্রপার",
		marquee: "আয়তাকার নির্বাচন",
		lasso: "ল্যাসো",
		move: "সরান",
		selectionTools: "নির্বাচন টুল",
		selection: "নির্বাচন",
		selectAll: "সব নির্বাচন করুন",
		deselect: "নির্বাচন বাতিল করুন",
		invertSelection: "নির্বাচন উল্টান",
		cut: "কাটুন",
		copy: "কপি করুন",
		copyMerged: "একত্রিত করে কপি করুন",
		paste: "পেস্ট করুন",
		pasteInPlace: "একই স্থানে পেস্ট করুন",
		eraseSelection: "মুছুন",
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
		confirmResetPalette: "স্ট্যান্ডার্ড প্যালেটে ফিরিয়ে আনবেন? পূর্বাবস্থায় ফেরানোর ইতিহাসও মুছে যাবে।",
		paletteLimit: "আপনি সর্বোচ্চ {max}টি প্যালেট রাখতে পারেন",
		paletteSetTooLarge: "প্যালেটগুলি খুব বড় হওয়ায় সংরক্ষণ করা যাচ্ছে না",
		paletteImageTooLarge: "প্যালেটের ছবির প্রস্থ ও উচ্চতা সর্বোচ্চ {max} পিক্সেল হতে পারে",
		paletteImageNotEditable: "এই প্যালেটের ছবি সম্পাদনা করা যাচ্ছে না",
		pencil: "পেনসিল",
		gpen: "G-পেন",
		watercolor: "জলরং",
		drawingTools: "আঁকার টুল",
		brushSettings: "ব্রাশ সেটিংস",
		"brush.opacity": "গাঢ়তা",
		"brush.sizePressure": "চাপে আকার",
		"brush.opacityPressure": "চাপে গাঢ়তা",
		"brush.smoothing": "স্থিতিশীলকরণ",
		"brush.grain": "কাগজের গঠন",
		"brush.tilt": "হেলানো",
		"brush.taperStart": "শুরুর সূক্ষ্মতা",
		"brush.taperEnd": "শেষের সূক্ষ্মতা",
		"brush.water": "জলের পরিমাণ",
		"brush.mixing": "রং মেশানো",
		"brush.edge": "প্রান্ত গাঢ় করা",
		"brush.granulation": "দানাদারতা",
		resetBrush: "ডিফল্টে ফেরান"
	},
	ru: {
		toolbar: "Панель инструментов",
		pen: "Перо",
		eraser: "Ластик",
		eyedropper: "Пипетка",
		marquee: "Прямоугольное выделение",
		lasso: "Лассо",
		move: "Перемещение",
		selectionTools: "Инструменты выделения",
		selection: "Выделение",
		selectAll: "Выделить всё",
		deselect: "Снять выделение",
		invertSelection: "Инвертировать выделение",
		cut: "Вырезать",
		copy: "Копировать",
		copyMerged: "Копировать совмещённые данные",
		paste: "Вставить",
		pasteInPlace: "Вставить на то же место",
		eraseSelection: "Очистить",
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
		confirmResetPalette: "Сбросить до стандартной палитры? История отмены также будет очищена.",
		paletteLimit: "Можно создать не более {max} палитр",
		paletteSetTooLarge: "Палитры слишком большие, их нельзя сохранить",
		paletteImageTooLarge: "Ширина и высота изображения палитры — не более {max} пикселей",
		paletteImageNotEditable: "Изображение этой палитры нельзя изменить",
		pencil: "Карандаш",
		gpen: "Перо G",
		watercolor: "Акварель",
		drawingTools: "Инструменты рисования",
		brushSettings: "Настройки кисти",
		"brush.opacity": "Плотность",
		"brush.sizePressure": "Нажим — размер",
		"brush.opacityPressure": "Нажим — плотность",
		"brush.smoothing": "Стабилизация",
		"brush.grain": "Зернистость бумаги",
		"brush.tilt": "Наклон",
		"brush.taperStart": "Сужение в начале",
		"brush.taperEnd": "Сужение в конце",
		"brush.water": "Количество воды",
		"brush.mixing": "Смешивание цветов",
		"brush.edge": "Затемнение краёв",
		"brush.granulation": "Грануляция",
		resetBrush: "Сбросить по умолчанию"
	},
	pt: {
		toolbar: "Barra de ferramentas",
		pen: "Caneta",
		eraser: "Borracha",
		eyedropper: "Conta-gotas",
		marquee: "Seleção retangular",
		lasso: "Laço",
		move: "Mover",
		selectionTools: "Ferramentas de seleção",
		selection: "Seleção",
		selectAll: "Selecionar tudo",
		deselect: "Desmarcar",
		invertSelection: "Inverter seleção",
		cut: "Recortar",
		copy: "Copiar",
		copyMerged: "Copiar mesclado",
		paste: "Colar",
		pasteInPlace: "Colar no mesmo lugar",
		eraseSelection: "Limpar",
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
		confirmResetPalette: "Restaurar a paleta padrão? O histórico de desfazer também será apagado.",
		paletteLimit: "Você pode ter até {max} paletas",
		paletteSetTooLarge: "As paletas são grandes demais para serem salvas",
		paletteImageTooLarge: "As imagens das paletas podem ter até {max} pixels de largura e de altura",
		paletteImageNotEditable: "Não é possível editar a imagem desta paleta",
		pencil: "Lápis",
		gpen: "Pena G",
		watercolor: "Aquarela",
		drawingTools: "Ferramentas de desenho",
		brushSettings: "Configurações do pincel",
		"brush.opacity": "Opacidade",
		"brush.sizePressure": "Pressão no tamanho",
		"brush.opacityPressure": "Pressão na opacidade",
		"brush.smoothing": "Estabilização",
		"brush.grain": "Textura do papel",
		"brush.tilt": "Inclinação",
		"brush.taperStart": "Afinamento inicial",
		"brush.taperEnd": "Afinamento final",
		"brush.water": "Água",
		"brush.mixing": "Mistura de cores",
		"brush.edge": "Bordas escurecidas",
		"brush.granulation": "Granulação",
		resetBrush: "Restaurar padrão"
	},
	ur: {
		toolbar: "ٹول بار",
		pen: "قلم",
		eraser: "ربڑ",
		eyedropper: "آئی ڈراپر",
		marquee: "مستطیل انتخاب",
		lasso: "لاسو",
		move: "منتقل کریں",
		selectionTools: "انتخاب کے اوزار",
		selection: "انتخاب",
		selectAll: "سب منتخب کریں",
		deselect: "انتخاب ختم کریں",
		invertSelection: "انتخاب الٹیں",
		cut: "کاٹیں",
		copy: "کاپی کریں",
		copyMerged: "ضم کر کے کاپی کریں",
		paste: "پیسٹ کریں",
		pasteInPlace: "اسی جگہ پیسٹ کریں",
		eraseSelection: "صاف کریں",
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
		confirmResetPalette: "معیاری پیلیٹ پر بحال کریں؟ کالعدم کرنے کی تاریخ بھی صاف ہو جائے گی۔",
		paletteLimit: "آپ زیادہ سے زیادہ {max} پیلیٹس رکھ سکتے ہیں",
		paletteSetTooLarge: "پیلیٹس بہت بڑے ہیں، اس لیے محفوظ نہیں کیے جا سکتے",
		paletteImageTooLarge: "پیلیٹ کی تصاویر کی چوڑائی اور اونچائی زیادہ سے زیادہ {max} پکسل ہو سکتی ہے",
		paletteImageNotEditable: "اس پیلیٹ کی تصویر میں ترمیم نہیں کی جا سکتی",
		pencil: "پنسل",
		gpen: "G-قلم",
		watercolor: "آبی رنگ",
		drawingTools: "ڈرائنگ ٹولز",
		brushSettings: "برش کی ترتیبات",
		"brush.opacity": "گہرائی",
		"brush.sizePressure": "دباؤ سے سائز",
		"brush.opacityPressure": "دباؤ سے گہرائی",
		"brush.smoothing": "استحکام",
		"brush.grain": "کاغذ کی بناوٹ",
		"brush.tilt": "جھکاؤ",
		"brush.taperStart": "ابتدائی نوک",
		"brush.taperEnd": "آخری نوک",
		"brush.water": "پانی کی مقدار",
		"brush.mixing": "رنگوں کی آمیزش",
		"brush.edge": "کناروں کا گہرا پن",
		"brush.granulation": "دانے دار پن",
		resetBrush: "پہلے سے طے شدہ پر واپس"
	},
	id: {
		toolbar: "Bilah alat",
		pen: "Pena",
		eraser: "Penghapus",
		eyedropper: "Pipet",
		marquee: "Seleksi persegi",
		lasso: "Laso",
		move: "Pindahkan",
		selectionTools: "Alat seleksi",
		selection: "Seleksi",
		selectAll: "Pilih semua",
		deselect: "Batalkan pilihan",
		invertSelection: "Balikkan seleksi",
		cut: "Potong",
		copy: "Salin",
		copyMerged: "Salin gabungan",
		paste: "Tempel",
		pasteInPlace: "Tempel di tempat",
		eraseSelection: "Hapus",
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
		confirmResetPalette: "Kembalikan ke palet standar? Riwayat urungkan juga akan dihapus.",
		paletteLimit: "Anda dapat memiliki hingga {max} palet",
		paletteSetTooLarge: "Palet terlalu besar untuk disimpan",
		paletteImageTooLarge: "Lebar dan tinggi gambar palet maksimal {max} piksel",
		paletteImageNotEditable: "Gambar palet ini tidak dapat diedit",
		pencil: "Pensil",
		gpen: "Pena G",
		watercolor: "Cat air",
		drawingTools: "Alat menggambar",
		brushSettings: "Pengaturan kuas",
		"brush.opacity": "Kepekatan",
		"brush.sizePressure": "Tekanan ke ukuran",
		"brush.opacityPressure": "Tekanan ke kepekatan",
		"brush.smoothing": "Stabilisasi",
		"brush.grain": "Tekstur kertas",
		"brush.tilt": "Kemiringan",
		"brush.taperStart": "Runcing awal",
		"brush.taperEnd": "Runcing akhir",
		"brush.water": "Jumlah air",
		"brush.mixing": "Pencampuran warna",
		"brush.edge": "Tepi menggelap",
		"brush.granulation": "Granulasi",
		resetBrush: "Kembalikan ke bawaan"
	},
	de: {
		toolbar: "Werkzeugleiste",
		pen: "Stift",
		eraser: "Radiergummi",
		eyedropper: "Pipette",
		marquee: "Rechteckauswahl",
		lasso: "Lasso",
		move: "Verschieben",
		selectionTools: "Auswahlwerkzeuge",
		selection: "Auswahl",
		selectAll: "Alles auswählen",
		deselect: "Auswahl aufheben",
		invertSelection: "Auswahl umkehren",
		cut: "Ausschneiden",
		copy: "Kopieren",
		copyMerged: "Auf eine Ebene reduziert kopieren",
		paste: "Einfügen",
		pasteInPlace: "An Originalposition einfügen",
		eraseSelection: "Löschen",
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
		confirmResetPalette: "Auf die Standardpalette zurücksetzen? Der Rückgängig-Verlauf wird ebenfalls gelöscht.",
		paletteLimit: "Sie können bis zu {max} Paletten haben",
		paletteSetTooLarge: "Die Paletten sind zu groß zum Speichern",
		paletteImageTooLarge: "Palettenbilder dürfen höchstens {max} Pixel breit und hoch sein",
		paletteImageNotEditable: "Das Bild dieser Palette kann nicht bearbeitet werden",
		pencil: "Bleistift",
		gpen: "G-Feder",
		watercolor: "Aquarell",
		drawingTools: "Zeichenwerkzeuge",
		brushSettings: "Pinseleinstellungen",
		"brush.opacity": "Deckkraft",
		"brush.sizePressure": "Druck auf Größe",
		"brush.opacityPressure": "Druck auf Deckkraft",
		"brush.smoothing": "Stabilisierung",
		"brush.grain": "Papierstruktur",
		"brush.tilt": "Neigung",
		"brush.taperStart": "Anfangsspitze",
		"brush.taperEnd": "Endspitze",
		"brush.water": "Wassermenge",
		"brush.mixing": "Farbmischung",
		"brush.edge": "Randverdunklung",
		"brush.granulation": "Granulation",
		resetBrush: "Auf Standard zurücksetzen"
	},
	ko: {
		toolbar: "도구 모음",
		pen: "펜",
		eraser: "지우개",
		eyedropper: "스포이트",
		marquee: "사각형 선택",
		lasso: "올가미",
		move: "이동",
		selectionTools: "선택 도구",
		selection: "선택 영역",
		selectAll: "모두 선택",
		deselect: "선택 해제",
		invertSelection: "선택 영역 반전",
		cut: "잘라내기",
		copy: "복사",
		copyMerged: "병합하여 복사",
		paste: "붙여넣기",
		pasteInPlace: "제자리에 붙여넣기",
		eraseSelection: "지우기",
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
		confirmResetPalette: "표준 팔레트로 되돌리시겠습니까? 실행 취소 기록도 지워집니다.",
		paletteLimit: "팔레트는 최대 {max}개까지 만들 수 있습니다",
		paletteSetTooLarge: "팔레트가 너무 커서 저장할 수 없습니다",
		paletteImageTooLarge: "팔레트 이미지의 너비와 높이는 최대 {max}픽셀입니다",
		paletteImageNotEditable: "이 팔레트의 이미지는 편집할 수 없습니다",
		pencil: "연필",
		gpen: "G펜",
		watercolor: "수채",
		drawingTools: "그리기 도구",
		brushSettings: "브러시 설정",
		"brush.opacity": "농도",
		"brush.sizePressure": "필압으로 굵기 조절",
		"brush.opacityPressure": "필압으로 농도 조절",
		"brush.smoothing": "손떨림 보정",
		"brush.grain": "종이 질감",
		"brush.tilt": "기울기",
		"brush.taperStart": "시작 가늘게",
		"brush.taperEnd": "끝 가늘게",
		"brush.water": "물의 양",
		"brush.mixing": "혼색",
		"brush.edge": "가장자리 진하게",
		"brush.granulation": "입자감",
		resetBrush: "기본값으로 되돌리기"
	},
	vi: {
		toolbar: "Thanh công cụ",
		pen: "Bút",
		eraser: "Tẩy",
		eyedropper: "Hút màu",
		marquee: "Chọn hình chữ nhật",
		lasso: "Lasso",
		move: "Di chuyển",
		selectionTools: "Công cụ chọn",
		selection: "Vùng chọn",
		selectAll: "Chọn tất cả",
		deselect: "Bỏ chọn",
		invertSelection: "Đảo vùng chọn",
		cut: "Cắt",
		copy: "Sao chép",
		copyMerged: "Sao chép hợp nhất",
		paste: "Dán",
		pasteInPlace: "Dán tại chỗ",
		eraseSelection: "Xóa",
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
		confirmResetPalette: "Đặt lại về bảng màu tiêu chuẩn? Lịch sử hoàn tác cũng sẽ bị xóa.",
		paletteLimit: "Bạn có thể có tối đa {max} bảng màu",
		paletteSetTooLarge: "Các bảng màu quá lớn để lưu",
		paletteImageTooLarge: "Hình ảnh bảng màu có chiều rộng và chiều cao tối đa {max} pixel",
		paletteImageNotEditable: "Không thể chỉnh sửa hình ảnh của bảng màu này",
		pencil: "Bút chì",
		gpen: "Bút G",
		watercolor: "Màu nước",
		drawingTools: "Công cụ vẽ",
		brushSettings: "Cài đặt cọ",
		"brush.opacity": "Độ đậm",
		"brush.sizePressure": "Lực nhấn theo kích thước",
		"brush.opacityPressure": "Lực nhấn theo độ đậm",
		"brush.smoothing": "Chống rung",
		"brush.grain": "Vân giấy",
		"brush.tilt": "Độ nghiêng",
		"brush.taperStart": "Vuốt nhọn đầu",
		"brush.taperEnd": "Vuốt nhọn cuối",
		"brush.water": "Lượng nước",
		"brush.mixing": "Pha màu",
		"brush.edge": "Viền đậm",
		"brush.granulation": "Độ hạt",
		resetBrush: "Khôi phục mặc định"
	}
};
function lt(e, t, n = {}) {
	return ct[e][t].replace(/\{(\w+)\}/g, (e, t) => n[t] ?? e);
}
// src/editor/PaletteStore.ts
var Y = class extends Error {
	kind;
	constructor(e) {
		super(e === "count" ? "パレットが 32 個を超えます" : e === "size" ? `ライブラリの大きさが ${z} バイトを超えます` : `パレットの画像の大きさが ${Ke} ピクセルを超えるか、画像を読み込めません`), this.kind = e, this.name = "PaletteLimitError";
	}
};
function ut() {
	let e = document.createElement("canvas");
	e.width = G.width, e.height = G.height;
	let t = e.getContext("2d");
	if (t) for (let e of Xe()) t.fillStyle = e.color, t.fillRect(e.x, e.y, e.width, e.height);
	return e;
}
async function dt(e) {
	try {
		if (it(new Uint8Array(await e.slice(0, 33).arrayBuffer()))) return null;
		let t = await createImageBitmap(e);
		return q(t.width, t.height) ? (t.close(), null) : t;
	} catch {
		return null;
	}
}
function X(e) {
	typeof ImageBitmap < "u" && e instanceof ImageBitmap && e.close();
}
function ft(e) {
	for (;;) {
		let t = $e((e) => crypto.getRandomValues(e));
		if (!e.has(t)) return t;
	}
}
var pt = class {
	#e;
	#t = !1;
	#n = 0;
	#r = !1;
	#i = [];
	#a = !1;
	#o = /* @__PURE__ */ new Set();
	#s;
	#c = Promise.resolve();
	#l = ut();
	#u = {};
	#d = /* @__PURE__ */ new WeakMap();
	constructor(e) {
		this.#s = e, this.#e = [this.#p(R)];
	}
	get items() {
		return this.#e;
	}
	get unreadable() {
		return this.#t;
	}
	get loading() {
		return this.#r;
	}
	get editable() {
		return !this.#r && !this.#t;
	}
	find(e) {
		return this.#e.find((t) => t.id === e);
	}
	subscribe(e) {
		return this.#o.add(e), () => this.#o.delete(e);
	}
	standardBlob() {
		return new Promise((e, t) => {
			this.#l.toBlob((n) => n ? e(n) : t(/* @__PURE__ */ Error("標準パレットの画像を作れません")), "image/png");
		});
	}
	async blobOf(e) {
		if (!e.image) return null;
		if (!e.data) return this.standardBlob();
		if (e.data.kind === "blob") return e.data.blob;
		let t = W(e.data.value);
		return t ? new Blob([t.bytes], { type: t.mime }) : null;
	}
	async load(e) {
		let t = ++this.#n;
		this.#r = !0, this.#_();
		let n = () => t === this.#n && !this.#a, r = (e, t) => (n() && (this.#g([this.#p(R)]), this.#u = {}, this.#t = !0), Error(`ライブラリを読み込めません: ${e}`, { cause: t }));
		try {
			let t, i = {};
			if (e.kind === "blob") {
				if (e.blob.size > 16777216) throw r(`ライブラリの大きさが ${z} バイトを超えています`);
				let n = await e.blob.arrayBuffer(), a;
				try {
					a = new TextDecoder("utf-8", { fatal: !0 }).decode(n);
				} catch (e) {
					throw r("UTF-8 として解釈できません", e);
				}
				let o;
				try {
					({palettes: o, extras: i} = He(a));
				} catch (e) {
					throw r(e instanceof Error ? e.message : String(e), e);
				}
				t = o.map((e) => ({
					id: e.id,
					standard: e.standard,
					name: e.name,
					data: e.image === null ? null : {
						kind: "string",
						value: e.image
					}
				}));
			} else {
				let n = /* @__PURE__ */ new Set([R]), r = e.items.map(() => {
					let e = ft(n);
					return n.add(e), e;
				}), i = await Promise.all(e.items.map((e) => e.image instanceof Blob ? Promise.resolve({
					kind: "blob",
					blob: e.image
				}) : this.#m(e.image)));
				t = [{
					id: R,
					standard: !0,
					name: null,
					data: null
				}, ...e.items.map((e, t) => ({
					id: r[t],
					standard: !1,
					name: e.name,
					data: i[t]
				}))];
			}
			if (!await this.#b(t, i)) throw r(`書き出すと、ライブラリの大きさが ${z} バイトを超えます`);
			let a = await Promise.all(t.map((e) => this.#h(e)));
			if (!n()) {
				for (let e of a) e.image !== this.#l && X(e.image);
				return;
			}
			this.#g(a), this.#u = i, this.#t = !1;
		} catch (e) {
			if (n()) throw e;
		} finally {
			n() && (this.#r = !1, this.#_(), this.#f());
		}
	}
	async save(e, t, n, r) {
		let i = n === void 0 ? null : {
			image: n ? await dt(n) : this.#l,
			data: n ? {
				kind: "blob",
				blob: n
			} : null
		};
		if (i && !i.image) throw new Y("image");
		let a = () => {
			i && i.image !== this.#l && X(i.image);
		}, o = null;
		for (;;) {
			if (this.#r && !this.#a) {
				await new Promise((e) => this.#i.push(e));
				continue;
			}
			if (this.#a || r?.aborted || this.#t) return a(), null;
			let n = this.#e, s, c = null;
			if (e === null) {
				if (n.length >= 32) throw a(), new Y("count");
				let e = new Set(n.map((e) => e.id));
				(o === null || e.has(o)) && (o = ft(e));
				let r = {
					id: o,
					standard: !1,
					name: t,
					data: i?.data ?? null,
					image: i?.image ?? null
				};
				s = [...n, r];
			} else {
				if (c = n.find((t) => t.id === e) ?? null, !c) return a(), null;
				let r = c, o = {
					...r,
					name: r.standard ? null : t,
					...i ?? {}
				};
				s = n.map((e) => e === r ? o : e);
			}
			let l = this.#u, u = await this.#y(s, l);
			if (!(this.#e !== n || this.#u !== l || this.#r)) {
				if (this.#a || r?.aborted) return a(), null;
				if (U(u) > 16777216) throw a(), new Y("size");
				return this.#e = s, c && i && c.image !== this.#l && X(c.image), this.#v(u), e ?? o;
			}
		}
	}
	remove(e) {
		let t = this.find(e);
		t && !t.standard && (this.#e = this.#e.filter((e) => e !== t), t.image !== this.#l && X(t.image), this.#v());
	}
	destroy() {
		this.#a = !0, this.#o.clear(), this.#f();
		for (let e of this.#e) e.image !== this.#l && X(e.image);
	}
	#f() {
		let e = this.#i;
		this.#i = [];
		for (let t of e) t();
	}
	#p(e) {
		return {
			id: e,
			standard: !0,
			name: null,
			data: null,
			image: this.#l
		};
	}
	async #m(e) {
		try {
			let t = await fetch(e);
			if (t.ok) return {
				kind: "blob",
				blob: await t.blob()
			};
		} catch {}
		return {
			kind: "string",
			value: e
		};
	}
	async #h(e) {
		let { id: t, standard: n, name: r, data: i } = e;
		if (!i) return {
			id: t,
			standard: n,
			name: r,
			data: i,
			image: this.#l
		};
		let a = null;
		if (i.kind === "blob") a = i.blob;
		else {
			let e = W(i.value);
			e && (a = new Blob([e.bytes], { type: e.mime }));
		}
		return {
			id: t,
			standard: n,
			name: r,
			data: i,
			image: a ? await dt(a) : null
		};
	}
	#g(e) {
		for (let t of this.#e) t.image !== this.#l && !e.some((e) => e.image === t.image) && X(t.image);
		this.#e = e;
	}
	#_() {
		for (let e of [...this.#o]) e();
	}
	#v(e) {
		this.#_();
		let t = this.#e, n = this.#u, r = this.#n;
		this.#c = this.#c.then(async () => {
			if (r !== this.#n) return;
			let i = e ?? await this.#y(t, n);
			this.#a || r !== this.#n || this.#s(new Blob([i], { type: "application/json" }));
		}).catch((e) => reportError(e));
	}
	async #y(e, t) {
		return Ue(await Promise.all(e.map((e) => this.#x(e))), t);
	}
	async #b(e, t) {
		return e.reduce((e, t) => e + (t.data?.kind === "blob" ? t.data.blob.size : 0), 0) > 16777216 ? !1 : U(await this.#y(e, t)) <= z;
	}
	async #x(e) {
		let t = null;
		return e.data?.kind === "string" && (t = e.data.value), e.data?.kind === "blob" && (t = await this.#S(e.data.blob)), {
			id: e.id,
			standard: e.standard,
			name: e.name,
			image: t
		};
	}
	#S(e) {
		let t = this.#d.get(e);
		return t || (t = e.arrayBuffer().then((t) => We(new Uint8Array(t), e.type || "application/octet-stream")), this.#d.set(e, t)), t;
	}
};
// src/editor/PaletteEditDialog.ts
function mt(e) {
	let t = e.querySelectorAll("button, input, select, textarea, [tabindex]");
	for (let e = t.length - 1; e >= 0; e--) {
		let n = t[e];
		if (!(n.tabIndex < 0 || n.disabled) && !(n instanceof HTMLInputElement && n.type === "radio" && !n.checked) && !(n.getClientRects().length === 0 || n.closest("[inert]"))) return n;
	}
	return null;
}
var ht = class {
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
	#d;
	#f = null;
	#p = null;
	#m = !1;
	#h = !1;
	#g = !1;
	#_ = !1;
	#v = !1;
	#y = !1;
	#b = 0;
	#x = null;
	#S = null;
	#C;
	#w = null;
	#T = !1;
	#E = null;
	constructor(e) {
		this.ctx = e;
		let t = (t, n, r) => F(e.signal, t, n, r), n = (e) => A("button", {
			type: "button",
			class: `btn ${e}`
		});
		this.#e = A("h2", { id: "palette-dialog-heading" }), this.#n = A("span", { class: "field-label" }), this.#t = A("input", {
			type: "text",
			autocomplete: "off",
			spellcheck: "false"
		}), this.#r = n(""), this.#i = n("danger"), this.#a = n(""), this.#o = n("primary"), this.#c = A("p"), this.#l = n("primary"), this.#u = n(""), this.#s = A("div", {
			class: "palette-confirm",
			role: "alertdialog",
			hidden: !0
		}, [this.#c, A("div", { class: "palette-confirm-buttons" }, [this.#u, this.#l])]), this.#d = A("div", { class: "palette-stage" }), this.#C = A("p", {
			class: "dialog-error",
			role: "alert",
			hidden: !0
		});
		let r = (e) => {
			let n = A("span", {
				class: "focus-guard",
				tabindex: 0
			});
			return t(n, "focus", () => (e ? this.#D() : this.#O())?.focus()), n;
		};
		this.el = A("div", {
			class: "palette-dialog",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "palette-dialog-heading",
			hidden: !0
		}, [
			r(!1),
			A("div", { class: "palette-dialog-header" }, [
				this.#e,
				A("label", { class: "field palette-name" }, [this.#n, this.#t]),
				A("div", { class: "palette-dialog-buttons" }, [
					this.#r,
					this.#i,
					this.#a,
					this.#o
				]),
				this.#C
			]),
			this.#s,
			this.#d,
			r(!0)
		]), t(this.#o, "click", () => void this.#P()), t(this.#a, "click", () => this.cancel()), t(this.#r, "click", () => this.#L({ key: "confirmResetPalette" }, "resetPalette", () => void this.#F())), t(this.#i, "click", () => this.#L({
			key: "confirmDeletePalette",
			params: { name: this.#f?.name ?? "" }
		}, "delete", () => this.#I())), t(this.#u, "click", () => this.#z()), t(this.el, "keydown", (e) => {
			e.key !== "Escape" || e.isComposing || e.defaultPrevented || (e.preventDefault(), this.cancel());
		});
	}
	get isOpen() {
		return this.#f !== null;
	}
	open(e, t) {
		if (this.isOpen) return;
		let { t: n, store: r } = this.ctx, i = ++this.#b, a = e.standard ? n("standardPalette") : e.name ?? "", o = t === "new";
		this.#f = {
			id: o ? null : e.id,
			standard: !o && e.standard,
			name: o ? n("paletteCopyName", { name: a }) : a
		}, this.#m = !1, this.#h = !1, this.#g = !1, this.#v = !1, this.#y = !1, this.#_ = !1, this.#w = null, this.#T = !1, this.#V(), this.#t.value = this.#f.name, this.#t.disabled = this.#f.standard, this.#i.hidden = o || this.#f.standard, this.#z(), this.el.hidden = !1, this.ctx.setInert(!0), this.#B();
		let s = e.image ? {
			width: e.image.width,
			height: e.image.height
		} : {
			width: 1,
			height: 1
		}, c = this.ctx.createNested(this.#d, s);
		this.#p = c;
		let l = c.getPaint79(), u = this.ctx.paint79;
		l.setColor(u.getColor()), l.setLineWidth(u.getLineWidth()), l.setTool("pen");
		let d = () => {
			this.#h = !1, this.#_ || (this.#m = !0, this.#g = !1);
		}, f = () => this.#h = !0;
		l.on("change", d), l.on("strokeend", f), this.#x = () => {
			try {
				l.off("change", d), l.off("strokeend", f);
			} catch {}
		}, (this.#f.standard ? this.#a : this.#t).focus(), this.#A(i, r.blobOf(e));
	}
	cancel() {
		this.isOpen && (this.#s.hidden ? (this.#j(), this.#M() ? this.#L({ key: "confirmDiscard" }, "discard", () => this.#W(null), "keepEditing") : this.#W(null)) : this.#z());
	}
	sync() {
		let e = this.#f;
		if (!e) return;
		let { store: t } = this.ctx, n = e.id === null ? null : t.find(e.id);
		t.unreadable || e.id !== null && n?.standard !== e.standard ? this.#W(null) : this.#B();
	}
	applyLocale() {
		let e = this.ctx.t;
		this.#e.textContent = e("editPaletteHeading"), this.#n.textContent = e("paletteName"), this.#r.textContent = e("resetPalette"), this.#i.textContent = e("delete"), this.#a.textContent = e("cancel"), this.#o.textContent = e("save"), this.#f?.standard && (this.#t.value = e("standardPalette")), this.#V(), this.#R(), this.#p?.setLocale(this.ctx.locale());
	}
	applyColorScheme() {
		this.#p?.setColorScheme(this.ctx.colorScheme());
	}
	destroy() {
		this.#b++, this.#H(), this.#U(), this.#f = null;
	}
	#D() {
		return this.#k()[0] ?? null;
	}
	#O() {
		let e = this.#k();
		return e[e.length - 1] ?? null;
	}
	#k() {
		let e = (this.#s.hidden ? [
			this.#t,
			this.#r,
			this.#i,
			this.#a,
			this.#o
		] : [this.#u, this.#l]).filter((e) => !e.disabled && e.getClientRects().length > 0), t = this.#d.firstElementChild, n = t?.shadowRoot ? mt(t.shadowRoot) : null;
		return this.#s.hidden && n && e.push(n), e;
	}
	async #A(e, t) {
		let n = this.#p;
		if (n) {
			this.#v = !0, this.#B();
			try {
				let r = await t;
				if (e !== this.#b || !r) return;
				this.#_ = !0;
				try {
					await n.getPaint79().open(r);
				} finally {
					e === this.#b && (this.#_ = !1);
				}
			} catch {
				e === this.#b && (this.#T = !0, this.#V());
			} finally {
				e === this.#b && (this.#v = !1, this.#B());
			}
		}
	}
	#j() {
		this.#h && this.#p && (this.#h = !1, this.#p.getPaint79().exportPNG().catch(() => {}));
	}
	#M() {
		let e = this.#f;
		return e ? this.#m || !e.standard && this.#N() !== e.name : !1;
	}
	#N() {
		let e = this.#t.value.trim();
		return e === "" ? this.#f?.name ?? "" : e;
	}
	async #P() {
		let e = this.#f, t = this.#p;
		if (!e || !t || this.#v || this.#T || !this.ctx.store.editable) return;
		let n = this.#b, r = e.standard ? null : this.#N();
		if (this.#w = null, this.#V(), this.#j(), e.id !== null && !this.#M()) this.#W(e.id);
		else {
			this.#v = !0, this.#y = !0, this.#B();
			try {
				let i = e.id !== null && !this.#m ? void 0 : e.standard && this.#g ? null : await t.getPaint79().exportPNG();
				if (n !== this.#b) return;
				let a;
				try {
					this.#S = new AbortController(), a = await this.ctx.store.save(e.id, r, i, this.#S.signal);
				} catch (e) {
					if (!(e instanceof Y)) throw e;
					n === this.#b && (this.#w = e.kind, this.#V());
					return;
				}
				if (n !== this.#b) return;
				this.#W(a);
			} finally {
				n === this.#b && (this.#v = !1, this.#y = !1, this.#B());
			}
		}
	}
	async #F() {
		let e = this.#p;
		if (!e || this.#v) return;
		let t = this.#b;
		this.#v = !0, this.#B();
		try {
			let n = await this.ctx.store.standardBlob();
			if (t !== this.#b) return;
			this.#_ = !0;
			try {
				let t = e.getPaint79();
				t.setBackground(null), await t.open(n);
			} finally {
				t === this.#b && (this.#_ = !1);
			}
			if (t !== this.#b) return;
			this.#m = !0, this.#g = !0, this.#T = !1, this.#V();
		} catch (e) {
			t === this.#b && reportError(e);
		} finally {
			t === this.#b && (this.#v = !1, this.#B(), this.#r.focus());
		}
	}
	#I() {
		let e = this.#f;
		e?.id && !e.standard && this.ctx.store.editable && (this.ctx.store.remove(e.id), this.#W(this.ctx.store.items[0]?.id ?? null));
	}
	#L(e, t, n, r = "cancel") {
		this.#E = {
			text: e,
			ok: t,
			cancel: r
		}, this.#R(), this.#s.hidden = !1, this.#l.onclick = () => {
			this.#z(), n();
		}, this.#u.focus();
	}
	#R() {
		let e = this.#E;
		if (!e) return;
		let t = this.ctx.t;
		this.#c.textContent = t(e.text.key, e.text.params), this.#l.textContent = t(e.ok), this.#u.textContent = t(e.cancel);
	}
	#z() {
		let e = !this.#s.hidden;
		this.#s.hidden = !0, this.#E = null, this.#l.onclick = null, e && this.isOpen && this.#a.focus();
	}
	#B() {
		this.#t.disabled = !!this.#f?.standard || this.#y, this.#d.inert = this.#v;
		let e = this.ctx.store.editable && !this.#v;
		this.#o.disabled = !e || this.#T, this.#i.disabled = !e, this.#r.disabled = this.#v;
	}
	#V() {
		let e = this.#w;
		this.#C.hidden = e === null && !this.#T, this.#C.textContent = e === null && this.#T ? this.ctx.t("paletteImageNotEditable") : e === "count" ? this.ctx.t("paletteLimit", { max: "32" }) : e === "size" ? this.ctx.t("paletteSetTooLarge") : e === "image" ? this.ctx.t("paletteImageTooLarge", { max: String(Ke) }) : "";
	}
	#H() {
		this.#S?.abort(), this.#S = null;
	}
	#U() {
		this.#x?.(), this.#x = null, this.#p?.destroy(), this.#p = null;
	}
	#W(e) {
		this.#f && (this.#b++, this.#H(), this.#f = null, this.#z(), this.#U(), this.el.hidden = !0, this.ctx.setInert(!1), this.ctx.closed(e));
	}
}, Z = (e) => Math.round(e).toString(16).padStart(2, "0");
function gt(e) {
	if ((e[3] ?? 0) === 0) return null;
	let t = e[0] ?? 0, n = e[1] ?? 0, r = e[2] ?? 0;
	return `#${Z(t)}${Z(n)}${Z(r)}`;
}
// src/editor/PalettePopover.ts
var _t = 320, vt = 240, yt = class {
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
	#d;
	#f;
	#p;
	#m;
	#h;
	#g;
	#_ = null;
	#v = null;
	#y = null;
	#b = null;
	constructor(e) {
		this.ctx = e;
		let t = (t, n, r) => F(e.signal, t, n, r);
		this.#e = A("select"), this.#t = A("label", { class: "field palette-select" }, [A("span", { class: "field-label" }), this.#e]), this.#n = A("p", {
			class: "palette-status",
			role: "status"
		}), this.#r = A("canvas", {
			class: "palette-image",
			role: "img"
		}), this.#i = this.#r.getContext("2d", { willReadFrequently: !0 }), this.#a = A("p", { class: "palette-image-error" }), this.#o = A("span", {
			class: "swatch",
			role: "img"
		}), this.#s = A("input", {
			type: "text",
			class: "color-code",
			autocomplete: "off",
			autocapitalize: "off",
			spellcheck: "false",
			inputmode: "text",
			"aria-describedby": "palette-color-error"
		}), this.#c = A("p", {
			id: "palette-color-error",
			class: "dialog-error",
			hidden: !0
		});
		let n = (e) => A("button", {
			type: "button",
			class: `btn ${e}`
		});
		this.#u = n("palette-edit"), this.#d = n("palette-new"), this.#f = n("palette-delete danger"), this.#l = A("div", { class: "palette-actions" }, [
			this.#u,
			this.#d,
			this.#f
		]), this.#m = A("p"), this.#h = n("danger"), this.#g = n(""), this.#p = A("div", {
			class: "palette-confirm",
			role: "alertdialog",
			hidden: !0
		}, [this.#m, A("div", { class: "palette-confirm-buttons" }, [this.#g, this.#h])]), this.el = A("div", {
			class: "popup palette",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [
			this.#t,
			this.#n,
			A("div", { class: "palette-frame" }, [this.#r, this.#a]),
			A("div", { class: "palette-code" }, [this.#o, A("label", { class: "field" }, [A("span", { class: "field-label code-label" }), this.#s])]),
			this.#c,
			this.#l,
			this.#p
		]), e.nested && (this.#l.hidden = !0), t(this.#e, "change", () => {
			this.#_ = this.#e.value, this.render();
		}), t(this.#r, "pointerdown", (e) => this.#C(e)), t(this.#r, "pointermove", (e) => this.#w(e)), t(this.#r, "pointerup", (e) => this.#T(e)), t(this.#r, "lostpointercapture", (e) => this.#T(e)), t(this.#r, "pointercancel", (e) => this.#E(e)), t(this.#s, "keydown", (t) => {
			t.key !== "Enter" || t.isComposing || (t.preventDefault(), this.#O() && e.popups.close());
		}), t(this.#s, "change", () => this.#O()), t(this.#s, "input", () => this.#k(!1)), t(this.#s, "blur", () => {
			this.#c.hidden && this.renderColor();
		}), t(this.#u, "click", () => this.#A("edit")), t(this.#d, "click", () => this.#A("new")), t(this.#f, "click", () => this.#j()), t(this.#g, "click", () => this.#M()), t(this.el, "keydown", (t) => {
			t.key !== "Escape" || t.isComposing || (t.preventDefault(), t.stopPropagation(), this.#p.hidden ? e.popups.close() : (this.#M(), this.#f.focus()));
		});
	}
	get selected() {
		return this.#_;
	}
	select(e) {
		this.#_ = e, this.render();
	}
	isOpen() {
		return this.ctx.popups.isOpen(this.el);
	}
	toggle(e) {
		this.ctx.popups.toggle(this.el, e, {
			focus: this.#s,
			onClose: () => {
				this.#b = null, this.#M(), this.#k(!1);
			}
		}), this.isOpen() && (this.renderColor(!0), this.render(), this.ctx.popups.reposition());
	}
	applyLocale() {
		let e = this.ctx.t;
		this.el.setAttribute("aria-label", e("palette")), this.#t.querySelector(".field-label").textContent = e("palette"), this.el.querySelector(".code-label").textContent = e("colorCode"), this.#o.setAttribute("aria-label", e("currentColor")), this.#c.textContent = e("invalidColorCode"), this.#u.textContent = e("editPalette"), this.#d.textContent = e("newPalette"), this.#f.textContent = e("delete"), this.#g.textContent = e("cancel"), this.#h.textContent = e("delete"), this.#N(), this.render();
	}
	name(e) {
		return e.standard ? this.ctx.t("standardPalette") : e.name ?? "";
	}
	render() {
		let { store: e, t, nested: n } = this.ctx, r = e.items;
		this.#_ = rt(this.#_, r.map((e) => e.id));
		let i = e.find(this.#_);
		this.#e.replaceChildren(...r.map((e) => A("option", { value: e.id }, [this.name(e)]))), this.#e.value = i.id, this.#t.hidden = r.length < 2;
		let a = r.length >= 32, o = e.unreadable ? t("paletteSetError") : e.loading ? t("loading") : a && !n ? t("paletteLimit", { max: "32" }) : "";
		this.#n.textContent = o, this.#n.hidden = o === "", this.#r.setAttribute("aria-label", this.name(i)), this.#r.hidden = !i.image, this.#a.hidden = !!i.image, this.#a.textContent = i.image ? "" : t("paletteImageError"), i.image && this.#x(i.image);
		let s = !n && e.editable;
		this.#u.disabled = !s || !i.image, this.#d.disabled = !s || !i.image || a, this.#f.hidden = n || !!i.image || i.standard, this.#f.disabled = !s, !this.#f.hidden && this.#f.disabled && this.#M();
	}
	renderColor(e = !1) {
		let t = this.ctx.hex(this.ctx.paint79.getColor());
		this.#o.style.background = t;
		let n = this.el.getRootNode();
		(e || n.activeElement !== this.#s) && (this.#s.value = t, this.#k(!1));
	}
	#x(e) {
		let t = this.#r;
		this.#y !== e && (this.#y = e, t.width = e.width, t.height = e.height, this.#i?.clearRect(0, 0, t.width, t.height), this.#i?.drawImage(e, 0, 0));
		let n = this.ctx.popups.bounds(), r = Math.max(1, Math.min(_t, n.width - 40)), i = Math.max(1, Math.min(vt, n.height * .45)), a = Math.min(r / e.width, i / e.height);
		t.style.width = `${e.width * a}px`, t.style.height = `${e.height * a}px`, t.style.imageRendering = a > 1 ? "pixelated" : "";
	}
	#S(e) {
		let t = this.#r, n = t.getBoundingClientRect(), r = Ze({
			x: e.clientX,
			y: e.clientY
		}, {
			left: n.left,
			top: n.top,
			width: n.width,
			height: n.height
		}, {
			width: t.width,
			height: t.height
		});
		if (!r || !this.#i) return;
		let i = gt(this.#i.getImageData(r.x, r.y, 1, 1).data);
		i && this.ctx.paint79.setColor(i);
	}
	#C(e) {
		if (this.#b) this.#b.id === e.pointerId && this.#D();
		else if (e.pointerType !== "mouse" || e.button === 0) {
			this.el.getRootNode().activeElement === this.#s && this.#s.blur(), e.preventDefault();
			try {
				this.#r.setPointerCapture(e.pointerId);
			} catch {}
			this.#b = {
				id: e.pointerId,
				prev: this.ctx.paint79.getColor()
			}, this.#S(e);
		}
	}
	#w(e) {
		this.#b?.id === e.pointerId && (e.pointerType === "mouse" && e.buttons === 0 ? this.#D() : this.#S(e));
	}
	#T(e) {
		this.#b?.id === e.pointerId && this.#D();
	}
	#E(e) {
		let t = this.#b;
		t?.id === e.pointerId && (this.#b = null, this.ctx.paint79.setColor(t.prev));
	}
	#D() {
		this.#b = null, this.ctx.popups.close();
	}
	#O() {
		let e = Qe(this.#s.value);
		return e ? (this.ctx.paint79.setColor(e), this.#s.value = e, this.#k(!1), !0) : (this.#k(!0), !1);
	}
	#k(e) {
		this.#c.hidden = !e, e ? this.#s.setAttribute("aria-invalid", "true") : this.#s.removeAttribute("aria-invalid");
	}
	#A(e) {
		let t = this.ctx.store.find(this.#_);
		t?.image && this.ctx.store.editable && (this.ctx.popups.close({ restoreFocus: !1 }), this.ctx.edit(t, e));
	}
	#j() {
		let e = this.ctx.store.find(this.#_);
		e && !e.standard && (this.#v = e.id, this.#N(), this.#p.hidden = !1, this.#h.onclick = () => {
			this.#M(), this.ctx.store.editable && (this.ctx.store.remove(e.id), this.#f.focus(), this.render(), this.#f.hidden && this.#s.focus());
		}, this.#g.focus());
	}
	#M() {
		this.#p.hidden = !0, this.#h.onclick = null, this.#v = null;
	}
	#N() {
		let e = this.ctx.store.find(this.#v);
		e && (this.#m.textContent = this.ctx.t("confirmDeletePalette", { name: this.name(e) }));
	}
}, bt = class {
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
	bounds() {
		return {
			width: this.root.clientWidth,
			height: this.root.clientHeight
		};
	}
	reposition() {
		let e = this.#e;
		e && e.anchored !== !1 && this.#r(e.el, e.trigger);
	}
	#r(e, t) {
		let n = this.root.getBoundingClientRect(), r = t.getBoundingClientRect(), i = getComputedStyle(this.root).direction === "rtl", a = r.bottom - n.top + 4;
		e.style.top = `${a}px`, e.style.maxHeight = `${Math.max(0, n.height - a - 4)}px`, e.style.left = "0px";
		let o = e.offsetWidth, s = i ? r.right - n.left - o : r.left - n.left;
		e.style.left = `${Math.max(4, Math.min(s, n.width - o - 4))}px`;
	}
}, xt = "\n/* ホスト要素には、利用者のページの CSS(#container > * 等)も当たる。通常の宣言では外側の CSS が\n   優先されるが、!important の宣言は Shadow DOM の内側が優先されるため、すべて !important にする */\n:host {\n  all: initial !important;\n  display: block !important;\n  width: 100% !important;\n  height: 100% !important;\n  /* 各言語の文字を、利用者のページと同じ書体で表示するため、書体だけは container から継承する */\n  font-family: inherit !important;\n}\n\n.root {\n  --bg: #f3f3f5;\n  --surface: #ffffff;\n  --text: #1f1f24;\n  --muted: #5f6068;\n  --border: #d0d0d7;\n  --accent: #2563eb;\n  --accent-text: #ffffff;\n  --danger: #c62828;\n  --selected: #dbe6fd;\n  --hover: rgba(0, 0, 0, 0.06);\n  --area: #e2e2e7;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.18);\n  /* 透明部分の市松模様の色。--checker-a が左上のマス */\n  --checker-a: #ffffff;\n  --checker-b: #cccccc;\n  color-scheme: light;\n  container-type: size;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  box-sizing: border-box;\n  color: var(--text);\n  background: var(--bg);\n  font-size: 14px;\n  line-height: 1.4;\n  -webkit-tap-highlight-color: transparent;\n}\n\n.root[data-scheme='dark'] {\n  --bg: #1e1f24;\n  --surface: #2a2b31;\n  --text: #ececf1;\n  --muted: #a3a4ad;\n  --border: #44454e;\n  --accent: #7aa2ff;\n  --accent-text: #10131a;\n  --danger: #ff8a80;\n  --selected: #2c3a5e;\n  --hover: rgba(255, 255, 255, 0.08);\n  --area: #141518;\n  --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n  --checker-a: #555555;\n  --checker-b: #3d3d3d;\n  color-scheme: dark;\n}\n\n@media (prefers-color-scheme: dark) {\n  .root[data-scheme='auto'] {\n    --bg: #1e1f24;\n    --surface: #2a2b31;\n    --text: #ececf1;\n    --muted: #a3a4ad;\n    --border: #44454e;\n    --accent: #7aa2ff;\n    --accent-text: #10131a;\n    --danger: #ff8a80;\n    --selected: #2c3a5e;\n    --hover: rgba(255, 255, 255, 0.08);\n    --area: #141518;\n    --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);\n    --checker-a: #555555;\n    --checker-b: #3d3d3d;\n    color-scheme: dark;\n  }\n}\n\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}\n\n/* ペンで描く手のひらが UI に触れたまま止まると、iOS はそれを長押しとして扱って選択を始め、\n   その後のペンの入力が描画に届かなくなるため、選択と長押しのメニューを抑止する\n   (docs/specs/editor.md の「選択の抑止」)。WebKit では user-select と -webkit-user-select が別に扱われ、\n   古い Safari は接頭辞付きにしか対応していないため、両方を指定する */\n.root,\n.root * {\n  -webkit-user-select: none;\n  user-select: none;\n  -webkit-touch-callout: none;\n}\n\n/* 文字を入力する欄では、入力した文字を選択・編集できるようにする。iOS では、選択を抑止した欄に\n   文字を入力できなくなることもある */\n.root input[type='number'],\n.root input[type='text'] {\n  -webkit-user-select: text;\n  user-select: text;\n  -webkit-touch-callout: default;\n}\n\nbutton,\ninput,\nselect {\n  font: inherit;\n  color: inherit;\n}\n\n[hidden] {\n  display: none !important;\n}\n\n.editor {\n  position: absolute;\n  inset: 0;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-rows: auto minmax(0, 1fr);\n  grid-template-areas:\n    'toolbar toolbar'\n    'area panel';\n}\n\n/* ---- ツールバー ---- */\n\n.toolbar {\n  grid-area: toolbar;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  min-height: 52px;\n  padding: 4px;\n  overflow-x: auto;\n  background: var(--surface);\n  border-block-end: 1px solid var(--border);\n}\n\n.toolbar .separator {\n  width: 1px;\n  height: 28px;\n  margin-inline: 4px;\n  background: var(--border);\n  flex: none;\n}\n\n.btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0 10px;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  cursor: pointer;\n  flex: none;\n}\n\n.btn.icon-only {\n  padding: 0;\n}\n\n.btn:hover:not(:disabled) {\n  background: var(--hover);\n}\n\n.btn:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.btn[aria-pressed='true'],\n.btn[aria-expanded='true'] {\n  background: var(--selected);\n  color: var(--accent);\n}\n\n.btn svg {\n  width: 22px;\n  height: 22px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n  flex: none;\n}\n\n:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 1px;\n}\n\n.color .swatch {\n  width: 30px;\n  height: 30px;\n  border: 1px solid var(--border);\n  border-radius: 50%;\n}\n\n.width-value {\n  min-width: 2ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.zoom-value {\n  min-width: 5ch;\n  font-variant-numeric: tabular-nums;\n}\n\n.compact-only {\n  display: none !important;\n}\n\n/* ---- 描画エリア ---- */\n\n.area {\n  grid-area: area;\n  position: relative;\n  overflow: hidden;\n  background: var(--area);\n  touch-action: none;\n}\n\n/* 選択ツールと移動のカーソル。:where() で詳細度を下げ、表示位置を移動する操作の手の形を優先する */\n.area:where([data-tool='marquee'], [data-tool='lasso']) canvas {\n  cursor: crosshair;\n}\n\n.area:where([data-tool='move']) canvas {\n  cursor: move;\n}\n\n.area[data-hand],\n.area[data-hand] * {\n  cursor: grab;\n}\n\n.area[data-panning],\n.area[data-panning] * {\n  cursor: grabbing;\n}\n\n.area:focus-visible {\n  outline-offset: -2px;\n}\n\n.stage {\n  position: absolute;\n  top: 0;\n  left: 0;\n  transform-origin: 0 0;\n  /* 透明部分を余白と区別するための市松模様。canvas に描かず、canvas の後ろに CSS で敷くことで、\n     完成イメージ・書き出す画像・スポイトで読み取る色に含まれないようにする。\n     .stage は scale() で拡縮されるため、大きさを表示倍率(--zoom)で割り、画面上のマスの大きさを\n     表示倍率によらず一定にする(拡大したときにマスが大きくなりすぎないようにするため) */\n  background: repeating-conic-gradient(var(--checker-b) 0 25%, var(--checker-a) 0 50%) 0 0 /\n    calc(16px / var(--zoom, 1)) calc(16px / var(--zoom, 1));\n  /* 枠線は、表示倍率(--zoom。scale() で拡縮される)によらず 1 CSS ピクセルにする */\n  box-shadow: 0 0 0 calc(1px / var(--zoom, 1)) var(--border);\n  /* キャンバスの内容は、右から左の言語でも反転しない */\n  direction: ltr;\n}\n\n/* ---- レイヤーパネル ---- */\n\n.panel {\n  grid-area: panel;\n  display: flex;\n  flex-direction: column;\n  width: 280px;\n  min-height: 0;\n  /* 高さが足りない場合は、一覧を最小の高さまで縮めた上で、パネル全体をスクロールする。\n     下部の操作(不透明度・合成モード等)が、エディタの範囲の外で切れないようにするため */\n  overflow-y: auto;\n  background: var(--surface);\n  border-inline-start: 1px solid var(--border);\n}\n\n.panel-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 44px;\n  padding: 0 4px 0 12px;\n  padding-inline: 12px 4px;\n  border-block-end: 1px solid var(--border);\n}\n\n.panel-header h2 {\n  margin: 0;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.layer-list {\n  flex: 1 1 auto;\n  min-height: 88px;\n  margin: 0;\n  padding: 4px;\n  overflow-y: auto;\n  list-style: none;\n}\n\n.layer {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  border-radius: 8px;\n}\n\n.layer[data-active] {\n  background: var(--selected);\n}\n\n.layer .visible {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  flex: none;\n}\n\n.layer .visible input {\n  width: 18px;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.layer .select {\n  flex: 1 1 auto;\n  min-width: 0;\n  justify-content: flex-start;\n  padding-inline: 4px;\n  text-align: start;\n}\n\n.layer .select span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.layer .locked {\n  display: inline-flex;\n  width: 28px;\n  justify-content: center;\n  color: var(--muted);\n  flex: none;\n}\n\n.layer .locked svg {\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n}\n\n.layer-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 2px;\n  padding: 4px;\n  border-block-start: 1px solid var(--border);\n}\n\n.layer-props {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.field {\n  display: grid;\n  gap: 4px;\n}\n\n.field-label {\n  display: flex;\n  justify-content: space-between;\n  color: var(--muted);\n}\n\n.field input[type='range'] {\n  width: 100%;\n  min-height: 44px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.field select {\n  /* Safari は標準の見た目の select に min-height を適用しないため、標準の見た目を使わない */\n  appearance: none;\n  -webkit-appearance: none;\n  min-height: 44px;\n  padding-block: 0;\n  padding-inline: 8px 28px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background-color: var(--surface);\n  /* 開閉を示す矢印 */\n  background-image:\n    linear-gradient(45deg, transparent 50%, currentColor 50%),\n    linear-gradient(135deg, currentColor 50%, transparent 50%);\n  background-position:\n    calc(100% - 16px) 50%,\n    calc(100% - 11px) 50%;\n  background-size: 5px 5px;\n  background-repeat: no-repeat;\n}\n\n.root[dir='rtl'] .field select {\n  background-position:\n    11px 50%,\n    16px 50%;\n}\n\n.rename-form {\n  display: grid;\n  gap: 8px;\n  padding: 8px 12px;\n  border-block-start: 1px solid var(--border);\n}\n\n.rename-form input {\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n}\n\n.rename-buttons {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n\n.rename-buttons .btn {\n  border: 1px solid var(--border);\n}\n\n.rename-buttons .btn.primary {\n  border-color: var(--accent);\n  background: var(--accent);\n  color: var(--accent-text);\n}\n\n/* ---- ポップオーバー・メニュー ---- */\n\n.popup {\n  position: absolute;\n  z-index: 20;\n  min-width: 200px;\n  padding: 8px;\n  border: 1px solid var(--border);\n  border-radius: 10px;\n  background: var(--surface);\n  box-shadow: var(--shadow);\n}\n\n.menu {\n  min-width: 160px;\n  padding: 4px;\n  /* 項目が多く、エディタの下端まで(PopupController が max-height を設定する)に収まらない場合に、\n     スクロールして最後の項目まで操作できるようにする */\n  overflow-y: auto;\n}\n\n.menu .btn {\n  width: 100%;\n  justify-content: flex-start;\n}\n\n/* 項目を縦に並べ、幅を最も長い項目に合わせる(左端のトリガーから開いても、横いっぱいに広がらないように) */\n.selection-menu {\n  display: flex;\n  flex-direction: column;\n}\n\n/* 高さが足りない場合も、項目を縮めずにスクロールする */\n.selection-menu > .btn {\n  flex-shrink: 0;\n}\n\n.zoom-heading {\n  gap: 16px;\n  padding: 6px 10px;\n  font-variant-numeric: tabular-nums;\n}\n\n/* ---- ブラシの設定 ---- */\n\n.brush-popover {\n  display: grid;\n  gap: 8px;\n  width: 260px;\n  max-width: calc(100% - 8px);\n  /* 項目が多い水彩でも、エディタの下端で切れずにスクロールして操作できるようにする */\n  overflow-y: auto;\n  box-sizing: border-box;\n}\n\n.brush-popover[hidden] {\n  display: none;\n}\n\n.brush-heading {\n  color: var(--text);\n  font-weight: 600;\n}\n\n.brush-fields {\n  display: grid;\n  gap: 4px;\n}\n\n.brush-value {\n  font-variant-numeric: tabular-nums;\n}\n\n/* ---- 画像サイズのダイアログ ---- */\n\n.dialog {\n  /* エディタの中央に表示する。収まらない場合はダイアログの中をスクロールする */\n  inset: 0;\n  width: min(360px, calc(100% - 16px));\n  height: fit-content;\n  max-height: calc(100% - 16px);\n  margin: auto;\n  overflow-y: auto;\n  box-sizing: border-box;\n  padding: 12px 16px;\n}\n\n.dialog:not([data-open]) {\n  display: none;\n}\n\n.dialog h2 {\n  margin: 0 0 8px;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.dialog-form {\n  display: grid;\n  gap: 10px;\n}\n\n.dialog-form p {\n  margin: 0;\n}\n\n.current-size {\n  color: var(--muted);\n  font-variant-numeric: tabular-nums;\n}\n\n.size-fields {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.size-input {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.size-input .unit {\n  color: var(--muted);\n}\n\n.size-fields input {\n  flex: 1 1 auto;\n  width: 0;\n  min-width: 0;\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n  font-variant-numeric: tabular-nums;\n}\n\n.dialog .check {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 44px;\n  cursor: pointer;\n}\n\n.dialog .check input {\n  width: 18px;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n\n.dialog .modes {\n  display: flex;\n  flex-wrap: wrap;\n  column-gap: 16px;\n  margin: 0;\n  padding: 0;\n  border: 0;\n}\n\n.dialog .modes legend {\n  padding: 0;\n}\n\n.method-options {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  align-items: start;\n  gap: 12px;\n}\n\n.anchor-grid {\n  display: grid;\n  grid-template-columns: repeat(3, 44px);\n  grid-auto-rows: 44px;\n  justify-content: start;\n  /* キャンバスの内容は、右から左の言語でも反転しないため、基準点の並びも反転しない */\n  direction: ltr;\n}\n\n.anchor-cell {\n  display: flex;\n  cursor: pointer;\n}\n\n.anchor-grid input {\n  width: 18px;\n  height: 18px;\n  margin: auto;\n  accent-color: var(--accent);\n  cursor: pointer;\n}\n\n.anchor-cell:has(input:disabled) {\n  cursor: default;\n}\n\n.anchor-grid input:disabled,\n.dialog select:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.dialog-error {\n  color: var(--danger);\n}\n\n/* ---- パレット ---- */\n\n.btn.primary {\n  background: var(--accent);\n  color: var(--accent-text);\n}\n\n.btn.primary:hover:not(:disabled) {\n  background: var(--accent);\n  filter: brightness(1.08);\n}\n\n.btn.danger {\n  color: var(--danger);\n}\n\n.palette {\n  display: grid;\n  gap: 8px;\n  max-width: calc(100% - 8px);\n  /* 高さの低いエディタでは、下の項目(カラーコード、ボタン)まで届くよう、中をスクロールする */\n  overflow-y: auto;\n  box-sizing: border-box;\n}\n\n.palette-status,\n.palette-image-error {\n  margin: 0;\n  color: var(--muted);\n}\n\n.palette-frame {\n  display: flex;\n  justify-content: center;\n  /* 白や黒のチップも見分けられるよう、中間の色の背景に置く */\n  padding: 4px;\n  border-radius: 6px;\n  background: #808080;\n}\n\n.palette-image {\n  display: block;\n  /* 押したまま動かして色を取るため、スクロール・拡大のジェスチャーにしない */\n  touch-action: none;\n  cursor: crosshair;\n}\n\n.palette-image-error {\n  padding: 16px 8px;\n  color: #ffffff;\n}\n\n.palette-code {\n  display: flex;\n  align-items: end;\n  gap: 8px;\n}\n\n.palette-code .swatch {\n  width: 44px;\n  height: 44px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  flex: none;\n}\n\n.palette-code .field {\n  flex: 1 1 auto;\n}\n\n.color-code,\n.palette-name input {\n  width: 100%;\n  min-width: 0;\n  min-height: 44px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n}\n\n.color-code {\n  font-variant-numeric: tabular-nums;\n}\n\n.color-code[aria-invalid='true'] {\n  border-color: var(--danger);\n}\n\n.palette .dialog-error {\n  margin: 0;\n}\n\n.palette-actions,\n.palette-confirm-buttons,\n.palette-dialog-buttons {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.palette-confirm {\n  display: grid;\n  gap: 8px;\n  padding: 8px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--bg);\n}\n\n.palette-confirm p {\n  margin: 0;\n}\n\n.palette-dialog {\n  position: absolute;\n  inset: 0;\n  z-index: 30;\n  display: flex;\n  flex-direction: column;\n  background: var(--bg);\n}\n\n.palette-dialog > .palette-confirm {\n  margin: 8px;\n}\n\n.palette-dialog-header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: end;\n  gap: 8px;\n  padding: 8px;\n  background: var(--surface);\n  border-block-end: 1px solid var(--border);\n}\n\n.palette-dialog h2 {\n  width: 100%;\n  margin: 0;\n  font-size: 1em;\n  font-weight: 600;\n}\n\n.palette-name {\n  flex: 1 1 160px;\n}\n\n.palette-dialog-header .dialog-error {\n  width: 100%;\n  margin: 0;\n}\n\n.palette-name input:disabled {\n  color: var(--muted);\n}\n\n.palette-stage {\n  position: relative;\n  flex: 1 1 auto;\n  min-height: 0;\n}\n\n.focus-guard {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  overflow: hidden;\n}\n\n/* ---- コンパクトレイアウト ---- */\n\n@container (width < 640px) or (height < 480px) {\n  .editor {\n    grid-template-columns: minmax(0, 1fr);\n    grid-template-areas:\n      'toolbar'\n      'area';\n  }\n\n  .toolbar {\n    gap: 0;\n  }\n\n  .toolbar .separator,\n  .standard-only {\n    display: none !important;\n  }\n\n  .compact-only {\n    display: inline-flex !important;\n  }\n\n  .panel {\n    position: absolute;\n    z-index: 10;\n    inset-block: 52px 0;\n    inset-inline-end: 0;\n    width: min(320px, 100%);\n    border-inline-start: 1px solid var(--border);\n    box-shadow: var(--shadow);\n  }\n\n  .panel:not([data-open]) {\n    display: none;\n  }\n}\n";
function St() {
	let e = new CSSStyleSheet();
	return e.replaceSync(xt), e;
}
// src/editor/BrushSettingsPopover.ts
var Ct = class {
	ctx;
	el;
	#e;
	#t;
	#n;
	#r = null;
	#i = [];
	constructor(e) {
		this.ctx = e, this.#e = A("div", {
			class: "field-label brush-heading",
			"aria-hidden": "true"
		}), this.#t = A("div", { class: "brush-fields" }), this.#n = A("button", {
			type: "button",
			class: "btn brush-reset"
		}), this.el = A("div", {
			class: "popup brush-popover",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [
			this.#e,
			this.#t,
			this.#n
		]), F(e.signal, this.#n, "click", () => {
			this.#r && e.paint79.setBrushSettings(this.#r, je(this.#r));
		});
	}
	get firstSlider() {
		return this.#i[0]?.slider ?? null;
	}
	show(e) {
		e !== this.#r && this.#a(e), this.render();
	}
	#a(e) {
		let t = this.el.getRootNode(), n = this.#i.find((e) => e.slider === t.activeElement)?.field.key;
		this.#r = e, this.#i = De(e).map((t) => {
			let n = A("input", {
				type: "range",
				min: t.min,
				max: t.max,
				step: 1
			}), r = A("output", { class: "brush-value" }), i = A("span");
			return F(this.ctx.signal, n, "input", () => {
				let r = ke(Number(n.value), t.unit);
				this.ctx.paint79.setBrushSettings(e, { [t.key]: r });
			}), {
				field: t,
				slider: n,
				output: r,
				label: i
			};
		}), this.#t.replaceChildren(...this.#i.map(({ slider: e, output: t, label: n }) => A("div", { class: "field" }, [A("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [n, t]), e]))), this.applyLocale(), n !== void 0 && (this.#i.find((e) => e.field.key === n) ?? this.#i[0])?.slider.focus();
	}
	applyLocale() {
		let e = this.ctx.t;
		if (this.el.setAttribute("aria-label", e("brushSettings")), this.#n.textContent = e("resetBrush"), this.#r) {
			this.#e.textContent = e(this.#r);
			for (let { field: t, slider: n, label: r } of this.#i) r.textContent = e(t.label), n.setAttribute("aria-label", e(t.label));
			this.render();
		}
	}
	render() {
		if (!this.#r) return;
		let e = { ...this.ctx.paint79.getBrushSettings(this.#r) }, t = new Intl.NumberFormat(this.ctx.locale(), { style: "percent" }), n = new Intl.NumberFormat(this.ctx.locale());
		for (let { field: r, slider: i, output: a } of this.#i) {
			let o = Oe(e[r.key] ?? 0, r.unit);
			i.value !== String(o) && (i.value = String(o)), a.textContent = r.unit === "percent" ? t.format(o / 100) : `${n.format(o)}px`, i.setAttribute("aria-valuetext", a.textContent);
		}
	}
}, wt = [
	{
		action: "zoomOut",
		icon: P.zoomOut,
		label: "zoomOut"
	},
	{
		action: "zoomIn",
		icon: P.zoomIn,
		label: "zoomIn"
	},
	{
		action: "zoomFit",
		icon: P.zoomFit,
		label: "zoomFit"
	},
	{
		action: "zoom100",
		icon: P.zoom100,
		label: null
	}
], Tt = class {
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
	drawingPopover;
	#u;
	#d;
	#f = "pen";
	#p;
	brushPopover;
	#m;
	#h;
	#g;
	#_;
	selectionToolPopover;
	#v;
	#y = "marquee";
	#b;
	selectionMenu;
	#x;
	#S;
	colorButton;
	#C;
	#w;
	#T;
	#E;
	#D;
	#O;
	#k;
	constructor(e) {
		this.ctx = e;
		let t = () => e.paint79, n = (t, n, r) => F(e.signal, t, n, r), r = (e, t) => A("button", {
			type: "button",
			class: `btn icon-only ${e}`
		}, [M(t)]);
		this.#c = new Map(w.map((e) => [e, r(`${e} standard-only`, P[e])])), this.#l = A("button", {
			type: "button",
			class: "btn icon-only drawing compact-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [M(P.pen)]), this.#u = new Map(w.map((e) => [e, A("button", {
			type: "button",
			class: "btn"
		}, [M(P[e]), A("span")])])), this.#d = A("button", {
			type: "button",
			class: "btn",
			"aria-haspopup": "dialog"
		}, [M(P.brushSettings), A("span")]), this.drawingPopover = A("div", {
			class: "popup menu",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [...this.#u.values(), this.#d]), this.#p = A("button", {
			type: "button",
			class: "btn icon-only brush-settings standard-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [M(P.brushSettings)]), this.brushPopover = new Ct(e), this.#m = r("eraser", P.eraser), this.#h = r("eyedropper", P.eyedropper), this.#g = new Map(b.map((e) => [e, r(`${e} standard-only`, P[e])])), this.#_ = A("button", {
			type: "button",
			class: "btn icon-only selection-tool compact-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [M(P.marquee)]), this.#v = new Map(b.map((e) => [e, A("button", {
			type: "button",
			class: "btn"
		}, [M(P[e]), A("span")])])), this.selectionToolPopover = A("div", {
			class: "popup menu",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [...this.#v.values()]), this.#b = A("button", {
			type: "button",
			class: "btn icon-only selection standard-only",
			"aria-haspopup": "menu",
			"aria-expanded": "false"
		}, [M(P.selection)]);
		let i = () => new Map(ue.map((e) => [e, A("button", {
			type: "button",
			class: "btn",
			role: "menuitem"
		}, [M(P[e]), A("span")])]));
		this.#x = i(), this.#S = i(), this.selectionMenu = A("div", {
			class: "popup menu selection-menu",
			role: "menu",
			tabindex: -1,
			hidden: !0
		}, [...this.#x.values()]), this.#C = A("span", {
			class: "swatch",
			"aria-hidden": "true"
		}), this.colorButton = A("button", {
			type: "button",
			class: "btn icon-only color",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [this.#C]), this.#T = A("span", { class: "width-value" }), this.#w = A("button", {
			type: "button",
			class: "btn width",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [M("M4 7h16M4 12h16M4 17h16"), this.#T]), this.#O = r("undo", P.undo), this.#k = r("redo standard-only", P.redo), this.layersButton = A("button", {
			type: "button",
			class: "btn icon-only layers compact-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false",
			"aria-controls": "layer-panel"
		}, [M(P.layers)]), this.#i = A("button", {
			type: "button",
			class: "btn icon-only more compact-only",
			"aria-haspopup": "menu",
			"aria-expanded": "false"
		}, [M(P.more)]), this.#a = A("button", {
			type: "button",
			class: "btn",
			role: "menuitem"
		}, [M(P.redo), A("span")]);
		let a = (e) => new Map(wt.map(({ action: t, icon: n }) => [t, A("button", {
			type: "button",
			class: "btn",
			role: e
		}, [M(n), A("span")])]));
		this.#t = a(null), this.#n = a("menuitem"), this.#o = A("button", {
			type: "button",
			class: "btn icon-only image-size standard-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [M(P.imageSize)]), this.#s = A("button", {
			type: "button",
			class: "btn",
			role: "menuitem",
			"aria-haspopup": "dialog"
		}, [M(P.imageSize), A("span")]), this.moreMenu = A("div", {
			class: "popup menu",
			role: "menu",
			tabindex: -1,
			hidden: !0
		}, [
			this.#a,
			...this.#n.values(),
			this.#s,
			...this.#S.values()
		]), this.#e = A("button", {
			type: "button",
			class: "btn zoom standard-only",
			"aria-haspopup": "dialog",
			"aria-expanded": "false"
		}, [A("span", { class: "zoom-value" })]), this.zoomPopover = A("div", {
			class: "popup menu",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [A("div", {
			class: "field-label zoom-heading",
			"aria-hidden": "true"
		}, [A("span", { class: "zoom-label" }), A("span", { class: "zoom-heading-value" })]), ...this.#t.values()]), this.el = A("div", {
			class: "toolbar",
			role: "toolbar"
		}, [
			this.#l,
			...this.#c.values(),
			this.#m,
			this.#h,
			...this.#g.values(),
			this.#_,
			this.#b,
			this.colorButton,
			this.#w,
			this.#p,
			A("span", {
				class: "separator",
				"aria-hidden": "true"
			}),
			this.#O,
			this.#k,
			this.#e,
			this.#o,
			this.layersButton,
			this.#i
		]), this.#E = A("input", {
			type: "range",
			min: 1,
			max: 100,
			step: 1
		}), this.#D = A("output", { class: "width-value" }), this.widthPopover = A("div", {
			class: "popup",
			role: "dialog",
			tabindex: -1,
			hidden: !0
		}, [A("div", { class: "field" }, [A("span", {
			class: "field-label",
			"aria-hidden": "true"
		}, [A("span", { class: "width-label" }), this.#D]), this.#E])]);
		for (let [e, r] of this.#c) n(r, "click", () => t().setTool(e));
		n(this.#l, "click", () => e.popups.toggle(this.drawingPopover, this.#l, { focus: this.#u.get(this.#f) ?? null }));
		for (let [r, i] of this.#u) n(i, "click", () => {
			t().setTool(r), e.popups.close();
		});
		n(this.#p, "click", () => this.#j(this.#p)), n(this.#d, "click", () => {
			e.popups.close(), this.#j(this.#l);
		});
		for (let [e, r] of this.#g) n(r, "click", () => t().setTool(e));
		n(this.#_, "click", () => e.popups.toggle(this.selectionToolPopover, this.#_, { focus: this.#v.get(this.#y) ?? null }));
		for (let [r, i] of this.#v) n(i, "click", () => {
			t().setTool(r), e.popups.close();
		});
		n(this.#b, "click", () => e.popups.toggle(this.selectionMenu, this.#b, { focus: this.#x.get("selectAll") ?? null }));
		for (let t of [this.#x, this.#S]) for (let [r, i] of t) n(i, "click", () => {
			e.popups.close(), e.selectionAction(r);
		});
		n(this.#m, "click", () => t().setTool("eraser")), n(this.#h, "click", () => t().setTool("eyedropper")), n(this.#w, "click", () => e.popups.toggle(this.widthPopover, this.#w, { focus: this.#E })), n(this.#E, "input", () => {
			t().setLineWidth(Number(this.#E.value));
		}), n(this.el, "keydown", (e) => this.#P(e)), n(this.el, "focusin", (e) => {
			e.target instanceof HTMLElement && this.#M().includes(e.target) && this.#N(e.target);
		}), n(this.#O, "click", () => t().undo()), n(this.#k, "click", () => t().redo()), n(this.#i, "click", () => e.popups.toggle(this.moreMenu, this.#i, { focus: this.#a })), n(this.#a, "click", () => {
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
		for (let [e, n] of this.#c) t(n, e);
		t(this.#l, "drawingTools"), this.drawingPopover.setAttribute("aria-label", e("drawingTools"));
		for (let [t, n] of this.#u) N(n, "span").textContent = e(t);
		N(this.#d, "span").textContent = e("brushSettings"), t(this.#p, "brushSettings"), this.brushPopover.applyLocale(), t(this.#m, "eraser"), t(this.#h, "eyedropper");
		for (let [e, n] of this.#g) t(n, e);
		t(this.#_, "selectionTools"), this.selectionToolPopover.setAttribute("aria-label", e("selectionTools"));
		for (let [t, n] of this.#v) N(n, "span").textContent = e(t);
		t(this.#b, "selection"), this.selectionMenu.setAttribute("aria-label", e("selection"));
		for (let t of [this.#x, this.#S]) for (let [n, r] of t) N(r, "span").textContent = e(n);
		t(this.colorButton, "color"), t(this.#w, "lineWidth"), t(this.#O, "undo"), t(this.#k, "redo"), t(this.layersButton, "layers"), t(this.#i, "more"), t(this.#o, "imageSize"), N(this.#s, "span").textContent = e("imageSize"), this.moreMenu.setAttribute("aria-label", e("more")), N(this.#a, "span").textContent = e("redo"), this.zoomPopover.setAttribute("aria-label", e("zoom")), N(this.zoomPopover, ".zoom-label").textContent = e("zoom"), this.#e.title = e("zoom");
		for (let { action: t, label: n } of wt) if (n) for (let r of [this.#t, this.#n]) N(r.get(t), "span").textContent = e(n);
		this.#r && this.renderZoom(this.#r), this.widthPopover.setAttribute("aria-label", e("lineWidth")), this.#E.setAttribute("aria-label", e("lineWidth")), N(this.widthPopover, ".width-label").textContent = e("lineWidth");
	}
	renderTool() {
		let e = this.ctx.paint79, t = e.getTool();
		for (let [e, n] of this.#c) n.setAttribute("aria-pressed", String(t === e));
		for (let [e, n] of this.#u) n.setAttribute("aria-pressed", String(t === e));
		T(t) && (this.#f = t), this.#l.setAttribute("aria-pressed", String(T(t))), N(this.#l, "path").setAttribute("d", P[this.#f]);
		let n = E(t);
		this.#p.disabled = !n, this.#d.disabled = !n, this.ctx.popups.isOpen(this.brushPopover.el) && (n ? this.brushPopover.show(t) : this.#A()), this.#m.setAttribute("aria-pressed", String(t === "eraser")), this.#h.setAttribute("aria-pressed", String(t === "eyedropper"));
		for (let [e, n] of this.#g) n.setAttribute("aria-pressed", String(t === e));
		for (let [e, n] of this.#v) n.setAttribute("aria-pressed", String(t === e));
		x(t) && (this.#y = t), this.#_.setAttribute("aria-pressed", String(x(t))), N(this.#_, "path").setAttribute("d", P[this.#y]), this.#C.style.background = this.ctx.hex(e.getColor());
		let r = String(ge(e.getLineWidth()));
		this.#T.textContent = r, this.#D.textContent = r, this.#E.value !== r && (this.#E.value = r), this.updateRoving();
	}
	#A() {
		let e = this.el.getRootNode(), t = this.brushPopover.el.contains(e.activeElement);
		this.ctx.popups.close();
		let n = e.activeElement;
		!t || n instanceof HTMLElement && this.el.contains(n) && !n.matches(":disabled") || (this.updateRoving(), this.el.querySelector("[data-roving]")?.focus());
	}
	#j(e) {
		let t = this.ctx.paint79.getTool();
		E(t) && (this.brushPopover.show(t), this.ctx.popups.toggle(this.brushPopover.el, e, { focus: this.brushPopover.firstSlider }));
	}
	renderBrush() {
		this.brushPopover.render();
	}
	renderZoom(e) {
		this.#r = e, N(this.#e, ".zoom-value").textContent = e.value, N(this.zoomPopover, ".zoom-heading-value").textContent = e.value, this.#e.setAttribute("aria-label", this.ctx.t("zoomLevel", { value: e.value }));
		for (let t of [this.#t, this.#n]) {
			N(t.get("zoom100"), "span").textContent = e.actual;
			let n = t.get("zoomIn"), r = t.get("zoomOut");
			e.canZoomIn && (n.disabled = !1), e.canZoomOut && (r.disabled = !1);
			let i = this.el.getRootNode();
			!e.canZoomIn && i.activeElement === n && r.focus(), !e.canZoomOut && i.activeElement === r && n.focus(), n.disabled = !e.canZoomIn, r.disabled = !e.canZoomOut;
		}
	}
	renderHistory(e) {
		let t = this.ctx.paint79;
		this.#O.disabled = e || !t.canUndo(), this.#k.disabled = e || !t.canRedo(), this.#a.disabled = this.#k.disabled, this.#o.disabled = e, this.#s.disabled = e, this.updateRoving();
	}
	renderSelection(e) {
		let t = this.el.getRootNode();
		for (let n of [this.#x, this.#S]) {
			for (let [t, r] of n) e[t] && (r.disabled = !1);
			let r = [...n].find(([n, r]) => !e[n] && r === t.activeElement);
			r && ([...n].find(([t]) => e[t])?.[1] ?? r[1].parentElement)?.focus();
			for (let [t, r] of n) r.disabled = !e[t];
		}
	}
	#M() {
		return [...this.el.querySelectorAll("button, input")].filter((e) => !e.disabled && e.getClientRects().length > 0);
	}
	#N(e) {
		for (let t of this.el.querySelectorAll("button, input")) t.tabIndex = t === e ? 0 : -1, t === e ? t.dataset.roving = "" : delete t.dataset.roving;
	}
	updateRoving() {
		let e = this.#M(), t = this.el.querySelector("[data-roving]"), n = t && e.includes(t) ? t : e[0];
		n && this.#N(n);
	}
	#P(e) {
		let t = this.#M(), n = e.target;
		if (!(n instanceof HTMLElement)) return;
		let r = t.indexOf(n);
		if (r < 0) return;
		let i = getComputedStyle(this.el).direction === "rtl", a = Se(r, t.length, e.key, i);
		a !== null && (e.preventDefault(), this.#N(t[a]), t[a].focus());
	}
}, Et = ["librarychange"], Q = null;
function Dt(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function Ot() {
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
async function kt() {
	let e = navigator.clipboard;
	if (!e || typeof e.read != "function") return null;
	try {
		for (let t of await e.read()) {
			let e = t.types.find((e) => e.startsWith("image/"));
			if (e) return await t.getType(e);
		}
	} catch {}
	return null;
}
function At(e) {
	let t = navigator.clipboard;
	if (!t || typeof t.write != "function" || typeof ClipboardItem > "u") return Promise.resolve(!1);
	try {
		return t.write([new ClipboardItem({ "image/png": e })]).then(() => !0, () => !1);
	} catch {
		return Promise.resolve(!1);
	}
}
function jt() {
	let e = typeof navigator < "u" ? navigator.language : "";
	return e && e.trim() ? i(e) : "en";
}
// src/editor.ts
var Mt = class n {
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
	#d = new t(Et);
	#f;
	#p;
	#m;
	#h;
	#g;
	#_ = [];
	#v = new AbortController();
	#y;
	#b;
	#x = !1;
	#S = 1;
	#C = {
		pointerTypes: [
			"mouse",
			"touch",
			"pen"
		],
		palmRejection: !1,
		penDetected: !1
	};
	#w = "";
	#T = {
		scale: 1,
		x: 0,
		y: 0
	};
	#E = !0;
	#D = null;
	#O = {
		width: 0,
		height: 0
	};
	#k = null;
	#A = !1;
	#j = /* @__PURE__ */ new Map();
	#M = null;
	#N = !1;
	#P = !1;
	#F = null;
	#I = null;
	#L = null;
	#R = [];
	#z = [];
	constructor(t, n) {
		let r = Q;
		if (Q = null, !(t instanceof HTMLElement)) throw TypeError("container には HTMLElement を指定してください");
		if (n ??= {}, !Dt(n)) throw TypeError("options にはオブジェクトを指定してください");
		let { colorScheme: a, library: o, ...s } = n;
		this.#b = a === void 0 ? "auto" : S(a);
		let c = o === void 0 ? null : nt(o);
		this.#y = s.locale === void 0 ? jt() : i(s.locale), this.#e = document.createElement("paint79-editor");
		let l = this.#e.attachShadow({ mode: "open" });
		l.adoptedStyleSheets = [St()];
		let u = A("div", { class: "stage" });
		this.#r = u, this.#n = A("div", {
			class: "area",
			role: "group",
			tabindex: 0
		}, [u]);
		let d = A("div", { class: "editor" }, [this.#n]);
		this.#g = d, this.#t = A("div", { class: "root" }, [d]), l.appendChild(this.#t), this.#s = new bt(this.#t, l);
		let f = () => this.#o;
		this.#p = !r, this.#f = r?.store ?? new pt((e) => this.#d.emit("librarychange", { library: e }));
		let p = {
			get paint79() {
				return f();
			},
			popups: this.#s,
			signal: this.#v.signal,
			t: this.#B,
			zoom: (e) => this.#ce(e),
			selectionAction: (e) => this.#ye(e),
			openImageSize: (e) => this.#pe(e),
			hex: Me(),
			store: this.#f,
			nested: !!r,
			edit: (e, t) => this.#h?.open(e, t),
			locale: () => this.#y,
			colorScheme: () => this.#b,
			pixelRatio: () => this.#S,
			createNested: (e, t) => this.#Oe(e, t),
			setInert: (e) => this.#ke(e),
			closed: (e) => {
				e !== null && this.#m.select(e), this.#c.colorButton.focus();
			}
		};
		this.#c = new Tt(p), this.#l = new st(p), this.#u = new ot(p), this.#h = r ? null : new ht(p), this.#m = new yt(p), d.prepend(this.#c.el), d.append(this.#l.el), this.#t.append(this.#c.widthPopover, this.#c.drawingPopover, this.#c.selectionToolPopover, this.#c.selectionMenu, this.#c.brushPopover.el, this.#c.zoomPopover, this.#c.moreMenu, this.#m.el, this.#u.el), this.#h && this.#t.append(this.#h.el), this.#De(), t.appendChild(this.#e);
		let m = typeof devicePixelRatio == "number" ? devicePixelRatio : 0;
		this.#S = s.pixelRatio === void 0 ? m > 0 ? m : 1 : s.pixelRatio;
		let h = (e, t) => e > 0 ? Math.max(1, Math.floor(e * this.#S)) : t;
		try {
			this.#o = new e(u, {
				...s,
				width: s.width === void 0 ? h(this.#n.clientWidth, 300) : s.width,
				height: s.height === void 0 ? h(this.#n.clientHeight, 150) : s.height,
				locale: this.#y
			});
		} catch (e) {
			throw this.#e.remove(), e;
		}
		c && this.#f.load(c).catch(() => {}), s.pointerTypes !== void 0 && (this.#C.pointerTypes = [...s.pointerTypes]), this.#C.palmRejection = s.palmRejection ?? !1, this.#Ee(), this.#V(), this.#de(), this.#te(), this.#ie(), this.#i = new ResizeObserver(() => {
			this.#te(), this.#ie(), this.#s.reposition();
		}), this.#i.observe(this.#t), this.#i.observe(this.#n);
	}
	getPaint79() {
		return this.#Te(), this.#o;
	}
	setLocale(e) {
		this.#Te(), this.#y = i(e), this.#o.setLocale(this.#y), this.#Ee();
	}
	getLocale() {
		return this.#Te(), this.#y;
	}
	setColorScheme(e) {
		this.#Te(), this.#b = S(e, "scheme"), this.#De();
	}
	getColorScheme() {
		return this.#Te(), this.#b;
	}
	setLibrary(e) {
		return this.#Te(), this.#f.load(nt(e));
	}
	on(e, t) {
		this.#Te(), this.#d.on(e, t);
	}
	off(e, t) {
		if (this.#Te(), typeof t != "function") throw TypeError("listener には関数を指定してください");
		this.#d.off(e, t);
	}
	destroy() {
		if (!this.#x) {
			this.#x = !0, this.#_.forEach((e) => e()), this.#_.length = 0, this.#v.abort(), this.#d.clear(), this.#h?.destroy(), this.#p && this.#f.destroy(), this.#s.close({ restoreFocus: !1 }), this.#i.disconnect();
			for (let e of this.#R) clearTimeout(e.timer);
			this.#R = [];
			for (let e of this.#z) e.guard.cancelled = !0;
			this.#z = [], this.#L = null;
			try {
				this.#o.destroy();
			} catch {}
			this.#e.remove();
		}
	}
	#B = (e, t) => lt(this.#y, e, t);
	#V() {
		let e = this.#o, t = (t, n) => {
			e.on(t, n), this.#_.push(() => {
				try {
					e.off(t, n);
				} catch {}
			});
		};
		t("toolchange", () => {
			this.#c.renderTool(), this.#m.renderColor(), this.#ve();
		}), t("brushchange", () => this.#c.renderBrush()), t("historychange", () => this.#me()), t("layerchange", () => {
			this.#l.render(), this.#_e();
		}), t("selectionchange", () => this.#_e()), t("readonlychange", () => this.#de()), t("strokestart", () => this.#A = !0), t("strokeend", () => this.#k = null), t("change", () => {
			this.#ie(), this.#u.refreshSize();
		});
		let n = (e, t, n, r = !1) => {
			e.addEventListener(t, n, r), this.#_.push(() => e.removeEventListener(t, n, r));
		};
		n(this.#t, "pointerdown", (e) => {
			let t = e.composedPath()[0];
			t instanceof Node && this.#s.handlePointerDown(t, this.#n) && (e.stopPropagation(), e.preventDefault(), e.pointerType === "touch" && this.#J(e));
		}, !0), n(this.#n, "pointerdown", () => this.#w = this.#o.getTool(), !0), n(this.#n, "pointerdown", (e) => {
			this.#n.focus({ preventScroll: !0 });
			let t = e.composedPath()[0] === this.#o.getCanvas();
			t && e.pointerType === "pen" && (this.#C.penDetected = !0);
			let n = this.#o.getLayer(this.#o.getActiveLayerId()), r = we({
				tool: this.#w,
				onCanvas: t,
				pointerType: e.pointerType,
				button: e.button,
				...this.#C,
				activeType: this.#k?.type ?? null,
				readOnly: this.#o.isReadOnly(),
				layerDrawable: !!n && n.visible && !n.locked
			});
			(this.#A || r) && (this.#k = {
				id: e.pointerId,
				type: e.pointerType
			}, this.#M = null), this.#A = !1;
		}), n(this.#n, "pointerdown", (e) => this.#G(e), !0), n(this.#n, "pointermove", (e) => this.#K(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => this.#q(e), !0);
		n(this.#n, "pointerdown", (e) => this.#Y(e), !0), n(this.#n, "pointermove", (e) => this.#X(e), !0);
		for (let e of ["pointerup", "pointercancel"]) n(this.#n, e, (e) => this.#Z(e), !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"lostpointercapture"
		]) n(this.#n, e, (e) => {
			this.#k?.id === e.pointerId && (this.#k = null);
		});
		n(this.#n, "pointermove", (e) => {
			this.#k?.id === e.pointerId && e.pointerType === "mouse" && e.buttons === 0 && (this.#k = null);
		}), n(this.#t, "keydown", (e) => this.#H(e)), n(this.#t, "paste", (e) => this.#Ce(e)), n(this.#t, "keyup", (e) => {
			e.key === " " && this.#W(!1);
		}), n(this.#n, "focusout", () => this.#W(!1));
		let r = this.#e.ownerDocument.defaultView;
		if (r) {
			let e = () => this.#W(!1);
			r.addEventListener("blur", e), this.#_.push(() => r.removeEventListener("blur", e));
		}
		let i = (e) => this.#ee(e);
		this.#n.addEventListener("wheel", i, { passive: !1 }), this.#_.push(() => this.#n.removeEventListener("wheel", i));
		for (let e of [
			"gesturestart",
			"gesturechange",
			"gestureend"
		]) {
			let t = (e) => this.#$(e);
			this.#n.addEventListener(e, t), this.#_.push(() => this.#n.removeEventListener(e, t));
		}
		n(this.#c.layersButton, "click", () => this.#s.toggle(this.#l.el, this.#c.layersButton, {
			anchored: !1,
			focus: this.#l.firstFocusable()
		})), n(this.#l.closeButton, "click", () => this.#s.close()), n(this.#c.colorButton, "click", () => this.#m.toggle(this.#c.colorButton));
		let a = this.#f.subscribe(() => {
			this.#m.render(), this.#h?.sync();
		});
		this.#_.push(a);
	}
	#H(e) {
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
		if (this.#h?.isOpen) return;
		let r = this.#u.isOpen;
		if (!r && t === this.#n && me(n)) {
			e.preventDefault(), this.#W(!0);
			return;
		}
		let i = le(n);
		if (!r && i && t === this.#n && this.#o.getTool() === "move") {
			e.preventDefault(), this.#he() && this.#o.moveSelectedPixels(i.dx, i.dy);
			return;
		}
		let a = ce(n, Ot());
		if (a === "escape") {
			this.#s.current ? (e.preventDefault(), this.#s.close()) : !r && this.#o.hasSelection() && (e.preventDefault(), this.#o.deselect());
			return;
		}
		if (a !== null && !r) {
			let t = this.#o, n = t.isReadOnly();
			if (a === "paste" || a === "pasteInPlace") {
				this.#xe(a === "pasteInPlace");
				return;
			}
			e.preventDefault(), a === "undo" && !n ? t.undo() : a === "redo" && !n ? t.redo() : a === "pen" || a === "eraser" || a === "eyedropper" || a === "marquee" || a === "lasso" || a === "move" ? t.setTool(a) : a === "drawingTool" ? t.setTool(Te(t.getTool())) : a === "zoomIn" || a === "zoomOut" || a === "zoomFit" || a === "zoom100" ? this.#ce(a) : a !== "undo" && a !== "redo" && this.#ye(a);
			return;
		}
		if (e.key !== "Tab") return;
		let o = this.#u.isOpen ? this.#u.focusables() : this.#a === "compact" && this.#s.isOpen(this.#l.el) ? this.#l.focusables() : null;
		if (!o || o.length === 0) return;
		e.preventDefault();
		let s = this.#e.shadowRoot.activeElement, c = s instanceof HTMLElement ? o.indexOf(s) : -1;
		o[e.shiftKey ? c <= 0 ? o.length - 1 : c - 1 : c < 0 || c === o.length - 1 ? 0 : c + 1].focus();
	}
	#U(e, t) {
		let n = this.#n.getBoundingClientRect();
		return {
			x: e - n.left - this.#n.clientLeft,
			y: t - n.top - this.#n.clientTop
		};
	}
	#W(e) {
		this.#P = e, e ? this.#n.dataset.hand = "" : delete this.#n.dataset.hand;
	}
	#G(e) {
		if (this.#P && (e.stopPropagation(), e.preventDefault(), !(this.#F && this.#F.id !== e.pointerId) && !(e.pointerType === "touch" && this.#N && !e.isPrimary) && (e.pointerType !== "mouse" || e.button === 0))) {
			try {
				this.#n.setPointerCapture(e.pointerId);
			} catch {}
			this.#F = {
				id: e.pointerId,
				x: e.clientX,
				y: e.clientY
			}, this.#n.dataset.panning = "";
		}
	}
	#K(e) {
		let t = this.#F;
		if (!t || e.pointerId !== t.id) return;
		if (e.stopPropagation(), e.pointerType === "mouse" && e.buttons === 0) {
			this.#q(e);
			return;
		}
		let n = e.clientX - t.x, r = e.clientY - t.y;
		if (t.x = e.clientX, t.y = e.clientY, this.#k) return;
		let i = this.#T;
		this.#ae({
			scale: i.scale,
			x: i.x + n,
			y: i.y + r
		});
	}
	#q(e) {
		this.#F?.id === e.pointerId && (e.stopPropagation(), this.#F = null, delete this.#n.dataset.panning);
	}
	#J(e) {
		e.isPrimary && (this.#j.clear(), this.#M = null, this.#N = !1), this.#j.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
	}
	#Y(e) {
		if (e.pointerType !== "touch") return;
		if (this.#J(e), this.#N) {
			e.stopPropagation(), e.preventDefault();
			return;
		}
		if (this.#j.size < 2 || this.#k && this.#k.type !== "touch") return;
		e.stopPropagation(), e.preventDefault(), this.#k &&= (this.#o.cancelStroke(), null);
		let [t] = this.#j.keys(), n = [t, e.pointerId];
		for (let e of n) try {
			this.#n.setPointerCapture(e);
		} catch {}
		this.#F && (this.#F = null, delete this.#n.dataset.panning);
		let r = this.#Q(n);
		this.#M = {
			ids: n,
			dist: r.dist,
			mid: r.mid,
			view: this.#T
		}, this.#N = !0;
	}
	#X(e) {
		if (!this.#j.has(e.pointerId) || (this.#j.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		}), !this.#N)) return;
		e.stopPropagation();
		let t = this.#M;
		if (!t || !t.ids.includes(e.pointerId)) return;
		let { dist: n, mid: r } = this.#Q(t.ids), i = t.view, a = g(i.scale * n / Math.max(1, t.dist), this.#oe());
		if (i.scale <= 0) return;
		let o = (t.mid.x - i.x) / i.scale, s = (t.mid.y - i.y) / i.scale;
		this.#ae({
			scale: a,
			x: r.x - o * a,
			y: r.y - s * a
		});
	}
	#Z(e) {
		this.#j.delete(e.pointerId) && (this.#M?.ids.includes(e.pointerId) && (this.#M = null), this.#j.size === 0 && (this.#N = !1));
	}
	#Q(e) {
		let t = this.#j.get(e[0]), n = this.#j.get(e[1]);
		return {
			dist: Math.hypot(t.x - n.x, t.y - n.y),
			mid: this.#U((t.x + n.x) / 2, (t.y + n.y) / 2)
		};
	}
	#$(e) {
		if (e.preventDefault(), e.type === "gestureend") {
			this.#I = null;
			return;
		}
		e.type !== "gesturestart" && this.#I || (this.#I = {
			scale: this.#T.scale,
			base: e.scale || 1,
			ignored: !1
		});
		let t = this.#I;
		if ((this.#j.size > 0 || this.#k) && (t.ignored = !0), t.ignored || e.type === "gesturestart") return;
		let n = this.#U(e.clientX, e.clientY);
		this.#se(t.scale * e.scale / t.base, n.x, n.y);
	}
	#ee(e) {
		let t = this.#D;
		if (!t) return;
		let n = this.#re();
		if (e.ctrlKey || e.metaKey || e.altKey) {
			if (e.preventDefault(), this.#k || this.#I) return;
			let t = ee(e.deltaY, e.deltaMode, n.height), r = this.#U(e.clientX, e.clientY);
			this.#se(this.#T.scale * t, r.x, r.y);
			return;
		}
		let { dx: r, dy: i } = te(e.deltaX, e.deltaY, e.deltaMode, e.shiftKey, n.height), a = this.#T, o = r !== 0 && f(t.width, a.scale, n.width), s = i !== 0 && f(t.height, a.scale, n.height);
		(o || s) && (e.preventDefault(), this.#k || this.#ae({
			scale: a.scale,
			x: a.x + (o ? r : 0),
			y: a.y + (s ? i : 0)
		}));
	}
	#te() {
		let e = getComputedStyle(this.#t), t = s(parseFloat(e.width) || 0, parseFloat(e.height) || 0);
		if (t === this.#a && this.#t.dataset.layout) return;
		this.#a = t, this.#t.dataset.layout = t, this.#fe({ restoreFocus: !1 });
		let n = this.#l.el;
		this.#c.updateRoving(), t === "compact" ? (n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "true")) : (n.removeAttribute("role"), n.removeAttribute("aria-modal"));
	}
	#ne() {
		try {
			return this.#o.getSize();
		} catch {
			return null;
		}
	}
	#re() {
		return {
			width: this.#n.clientWidth,
			height: this.#n.clientHeight
		};
	}
	#ie() {
		let e = this.#ne();
		if (!e) return;
		let t = {
			width: e.width / this.#S,
			height: e.height / this.#S
		}, n = this.#re(), r = this.#D;
		if (r && r.width === t.width && r.height === t.height || (this.#E = !0), this.#E) this.#T = _(n, t);
		else {
			let e = this.#T, r = (n.width - this.#O.width) / 2, i = (n.height - this.#O.height) / 2, a = {
				scale: e.scale,
				x: e.x + r,
				y: e.y + i
			}, o = g(e.scale, _(n, t).scale), s = o === e.scale || e.scale <= 0 ? a : h(a, o, n.width / 2, n.height / 2);
			this.#T = m(s, n, t);
		}
		this.#D = t, this.#O = n, this.#le();
	}
	#ae(e) {
		let t = this.#D;
		t && (this.#E = !1, this.#T = m(e, this.#re(), t), this.#le());
	}
	#oe() {
		let e = this.#D;
		return e ? _(this.#re(), e).scale : 1;
	}
	#se(e, t, n) {
		let r = g(e, this.#oe()), i = this.#re(), a = this.#T;
		a.scale <= 0 ? this.#ae({
			scale: r,
			x: 0,
			y: 0
		}) : this.#ae(h(a, r, t ?? i.width / 2, n ?? i.height / 2));
	}
	#ce(e) {
		if (this.#k) return;
		if (e === "zoomFit") {
			this.#E = !0, this.#ie();
			return;
		}
		if (e === "zoom100") {
			this.#se(1);
			return;
		}
		let t = d(this.#T.scale, e === "zoomIn" ? 1 : -1);
		t !== null && this.#se(t);
	}
	#le() {
		let { scale: e, x: t, y: n } = this.#T, r = this.#r.style;
		r.transform = `translate(${t}px, ${n}px) scale(${e})`, r.setProperty("--zoom", String(Math.max(e, 1e-6))), r.imageRendering = ne(e, typeof devicePixelRatio == "number" ? devicePixelRatio : 1, this.#S) ? "pixelated" : "", this.#ue();
	}
	#ue() {
		let e = this.#T.scale;
		this.#c.renderZoom({
			value: y(e, this.#y),
			actual: y(1, this.#y),
			canZoomIn: d(e, 1) !== null,
			canZoomOut: d(e, -1) !== null
		});
	}
	#de() {
		this.#c.renderTool(), this.#l.render(), this.#me(), this.#_e(), this.#ve(), this.#o.isReadOnly() && this.#u.isOpen && this.#fe();
	}
	#fe(e) {
		let t = this.#s.current;
		if (!t) return;
		let n = this.#e.shadowRoot, r = t.contains(n.activeElement);
		this.#s.close(e);
		let i = n.activeElement, a = i instanceof HTMLElement && i.getClientRects().length > 0 && !i.disabled;
		r && !a && this.#n.focus({ preventScroll: !0 });
	}
	#pe(e) {
		this.#u.isOpen ? this.#s.close() : this.#o.isReadOnly() || this.#u.open(e);
	}
	#me() {
		this.#c.renderHistory(this.#o.isReadOnly());
	}
	#he() {
		let e = this.#o, t = e.getLayer(e.getActiveLayerId());
		return !e.isReadOnly() && !!t && t.visible && !t.locked;
	}
	#ge() {
		let e = this.#o, t = e.getLayer(e.getActiveLayerId()), n = e.hasSelection();
		return de({
			hasSelection: n,
			outside: n && e.getSelectionBounds() === null,
			readOnly: e.isReadOnly(),
			layerDrawable: !!t && t.visible && !t.locked
		});
	}
	#_e() {
		this.#c.renderSelection(this.#ge());
	}
	#ve() {
		this.#n.dataset.tool = this.#o.getTool();
	}
	#ye(e) {
		if (!this.#ge()[e]) return;
		let t = this.#o;
		switch (e) {
			case "selectAll":
				t.selectAll();
				break;
			case "deselect":
				t.deselect();
				break;
			case "invertSelection":
				t.invertSelection();
				break;
			case "eraseSelection":
				t.eraseSelection();
				break;
			case "cut":
			case "copy":
			case "copyMerged":
				this.#be(e);
				break;
			case "paste":
			case "pasteInPlace": this.#we(e === "pasteInPlace", void 0);
		}
	}
	#be(e) {
		let t = this.#o, n = t.getSelectionBounds(), r = e === "cut" ? t.cut() : t.copy(e === "copyMerged" ? { merged: !0 } : void 0), i = this.#L, a = {
			blob: r.catch(() => null),
			x: n?.x ?? 0,
			y: n?.y ?? 0,
			synced: At(r)
		};
		a.synced.then((e) => a.syncedValue = e), a.blob.then((e) => {
			!e && this.#L === a && (this.#L = i);
		}), this.#L = a;
	}
	#xe(e) {
		this.#Se();
		let t = {
			inPlace: e,
			timer: setTimeout(() => {
				if (this.#R = this.#R.filter((e) => e !== t), !this.#ge()[e ? "pasteInPlace" : "paste"]) return;
				let n = {
					inPlace: e,
					guard: {
						cancelled: !1,
						committed: !1
					},
					until: Infinity
				};
				this.#z.push(n), this.#we(e, void 0, n.guard).finally(() => {
					n.until = performance.now() + 1e3;
				});
			}, 100)
		};
		this.#R.push(t);
	}
	#Se() {
		let e = performance.now();
		this.#z = this.#z.filter((t) => e < t.until);
	}
	#Ce(e) {
		if ($(e.composedPath()[0]) || this.#u.isOpen || this.#h?.isOpen) return;
		let t = this.#R.shift();
		t && clearTimeout(t.timer), this.#Se();
		let n = t ? void 0 : this.#z.shift(), r = t?.inPlace ?? !1;
		if (n) {
			if (n.guard.committed) {
				e.preventDefault();
				return;
			}
			n.guard.cancelled = !0, r = n.inPlace;
		}
		if (!this.#ge()[r ? "pasteInPlace" : "paste"]) return;
		e.preventDefault();
		let i = Array.from(e.clipboardData?.items ?? []).find((e) => e.kind === "file" && e.type.startsWith("image/"));
		this.#we(r, i?.getAsFile() ?? null);
	}
	async #we(e, t, n) {
		let r = this.#L, i = !r || e ? !1 : r.syncedValue ?? await r.synced, a = fe(e, r ? { synced: i } : null), o, s = null;
		if (a === "internalInPlace" ? (o = await r.blob, s = {
			x: r.x,
			y: r.y
		}) : a === "internal" ? o = await r.blob : (o = t === void 0 ? await kt() : t, !o && r && (o = await r.blob)), !o || this.#x) return;
		let c;
		try {
			c = await createImageBitmap(o);
		} catch {
			return;
		}
		try {
			if (this.#x || this.#o.isReadOnly() || n?.cancelled) return;
			n && (n.committed = !0), s ??= pe(this.#T, this.#O, this.#S, c), await this.#o.paste(c, s);
		} catch {} finally {
			c.close();
		}
	}
	#Te() {
		if (this.#x) throw Error("この Paint79Editor インスタンスは destroy() 済みです");
	}
	#Ee() {
		let e = this.#y;
		this.#t.lang = e, this.#t.dir = a(e) ? "rtl" : "ltr", this.#n.setAttribute("aria-label", lt(e, "drawingArea")), this.#c.applyLocale(), this.#ue(), this.#l.applyLocale(), this.#u.applyLocale(), this.#m.applyLocale(), this.#h?.applyLocale(), this.#s.reposition();
	}
	#De() {
		this.#t.dataset.scheme = this.#b, this.#h?.applyColorScheme();
	}
	#Oe(e, t) {
		Q = { store: this.#f };
		try {
			return new n(e, {
				width: t.width,
				height: t.height,
				background: null,
				pixelRatio: this.#S,
				locale: this.#y,
				colorScheme: this.#b
			});
		} finally {
			Q = null;
		}
	}
	#ke(e) {
		this.#s.close({ restoreFocus: !1 }), this.#g.inert = e;
	}
};
export { Mt as default };

//# sourceMappingURL=paint79-editor.mjs.map