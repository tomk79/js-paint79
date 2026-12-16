/*! @tomk79/paint79 | MIT License | includes ag-psd (MIT), pako (MIT AND Zlib), base64-js (MIT). See THIRD-PARTY-NOTICES.txt */
// \0rolldown/runtime.js
var e = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), t = null;
function n() {
	if (t) return t;
	t = /* @__PURE__ */ new Uint32Array(256);
	for (let e = 0; e < 256; e++) {
		let n = e;
		for (let e = 0; e < 8; e++) n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1;
		t[e] = n >>> 0;
	}
	return t;
}
function r(e) {
	let t = n(), r = e instanceof Uint8Array ? [e] : e, i = 4294967295;
	for (let e of r) for (let n = 0; n < e.length; n++) i = t[(i ^ e[n]) & 255] ^ i >>> 8;
	return (i ^ 4294967295) >>> 0;
}
// src/format/png.ts
var i = new Uint8Array([
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
]), a = /^[A-Za-z]{4}$/;
function o(e) {
	return e.length < i.length ? !1 : i.every((t, n) => e[n] === t);
}
function s(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function c(e, t) {
	return String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
}
function* l(e) {
	let t = s(e), n = i.length;
	for (; n + 8 <= e.length;) {
		let r = t.getUint32(n), i = c(e, n + 4), a = n + 8, o = a + r;
		if (o + 4 > e.length || (yield {
			type: i,
			data: e.subarray(a, o),
			offset: n
		}, i === "IEND")) return;
		n = o + 4;
	}
}
function u(e) {
	if (!o(e)) throw TypeError("PNG ではありません");
	return [...l(e)];
}
function d(e, t) {
	if (!a.test(e)) throw TypeError(`チャンク名は英字 4 文字で指定してください: ${e}`);
	if (t.length > 2147483647) throw RangeError("チャンクのデータ長が上限(2^31 - 1 バイト)を超えています");
	let n = new TextEncoder().encode(e), i = new Uint8Array(12 + t.length), o = s(i);
	return o.setUint32(0, t.length), i.set(n, 4), i.set(t, 8), o.setUint32(8 + t.length, r([n, t])), i;
}
function f(e, t) {
	let n = u(e).find((e) => e.type === "IEND");
	if (!n) throw TypeError("IEND チャンクがありません");
	let r = new Uint8Array(e.length + t.length);
	return r.set(e.subarray(0, n.offset), 0), r.set(t, n.offset), r.set(e.subarray(n.offset), n.offset + t.length), r;
}
function p(e) {
	if (!o(e)) return null;
	let t = l(e).next();
	if (t.done || t.value.type !== "IHDR" || t.value.data.length !== 13) return null;
	let n = s(t.value.data);
	return {
		width: n.getUint32(0),
		height: n.getUint32(4)
	};
}
function m(e) {
	return `crc32:${r(u(e).filter((e) => e.type === "IHDR" || e.type === "IDAT").map((e) => e.data)).toString(16).padStart(8, "0")}`;
}
// src/format/paint79-chunk.ts
var h = "paNT", g = new TextEncoder().encode("paint79\0"), _ = 16, v = [
	"normal",
	"multiply",
	"screen",
	"overlay",
	"darken",
	"lighten"
];
function y(e) {
	return e.length >= g.length && g.every((t, n) => e[n] === t);
}
function b(e) {
	return e.type === "paNT" && y(e.data);
}
function x(e, t) {
	if (t.length === 0) return e;
	let n = [], r = 0;
	for (let i of t) n.push(e.subarray(r, i.offset)), r = i.offset + 12 + i.data.length;
	n.push(e.subarray(r));
	let i = new Uint8Array(n.reduce((e, t) => e + t.length, 0)), a = 0;
	for (let e of n) i.set(e, a), a += e.length;
	return i;
}
function S(e, t) {
	let n = x(e, u(e).filter(b)), r = 0, i = t.layers.map((e) => {
		let t = {
			id: e.id,
			name: e.name,
			visible: e.visible,
			opacity: e.opacity,
			locked: e.locked,
			blendMode: e.blendMode,
			offset: r,
			length: e.image.length
		};
		return r += e.image.length, t;
	}), a = {
		width: t.width,
		height: t.height,
		pixelRatio: t.pixelRatio,
		background: t.background,
		activeLayerId: t.activeLayerId,
		compositeChecksum: m(n),
		layers: i
	}, o = new TextEncoder().encode(JSON.stringify(a)), s = new Uint8Array(_ + o.length + r), c = new DataView(s.buffer);
	s.set(g, 0), c.setUint32(8, 1), c.setUint32(12, o.length), s.set(o, _);
	let l = _ + o.length;
	for (let e of t.layers) s.set(e.image, l), l += e.image.length;
	return f(n, d(h, s));
}
function C(e) {
	return o(e) ? u(e).some(b) : !1;
}
var w = class extends Error {};
function T() {
	throw new w();
}
var E = (e) => typeof e == "object" && !!e && !Array.isArray(e), D = (e) => typeof e == "number" && Number.isFinite(e) && e > 0, O = (e) => Number.isInteger(e) && e >= 0;
function k(e, t) {
	return Math.max(1, Math.round(e * t));
}
function A(e, t, n) {
	E(e) || T();
	let { width: r, height: i, pixelRatio: a, background: o, activeLayerId: s } = e;
	D(r) && D(i) && D(a) || T(), o !== null && typeof o != "string" && T(), (k(r, a) !== n.width || k(i, a) !== n.height) && T(), typeof e.compositeChecksum != "string" && T(), Array.isArray(e.layers) && e.layers.length !== 0 || T();
	let c = /* @__PURE__ */ new Set(), l = e.layers.map((e) => {
		E(e) || T();
		let { id: r, name: i, visible: a, opacity: o, locked: s, blendMode: l, offset: u, length: d } = e;
		(typeof r != "string" || r === "" || c.has(r)) && T(), c.add(r), typeof i != "string" && T(), (typeof a != "boolean" || typeof s != "boolean") && T(), typeof o == "number" && o >= 0 && o <= 1 || T(), v.includes(l) || T(), O(u) && O(d) || T(), u + d > t.length && T();
		let f = t.subarray(u, u + d), m = p(f);
		return m && m.width === n.width && m.height === n.height || T(), {
			id: r,
			name: i,
			visible: a,
			opacity: o,
			locked: s,
			blendMode: l,
			image: f
		};
	}), u = l[l.length - 1];
	return {
		width: r,
		height: i,
		pixelRatio: a,
		background: o === "" ? null : o,
		activeLayerId: typeof s == "string" && c.has(s) ? s : u.id,
		layers: l,
		checksum: e.compositeChecksum
	};
}
function j(e, t = {}) {
	if (!o(e)) return { status: "no-data" };
	let n = u(e).find(b);
	if (!n) return { status: "no-data" };
	let r = n.data;
	if (r.length < _) return { status: "corrupted" };
	let i = new DataView(r.buffer, r.byteOffset, r.byteLength), a = i.getUint32(8);
	if (a < 1 || a > 1) return { status: "unsupported-version" };
	let s, c;
	try {
		let t = i.getUint32(12);
		_ + t > r.length && T();
		let n = new TextDecoder("utf-8", { fatal: !0 }).decode(r.subarray(_, _ + t)), a = p(e);
		a || T(), c = a, s = A(JSON.parse(n), r.subarray(_ + t), a);
	} catch {
		return { status: "corrupted" };
	}
	let { checksum: l, ...d } = s;
	return !t.ignoreMismatch && l !== m(e) ? { status: "image-modified" } : {
		status: "restored",
		data: d,
		size: c
	};
}
// src/model/locale.ts
var M = [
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
function N(e) {
	let [t = "", ...n] = e.trim().toLowerCase().split(/[-_]/);
	if (t === "zh") {
		let e = 0;
		for (; e < 3 && /^[a-z]{3}$/.test(n[e] ?? "");) e++;
		let t = /^[a-z]{4}$/.test(n[e] ?? "") ? n[e++] : void 0, r = /^([a-z]{2}|\d{3})$/.test(n[e] ?? "") ? n[e] : void 0;
		return t === "hant" || r === "tw" || r === "hk" || r === "mo" ? "zh-TW" : "zh-CN";
	}
	return M.find((e) => e === t) ?? "en";
}
function ee(e, t = "locale") {
	if (typeof e != "string") throw TypeError(`${t} には文字列を指定してください`);
	if (e.trim() === "") throw RangeError(`${t} に空文字列は指定できません`);
	return N(e);
}
var P = {
	en: {
		layer: "Layer {n}",
		copy: "{name} copy",
		background: "Background"
	},
	ja: {
		layer: "レイヤー {n}",
		copy: "{name} のコピー",
		background: "背景"
	},
	"zh-CN": {
		layer: "图层 {n}",
		copy: "{name} 拷贝",
		background: "背景"
	},
	"zh-TW": {
		layer: "圖層 {n}",
		copy: "{name} 拷貝",
		background: "背景"
	},
	ar: {
		layer: "طبقة {n}",
		copy: "نسخة من {name}",
		background: "الخلفية"
	},
	hi: {
		layer: "लेयर {n}",
		copy: "{name} की कॉपी",
		background: "पृष्ठभूमि"
	},
	es: {
		layer: "Capa {n}",
		copy: "{name} copia",
		background: "Fondo"
	},
	fr: {
		layer: "Calque {n}",
		copy: "{name} copie",
		background: "Arrière-plan"
	},
	bn: {
		layer: "লেয়ার {n}",
		copy: "{name}-এর কপি",
		background: "পটভূমি"
	},
	ru: {
		layer: "Слой {n}",
		copy: "{name} копия",
		background: "Фон"
	},
	pt: {
		layer: "Camada {n}",
		copy: "{name} cópia",
		background: "Fundo"
	},
	ur: {
		layer: "لیئر {n}",
		copy: "{name} کی کاپی",
		background: "پس منظر"
	},
	id: {
		layer: "Lapisan {n}",
		copy: "Salinan {name}",
		background: "Latar belakang"
	},
	de: {
		layer: "Ebene {n}",
		copy: "{name} Kopie",
		background: "Hintergrund"
	},
	ko: {
		layer: "레이어 {n}",
		copy: "{name} 사본",
		background: "배경"
	},
	vi: {
		layer: "Lớp {n}",
		copy: "{name} bản sao",
		background: "Nền"
	}
};
function F(e, t) {
	return P[e].layer.replace("{n}", String(t));
}
function te(e, t) {
	return P[e].copy.replace("{name}", () => t);
}
function ne(e) {
	return P[e].background;
}
// src/model/selection.ts
var re = [
	"replace",
	"add",
	"subtract",
	"intersect"
];
function ie(e, t, n, r, i) {
	return {
		x0: Math.max(0, e),
		y0: Math.max(0, t),
		x1: Math.min(i.width, n),
		y1: Math.min(i.height, r)
	};
}
function ae(e, t) {
	return oe({
		x: 0,
		y: 0,
		width: t.width,
		height: t.height,
		data: e
	});
}
function oe(e) {
	let t = Infinity, n = Infinity, r = -1, i = -1;
	for (let a = 0; a < e.height; a++) {
		let o = a * e.width;
		for (let s = 0; s < e.width; s++) e.data[o + s] && (s < t && (t = s), s > r && (r = s), a < n && (n = a), i = a);
	}
	if (r < 0) return null;
	let a = r - t + 1, o = i - n + 1;
	if (t === 0 && n === 0 && a === e.width && o === e.height) return e;
	let s = new Uint8Array(a * o);
	for (let r = 0; r < o; r++) {
		let i = (r + n) * e.width + t;
		s.set(e.data.subarray(i, i + a), r * a);
	}
	return {
		x: e.x + t,
		y: e.y + n,
		width: a,
		height: o,
		data: s
	};
}
function I(e, t, n) {
	if (e.x === t.x && e.y === t.y) return null;
	let { x0: r, y0: i, x1: a, y1: o } = ie(Math.ceil(Math.min(e.x, t.x) - .5), Math.ceil(Math.min(e.y, t.y) - .5), Math.floor(Math.max(e.x, t.x) - .5) + 1, Math.floor(Math.max(e.y, t.y) - .5) + 1, n);
	if (a <= r || o <= i) return null;
	let s = a - r, c = o - i;
	return {
		x: r,
		y: i,
		width: s,
		height: c,
		data: new Uint8Array(s * c).fill(1)
	};
}
function se(e) {
	return {
		...e,
		data: new Uint8Array(e.width * e.height).fill(1)
	};
}
function ce(e) {
	return I({
		x: 0,
		y: 0
	}, {
		x: e.width,
		y: e.height
	}, e);
}
var le = 1e-9;
function ue(e, t) {
	if (e.length < 3) return null;
	let n = Infinity, r = -Infinity;
	for (let t of e) n = Math.min(n, t.y), r = Math.max(r, t.y);
	let i = Math.max(0, Math.ceil(n - .5)), a = Math.min(t.height, Math.floor(r - .5) + 1);
	if (a <= i) return null;
	let o = new Uint8Array(t.width * t.height), s = (e, n, r) => {
		let i = Math.max(0, Math.ceil(n - .5 - le)), a = Math.min(t.width - 1, Math.floor(r - .5 + le));
		a >= i && o.fill(1, e * t.width + i, e * t.width + a + 1);
	}, c = e.length;
	for (let t = i; t < a; t++) {
		let n = t + .5, r = [];
		for (let i = 0; i < c; i++) {
			let a = e[i], o = e[(i + 1) % c];
			if (a.y === o.y) {
				a.y === n && s(t, Math.min(a.x, o.x), Math.max(a.x, o.x));
				continue;
			}
			let l = a.y < o.y, u = l ? a.y : o.y, d = l ? o.y : a.y;
			if (n < u || n >= d) {
				if (n === d) {
					let e = l ? o : a;
					s(t, e.x, e.x);
				}
				continue;
			}
			let f = a.x + (n - a.y) * (o.x - a.x) / (o.y - a.y);
			r.push({
				x: f,
				dir: l ? 1 : -1
			});
		}
		r.sort((e, t) => e.x - t.x);
		let i = 0;
		for (let e = 0; e < r.length; e++) {
			let n = r[e];
			s(t, n.x, n.x), i += n.dir;
			let a = r[e + 1];
			i !== 0 && a && s(t, n.x, a.x);
		}
	}
	return ae(o, t);
}
function de(e, t) {
	let n = new Uint8Array(t.width * t.height);
	if (!e) return n;
	let { x0: r, y0: i, x1: a, y1: o } = ie(e.x, e.y, e.x + e.width, e.y + e.height, t);
	for (let s = i; s < o; s++) {
		let i = (s - e.y) * e.width;
		for (let o = r; o < a; o++) e.data[i + o - e.x] && (n[s * t.width + o] = 1);
	}
	return n;
}
function L(e, t, n, r) {
	if (n === "replace") return t ? ae(de(t, r), r) : null;
	let i = de(e, r), a = de(t, r);
	for (let e = 0; e < i.length; e++) n === "add" ? i[e] = i[e] | a[e] : n === "subtract" ? i[e] = i[e] & (a[e] ^ 1) : i[e] = i[e] & a[e];
	return ae(i, r);
}
function fe(e, t) {
	let n = de(e, t);
	for (let e = 0; e < n.length; e++) n[e] = n[e] ^ 1;
	return ae(n, t);
}
function pe(e, t, n) {
	return {
		...e,
		x: e.x + t,
		y: e.y + n
	};
}
function R(e, t) {
	let { x0: n, y0: r, x1: i, y1: a } = ie(e.x, e.y, e.x + e.width, e.y + e.height, t);
	if (i <= n || a <= r) return null;
	let o = {
		x: n,
		y: r,
		width: i - n,
		height: a - r,
		data: new Uint8Array((i - n) * (a - r))
	};
	for (let t = r; t < a; t++) {
		let a = (t - e.y) * e.width - e.x;
		o.data.set(e.data.subarray(a + n, a + i), (t - r) * o.width);
	}
	let s = oe(o);
	return s ? {
		x: s.x,
		y: s.y,
		width: s.width,
		height: s.height
	} : null;
}
function z(e) {
	let t = [];
	for (let n = 0; n < e.height; n++) {
		let r = n * e.width, i = 0;
		for (; i < e.width;) {
			if (!e.data[r + i]) {
				i++;
				continue;
			}
			let a = i;
			for (; i < e.width && e.data[r + i];) i++;
			t.push(`M${e.x + a} ${e.y + n}h${i - a}v1h${a - i}z`);
		}
	}
	return t.join("");
}
var me = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1]
];
function he(e) {
	let { width: t, height: n } = e, r = (r, i) => r >= 0 && i >= 0 && r < t && i < n && e.data[i * t + r] === 1, i = t + 1, a = new Uint8Array(i * (n + 1));
	for (let e = 0; e <= n; e++) for (let n = 0; n < t; n++) {
		let t = r(n, e - 1), o = r(n, e);
		o && !t ? a[e * i + n] |= 1 : t && !o && (a[e * i + n + 1] |= 4);
	}
	for (let e = 0; e <= t; e++) for (let t = 0; t < n; t++) {
		let n = r(e - 1, t), o = r(e, t);
		n && !o ? a[t * i + e] |= 2 : o && !n && (a[(t + 1) * i + e] |= 8);
	}
	let o = [];
	for (let t = 0; t < a.length; t++) {
		let n = a[t] & 5;
		for (; n;) {
			let r = n & 1 ? 0 : 2, s = t % i, c = Math.floor(t / i), l = s, u = c, d = r, f = [];
			for (; a[u * i + l] &= ~(1 << d), l += me[d][0], u += me[d][1], l !== s || u !== c;) {
				let e = a[u * i + l], t = [
					1,
					0,
					3
				].map((e) => (d + e) % 4).find((t) => e & 1 << t);
				if (t === void 0) break;
				t !== d && f.push([l, u]), d = t;
			}
			let p = `M${e.x + s} ${e.y + c}`, m = !0;
			for (let [t, n] of f) p += m ? `H${e.x + t}` : `V${e.y + n}`, m = !m;
			o.push(`${p}Z`), n = a[t] & 5;
		}
	}
	return o.join("");
}
// src/model/options.ts
var B = [
	"pen",
	"eraser",
	"eyedropper",
	"pencil",
	"gpen",
	"watercolor",
	"marquee",
	"lasso",
	"move"
], ge = [
	"mouse",
	"touch",
	"pen"
];
function V(e, t) {
	return /* @__PURE__ */ TypeError(`${e} には${t}を指定してください`);
}
function H(e, t) {
	if (typeof e != "number") throw V(t, "数値");
	if (!Number.isFinite(e) || e <= 0) throw RangeError(`${t} には正の有限数を指定してください: ${e}`);
	return e;
}
function U(e, t) {
	if (typeof e != "number") throw V(t, "数値");
	if (!Number.isInteger(e) || e <= 0) throw RangeError(`${t} には正の整数(ピクセル数)を指定してください: ${e}`);
	return e;
}
function W(e, t) {
	if (typeof e != "boolean") throw V(t, "真偽値");
	return e;
}
function G(e, t) {
	if (typeof e != "string") throw V(t, "文字列");
	if (e === "") throw RangeError(`${t} に空文字列は指定できません`);
	return e;
}
function _e(e, t, n) {
	if (typeof e != "string") throw V(n, "文字列");
	if (!t.includes(e)) throw RangeError(`${n} には ${t.join(", ")} のいずれかを指定してください: ${e}`);
	return e;
}
var K = (e) => _e(e, B, "tool"), q = (e) => G(e, "color"), ve = (e) => H(e, "lineWidth");
function ye(e) {
	return e === null ? null : G(e, "background");
}
function J(e, t, n = "index") {
	if (typeof e != "number") throw V(n, "数値");
	if (!Number.isInteger(e) || e < 0 || e > t) throw RangeError(`${n} には 0 以上 ${t} 以下の整数を指定してください: ${e}`);
	return e;
}
function be(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function Y(e, t) {
	if (typeof e != "number") throw V(t, "数値");
	if (!Number.isFinite(e)) throw RangeError(`${t} には有限の数値を指定してください: ${e}`);
	return e;
}
function X(e, t) {
	if (typeof e != "number") throw V(t, "数値");
	if (!Number.isInteger(e)) throw RangeError(`${t} には整数を指定してください: ${e}`);
	return e;
}
function xe(e, t = "points") {
	if (!Array.isArray(e)) throw V(t, "配列");
	return e.map((e, n) => {
		if (!be(e)) throw V(`${t}[${n}]`, "{ x, y } のオブジェクト");
		return {
			x: Y(e.x, `${t}[${n}].x`),
			y: Y(e.y, `${t}[${n}].y`)
		};
	});
}
function Se(e) {
	if (e === void 0) return { mode: "replace" };
	if (!be(e)) throw V("options", "オブジェクト");
	return e.mode === void 0 ? { mode: "replace" } : { mode: _e(e.mode, re, "mode") };
}
function Ce(e) {
	if (e === void 0) return { merged: !1 };
	if (!be(e)) throw V("options", "オブジェクト");
	return { merged: e.merged !== void 0 && W(e.merged, "merged") };
}
function we(e) {
	if (e === void 0) return {};
	if (!be(e)) throw V("options", "オブジェクト");
	return {
		x: e.x === void 0 ? void 0 : X(e.x, "x"),
		y: e.y === void 0 ? void 0 : X(e.y, "y")
	};
}
function Te(e, t) {
	if (e ??= {}, !be(e)) throw V("options", "オブジェクト");
	let n = e, r = (e) => n[e] !== void 0, i = 50;
	if (r("historyLimit")) {
		let e = n.historyLimit;
		if (typeof e != "number") throw V("historyLimit", "数値");
		if (!Number.isInteger(e) || e < 1) throw RangeError(`historyLimit には 1 以上の整数を指定してください: ${e}`);
		i = e;
	}
	let a = [...ge];
	if (r("pointerTypes")) {
		if (!Array.isArray(n.pointerTypes)) throw V("pointerTypes", "配列");
		a = n.pointerTypes.map((e) => _e(e, ge, "pointerTypes"));
	}
	let o = r("pixelRatio") ? H(n.pixelRatio, "pixelRatio") : t.devicePixelRatio > 0 ? t.devicePixelRatio : 1, s = (e, t) => e > 0 ? Math.max(1, Math.floor(e * o)) : t;
	return {
		width: r("width") ? U(n.width, "width") : s(t.containerWidth, 300),
		height: r("height") ? U(n.height, "height") : s(t.containerHeight, 150),
		background: r("background") ? ye(n.background) : "#ffffff",
		tool: r("tool") ? K(n.tool) : "pen",
		color: r("color") ? q(n.color) : "#000000",
		lineWidth: r("lineWidth") ? ve(n.lineWidth) : 4,
		pressure: !r("pressure") || W(n.pressure, "pressure"),
		pointerTypes: a,
		palmRejection: r("palmRejection") ? W(n.palmRejection, "palmRejection") : !1,
		historyLimit: i,
		pixelRatio: o,
		readOnly: r("readOnly") ? W(n.readOnly, "readOnly") : !1,
		locale: r("locale") ? ee(n.locale) : "ja"
	};
}
function Z(e) {
	if (e == null) return {};
	if (!be(e)) throw V("props", "オブジェクト");
	let t = {};
	if (e.name !== void 0) {
		if (typeof e.name != "string") throw V("name", "文字列");
		t.name = e.name;
	}
	if (e.visible !== void 0 && (t.visible = W(e.visible, "visible")), e.locked !== void 0 && (t.locked = W(e.locked, "locked")), e.opacity !== void 0) {
		let n = e.opacity;
		if (typeof n != "number") throw V("opacity", "数値");
		if (!(n >= 0 && n <= 1)) throw RangeError(`opacity には 0 以上 1 以下の数値を指定してください: ${n}`);
		t.opacity = n;
	}
	return e.blendMode !== void 0 && (t.blendMode = _e(e.blendMode, v, "blendMode")), t;
}
// src/brush/settings.ts
var Ee = [
	"pencil",
	"gpen",
	"watercolor"
], Q = {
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
function De(e) {
	return { ...Q[e] };
}
var Oe = (e) => _e(e, Ee, "tool"), ke = ["taperStart", "taperEnd"];
function Ae(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function je(e, t) {
	if (!Ae(t)) throw TypeError(`${e} の設定にはオブジェクトを指定してください`);
	let n = Q[e], r = {};
	for (let [i, a] of Object.entries(t)) {
		if (!Object.hasOwn(n, i)) throw TypeError(`${e} の設定に ${i} という項目はありません`);
		if (typeof a != "number") throw TypeError(`${e} の設定の ${i} には数値を指定してください`);
		if (!(ke.includes(i) ? Number.isFinite(a) && a >= 0 : a >= 0 && a <= 1)) {
			let t = ke.includes(i) ? "0 以上の有限数" : "0 以上 1 以下の数値";
			throw RangeError(`${e} の設定の ${i} には${t}を指定してください: ${a}`);
		}
		r[i] = a;
	}
	return r;
}
function Me(e) {
	if (e !== void 0 && !Ae(e)) throw TypeError("brushSettings にはオブジェクトを指定してください");
	let t = e ?? {};
	for (let e of Object.keys(t)) if (!Ee.includes(e)) throw TypeError(`brushSettings に ${e} というブラシはありません`);
	let n = (e) => ({
		...De(e),
		...t[e] === void 0 ? {} : je(e, t[e])
	});
	return {
		pencil: n("pencil"),
		gpen: n("gpen"),
		watercolor: n("watercolor")
	};
}
// src/events/Emitter.ts
var Ne = class {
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
}, Pe = /* @__PURE__ */ e(((e, t) => {
	function n(e) {
		let t = e.length;
		for (; --t >= 0;) e[t] = 0;
	}
	var r = 29, i = 30, a = new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		2,
		2,
		2,
		2,
		3,
		3,
		3,
		3,
		4,
		4,
		4,
		4,
		5,
		5,
		5,
		5,
		0
	]), o = new Uint8Array([
		0,
		0,
		0,
		0,
		1,
		1,
		2,
		2,
		3,
		3,
		4,
		4,
		5,
		5,
		6,
		6,
		7,
		7,
		8,
		8,
		9,
		9,
		10,
		10,
		11,
		11,
		12,
		12,
		13,
		13
	]), s = new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		2,
		3,
		7
	]), c = new Uint8Array([
		16,
		17,
		18,
		0,
		8,
		7,
		9,
		6,
		10,
		5,
		11,
		4,
		12,
		3,
		13,
		2,
		14,
		1,
		15
	]), l = 512, u = Array(576);
	n(u);
	var d = Array(60);
	n(d);
	var f = Array(l);
	n(f);
	var p = Array(256);
	n(p);
	var m = Array(r);
	n(m);
	var h = Array(i);
	n(h);
	function g(e, t, n, r, i) {
		this.static_tree = e, this.extra_bits = t, this.extra_base = n, this.elems = r, this.max_length = i, this.has_stree = e && e.length;
	}
	var _, v, y;
	function b(e, t) {
		this.dyn_tree = e, this.max_code = 0, this.stat_desc = t;
	}
	var x = (e) => e < 256 ? f[e] : f[256 + (e >>> 7)], S = (e, t) => {
		e.pending_buf[e.pending++] = t & 255, e.pending_buf[e.pending++] = t >>> 8 & 255;
	}, C = (e, t, n) => {
		e.bi_valid > 16 - n ? (e.bi_buf |= t << e.bi_valid & 65535, S(e, e.bi_buf), e.bi_buf = t >> 16 - e.bi_valid, e.bi_valid += n - 16) : (e.bi_buf |= t << e.bi_valid & 65535, e.bi_valid += n);
	}, w = (e, t, n) => {
		C(e, n[t * 2], n[t * 2 + 1]);
	}, T = (e, t) => {
		let n = 0;
		do
			n |= e & 1, e >>>= 1, n <<= 1;
		while (--t > 0);
		return n >>> 1;
	}, E = (e) => {
		e.bi_valid === 16 ? (S(e, e.bi_buf), e.bi_buf = 0, e.bi_valid = 0) : e.bi_valid >= 8 && (e.pending_buf[e.pending++] = e.bi_buf & 255, e.bi_buf >>= 8, e.bi_valid -= 8);
	}, D = (e, t) => {
		let n = t.dyn_tree, r = t.max_code, i = t.stat_desc.static_tree, a = t.stat_desc.has_stree, o = t.stat_desc.extra_bits, s = t.stat_desc.extra_base, c = t.stat_desc.max_length, l, u, d, f, p, m, h = 0;
		for (f = 0; f <= 15; f++) e.bl_count[f] = 0;
		for (n[e.heap[e.heap_max] * 2 + 1] = 0, l = e.heap_max + 1; l < 573; l++) u = e.heap[l], f = n[n[u * 2 + 1] * 2 + 1] + 1, f > c && (f = c, h++), n[u * 2 + 1] = f, u > r || (e.bl_count[f]++, p = 0, u >= s && (p = o[u - s]), m = n[u * 2], e.opt_len += m * (f + p), a && (e.static_len += m * (i[u * 2 + 1] + p)));
		if (h !== 0) {
			do {
				for (f = c - 1; e.bl_count[f] === 0;) f--;
				e.bl_count[f]--, e.bl_count[f + 1] += 2, e.bl_count[c]--, h -= 2;
			} while (h > 0);
			for (f = c; f !== 0; f--) for (u = e.bl_count[f]; u !== 0;) d = e.heap[--l], d > r || (n[d * 2 + 1] !== f && (e.opt_len += (f - n[d * 2 + 1]) * n[d * 2], n[d * 2 + 1] = f), u--);
		}
	}, O = (e, t, n) => {
		let r = Array(16), i = 0, a, o;
		for (a = 1; a <= 15; a++) i = i + n[a - 1] << 1, r[a] = i;
		for (o = 0; o <= t; o++) {
			let t = e[o * 2 + 1];
			t !== 0 && (e[o * 2] = T(r[t]++, t));
		}
	}, k = () => {
		let e, t, n, r, c, l = Array(16);
		for (n = 0, r = 0; r < 28; r++) for (m[r] = n, e = 0; e < 1 << a[r]; e++) p[n++] = r;
		for (p[n - 1] = r, c = 0, r = 0; r < 16; r++) for (h[r] = c, e = 0; e < 1 << o[r]; e++) f[c++] = r;
		for (c >>= 7; r < i; r++) for (h[r] = c << 7, e = 0; e < 1 << o[r] - 7; e++) f[256 + c++] = r;
		for (t = 0; t <= 15; t++) l[t] = 0;
		for (e = 0; e <= 143;) u[e * 2 + 1] = 8, e++, l[8]++;
		for (; e <= 255;) u[e * 2 + 1] = 9, e++, l[9]++;
		for (; e <= 279;) u[e * 2 + 1] = 7, e++, l[7]++;
		for (; e <= 287;) u[e * 2 + 1] = 8, e++, l[8]++;
		for (O(u, 287, l), e = 0; e < i; e++) d[e * 2 + 1] = 5, d[e * 2] = T(e, 5);
		_ = new g(u, a, 257, 286, 15), v = new g(d, o, 0, i, 15), y = new g([], s, 0, 19, 7);
	}, A = (e) => {
		let t = 0;
		for (; t < 286; t++) e.dyn_ltree[t * 2] = 0;
		for (t = 0; t < i; t++) e.dyn_dtree[t * 2] = 0;
		for (t = 0; t < 19; t++) e.bl_tree[t * 2] = 0;
		e.dyn_ltree[512] = 1, e.opt_len = e.static_len = 0, e.sym_next = e.matches = 0;
	}, j = (e) => {
		e.bi_valid > 8 ? S(e, e.bi_buf) : e.bi_valid > 0 && (e.pending_buf[e.pending++] = e.bi_buf), e.bi_buf = 0, e.bi_valid = 0;
	}, M = (e, t, n, r) => {
		let i = t * 2, a = n * 2;
		return e[i] < e[a] || e[i] === e[a] && r[t] <= r[n];
	}, N = (e, t, n) => {
		let r = e.heap[n], i = n << 1;
		for (; i <= e.heap_len && (i < e.heap_len && M(t, e.heap[i + 1], e.heap[i], e.depth) && i++, !M(t, r, e.heap[i], e.depth));) e.heap[n] = e.heap[i], n = i, i <<= 1;
		e.heap[n] = r;
	}, ee = (e, t, n) => {
		let r, i, s = 0, c, l;
		if (e.sym_next !== 0) do
			r = e.pending_buf[e.sym_buf + s++] & 255, r += (e.pending_buf[e.sym_buf + s++] & 255) << 8, i = e.pending_buf[e.sym_buf + s++], r === 0 ? w(e, i, t) : (c = p[i], w(e, c + 256 + 1, t), l = a[c], l !== 0 && (i -= m[c], C(e, i, l)), r--, c = x(r), w(e, c, n), l = o[c], l !== 0 && (r -= h[c], C(e, r, l)));
		while (s < e.sym_next);
		w(e, 256, t);
	}, P = (e, t) => {
		let n = t.dyn_tree, r = t.stat_desc.static_tree, i = t.stat_desc.has_stree, a = t.stat_desc.elems, o, s, c = -1, l;
		for (e.heap_len = 0, e.heap_max = 573, o = 0; o < a; o++) n[o * 2] === 0 ? n[o * 2 + 1] = 0 : (e.heap[++e.heap_len] = c = o, e.depth[o] = 0);
		for (; e.heap_len < 2;) l = e.heap[++e.heap_len] = c < 2 ? ++c : 0, n[l * 2] = 1, e.depth[l] = 0, e.opt_len--, i && (e.static_len -= r[l * 2 + 1]);
		for (t.max_code = c, o = e.heap_len >> 1; o >= 1; o--) N(e, n, o);
		l = a;
		do
			o = e.heap[1], e.heap[1] = e.heap[e.heap_len--], N(e, n, 1), s = e.heap[1], e.heap[--e.heap_max] = o, e.heap[--e.heap_max] = s, n[l * 2] = n[o * 2] + n[s * 2], e.depth[l] = (e.depth[o] >= e.depth[s] ? e.depth[o] : e.depth[s]) + 1, n[o * 2 + 1] = n[s * 2 + 1] = l, e.heap[1] = l++, N(e, n, 1);
		while (e.heap_len >= 2);
		e.heap[--e.heap_max] = e.heap[1], D(e, t), O(n, c, e.bl_count);
	}, F = (e, t, n) => {
		let r, i = -1, a, o = t[1], s = 0, c = 7, l = 4;
		for (o === 0 && (c = 138, l = 3), t[(n + 1) * 2 + 1] = 65535, r = 0; r <= n; r++) a = o, o = t[(r + 1) * 2 + 1], ++s < c && a === o || (s < l ? e.bl_tree[a * 2] += s : a === 0 ? s <= 10 ? e.bl_tree[34]++ : e.bl_tree[36]++ : (a !== i && e.bl_tree[a * 2]++, e.bl_tree[32]++), s = 0, i = a, o === 0 ? (c = 138, l = 3) : a === o ? (c = 6, l = 3) : (c = 7, l = 4));
	}, te = (e, t, n) => {
		let r, i = -1, a, o = t[1], s = 0, c = 7, l = 4;
		for (o === 0 && (c = 138, l = 3), r = 0; r <= n; r++) if (a = o, o = t[(r + 1) * 2 + 1], !(++s < c && a === o)) {
			if (s < l) do
				w(e, a, e.bl_tree);
			while (--s !== 0);
			else a === 0 ? s <= 10 ? (w(e, 17, e.bl_tree), C(e, s - 3, 3)) : (w(e, 18, e.bl_tree), C(e, s - 11, 7)) : (a !== i && (w(e, a, e.bl_tree), s--), w(e, 16, e.bl_tree), C(e, s - 3, 2));
			s = 0, i = a, o === 0 ? (c = 138, l = 3) : a === o ? (c = 6, l = 3) : (c = 7, l = 4);
		}
	}, ne = (e) => {
		let t;
		for (F(e, e.dyn_ltree, e.l_desc.max_code), F(e, e.dyn_dtree, e.d_desc.max_code), P(e, e.bl_desc), t = 18; t >= 3 && e.bl_tree[c[t] * 2 + 1] === 0; t--);
		return e.opt_len += 3 * (t + 1) + 5 + 5 + 4, t;
	}, re = (e, t, n, r) => {
		let i;
		for (C(e, t - 257, 5), C(e, n - 1, 5), C(e, r - 4, 4), i = 0; i < r; i++) C(e, e.bl_tree[c[i] * 2 + 1], 3);
		te(e, e.dyn_ltree, t - 1), te(e, e.dyn_dtree, n - 1);
	}, ie = (e) => {
		let t = 4093624447, n = 0;
		for (; n <= 31; n++, t >>>= 1) if (t & 1 && e.dyn_ltree[n * 2] !== 0) return 0;
		if (e.dyn_ltree[18] !== 0 || e.dyn_ltree[20] !== 0 || e.dyn_ltree[26] !== 0) return 1;
		for (n = 32; n < 256; n++) if (e.dyn_ltree[n * 2] !== 0) return 1;
		return 0;
	}, ae = !1, oe = (e) => {
		ae ||= (k(), !0), e.l_desc = new b(e.dyn_ltree, _), e.d_desc = new b(e.dyn_dtree, v), e.bl_desc = new b(e.bl_tree, y), e.bi_buf = 0, e.bi_valid = 0, A(e);
	}, I = (e, t, n, r) => {
		C(e, 0 + +!!r, 3), j(e), S(e, n), S(e, ~n), n && e.pending_buf.set(e.window.subarray(t, t + n), e.pending), e.pending += n;
	}, se = (e) => {
		C(e, 2, 3), w(e, 256, u), E(e);
	}, ce = (e, t, n, r) => {
		let i, a, o = 0;
		e.level > 0 ? (e.strm.data_type === 2 && (e.strm.data_type = ie(e)), P(e, e.l_desc), P(e, e.d_desc), o = ne(e), i = e.opt_len + 3 + 7 >>> 3, a = e.static_len + 3 + 7 >>> 3, a <= i && (i = a)) : i = a = n + 5, n + 4 <= i && t !== -1 ? I(e, t, n, r) : e.strategy === 4 || a === i ? (C(e, 2 + +!!r, 3), ee(e, u, d)) : (C(e, 4 + +!!r, 3), re(e, e.l_desc.max_code + 1, e.d_desc.max_code + 1, o + 1), ee(e, e.dyn_ltree, e.dyn_dtree)), A(e), r && j(e);
	}, le = (e, t, n) => (e.pending_buf[e.sym_buf + e.sym_next++] = t, e.pending_buf[e.sym_buf + e.sym_next++] = t >> 8, e.pending_buf[e.sym_buf + e.sym_next++] = n, t === 0 ? e.dyn_ltree[n * 2]++ : (e.matches++, t--, e.dyn_ltree[(p[n] + 256 + 1) * 2]++, e.dyn_dtree[x(t) * 2]++), e.sym_next === e.sym_end);
	t.exports._tr_init = oe, t.exports._tr_stored_block = I, t.exports._tr_flush_block = ce, t.exports._tr_tally = le, t.exports._tr_align = se;
})), Fe = /* @__PURE__ */ e(((e, t) => {
	t.exports = (e, t, n, r) => {
		let i = e & 65535, a = e >>> 16 & 65535, o = 0;
		for (; n !== 0;) {
			o = n > 2e3 ? 2e3 : n, n -= o;
			do
				i = i + t[r++] | 0, a = a + i | 0;
			while (--o);
			i %= 65521, a %= 65521;
		}
		return i | a << 16;
	};
})), Ie = /* @__PURE__ */ e(((e, t) => {
	var n = new Uint32Array((() => {
		let e, t = [];
		for (var n = 0; n < 256; n++) {
			e = n;
			for (var r = 0; r < 8; r++) e = e & 1 ? 3988292384 ^ e >>> 1 : e >>> 1;
			t[n] = e;
		}
		return t;
	})());
	t.exports = (e, t, r, i) => {
		let a = n, o = i + r;
		e ^= -1;
		for (let n = i; n < o; n++) e = e >>> 8 ^ a[(e ^ t[n]) & 255];
		return e ^ -1;
	};
})), Le = /* @__PURE__ */ e(((e, t) => {
	t.exports = {
		2: "need dictionary",
		1: "stream end",
		0: "",
		"-1": "file error",
		"-2": "stream error",
		"-3": "data error",
		"-4": "insufficient memory",
		"-5": "buffer error",
		"-6": "incompatible version"
	};
})), Re = /* @__PURE__ */ e(((e, t) => {
	t.exports = {
		Z_NO_FLUSH: 0,
		Z_PARTIAL_FLUSH: 1,
		Z_SYNC_FLUSH: 2,
		Z_FULL_FLUSH: 3,
		Z_FINISH: 4,
		Z_BLOCK: 5,
		Z_TREES: 6,
		Z_OK: 0,
		Z_STREAM_END: 1,
		Z_NEED_DICT: 2,
		Z_ERRNO: -1,
		Z_STREAM_ERROR: -2,
		Z_DATA_ERROR: -3,
		Z_MEM_ERROR: -4,
		Z_BUF_ERROR: -5,
		Z_NO_COMPRESSION: 0,
		Z_BEST_SPEED: 1,
		Z_BEST_COMPRESSION: 9,
		Z_DEFAULT_COMPRESSION: -1,
		Z_FILTERED: 1,
		Z_HUFFMAN_ONLY: 2,
		Z_RLE: 3,
		Z_FIXED: 4,
		Z_DEFAULT_STRATEGY: 0,
		Z_BINARY: 0,
		Z_TEXT: 1,
		Z_UNKNOWN: 2,
		Z_DEFLATED: 8
	};
})), ze = /* @__PURE__ */ e(((e, t) => {
	var { _tr_init: n, _tr_stored_block: r, _tr_flush_block: i, _tr_tally: a, _tr_align: o } = Pe(), s = Fe(), c = Ie(), l = Le(), { Z_NO_FLUSH: u, Z_PARTIAL_FLUSH: d, Z_FULL_FLUSH: f, Z_FINISH: p, Z_BLOCK: m, Z_OK: h, Z_STREAM_END: g, Z_STREAM_ERROR: _, Z_DATA_ERROR: v, Z_BUF_ERROR: y, Z_DEFAULT_COMPRESSION: b, Z_FILTERED: x, Z_HUFFMAN_ONLY: S, Z_RLE: C, Z_FIXED: w, Z_DEFAULT_STRATEGY: T, Z_UNKNOWN: E, Z_DEFLATED: D } = Re(), O = 9, k = 15, A = 8, j = 573, M = 3, N = 258, ee = 262, P = 32, F = 42, te = 57, ne = 69, re = 73, ie = 91, ae = 103, oe = 113, I = 666, se = 1, ce = 2, le = 3, ue = 4, de = 3, L = (e, t) => (e.msg = l[t], t), fe = (e) => e * 2 - (e > 4 ? 9 : 0), pe = (e) => {
		let t = e.length;
		for (; --t >= 0;) e[t] = 0;
	}, R = (e) => {
		let t, n, r, i = e.w_size;
		t = e.hash_size, r = t;
		do
			n = e.head[--r], e.head[r] = n >= i ? n - i : 0;
		while (--t);
		t = i, r = t;
		do
			n = e.prev[--r], e.prev[r] = n >= i ? n - i : 0;
		while (--t);
	}, z = (e, t, n) => (t << e.hash_shift ^ n) & e.hash_mask, me = (e) => {
		let t = e.state, n = t.pending;
		n > e.avail_out && (n = e.avail_out), n !== 0 && (e.output.set(t.pending_buf.subarray(t.pending_out, t.pending_out + n), e.next_out), e.next_out += n, t.pending_out += n, e.total_out += n, e.avail_out -= n, t.pending -= n, t.pending === 0 && (t.pending_out = 0));
	}, he = (e, t) => {
		i(e, e.block_start >= 0 ? e.block_start : -1, e.strstart - e.block_start, t), e.block_start = e.strstart, me(e.strm);
	}, B = (e, t) => {
		e.pending_buf[e.pending++] = t;
	}, ge = (e, t) => {
		e.pending_buf[e.pending++] = t >>> 8 & 255, e.pending_buf[e.pending++] = t & 255;
	}, V = (e, t, n, r) => {
		let i = e.avail_in;
		return i > r && (i = r), i === 0 ? 0 : (e.avail_in -= i, t.set(e.input.subarray(e.next_in, e.next_in + i), n), e.state.wrap === 1 ? e.adler = s(e.adler, t, i, n) : e.state.wrap === 2 && (e.adler = c(e.adler, t, i, n)), e.next_in += i, e.total_in += i, i);
	}, H = (e, t) => {
		let n = e.max_chain_length, r = e.strstart, i, a, o = e.prev_length, s = e.nice_match, c = e.strstart > e.w_size - ee ? e.strstart - (e.w_size - ee) : 0, l = e.window, u = e.w_mask, d = e.prev, f = e.strstart + N, p = l[r + o - 1], m = l[r + o];
		e.prev_length >= e.good_match && (n >>= 2), s > e.lookahead && (s = e.lookahead);
		do
			if (i = t, l[i + o] === m && l[i + o - 1] === p && l[i] === l[r] && l[++i] === l[r + 1]) {
				r += 2, i++;
				do;
				while (l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && l[++r] === l[++i] && r < f);
				if (a = N - (f - r), r = f - N, a > o) {
					if (e.match_start = t, o = a, a >= s) break;
					p = l[r + o - 1], m = l[r + o];
				}
			}
		while ((t = d[t & u]) > c && --n !== 0);
		return o <= e.lookahead ? o : e.lookahead;
	}, U = (e) => {
		let t = e.w_size, n, r, i;
		do {
			if (r = e.window_size - e.lookahead - e.strstart, e.strstart >= t + (t - ee) && (e.window.set(e.window.subarray(t, t + t - r), 0), e.match_start -= t, e.strstart -= t, e.block_start -= t, e.insert > e.strstart && (e.insert = e.strstart), R(e), r += t), e.strm.avail_in === 0) break;
			if (n = V(e.strm, e.window, e.strstart + e.lookahead, r), e.lookahead += n, e.lookahead + e.insert >= M) for (i = e.strstart - e.insert, e.ins_h = e.window[i], e.ins_h = z(e, e.ins_h, e.window[i + 1]); e.insert && (e.ins_h = z(e, e.ins_h, e.window[i + M - 1]), e.prev[i & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = i, i++, e.insert--, !(e.lookahead + e.insert < M)););
		} while (e.lookahead < ee && e.strm.avail_in !== 0);
	}, W = (e, t) => {
		let n = e.pending_buf_size - 5 > e.w_size ? e.w_size : e.pending_buf_size - 5, i, a, o, s = 0, c = e.strm.avail_in;
		do {
			if (i = 65535, o = e.bi_valid + 42 >> 3, e.strm.avail_out < o || (o = e.strm.avail_out - o, a = e.strstart - e.block_start, i > a + e.strm.avail_in && (i = a + e.strm.avail_in), i > o && (i = o), i < n && (i === 0 && t !== p || t === u || i !== a + e.strm.avail_in))) break;
			s = +(t === p && i === a + e.strm.avail_in), r(e, 0, 0, s), e.pending_buf[e.pending - 4] = i, e.pending_buf[e.pending - 3] = i >> 8, e.pending_buf[e.pending - 2] = ~i, e.pending_buf[e.pending - 1] = ~i >> 8, me(e.strm), a && (a > i && (a = i), e.strm.output.set(e.window.subarray(e.block_start, e.block_start + a), e.strm.next_out), e.strm.next_out += a, e.strm.avail_out -= a, e.strm.total_out += a, e.block_start += a, i -= a), i && (V(e.strm, e.strm.output, e.strm.next_out, i), e.strm.next_out += i, e.strm.avail_out -= i, e.strm.total_out += i);
		} while (s === 0);
		return c -= e.strm.avail_in, c && (c >= e.w_size ? (e.matches = 2, e.window.set(e.strm.input.subarray(e.strm.next_in - e.w_size, e.strm.next_in), 0), e.strstart = e.w_size, e.insert = e.strstart) : (e.window_size - e.strstart <= c && (e.strstart -= e.w_size, e.window.set(e.window.subarray(e.w_size, e.w_size + e.strstart), 0), e.matches < 2 && e.matches++, e.insert > e.strstart && (e.insert = e.strstart)), e.window.set(e.strm.input.subarray(e.strm.next_in - c, e.strm.next_in), e.strstart), e.strstart += c, e.insert += c > e.w_size - e.insert ? e.w_size - e.insert : c), e.block_start = e.strstart), e.high_water < e.strstart && (e.high_water = e.strstart), s ? ue : t !== u && t !== p && e.strm.avail_in === 0 && e.strstart === e.block_start ? ce : (o = e.window_size - e.strstart, e.strm.avail_in > o && e.block_start >= e.w_size && (e.block_start -= e.w_size, e.strstart -= e.w_size, e.window.set(e.window.subarray(e.w_size, e.w_size + e.strstart), 0), e.matches < 2 && e.matches++, o += e.w_size, e.insert > e.strstart && (e.insert = e.strstart)), o > e.strm.avail_in && (o = e.strm.avail_in), o && (V(e.strm, e.window, e.strstart, o), e.strstart += o, e.insert += o > e.w_size - e.insert ? e.w_size - e.insert : o), e.high_water < e.strstart && (e.high_water = e.strstart), o = e.bi_valid + 42 >> 3, o = e.pending_buf_size - o > 65535 ? 65535 : e.pending_buf_size - o, n = o > e.w_size ? e.w_size : o, a = e.strstart - e.block_start, (a >= n || (a || t === p) && t !== u && e.strm.avail_in === 0 && a <= o) && (i = a > o ? o : a, s = +(t === p && e.strm.avail_in === 0 && i === a), r(e, e.block_start, i, s), e.block_start += i, me(e.strm)), s ? le : se);
	}, G = (e, t) => {
		let n, r;
		for (;;) {
			if (e.lookahead < ee) {
				if (U(e), e.lookahead < ee && t === u) return se;
				if (e.lookahead === 0) break;
			}
			if (n = 0, e.lookahead >= M && (e.ins_h = z(e, e.ins_h, e.window[e.strstart + M - 1]), n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), n !== 0 && e.strstart - n <= e.w_size - ee && (e.match_length = H(e, n)), e.match_length >= M) {
				if (r = a(e, e.strstart - e.match_start, e.match_length - M), e.lookahead -= e.match_length, e.match_length <= e.max_lazy_match && e.lookahead >= M) {
					e.match_length--;
					do
						e.strstart++, e.ins_h = z(e, e.ins_h, e.window[e.strstart + M - 1]), n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart;
					while (--e.match_length !== 0);
					e.strstart++;
				} else e.strstart += e.match_length, e.match_length = 0, e.ins_h = e.window[e.strstart], e.ins_h = z(e, e.ins_h, e.window[e.strstart + 1]);
			} else r = a(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++;
			if (r && (he(e, !1), e.strm.avail_out === 0)) return se;
		}
		return e.insert = e.strstart < 2 ? e.strstart : 2, t === p ? (he(e, !0), e.strm.avail_out === 0 ? le : ue) : e.sym_next && (he(e, !1), e.strm.avail_out === 0) ? se : ce;
	}, _e = (e, t) => {
		let n, r, i;
		for (;;) {
			if (e.lookahead < ee) {
				if (U(e), e.lookahead < ee && t === u) return se;
				if (e.lookahead === 0) break;
			}
			if (n = 0, e.lookahead >= M && (e.ins_h = z(e, e.ins_h, e.window[e.strstart + M - 1]), n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), e.prev_length = e.match_length, e.prev_match = e.match_start, e.match_length = 2, n !== 0 && e.prev_length < e.max_lazy_match && e.strstart - n <= e.w_size - ee && (e.match_length = H(e, n), e.match_length <= 5 && (e.strategy === x || e.match_length === M && e.strstart - e.match_start > 4096) && (e.match_length = 2)), e.prev_length >= M && e.match_length <= e.prev_length) {
				i = e.strstart + e.lookahead - M, r = a(e, e.strstart - 1 - e.prev_match, e.prev_length - M), e.lookahead -= e.prev_length - 1, e.prev_length -= 2;
				do
					++e.strstart <= i && (e.ins_h = z(e, e.ins_h, e.window[e.strstart + M - 1]), n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart);
				while (--e.prev_length !== 0);
				if (e.match_available = 0, e.match_length = 2, e.strstart++, r && (he(e, !1), e.strm.avail_out === 0)) return se;
			} else if (e.match_available) {
				if (r = a(e, 0, e.window[e.strstart - 1]), r && he(e, !1), e.strstart++, e.lookahead--, e.strm.avail_out === 0) return se;
			} else e.match_available = 1, e.strstart++, e.lookahead--;
		}
		return e.match_available &&= (r = a(e, 0, e.window[e.strstart - 1]), 0), e.insert = e.strstart < 2 ? e.strstart : 2, t === p ? (he(e, !0), e.strm.avail_out === 0 ? le : ue) : e.sym_next && (he(e, !1), e.strm.avail_out === 0) ? se : ce;
	}, K = (e, t) => {
		let n, r, i, o, s = e.window;
		for (;;) {
			if (e.lookahead <= N) {
				if (U(e), e.lookahead <= N && t === u) return se;
				if (e.lookahead === 0) break;
			}
			if (e.match_length = 0, e.lookahead >= M && e.strstart > 0 && (i = e.strstart - 1, r = s[i], r === s[++i] && r === s[++i] && r === s[++i])) {
				o = e.strstart + N;
				do;
				while (r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && i < o);
				e.match_length = N - (o - i), e.match_length > e.lookahead && (e.match_length = e.lookahead);
			}
			if (e.match_length >= M ? (n = a(e, 1, e.match_length - M), e.lookahead -= e.match_length, e.strstart += e.match_length, e.match_length = 0) : (n = a(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++), n && (he(e, !1), e.strm.avail_out === 0)) return se;
		}
		return e.insert = 0, t === p ? (he(e, !0), e.strm.avail_out === 0 ? le : ue) : e.sym_next && (he(e, !1), e.strm.avail_out === 0) ? se : ce;
	}, q = (e, t) => {
		let n;
		for (;;) {
			if (e.lookahead === 0 && (U(e), e.lookahead === 0)) {
				if (t === u) return se;
				break;
			}
			if (e.match_length = 0, n = a(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++, n && (he(e, !1), e.strm.avail_out === 0)) return se;
		}
		return e.insert = 0, t === p ? (he(e, !0), e.strm.avail_out === 0 ? le : ue) : e.sym_next && (he(e, !1), e.strm.avail_out === 0) ? se : ce;
	};
	function ve(e, t, n, r, i) {
		this.good_length = e, this.max_lazy = t, this.nice_length = n, this.max_chain = r, this.func = i;
	}
	var ye = [
		new ve(0, 0, 0, 0, W),
		new ve(4, 4, 8, 4, G),
		new ve(4, 5, 16, 8, G),
		new ve(4, 6, 32, 32, G),
		new ve(4, 4, 16, 16, _e),
		new ve(8, 16, 32, 32, _e),
		new ve(8, 16, 128, 128, _e),
		new ve(8, 32, 128, 256, _e),
		new ve(32, 128, 258, 1024, _e),
		new ve(32, 258, 258, 4096, _e)
	], J = (e) => {
		e.window_size = 2 * e.w_size, pe(e.head), e.max_lazy_match = ye[e.level].max_lazy, e.good_match = ye[e.level].good_length, e.nice_match = ye[e.level].nice_length, e.max_chain_length = ye[e.level].max_chain, e.strstart = 0, e.block_start = 0, e.lookahead = 0, e.insert = 0, e.match_length = e.prev_length = 2, e.match_available = 0, e.ins_h = 0;
	};
	function be() {
		this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = D, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new Uint16Array(j * 2), this.dyn_dtree = /* @__PURE__ */ new Uint16Array(122), this.bl_tree = /* @__PURE__ */ new Uint16Array(78), pe(this.dyn_ltree), pe(this.dyn_dtree), pe(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = /* @__PURE__ */ new Uint16Array(16), this.heap = /* @__PURE__ */ new Uint16Array(573), pe(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = /* @__PURE__ */ new Uint16Array(573), pe(this.depth), this.sym_buf = 0, this.lit_bufsize = 0, this.sym_next = 0, this.sym_end = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
	}
	var Y = (e) => {
		if (!e) return 1;
		let t = e.state;
		return +(!t || t.strm !== e || t.status !== F && t.status !== te && t.status !== ne && t.status !== re && t.status !== ie && t.status !== ae && t.status !== oe && t.status !== I);
	}, X = (e) => {
		if (Y(e)) return L(e, _);
		e.total_in = e.total_out = 0, e.data_type = E;
		let t = e.state;
		return t.pending = 0, t.pending_out = 0, t.wrap < 0 && (t.wrap = -t.wrap), t.status = t.wrap === 2 ? te : t.wrap ? F : oe, e.adler = t.wrap === 2 ? 0 : 1, t.last_flush = -2, n(t), h;
	}, xe = (e) => {
		let t = X(e);
		return t === h && J(e.state), t;
	}, Se = (e, t) => Y(e) || e.state.wrap !== 2 ? _ : (e.state.gzhead = t, h), Ce = (e, t, n, r, i, a) => {
		if (!e) return _;
		let o = 1;
		if (t === b && (t = 6), r < 0 ? (o = 0, r = -r) : r > 15 && (o = 2, r -= 16), i < 1 || i > O || n !== D || r < 8 || r > 15 || t < 0 || t > 9 || a < 0 || a > w || r === 8 && o !== 1) return L(e, _);
		r === 8 && (r = 9);
		let s = new be();
		return e.state = s, s.strm = e, s.status = F, s.wrap = o, s.gzhead = null, s.w_bits = r, s.w_size = 1 << s.w_bits, s.w_mask = s.w_size - 1, s.hash_bits = i + 7, s.hash_size = 1 << s.hash_bits, s.hash_mask = s.hash_size - 1, s.hash_shift = ~~((s.hash_bits + M - 1) / M), s.window = new Uint8Array(s.w_size * 2), s.head = new Uint16Array(s.hash_size), s.prev = new Uint16Array(s.w_size), s.lit_bufsize = 1 << i + 6, s.pending_buf_size = s.lit_bufsize * 4, s.pending_buf = new Uint8Array(s.pending_buf_size), s.sym_buf = s.lit_bufsize, s.sym_end = (s.lit_bufsize - 1) * 3, s.level = t, s.strategy = a, s.method = n, xe(e);
	}, we = (e, t) => Ce(e, t, D, k, A, T), Te = (e, t) => {
		if (Y(e) || t > m || t < 0) return e ? L(e, _) : _;
		let n = e.state;
		if (!e.output || e.avail_in !== 0 && !e.input || n.status === I && t !== p) return L(e, e.avail_out === 0 ? y : _);
		let i = n.last_flush;
		if (n.last_flush = t, n.pending !== 0) {
			if (me(e), e.avail_out === 0) return n.last_flush = -1, h;
		} else if (e.avail_in === 0 && fe(t) <= fe(i) && t !== p) return L(e, y);
		if (n.status === I && e.avail_in !== 0) return L(e, y);
		if (n.status === F && n.wrap === 0 && (n.status = oe), n.status === F) {
			let t = D + (n.w_bits - 8 << 4) << 8, r = -1;
			if (r = n.strategy >= S || n.level < 2 ? 0 : n.level < 6 ? 1 : n.level === 6 ? 2 : 3, t |= r << 6, n.strstart !== 0 && (t |= P), t += 31 - t % 31, ge(n, t), n.strstart !== 0 && (ge(n, e.adler >>> 16), ge(n, e.adler & 65535)), e.adler = 1, n.status = oe, me(e), n.pending !== 0) return n.last_flush = -1, h;
		}
		if (n.status === te) {
			if (e.adler = 0, B(n, 31), B(n, 139), B(n, 8), n.gzhead) B(n, +!!n.gzhead.text + (n.gzhead.hcrc ? 2 : 0) + (n.gzhead.extra ? 4 : 0) + (n.gzhead.name ? 8 : 0) + (n.gzhead.comment ? 16 : 0)), B(n, n.gzhead.time & 255), B(n, n.gzhead.time >> 8 & 255), B(n, n.gzhead.time >> 16 & 255), B(n, n.gzhead.time >> 24 & 255), B(n, n.level === 9 ? 2 : n.strategy >= S || n.level < 2 ? 4 : 0), B(n, n.gzhead.os & 255), n.gzhead.extra && n.gzhead.extra.length && (B(n, n.gzhead.extra.length & 255), B(n, n.gzhead.extra.length >> 8 & 255)), n.gzhead.hcrc && (e.adler = c(e.adler, n.pending_buf, n.pending, 0)), n.gzindex = 0, n.status = ne;
			else if (B(n, 0), B(n, 0), B(n, 0), B(n, 0), B(n, 0), B(n, n.level === 9 ? 2 : n.strategy >= S || n.level < 2 ? 4 : 0), B(n, de), n.status = oe, me(e), n.pending !== 0) return n.last_flush = -1, h;
		}
		if (n.status === ne) {
			if (n.gzhead.extra) {
				let t = n.pending, r = (n.gzhead.extra.length & 65535) - n.gzindex;
				for (; n.pending + r > n.pending_buf_size;) {
					let i = n.pending_buf_size - n.pending;
					if (n.pending_buf.set(n.gzhead.extra.subarray(n.gzindex, n.gzindex + i), n.pending), n.pending = n.pending_buf_size, n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t)), n.gzindex += i, me(e), n.pending !== 0) return n.last_flush = -1, h;
					t = 0, r -= i;
				}
				let i = new Uint8Array(n.gzhead.extra);
				n.pending_buf.set(i.subarray(n.gzindex, n.gzindex + r), n.pending), n.pending += r, n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t)), n.gzindex = 0;
			}
			n.status = re;
		}
		if (n.status === re) {
			if (n.gzhead.name) {
				let t = n.pending, r;
				do {
					if (n.pending === n.pending_buf_size) {
						if (n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t)), me(e), n.pending !== 0) return n.last_flush = -1, h;
						t = 0;
					}
					r = n.gzindex < n.gzhead.name.length ? n.gzhead.name.charCodeAt(n.gzindex++) & 255 : 0, B(n, r);
				} while (r !== 0);
				n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t)), n.gzindex = 0;
			}
			n.status = ie;
		}
		if (n.status === ie) {
			if (n.gzhead.comment) {
				let t = n.pending, r;
				do {
					if (n.pending === n.pending_buf_size) {
						if (n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t)), me(e), n.pending !== 0) return n.last_flush = -1, h;
						t = 0;
					}
					r = n.gzindex < n.gzhead.comment.length ? n.gzhead.comment.charCodeAt(n.gzindex++) & 255 : 0, B(n, r);
				} while (r !== 0);
				n.gzhead.hcrc && n.pending > t && (e.adler = c(e.adler, n.pending_buf, n.pending - t, t));
			}
			n.status = ae;
		}
		if (n.status === ae) {
			if (n.gzhead.hcrc) {
				if (n.pending + 2 > n.pending_buf_size && (me(e), n.pending !== 0)) return n.last_flush = -1, h;
				B(n, e.adler & 255), B(n, e.adler >> 8 & 255), e.adler = 0;
			}
			if (n.status = oe, me(e), n.pending !== 0) return n.last_flush = -1, h;
		}
		if (e.avail_in !== 0 || n.lookahead !== 0 || t !== u && n.status !== I) {
			let i = n.level === 0 ? W(n, t) : n.strategy === S ? q(n, t) : n.strategy === C ? K(n, t) : ye[n.level].func(n, t);
			if ((i === le || i === ue) && (n.status = I), i === se || i === le) return e.avail_out === 0 && (n.last_flush = -1), h;
			if (i === ce && (t === d ? o(n) : t !== m && (r(n, 0, 0, !1), t === f && (pe(n.head), n.lookahead === 0 && (n.strstart = 0, n.block_start = 0, n.insert = 0))), me(e), e.avail_out === 0)) return n.last_flush = -1, h;
		}
		return t === p ? n.wrap <= 0 ? g : (n.wrap === 2 ? (B(n, e.adler & 255), B(n, e.adler >> 8 & 255), B(n, e.adler >> 16 & 255), B(n, e.adler >> 24 & 255), B(n, e.total_in & 255), B(n, e.total_in >> 8 & 255), B(n, e.total_in >> 16 & 255), B(n, e.total_in >> 24 & 255)) : (ge(n, e.adler >>> 16), ge(n, e.adler & 65535)), me(e), n.wrap > 0 && (n.wrap = -n.wrap), n.pending === 0 ? g : h) : h;
	}, Z = (e) => {
		if (Y(e)) return _;
		let t = e.state.status;
		return e.state = null, t === oe ? L(e, v) : h;
	}, Ee = (e, t) => {
		let n = t.length;
		if (Y(e)) return _;
		let r = e.state, i = r.wrap;
		if (i === 2 || i === 1 && r.status !== F || r.lookahead) return _;
		if (i === 1 && (e.adler = s(e.adler, t, n, 0)), r.wrap = 0, n >= r.w_size) {
			i === 0 && (pe(r.head), r.strstart = 0, r.block_start = 0, r.insert = 0);
			let e = new Uint8Array(r.w_size);
			e.set(t.subarray(n - r.w_size, n), 0), t = e, n = r.w_size;
		}
		let a = e.avail_in, o = e.next_in, c = e.input;
		for (e.avail_in = n, e.next_in = 0, e.input = t, U(r); r.lookahead >= M;) {
			let e = r.strstart, t = r.lookahead - 2;
			do
				r.ins_h = z(r, r.ins_h, r.window[e + M - 1]), r.prev[e & r.w_mask] = r.head[r.ins_h], r.head[r.ins_h] = e, e++;
			while (--t);
			r.strstart = e, r.lookahead = 2, U(r);
		}
		return r.strstart += r.lookahead, r.block_start = r.strstart, r.insert = r.lookahead, r.lookahead = 0, r.match_length = r.prev_length = 2, r.match_available = 0, e.next_in = o, e.input = c, e.avail_in = a, r.wrap = i, h;
	};
	t.exports.deflateInit = we, t.exports.deflateInit2 = Ce, t.exports.deflateReset = xe, t.exports.deflateResetKeep = X, t.exports.deflateSetHeader = Se, t.exports.deflate = Te, t.exports.deflateEnd = Z, t.exports.deflateSetDictionary = Ee, t.exports.deflateInfo = "pako deflate (from Nodeca project)";
})), Be = /* @__PURE__ */ e(((e, t) => {
	var n = (e, t) => Object.prototype.hasOwnProperty.call(e, t);
	t.exports.assign = function(e) {
		let t = Array.prototype.slice.call(arguments, 1);
		for (; t.length;) {
			let r = t.shift();
			if (r) {
				if (typeof r != "object") throw TypeError(r + "must be non-object");
				for (let t in r) n(r, t) && (e[t] = r[t]);
			}
		}
		return e;
	}, t.exports.flattenChunks = (e) => {
		let t = 0;
		for (let n = 0, r = e.length; n < r; n++) t += e[n].length;
		let n = new Uint8Array(t);
		for (let t = 0, r = 0, i = e.length; t < i; t++) {
			let i = e[t];
			n.set(i, r), r += i.length;
		}
		return n;
	};
})), Ve = /* @__PURE__ */ e(((e, t) => {
	var n = !0;
	try {
		String.fromCharCode.apply(null, /* @__PURE__ */ new Uint8Array(1));
	} catch {
		n = !1;
	}
	var r = /* @__PURE__ */ new Uint8Array(256);
	for (let e = 0; e < 256; e++) r[e] = e >= 252 ? 6 : e >= 248 ? 5 : e >= 240 ? 4 : e >= 224 ? 3 : e >= 192 ? 2 : 1;
	r[254] = r[254] = 1, t.exports.string2buf = (e) => {
		if (typeof TextEncoder == "function" && TextEncoder.prototype.encode) return new TextEncoder().encode(e);
		let t, n, r, i, a, o = e.length, s = 0;
		for (i = 0; i < o; i++) n = e.charCodeAt(i), (n & 64512) == 55296 && i + 1 < o && (r = e.charCodeAt(i + 1), (r & 64512) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), i++)), s += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
		for (t = new Uint8Array(s), a = 0, i = 0; a < s; i++) n = e.charCodeAt(i), (n & 64512) == 55296 && i + 1 < o && (r = e.charCodeAt(i + 1), (r & 64512) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), i++)), n < 128 ? t[a++] = n : n < 2048 ? (t[a++] = 192 | n >>> 6, t[a++] = 128 | n & 63) : n < 65536 ? (t[a++] = 224 | n >>> 12, t[a++] = 128 | n >>> 6 & 63, t[a++] = 128 | n & 63) : (t[a++] = 240 | n >>> 18, t[a++] = 128 | n >>> 12 & 63, t[a++] = 128 | n >>> 6 & 63, t[a++] = 128 | n & 63);
		return t;
	};
	var i = (e, t) => {
		if (t < 65534 && e.subarray && n) return String.fromCharCode.apply(null, e.length === t ? e : e.subarray(0, t));
		let r = "";
		for (let n = 0; n < t; n++) r += String.fromCharCode(e[n]);
		return r;
	};
	t.exports.buf2string = (e, t) => {
		let n = t || e.length;
		if (typeof TextDecoder == "function" && TextDecoder.prototype.decode) return new TextDecoder().decode(e.subarray(0, t));
		let a, o, s = Array(n * 2);
		for (o = 0, a = 0; a < n;) {
			let t = e[a++];
			if (t < 128) {
				s[o++] = t;
				continue;
			}
			let i = r[t];
			if (i > 4) s[o++] = 65533, a += i - 1;
			else {
				for (t &= i === 2 ? 31 : i === 3 ? 15 : 7; i > 1 && a < n;) t = t << 6 | e[a++] & 63, i--;
				i > 1 ? s[o++] = 65533 : t < 65536 ? s[o++] = t : (t -= 65536, s[o++] = 55296 | t >> 10 & 1023, s[o++] = 56320 | t & 1023);
			}
		}
		return i(s, o);
	}, t.exports.utf8border = (e, t) => {
		t ||= e.length, t > e.length && (t = e.length);
		let n = t - 1;
		for (; n >= 0 && (e[n] & 192) == 128;) n--;
		return n < 0 || n === 0 ? t : n + r[e[n]] > t ? n : t;
	};
})), He = /* @__PURE__ */ e(((e, t) => {
	function n() {
		this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
	}
	t.exports = n;
})), Ue = /* @__PURE__ */ e(((e, t) => {
	var n = ze(), r = Be(), i = Ve(), a = Le(), o = He(), s = Object.prototype.toString, { Z_NO_FLUSH: c, Z_SYNC_FLUSH: l, Z_FULL_FLUSH: u, Z_FINISH: d, Z_OK: f, Z_STREAM_END: p, Z_DEFAULT_COMPRESSION: m, Z_DEFAULT_STRATEGY: h, Z_DEFLATED: g } = Re();
	function _(e) {
		this.options = r.assign({
			level: m,
			method: g,
			chunkSize: 16384,
			windowBits: 15,
			memLevel: 8,
			strategy: h
		}, e || {});
		let t = this.options;
		t.raw && t.windowBits > 0 ? t.windowBits = -t.windowBits : t.gzip && t.windowBits > 0 && t.windowBits < 16 && (t.windowBits += 16), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new o(), this.strm.avail_out = 0;
		let c = n.deflateInit2(this.strm, t.level, t.method, t.windowBits, t.memLevel, t.strategy);
		if (c !== f) throw Error(a[c]);
		if (t.header && n.deflateSetHeader(this.strm, t.header), t.dictionary) {
			let e;
			if (e = typeof t.dictionary == "string" ? i.string2buf(t.dictionary) : s.call(t.dictionary) === "[object ArrayBuffer]" ? new Uint8Array(t.dictionary) : t.dictionary, c = n.deflateSetDictionary(this.strm, e), c !== f) throw Error(a[c]);
			this._dict_set = !0;
		}
	}
	_.prototype.push = function(e, t) {
		let r = this.strm, a = this.options.chunkSize, o, m;
		if (this.ended) return !1;
		for (m = t === ~~t ? t : t === !0 ? d : c, r.input = typeof e == "string" ? i.string2buf(e) : s.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, r.next_in = 0, r.avail_in = r.input.length;;) if (r.avail_out === 0 && (r.output = new Uint8Array(a), r.next_out = 0, r.avail_out = a), (m === l || m === u) && r.avail_out <= 6) this.onData(r.output.subarray(0, r.next_out)), r.avail_out = 0;
		else {
			if (o = n.deflate(r, m), o === p) return r.next_out > 0 && this.onData(r.output.subarray(0, r.next_out)), o = n.deflateEnd(this.strm), this.onEnd(o), this.ended = !0, o === f;
			if (r.avail_out === 0) this.onData(r.output);
			else if (m > 0 && r.next_out > 0) this.onData(r.output.subarray(0, r.next_out)), r.avail_out = 0;
			else if (r.avail_in === 0) break;
		}
		return !0;
	}, _.prototype.onData = function(e) {
		this.chunks.push(e);
	}, _.prototype.onEnd = function(e) {
		e === f && (this.result = r.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
	};
	function v(e, t) {
		let n = new _(t);
		if (n.push(e, !0), n.err) throw n.msg || a[n.err];
		return n.result;
	}
	function y(e, t) {
		return t ||= {}, t.raw = !0, v(e, t);
	}
	function b(e, t) {
		return t ||= {}, t.gzip = !0, v(e, t);
	}
	t.exports.Deflate = _, t.exports.deflate = v, t.exports.deflateRaw = y, t.exports.gzip = b, t.exports.constants = Re();
})), We = /* @__PURE__ */ e(((e, t) => {
	var n = 16209;
	t.exports = function(e, t) {
		let r, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D = e.state;
		r = e.next_in, T = e.input, i = r + (e.avail_in - 5), a = e.next_out, E = e.output, o = a - (t - e.avail_out), s = a + (e.avail_out - 257), c = D.dmax, l = D.wsize, u = D.whave, d = D.wnext, f = D.window, p = D.hold, m = D.bits, h = D.lencode, g = D.distcode, _ = (1 << D.lenbits) - 1, v = (1 << D.distbits) - 1;
		top: do {
			m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = h[p & _];
			dolen: for (;;) {
				if (b = y >>> 24, p >>>= b, m -= b, b = y >>> 16 & 255, b === 0) E[a++] = y & 65535;
				else if (b & 16) {
					x = y & 65535, b &= 15, b && (m < b && (p += T[r++] << m, m += 8), x += p & (1 << b) - 1, p >>>= b, m -= b), m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = g[p & v];
					dodist: for (;;) {
						if (b = y >>> 24, p >>>= b, m -= b, b = y >>> 16 & 255, b & 16) {
							if (S = y & 65535, b &= 15, m < b && (p += T[r++] << m, m += 8, m < b && (p += T[r++] << m, m += 8)), S += p & (1 << b) - 1, S > c) {
								e.msg = "invalid distance too far back", D.mode = n;
								break top;
							}
							if (p >>>= b, m -= b, b = a - o, S > b) {
								if (b = S - b, b > u && D.sane) {
									e.msg = "invalid distance too far back", D.mode = n;
									break top;
								}
								if (C = 0, w = f, d === 0) {
									if (C += l - b, b < x) {
										x -= b;
										do
											E[a++] = f[C++];
										while (--b);
										C = a - S, w = E;
									}
								} else if (d < b) {
									if (C += l + d - b, b -= d, b < x) {
										x -= b;
										do
											E[a++] = f[C++];
										while (--b);
										if (C = 0, d < x) {
											b = d, x -= b;
											do
												E[a++] = f[C++];
											while (--b);
											C = a - S, w = E;
										}
									}
								} else if (C += d - b, b < x) {
									x -= b;
									do
										E[a++] = f[C++];
									while (--b);
									C = a - S, w = E;
								}
								for (; x > 2;) E[a++] = w[C++], E[a++] = w[C++], E[a++] = w[C++], x -= 3;
								x && (E[a++] = w[C++], x > 1 && (E[a++] = w[C++]));
							} else {
								C = a - S;
								do
									E[a++] = E[C++], E[a++] = E[C++], E[a++] = E[C++], x -= 3;
								while (x > 2);
								x && (E[a++] = E[C++], x > 1 && (E[a++] = E[C++]));
							}
						} else if (b & 64) {
							e.msg = "invalid distance code", D.mode = n;
							break top;
						} else {
							y = g[(y & 65535) + (p & (1 << b) - 1)];
							continue dodist;
						}
						break;
					}
				} else if (!(b & 64)) {
					y = h[(y & 65535) + (p & (1 << b) - 1)];
					continue dolen;
				} else if (b & 32) {
					D.mode = 16191;
					break top;
				} else {
					e.msg = "invalid literal/length code", D.mode = n;
					break top;
				}
				break;
			}
		} while (r < i && a < s);
		x = m >> 3, r -= x, m -= x << 3, p &= (1 << m) - 1, e.next_in = r, e.next_out = a, e.avail_in = r < i ? 5 + (i - r) : 5 - (r - i), e.avail_out = a < s ? 257 + (s - a) : 257 - (a - s), D.hold = p, D.bits = m;
	};
})), Ge = /* @__PURE__ */ e(((e, t) => {
	var n = new Uint16Array([
		3,
		4,
		5,
		6,
		7,
		8,
		9,
		10,
		11,
		13,
		15,
		17,
		19,
		23,
		27,
		31,
		35,
		43,
		51,
		59,
		67,
		83,
		99,
		115,
		131,
		163,
		195,
		227,
		258,
		0,
		0
	]), r = new Uint8Array([
		16,
		16,
		16,
		16,
		16,
		16,
		16,
		16,
		17,
		17,
		17,
		17,
		18,
		18,
		18,
		18,
		19,
		19,
		19,
		19,
		20,
		20,
		20,
		20,
		21,
		21,
		21,
		21,
		16,
		72,
		78
	]), i = new Uint16Array([
		1,
		2,
		3,
		4,
		5,
		7,
		9,
		13,
		17,
		25,
		33,
		49,
		65,
		97,
		129,
		193,
		257,
		385,
		513,
		769,
		1025,
		1537,
		2049,
		3073,
		4097,
		6145,
		8193,
		12289,
		16385,
		24577,
		0,
		0
	]), a = new Uint8Array([
		16,
		16,
		16,
		16,
		17,
		17,
		18,
		18,
		19,
		19,
		20,
		20,
		21,
		21,
		22,
		22,
		23,
		23,
		24,
		24,
		25,
		25,
		26,
		26,
		27,
		27,
		28,
		28,
		29,
		29,
		64,
		64
	]);
	t.exports = (e, t, o, s, c, l, u, d) => {
		let f = d.bits, p = 0, m = 0, h = 0, g = 0, _ = 0, v = 0, y = 0, b = 0, x = 0, S = 0, C, w, T, E, D, O = null, k, A = /* @__PURE__ */ new Uint16Array(16), j = /* @__PURE__ */ new Uint16Array(16), M = null, N, ee, P;
		for (p = 0; p <= 15; p++) A[p] = 0;
		for (m = 0; m < s; m++) A[t[o + m]]++;
		for (_ = f, g = 15; g >= 1 && A[g] === 0; g--);
		if (_ > g && (_ = g), g === 0) return c[l++] = 20971520, c[l++] = 20971520, d.bits = 1, 0;
		for (h = 1; h < g && A[h] === 0; h++);
		for (_ < h && (_ = h), b = 1, p = 1; p <= 15; p++) if (b <<= 1, b -= A[p], b < 0) return -1;
		if (b > 0 && (e === 0 || g !== 1)) return -1;
		for (j[1] = 0, p = 1; p < 15; p++) j[p + 1] = j[p] + A[p];
		for (m = 0; m < s; m++) t[o + m] !== 0 && (u[j[t[o + m]]++] = m);
		if (e === 0 ? (O = M = u, k = 20) : e === 1 ? (O = n, M = r, k = 257) : (O = i, M = a, k = 0), S = 0, m = 0, p = h, D = l, v = _, y = 0, T = -1, x = 1 << _, E = x - 1, e === 1 && x > 852 || e === 2 && x > 592) return 1;
		for (;;) {
			N = p - y, u[m] + 1 < k ? (ee = 0, P = u[m]) : u[m] >= k ? (ee = M[u[m] - k], P = O[u[m] - k]) : (ee = 96, P = 0), C = 1 << p - y, w = 1 << v, h = w;
			do
				w -= C, c[D + (S >> y) + w] = N << 24 | ee << 16 | P;
			while (w !== 0);
			for (C = 1 << p - 1; S & C;) C >>= 1;
			if (C === 0 ? S = 0 : (S &= C - 1, S += C), m++, --A[p] === 0) {
				if (p === g) break;
				p = t[o + u[m]];
			}
			if (p > _ && (S & E) !== T) {
				for (y === 0 && (y = _), D += h, v = p - y, b = 1 << v; v + y < g && (b -= A[v + y], !(b <= 0));) v++, b <<= 1;
				if (x += 1 << v, e === 1 && x > 852 || e === 2 && x > 592) return 1;
				T = S & E, c[T] = _ << 24 | v << 16 | D - l;
			}
		}
		return S !== 0 && (c[D + S] = p - y << 24 | 4194304), d.bits = _, 0;
	};
})), Ke = /* @__PURE__ */ e(((e, t) => {
	var n = Fe(), r = Ie(), i = We(), a = Ge(), o = 0, s = 1, c = 2, { Z_FINISH: l, Z_BLOCK: u, Z_TREES: d, Z_OK: f, Z_STREAM_END: p, Z_NEED_DICT: m, Z_STREAM_ERROR: h, Z_DATA_ERROR: g, Z_MEM_ERROR: _, Z_BUF_ERROR: v, Z_DEFLATED: y } = Re(), b = 16180, x = 16181, S = 16182, C = 16183, w = 16184, T = 16185, E = 16186, D = 16187, O = 16188, k = 16189, A = 16190, j = 16191, M = 16192, N = 16193, ee = 16194, P = 16195, F = 16196, te = 16197, ne = 16198, re = 16199, ie = 16200, ae = 16201, oe = 16202, I = 16203, se = 16204, ce = 16205, le = 16206, ue = 16207, de = 16208, L = 16209, fe = 16210, pe = 16211, R = 852, z = 592, me = 15, he = (e) => (e >>> 24 & 255) + (e >>> 8 & 65280) + ((e & 65280) << 8) + ((e & 255) << 24);
	function B() {
		this.strm = null, this.mode = 0, this.last = !1, this.wrap = 0, this.havedict = !1, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = /* @__PURE__ */ new Uint16Array(320), this.work = /* @__PURE__ */ new Uint16Array(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
	}
	var ge = (e) => {
		if (!e) return 1;
		let t = e.state;
		return +(!t || t.strm !== e || t.mode < b || t.mode > pe);
	}, V = (e) => {
		if (ge(e)) return h;
		let t = e.state;
		return e.total_in = e.total_out = t.total = 0, e.msg = "", t.wrap && (e.adler = t.wrap & 1), t.mode = b, t.last = 0, t.havedict = 0, t.flags = -1, t.dmax = 32768, t.head = null, t.hold = 0, t.bits = 0, t.lencode = t.lendyn = new Int32Array(R), t.distcode = t.distdyn = new Int32Array(z), t.sane = 1, t.back = -1, f;
	}, H = (e) => {
		if (ge(e)) return h;
		let t = e.state;
		return t.wsize = 0, t.whave = 0, t.wnext = 0, V(e);
	}, U = (e, t) => {
		let n;
		if (ge(e)) return h;
		let r = e.state;
		return t < 0 ? (n = 0, t = -t) : (n = (t >> 4) + 5, t < 48 && (t &= 15)), t && (t < 8 || t > 15) ? h : (r.window !== null && r.wbits !== t && (r.window = null), r.wrap = n, r.wbits = t, H(e));
	}, W = (e, t) => {
		if (!e) return h;
		let n = new B();
		e.state = n, n.strm = e, n.window = null, n.mode = b;
		let r = U(e, t);
		return r !== f && (e.state = null), r;
	}, G = (e) => W(e, me), _e = !0, K, q, ve = (e) => {
		if (_e) {
			K = /* @__PURE__ */ new Int32Array(512), q = /* @__PURE__ */ new Int32Array(32);
			let t = 0;
			for (; t < 144;) e.lens[t++] = 8;
			for (; t < 256;) e.lens[t++] = 9;
			for (; t < 280;) e.lens[t++] = 7;
			for (; t < 288;) e.lens[t++] = 8;
			for (a(s, e.lens, 0, 288, K, 0, e.work, { bits: 9 }), t = 0; t < 32;) e.lens[t++] = 5;
			a(c, e.lens, 0, 32, q, 0, e.work, { bits: 5 }), _e = !1;
		}
		e.lencode = K, e.lenbits = 9, e.distcode = q, e.distbits = 5;
	}, ye = (e, t, n, r) => {
		let i, a = e.state;
		return a.window === null && (a.wsize = 1 << a.wbits, a.wnext = 0, a.whave = 0, a.window = new Uint8Array(a.wsize)), r >= a.wsize ? (a.window.set(t.subarray(n - a.wsize, n), 0), a.wnext = 0, a.whave = a.wsize) : (i = a.wsize - a.wnext, i > r && (i = r), a.window.set(t.subarray(n - r, n - r + i), a.wnext), r -= i, r ? (a.window.set(t.subarray(n - r, n), 0), a.wnext = r, a.whave = a.wsize) : (a.wnext += i, a.wnext === a.wsize && (a.wnext = 0), a.whave < a.wsize && (a.whave += i))), 0;
	}, J = (e, t) => {
		let R, z, me, B, V, H, U, W, G, _e, K, q, J, be, Y = 0, X, xe, Se, Ce, we, Te, Z, Ee, Q = /* @__PURE__ */ new Uint8Array(4), De, Oe, ke = new Uint8Array([
			16,
			17,
			18,
			0,
			8,
			7,
			9,
			6,
			10,
			5,
			11,
			4,
			12,
			3,
			13,
			2,
			14,
			1,
			15
		]);
		if (ge(e) || !e.output || !e.input && e.avail_in !== 0) return h;
		R = e.state, R.mode === j && (R.mode = M), V = e.next_out, me = e.output, U = e.avail_out, B = e.next_in, z = e.input, H = e.avail_in, W = R.hold, G = R.bits, _e = H, K = U, Ee = f;
		inf_leave: for (;;) switch (R.mode) {
			case b:
				if (R.wrap === 0) {
					R.mode = M;
					break;
				}
				for (; G < 16;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if (R.wrap & 2 && W === 35615) {
					R.wbits === 0 && (R.wbits = 15), R.check = 0, Q[0] = W & 255, Q[1] = W >>> 8 & 255, R.check = r(R.check, Q, 2, 0), W = 0, G = 0, R.mode = x;
					break;
				}
				if (R.head && (R.head.done = !1), !(R.wrap & 1) || (((W & 255) << 8) + (W >> 8)) % 31) {
					e.msg = "incorrect header check", R.mode = L;
					break;
				}
				if ((W & 15) !== y) {
					e.msg = "unknown compression method", R.mode = L;
					break;
				}
				if (W >>>= 4, G -= 4, Z = (W & 15) + 8, R.wbits === 0 && (R.wbits = Z), Z > 15 || Z > R.wbits) {
					e.msg = "invalid window size", R.mode = L;
					break;
				}
				R.dmax = 1 << R.wbits, R.flags = 0, e.adler = R.check = 1, R.mode = W & 512 ? k : j, W = 0, G = 0;
				break;
			case x:
				for (; G < 16;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if (R.flags = W, (R.flags & 255) !== y) {
					e.msg = "unknown compression method", R.mode = L;
					break;
				}
				if (R.flags & 57344) {
					e.msg = "unknown header flags set", R.mode = L;
					break;
				}
				R.head && (R.head.text = W >> 8 & 1), R.flags & 512 && R.wrap & 4 && (Q[0] = W & 255, Q[1] = W >>> 8 & 255, R.check = r(R.check, Q, 2, 0)), W = 0, G = 0, R.mode = S;
			case S:
				for (; G < 32;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				R.head && (R.head.time = W), R.flags & 512 && R.wrap & 4 && (Q[0] = W & 255, Q[1] = W >>> 8 & 255, Q[2] = W >>> 16 & 255, Q[3] = W >>> 24 & 255, R.check = r(R.check, Q, 4, 0)), W = 0, G = 0, R.mode = C;
			case C:
				for (; G < 16;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				R.head && (R.head.xflags = W & 255, R.head.os = W >> 8), R.flags & 512 && R.wrap & 4 && (Q[0] = W & 255, Q[1] = W >>> 8 & 255, R.check = r(R.check, Q, 2, 0)), W = 0, G = 0, R.mode = w;
			case w:
				if (R.flags & 1024) {
					for (; G < 16;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					R.length = W, R.head && (R.head.extra_len = W), R.flags & 512 && R.wrap & 4 && (Q[0] = W & 255, Q[1] = W >>> 8 & 255, R.check = r(R.check, Q, 2, 0)), W = 0, G = 0;
				} else R.head && (R.head.extra = null);
				R.mode = T;
			case T:
				if (R.flags & 1024 && (q = R.length, q > H && (q = H), q && (R.head && (Z = R.head.extra_len - R.length, R.head.extra || (R.head.extra = new Uint8Array(R.head.extra_len)), R.head.extra.set(z.subarray(B, B + q), Z)), R.flags & 512 && R.wrap & 4 && (R.check = r(R.check, z, q, B)), H -= q, B += q, R.length -= q), R.length)) break inf_leave;
				R.length = 0, R.mode = E;
			case E:
				if (R.flags & 2048) {
					if (H === 0) break inf_leave;
					q = 0;
					do
						Z = z[B + q++], R.head && Z && R.length < 65536 && (R.head.name += String.fromCharCode(Z));
					while (Z && q < H);
					if (R.flags & 512 && R.wrap & 4 && (R.check = r(R.check, z, q, B)), H -= q, B += q, Z) break inf_leave;
				} else R.head && (R.head.name = null);
				R.length = 0, R.mode = D;
			case D:
				if (R.flags & 4096) {
					if (H === 0) break inf_leave;
					q = 0;
					do
						Z = z[B + q++], R.head && Z && R.length < 65536 && (R.head.comment += String.fromCharCode(Z));
					while (Z && q < H);
					if (R.flags & 512 && R.wrap & 4 && (R.check = r(R.check, z, q, B)), H -= q, B += q, Z) break inf_leave;
				} else R.head && (R.head.comment = null);
				R.mode = O;
			case O:
				if (R.flags & 512) {
					for (; G < 16;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					if (R.wrap & 4 && W !== (R.check & 65535)) {
						e.msg = "header crc mismatch", R.mode = L;
						break;
					}
					W = 0, G = 0;
				}
				R.head && (R.head.hcrc = R.flags >> 9 & 1, R.head.done = !0), e.adler = R.check = 0, R.mode = j;
				break;
			case k:
				for (; G < 32;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				e.adler = R.check = he(W), W = 0, G = 0, R.mode = A;
			case A:
				if (R.havedict === 0) return e.next_out = V, e.avail_out = U, e.next_in = B, e.avail_in = H, R.hold = W, R.bits = G, m;
				e.adler = R.check = 1, R.mode = j;
			case j: if (t === u || t === d) break inf_leave;
			case M:
				if (R.last) {
					W >>>= G & 7, G -= G & 7, R.mode = le;
					break;
				}
				for (; G < 3;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				switch (R.last = W & 1, W >>>= 1, --G, W & 3) {
					case 0:
						R.mode = N;
						break;
					case 1:
						if (ve(R), R.mode = re, t === d) {
							W >>>= 2, G -= 2;
							break inf_leave;
						}
						break;
					case 2:
						R.mode = F;
						break;
					case 3: e.msg = "invalid block type", R.mode = L;
				}
				W >>>= 2, G -= 2;
				break;
			case N:
				for (W >>>= G & 7, G -= G & 7; G < 32;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if ((W & 65535) != (W >>> 16 ^ 65535)) {
					e.msg = "invalid stored block lengths", R.mode = L;
					break;
				}
				if (R.length = W & 65535, W = 0, G = 0, R.mode = ee, t === d) break inf_leave;
			case ee: R.mode = P;
			case P:
				if (q = R.length, q) {
					if (q > H && (q = H), q > U && (q = U), q === 0) break inf_leave;
					me.set(z.subarray(B, B + q), V), H -= q, B += q, U -= q, V += q, R.length -= q;
					break;
				}
				R.mode = j;
				break;
			case F:
				for (; G < 14;) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if (R.nlen = (W & 31) + 257, W >>>= 5, G -= 5, R.ndist = (W & 31) + 1, W >>>= 5, G -= 5, R.ncode = (W & 15) + 4, W >>>= 4, G -= 4, R.nlen > 286 || R.ndist > 30) {
					e.msg = "too many length or distance symbols", R.mode = L;
					break;
				}
				R.have = 0, R.mode = te;
			case te:
				for (; R.have < R.ncode;) {
					for (; G < 3;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					R.lens[ke[R.have++]] = W & 7, W >>>= 3, G -= 3;
				}
				for (; R.have < 19;) R.lens[ke[R.have++]] = 0;
				if (R.lencode = R.lendyn, R.lenbits = 7, De = { bits: R.lenbits }, Ee = a(o, R.lens, 0, 19, R.lencode, 0, R.work, De), R.lenbits = De.bits, Ee) {
					e.msg = "invalid code lengths set", R.mode = L;
					break;
				}
				R.have = 0, R.mode = ne;
			case ne:
				for (; R.have < R.nlen + R.ndist;) {
					for (; Y = R.lencode[W & (1 << R.lenbits) - 1], X = Y >>> 24, xe = Y >>> 16 & 255, Se = Y & 65535, !(X <= G);) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					if (Se < 16) W >>>= X, G -= X, R.lens[R.have++] = Se;
					else {
						if (Se === 16) {
							for (Oe = X + 2; G < Oe;) {
								if (H === 0) break inf_leave;
								H--, W += z[B++] << G, G += 8;
							}
							if (W >>>= X, G -= X, R.have === 0) {
								e.msg = "invalid bit length repeat", R.mode = L;
								break;
							}
							Z = R.lens[R.have - 1], q = 3 + (W & 3), W >>>= 2, G -= 2;
						} else if (Se === 17) {
							for (Oe = X + 3; G < Oe;) {
								if (H === 0) break inf_leave;
								H--, W += z[B++] << G, G += 8;
							}
							W >>>= X, G -= X, Z = 0, q = 3 + (W & 7), W >>>= 3, G -= 3;
						} else {
							for (Oe = X + 7; G < Oe;) {
								if (H === 0) break inf_leave;
								H--, W += z[B++] << G, G += 8;
							}
							W >>>= X, G -= X, Z = 0, q = 11 + (W & 127), W >>>= 7, G -= 7;
						}
						if (R.have + q > R.nlen + R.ndist) {
							e.msg = "invalid bit length repeat", R.mode = L;
							break;
						}
						for (; q--;) R.lens[R.have++] = Z;
					}
				}
				if (R.mode === L) break;
				if (R.lens[256] === 0) {
					e.msg = "invalid code -- missing end-of-block", R.mode = L;
					break;
				}
				if (R.lenbits = 9, De = { bits: R.lenbits }, Ee = a(s, R.lens, 0, R.nlen, R.lencode, 0, R.work, De), R.lenbits = De.bits, Ee) {
					e.msg = "invalid literal/lengths set", R.mode = L;
					break;
				}
				if (R.distbits = 6, R.distcode = R.distdyn, De = { bits: R.distbits }, Ee = a(c, R.lens, R.nlen, R.ndist, R.distcode, 0, R.work, De), R.distbits = De.bits, Ee) {
					e.msg = "invalid distances set", R.mode = L;
					break;
				}
				if (R.mode = re, t === d) break inf_leave;
			case re: R.mode = ie;
			case ie:
				if (H >= 6 && U >= 258) {
					e.next_out = V, e.avail_out = U, e.next_in = B, e.avail_in = H, R.hold = W, R.bits = G, i(e, K), V = e.next_out, me = e.output, U = e.avail_out, B = e.next_in, z = e.input, H = e.avail_in, W = R.hold, G = R.bits, R.mode === j && (R.back = -1);
					break;
				}
				for (R.back = 0; Y = R.lencode[W & (1 << R.lenbits) - 1], X = Y >>> 24, xe = Y >>> 16 & 255, Se = Y & 65535, !(X <= G);) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if (xe && !(xe & 240)) {
					for (Ce = X, we = xe, Te = Se; Y = R.lencode[Te + ((W & (1 << Ce + we) - 1) >> Ce)], X = Y >>> 24, xe = Y >>> 16 & 255, Se = Y & 65535, !(Ce + X <= G);) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					W >>>= Ce, G -= Ce, R.back += Ce;
				}
				if (W >>>= X, G -= X, R.back += X, R.length = Se, xe === 0) {
					R.mode = ce;
					break;
				}
				if (xe & 32) {
					R.back = -1, R.mode = j;
					break;
				}
				if (xe & 64) {
					e.msg = "invalid literal/length code", R.mode = L;
					break;
				}
				R.extra = xe & 15, R.mode = ae;
			case ae:
				if (R.extra) {
					for (Oe = R.extra; G < Oe;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					R.length += W & (1 << R.extra) - 1, W >>>= R.extra, G -= R.extra, R.back += R.extra;
				}
				R.was = R.length, R.mode = oe;
			case oe:
				for (; Y = R.distcode[W & (1 << R.distbits) - 1], X = Y >>> 24, xe = Y >>> 16 & 255, Se = Y & 65535, !(X <= G);) {
					if (H === 0) break inf_leave;
					H--, W += z[B++] << G, G += 8;
				}
				if (!(xe & 240)) {
					for (Ce = X, we = xe, Te = Se; Y = R.distcode[Te + ((W & (1 << Ce + we) - 1) >> Ce)], X = Y >>> 24, xe = Y >>> 16 & 255, Se = Y & 65535, !(Ce + X <= G);) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					W >>>= Ce, G -= Ce, R.back += Ce;
				}
				if (W >>>= X, G -= X, R.back += X, xe & 64) {
					e.msg = "invalid distance code", R.mode = L;
					break;
				}
				R.offset = Se, R.extra = xe & 15, R.mode = I;
			case I:
				if (R.extra) {
					for (Oe = R.extra; G < Oe;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					R.offset += W & (1 << R.extra) - 1, W >>>= R.extra, G -= R.extra, R.back += R.extra;
				}
				if (R.offset > R.dmax) {
					e.msg = "invalid distance too far back", R.mode = L;
					break;
				}
				R.mode = se;
			case se:
				if (U === 0) break inf_leave;
				if (q = K - U, R.offset > q) {
					if (q = R.offset - q, q > R.whave && R.sane) {
						e.msg = "invalid distance too far back", R.mode = L;
						break;
					}
					q > R.wnext ? (q -= R.wnext, J = R.wsize - q) : J = R.wnext - q, q > R.length && (q = R.length), be = R.window;
				} else be = me, J = V - R.offset, q = R.length;
				q > U && (q = U), U -= q, R.length -= q;
				do
					me[V++] = be[J++];
				while (--q);
				R.length === 0 && (R.mode = ie);
				break;
			case ce:
				if (U === 0) break inf_leave;
				me[V++] = R.length, U--, R.mode = ie;
				break;
			case le:
				if (R.wrap) {
					for (; G < 32;) {
						if (H === 0) break inf_leave;
						H--, W |= z[B++] << G, G += 8;
					}
					if (K -= U, e.total_out += K, R.total += K, R.wrap & 4 && K && (e.adler = R.check = R.flags ? r(R.check, me, K, V - K) : n(R.check, me, K, V - K)), K = U, R.wrap & 4 && (R.flags ? W : he(W)) !== R.check) {
						e.msg = "incorrect data check", R.mode = L;
						break;
					}
					W = 0, G = 0;
				}
				R.mode = ue;
			case ue:
				if (R.wrap && R.flags) {
					for (; G < 32;) {
						if (H === 0) break inf_leave;
						H--, W += z[B++] << G, G += 8;
					}
					if (R.wrap & 4 && W !== (R.total | 0)) {
						e.msg = "incorrect length check", R.mode = L;
						break;
					}
					W = 0, G = 0;
				}
				R.mode = de;
			case de:
				Ee = p;
				break inf_leave;
			case L:
				Ee = g;
				break inf_leave;
			case fe: return _;
			case pe:
			default: return h;
		}
		return e.next_out = V, e.avail_out = U, e.next_in = B, e.avail_in = H, R.hold = W, R.bits = G, (R.wsize || K !== e.avail_out && R.mode < L && (R.mode < le || t !== l)) && ye(e, e.output, e.next_out, K - e.avail_out) ? (R.mode = fe, _) : (_e -= e.avail_in, K -= e.avail_out, e.total_in += _e, e.total_out += K, R.total += K, R.wrap & 4 && K && (e.adler = R.check = R.flags ? r(R.check, me, K, e.next_out - K) : n(R.check, me, K, e.next_out - K)), e.data_type = R.bits + (R.last ? 64 : 0) + (R.mode === j ? 128 : 0) + (R.mode === re || R.mode === ee ? 256 : 0), (_e === 0 && K === 0 || t === l) && Ee === f && (Ee = v), Ee);
	}, be = (e) => {
		if (ge(e)) return h;
		let t = e.state;
		return t.window &&= null, e.state = null, f;
	}, Y = (e, t) => {
		if (ge(e)) return h;
		let n = e.state;
		return n.wrap & 2 ? (n.head = t, t.done = !1, f) : h;
	}, X = (e, t) => {
		let r = t.length, i, a, o;
		return ge(e) || (i = e.state, i.wrap !== 0 && i.mode !== A) ? h : i.mode === A && (a = 1, a = n(a, t, r, 0), a !== i.check) ? g : (o = ye(e, t, r, r), o ? (i.mode = fe, _) : (i.havedict = 1, f));
	};
	t.exports.inflateReset = H, t.exports.inflateReset2 = U, t.exports.inflateResetKeep = V, t.exports.inflateInit = G, t.exports.inflateInit2 = W, t.exports.inflate = J, t.exports.inflateEnd = be, t.exports.inflateGetHeader = Y, t.exports.inflateSetDictionary = X, t.exports.inflateInfo = "pako inflate (from Nodeca project)";
})), qe = /* @__PURE__ */ e(((e, t) => {
	function n() {
		this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = !1;
	}
	t.exports = n;
})), Je = /* @__PURE__ */ e(((e, t) => {
	var n = Ke(), r = Be(), i = Ve(), a = Le(), o = He(), s = qe(), c = Object.prototype.toString, { Z_NO_FLUSH: l, Z_FINISH: u, Z_OK: d, Z_STREAM_END: f, Z_NEED_DICT: p, Z_STREAM_ERROR: m, Z_DATA_ERROR: h, Z_MEM_ERROR: g } = Re();
	function _(e) {
		this.options = r.assign({
			chunkSize: 65536,
			windowBits: 15,
			to: ""
		}, e || {});
		let t = this.options;
		t.raw && t.windowBits >= 0 && t.windowBits < 16 && (t.windowBits = -t.windowBits, t.windowBits === 0 && (t.windowBits = -15)), t.windowBits >= 0 && t.windowBits < 16 && !(e && e.windowBits) && (t.windowBits += 32), t.windowBits > 15 && t.windowBits < 48 && (t.windowBits & 15 || (t.windowBits |= 15)), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new o(), this.strm.avail_out = 0;
		let l = n.inflateInit2(this.strm, t.windowBits);
		if (l !== d || (this.header = new s(), n.inflateGetHeader(this.strm, this.header), t.dictionary && (typeof t.dictionary == "string" ? t.dictionary = i.string2buf(t.dictionary) : c.call(t.dictionary) === "[object ArrayBuffer]" && (t.dictionary = new Uint8Array(t.dictionary)), t.raw && (l = n.inflateSetDictionary(this.strm, t.dictionary), l !== d)))) throw Error(a[l]);
	}
	_.prototype.push = function(e, t) {
		let r = this.strm, a = this.options.chunkSize, o = this.options.dictionary, s, _, v;
		if (this.ended) return !1;
		for (_ = t === ~~t ? t : t === !0 ? u : l, r.input = c.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, r.next_in = 0, r.avail_in = r.input.length;;) {
			for (r.avail_out === 0 && (r.output = new Uint8Array(a), r.next_out = 0, r.avail_out = a), s = n.inflate(r, _), s === p && o && (s = n.inflateSetDictionary(r, o), s === d ? s = n.inflate(r, _) : s === h && (s = p)); r.avail_in > 0 && s === f && r.state.wrap > 0 && e[r.next_in] !== 0;) n.inflateReset(r), s = n.inflate(r, _);
			switch (s) {
				case m:
				case h:
				case p:
				case g: return this.onEnd(s), this.ended = !0, !1;
			}
			if (v = r.avail_out, r.next_out && (r.avail_out === 0 || s === f)) {
				if (this.options.to === "string") {
					let e = i.utf8border(r.output, r.next_out), t = r.next_out - e, n = i.buf2string(r.output, e);
					r.next_out = t, r.avail_out = a - t, t && r.output.set(r.output.subarray(e, e + t), 0), this.onData(n);
				} else this.onData(r.output.length === r.next_out ? r.output : r.output.subarray(0, r.next_out));
			}
			if (s !== d || v !== 0) {
				if (s === f) return s = n.inflateEnd(this.strm), this.onEnd(s), this.ended = !0, !0;
				if (r.avail_in === 0) break;
			}
		}
		return !0;
	}, _.prototype.onData = function(e) {
		this.chunks.push(e);
	}, _.prototype.onEnd = function(e) {
		e === d && (this.result = this.options.to === "string" ? this.chunks.join("") : r.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
	};
	function v(e, t) {
		let n = new _(t);
		if (n.push(e), n.err) throw n.msg || a[n.err];
		return n.result;
	}
	function y(e, t) {
		return t ||= {}, t.raw = !0, v(e, t);
	}
	t.exports.Inflate = _, t.exports.inflate = v, t.exports.inflateRaw = y, t.exports.ungzip = v, t.exports.constants = Re();
})), Ye = /* @__PURE__ */ e(((e, t) => {
	var { Deflate: n, deflate: r, deflateRaw: i, gzip: a } = Ue(), { Inflate: o, inflate: s, inflateRaw: c, ungzip: l } = Je(), u = Re();
	t.exports.Deflate = n, t.exports.deflate = r, t.exports.deflateRaw = i, t.exports.gzip = a, t.exports.Inflate = o, t.exports.inflate = s, t.exports.inflateRaw = c, t.exports.ungzip = l, t.exports.constants = u;
})), Xe = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decodeJpeg = x;
	var t = new Int32Array([
		0,
		1,
		8,
		16,
		9,
		2,
		3,
		10,
		17,
		24,
		32,
		25,
		18,
		11,
		4,
		5,
		12,
		19,
		26,
		33,
		40,
		48,
		41,
		34,
		27,
		20,
		13,
		6,
		7,
		14,
		21,
		28,
		35,
		42,
		49,
		56,
		57,
		50,
		43,
		36,
		29,
		22,
		15,
		23,
		30,
		37,
		44,
		51,
		58,
		59,
		52,
		45,
		38,
		31,
		39,
		46,
		53,
		60,
		61,
		54,
		47,
		55,
		62,
		63
	]), n = 4017, r = 799, i = 3406, a = 2276, o = 1567, s = 3784, c = 5793, l = 2896, u = 100, d = 67108864, f = 0, p = d;
	function m(e) {
		if (!isFinite(e) || e < 0) throw Error(`Invalid memory allocation size (${e})`);
		let t = f + e;
		if (t > p) {
			let e = Math.ceil((t - p) / 1024 / 1024);
			throw Error(`Max memory limit exceeded by at least ${e}MB`);
		}
		f = t;
	}
	function h(e, t) {
		let n = 16;
		for (; n > 0 && !e[n - 1];) n--;
		let r = [{
			children: [],
			index: 0
		}], i = 0, a = r[0];
		for (let o = 0; o < n; o++) {
			for (let n = 0; n < e[o]; n++) {
				for (a = r.pop(), a.children[a.index] = t[i]; a.index > 0;) {
					if (r.length === 0) throw Error("Could not recreate Huffman Table");
					a = r.pop();
				}
				for (a.index++, r.push(a); r.length <= o;) {
					let e = {
						children: [],
						index: 0
					};
					r.push(e), a.children[a.index] = e.children, a = e;
				}
				i++;
			}
			if (o + 1 < n) {
				let e = {
					children: [],
					index: 0
				};
				r.push(e), a.children[a.index] = e.children, a = e;
			}
		}
		return r[0].children;
	}
	function g(e, n, r, i, a, o, s, c, l) {
		let u = r.mcusPerLine, d = r.progressive, f = n, p = 0, m = 0;
		function h() {
			if (m > 0) return m--, p >> m & 1;
			if (p = e[n++], p == 255) {
				let t = e[n++];
				if (t) throw Error(`unexpected marker: ${(p << 8 | t).toString(16)}`);
			}
			return m = 7, p >>> 7;
		}
		function g(e) {
			if (!e) throw Error("Missing Huffman table");
			let t = e;
			for (;;) {
				if (t = t[h()], typeof t == "number") return t;
				if (t === void 0) throw Error("invalid huffman sequence");
			}
		}
		function _(e) {
			let t = 0;
			for (; e > 0;) t = t << 1 | h(), e--;
			return t;
		}
		function v(e) {
			let t = _(e);
			return t >= 1 << e - 1 ? t : t + (-1 << e) + 1;
		}
		function y(e, n) {
			let r = g(e.huffmanTableDC), i = r === 0 ? 0 : v(r);
			n[0] = e.pred += i;
			let a = 1;
			for (; a < 64;) {
				let r = g(e.huffmanTableAC), i = r & 15, o = r >> 4;
				if (i === 0) {
					if (o < 15) break;
					a += 16;
					continue;
				}
				a += o;
				let s = t[a];
				n[s] = v(i), a++;
			}
		}
		function b(e, t) {
			let n = g(e.huffmanTableDC), r = n === 0 ? 0 : v(n) << l;
			t[0] = e.pred += r;
		}
		function x(e, t) {
			t[0] |= h() << l;
		}
		let S = 0;
		function C(e, n) {
			if (S > 0) {
				S--;
				return;
			}
			let r = o, i = s;
			for (; r <= i;) {
				let i = g(e.huffmanTableAC), a = i & 15, o = i >> 4;
				if (a === 0) {
					if (o < 15) {
						S = _(o) + (1 << o) - 1;
						break;
					}
					r += 16;
					continue;
				}
				r += o;
				let s = t[r];
				n[s] = v(a) * (1 << l), r++;
			}
		}
		let w = 0, T = 0;
		function E(e, n) {
			let r = o, i = s, a = 0;
			for (; r <= i;) {
				let i = t[r], o = n[i] < 0 ? -1 : 1;
				switch (w) {
					case 0:
						let t = g(e.huffmanTableAC), r = t & 15;
						if (a = t >> 4, r === 0) a < 15 ? (S = _(a) + (1 << a), w = 4) : (a = 16, w = 1);
						else {
							if (r !== 1) throw Error("invalid ACn encoding");
							T = v(r), w = a ? 2 : 3;
						}
						continue;
					case 1:
					case 2:
						n[i] ? n[i] += (h() << l) * o : (a--, a === 0 && (w = w == 2 ? 3 : 0));
						break;
					case 3:
						n[i] ? n[i] += (h() << l) * o : (n[i] = T << l, w = 0);
						break;
					case 4: n[i] && (n[i] += (h() << l) * o);
				}
				r++;
			}
			w === 4 && (S--, S === 0 && (w = 0));
		}
		function D(e, t, n, r, i) {
			let a = n / u | 0, o = n % u, s = a * e.v + r, c = o * e.h + i;
			e.blocks[s] !== void 0 && t(e, e.blocks[s][c]);
		}
		function O(e, t, n) {
			let r = n / e.blocksPerLine | 0, i = n % e.blocksPerLine;
			e.blocks[r] !== void 0 && t(e, e.blocks[r][i]);
		}
		let k = i.length, A, j;
		j = d ? o === 0 ? c === 0 ? b : x : c === 0 ? C : E : y;
		let M = 0, N;
		if (N = k == 1 ? i[0].blocksPerLine * i[0].blocksPerColumn : u * r.mcusPerColumn, !isFinite(N) || N < 0) throw Error("Invalid number of MCUs");
		a ||= N;
		let ee, P, F;
		for (; M < N;) {
			for (let e = 0; e < k; e++) i[e].pred = 0;
			if (S = 0, k == 1) {
				A = i[0];
				for (let e = 0; e < a && (O(A, j, M), M++, M !== N); e++);
			} else for (let e = 0; e < a; e++) {
				for (let e = 0; e < k; e++) {
					A = i[e], ee = A.h, P = A.v;
					for (let e = 0; e < P; e++) for (let t = 0; t < ee; t++) D(A, j, M, e, t);
				}
				if (M++, M === N) break;
			}
			if (M === N) do {
				if (e[n] === 255 && e[n + 1] !== 0) break;
				n += 1;
			} while (n < e.length - 2);
			if (m = 0, F = e[n] << 8 | e[n + 1], F < 65280) throw Error("marker was not found");
			if (F >= 65488 && F <= 65495) n += 2;
			else break;
		}
		return n - f;
	}
	function _(e) {
		let t = [], u = e.blocksPerLine, d = e.blocksPerColumn, f = u << 3, p = /* @__PURE__ */ new Int32Array(64), h = /* @__PURE__ */ new Uint8Array(64);
		function g(t, u, d) {
			let f = e.quantizationTable;
			if (!f) throw Error("Missing quantization table");
			let p = d;
			for (let e = 0; e < 64; e++) p[e] = t[e] * f[e];
			for (let e = 0; e < 8; ++e) {
				let t = 8 * e;
				if (p[1 + t] == 0 && p[2 + t] == 0 && p[3 + t] == 0 && p[4 + t] == 0 && p[5 + t] == 0 && p[6 + t] == 0 && p[7 + t] == 0) {
					let e = c * p[0 + t] + 512 >> 10;
					p[0 + t] = e, p[1 + t] = e, p[2 + t] = e, p[3 + t] = e, p[4 + t] = e, p[5 + t] = e, p[6 + t] = e, p[7 + t] = e;
					continue;
				}
				let u = c * p[0 + t] + 128 >> 8, d = c * p[4 + t] + 128 >> 8, f = p[2 + t], m = p[6 + t], h = l * (p[1 + t] - p[7 + t]) + 128 >> 8, g = l * (p[1 + t] + p[7 + t]) + 128 >> 8, _ = p[3 + t] << 4, v = p[5 + t] << 4, y = u - d + 1 >> 1;
				u = u + d + 1 >> 1, d = y, y = f * s + m * o + 128 >> 8, f = f * o - m * s + 128 >> 8, m = y, y = h - v + 1 >> 1, h = h + v + 1 >> 1, v = y, y = g + _ + 1 >> 1, _ = g - _ + 1 >> 1, g = y, y = u - m + 1 >> 1, u = u + m + 1 >> 1, m = y, y = d - f + 1 >> 1, d = d + f + 1 >> 1, f = y, y = h * a + g * i + 2048 >> 12, h = h * i - g * a + 2048 >> 12, g = y, y = _ * r + v * n + 2048 >> 12, _ = _ * n - v * r + 2048 >> 12, v = y, p[0 + t] = u + g, p[7 + t] = u - g, p[1 + t] = d + v, p[6 + t] = d - v, p[2 + t] = f + _, p[5 + t] = f - _, p[3 + t] = m + h, p[4 + t] = m - h;
			}
			for (let e = 0; e < 8; ++e) {
				let t = e;
				if (p[8 + t] == 0 && p[16 + t] == 0 && p[24 + t] == 0 && p[32 + t] == 0 && p[40 + t] == 0 && p[48 + t] == 0 && p[56 + t] == 0) {
					let n = c * d[e + 0] + 8192 >> 14;
					p[0 + t] = n, p[8 + t] = n, p[16 + t] = n, p[24 + t] = n, p[32 + t] = n, p[40 + t] = n, p[48 + t] = n, p[56 + t] = n;
					continue;
				}
				let u = c * p[0 + t] + 2048 >> 12, f = c * p[32 + t] + 2048 >> 12, m = p[16 + t], h = p[48 + t], g = l * (p[8 + t] - p[56 + t]) + 2048 >> 12, _ = l * (p[8 + t] + p[56 + t]) + 2048 >> 12, v = p[24 + t], y = p[40 + t], b = u - f + 1 >> 1;
				u = u + f + 1 >> 1, f = b, b = m * s + h * o + 2048 >> 12, m = m * o - h * s + 2048 >> 12, h = b, b = g - y + 1 >> 1, g = g + y + 1 >> 1, y = b, b = _ + v + 1 >> 1, v = _ - v + 1 >> 1, _ = b, b = u - h + 1 >> 1, u = u + h + 1 >> 1, h = b, b = f - m + 1 >> 1, f = f + m + 1 >> 1, m = b, b = g * a + _ * i + 2048 >> 12, g = g * i - _ * a + 2048 >> 12, _ = b, b = v * r + y * n + 2048 >> 12, v = v * n - y * r + 2048 >> 12, y = b, p[0 + t] = u + _, p[56 + t] = u - _, p[8 + t] = f + y, p[48 + t] = f - y, p[16 + t] = m + v, p[40 + t] = m - v, p[24 + t] = h + g, p[32 + t] = h - g;
			}
			for (let e = 0; e < 64; ++e) {
				let t = 128 + (p[e] + 8 >> 4);
				u[e] = t < 0 ? 0 : t > 255 ? 255 : t;
			}
		}
		m(f * d * 8);
		for (let n = 0; n < d; n++) {
			let r = n << 3;
			for (let e = 0; e < 8; e++) t.push(new Uint8Array(f));
			for (let i = 0; i < u; i++) {
				g(e.blocks[n][i], h, p);
				let a = 0, o = i << 3;
				for (let e = 0; e < 8; e++) {
					let n = t[r + e];
					for (let e = 0; e < 8; e++) n[o + e] = h[a++];
				}
			}
		}
		return t;
	}
	function v(e) {
		return e < 0 ? 0 : e > 255 ? 255 : e;
	}
	function y(e) {
		let n = {
			width: 0,
			height: 0,
			adobe: void 0,
			components: [],
			exifBuffer: void 0,
			jfif: void 0
		}, r = u * 1e3 * 1e3, i = 0;
		function a() {
			let t = e[i] << 8 | e[i + 1];
			return i += 2, t;
		}
		function o() {
			let t = a(), n = e.subarray(i, i + t - 2);
			return i += n.length, n;
		}
		function s(e) {
			let t = 0, n = 0;
			for (let r in e.components) if (e.components.hasOwnProperty(r)) {
				let i = e.components[r];
				t < i.h && (t = i.h), n < i.v && (n = i.v);
			}
			let r = Math.ceil(e.samplesPerLine / 8 / t), i = Math.ceil(e.scanLines / 8 / n);
			for (let a in e.components) if (e.components.hasOwnProperty(a)) {
				let o = e.components[a], s = Math.ceil(Math.ceil(e.samplesPerLine / 8) * o.h / t), c = Math.ceil(Math.ceil(e.scanLines / 8) * o.v / n), l = r * o.h, u = i * o.v, d = u * l, f = [];
				m(d * 256);
				for (let e = 0; e < u; e++) {
					let e = [];
					for (let t = 0; t < l; t++) e.push(/* @__PURE__ */ new Int32Array(64));
					f.push(e);
				}
				o.blocksPerLine = s, o.blocksPerColumn = c, o.blocks = f;
			}
			e.maxH = t, e.maxV = n, e.mcusPerLine = r, e.mcusPerColumn = i;
		}
		let c = null, l = null, d, f = 0, p = [], v = [], y = [], b = [], x = a(), S = -1;
		if (x != 65496) throw Error("SOI not found");
		for (x = a(); x != 65497;) {
			switch (x) {
				case 65280: break;
				case 65504:
				case 65505:
				case 65506:
				case 65507:
				case 65508:
				case 65509:
				case 65510:
				case 65511:
				case 65512:
				case 65513:
				case 65514:
				case 65515:
				case 65516:
				case 65517:
				case 65518:
				case 65519:
				case 65534: {
					let e = o();
					x === 65504 && e[0] === 74 && e[1] === 70 && e[2] === 73 && e[3] === 70 && e[4] === 0 && (c = {
						version: {
							major: e[5],
							minor: e[6]
						},
						densityUnits: e[7],
						xDensity: e[8] << 8 | e[9],
						yDensity: e[10] << 8 | e[11],
						thumbWidth: e[12],
						thumbHeight: e[13],
						thumbData: e.subarray(14, 14 + 3 * e[12] * e[13])
					}), x === 65505 && e[0] === 69 && e[1] === 120 && e[2] === 105 && e[3] === 102 && e[4] === 0 && (n.exifBuffer = e.subarray(5, e.length)), x === 65518 && e[0] === 65 && e[1] === 100 && e[2] === 111 && e[3] === 98 && e[4] === 101 && e[5] === 0 && (l = {
						version: e[6],
						flags0: e[7] << 8 | e[8],
						flags1: e[9] << 8 | e[10],
						transformCode: e[11]
					});
					break;
				}
				case 65499: {
					let n = a() + i - 2;
					for (; i < n;) {
						let n = e[i++];
						m(256);
						let r = /* @__PURE__ */ new Int32Array(64);
						if (!(n >> 4)) for (let n = 0; n < 64; n++) {
							let a = t[n];
							r[a] = e[i++];
						}
						else if (n >> 4 == 1) for (let e = 0; e < 64; e++) {
							let n = t[e];
							r[n] = a();
						}
						else throw Error("DQT: invalid table spec");
						p[n & 15] = r;
					}
					break;
				}
				case 65472:
				case 65473:
				case 65474: {
					a(), d = {
						extended: x === 65473,
						progressive: x === 65474,
						precision: e[i++],
						scanLines: a(),
						samplesPerLine: a(),
						components: {},
						componentsOrder: [],
						maxH: 0,
						maxV: 0,
						mcusPerLine: 0,
						mcusPerColumn: 0
					};
					let t = d.scanLines * d.samplesPerLine;
					if (t > r) {
						let e = Math.ceil((t - r) / 1e6);
						throw Error(`maxResolutionInMP limit exceeded by ${e}MP`);
					}
					let n = e[i++];
					if (!n) throw Error("SOF: no components in frame");
					for (let t = 0; t < n; t++) {
						let t = e[i], n = e[i + 1] >> 4, r = e[i + 1] & 15;
						if (n < 1 || n > 4 || r < 1 || r > 4) throw Error(`SOF: invalid sampling factors (${n}x${r})`);
						let a = e[i + 2];
						d.componentsOrder.push(t), d.components[t] = {
							h: n,
							v: r,
							quantizationIdx: a,
							blocksPerColumn: 0,
							blocksPerLine: 0,
							blocks: [],
							pred: 0
						}, i += 3;
					}
					s(d), v.push(d);
					break;
				}
				case 65476: {
					let t = a();
					for (let n = 2; n < t;) {
						let t = e[i++], r = /* @__PURE__ */ new Uint8Array(16), a = 0;
						for (let t = 0; t < 16; t++, i++) a += r[t] = e[i];
						m(16 + a);
						let o = new Uint8Array(a);
						for (let t = 0; t < a; t++, i++) o[t] = e[i];
						n += 17 + a;
						let s = t & 15, c = t >> 4 ? y : b;
						c[s] = h(r, o);
					}
					break;
				}
				case 65501:
					a(), f = a();
					break;
				case 65500:
					a(), a();
					break;
				case 65498: {
					if (!d) throw Error("SOS: scan before frame header (SOF)");
					a();
					let t = e[i++], n = [];
					for (let r = 0; r < t; r++) {
						let t = e[i++], r = d.components[t];
						if (!r) throw Error(`SOS: component ${t} not found in frame`);
						let a = e[i++];
						r.huffmanTableDC = b[a >> 4], r.huffmanTableAC = y[a & 15], n.push(r);
					}
					let r = e[i++], o = e[i++], s = e[i++], c = g(e, i, d, n, f, r, o, s >> 4, s & 15);
					i += c;
					break;
				}
				case 65535:
					e[i] !== 255 && i--;
					break;
				default:
					if (e[i - 3] == 255 && e[i - 2] >= 192 && e[i - 2] <= 254) {
						i -= 3;
						break;
					}
					if (x === 224 || x == 225) {
						if (S !== -1) throw Error(`first unknown JPEG marker at offset ${S.toString(16)}, second unknown JPEG marker ${x.toString(16)} at offset ${(i - 1).toString(16)}`);
						S = i - 1;
						let t = a();
						if (e[i + t - 2] === 255) {
							i += t - 2;
							break;
						}
					}
					throw Error("unknown JPEG marker " + x.toString(16));
			}
			x = a();
		}
		if (v.length != 1) throw Error("only single frame JPEGs supported");
		for (let e = 0; e < v.length; e++) {
			let t = v[e].components;
			for (let e of Object.keys(t)) {
				let n = t[+e], r = p[n.quantizationIdx];
				if (!r) throw Error(`Missing quantization table ${n.quantizationIdx}`);
				n.quantizationTable = r;
			}
		}
		n.width = d.samplesPerLine, n.height = d.scanLines, n.jfif = c, n.adobe = l, n.components = [];
		for (let e = 0; e < d.componentsOrder.length; e++) {
			let t = d.components[d.componentsOrder[e]];
			n.components.push({
				lines: _(t),
				scaleX: t.h / d.maxH,
				scaleY: t.v / d.maxV
			});
		}
		return n;
	}
	function b(e) {
		let t = 0, n = !1, r = e.width, i = e.height, a = r * i * e.components.length;
		m(a);
		let o = new Uint8Array(a);
		switch (e.components.length) {
			case 1: {
				let n = e.components[0];
				for (let e = 0; e < i; e++) {
					let i = n.lines[0 | e * n.scaleY];
					for (let e = 0; e < r; e++) {
						let r = i[0 | e * n.scaleX];
						o[t++] = r;
					}
				}
				break;
			}
			case 2: {
				let n = e.components[0], a = e.components[1];
				for (let e = 0; e < i; e++) {
					let i = n.lines[0 | e * n.scaleY], s = a.lines[0 | e * a.scaleY];
					for (let e = 0; e < r; e++) {
						let r = i[0 | e * n.scaleX];
						o[t++] = r;
						let c = s[0 | e * a.scaleX];
						o[t++] = c;
					}
				}
				break;
			}
			case 3: {
				n = e.jfif ? !0 : !e.adobe || !!e.adobe.transformCode;
				let a = e.components[0], s = e.components[1], c = e.components[2];
				for (let e = 0; e < i; e++) {
					let i = a.lines[0 | e * a.scaleY], l = s.lines[0 | e * s.scaleY], u = c.lines[0 | e * c.scaleY];
					for (let e = 0; e < r; e++) {
						let r, d, f, p, m, h;
						n ? (r = i[0 | e * a.scaleX], d = l[0 | e * s.scaleX], f = u[0 | e * c.scaleX], p = v(r + 1.402 * (f - 128)), m = v(r - .3441363 * (d - 128) - .71413636 * (f - 128)), h = v(r + 1.772 * (d - 128))) : (p = i[0 | e * a.scaleX], m = l[0 | e * s.scaleX], h = u[0 | e * c.scaleX]), o[t++] = p, o[t++] = m, o[t++] = h;
					}
				}
				break;
			}
			case 4: {
				if (!e.adobe) throw Error("Unsupported color mode (4 components)");
				n = !1, e.adobe && e.adobe.transformCode && (n = !0);
				let a = e.components[0], s = e.components[1], c = e.components[2], l = e.components[3];
				for (let e = 0; e < i; e++) {
					let i = a.lines[0 | e * a.scaleY], u = s.lines[0 | e * s.scaleY], d = c.lines[0 | e * c.scaleY], f = l.lines[0 | e * l.scaleY];
					for (let e = 0; e < r; e++) {
						let r, p, m, h, g, _, y;
						n ? (r = i[0 | e * a.scaleX], p = u[0 | e * s.scaleX], m = d[0 | e * c.scaleX], h = f[0 | e * l.scaleX], g = 255 - v(r + 1.402 * (m - 128)), _ = 255 - v(r - .3441363 * (p - 128) - .71413636 * (m - 128)), y = 255 - v(r + 1.772 * (p - 128))) : (g = i[0 | e * a.scaleX], _ = u[0 | e * s.scaleX], y = d[0 | e * c.scaleX], h = f[0 | e * l.scaleX]), o[t++] = 255 - g, o[t++] = 255 - _, o[t++] = 255 - y, o[t++] = 255 - h;
					}
				}
				break;
			}
			default: throw Error("Unsupported color mode");
		}
		return o;
	}
	function x(e, t, n) {
		if (f = 0, p = n === void 0 ? d : Math.min(d, Math.max(0, n)), e.length === 0) throw Error("Empty jpeg buffer");
		let r = y(e);
		m(r.width * r.height * 4);
		let i = b(r), a = t(r.width, r.height), o = a.width, s = a.height, c = a.data, l = 0, u = 0;
		switch (r.components.length) {
			case 1:
				for (let e = 0; e < s; e++) for (let e = 0; e < o; e++) {
					let e = i[l++];
					c[u++] = e, c[u++] = e, c[u++] = e, c[u++] = 255;
				}
				break;
			case 2:
				for (let e = 0; e < s; e++) for (let e = 0; e < o; e++) {
					let e = i[l++], t = i[l++];
					c[u++] = e, c[u++] = e, c[u++] = e, c[u++] = t;
				}
				break;
			case 3:
				for (let e = 0; e < s; e++) for (let e = 0; e < o; e++) {
					let e = i[l++], t = i[l++], n = i[l++];
					c[u++] = e, c[u++] = t, c[u++] = n, c[u++] = 255;
				}
				break;
			case 4:
				for (let e = 0; e < s; e++) for (let e = 0; e < o; e++) {
					let e = i[l++], t = i[l++], n = i[l++], r = i[l++], a = 255 - v(e * (1 - r / 255) + r), o = 255 - v(t * (1 - r / 255) + r), s = 255 - v(n * (1 - r / 255) + r);
					c[u++] = a, c[u++] = o, c[u++] = s, c[u++] = 255;
				}
				break;
			default: throw Error("Unsupported color mode");
		}
		return a;
	}
})), Ze = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createImageData = e.createCanvas = e.MaskParams = e.LayerMaskFlags = e.ColorSpace = e.largeAdditionalInfoKeys = e.largeAdditionalInfoKeysObserved = e.layerColors = e.toBlendMode = e.fromBlendMode = e.MOCK_HANDLERS = void 0, e.revMap = r, e.createEnum = i, e.offsetForChannel = c, e.normalizeLabAB = l, e.denormalizeLabAB = u, e.clamp = d, e.hasAlpha = f, e.cmykToRgbValues = p, e.rgbToCmykValues = b, e.resetImageData = x, e.imageDataToCanvas = S, e.decodeBitmap = C, e.writeDataRaw = w, e.writeDataRLE = T, e.planarToBytes = E, e.writeDataRLEBytes = D, e.writeDataZipWithPrediction = O, e.writeDataZipWithoutPrediction = k, e.createCanvasFromData = A, e.initializeCanvas = M;
	var t = Ye(), n = Xe();
	e.MOCK_HANDLERS = !1, e.fromBlendMode = {}, e.toBlendMode = {
		pass: "pass through",
		norm: "normal",
		diss: "dissolve",
		dark: "darken",
		"mul ": "multiply",
		idiv: "color burn",
		lbrn: "linear burn",
		dkCl: "darker color",
		lite: "lighten",
		scrn: "screen",
		"div ": "color dodge",
		lddg: "linear dodge",
		lgCl: "lighter color",
		over: "overlay",
		sLit: "soft light",
		hLit: "hard light",
		vLit: "vivid light",
		lLit: "linear light",
		pLit: "pin light",
		hMix: "hard mix",
		diff: "difference",
		smud: "exclusion",
		fsub: "subtract",
		fdiv: "divide",
		"hue ": "hue",
		"sat ": "saturation",
		colr: "color",
		"lum ": "luminosity"
	}, Object.keys(e.toBlendMode).forEach((t) => e.fromBlendMode[e.toBlendMode[t]] = t), e.layerColors = [
		"none",
		"red",
		"orange",
		"yellow",
		"green",
		"blue",
		"violet",
		"gray",
		"seafoam",
		"indigo",
		"magenta",
		"fuchsia"
	], e.largeAdditionalInfoKeysObserved = [
		"lnk3",
		"lnkE",
		"pths",
		"extd",
		"extn",
		"FELS",
		"artd"
	], e.largeAdditionalInfoKeys = [
		"LMsk",
		"Lr16",
		"Lr32",
		"Layr",
		"Mt16",
		"Mt32",
		"Mtrn",
		"Alph",
		"FMsk",
		"lnk2",
		"FEid",
		"FXid",
		"PxSD",
		"cinf",
		...e.largeAdditionalInfoKeysObserved
	];
	function r(e) {
		let t = {};
		return Object.keys(e).forEach((n) => t[e[n]] = n), t;
	}
	function i(e, t, n) {
		let i = r(n);
		return {
			decode: (e) => {
				let r = e.split(".")[1];
				if (r && !i[r]) {
					if (Object.prototype.hasOwnProperty.call(n, r)) return r;
					let t = r.replace(/([A-Z])/g, " $1").toLowerCase();
					if (Object.prototype.hasOwnProperty.call(n, t)) return t;
					throw Error(`Unrecognized value for enum: '${e}'`);
				}
				return i[r] || t;
			},
			encode: (r) => {
				if (r && !n[r]) throw Error(`Invalid value for enum: '${r}'`);
				return `${e}.${r ? n[r] : n[t]}`;
			}
		};
	}
	var a;
	(function(e) {
		e[e.RGB = 0] = "RGB", e[e.HSB = 1] = "HSB", e[e.CMYK = 2] = "CMYK", e[e.Lab = 7] = "Lab", e[e.Grayscale = 8] = "Grayscale";
	})(a || (e.ColorSpace = a = {}));
	var o;
	(function(e) {
		e[e.PositionRelativeToLayer = 1] = "PositionRelativeToLayer", e[e.LayerMaskDisabled = 2] = "LayerMaskDisabled", e[e.InvertLayerMaskWhenBlending = 4] = "InvertLayerMaskWhenBlending", e[e.LayerMaskFromRenderingOtherData = 8] = "LayerMaskFromRenderingOtherData", e[e.MaskHasParametersAppliedToIt = 16] = "MaskHasParametersAppliedToIt";
	})(o || (e.LayerMaskFlags = o = {}));
	var s;
	(function(e) {
		e[e.UserMaskDensity = 1] = "UserMaskDensity", e[e.UserMaskFeather = 2] = "UserMaskFeather", e[e.VectorMaskDensity = 4] = "VectorMaskDensity", e[e.VectorMaskFeather = 8] = "VectorMaskFeather";
	})(s || (e.MaskParams = s = {}));
	function c(e, t) {
		switch (e) {
			case 0: return 0;
			case 1: return 1;
			case 2: return 2;
			case 3: return t ? 3 : e + 1;
			case -1: return t ? 4 : 3;
			default: return e + 1;
		}
	}
	function l(e, t = 1) {
		return e < 0 ? e / (128 * t) : e / (127 * t);
	}
	function u(e, t = 1) {
		return e < 0 ? 128 * t * e : 127 * t * e;
	}
	function d(e, t, n) {
		return e < t ? t : e > n ? n : e;
	}
	function f(e) {
		let t = e.width * e.height * 4, n = e.data instanceof Float32Array ? 1 : e.data instanceof Uint16Array ? 65535 : 255;
		for (let r = 3; r < t; r += 4) if (e.data[r] !== n) return !0;
		return !1;
	}
	function p(e, t, n, r, i) {
		i[0] = 255 + e * (-4.387332384609988 * e + 54.48615194189176 * t + 18.82290502165302 * n + 212.25662451639585 * r - 285.2331026137004) + t * (1.7149763477362134 * t - 5.6096736904047315 * n - 17.873870861415444 * r - 5.497006427196366) + n * (-2.5217340131683033 * n - 21.248923337353073 * r + 17.5119270841813) + r * (-21.86122147463605 * r - 189.48180835922747), i[1] = 255 + e * (8.841041422036149 * e + 60.118027045597366 * t + 6.871425592049007 * n + 31.159100130055922 * r - 79.2970844816548) + t * (-15.310361306967817 * t + 17.575251261109482 * n + 131.35250912493976 * r - 190.9453302588951) + n * (4.444339102852739 * n + 9.8632861493405 * r - 24.86741582555878) + r * (-20.737325471181034 * r - 187.80453709719578), i[2] = 255 + e * (.8842522430003296 * e + 8.078677503112928 * t + 30.89978309703729 * n - .23883238689178934 * r - 14.183576799673286) + t * (10.49593273432072 * t + 63.02378494754052 * n + 50.606957656360734 * r - 112.23884253719248) + n * (.03296041114873217 * n + 115.60384449646641 * r - 193.58209356861505) + r * (-22.33816807309886 * r - 180.12613974708367);
	}
	var m = (e) => e < 0 ? 0 : e > 1 ? 1 : e;
	function h(e, t, n, r, i) {
		let a = [
			0,
			0,
			0
		], o = [
			0,
			0,
			0
		], s = [
			0,
			0,
			0
		], c = [
			[
				0,
				0,
				0
			],
			[
				0,
				0,
				0
			],
			[
				0,
				0,
				0
			]
		], l = 1e-4;
		for (let u = 0; u < 20 && (p(i[0], i[1], i[2], r, a), s[0] = a[0] - e, s[1] = a[1] - t, s[2] = a[2] - n, !(s[0] * s[0] + s[1] * s[1] + s[2] * s[2] < 1e-6)); u++) {
			for (let e = 0; e < 3; e++) {
				let t = i[e];
				i[e] = t + l, p(i[0], i[1], i[2], r, o), i[e] = t;
				for (let t = 0; t < 3; t++) c[t][e] = (o[t] - a[t]) / l;
			}
			let [[e, t, n], [u, d, f], [h, g, _]] = c, v = e * (d * _ - f * g) - t * (u * _ - f * h) + n * (u * g - d * h);
			if (Math.abs(v) < 1e-12) break;
			let y = [
				[
					d * _ - f * g,
					n * g - t * _,
					t * f - n * d
				],
				[
					f * h - u * _,
					e * _ - n * h,
					n * u - e * f
				],
				[
					u * g - d * h,
					t * h - e * g,
					e * d - t * u
				]
			], b = 0;
			for (let e = 0; e < 3; e++) {
				let t = -(y[e][0] * s[0] + y[e][1] * s[1] + y[e][2] * s[2]) / v, n = m(i[e] + t);
				b += Math.abs(n - i[e]), i[e] = n;
			}
			if (b < 1e-9) break;
		}
		return p(i[0], i[1], i[2], r, a), (a[0] - e) * (a[0] - e) + (a[1] - t) * (a[1] - t) + (a[2] - n) * (a[2] - n);
	}
	function g(e, t, n, r) {
		let i = m((1 - Math.max(e, t, n) / 255 - .2) / .8) ** 1.3, a = [
			0,
			0,
			0
		], o = Infinity, s = Infinity, c = (c) => {
			a[0] = m(1 - e / 255 - c), a[1] = m(1 - t / 255 - c), a[2] = m(1 - n / 255 - c);
			let l = h(e, t, n, c, a), u = Math.max(l, .1) + Math.abs(c - i) * .01;
			u < o && (o = u, s = l, r[0] = a[0], r[1] = a[1], r[2] = a[2], r[3] = c);
		};
		if (c(i), s > .1) for (let e = 0; e <= 10; e++) c(e / 10);
		if (s > .1) {
			let e = r[3];
			for (let t = -5; t <= 5; t++) c(m(e + t / 100));
		}
	}
	var _ = 33, v;
	function y() {
		if (!v) {
			let e = _, t = new Float32Array(1089 * e * 4), n = [
				0,
				0,
				0,
				0
			];
			for (let r = 0, i = 0; r < e; r++) for (let a = 0; a < e; a++) for (let o = 0; o < e; o++, i += 4) g(r * 255 / 32, a * 255 / 32, o * 255 / 32, n), t[i] = n[0], t[i + 1] = n[1], t[i + 2] = n[2], t[i + 3] = n[3];
			v = t;
		}
		return v;
	}
	function b(e, t, n, r) {
		let i = y(), a = m(e) * 32, o = m(t) * 32, s = m(n) * 32, c = Math.min(31, Math.floor(a)), l = Math.min(31, Math.floor(o)), u = Math.min(31, Math.floor(s)), d = a - c, f = o - l, p = s - u;
		r[0] = r[1] = r[2] = r[3] = 0;
		for (let e = 0; e < 8; e++) {
			let t = e >> 2, n = e >> 1 & 1, a = e & 1, o = (t ? d : 1 - d) * (n ? f : 1 - f) * (a ? p : 1 - p), s = (((c + t) * _ + l + n) * _ + u + a) * 4;
			r[0] += o * i[s], r[1] += o * i[s + 1], r[2] += o * i[s + 2], r[3] += o * i[s + 3];
		}
	}
	function x({ data: e }) {
		let t = e instanceof Float32Array ? 1 : e instanceof Uint16Array ? 65535 : 255;
		for (let n = 0, r = e.length | 0; n < r; n = n + 4 | 0) e[n + 0] = 0, e[n + 1] = 0, e[n + 2] = 0, e[n + 3] = t;
	}
	function S(t) {
		let n = (0, e.createCanvas)(t.width, t.height), r;
		if (t.data instanceof Uint8ClampedArray) r = t;
		else {
			r = (0, e.createImageData)(t.width, t.height);
			let n = t.data, i = r.data;
			if (n instanceof Float32Array) for (let e = 0, t = n.length; e < t; e += 4) i[e + 0] = Math.round(n[e + 0] ** (1 / 2.2) * 255), i[e + 1] = Math.round(n[e + 1] ** (1 / 2.2) * 255), i[e + 2] = Math.round(n[e + 2] ** (1 / 2.2) * 255), i[e + 3] = Math.round(n[e + 3] * 255);
			else {
				let e = n instanceof Uint16Array ? 8 : 0;
				for (let t = 0, r = n.length; t < r; t++) i[t] = n[t] >>> e;
			}
		}
		return n.getContext("2d").putImageData(r, 0, 0), n;
	}
	function C(e, t, n, r) {
		if (!(e instanceof Uint8Array || e instanceof Uint8ClampedArray)) throw Error("Invalid bit depth");
		for (let i = 0, a = 0, o = 0; i < r; i++) for (let r = 0; r < n;) {
			let i = e[o++];
			for (let e = 0; e < 8 && r < n; e++, r++, a += 4) {
				let e = i & 128 ? 0 : 255;
				i <<= 1, t[a + 0] = e, t[a + 1] = e, t[a + 2] = e, t[a + 3] = 255;
			}
		}
	}
	function w(e, t, n, r) {
		if (!n || !r) return;
		let i = new Uint8Array(n * r);
		for (let n = 0; n < i.length; n++) i[n] = e.data[n * 4 + t];
		return i;
	}
	function T(e, { data: t, width: n, height: r }, i, a) {
		if (!n || !r) return e.subarray(0, 0);
		let o = 4 * n | 0, s = 0, c = i.length * (a ? 4 : 2) * r | 0;
		for (let n of i) for (let i = 0, l = n | 0; i < r; i++) {
			let r = i * o | 0, u = r + o | 0, d = u + n - 4 | 0, f = d - 4 | 0, p = c;
			for (l = r + n | 0; l < u; l = l + 4 | 0) if (l < f) {
				let n = t[l];
				l = l + 4 | 0;
				let r = t[l];
				l = l + 4 | 0;
				let i = t[l];
				if (n === r && n === i) {
					let r = 3;
					for (; r < 128 && l < d && t[l + 4 | 0] === n;) r = r + 1 | 0, l = l + 4 | 0;
					e[c++] = 1 - r, e[c++] = n;
				} else {
					let a = c, o = !0, s = 1;
					for (e[c++] = 0, e[c++] = n; l < d && s < 128;) {
						if (l = l + 4 | 0, n = r, r = i, i = t[l], n === r && n === i) {
							l = l - 12 | 0, o = !1;
							break;
						}
						s++, e[c++] = n;
					}
					o && (s < 127 ? (e[c++] = r, e[c++] = i, s += 2) : s < 128 ? (e[c++] = r, s++, l = l - 4 | 0) : l = l - 8 | 0), e[a] = s - 1;
				}
			} else l === d ? (e[c++] = 0, e[c++] = t[l]) : (e[c++] = 1, e[c++] = t[l], l = l + 4 | 0, e[c++] = t[l]);
			if (c > e.length) throw Error(`RLE buffer too small (${e.length})`);
			let m = c - p;
			a && (e[s++] = m >> 24 & 255, e[s++] = m >> 16 & 255), e[s++] = m >> 8 & 255, e[s++] = m & 255;
		}
		return e.subarray(0, c);
	}
	function E(e) {
		if (e instanceof Uint8Array) return e;
		let t = new Uint8Array(e.byteLength), n = new DataView(t.buffer);
		if (e instanceof Uint16Array) for (let t = 0; t < e.length; t++) n.setUint16(t * 2, e[t], !1);
		else for (let t = 0; t < e.length; t++) n.setFloat32(t * 4, e[t], !1);
		return t;
	}
	function D(e, t, n, r) {
		let i = r ? 4 : 2, a = new Uint8Array(n * (i + t + Math.ceil(t / 128))), o = i * n;
		for (let r = 0; r < n; r++) {
			let n = o, s = r * t, c = s + t, l = s;
			for (; l < c;) {
				let t = 1;
				for (; l + t < c && t < 128 && e[l + t] === e[l];) t++;
				if (t > 1) a[o++] = 257 - t, a[o++] = e[l], l += t;
				else {
					let t = o++, n = 0;
					for (; l < c && n < 128 && !(l + 2 < c && e[l] === e[l + 1] && e[l] === e[l + 2]);) a[o++] = e[l++], n++;
					a[t] = n - 1;
				}
			}
			let u = o - n;
			for (let e = 0; e < i; e++) a[r * i + e] = u >>> (i - e - 1) * 8 & 255;
		}
		return a.subarray(0, o);
	}
	function O(e, n, r) {
		let i;
		if (e instanceof Uint8Array) {
			i = new Uint8Array(n * r);
			for (let t = 0, a = 0; t < r; t++) for (let t = 0, r = 0; t < n; t++, a++) i[a] = e[a] - r, r = e[a];
		} else if (e instanceof Uint16Array) {
			i = new Uint8Array(n * r * 2);
			for (let t = 0, a = 0; t < r; t++) for (let t = 0, r = 0; t < n; t++, a++) {
				let t = e[a] - r & 65535;
				i[a * 2] = t >> 8, i[a * 2 + 1] = t & 255, r = e[a];
			}
		} else {
			let t = n * 4, a = E(e);
			i = new Uint8Array(t * r);
			for (let e = 0; e < r; e++) {
				let r = e * t;
				for (let e = 0; e < n; e++) for (let t = 0; t < 4; t++) i[r + t * n + e] = a[r + e * 4 + t];
				for (let e = t - 1; e > 0; e--) i[r + e] -= i[r + e - 1];
			}
		}
		return (0, t.deflate)(i);
	}
	function k({ data: e, width: n, height: r }, i) {
		let a = n * r, o = new Uint8Array(a), s = [], c = 0;
		for (let n of i) {
			for (let t = 0, r = n; t < a; t++, r += 4) o[t] = e[r];
			let r = (0, t.deflate)(o);
			s.push(r), c += r.byteLength;
		}
		if (s.length > 0) {
			let e = new Uint8Array(c), t = 0;
			for (let n of s) e.set(n, t), t += n.byteLength;
			return e;
		}
		return s[0];
	}
	function A(t, r) {
		let i = (0, e.createCanvas)(100, 100);
		try {
			let e = i.getContext("2d"), a = (0, n.decodeJpeg)(t, (t, n) => e.createImageData(t, n), r.totalMemoryLimit);
			i.width = a.width, i.height = a.height, e.putImageData(a, 0, 0), r.totalMemoryLimit !== void 0 && (r.totalMemoryLimit -= a.width * a.height * 4);
		} catch (e) {
			r.log("JPEG decompression error", e.message);
		}
		return i;
	}
	e.createCanvas = () => {
		throw Error("Canvas not initialized, use initializeCanvas method to set up createCanvas method");
	};
	var j = void 0;
	e.createImageData = (t, n) => (j ||= (0, e.createCanvas)(1, 1), j.getContext("2d").createImageData(t, n)), typeof document < "u" && (e.createCanvas = (e, t) => {
		let n = document.createElement("canvas");
		return n.width = e, n.height = t, n;
	});
	function M(t, n) {
		e.createCanvas = t, e.createImageData = n || e.createImageData;
	}
})), Qe = /* @__PURE__ */ e(((e) => {
	e.byteLength = c, e.toByteArray = u, e.fromByteArray = p;
	for (var t = [], n = [], r = typeof Uint8Array < "u" ? Uint8Array : Array, i = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", a = 0, o = i.length; a < o; ++a) t[a] = i[a], n[i.charCodeAt(a)] = a;
	n[45] = 62, n[95] = 63;
	function s(e) {
		var t = e.length;
		if (t % 4 > 0) throw Error("Invalid string. Length must be a multiple of 4");
		var n = e.indexOf("=");
		n === -1 && (n = t);
		var r = n === t ? 0 : 4 - n % 4;
		return [n, r];
	}
	function c(e) {
		var t = s(e), n = t[0], r = t[1];
		return (n + r) * 3 / 4 - r;
	}
	function l(e, t, n) {
		return (t + n) * 3 / 4 - n;
	}
	function u(e) {
		for (var t, i = s(e), a = i[0], o = i[1], c = new r(l(e, a, o)), u = 0, d = o > 0 ? a - 4 : a, f = 0; f < d; f += 4) t = n[e.charCodeAt(f)] << 18 | n[e.charCodeAt(f + 1)] << 12 | n[e.charCodeAt(f + 2)] << 6 | n[e.charCodeAt(f + 3)], c[u++] = t >> 16 & 255, c[u++] = t >> 8 & 255, c[u++] = t & 255;
		return o === 2 && (t = n[e.charCodeAt(f)] << 2 | n[e.charCodeAt(f + 1)] >> 4, c[u++] = t & 255), o === 1 && (t = n[e.charCodeAt(f)] << 10 | n[e.charCodeAt(f + 1)] << 4 | n[e.charCodeAt(f + 2)] >> 2, c[u++] = t >> 8 & 255, c[u++] = t & 255), c;
	}
	function d(e) {
		return t[e >> 18 & 63] + t[e >> 12 & 63] + t[e >> 6 & 63] + t[e & 63];
	}
	function f(e, t, n) {
		for (var r, i = [], a = t; a < n; a += 3) r = (e[a] << 16 & 16711680) + (e[a + 1] << 8 & 65280) + (e[a + 2] & 255), i.push(d(r));
		return i.join("");
	}
	function p(e) {
		for (var n, r = e.length, i = r % 3, a = [], o = 16383, s = 0, c = r - i; s < c; s += o) a.push(f(e, s, s + o > c ? c : s + o));
		return i === 1 ? (n = e[r - 1], a.push(t[n >> 2] + t[n << 4 & 63] + "==")) : i === 2 && (n = (e[r - 2] << 8) + e[r - 1], a.push(t[n >> 10] + t[n >> 4 & 63] + t[n << 2 & 63] + "=")), a.join("");
	}
})), $e = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.stringLengthInBytes = r, e.encodeStringTo = a, e.encodeString = o, e.decodeString = s;
	function t(e) {
		return e & 4294967168 ? e & 4294965248 ? e & 4294901760 ? 4 : 3 : 2 : 1;
	}
	function n(e, t) {
		let n = e.charCodeAt(t);
		if (n < 55296 || n > 57343) return n;
		if (n <= 56319 && t + 1 < e.length) {
			let r = e.charCodeAt(t + 1);
			if (r >= 56320 && r <= 57343) return ((n & 1023) << 10) + (r & 1023) + 65536;
		}
		return 65533;
	}
	function r(e) {
		let t = 0;
		for (let r = 0; r < e.length; r++) {
			let i = e.charCodeAt(r);
			i < 128 ? t += 1 : i < 2048 ? t += 2 : n(e, r) > 65535 ? (t += 4, r++) : t += 3;
		}
		return t;
	}
	function i(e, n, r) {
		let i = t(r);
		switch (i) {
			case 1:
				e[n] = r;
				break;
			case 2:
				e[n] = r >> 6 & 31 | 192, e[n + 1] = r & 63 | 128;
				break;
			case 3:
				e[n] = r >> 12 & 15 | 224, e[n + 1] = r >> 6 & 63 | 128, e[n + 2] = r & 63 | 128;
				break;
			default: e[n] = r >> 18 & 7 | 240, e[n + 1] = r >> 12 & 63 | 128, e[n + 2] = r >> 6 & 63 | 128, e[n + 3] = r & 63 | 128;
		}
		return i;
	}
	function a(e, t, r) {
		for (let a = 0; a < r.length; a++) {
			let o = r.charCodeAt(a);
			if (o < 128) e[t++] = o;
			else {
				let o = n(r, a);
				o > 65535 && a++, t += i(e, t, o);
			}
		}
		return t;
	}
	function o(e) {
		if (e.length > 1e3 && typeof TextEncoder < "u") return new TextEncoder().encode(e);
		let t = new Uint8Array(r(e));
		return a(t, 0, e), t;
	}
	function s(e) {
		let t = [];
		function n(e) {
			e > 65535 && (e -= 65536, t.push(String.fromCharCode(e >>> 10 & 1023 | 55296)), e = 56320 | e & 1023), t.push(String.fromCharCode(e));
		}
		let r = 0, i = 0, a = 0, o = 128, s = 191;
		for (let t = 0; t < e.length; t++) {
			let c = e[t];
			a === 0 ? c <= 127 ? n(c) : c >= 194 && c <= 223 ? (a = 1, r = c & 31) : c >= 224 && c <= 239 ? (c === 224 && (o = 160), c === 237 && (s = 159), a = 2, r = c & 15) : c >= 240 && c <= 244 ? (c === 240 && (o = 144), c === 244 && (s = 143), a = 3, r = c & 7) : n(65533) : c < o || c > s ? (r = 0, a = 0, i = 0, o = 128, s = 191, n(65533), t--) : (o = 128, s = 191, r = r << 6 | c & 63, i++, i === a && (n(r), r = 0, a = 0, i = 0));
		}
		return a !== 0 && n(65533), t.join("");
	}
})), et = /* @__PURE__ */ e(((e, t, n) => {
	var r = n && n.__rest || function(e, t) {
		var n = {};
		for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
		if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
		return n;
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.FlCl = e.ExtR = e.ExtT = e.DfsM = e.blurType = e.Lns = e.MztT = e.Chnl = e.Dstr = e.ZZTy = e.Wvtp = e.SphM = e.RplS = e.Cnvr = e.UndA = e.DspM = e.SmBQ = e.SmBM = e.BlrQ = e.BlrM = e.strokeStyleLineAlignment = e.strokeStyleLineJoinType = e.strokeStyleLineCapType = e.ESliceBGColorType = e.ESliceOrigin = e.ESliceVertAlign = e.ESliceHorzAlign = e.ESliceType = e.FrFl = e.FStl = e.ClrS = e.Clry = e.gradientInterpolationMethodType = e.stdTrackID = e.animInterpStyleEnum = e.GrdT = e.IGSr = e.BETE = e.BESs = e.bvlT = e.BESl = e.BlnM = e.warpStyle = e.Annt = e.Ornt = e.textGridding = e.outputSettingsRoot = e.layerStateRoot = e.cameraRawFilterKeyTypes = e.cameraRawFilterClassID = void 0, e.patternColorHandling = e.presetKindType = e.prjM = e.FlMd = e.IntC = e.IntE = e.Drct = e.WndM = e.CntE = void 0, e.readAsciiStringOrClassId = S, e.writeAsciiStringOrClassId = C, e.readDescriptorStructure = w, e.writeDescriptorStructure = T, e.pathSelectionStateToReference = N, e.writeClassStructure = F, e.readVersionAndDescriptor = te, e.writeVersionAndDescriptor = ne, e.horzVrtcToXY = re, e.xyToHorzVrtc = ie, e.descBoundsToBounds = ae, e.boundsToDescBounds = oe, e.serializeEffects = ce, e.parseEffects = le, e.parseTrackList = L, e.serializeTrackList = fe, e.parseVectorContent = H, e.serializeVectorContent = G, e.parseColor = ve, e.serializeColor = J, e.parseAngle = Y, e.parsePercent = X, e.parsePercentOrAngle = xe, e.parseUnits = Se, e.parseUnitsOrNumber = Ce, e.parseUnitsToNumber = we, e.unitsAngle = Te, e.unitsPercent = Z, e.unitsPercentF = Ee, e.unitsValue = Q, e.frac = De;
	var i = Ze(), a = nt(), o = ct();
	function s(e) {
		let t = {};
		return Object.keys(e).forEach((n) => t[e[n]] = n), t;
	}
	var c = {
		"#Ang": "Angle",
		"#Rsl": "Density",
		"#Rlt": "Distance",
		"#Nne": "None",
		"#Prc": "Percent",
		"#Pxl": "Pixels",
		"#Mlm": "Millimeters",
		"#Pnt": "Points",
		RrPi: "Picas",
		RrIn: "Inches",
		RrCm: "Centimeters"
	}, l = s(c);
	function u(e, t) {
		return {
			name: e,
			classID: t
		};
	}
	var d = u("", "null"), f = {
		strokeStyleContent: u("", "solidColorLayer"),
		printProofSetup: u("Proof Setup", "proofSetup"),
		Grad: u("Gradient", "Grdn"),
		Trnf: u("Transform", "Trnf"),
		patternFill: u("", "patternFill"),
		ebbl: u("", "ebbl"),
		SoFi: u("", "SoFi"),
		GrFl: u("", "GrFl"),
		sdwC: u("", "RGBC"),
		hglC: u("", "RGBC"),
		"Clr ": u("", "RGBC"),
		tintColor: u("", "RGBC"),
		Ofst: u("", "Pnt "),
		ChFX: u("", "ChFX"),
		MpgS: u("", "ShpC"),
		DrSh: u("", "DrSh"),
		IrSh: u("", "IrSh"),
		OrGl: u("", "OrGl"),
		IrGl: u("", "IrGl"),
		TrnS: u("", "ShpC"),
		Ptrn: u("", "Ptrn"),
		FrFX: u("", "FrFX"),
		phase: u("", "Pnt "),
		frameStep: d,
		duration: d,
		workInTime: d,
		workOutTime: d,
		audioClipGroupList: d,
		bounds: u("", "Rctn"),
		customEnvelopeWarp: u("", "customEnvelopeWarp"),
		warp: u("", "warp"),
		"Sz  ": u("", "Pnt "),
		origin: u("", "Pnt "),
		autoExpandOffset: u("", "Pnt "),
		keyOriginShapeBBox: u("", "unitRect"),
		Vrsn: d,
		psVersion: d,
		docDefaultNewArtboardBackgroundColor: u("", "RGBC"),
		artboardRect: u("", "classFloatRect"),
		framedGroupRect: u("", "classFloatRect"),
		keyOriginRRectRadii: u("", "radii"),
		keyOriginBoxCorners: d,
		rectangleCornerA: u("", "Pnt "),
		rectangleCornerB: u("", "Pnt "),
		rectangleCornerC: u("", "Pnt "),
		rectangleCornerD: u("", "Pnt "),
		keyOriginPolyPreviousTightBoxCorners: d,
		keyOriginPolyTrueRectCorners: d,
		keyOriginLineStart: u("", "Pnt "),
		keyOriginLineEnd: u("", "Pnt "),
		compInfo: d,
		quiltWarp: u("", "quiltWarp"),
		generatorSettings: d,
		crema: d,
		FrIn: d,
		blendOptions: d,
		FXRf: d,
		Lefx: d,
		time: d,
		animKey: d,
		timeScope: d,
		inTime: d,
		outTime: d,
		sheetStyle: d,
		translation: d,
		Skew: d,
		boundingBox: u("", "boundingBox"),
		"Lnk ": u("", "ExternalFileLink"),
		frameReader: u("", "FrameReader"),
		effectParams: u("", "motionTrackEffectParams"),
		Impr: u("None", "none"),
		Anch: u("", "Pnt "),
		"Fwd ": u("", "Pnt "),
		"Bwd ": u("", "Pnt "),
		FlrC: u("", "Pnt "),
		meshBoundaryPath: u("", "pathClass"),
		filterFX: u("", "filterFXStyle"),
		Fltr: u("", "rigidTransform"),
		FrgC: u("", "RGBC"),
		BckC: u("", "RGBC"),
		sdwM: u("Parameters", "adaptCorrectTones"),
		hglM: u("Parameters", "adaptCorrectTones"),
		customShape: u("", "customShape"),
		origFXRefPoint: d,
		FXRefPoint: d,
		vectorMask: d,
		layerSpecific: d,
		LSpc: d,
		textLayerSettings: u("", "warp"),
		placedLayerSettings: d,
		IMsk: d,
		VMsk: d,
		TxtC: d,
		ClMg: u("", "ClMg"),
		interpretation: u("", "footageInterpretation"),
		bgColor: u("", "NativeQuad")
	}, p = {
		"Crv ": u("", "CrPt"),
		Clrs: u("", "Clrt"),
		Trns: u("", "TrnS"),
		keyDescriptorList: d,
		keyRootDescriptorList: d,
		solidFillMulti: u("", "SoFi"),
		gradientFillMulti: u("", "GrFl"),
		dropShadowMulti: u("", "DrSh"),
		innerShadowMulti: u("", "IrSh"),
		frameFXMulti: u("", "FrFX"),
		FrIn: d,
		FSts: d,
		LaSt: d,
		sheetTimelineOptions: d,
		trackList: u("", "animationTrack"),
		globalTrackList: u("", "animationTrack"),
		keyList: d,
		audioClipGroupList: d,
		audioClipList: d,
		countObjectList: u("", "countObject"),
		countGroupList: u("", "countGroup"),
		slices: u("", "slice"),
		"Pts ": u("", "Pthp"),
		SbpL: u("", "SbpL"),
		pathComponents: u("", "PaCm"),
		filterFXList: u("", "filterFX"),
		puppetShapeList: u("", "puppetShape"),
		channelDenoise: u("", "channelDenoiseParams"),
		ShrP: u("", "Pnt "),
		layerSettings: d,
		list: d,
		Adjs: u("", "CrvA"),
		vertices: u("", "Pnt "),
		warpedVertices: u("", "Pnt "),
		quads: u("", "quadIndices")
	}, m = {
		TEXT: /* @__PURE__ */ "Txt .printerName.Nm  .Idnt.blackAndWhitePresetFileName.LUT3DFileName.exportOption.scaleSettings.BackgroundImagePath.ImageSubfolderName.SavedIteratedName.presetFileName.curvesPresetFileName.mixerPresetFileName.placed.description.reason.artboardPresetName.json.clipID.relPath.fullPath.mediaDescriptor.Msge.altTag.url.cellText.preset.KnNm.FPth.comment.originalPath.Bk  .pathUnicodeName".split("."),
		tdta: [
			"EngineData",
			"LUT3DFileData",
			"indexArray",
			"originalVertexArray",
			"deformedVertexArray",
			"LqMe",
			"bookKey"
		],
		long: /* @__PURE__ */ "TextIndex.RndS.Mdpn.Smth.Lctn.strokeStyleVersion.LaID.Vrsn.Cnt .bookID.cropRectBottom.cropRectLeft.cropRectRight.cropRectTop.Version.BackgroundColorBlue.BackgroundColorGreen.BackgroundColorRed.BackgroundColorState.AttributeCase.Encoding.DuplicateFileNameBehavior.ImageMapLocation.ImageMapType.Indent.LineEndings.SpacersEmptyCells.SpacersHorizontal.SpacersVertical.StylesFormat.TDWidthHeight.TagCase.ColorPolicy.MetadataPolicy.Brgh.Cntr.means.vibrance.Strt.bwPresetKind.comp.compID.originalCompID.curvesPresetKind.mixerPresetKind.uOrder.vOrder.PgNm.totalPages.Crop.numerator.denominator.frameCount.Annt.keyOriginType.unitValueQuadVersion.keyOriginIndex.major.minor.fix.docDefaultNewArtboardBackgroundType.artboardBackgroundType.numModifyingFX.deformNumRows.deformNumCols.FrID.FrDl.FsID.LCnt.AFrm.AFSt.numBefore.numAfter.Spcn.minOpacity.maxOpacity.BlnM.sheetID.gblA.globalAltitude.descVersion.frameReaderType.LyrI.zoomOrigin.fontSize.Rds .sliceID.topOutset.leftOutset.bottomOutset.rightOutset.filterID.meshQuality.meshExpansion.meshRigidity.VrsM.VrsN.NmbG.WLMn.WLMx.AmMn.AmMx.SclH.SclV.Lvl .TlNm.TlOf.FlRs.Thsh.ShrS.ShrE.FlRs.Vrnc.Strg.ExtS.ExtD.HrzS.VrtS.NmbR.EdgF.Ang1.Ang2.Ang3.Ang4.lastAppliedComp.capturedInfo.pixelSourceType.framedGroupType.keyOriginPolySides.keyOriginLineArrConc.noisePreSeed.associatedLayer.placedLayerCompID.VAlign".split("."),
		enum: /* @__PURE__ */ "textGridding.Ornt.warpStyle.warpRotate.Inte.Bltn.ClrS.BlrQ.bvlT.bvlS.bvlD.Md  .glwS.GrdF.GlwT.RplS.BlrM.SmBM.strokeStyleLineCapType.strokeStyleLineJoinType.strokeStyleLineAlignment.strokeStyleBlendMode.PntT.Styl.lookupType.LUTFormat.dataOrder.tableOrder.enableCompCore.enableCompCoreGPU.compCoreSupport.compCoreGPUSupport.Engn.enableCompCoreThreads.gs99.FrDs.trackID.animInterpStyle.horzAlign.vertAlign.bgColorType.shapeOperation.UndA.Wvtp.Drct.WndM.Edg .FlCl.IntE.IntC.Cnvr.Fl  .Dstr.MztT.Lns .ExtT.DspM.ExtR.ZZTy.SphM.SmBQ.placedLayerOCIOConversion.gradientsInterpolationMethod.pathSymmetryMode.interpretAlpha.knockout.TxPT.TxPR".split("."),
		bool: /* @__PURE__ */ "PstS.printSixteenBit.masterFXSwitch.enab.uglg.antialiasGloss.useShape.useTexture.uglg.antialiasGloss.useShape.Vsbl.useTexture.Algn.Rvrs.Dthr.Invr.VctC.ShTr.layerConceals.strokeEnabled.fillEnabled.strokeStyleScaleLock.strokeStyleStrokeAdjust.hardProof.MpBl.paperWhite.useLegacy.Auto.Lab .useTint.keyShapeInvalidated.autoExpandEnabled.autoNestEnabled.autoPositionEnabled.shrinkwrapOnSaveEnabled.present.showInDialog.overprint.sheetDisclosed.lightsDisclosed.meshesDisclosed.materialsDisclosed.hasMotion.muted.Effc.selected.autoScope.fillCanvas.cellTextIsHTML.Smoo.Clsp.validAtPosition.rigidType.hasoptions.filterMaskEnable.filterMaskLinked.filterMaskExtendWithWhite.removeJPEGArtifact.Mnch.ExtF.ExtM.moreAccurate.GpuY.LIWy.Cnty.Lnkd.showAlteredVideo.lightingOn.LockPPI.keyOriginLineArrowSt.keyOriginLineArrowEnd.Expn.substitutesUsed.blendClipped.blendInterior.TxMP".split("."),
		doub: /* @__PURE__ */ "warpValue.warpPerspective.warpPerspectiveOther.Intr.Wdth.Hght.Gmm .strokeStyleMiterLimit.strokeStyleResolution.layerTime.keyOriginResolution.xx.xy.yx.yy.tx.ty.FrGA.frameRate.audioLevel.rotation.X   .Y   .redFloat.greenFloat.blueFloat.imageResolution.PuX0.PuX1.PuX2.PuX3.PuY0.PuY1.PuY2.PuY3.stylization.cleanliness.brushScale.microBrush.specularity.PreferredResolution.FrGL.keyOriginLineWeight.keyOriginLineArrWdth.keyOriginLineArrLngth.keyOriginPolyPixelHSF.keyOriginPolyCornerRadius.gradientAspectRatio".split("."),
		UntF: /* @__PURE__ */ "sdwO.hglO.lagl.Lald.srgR.blur.Sftn.Opct.Dstn.Angl.Ckmt.Nose.Inpr.ShdN.strokeStyleLineWidth.strokeStyleLineDashOffset.strokeStyleOpacity.H   .Top .Left.Btom.Rght.Rslt.topRight.topLeft.bottomLeft.bottomRight.ClNs.Shrp.fillOpacity.keyOriginPolyStarRatio".split("."),
		VlLs: /* @__PURE__ */ "Crv .Clrs.Mnm .Mxm .Trns.pathList.keyRootDescriptorList.strokeStyleLineDashSet.FrLs.slices.LaSt.Trnf.nonAffineTransform.keyDescriptorList.guideIndeces.gradientFillMulti.solidFillMulti.frameFXMulti.innerShadowMulti.dropShadowMulti.FrIn.FSts.FsFr.sheetTimelineOptions.audioClipList.trackList.globalTrackList.keyList.audioClipList.warpValues.selectedPin.Pts .SbpL.pathComponents.pinOffsets.posFinalPins.pinVertexIndices.PinP.PnRt.PnOv.PnDp.filterFXList.puppetShapeList.ShrP.channelDenoise.Mtrx.layerSettings.list.compList.Adjs.vertices.warpedVertices.quads.indices.Mpng.textLayerSettingsWarpRect".split("."),
		ObAr: [
			"meshPoints",
			"quiltSliceX",
			"quiltSliceY"
		],
		"obj ": ["null", "Chnl"],
		"Pth ": ["DspF"],
		alis: ["alis"]
	}, h = [
		"Rd  ",
		"Grn ",
		"Bl  ",
		"Yllw",
		"Ylw ",
		"Cyn ",
		"Mgnt",
		"Blck",
		"Gry ",
		"Lmnc",
		"A   ",
		"B   "
	], g = [
		"Grsc",
		"LbCl",
		"GRYC",
		"LABC"
	];
	e.cameraRawFilterClassID = "Adobe Camera Raw Filter", e.cameraRawFilterKeyTypes = {
		CrVe: "TEXT",
		PrVN: "long",
		PrVe: "long",
		WBal: "enum",
		Ex12: "doub",
		ShpR: "doub",
		"Crv ": "VlLs",
		CrvR: "VlLs",
		CrvG: "VlLs",
		CrvB: "VlLs"
	};
	function _(e) {
		if (typeof e == "boolean") return "bool";
		if (typeof e == "number" && !Number.isInteger(e)) return "doub";
		if (Array.isArray(e)) return "VlLs";
		if (e && typeof e == "object") {
			if (typeof e._classID == "string") return "Objc";
			if (typeof e.classID == "string") return "type";
			if (typeof e.low == "number" && typeof e.high == "number") return "comp";
			if (typeof e.units == "string" && typeof e.value == "number") return "UntF";
		}
	}
	var v = {
		"Mnm ": "long",
		"Mxm ": "long",
		HtmlFileNameComponents: "long",
		SavingFileNameComponents: "long",
		SliceFileNameComponents: "long",
		Inpt: "long",
		Otpt: "long",
		FrLs: "long",
		strokeStyleLineDashSet: "UntF",
		Trnf: "doub",
		nonAffineTransform: "doub",
		keyDescriptorList: "Objc",
		keyRootDescriptorList: "Objc",
		pathList: "Objc",
		gradientFillMulti: "Objc",
		solidFillMulti: "Objc",
		frameFXMulti: "Objc",
		innerShadowMulti: "Objc",
		dropShadowMulti: "Objc",
		LaSt: "Objc",
		FrIn: "Objc",
		FSts: "Objc",
		FsFr: "long",
		blendOptions: "Objc",
		sheetTimelineOptions: "Objc",
		keyList: "Objc",
		warpValues: "doub",
		selectedPin: "long",
		"Pts ": "Objc",
		SbpL: "Objc",
		pathComponents: "Objc",
		pinOffsets: "doub",
		posFinalPins: "doub",
		pinVertexIndices: "long",
		PinP: "doub",
		PnRt: "long",
		PnOv: "bool",
		PnDp: "doub",
		filterFXList: "Objc",
		puppetShapeList: "Objc",
		ShrP: "Objc",
		channelDenoise: "Objc",
		Mtrx: "long",
		compList: "long",
		textLayerSettingsWarpRect: "doub",
		Chnl: "enum",
		indices: "long",
		Mpng: "long"
	}, y = {};
	for (let e of Object.keys(m)) for (let t of m[e]) y[t] = e;
	for (let e of Object.keys(f)) y[e] || (y[e] = "Objc");
	for (let e of Object.keys(p)) v[e] = "Objc";
	var b = "PixelSource.origin";
	e.layerStateRoot = "layerState";
	function x(e, t, n, r) {
		return e === "presetKind" ? typeof t == "string" ? "enum" : "long" : e === "null" && n === "slices" ? "TEXT" : e === "groupID" ? n === "slices" ? "long" : "TEXT" : e === "Sz  " ? "Wdth" in t ? "Objc" : "units" in t ? "UntF" : "doub" : e === "Type" ? typeof t == "string" ? "enum" : "long" : e === "AntA" ? typeof t == "string" ? "enum" : "bool" : (e === "Hrzn" || e === "Vrtc") && (r.Type === "keyType.Pstn" || r._classID === "Ofst" || n === b) ? "long" : e === "Hrzn" || e === "Vrtc" || e === "Top " || e === "Left" || e === "Btom" || e === "Rght" ? n === "slices" ? "long" : typeof t == "number" ? "doub" : "UntF" : e === "Vrsn" ? typeof t == "number" ? "long" : "Objc" : e === "Rd  " || e === "Grn " || e === "Bl  " ? n === "artd" ? "long" : "doub" : e === "Trnf" ? Array.isArray(t) ? "VlLs" : "Objc" : e === "alpha" && n === "slices" ? "long" : (e === "Inpt" || e === "Otpt") && r._classID === "HsbP" ? "enum" : (e === "Inpt" || e === "Otpt") && r._classID === "LvlA" ? "VlLs" : e === "Intr" && typeof t == "boolean" ? "bool" : e === "PgPs" ? "enum" : e === "LghD" && r._classID === "oilPaint" ? "long" : y[e];
	}
	function S(e) {
		let t = (0, a.readInt32)(e);
		return (0, a.readAsciiString)(e, t || 4);
	}
	function C(e, t) {
		if (t.length === 4 && t !== "warp" && t !== "time" && t !== "hold" && t !== "list" && t !== "json") (0, o.writeInt32)(e, 0), (0, o.writeSignature)(e, t);
		else {
			(0, o.writeInt32)(e, t.length);
			for (let n = 0; n < t.length; n++) (0, o.writeUint8)(e, t.charCodeAt(n));
		}
	}
	function w(e, t) {
		let n = P(e), r = t ? {
			_name: n.name,
			_classID: n.classID
		} : {}, i = (0, a.readUint32)(e);
		for (let n = 0; n < i; n++) {
			let n = S(e);
			r[n] = E(e, (0, a.readSignature)(e), t);
		}
		return r;
	}
	e.outputSettingsRoot = "outputSettings";
	function T(t, n, r, i, a) {
		t.logMissingFeatures && !r && t.log("Missing classId for: ", n, r, i), (0, o.writeUnicodeStringWithPadding)(t, n), a === e.outputSettingsRoot && r === "null" ? ((0, o.writeInt32)(t, 4), (0, o.writeSignature)(t, r)) : C(t, r);
		let s = Object.keys(i).filter((e) => e !== "_name" && e !== "_classID" && i[e] !== void 0);
		(0, o.writeUint32)(t, s.length);
		for (let n of s) {
			let c = x(n, i[n], a, i), l = a, p = f[n];
			r === e.cameraRawFilterClassID && (c = e.cameraRawFilterKeyTypes[n] ?? "long", l = e.cameraRawFilterClassID), n === "bounds" && a === "text" ? p = u("", "bounds") : n === "origin" ? (c = a === "slices" ? "enum" : "Objc", r === "PixelSource" && (p = d, l = b)) : n === "Ofst" && a === e.layerStateRoot && typeof i[n].Hrzn == "number" ? (p = d, l = b) : (n === "Cyn " || n === "Mgnt" || n === "Ylw " || n === "Blck") && i._classID === "CMYC" ? c = "doub" : /^PN[a-z][a-z]$/.test(n) ? c = "TEXT" : /^PT[a-z][a-z]$/.test(n) ? c = "long" : /^PF[a-z][a-z]$/.test(n) || (n === "Rds " || n === "Thsh") && typeof i[n] == "number" && i._classID === "SmrB" ? c = "doub" : n === "ClSz" || n === "Rds " || n === "Amnt" ? c = typeof i[n] == "number" ? "long" : "UntF" : (n === "sdwM" || n === "hglM") && typeof i[n] == "string" || n === "blur" && typeof i[n] == "string" ? c = "enum" : n === "Hght" && typeof i[n] == "number" && i._classID === "Embs" || n === "Angl" && typeof i[n] == "number" && (i._classID === "Embs" || i._classID === "smartSharpen" || i._classID === "Twrl" || i._classID === "MtnB") ? c = "long" : n === "Angl" && typeof i[n] == "number" ? c = "doub" : n === "bounds" && a === "slices" ? (c = "Objc", p = u("", "Rct1")) : n === "Scl " ? typeof i[n] == "object" && "Hrzn" in i[n] ? (c = "Objc", p = d) : c = typeof i[n] == "number" ? "long" : "UntF" : n === "audioClipGroupList" && s.length === 1 ? c = "VlLs" : (n === "Strt" || n === "Brgh") && "H   " in i ? c = "doub" : n === "Wdth" && typeof i[n] == "object" ? c = "UntF" : n === "Ofst" && typeof i[n] == "number" ? c = "long" : n === "Strt" && typeof i[n] == "object" ? (c = "Objc", p = d) : h.indexOf(n) === -1 ? n === "profile" ? c = r === "printOutput" || r === "proofSetup" ? "TEXT" : "tdta" : n === "alis" && typeof i[n] == "string" ? c = /[^\x00-\xff]/.test(i[n]) ? "TEXT" : "alis" : n === "strokeStyleContent" ? i[n]["Clr "] ? p = u("", "solidColorLayer") : i[n].Grad ? p = u("", "gradientLayer") : i[n].Ptrn ? p = u("", "patternLayer") : t.logMissingFeatures && t.log("Invalid strokeStyleContent value", i[n]) : n === "bounds" && a === "quiltWarp" && (p = u("", "classFloatRect")) : c = r === "RGBC" && a !== "artd" || g.indexOf(r) !== -1 ? "doub" : "long", p && p.classID === "RGBC" && ("H   " in i[n] ? p = {
				classID: "HSBC",
				name: ""
			} : "Cyn " in i[n] ? p = {
				classID: "CMYC",
				name: ""
			} : "Lmnc" in i[n] ? p = {
				classID: "LbCl",
				name: ""
			} : "Gry " in i[n] && (p = {
				classID: "Grsc",
				name: ""
			})), c ||= _(i[n]), C(t, n), (0, o.writeSignature)(t, c || "long"), O(t, c || "long", i[n], n, p, l), t.logMissingFeatures && !c && t.log(`Missing descriptor field type for: '${n}' in`, i);
		}
	}
	function E(e, t, n) {
		switch (t) {
			case "obj ": return j(e);
			case "Objc":
			case "GlbO": return w(e, n);
			case "VlLs": {
				let t = (0, a.readInt32)(e), r = [];
				for (let i = 0; i < t; i++) {
					let t = (0, a.readSignature)(e);
					r.push(E(e, t, n));
				}
				return r;
			}
			case "doub": return (0, a.readFloat64)(e);
			case "UntF": {
				let t = (0, a.readSignature)(e), n = (0, a.readFloat64)(e);
				if (!c[t]) throw Error(`Invalid units: ${t}`);
				return {
					units: c[t],
					value: n
				};
			}
			case "UnFl": {
				let t = (0, a.readSignature)(e), n = (0, a.readFloat32)(e);
				if (!c[t]) throw Error(`Invalid units: ${t}`);
				return {
					units: c[t],
					value: n
				};
			}
			case "TEXT": return (0, a.readUnicodeString)(e);
			case "enum": return `${S(e)}.${S(e)}`;
			case "long": return (0, a.readInt32)(e);
			case "comp": {
				let t = (0, a.readUint32)(e);
				return {
					low: (0, a.readUint32)(e),
					high: t
				};
			}
			case "bool": return !!(0, a.readUint8)(e);
			case "type":
			case "GlbC": return P(e);
			case "alis": {
				let t = (0, a.readInt32)(e);
				return (0, a.readAsciiString)(e, t);
			}
			case "tdta": {
				let t = (0, a.readInt32)(e);
				if (t > e.view.byteLength - e.offset) throw Error(`Invalid tdta length: ${t}`);
				return (0, a.readBytes)(e, t);
			}
			case "ObAr": {
				(0, a.readInt32)(e), (0, a.readUnicodeString)(e), S(e);
				let t = (0, a.readInt32)(e), n = [];
				for (let r = 0; r < t; r++) {
					let t = S(e);
					(0, a.readSignature)(e), (0, a.readSignature)(e);
					let r = (0, a.readInt32)(e), i = [];
					for (let t = 0; t < r; t++) i.push((0, a.readFloat64)(e));
					n.push({
						type: t,
						values: i
					});
				}
				return n;
			}
			case "Pth ": {
				(0, a.readInt32)(e);
				let t = (0, a.readSignature)(e);
				(0, a.readInt32LE)(e);
				let n = (0, a.readInt32LE)(e);
				return {
					sig: t,
					path: (0, a.readUnicodeStringWithLengthLE)(e, n)
				};
			}
			default: throw Error(`Invalid TySh descriptor OSType: ${t} at ${e.offset.toString(16)}`);
		}
	}
	var D = {
		meshPoints: "rationalPoint",
		quiltSliceX: "UntF",
		quiltSliceY: "UntF"
	};
	function O(t, n, r, i, a, s) {
		switch (n) {
			case "obj ":
				ee(t, i, r);
				break;
			case "Objc":
			case "GlbO":
				if (typeof r != "object") throw Error(`Invalid struct value: ${JSON.stringify(r)}, key: ${i}`);
				if (!a && !r._classID) throw Error(`Missing ext type for: '${i}' (${JSON.stringify(r)})`);
				T(t, r._name || a?.name || "", r._classID || a.classID, r, s);
				break;
			case "VlLs":
				if (!Array.isArray(r)) throw Error(`Invalid list value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeInt32)(t, r.length);
				for (let n = 0; n < r.length; n++) {
					let a = s === e.cameraRawFilterClassID ? "long" : v[i] ?? _(r[n]);
					(0, o.writeSignature)(t, a || "long"), O(t, a || "long", r[n], `${i}[]`, p[i], s), t.logMissingFeatures && !a && t.log(`Missing descriptor array type for: '${i}' in`, r);
				}
				break;
			case "doub":
				if (typeof r != "number") throw Error(`Invalid number value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeFloat64)(t, r);
				break;
			case "UntF":
				if (!l[r.units]) throw Error(`Invalid units: ${r.units} in ${i}`);
				(0, o.writeSignature)(t, l[r.units]), (0, o.writeFloat64)(t, r.value);
				break;
			case "UnFl":
				if (!l[r.units]) throw Error(`Invalid units: ${r.units} in ${i}`);
				(0, o.writeSignature)(t, l[r.units]), (0, o.writeFloat32)(t, r.value);
				break;
			case "TEXT":
				(0, o.writeUnicodeStringWithPadding)(t, r);
				break;
			case "enum": {
				if (typeof r != "string") throw Error(`Invalid enum value: ${JSON.stringify(r)}, key: ${i}`);
				let [e, n] = r.split(".");
				C(t, e), C(t, n);
				break;
			}
			case "long":
				if (typeof r != "number") throw Error(`Invalid integer value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeInt32)(t, Math.round(r));
				break;
			case "comp":
				if (!r || typeof r != "object") throw Error(`Invalid large integer value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeUint32)(t, r.high >>> 0), (0, o.writeUint32)(t, r.low >>> 0);
				break;
			case "bool":
				if (typeof r != "boolean") throw Error(`Invalid boolean value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeUint8)(t, +!!r);
				break;
			case "type":
			case "GlbC":
				if (!r || typeof r != "object") throw Error(`Invalid class value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeUnicodeStringWithPadding)(t, r.name || ""), C(t, r.classID);
				break;
			case "alis":
				if (typeof r != "string") throw Error(`Invalid alias value: ${JSON.stringify(r)}, key: ${i}`);
				(0, o.writeInt32)(t, r.length);
				for (let e = 0; e < r.length; e++) (0, o.writeUint8)(t, r.charCodeAt(e) & 255);
				break;
			case "tdta":
				(0, o.writeInt32)(t, r.byteLength), (0, o.writeBytes)(t, r);
				break;
			case "ObAr": {
				(0, o.writeInt32)(t, 16), (0, o.writeUnicodeStringWithPadding)(t, "");
				let e = D[i];
				if (!e) throw Error(`Not implemented ObArType for: ${i}`);
				C(t, e), (0, o.writeInt32)(t, r.length);
				for (let e = 0; e < r.length; e++) {
					C(t, r[e].type), (0, o.writeSignature)(t, "UnFl"), (0, o.writeSignature)(t, "#Pxl"), (0, o.writeInt32)(t, r[e].values.length);
					for (let n = 0; n < r[e].values.length; n++) (0, o.writeFloat64)(t, r[e].values[n]);
				}
				break;
			}
			case "Pth ": {
				let e = r.path + "\0", n = 12 + e.length * 2;
				(0, o.writeInt32)(t, n), (0, o.writeSignature)(t, r.sig), (0, o.writeInt32LE)(t, n), (0, o.writeInt32LE)(t, e.length), (0, o.writeUnicodeStringWithoutLengthLE)(t, e);
				break;
			}
			default: throw Error(`Not implemented descriptor OSType: ${n}`);
		}
	}
	var k = [
		"prop",
		"Clss",
		"Enmr",
		"rele",
		"Idnt",
		"indx",
		"name"
	];
	function A(e) {
		return !!e && typeof e == "object" && k.indexOf(e.type) !== -1;
	}
	function j(e) {
		let t = (0, a.readInt32)(e), n = [];
		for (let r = 0; r < t; r++) {
			let t = (0, a.readSignature)(e);
			switch (t) {
				case "prop":
					P(e), n.push(S(e));
					break;
				case "Clss":
					n.push(P(e));
					break;
				case "Enmr": {
					P(e);
					let t = S(e), r = S(e);
					n.push(`${t}.${r}`);
					break;
				}
				case "rele":
					P(e), n.push((0, a.readUint32)(e));
					break;
				case "Idnt":
				case "indx":
					n.push((0, a.readInt32)(e));
					break;
				case "name":
					P(e), n.push((0, a.readUnicodeString)(e));
					break;
				default: throw Error(`Invalid descriptor reference type: ${t}`);
			}
		}
		return n;
	}
	function M(e) {
		if (typeof e == "string") {
			let t = /^([a-z ]{4}|[a-z]{5,})\.([a-z ]+)$/i.exec(e);
			return t ? {
				type: "Enmr",
				_name: "",
				_classID: t[1],
				typeID: t[1],
				enumValue: t[2]
			} : {
				type: "name",
				_name: "",
				_classID: "Lyr ",
				value: e
			};
		}
		if (typeof e == "number") return {
			type: "Idnt",
			value: e
		};
		if (e && typeof e == "object" && typeof e.classID == "string") return {
			type: "Clss",
			_name: e.name || "",
			_classID: e.classID
		};
		throw Error(`Invalid descriptor reference value: ${JSON.stringify(e)}`);
	}
	function N(e) {
		return e.map((e) => {
			let t = M(e);
			return t.type === "Enmr" && (t._classID = "Path"), t;
		});
	}
	function ee(e, t, n) {
		if (!Array.isArray(n)) throw Error(`Invalid reference value: ${JSON.stringify(n)}, key: ${t}`);
		(0, o.writeInt32)(e, n.length);
		for (let t of n) {
			let n = A(t) ? t : M(t);
			switch ((0, o.writeSignature)(e, n.type), n.type) {
				case "prop":
					F(e, n._name || "", n._classID), C(e, n.keyID);
					break;
				case "Clss":
					F(e, n._name || "", n._classID);
					break;
				case "Enmr":
					F(e, n._name || "", n._classID), C(e, n.typeID), C(e, n.enumValue);
					break;
				case "rele":
					F(e, n._name || "", n._classID), (0, o.writeUint32)(e, n.value);
					break;
				case "Idnt":
				case "indx":
					(0, o.writeInt32)(e, n.value);
					break;
				case "name":
					F(e, n._name || "", n._classID), (0, o.writeUnicodeStringWithPadding)(e, `${n.value}`);
					break;
				default: throw Error(`Invalid descriptor reference type: ${n.type}`);
			}
		}
		return n;
	}
	function P(e) {
		return {
			name: (0, a.readUnicodeString)(e),
			classID: S(e)
		};
	}
	function F(e, t, n) {
		(0, o.writeUnicodeStringWithPadding)(e, t), C(e, n);
	}
	function te(e, t = !1) {
		let n = (0, a.readUint32)(e);
		if (n !== 16) throw Error(`Invalid descriptor version: ${n}`);
		return w(e, t);
	}
	function ne(e, t, n, r, i = "") {
		(0, o.writeUint32)(e, 16), T(e, t, n, r, i);
	}
	function re(e) {
		return {
			x: e.Hrzn,
			y: e.Vrtc
		};
	}
	function ie(e) {
		return {
			Hrzn: e.x,
			Vrtc: e.y
		};
	}
	function ae(e) {
		return {
			top: Se(e["Top "]),
			left: Se(e.Left),
			right: Se(e.Rght),
			bottom: Se(e.Btom)
		};
	}
	function oe(e) {
		return {
			Left: Q(e.left, "bounds.left"),
			"Top ": Q(e.top, "bounds.top"),
			Rght: Q(e.right, "bounds.right"),
			Btom: Q(e.bottom, "bounds.bottom")
		};
	}
	function I(t) {
		let n = {
			enabled: !!t.enab,
			position: e.FStl.decode(t.Styl),
			fillType: e.FrFl.decode(t.PntT),
			blendMode: e.BlnM.decode(t["Md  "]),
			opacity: X(t.Opct),
			size: Ce(t["Sz  "])
		};
		return t.present !== void 0 && (n.present = t.present), t.showInDialog !== void 0 && (n.showInDialog = t.showInDialog), t.overprint !== void 0 && (n.overprint = t.overprint), t["Clr "] && (n.color = ve(t["Clr "])), t.Grad && (n.gradient = B(t)), t.Ptrn && (n.pattern = V(t)), n;
	}
	function se(t) {
		let n = {};
		return n.enab = !!t.enabled, t.present !== void 0 && (n.present = !!t.present), t.showInDialog !== void 0 && (n.showInDialog = !!t.showInDialog), n.Styl = e.FStl.encode(t.position), n.PntT = e.FrFl.encode(t.fillType), n["Md  "] = e.BlnM.encode(t.blendMode), n.Opct = Z(t.opacity), n["Sz  "] = Q(t.size, "size"), t.color && (n["Clr "] = J(t.color)), t.gradient && (n = Object.assign(Object.assign({}, n), U(t.gradient))), t.pattern && (n = Object.assign(Object.assign({}, n), W(t.pattern))), t.overprint !== void 0 && (n.overprint = !!t.overprint), n;
	}
	function ce(e, t, n) {
		let r = n ? {
			"Scl ": Ee(e.scale ?? 1),
			masterFXSwitch: !e.disabled
		} : {
			masterFXSwitch: !e.disabled,
			"Scl ": Ee(e.scale ?? 1)
		};
		for (let t of [
			"dropShadow",
			"innerShadow",
			"solidFill",
			"gradientOverlay",
			"stroke"
		]) if (e[t] && !Array.isArray(e[t])) throw Error(`${t} should be an array`);
		let i = (e) => !!e && e.length > 1 && n, a = (e) => !!e && e.length >= 1 && (!n || e.length === 1);
		if (a(e.dropShadow) && (r.DrSh = R(e.dropShadow[0], "dropShadow", t)), i(e.dropShadow) && (r.dropShadowMulti = e.dropShadow.map((e) => R(e, "dropShadow", t))), a(e.innerShadow) && (r.IrSh = R(e.innerShadow[0], "innerShadow", t)), i(e.innerShadow) && (r.innerShadowMulti = e.innerShadow.map((e) => R(e, "innerShadow", t))), e.outerGlow && (r.OrGl = R(e.outerGlow, "outerGlow", t)), i(e.solidFill) && (r.solidFillMulti = e.solidFill.map((e) => R(e, "solidFill", t))), i(e.gradientOverlay) && (r.gradientFillMulti = e.gradientOverlay.map((e) => R(e, "gradientOverlay", t))), i(e.stroke) && (r.frameFXMulti = e.stroke.map((e) => se(e))), e.innerGlow && (r.IrGl = R(e.innerGlow, "innerGlow", t)), e.bevel && (r.ebbl = R(e.bevel, "bevel", t)), a(e.solidFill) && (r.SoFi = R(e.solidFill[0], "solidFill", t)), e.patternOverlay && (r.patternFill = R(e.patternOverlay, "patternOverlay", t)), a(e.gradientOverlay) && (r.GrFl = R(e.gradientOverlay[0], "gradientOverlay", t)), e.satin && (r.ChFX = R(e.satin, "satin", t)), a(e.stroke) && (r.FrFX = se(e.stroke?.[0])), n) {
			r.numModifyingFX = 0;
			for (let t of Object.keys(e)) {
				let n = e[t];
				if (typeof n == "object" && n) {
					if (Array.isArray(n)) for (let e of n) e?.enabled && r.numModifyingFX++;
					else n.enabled && r.numModifyingFX++;
				}
			}
		}
		return r;
	}
	function le(e, t) {
		let n = {}, i = e, { _name: a, _classID: o, "Scl ": s, masterFXSwitch: c, DrSh: l, dropShadowMulti: u, IrSh: d, innerShadowMulti: f, OrGl: p, IrGl: m, ebbl: h, SoFi: g, solidFillMulti: _, patternFill: v, GrFl: y, gradientFillMulti: b, ChFX: x, FrFX: S, frameFXMulti: C, numModifyingFX: w } = i, T = r(i, [
			"_name",
			"_classID",
			"Scl ",
			"masterFXSwitch",
			"DrSh",
			"dropShadowMulti",
			"IrSh",
			"innerShadowMulti",
			"OrGl",
			"IrGl",
			"ebbl",
			"SoFi",
			"solidFillMulti",
			"patternFill",
			"GrFl",
			"gradientFillMulti",
			"ChFX",
			"FrFX",
			"frameFXMulti",
			"numModifyingFX"
		]);
		return c || (n.disabled = !0), s && (n.scale = X(s)), l && (n.dropShadow = [pe(l, t)]), u && (n.dropShadow = u.map((e) => pe(e, t))), d && (n.innerShadow = [pe(d, t)]), f && (n.innerShadow = f.map((e) => pe(e, t))), p && (n.outerGlow = pe(p, t)), m && (n.innerGlow = pe(m, t)), h && (n.bevel = pe(h, t, "bevel")), g && (n.solidFill = [pe(g, t)]), _ && (n.solidFill = _.map((e) => pe(e, t))), v && (n.patternOverlay = pe(v, t)), y && (n.gradientOverlay = [pe(y, t)]), b && (n.gradientOverlay = b.map((e) => pe(e, t))), x && (n.satin = pe(x, t)), S && (n.stroke = [I(S)]), C && (n.stroke = C.map((e) => I(e))), t.logMissingFeatures && Object.keys(T).length && t.log("Unhandled effect keys:", T), n;
	}
	function ue(t, n) {
		let r = [];
		for (let i = 0; i < t.length; i++) {
			let a = t[i], { time: { denominator: o, numerator: s }, selected: c, animKey: l } = a, u = {
				numerator: s,
				denominator: o
			}, d = e.animInterpStyleEnum.decode(a.animInterpStyle);
			switch (l.Type) {
				case "keyType.Opct":
					r.push({
						interpolation: d,
						time: u,
						selected: c,
						type: "opacity",
						value: X(l.Opct)
					});
					break;
				case "keyType.Pstn":
					r.push({
						interpolation: d,
						time: u,
						selected: c,
						type: "position",
						x: l.Hrzn,
						y: l.Vrtc
					});
					break;
				case "keyType.Trnf":
					r.push({
						interpolation: d,
						time: u,
						selected: c,
						type: "transform",
						scale: re(l["Scl "]),
						skew: re(l.Skew),
						rotation: l.rotation,
						translation: re(l.translation)
					});
					break;
				case "keyType.sheetStyle": {
					let e = {
						interpolation: d,
						time: u,
						selected: c,
						type: "style"
					};
					l.sheetStyle.Lefx && (e.style = le(l.sheetStyle.Lefx, n)), r.push(e);
					break;
				}
				case "keyType.globalLighting":
					r.push({
						interpolation: d,
						time: u,
						selected: c,
						type: "globalLighting",
						globalAngle: l.gblA,
						globalAltitude: l.globalAltitude
					});
					break;
				default: throw Error("Unsupported keyType value");
			}
		}
		return r;
	}
	function de(t, n) {
		let r = [];
		for (let i = 0; i < t.length; i++) {
			let a = t[i], { time: o, selected: s = !1, interpolation: c } = a, l = e.animInterpStyleEnum.encode(c), u;
			switch (a.type) {
				case "opacity":
					u = {
						Type: "keyType.Opct",
						Opct: Z(a.value)
					};
					break;
				case "position":
					u = {
						Type: "keyType.Pstn",
						Hrzn: a.x,
						Vrtc: a.y
					};
					break;
				case "transform":
					u = {
						Type: "keyType.Trnf",
						"Scl ": ie(a.scale),
						Skew: ie(a.skew),
						rotation: a.rotation,
						translation: ie(a.translation)
					};
					break;
				case "style":
					u = {
						Type: "keyType.sheetStyle",
						sheetStyle: {
							Vrsn: 1,
							blendOptions: {}
						}
					}, a.style && (u.sheetStyle = {
						Vrsn: 1,
						Lefx: ce(a.style, n, !1),
						blendOptions: {}
					});
					break;
				case "globalLighting":
					u = {
						Type: "keyType.globalLighting",
						gblA: a.globalAngle,
						globalAltitude: a.globalAltitude
					};
					break;
				default: throw Error("Unsupported keyType value");
			}
			r.push({
				Vrsn: 1,
				animInterpStyle: l,
				time: o,
				animKey: u,
				selected: s
			});
		}
		return r;
	}
	function L(t, n) {
		let r = [];
		for (let i = 0; i < t.length; i++) {
			let a = t[i], o = {
				type: e.stdTrackID.decode(a.trackID),
				enabled: a.enab,
				keys: ue(a.keyList, n)
			};
			a.effectParams && (o.effectParams = {
				fillCanvas: a.effectParams.fillCanvas,
				zoomOrigin: a.effectParams.zoomOrigin,
				keys: ue(a.effectParams.keyList, n)
			}), r.push(o);
		}
		return r;
	}
	function fe(t, n) {
		let r = [];
		for (let i = 0; i < t.length; i++) {
			let a = t[i];
			r.push(Object.assign(Object.assign({
				trackID: e.stdTrackID.encode(a.type),
				Vrsn: 1,
				enab: !!a.enabled,
				Effc: !!a.effectParams
			}, a.effectParams ? { effectParams: {
				keyList: de(a.effectParams.keys, n),
				fillCanvas: a.effectParams.fillCanvas,
				zoomOrigin: a.effectParams.zoomOrigin
			} } : {}), { keyList: de(a.keys, n) }));
		}
		return r;
	}
	function pe(t, n, r) {
		let i = {};
		for (let a of Object.keys(t)) {
			let o = t[a];
			switch (a) {
				case "enab":
					i.enabled = !!o;
					break;
				case "uglg":
					i.useGlobalLight = !!o;
					break;
				case "AntA":
					i.antialiased = !!o;
					break;
				case "Algn":
					i.align = !!o;
					break;
				case "Dthr":
					i.dither = !!o;
					break;
				case "Invr":
					i.invert = !!o;
					break;
				case "Rvrs":
					i.reverse = !!o;
					break;
				case "Clr ":
					i.color = ve(o);
					break;
				case "hglC":
					i.highlightColor = ve(o);
					break;
				case "sdwC":
					i.shadowColor = ve(o);
					break;
				case "Styl":
					i.position = e.FStl.decode(o);
					break;
				case "Md  ":
					i.blendMode = e.BlnM.decode(o);
					break;
				case "hglM":
					i.highlightBlendMode = e.BlnM.decode(o);
					break;
				case "sdwM":
					i.shadowBlendMode = e.BlnM.decode(o);
					break;
				case "bvlS":
					i.style = e.BESl.decode(o);
					break;
				case "bvlD":
					i.direction = e.BESs.decode(o);
					break;
				case "bvlT":
					i.technique = e.bvlT.decode(o);
					break;
				case "GlwT":
					i.technique = e.BETE.decode(o);
					break;
				case "glwS":
					i.source = e.IGSr.decode(o);
					break;
				case "Type":
					i.type = e.GrdT.decode(o);
					break;
				case "gs99":
				case "gradientsInterpolationMethod":
					i.interpolationMethod = e.gradientInterpolationMethodType.decode(o);
					break;
				case "Opct":
					i.opacity = X(o);
					break;
				case "hglO":
					i.highlightOpacity = X(o);
					break;
				case "sdwO":
					i.shadowOpacity = X(o);
					break;
				case "lagl":
					i.angle = Y(o);
					break;
				case "Angl":
					i.angle = Y(o);
					break;
				case "Lald":
					i.altitude = Y(o);
					break;
				case "Sftn":
					i.soften = Se(o);
					break;
				case "srgR":
					i.strength = X(o);
					break;
				case "blur":
					i.size = Se(o);
					break;
				case "Nose":
					i.noise = X(o);
					break;
				case "Inpr":
					i.range = X(o);
					break;
				case "Ckmt":
					i.choke = Se(o);
					break;
				case "ShdN":
					i.jitter = X(o);
					break;
				case "Dstn":
					i.distance = Se(o);
					break;
				case "Scl ":
					i.scale = X(o);
					break;
				case "Ptrn":
					i.pattern = {
						name: o["Nm  "],
						id: o.Idnt
					};
					break;
				case "phase":
					i.phase = ge(o);
					break;
				case "Ofst":
					i.offset = {
						x: X(o.Hrzn),
						y: X(o.Vrtc)
					};
					break;
				case "MpgS":
				case "TrnS": {
					let e = {
						name: o["Nm  "],
						curve: o["Crv "].map((e) => e.Cnty === void 0 ? {
							x: e.Hrzn,
							y: e.Vrtc
						} : {
							x: e.Hrzn,
							y: e.Vrtc,
							curved: e.Cnty
						})
					};
					r === "bevel" && a === "MpgS" ? i.shapeContour = e : i.contour = e;
					break;
				}
				case "Grad":
					i.gradient = me(o);
					break;
				case "useTexture":
				case "useShape":
				case "layerConceals":
				case "present":
				case "showInDialog":
				case "antialiasGloss":
					i[a] = o;
					break;
				case "_name":
				case "_classID": break;
				default: n.logMissingFeatures && n.log(`Invalid effect key: '${a}', value:`, o);
			}
		}
		return i;
	}
	function R(t, n, r) {
		let i = { enab: !1 };
		n === "dropShadow" && (i.TrnS = {
			"Nm  ": "",
			"Crv ": []
		});
		for (let a of Object.keys(t)) {
			let o = a, s = t[o];
			switch (o) {
				case "enabled":
					i.enab = !!s;
					break;
				case "useGlobalLight":
					i.uglg = !!s;
					break;
				case "antialiased":
					i.AntA = !!s;
					break;
				case "align":
					i.Algn = !!s;
					break;
				case "dither":
					i.Dthr = !!s;
					break;
				case "invert":
					i.Invr = !!s;
					break;
				case "reverse":
					i.Rvrs = !!s;
					break;
				case "color":
					i["Clr "] = J(s);
					break;
				case "highlightColor":
					i.hglC = J(s);
					break;
				case "shadowColor":
					i.sdwC = J(s);
					break;
				case "position":
					i.Styl = e.FStl.encode(s);
					break;
				case "blendMode":
					i["Md  "] = e.BlnM.encode(s);
					break;
				case "highlightBlendMode":
					i.hglM = e.BlnM.encode(s);
					break;
				case "shadowBlendMode":
					i.sdwM = e.BlnM.encode(s);
					break;
				case "style":
					i.bvlS = e.BESl.encode(s);
					break;
				case "direction":
					i.bvlD = e.BESs.encode(s);
					break;
				case "technique":
					n === "bevel" ? i.bvlT = e.bvlT.encode(s) : i.GlwT = e.BETE.encode(s);
					break;
				case "source":
					i.glwS = e.IGSr.encode(s);
					break;
				case "type":
					i.Type = e.GrdT.encode(s);
					break;
				case "interpolationMethod":
					i[n === "outerGlow" || n === "innerGlow" ? "gradientsInterpolationMethod" : "gs99"] = e.gradientInterpolationMethodType.encode(s);
					break;
				case "opacity":
					i.Opct = Z(s);
					break;
				case "highlightOpacity":
					i.hglO = Z(s);
					break;
				case "shadowOpacity":
					i.sdwO = Z(s);
					break;
				case "angle":
					n === "gradientOverlay" || n === "patternOverlay" ? i.Angl = Te(s) : i.lagl = Te(s);
					break;
				case "altitude":
					i.Lald = Te(s);
					break;
				case "soften":
					i.Sftn = Q(s, o);
					break;
				case "strength":
					i.srgR = Z(s);
					break;
				case "size":
					i.blur = Q(s, o);
					break;
				case "noise":
					i.Nose = Z(s);
					break;
				case "range":
					i.Inpr = Z(s);
					break;
				case "choke":
					i.Ckmt = Q(s, o);
					break;
				case "jitter":
					i.ShdN = Z(s);
					break;
				case "distance":
					i.Dstn = Q(s, o);
					break;
				case "scale":
					i["Scl "] = Z(s);
					break;
				case "pattern":
					i.Ptrn = {
						"Nm  ": s.name,
						Idnt: s.id
					};
					break;
				case "phase":
					i.phase = {
						Hrzn: s.x,
						Vrtc: s.y
					};
					break;
				case "offset":
					i.Ofst = {
						Hrzn: Ee(s.x),
						Vrtc: Ee(s.y)
					};
					break;
				case "contour":
					i[n === "satin" ? "MpgS" : "TrnS"] = z(s);
					break;
				case "shapeContour":
					i.MpgS = z(s);
					break;
				case "gradient":
					i.Grad = he(s);
					break;
				case "useTexture":
				case "useShape":
				case "layerConceals":
				case "present":
				case "showInDialog":
				case "antialiasGloss":
					i[o] = s;
					break;
				default: r.logMissingFeatures && r.log(`Invalid effect key: '${o}', value:`, s);
			}
		}
		return i;
	}
	function z(e) {
		return {
			"Nm  ": e.name,
			"Crv ": e.curve.map((e) => e.curved === void 0 ? {
				Hrzn: e.x,
				Vrtc: e.y
			} : {
				Hrzn: e.x,
				Vrtc: e.y,
				Cnty: !!e.curved
			})
		};
	}
	function me(t) {
		if (t.GrdF === "GrdF.CstS") {
			let n = 4096;
			return {
				type: "solid",
				name: t["Nm  "],
				smoothness: t.Intr / 4096,
				colorStops: t.Clrs.map((t) => {
					let r = {
						color: t["Clr "] ? ve(t["Clr "]) : {
							r: 0,
							g: 0,
							b: 0
						},
						location: t.Lctn / n,
						midpoint: t.Mdpn / 100
					};
					if (t.Type) try {
						let n = e.Clry.decode(t.Type);
						n !== "user" && (r.type = n);
					} catch {}
					return r;
				}),
				opacityStops: t.Trns.map((e) => ({
					opacity: X(e.Opct),
					location: e.Lctn / n,
					midpoint: e.Mdpn / 100
				}))
			};
		}
		return {
			type: "noise",
			name: t["Nm  "],
			roughness: t.Smth / 4096,
			colorModel: e.ClrS.decode(t.ClrS),
			randomSeed: t.RndS,
			restrictColors: !!t.VctC,
			addTransparency: !!t.ShTr,
			min: t["Mnm "].map((e) => e / 100),
			max: t["Mxm "].map((e) => e / 100)
		};
	}
	function he(t) {
		if (t.type === "solid") {
			let n = 4096;
			return {
				"Nm  ": t.name || "",
				GrdF: "GrdF.CstS",
				Intr: Math.round((t.smoothness ?? 1) * 4096),
				Clrs: t.colorStops.map((t) => ({
					"Clr ": J(t.color),
					Type: e.Clry.encode(t.type ?? "user"),
					Lctn: Math.round(t.location * n),
					Mdpn: Math.round((t.midpoint ?? .5) * 100)
				})),
				Trns: t.opacityStops.map((e) => ({
					Opct: Ee(e.opacity),
					Lctn: Math.round(e.location * n),
					Mdpn: Math.round((e.midpoint ?? .5) * 100)
				}))
			};
		}
		return {
			GrdF: "GrdF.ClNs",
			"Nm  ": t.name || "",
			ShTr: !!t.addTransparency,
			VctC: !!t.restrictColors,
			ClrS: e.ClrS.encode(t.colorModel),
			RndS: t.randomSeed || 0,
			Smth: Math.round((t.roughness ?? 1) * 4096),
			"Mnm ": (t.min || [
				0,
				0,
				0,
				0
			]).map((e) => Math.round(e * 100)),
			"Mxm ": (t.max || [
				1,
				1,
				1,
				1
			]).map((e) => Math.round(e * 100))
		};
	}
	function B(t) {
		let n = me(t.Grad);
		return n.style = e.GrdT.decode(t.Type), t.Dthr !== void 0 && (n.dither = t.Dthr), t.gradientsInterpolationMethod !== void 0 && (n.interpolationMethod = e.gradientInterpolationMethodType.decode(t.gradientsInterpolationMethod)), t.Rvrs !== void 0 && (n.reverse = t.Rvrs), t.Angl !== void 0 && (n.angle = Y(t.Angl)), t["Scl "] !== void 0 && (n.scale = X(t["Scl "])), t.Algn !== void 0 && (n.align = t.Algn), t.Ofst !== void 0 && (n.offset = {
			x: X(t.Ofst.Hrzn),
			y: X(t.Ofst.Vrtc)
		}), t.gradientAspectRatio !== void 0 && (n.aspectRatio = t.gradientAspectRatio), t.noisePreSeed !== void 0 && (n.noisePreSeed = t.noisePreSeed), n;
	}
	function ge({ Hrzn: e, Vrtc: t }) {
		return {
			x: typeof e == "number" ? e : e.value,
			y: typeof t == "number" ? t : t.value
		};
	}
	function V(e) {
		let t = {
			name: e.Ptrn["Nm  "],
			id: e.Ptrn.Idnt
		};
		return e.Algn !== void 0 && (t.align = e.Algn), e.Lnkd !== void 0 && (t.linked = e.Lnkd), e.phase !== void 0 && (t.phase = ge(e.phase)), e["Scl "] !== void 0 && (t.scale = X(e["Scl "])), e.Angl !== void 0 && (t.angle = Y(e.Angl)), t;
	}
	function H(e) {
		if ("Grad" in e) return B(e);
		if ("Ptrn" in e) return Object.assign({ type: "pattern" }, V(e));
		if ("Clr " in e) return {
			type: "color",
			color: ve(e["Clr "])
		};
		throw Error("Invalid vector content");
	}
	function U(t) {
		let n = {};
		return t.dither !== void 0 && (n.Dthr = t.dither), t.interpolationMethod !== void 0 && (n.gradientsInterpolationMethod = e.gradientInterpolationMethodType.encode(t.interpolationMethod)), t.reverse !== void 0 && (n.Rvrs = t.reverse), t.aspectRatio !== void 0 && (n.gradientAspectRatio = t.aspectRatio), t.angle !== void 0 && (n.Angl = Te(t.angle)), n.Type = e.GrdT.encode(t.style), t.align !== void 0 && (n.Algn = t.align), t.scale !== void 0 && (n["Scl "] = Ee(t.scale)), t.offset && (n.Ofst = {
			Hrzn: Ee(t.offset.x),
			Vrtc: Ee(t.offset.y)
		}), t.noisePreSeed !== void 0 && (n.noisePreSeed = t.noisePreSeed), n.Grad = he(t), n;
	}
	function W(e) {
		let t = { Ptrn: {
			"Nm  ": e.name || "",
			Idnt: e.id || ""
		} };
		return e.align !== void 0 && (t.Algn = !!e.align), e.linked !== void 0 && (t.Lnkd = !!e.linked), e.phase !== void 0 && (t.phase = {
			Hrzn: e.phase.x,
			Vrtc: e.phase.y
		}), e.scale !== void 0 && (t["Scl "] = Ee(e.scale)), e.angle !== void 0 && (t.Angl = Te(e.angle)), t;
	}
	function G(e) {
		return e.type === "color" ? {
			key: "SoCo",
			descriptor: { "Clr ": J(e.color) }
		} : e.type === "pattern" ? {
			key: "PtFl",
			descriptor: W(e)
		} : {
			key: "GdFl",
			descriptor: U(e)
		};
	}
	var _e = {
		"H   ": [(e) => e / 360, (e) => e * 360],
		Strt: [(e) => e / 100, (e) => e * 100],
		Brgh: [(e) => e / 100, (e) => e * 100],
		"Cyn ": [(e) => e * 255 / 100, (e) => e * 100 / 255],
		Mgnt: [(e) => e * 255 / 100, (e) => e * 100 / 255],
		"Ylw ": [(e) => e * 255 / 100, (e) => e * 100 / 255],
		Blck: [(e) => e * 255 / 100, (e) => e * 100 / 255],
		"Gry ": [(e) => e * 255 / 100, (e) => e * 100 / 255],
		Lmnc: [(e) => e / 100, (e) => e * 100],
		"A   ": [i.normalizeLabAB, i.denormalizeLabAB],
		"B   ": [i.normalizeLabAB, i.denormalizeLabAB]
	};
	function K(e, t) {
		let n = _e[e];
		if (!n) return t;
		let [r, i] = n, a = i(t);
		if (!isFinite(a)) return a;
		for (let e = 1; e < 17; e++) {
			let n = +a.toPrecision(e);
			if (r(n) === t) return n;
		}
		return a;
	}
	function q(e) {
		return e._classID === "BkCl" || "Bk  " in e || "bookID" in e;
	}
	function ve(e) {
		let t = ye(e);
		if (q(e)) {
			let n = e, r = n.bookKey;
			t.book = {
				book: n["Bk  "] ?? "",
				name: n["Nm  "] ?? "",
				bookID: n.bookID ?? 0,
				bookKey: typeof r == "string" ? r : r ? String.fromCharCode(...Array.from(r)) : ""
			};
		}
		return t;
	}
	function ye(e) {
		if ("H   " in e) return {
			h: xe(e["H   "]),
			s: e.Strt / 100,
			b: e.Brgh / 100
		};
		if ("Rd  " in e) return {
			r: e["Rd  "],
			g: e["Grn "],
			b: e["Bl  "]
		};
		if ("Cyn " in e) return {
			c: e["Cyn "] * 255 / 100,
			m: e.Mgnt * 255 / 100,
			y: e["Ylw "] * 255 / 100,
			k: e.Blck * 255 / 100
		};
		if ("Gry " in e) return { k: e["Gry "] * 255 / 100 };
		if ("Lmnc" in e) return {
			l: e.Lmnc / 100,
			a: (0, i.normalizeLabAB)(e["A   "]),
			b: (0, i.normalizeLabAB)(e["B   "])
		};
		if ("redFloat" in e) return {
			fr: e.redFloat,
			fg: e.greenFloat,
			fb: e.blueFloat
		};
		if (q(e)) return {
			r: 0,
			g: 0,
			b: 0
		};
		throw Error("Unsupported color descriptor");
	}
	function J(e) {
		let t = be(e);
		if (e?.book) {
			let { book: n, name: r, bookID: i, bookKey: a } = e.book, o = new Uint8Array(a.length);
			for (let e = 0; e < o.length; e++) o[e] = a.charCodeAt(e) & 255;
			Object.assign(t, {
				"Bk  ": n,
				"Nm  ": r,
				bookID: i,
				bookKey: o
			});
		}
		return t;
	}
	function be(e) {
		if (!e) return {
			_name: "",
			_classID: "RGBC",
			"Rd  ": 0,
			"Grn ": 0,
			"Bl  ": 0
		};
		if ("r" in e) return {
			_name: "",
			_classID: "RGBC",
			"Rd  ": e.r || 0,
			"Grn ": e.g || 0,
			"Bl  ": e.b || 0
		};
		if ("fr" in e) return {
			_name: "",
			_classID: "RGBC",
			redFloat: e.fr,
			greenFloat: e.fg,
			blueFloat: e.fb
		};
		if ("h" in e) return {
			_name: "",
			_classID: "HSBC",
			"H   ": Te(K("H   ", e.h || 0)),
			Strt: K("Strt", e.s || 0),
			Brgh: K("Brgh", e.b || 0)
		};
		if ("c" in e) return {
			_name: "",
			_classID: "CMYC",
			"Cyn ": K("Cyn ", e.c || 0),
			Mgnt: K("Mgnt", e.m || 0),
			"Ylw ": K("Ylw ", e.y || 0),
			Blck: K("Blck", e.k || 0)
		};
		if ("l" in e) return {
			_name: "",
			_classID: "LbCl",
			Lmnc: K("Lmnc", e.l || 0),
			"A   ": K("A   ", e.a || 0),
			"B   ": K("B   ", e.b || 0)
		};
		if ("k" in e) return {
			_name: "",
			_classID: "Grsc",
			"Gry ": K("Gry ", e.k || 0)
		};
		throw Error("Invalid color value");
	}
	function Y(e) {
		if (e === void 0) return 0;
		if (e.units !== "Angle") throw Error(`Invalid units: ${e.units}`);
		return e.value;
	}
	function X(e) {
		if (e === void 0) return 1;
		if (e.units !== "Percent") throw Error(`Invalid units: ${e.units}`);
		return e.value / 100;
	}
	function xe(e) {
		if (e === void 0) return 1;
		if (e.units === "Percent") return e.value / 100;
		if (e.units === "Angle") return e.value / 360;
		throw Error(`Invalid units: ${e.units}`);
	}
	function Se({ units: e, value: t }) {
		if (e !== "Pixels" && e !== "Millimeters" && e !== "Points" && e !== "None" && e !== "Picas" && e !== "Inches" && e !== "Centimeters" && e !== "Density" && e !== "Distance") throw Error(`Invalid units: ${JSON.stringify({
			units: e,
			value: t
		})}`);
		return {
			value: t,
			units: e
		};
	}
	function Ce(e, t = "Pixels") {
		return typeof e == "number" ? {
			value: e,
			units: t
		} : Se(e);
	}
	function we({ units: e, value: t }, n) {
		if (e !== n) throw Error(`Invalid units: ${JSON.stringify({
			units: e,
			value: t
		})}`);
		return t;
	}
	function Te(e) {
		return {
			units: "Angle",
			value: e || 0
		};
	}
	function Z(e) {
		return {
			units: "Percent",
			value: Math.round((e || 0) * 100)
		};
	}
	function Ee(e) {
		return {
			units: "Percent",
			value: (e || 0) * 100
		};
	}
	function Q(e, t) {
		if (e == null) return {
			units: "Pixels",
			value: 0
		};
		if (typeof e != "object") throw Error(`Invalid value: ${JSON.stringify(e)} (key: ${t}) (should have value and units)`);
		let { units: n, value: r } = e;
		if (typeof r != "number") throw Error(`Invalid value in ${JSON.stringify(e)} (key: ${t})`);
		if (n !== "Pixels" && n !== "Millimeters" && n !== "Points" && n !== "None" && n !== "Picas" && n !== "Inches" && n !== "Centimeters" && n !== "Density" && n !== "Distance") throw Error(`Invalid units in ${JSON.stringify(e)} (key: ${t})`);
		return {
			units: n,
			value: r
		};
	}
	function De({ numerator: e, denominator: t }) {
		return {
			numerator: e,
			denominator: t
		};
	}
	e.textGridding = (0, i.createEnum)("textGridding", "none", {
		none: "None",
		round: "Rnd "
	}), e.Ornt = (0, i.createEnum)("Ornt", "horizontal", {
		horizontal: "Hrzn",
		vertical: "Vrtc"
	}), e.Annt = (0, i.createEnum)("Annt", "sharp", {
		none: "Anno",
		sharp: "antiAliasSharp",
		crisp: "AnCr",
		strong: "AnSt",
		smooth: "AnSm",
		platform: "antiAliasPlatformGray",
		platformLCD: "antiAliasPlatformLCD"
	}), e.warpStyle = (0, i.createEnum)("warpStyle", "none", {
		none: "warpNone",
		arc: "warpArc",
		arcLower: "warpArcLower",
		arcUpper: "warpArcUpper",
		arch: "warpArch",
		bulge: "warpBulge",
		shellLower: "warpShellLower",
		shellUpper: "warpShellUpper",
		flag: "warpFlag",
		wave: "warpWave",
		fish: "warpFish",
		rise: "warpRise",
		fisheye: "warpFisheye",
		inflate: "warpInflate",
		squeeze: "warpSqueeze",
		twist: "warpTwist",
		cylinder: "warpCylinder",
		custom: "warpCustom"
	}), e.BlnM = (0, i.createEnum)("BlnM", "normal", {
		normal: "Nrml",
		dissolve: "Dslv",
		darken: "Drkn",
		multiply: "Mltp",
		"color burn": "CBrn",
		"linear burn": "linearBurn",
		"darker color": "darkerColor",
		lighten: "Lghn",
		screen: "Scrn",
		"color dodge": "CDdg",
		"linear dodge": "linearDodge",
		"lighter color": "lighterColor",
		overlay: "Ovrl",
		"soft light": "SftL",
		"hard light": "HrdL",
		"vivid light": "vividLight",
		"linear light": "linearLight",
		"pin light": "pinLight",
		"hard mix": "hardMix",
		difference: "Dfrn",
		exclusion: "Xclu",
		subtract: "blendSubtraction",
		divide: "blendDivide",
		hue: "H   ",
		saturation: "Strt",
		color: "Clr ",
		luminosity: "Lmns",
		"linear height": "linearHeight",
		height: "Hght",
		subtraction: "Sbtr",
		"pass through": "passThrough"
	}), e.BESl = (0, i.createEnum)("BESl", "inner bevel", {
		"inner bevel": "InrB",
		"outer bevel": "OtrB",
		emboss: "Embs",
		"pillow emboss": "PlEb",
		"stroke emboss": "strokeEmboss"
	}), e.bvlT = (0, i.createEnum)("bvlT", "smooth", {
		smooth: "SfBL",
		"chisel hard": "PrBL",
		"chisel soft": "Slmt"
	}), e.BESs = (0, i.createEnum)("BESs", "up", {
		up: "In  ",
		down: "Out "
	}), e.BETE = (0, i.createEnum)("BETE", "softer", {
		softer: "SfBL",
		precise: "PrBL"
	}), e.IGSr = (0, i.createEnum)("IGSr", "edge", {
		edge: "SrcE",
		center: "SrcC"
	}), e.GrdT = (0, i.createEnum)("GrdT", "linear", {
		linear: "Lnr ",
		radial: "Rdl ",
		angle: "Angl",
		reflected: "Rflc",
		diamond: "Dmnd"
	}), e.animInterpStyleEnum = (0, i.createEnum)("animInterpStyle", "linear", {
		linear: "Lnr ",
		hold: "hold"
	}), e.stdTrackID = (0, i.createEnum)("stdTrackID", "opacity", {
		opacity: "opacityTrack",
		style: "styleTrack",
		sheetTransform: "sheetTransformTrack",
		sheetPosition: "sheetPositionTrack",
		globalLighting: "globalLightingTrack"
	}), e.gradientInterpolationMethodType = (0, i.createEnum)("gradientInterpolationMethodType", "perceptual", {
		perceptual: "Perc",
		linear: "Lnr ",
		classic: "Gcls",
		smooth: "Smoo"
	}), e.Clry = (0, i.createEnum)("Clry", "user", {
		user: "UsrS",
		foreground: "FrgC",
		background: "BckC"
	}), e.ClrS = (0, i.createEnum)("ClrS", "rgb", {
		rgb: "RGBC",
		hsb: "HSBl",
		lab: "LbCl",
		hsl: "HSLC"
	}), e.FStl = (0, i.createEnum)("FStl", "outside", {
		outside: "OutF",
		center: "CtrF",
		inside: "InsF"
	}), e.FrFl = (0, i.createEnum)("FrFl", "color", {
		color: "SClr",
		gradient: "GrFl",
		pattern: "Ptrn"
	}), e.ESliceType = (0, i.createEnum)("ESliceType", "image", {
		image: "Img ",
		noImage: "noImage"
	}), e.ESliceHorzAlign = (0, i.createEnum)("ESliceHorzAlign", "default", { default: "default" }), e.ESliceVertAlign = (0, i.createEnum)("ESliceVertAlign", "default", { default: "default" }), e.ESliceOrigin = (0, i.createEnum)("ESliceOrigin", "userGenerated", {
		userGenerated: "userGenerated",
		autoGenerated: "autoGenerated",
		layer: "layer"
	}), e.ESliceBGColorType = (0, i.createEnum)("ESliceBGColorType", "none", {
		none: "None",
		matte: "matte",
		color: "Clr "
	}), e.strokeStyleLineCapType = (0, i.createEnum)("strokeStyleLineCapType", "butt", {
		butt: "strokeStyleButtCap",
		round: "strokeStyleRoundCap",
		square: "strokeStyleSquareCap"
	}), e.strokeStyleLineJoinType = (0, i.createEnum)("strokeStyleLineJoinType", "miter", {
		miter: "strokeStyleMiterJoin",
		round: "strokeStyleRoundJoin",
		bevel: "strokeStyleBevelJoin"
	}), e.strokeStyleLineAlignment = (0, i.createEnum)("strokeStyleLineAlignment", "inside", {
		inside: "strokeStyleAlignInside",
		center: "strokeStyleAlignCenter",
		outside: "strokeStyleAlignOutside"
	}), e.BlrM = (0, i.createEnum)("BlrM", "spin", {
		spin: "Spn ",
		zoom: "Zm  "
	}), e.BlrQ = (0, i.createEnum)("BlrQ", "good", {
		draft: "Drft",
		good: "Gd  ",
		best: "Bst "
	}), e.SmBM = (0, i.createEnum)("SmBM", "normal", {
		normal: "SBMN",
		"edge only": "SBME",
		"overlay edge": "SBMO"
	}), e.SmBQ = (0, i.createEnum)("SmBQ", "medium", {
		low: "SBQL",
		medium: "SBQM",
		high: "SBQH"
	}), e.DspM = (0, i.createEnum)("DspM", "stretch to fit", {
		"stretch to fit": "StrF",
		tile: "Tile"
	}), e.UndA = (0, i.createEnum)("UndA", "repeat edge pixels", {
		"wrap around": "WrpA",
		"repeat edge pixels": "RptE"
	}), e.Cnvr = (0, i.createEnum)("Cnvr", "rectangular to polar", {
		"rectangular to polar": "RctP",
		"polar to rectangular": "PlrR"
	}), e.RplS = (0, i.createEnum)("RplS", "medium", {
		small: "Sml ",
		medium: "Mdm ",
		large: "Lrg "
	}), e.SphM = (0, i.createEnum)("SphM", "normal", {
		normal: "Nrml",
		"horizontal only": "HrzO",
		"vertical only": "VrtO"
	}), e.Wvtp = (0, i.createEnum)("Wvtp", "sine", {
		sine: "WvSn",
		triangle: "WvTr",
		square: "WvSq"
	}), e.ZZTy = (0, i.createEnum)("ZZTy", "pond ripples", {
		"around center": "ArnC",
		"out from center": "OtFr",
		"pond ripples": "PndR"
	}), e.Dstr = (0, i.createEnum)("Dstr", "uniform", {
		uniform: "Unfr",
		gaussian: "Gsn "
	}), e.Chnl = (0, i.createEnum)("Chnl", "composite", {
		red: "Rd  ",
		green: "Grn ",
		blue: "Bl  ",
		composite: "Cmps"
	}), e.MztT = (0, i.createEnum)("MztT", "fine dots", {
		"fine dots": "FnDt",
		"medium dots": "MdmD",
		"grainy dots": "GrnD",
		"coarse dots": "CrsD",
		"short lines": "ShrL",
		"medium lines": "MdmL",
		"long lines": "LngL",
		"short strokes": "ShSt",
		"medium strokes": "MdmS",
		"long strokes": "LngS"
	}), e.Lns = (0, i.createEnum)("Lns ", "50-300mm zoom", {
		"50-300mm zoom": "Zm  ",
		"32mm prime": "Nkn ",
		"105mm prime": "Nkn1",
		"movie prime": "PnVs"
	}), e.blurType = (0, i.createEnum)("blurType", "gaussian blur", {
		"gaussian blur": "GsnB",
		"lens blur": "lensBlur",
		"motion blur": "MtnB"
	}), e.DfsM = (0, i.createEnum)("DfsM", "normal", {
		normal: "Nrml",
		"darken only": "DrkO",
		"lighten only": "LghO",
		anisotropic: "anisotropic"
	}), e.ExtT = (0, i.createEnum)("ExtT", "blocks", {
		blocks: "Blks",
		pyramids: "Pyrm"
	}), e.ExtR = (0, i.createEnum)("ExtR", "random", {
		random: "Rndm",
		"level-based": "LvlB"
	}), e.FlCl = (0, i.createEnum)("FlCl", "background color", {
		"background color": "FlBc",
		"foreground color": "FlFr",
		"inverse image": "FlIn",
		"unaltered image": "FlSm"
	}), e.CntE = (0, i.createEnum)("CntE", "upper", {
		lower: "Lwr ",
		upper: "Upr "
	}), e.WndM = (0, i.createEnum)("WndM", "wind", {
		wind: "Wnd ",
		blast: "Blst",
		stagger: "Stgr"
	}), e.Drct = (0, i.createEnum)("Drct", "right", {
		left: "Left",
		right: "Rght"
	}), e.IntE = (0, i.createEnum)("IntE", "odd lines", {
		"odd lines": "ElmO",
		"even lines": "ElmE"
	}), e.IntC = (0, i.createEnum)("IntC", "interpolation", {
		duplication: "CrtD",
		interpolation: "CrtI"
	}), e.FlMd = (0, i.createEnum)("FlMd", "wrap around", {
		"set to transparent": "Bckg",
		"repeat edge pixels": "Rpt ",
		"wrap around": "Wrp "
	}), e.prjM = (0, i.createEnum)("prjM", "fisheye", {
		fisheye: "fisP",
		perspective: "perP",
		auto: "auto",
		"full spherical": "fusP"
	}), e.presetKindType = (0, i.createEnum)("presetKindType", "custom", {
		custom: "presetKindCustom",
		default: "presetKindDefault"
	}), e.patternColorHandling = (0, i.createEnum)("", "convert", {
		convert: "conv",
		"avoid conversion": "avod",
		"luminance only": "lumi"
	});
})), tt = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.resourceHandlersMap = e.resourceHandlers = void 0, e.shouldReadResource = d;
	var t = Qe(), n = st(), r = nt(), i = ct(), a = Ze(), o = $e(), s = et();
	e.resourceHandlers = [], e.resourceHandlersMap = {};
	function c(e) {
		let t = [], n = new Proxy({}, { get(e, n) {
			typeof n == "string" && !t.includes(n) && t.push(n);
		} });
		try {
			e(n);
		} catch {}
		return t;
	}
	var l = /* @__PURE__ */ new Set([
		"layersGroup",
		"layerGroupsEnabledId",
		"alphaChannelNames",
		"transparencyIndex"
	]);
	function u(t, n, r, i, a = {}) {
		let o = a.fields ?? c(n), s = o.some((e) => l.has(e)), u = {
			key: t,
			keyCount: a.keyCount ?? 1,
			has: n,
			read: r,
			write: i,
			name: a.name,
			fields: o,
			required: s
		};
		e.resourceHandlers.push(u);
		for (let t = 0; t < u.keyCount; t++) e.resourceHandlersMap[u.key + t] = u;
	}
	function d(e, t) {
		return !t || e.required || t.size > 0 && e.fields.some((e) => t.has(e));
	}
	var f = [
		void 0,
		"PPI",
		"PPCM"
	], p = [
		void 0,
		"Inches",
		"Centimeters",
		"Points",
		"Picas",
		"Columns"
	], m = "0123456789abcdef";
	function h(e) {
		return e <= 57 ? e - 48 : e >= 97 ? e - 87 : e - 55;
	}
	function g(e, t) {
		return h(e.charCodeAt(t)) << 4 | h(e.charCodeAt(t + 1));
	}
	function _(e, t) {
		let n = (0, r.readBytes)(e, t);
		return (0, r.decodeUtf8)(e, n);
	}
	function v(e, t) {
		let n = (0, o.encodeString)(t);
		(0, i.writeBytes)(e, n);
	}
	function y(e) {
		let t = (0, r.readUint8)(e);
		return b(e, (0, r.readBytes)(e, t));
	}
	function b(e, t) {
		let n = !1;
		for (let e = 0; e < t.byteLength; e++) if (t[e] & 128) {
			n = !0;
			break;
		}
		if (n) {
			for (let n of [(0, r.getGbkStrictDecoder)(e), (0, r.getUtf8StrictDecoder)(e)]) if (n) try {
				return n.decode(t);
			} catch {}
		}
		return (0, r.decodeUtf8)(e, t);
	}
	function x(e) {
		let t = "";
		for (let n = 0; n < e.length;) {
			let r = e.codePointAt(n);
			t += r > 127 ? "?" : String.fromCharCode(r), n += r > 65535 ? 2 : 1;
		}
		return t.length > 255 ? t.substring(0, 255) : t;
	}
	function S(e, t) {
		let n = (0, o.encodeString)(x(t));
		(0, i.writeUint8)(e, n.byteLength), (0, i.writeBytes)(e, n);
	}
	u(1028, (e) => e.iptcData !== void 0, (e, t, n) => {
		t.iptcData = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t.iptcData);
	}), u(1061, (e) => e.captionDigest !== void 0, (e, t) => {
		let n = "";
		for (let t = 0; t < 16; t++) {
			let t = (0, r.readUint8)(e);
			n += m[t >> 4], n += m[t & 15];
		}
		t.captionDigest = n;
	}, (e, t) => {
		for (let n = 0; n < 16; n++) (0, i.writeUint8)(e, g(t.captionDigest, n * 2));
	}), u(1060, (e) => e.xmpMetadata !== void 0, (e, t, n) => {
		t.xmpMetadata = _(e, n());
	}, (e, t) => {
		v(e, t.xmpMetadata);
	});
	var C = (0, a.createEnum)("Inte", "perceptual", {
		perceptual: "Img ",
		saturation: "Grp ",
		"relative colorimetric": "Clrm",
		"absolute colorimetric": "AClr"
	});
	u(1085, (e) => e.windowsDevMode !== void 0, (e, t, n) => {
		t.windowsDevMode = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t.windowsDevMode);
	}), u(1082, (e) => e.printInformation !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e);
		t.printInformation = {
			printerName: n.printerName || "",
			renderingIntent: C.decode(n.Inte ?? "Inte.Img ")
		};
		let r = t.printInformation;
		n.PstS !== void 0 && (r.printerManagesColors = n.PstS), n.ClrS === "ClrS.Grys" && (r.printerProfileColorSpace = "grayscale"), n["Nm  "] !== void 0 && (r.printerProfile = n["Nm  "]), n.MpBl !== void 0 && (r.blackPointCompensation = n.MpBl), n.printSixteenBit !== void 0 && (r.printSixteenBit = n.printSixteenBit), n.hardProof !== void 0 && (r.hardProof = n.hardProof), n.printProofSetup && (r.proofSetup = "Bltn" in n.printProofSetup ? { builtin: n.printProofSetup.Bltn.split(".")[1] } : {
			profile: n.printProofSetup.profile,
			renderingIntent: C.decode(n.printProofSetup.Inte ?? "Inte.Img "),
			blackPointCompensation: !!n.printProofSetup.MpBl,
			paperWhite: !!n.printProofSetup.paperWhite
		});
	}, (e, t) => {
		let n = t.printInformation, r = {};
		n.printerManagesColors ? r.PstS = !0 : (n.hardProof !== void 0 && (r.hardProof = !!n.hardProof), r.ClrS = n.printerProfileColorSpace === "grayscale" ? "ClrS.Grys" : "ClrS.RGBC", n.printerProfile !== void 0 && (r["Nm  "] = n.printerProfile)), r.Inte = C.encode(n.renderingIntent), !n.printerManagesColors && n.blackPointCompensation !== void 0 && (r.MpBl = !!n.blackPointCompensation), r.printSixteenBit = !!n.printSixteenBit, r.printerName = n.printerName || "", n.proofSetup && "profile" in n.proofSetup ? r.printProofSetup = {
			profile: n.proofSetup.profile || "",
			Inte: C.encode(n.proofSetup.renderingIntent),
			MpBl: !!n.proofSetup.blackPointCompensation,
			paperWhite: !!n.proofSetup.paperWhite
		} : n.proofSetup && (r.printProofSetup = { Bltn: `builtinProof.${n.proofSetup.builtin || "proofCMYK"}` }), (0, s.writeVersionAndDescriptor)(e, "", "printOutput", r);
	}), u(1083, (e) => e.printStyle !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e);
		t.printStyle = {
			caption: n.Cptn,
			calibrationBars: n.Clbr,
			registrationMarks: n.RgsM,
			cornerCropMarks: n.CrnC,
			centerCropMarks: n.CntC,
			labels: n.Lbls,
			negative: n.Ngtv,
			emulsionDown: n.EmlD,
			interpolate: n.Intr,
			backgroundColor: (0, s.parseColor)(n.Bckg),
			border: (0, s.parseUnits)(n.BrdT),
			bleed: (0, s.parseUnits)(n["Bld "]),
			resolution: (0, s.parseUnits)(n.Rslt),
			vectorData: n.vectorData,
			pagePosition: n.PgPs === "PgPs.PgPC" ? "centered" : n.PgPs,
			left: (0, s.parseUnits)(n.Left),
			top: (0, s.parseUnits)(n["Top "]),
			scale: (0, s.parsePercent)(n["Scl "])
		}, n.cropWhenPrinting !== void 0 && (t.printStyle.cropWhenPrinting = n.cropWhenPrinting, t.printStyle.cropRect = {
			top: n.cropRectTop || 0,
			left: n.cropRectLeft || 0,
			bottom: n.cropRectBottom || 0,
			right: n.cropRectRight || 0
		});
	}, (e, t) => {
		let n = t.printStyle, r = {
			Cptn: !!n.caption,
			Clbr: !!n.calibrationBars,
			RgsM: !!n.registrationMarks,
			CrnC: !!n.cornerCropMarks,
			CntC: !!n.centerCropMarks,
			Lbls: !!n.labels,
			Ngtv: !!n.negative,
			EmlD: !!n.emulsionDown,
			Intr: !!n.interpolate,
			Bckg: (0, s.serializeColor)(n.backgroundColor || {
				r: 255,
				g: 255,
				b: 255
			}),
			BrdT: (0, s.unitsValue)(n.border || {
				units: "Distance",
				value: 0
			}, "border"),
			"Bld ": (0, s.unitsValue)(n.bleed || {
				units: "Distance",
				value: 0
			}, "bleed"),
			Rslt: (0, s.unitsValue)(n.resolution || {
				units: "Pixels",
				value: 72
			}, "resolution"),
			vectorData: n.vectorData ?? !0,
			PgPs: !n.pagePosition || n.pagePosition === "centered" ? "PgPs.PgPC" : n.pagePosition,
			Left: (0, s.unitsValue)(n.left || {
				units: "Distance",
				value: 0
			}, "left"),
			"Top ": (0, s.unitsValue)(n.top || {
				units: "Distance",
				value: 0
			}, "top"),
			"Scl ": (0, s.unitsPercentF)(n.scale ?? 1)
		};
		(n.cropWhenPrinting !== void 0 || n.cropRect) && (r.cropWhenPrinting = !!n.cropWhenPrinting, r.cropRectBottom = n.cropRect?.bottom ?? 0, r.cropRectLeft = n.cropRect?.left ?? 0, r.cropRectRight = n.cropRect?.right ?? 0, r.cropRectTop = n.cropRect?.top ?? 0), (0, s.writeVersionAndDescriptor)(e, "", "printOutputOptions", r);
	}), u(1005, (e) => e.resolutionInfo !== void 0, (e, t) => {
		let n = (0, r.readFixedPoint32)(e), i = (0, r.readUint16)(e), a = (0, r.readUint16)(e), o = (0, r.readFixedPoint32)(e), s = (0, r.readUint16)(e), c = (0, r.readUint16)(e);
		t.resolutionInfo = {
			horizontalResolution: n,
			horizontalResolutionUnit: f[i] || "PPI",
			widthUnit: p[a] || "Inches",
			verticalResolution: o,
			verticalResolutionUnit: f[s] || "PPI",
			heightUnit: p[c] || "Inches"
		};
	}, (e, t) => {
		let n = t.resolutionInfo;
		(0, i.writeFixedPoint32)(e, n.horizontalResolution || 0), (0, i.writeUint16)(e, Math.max(1, f.indexOf(n.horizontalResolutionUnit))), (0, i.writeUint16)(e, Math.max(1, p.indexOf(n.widthUnit))), (0, i.writeFixedPoint32)(e, n.verticalResolution || 0), (0, i.writeUint16)(e, Math.max(1, f.indexOf(n.verticalResolutionUnit))), (0, i.writeUint16)(e, Math.max(1, p.indexOf(n.heightUnit)));
	});
	var w = [
		"centered",
		"size to fit",
		"user defined"
	];
	u(1062, (e) => e.printScale !== void 0, (e, t) => {
		t.printScale = {
			style: w[(0, r.readInt16)(e)],
			x: (0, r.readFloat32)(e),
			y: (0, r.readFloat32)(e),
			scale: (0, r.readFloat32)(e)
		};
	}, (e, t) => {
		let { style: n, x: r, y: a, scale: o } = t.printScale;
		(0, i.writeInt16)(e, Math.max(0, w.indexOf(n))), (0, i.writeFloat32)(e, r || 0), (0, i.writeFloat32)(e, a || 0), (0, i.writeFloat32)(e, o || 0);
	}), u(1006, (e) => e.alphaChannelNames !== void 0, (e, t, n) => {
		if (t.alphaChannelNames) (0, r.skipBytes)(e, n());
		else for (t.alphaChannelNames = []; n() > 0;) {
			let n = y(e);
			t.alphaChannelNames.push(n);
		}
	}, (e, t) => {
		for (let n of t.alphaChannelNames) S(e, n);
	}), u(1045, (e) => e.alphaChannelNames !== void 0, (e, t, n) => {
		for (t.alphaChannelNames = []; n() > 0;) t.alphaChannelNames.push((0, r.readUnicodeString)(e));
	}, (e, t) => {
		for (let n of t.alphaChannelNames) (0, i.writeUnicodeStringWithPadding)(e, n);
	});
	var T = [
		"selected",
		"protected",
		"spot"
	], E = [
		0,
		1,
		2,
		7,
		8
	];
	function D(e) {
		let t = {
			opacity: 0,
			kind: "selected"
		}, n = e.view.getUint16(e.offset);
		E.indexOf(n) === -1 ? ((0, r.skipBytes)(e, 2), t.rawColor = {
			colorSpace: n,
			values: [
				(0, r.readUint16)(e),
				(0, r.readUint16)(e),
				(0, r.readUint16)(e),
				(0, r.readUint16)(e)
			]
		}) : t.color = (0, r.readColor)(e), t.opacity = (0, r.readUint16)(e) / 100;
		let i = T[(0, r.readUint8)(e)];
		if (!i) throw Error("Invalid display info kind");
		return t.kind = i, t;
	}
	u(1007, () => !1, (e, t, n) => {
		let i = [];
		for (; n() >= 14;) i.push(D(e)), (0, r.skipBytes)(e, 1);
		t.alphaChannelDisplayInfo ||= i;
	}, () => {}, { fields: ["alphaChannelDisplayInfo"] }), u(1077, (e) => e.alphaChannelDisplayInfo !== void 0, (e, t, n) => {
		let i = (0, r.readUint32)(e);
		if (i !== 1) throw Error(`Invalid display info version: ${i}`);
		for (t.alphaChannelDisplayInfo = []; n() >= 13;) t.alphaChannelDisplayInfo.push(D(e));
	}, (e, t) => {
		(0, i.writeUint32)(e, 1);
		for (let n of t.alphaChannelDisplayInfo) {
			if (!n.color && n.rawColor) {
				(0, i.writeUint16)(e, n.rawColor.colorSpace);
				for (let t = 0; t < 4; t++) (0, i.writeUint16)(e, n.rawColor.values[t] | 0);
			} else (0, i.writeColor)(e, n.color || {
				r: 255,
				g: 0,
				b: 0
			});
			(0, i.writeUint16)(e, Math.round((0, a.clamp)(n.opacity, 0, 1) * 100)), (0, i.writeUint8)(e, Math.max(0, T.indexOf(n.kind)));
		}
	}), u(1053, (e) => e.alphaIdentifiers !== void 0, (e, t, n) => {
		for (t.alphaIdentifiers = []; n() >= 4;) t.alphaIdentifiers.push((0, r.readUint32)(e));
	}, (e, t) => {
		for (let n of t.alphaIdentifiers) (0, i.writeUint32)(e, n);
	}), u(1010, (e) => e.backgroundColor !== void 0, (e, t) => t.backgroundColor = (0, r.readColor)(e), (e, t) => (0, i.writeColor)(e, t.backgroundColor)), u(1037, (e) => e.globalAngle !== void 0, (e, t) => t.globalAngle = (0, r.readInt32)(e), (e, t) => (0, i.writeInt32)(e, t.globalAngle)), u(1049, (e) => e.globalAltitude !== void 0, (e, t) => t.globalAltitude = (0, r.readUint32)(e), (e, t) => (0, i.writeUint32)(e, t.globalAltitude)), u(1011, (e) => e.printFlags !== void 0, (e, t, n) => {
		t.printFlags = {
			labels: !!(0, r.readUint8)(e),
			cropMarks: !!(0, r.readUint8)(e),
			colorBars: !!(0, r.readUint8)(e),
			registrationMarks: !!(0, r.readUint8)(e),
			negative: !!(0, r.readUint8)(e),
			flip: !!(0, r.readUint8)(e),
			interpolate: !!(0, r.readUint8)(e),
			caption: !!(0, r.readUint8)(e),
			printFlags: n() ? !!(0, r.readUint8)(e) : !1
		};
	}, (e, t) => {
		let n = t.printFlags;
		(0, i.writeUint8)(e, +!!n.labels), (0, i.writeUint8)(e, +!!n.cropMarks), (0, i.writeUint8)(e, +!!n.colorBars), (0, i.writeUint8)(e, +!!n.registrationMarks), (0, i.writeUint8)(e, +!!n.negative), (0, i.writeUint8)(e, +!!n.flip), (0, i.writeUint8)(e, +!!n.interpolate), (0, i.writeUint8)(e, +!!n.caption), (0, i.writeUint8)(e, +!!n.printFlags);
	}), u(1034, (e) => e.copyrighted !== void 0, (e, t) => {
		t.copyrighted = !!(0, r.readUint8)(e);
	}, (e, t) => {
		(0, i.writeUint8)(e, +!!t.copyrighted);
	}), u(1035, (e) => e.url !== void 0, (e, t, n) => {
		t.url = (0, r.readAsciiString)(e, n());
	}, (e, t) => {
		(0, i.writeAsciiString)(e, t.url);
	}), u(1e4, (e) => e.printFlagsInfo !== void 0, (e, t) => {
		let n = (0, r.readUint16)(e);
		if (n !== 1) throw Error(`Invalid print flags information version: ${n}`);
		let i = !!(0, r.readUint8)(e);
		(0, r.skipBytes)(e, 1), t.printFlagsInfo = {
			centerCropMarks: i,
			bleedWidth: (0, r.readUint32)(e),
			bleedWidthScale: (0, r.readUint16)(e)
		};
	}, (e, t) => {
		let n = t.printFlagsInfo;
		(0, i.writeUint16)(e, 1), (0, i.writeUint8)(e, +!!n.centerCropMarks), (0, i.writeUint8)(e, 0), (0, i.writeUint32)(e, n.bleedWidth | 0), (0, i.writeUint16)(e, n.bleedWidthScale | 0);
	}), u(1046, (e) => e.indexedColorCount !== void 0, (e, t) => {
		t.indexedColorCount = (0, r.readUint16)(e);
	}, (e, t) => {
		(0, i.writeUint16)(e, t.indexedColorCount);
	}), u(1047, (e) => e.transparencyIndex !== void 0, (e, t) => {
		t.transparencyIndex = (0, r.readUint16)(e);
	}, (e, t) => {
		(0, i.writeUint16)(e, t.transparencyIndex);
	});
	var O = ["lines/inch", "lines/cm"], k = [
		"round",
		"ellipse",
		"line",
		"square",
		"cross",
		void 0,
		"diamond"
	];
	function A(e, t) {
		let n = [];
		for (; t() >= 18;) {
			let t = (0, r.readFixedPoint32)(e), i = O[(0, r.readUint16)(e) - 1];
			if (!i) throw Error("Invalid halftone screen frequency units");
			let a = (0, r.readFixedPoint32)(e), o = k[(0, r.readInt16)(e)];
			if (!o) throw Error("Invalid halftone screen shape");
			(0, r.skipBytes)(e, 4);
			let s = !!(0, r.readUint8)(e), c = !!(0, r.readUint8)(e);
			n.push({
				frequency: t,
				frequencyUnits: i,
				angle: a,
				shape: o,
				accurateScreens: s,
				printerDefaultScreens: c
			});
		}
		return n;
	}
	function j(e, t) {
		for (let n of t) (0, i.writeFixedPoint32)(e, n.frequency), (0, i.writeUint16)(e, Math.max(0, O.indexOf(n.frequencyUnits)) + 1), (0, i.writeFixedPoint32)(e, n.angle), (0, i.writeInt16)(e, Math.max(0, k.indexOf(n.shape))), (0, i.writeZeros)(e, 4), (0, i.writeUint8)(e, +!!n.accurateScreens), (0, i.writeUint8)(e, +!!n.printerDefaultScreens);
	}
	u(1012, (e) => e.grayscaleHalftoneScreens !== void 0, (e, t, n) => t.grayscaleHalftoneScreens = A(e, n), (e, t) => j(e, t.grayscaleHalftoneScreens)), u(1013, (e) => e.colorHalftoneScreens !== void 0, (e, t, n) => t.colorHalftoneScreens = A(e, n), (e, t) => j(e, t.colorHalftoneScreens));
	function M(e, t) {
		let n = [];
		for (; t() >= 28;) {
			let t = [];
			for (let n = 0; n < 13; n++) t.push((0, r.readInt16)(e));
			let i = !!(0, r.readUint16)(e);
			n.push({
				curve: t,
				override: i
			});
		}
		return n;
	}
	function N(e, t) {
		for (let n of t) {
			for (let t = 0; t < 13; t++) (0, i.writeInt16)(e, n.curve[t] ?? -1);
			(0, i.writeUint16)(e, +!!n.override);
		}
	}
	u(1014, (e) => e.duotoneHalftoneScreens !== void 0, (e, t, n) => t.duotoneHalftoneScreens = A(e, n), (e, t) => j(e, t.duotoneHalftoneScreens)), u(1017, (e) => e.duotoneTransferFunctions !== void 0, (e, t, n) => t.duotoneTransferFunctions = M(e, n), (e, t) => N(e, t.duotoneTransferFunctions)), u(1018, (e) => e.duotoneImageInformation !== void 0, (e, t, n) => t.duotoneImageInformation = (0, r.readBytes)(e, n()), (e, t) => (0, i.writeBytes)(e, t.duotoneImageInformation)), u(1066, (e) => e.alternateDuotoneColors !== void 0, (e, t, n) => {
		if ((0, r.readUint16)(e) !== 1) throw Error("Invalid alternate duotone colors version");
		let i = [], a = (0, r.readUint16)(e);
		for (let t = 0; t < a && n() >= 10; t++) i.push((0, r.readColor)(e));
		let o = (0, r.readUint16)(e);
		if (o * 3 > n()) throw Error("Invalid alternate duotone colors Lab table size");
		t.alternateDuotoneColors = {
			colors: i,
			labColors: (0, r.readBytes)(e, o * 3)
		};
	}, (e, t) => {
		let { colors: n, labColors: r } = t.alternateDuotoneColors;
		(0, i.writeUint16)(e, 1), (0, i.writeUint16)(e, n.length);
		for (let t of n) (0, i.writeColor)(e, t);
		(0, i.writeUint16)(e, Math.floor(r.byteLength / 3)), (0, i.writeBytes)(e, r.subarray(0, Math.floor(r.byteLength / 3) * 3));
	}), u(1015, (e) => e.grayscaleTransferFunctions !== void 0, (e, t, n) => t.grayscaleTransferFunctions = M(e, n), (e, t) => N(e, t.grayscaleTransferFunctions)), u(1016, (e) => e.colorTransferFunctions !== void 0, (e, t, n) => t.colorTransferFunctions = M(e, n), (e, t) => N(e, t.colorTransferFunctions)), u(1080, (e) => e.countInformation !== void 0, (e, t) => {
		t.countInformation = (0, s.readVersionAndDescriptor)(e).countGroupList.map((e) => ({
			color: {
				r: e["Rd  "],
				g: e["Grn "],
				b: e["Bl  "]
			},
			name: e["Nm  "],
			size: e["Rds "],
			fontSize: e.fontSize,
			visible: e.Vsbl,
			points: e.countObjectList.map((e) => ({
				x: e["X   "],
				y: e["Y   "]
			}))
		}));
	}, (e, t) => {
		let n = {
			Vrsn: 1,
			countGroupList: t.countInformation.map((e) => ({
				"Rd  ": e.color.r,
				"Grn ": e.color.g,
				"Bl  ": e.color.b,
				"Nm  ": e.name,
				"Rds ": e.size,
				fontSize: e.fontSize,
				Vsbl: e.visible,
				countObjectList: e.points.map((e) => ({
					"X   ": e.x,
					"Y   ": e.y
				}))
			}))
		};
		(0, s.writeVersionAndDescriptor)(e, "", "Cnt ", n);
	}), u(1024, (e) => e.layerState !== void 0, (e, t) => t.layerState = (0, r.readUint16)(e), (e, t) => (0, i.writeUint16)(e, t.layerState)), u(1026, (e) => e.layersGroup !== void 0, (e, t, n) => {
		for (t.layersGroup = []; n() > 0;) t.layersGroup.push((0, r.readUint16)(e));
	}, (e, t) => {
		for (let n of t.layersGroup) (0, i.writeUint16)(e, n);
	}), u(1072, (e) => e.layerGroupsEnabledId !== void 0, (e, t, n) => {
		for (t.layerGroupsEnabledId = []; n() > 0;) t.layerGroupsEnabledId.push((0, r.readUint8)(e));
	}, (e, t) => {
		for (let n of t.layerGroupsEnabledId) (0, i.writeUint8)(e, n);
	}), u(1069, (e) => e.layerSelectionIds !== void 0, (e, t) => {
		let n = (0, r.readUint16)(e);
		for (t.layerSelectionIds = []; n--;) t.layerSelectionIds.push((0, r.readUint32)(e));
	}, (e, t) => {
		(0, i.writeUint16)(e, t.layerSelectionIds.length);
		for (let n of t.layerSelectionIds) (0, i.writeUint32)(e, n);
	}), u(1032, (e) => e.gridAndGuidesInformation !== void 0, (e, t) => {
		let n = (0, r.readUint32)(e), i = (0, r.readUint32)(e), a = (0, r.readUint32)(e), o = (0, r.readUint32)(e);
		if (n !== 1) throw Error(`Invalid 1032 resource version: ${n}`);
		let s = t.gridAndGuidesInformation?.guides, c = [];
		for (let t = 0; t < o; t++) {
			let n = {
				location: (0, r.readInt32)(e) / 32,
				direction: (0, r.readUint8)(e) ? "horizontal" : "vertical"
			};
			s?.length === o && s[t].color && (n.color = s[t].color), s?.length === o && s[t].id && (n.id = s[t].id), c.push(n);
		}
		t.gridAndGuidesInformation = {
			grid: {
				horizontal: i,
				vertical: a
			},
			guides: c
		};
	}, (e, t) => {
		let n = t.gridAndGuidesInformation, r = n.grid || {
			horizontal: 576,
			vertical: 576
		}, a = n.guides || [];
		(0, i.writeUint32)(e, 1), (0, i.writeUint32)(e, Math.round(r.horizontal)), (0, i.writeUint32)(e, Math.round(r.vertical)), (0, i.writeUint32)(e, a.length);
		for (let t of a) (0, i.writeInt32)(e, Math.round(t.location * 32)), (0, i.writeUint8)(e, +(t.direction === "horizontal"));
	});
	var ee = {
		r: 74,
		g: 255,
		b: 255
	};
	u(1092, (e) => e.gridAndGuidesInformation !== void 0, (e, t) => {
		let n = (0, r.readUint32)(e);
		if (n !== 2) throw Error(`Invalid 1092 resource version: ${n}`);
		let i = (0, r.readUint32)(e), a = (0, r.readUint32)(e), o = (0, r.readUint32)(e), s = [];
		for (let t = 0; t < o; t++) {
			let t = (0, r.readInt32)(e) / 32, n = (0, r.readUint8)(e) ? "horizontal" : "vertical";
			(0, r.skipBytes)(e, 1);
			let i = {
				r: (0, r.readUint8)(e),
				g: (0, r.readUint8)(e),
				b: (0, r.readUint8)(e)
			};
			s.push({
				location: t,
				direction: n,
				color: i
			});
		}
		let c = t.gridAndGuidesInformation?.guides;
		c && c.length === o ? c.forEach((e, t) => e.color = s[t].color) : t.gridAndGuidesInformation = {
			grid: {
				horizontal: i,
				vertical: a
			},
			guides: s
		};
	}, (e, t) => {
		let n = t.gridAndGuidesInformation, r = n.grid || {
			horizontal: 576,
			vertical: 576
		}, a = n.guides || [];
		(0, i.writeUint32)(e, 2), (0, i.writeUint32)(e, Math.round(r.horizontal)), (0, i.writeUint32)(e, Math.round(r.vertical)), (0, i.writeUint32)(e, a.length);
		for (let t of a) {
			let n = t.color || ee;
			(0, i.writeInt32)(e, Math.round(t.location * 32)), (0, i.writeUint8)(e, +(t.direction === "horizontal")), (0, i.writeUint8)(e, 0), (0, i.writeUint8)(e, Math.round(n.r)), (0, i.writeUint8)(e, Math.round(n.g)), (0, i.writeUint8)(e, Math.round(n.b));
		}
	});
	var P = "00000000-0000-0000-0000-000000000000";
	u(1097, (e) => !!e.gridAndGuidesInformation && (e.gridAndGuidesInformation.guides || []).every((e) => e.id), (e, t) => {
		let n = (0, r.readUint32)(e), i = [];
		for (let t = 0; t < n; t++) i.push((0, r.readAsciiString)(e, (0, r.readUint32)(e))), (0, r.readUint32)(e), (0, r.readAsciiString)(e, (0, r.readUint32)(e));
		let a = t.gridAndGuidesInformation?.guides;
		a && a.length === n && a.forEach((e, t) => e.id = i[t]);
	}, (e, t) => {
		let n = t.gridAndGuidesInformation.guides || [];
		(0, i.writeUint32)(e, n.length);
		for (let t of n) (0, i.writeUint32)(e, t.id.length), (0, i.writeAsciiString)(e, t.id), (0, i.writeUint32)(e, 0), (0, i.writeUint32)(e, 36), (0, i.writeAsciiString)(e, P);
	}), u(1065, (e) => e.layerComps !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e, !0);
		t.layerComps = { list: [] };
		for (let e of n.list) t.layerComps.list.push({
			id: e.compID,
			name: e["Nm  "],
			capturedInfo: e.capturedInfo
		}), e.comment !== void 0 && (t.layerComps.list[t.layerComps.list.length - 1].comment = e.comment), e.Expn !== void 0 && (t.layerComps.list[t.layerComps.list.length - 1].expanded = e.Expn);
		n.lastAppliedComp !== void 0 && (t.layerComps.lastApplied = n.lastAppliedComp);
	}, (e, t) => {
		let n = t.layerComps, r = { list: [] };
		for (let e of n.list) {
			let t = {};
			t._classID = "Comp", t["Nm  "] = e.name, e.comment !== void 0 && (t.comment = e.comment), t.compID = e.id, t.capturedInfo = e.capturedInfo, e.expanded !== void 0 && (t.Expn = !!e.expanded), r.list.push(t);
		}
		n.lastApplied !== void 0 && (r.lastAppliedComp = n.lastApplied), (0, s.writeVersionAndDescriptor)(e, "", "CompList", r);
	}), a.MOCK_HANDLERS && u(1092, (e) => e._ir1092 !== void 0, (e, t, n) => {
		t._ir1092 = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t._ir1092);
	});
	var F = [
		"normal",
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		"multiply",
		"screen",
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		void 0,
		"difference"
	];
	u(1078, (e) => e.onionSkins !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e);
		t.onionSkins = {
			enabled: n.enab,
			framesBefore: n.numBefore,
			framesAfter: n.numAfter,
			frameSpacing: n.Spcn,
			minOpacity: n.minOpacity / 100,
			maxOpacity: n.maxOpacity / 100,
			blendMode: F[n.BlnM] || "normal"
		};
	}, (e, t) => {
		let n = t.onionSkins, r = {
			Vrsn: 1,
			enab: n.enabled,
			numBefore: n.framesBefore,
			numAfter: n.framesAfter,
			Spcn: n.frameSpacing,
			minOpacity: Math.round(n.minOpacity * 100),
			maxOpacity: Math.round(n.maxOpacity * 100),
			BlnM: Math.max(0, F.indexOf(n.blendMode))
		};
		(0, s.writeVersionAndDescriptor)(e, "", "null", r);
	}), u(1075, (e) => e.timelineInformation !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e);
		t.timelineInformation = {
			enabled: n.enab,
			frameStep: (0, s.frac)(n.frameStep),
			frameRate: n.frameRate,
			time: (0, s.frac)(n.time),
			duration: (0, s.frac)(n.duration),
			workInTime: (0, s.frac)(n.workInTime),
			workOutTime: (0, s.frac)(n.workOutTime),
			repeats: n.LCnt,
			hasMotion: n.hasMotion,
			globalTracks: (0, s.parseTrackList)(n.globalTrackList, e)
		}, n.audioClipGroupList?.audioClipGroupList?.length && (t.timelineInformation.audioClipGroups = n.audioClipGroupList.audioClipGroupList.map((e) => ({
			id: e.groupID,
			muted: e.muted,
			audioClips: e.audioClipList.map(({ clipID: e, timeScope: t, muted: n, audioLevel: r, frameReader: i }) => ({
				id: e,
				start: (0, s.frac)(t.Strt),
				duration: (0, s.frac)(t.duration),
				inTime: (0, s.frac)(t.inTime),
				outTime: (0, s.frac)(t.outTime),
				muted: n,
				audioLevel: r,
				frameReader: {
					type: i.frameReaderType,
					mediaDescriptor: i.mediaDescriptor,
					link: {
						name: i["Lnk "]["Nm  "],
						fullPath: i["Lnk "].fullPath,
						relativePath: i["Lnk "].relPath
					}
				}
			}))
		})));
	}, (e, t) => {
		let n = t.timelineInformation, r = {
			Vrsn: 1,
			enab: n.enabled,
			frameStep: n.frameStep,
			frameRate: n.frameRate,
			time: n.time,
			duration: n.duration,
			workInTime: n.workInTime,
			workOutTime: n.workOutTime,
			LCnt: n.repeats,
			globalTrackList: (0, s.serializeTrackList)(n.globalTracks, e),
			audioClipGroupList: { audioClipGroupList: (n.audioClipGroups ?? []).map((e) => ({
				groupID: e.id,
				muted: e.muted,
				audioClipList: e.audioClips.map((e) => ({
					clipID: e.id,
					timeScope: {
						Vrsn: 1,
						Strt: e.start,
						duration: e.duration,
						inTime: e.inTime,
						outTime: e.outTime
					},
					frameReader: {
						frameReaderType: e.frameReader.type,
						descVersion: 1,
						"Lnk ": {
							descVersion: 1,
							"Nm  ": e.frameReader.link.name,
							fullPath: e.frameReader.link.fullPath,
							relPath: e.frameReader.link.relativePath
						},
						mediaDescriptor: e.frameReader.mediaDescriptor
					},
					muted: e.muted,
					audioLevel: e.audioLevel
				}))
			})) },
			hasMotion: n.hasMotion
		};
		(0, s.writeVersionAndDescriptor)(e, "", "null", r, "anim");
	}), u(1076, (e) => e.sheetDisclosure !== void 0, (e, t) => {
		let n = (0, s.readVersionAndDescriptor)(e);
		t.sheetDisclosure = {}, n.sheetTimelineOptions && (t.sheetDisclosure.sheetTimelineOptions = n.sheetTimelineOptions.map((e) => ({
			sheetID: e.sheetID,
			sheetDisclosed: e.sheetDisclosed,
			lightsDisclosed: e.lightsDisclosed,
			meshesDisclosed: e.meshesDisclosed,
			materialsDisclosed: e.materialsDisclosed
		})));
	}, (e, t) => {
		let n = t.sheetDisclosure, r = { Vrsn: 1 };
		n.sheetTimelineOptions && (r.sheetTimelineOptions = n.sheetTimelineOptions.map((e) => ({
			Vrsn: 2,
			sheetID: e.sheetID,
			sheetDisclosed: e.sheetDisclosed,
			lightsDisclosed: e.lightsDisclosed,
			meshesDisclosed: e.meshesDisclosed,
			materialsDisclosed: e.materialsDisclosed
		}))), (0, s.writeVersionAndDescriptor)(e, "", "null", r);
	}), u(1054, (e) => e.urlsList !== void 0, (e, t) => {
		let n = (0, r.readUint32)(e);
		t.urlsList = [];
		for (let i = 0; i < n; i++) {
			if ((0, r.readSignature)(e) !== "slic" && e.throwForMissingFeatures) throw Error("Unknown long");
			let n = (0, r.readUint32)(e), i = (0, r.readUnicodeString)(e);
			t.urlsList.push({
				id: n,
				url: i,
				ref: "slice"
			});
		}
	}, (e, t) => {
		let n = t.urlsList;
		(0, i.writeUint32)(e, n.length);
		for (let t = 0; t < n.length; t++) (0, i.writeSignature)(e, "slic"), (0, i.writeUint32)(e, n[t].id), (0, i.writeUnicodeString)(e, n[t].url);
	});
	function te(e) {
		return {
			"Top ": e.top,
			Left: e.left,
			Btom: e.bottom,
			Rght: e.right
		};
	}
	function ne(e) {
		return {
			top: e["Top "],
			left: e.Left,
			bottom: e.Btom,
			right: e.Rght
		};
	}
	function re(e, t) {
		return e[Math.max(0, Math.min(e.length - 1, t))];
	}
	var ie = [
		"autoGenerated",
		"layer",
		"userGenerated"
	], ae = ["noImage", "image"], oe = ["default"];
	u(1050, (e) => e.slices ? e.slices.length : 0, (e, t, n) => {
		let i = (0, r.readUint32)(e);
		if (i === 6) {
			t.slices ||= [];
			let i = (0, r.readInt32)(e), a = (0, r.readInt32)(e), o = (0, r.readInt32)(e), c = (0, r.readInt32)(e), l = (0, r.readUnicodeString)(e), u = (0, r.readUint32)(e);
			t.slices.push({
				bounds: {
					top: i,
					left: a,
					bottom: o,
					right: c
				},
				groupName: l,
				slices: []
			});
			let d = t.slices[t.slices.length - 1].slices;
			for (let t = 0; t < u; t++) {
				let t = (0, r.readUint32)(e), n = (0, r.readUint32)(e), i = re(ie, (0, r.readUint32)(e)), a = i == "layer" ? (0, r.readUint32)(e) : 0, o = (0, r.readUnicodeString)(e), s = re(ae, (0, r.readUint32)(e)), c = (0, r.readInt32)(e), l = (0, r.readInt32)(e), u = (0, r.readInt32)(e), f = (0, r.readInt32)(e), p = (0, r.readUnicodeString)(e), m = (0, r.readUnicodeString)(e), h = (0, r.readUnicodeString)(e), g = (0, r.readUnicodeString)(e), _ = !!(0, r.readUint8)(e), v = (0, r.readUnicodeString)(e), y = re(oe, (0, r.readUint32)(e)), b = re(oe, (0, r.readUint32)(e)), x = (0, r.readUint8)(e), S = (0, r.readUint8)(e), C = (0, r.readUint8)(e), w = (0, r.readUint8)(e), T = x + S + C + w === 0 ? "none" : x === 0 ? "matte" : "color";
				d.push({
					id: t,
					groupId: n,
					origin: i,
					associatedLayerId: a,
					name: o,
					target: m,
					message: h,
					altTag: g,
					cellTextIsHTML: _,
					cellText: v,
					horizontalAlignment: y,
					verticalAlignment: b,
					type: s,
					url: p,
					bounds: {
						top: l,
						left: c,
						bottom: f,
						right: u
					},
					backgroundColorType: T,
					backgroundColor: {
						r: S,
						g: C,
						b: w,
						a: x
					}
				});
			}
			if (n()) {
				let t = (0, s.readVersionAndDescriptor)(e), n = /* @__PURE__ */ new Map();
				for (let e of d) n.has(e.id) || n.set(e.id, e);
				t.slices.forEach((e) => {
					let t = n.get(e.sliceID);
					t && (t.topOutset = e.topOutset, t.leftOutset = e.leftOutset, t.bottomOutset = e.bottomOutset, t.rightOutset = e.rightOutset);
				});
			}
		} else if (i === 7 || i === 8) {
			let n = (0, s.readVersionAndDescriptor)(e);
			t.slices ||= [], t.slices.push({
				groupName: n.baseName ?? "",
				bounds: ne(n.bounds),
				slices: n.slices.map((e) => Object.assign(Object.assign({}, e["Nm  "] ? { name: e["Nm  "] } : {}), {
					id: e.sliceID,
					groupId: e.groupID,
					associatedLayerId: e.associatedLayer ?? 0,
					origin: s.ESliceOrigin.decode(e.origin),
					type: s.ESliceType.decode(e.Type),
					bounds: ne(e.bounds),
					url: e.url,
					target: e.null,
					message: e.Msge,
					altTag: e.altTag,
					cellTextIsHTML: e.cellTextIsHTML,
					cellText: e.cellText,
					horizontalAlignment: s.ESliceHorzAlign.decode(e.horzAlign),
					verticalAlignment: s.ESliceVertAlign.decode(e.vertAlign),
					backgroundColorType: s.ESliceBGColorType.decode(e.bgColorType),
					backgroundColor: e.bgColor ? {
						r: e.bgColor["Rd  "],
						g: e.bgColor["Grn "],
						b: e.bgColor["Bl  "],
						a: e.bgColor.alpha
					} : {
						r: 0,
						g: 0,
						b: 0,
						a: 0
					},
					topOutset: e.topOutset || 0,
					leftOutset: e.leftOutset || 0,
					bottomOutset: e.bottomOutset || 0,
					rightOutset: e.rightOutset || 0
				}))
			});
		} else throw Error(`Invalid slices version (${i})`);
	}, (e, t, n) => {
		let { bounds: r, groupName: a, slices: o } = t.slices[n];
		(0, i.writeUint32)(e, 6), (0, i.writeInt32)(e, r.top), (0, i.writeInt32)(e, r.left), (0, i.writeInt32)(e, r.bottom), (0, i.writeInt32)(e, r.right), (0, i.writeUnicodeString)(e, a), (0, i.writeUint32)(e, o.length);
		for (let t = 0; t < o.length; t++) {
			let n = o[t], { a: r, r: a, g: s, b: c } = n.backgroundColor;
			n.backgroundColorType === "none" ? r = a = s = c = 0 : n.backgroundColorType === "matte" && (r = 0, a = s = c = 255), (0, i.writeUint32)(e, n.id), (0, i.writeUint32)(e, n.groupId), (0, i.writeUint32)(e, ie.indexOf(n.origin)), n.origin === "layer" && (0, i.writeUint32)(e, n.associatedLayerId), (0, i.writeUnicodeString)(e, n.name || ""), (0, i.writeUint32)(e, ae.indexOf(n.type)), (0, i.writeInt32)(e, n.bounds.left), (0, i.writeInt32)(e, n.bounds.top), (0, i.writeInt32)(e, n.bounds.right), (0, i.writeInt32)(e, n.bounds.bottom), (0, i.writeUnicodeString)(e, n.url), (0, i.writeUnicodeString)(e, n.target), (0, i.writeUnicodeString)(e, n.message), (0, i.writeUnicodeString)(e, n.altTag), (0, i.writeUint8)(e, +!!n.cellTextIsHTML), (0, i.writeUnicodeString)(e, n.cellText), (0, i.writeUint32)(e, oe.indexOf(n.horizontalAlignment)), (0, i.writeUint32)(e, oe.indexOf(n.verticalAlignment)), (0, i.writeUint8)(e, r), (0, i.writeUint8)(e, a), (0, i.writeUint8)(e, s), (0, i.writeUint8)(e, c);
		}
		let c = {
			bounds: te(r),
			slices: []
		};
		o.forEach((e) => {
			let t = Object.assign(Object.assign({
				sliceID: e.id,
				groupID: e.groupId,
				origin: s.ESliceOrigin.encode(e.origin),
				Type: s.ESliceType.encode(e.type),
				bounds: te(e.bounds)
			}, e.name ? { "Nm  ": e.name } : {}), {
				url: e.url,
				null: e.target,
				Msge: e.message,
				altTag: e.altTag,
				cellTextIsHTML: e.cellTextIsHTML,
				cellText: e.cellText,
				horzAlign: s.ESliceHorzAlign.encode(e.horizontalAlignment),
				vertAlign: s.ESliceVertAlign.encode(e.verticalAlignment),
				bgColorType: s.ESliceBGColorType.encode(e.backgroundColorType)
			});
			if (e.backgroundColorType === "color") {
				let { r: n, g: r, b: i, a } = e.backgroundColor;
				t.bgColor = {
					"Rd  ": n,
					"Grn ": r,
					"Bl  ": i,
					alpha: a
				};
			}
			t.topOutset = e.topOutset || 0, t.leftOutset = e.leftOutset || 0, t.bottomOutset = e.bottomOutset || 0, t.rightOutset = e.rightOutset || 0, c.slices.push(t);
		}), (0, s.writeVersionAndDescriptor)(e, "", "null", c, "slices");
	}), u(1064, (e) => e.pixelAspectRatio !== void 0, (e, t) => {
		if ((0, r.readUint32)(e) > 2) throw Error("Invalid pixelAspectRatio version");
		t.pixelAspectRatio = { aspect: (0, r.readFloat64)(e) };
	}, (e, t) => {
		(0, i.writeUint32)(e, 2), (0, i.writeFloat64)(e, t.pixelAspectRatio.aspect);
	}), u(1041, (e) => e.iccUntaggedProfile !== void 0, (e, t) => {
		t.iccUntaggedProfile = !!(0, r.readUint8)(e);
	}, (e, t) => {
		(0, i.writeUint8)(e, +!!t.iccUntaggedProfile);
	}), u(1039, (e) => e.iccProfile !== void 0, (e, t, n) => {
		t.iccProfile = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t.iccProfile);
	}), u(1044, (e) => e.idsSeedNumber !== void 0, (e, t) => t.idsSeedNumber = (0, r.readUint32)(e), (e, t) => (0, i.writeUint32)(e, t.idsSeedNumber)), u(1038, (e) => e.colorSamplers !== void 0 && !e.colorSamplers.some((e) => e.depth !== void 0), (e, t, n) => {
		let i = (0, r.readUint32)(e);
		if (i !== 1) throw Error(`Invalid color samplers version: ${i}`);
		if (t.colorSamplers?.some((e) => e.depth !== void 0)) return (0, r.skipBytes)(e, n());
		let a = (0, r.readUint32)(e);
		t.colorSamplers = [];
		for (let i = 0; i < a && n() >= 10; i++) {
			let n = (0, r.readInt32)(e) / 16, i = (0, r.readInt32)(e) / 16, a = (0, r.readInt16)(e);
			t.colorSamplers.push({
				x: i,
				y: n,
				colorSpace: a
			});
		}
	}, (e, t) => {
		(0, i.writeUint32)(e, 1), (0, i.writeUint32)(e, t.colorSamplers.length);
		for (let n of t.colorSamplers) (0, i.writeInt32)(e, Math.round(n.y * 16)), (0, i.writeInt32)(e, Math.round(n.x * 16)), (0, i.writeInt16)(e, n.colorSpace);
	}), u(1073, (e) => e.colorSamplers !== void 0 && e.colorSamplers.some((e) => e.depth !== void 0), (e, t, n) => {
		let i = (0, r.readUint32)(e);
		if (i < 1 || i > 3) throw Error(`Invalid color samplers version: ${i}`);
		let a = (0, r.readUint32)(e);
		t.colorSamplers = [];
		for (let o = 0; o < a && n() >= 10; o++) {
			let n = i === 3 ? (0, r.readUint32)(e) : i, a = n === 1 ? (0, r.readInt32)(e) / 16 : (0, r.readFloat32)(e), o = n === 1 ? (0, r.readInt32)(e) / 16 : (0, r.readFloat32)(e), s = (0, r.readInt16)(e), c = i >= 2 ? (0, r.readInt16)(e) : 1;
			t.colorSamplers.push({
				x: o,
				y: a,
				colorSpace: s,
				depth: c
			});
		}
	}, (e, t) => {
		(0, i.writeUint32)(e, 3), (0, i.writeUint32)(e, t.colorSamplers.length);
		for (let n of t.colorSamplers) (0, i.writeUint32)(e, 1), (0, i.writeInt32)(e, Math.round(n.y * 16)), (0, i.writeInt32)(e, Math.round(n.x * 16)), (0, i.writeInt16)(e, n.colorSpace), (0, i.writeInt16)(e, n.depth ?? 1);
	}), u(1022, (e) => e.quickMaskInfo !== void 0, (e, t) => {
		t.quickMaskInfo = {
			channelId: (0, r.readUint16)(e),
			initiallyEmpty: !!(0, r.readUint8)(e)
		};
	}, (e, t) => {
		(0, i.writeUint16)(e, t.quickMaskInfo.channelId), (0, i.writeUint8)(e, +!!t.quickMaskInfo.initiallyEmpty);
	}), u(1074, (e) => e.measurementScale !== void 0, (e, t, n) => {
		t.measurementScale = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t.measurementScale);
	}), u(1042, (e) => e.effectsVisible !== void 0, (e, t) => {
		t.effectsVisible = !!(0, r.readUint8)(e);
	}, (e, t) => {
		(0, i.writeUint8)(e, +!!t.effectsVisible);
	}), u(1036, (e) => e.thumbnail !== void 0 || e.thumbnailRaw !== void 0, (e, t, n) => {
		let i = (0, r.readUint32)(e), o = (0, r.readUint32)(e), s = (0, r.readUint32)(e), c = (0, r.readUint32)(e);
		(0, r.readUint32)(e), (0, r.readUint32)(e);
		let l = (0, r.readUint16)(e);
		if ((0, r.readUint16)(e), i === 0 && l === 24 && c >= o * 3 && c * s <= n()) {
			if (e.useRawThumbnail) {
				e.logMissingFeatures && e.log("Raw thumbnail data is not supported with useRawThumbnail option"), (0, r.skipBytes)(e, n());
				return;
			}
			let i = (0, r.readBytes)(e, c * s), l = (0, a.createImageData)(o, s);
			for (let e = 0, t = 0; e < s; e++) for (let n = 0, r = e * c; n < o; n++, r += 3, t += 4) l.data[t + 0] = i[r + 0], l.data[t + 1] = i[r + 1], l.data[t + 2] = i[r + 2], l.data[t + 3] = 255;
			t.thumbnail = (0, a.imageDataToCanvas)(l), (0, r.skipBytes)(e, n());
			return;
		}
		if (i !== 1 || l !== 24) {
			e.logMissingFeatures && e.log(`Invalid thumbnail data (format: ${i}, bitsPerPixel: ${l})`), (0, r.skipBytes)(e, n());
			return;
		}
		let u = n(), d = (0, r.readBytes)(e, u);
		e.useRawThumbnail ? t.thumbnailRaw = {
			width: o,
			height: s,
			data: d
		} : d.byteLength && (t.thumbnail = (0, a.createCanvasFromData)(d, e));
	}, (e, n) => {
		let r = 0, a = 0, o = /* @__PURE__ */ new Uint8Array();
		if (n.thumbnailRaw) r = n.thumbnailRaw.width, a = n.thumbnailRaw.height, o = n.thumbnailRaw.data;
		else try {
			let e = n.thumbnail.toDataURL("image/jpeg", 1)?.substring(23);
			e && (o = (0, t.toByteArray)(e), r = n.thumbnail.width, a = n.thumbnail.height);
		} catch {}
		let s = Math.floor((r * 24 + 31) / 32) * 4, c = s * a * 1, l = o.length;
		(0, i.writeUint32)(e, 1), (0, i.writeUint32)(e, r), (0, i.writeUint32)(e, a), (0, i.writeUint32)(e, s), (0, i.writeUint32)(e, c), (0, i.writeUint32)(e, l), (0, i.writeUint16)(e, 24), (0, i.writeUint16)(e, 1), (0, i.writeBytes)(e, o);
	}), u(1057, (e) => e.versionInfo !== void 0, (e, t, n) => {
		if ((0, r.readUint32)(e) !== 1) throw Error("Invalid versionInfo version");
		t.versionInfo = {
			hasRealMergedData: !!(0, r.readUint8)(e),
			writerName: (0, r.readUnicodeString)(e),
			readerName: (0, r.readUnicodeString)(e),
			fileVersion: (0, r.readUint32)(e)
		}, (0, r.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.versionInfo;
		(0, i.writeUint32)(e, 1), (0, i.writeUint8)(e, +!!n.hasRealMergedData), (0, i.writeUnicodeString)(e, n.writerName), (0, i.writeUnicodeString)(e, n.readerName), (0, i.writeUint32)(e, n.fileVersion);
	}), u(1058, (e) => e.exifData !== void 0, (e, t, n) => {
		t.exifData = (0, r.readBytes)(e, n());
	}, (e, t) => {
		(0, i.writeBytes)(e, t.exifData);
	}), u(7e3, (e) => e.imageReadyVariables !== void 0, (e, t, n) => {
		t.imageReadyVariables = _(e, n());
	}, (e, t) => {
		v(e, t.imageReadyVariables);
	}), u(7001, (e) => e.imageReadyDataSets !== void 0, (e, t, n) => {
		t.imageReadyDataSets = _(e, n());
	}, (e, t) => {
		v(e, t.imageReadyDataSets);
	}), u(1088, (e) => e.pathSelectionState !== void 0, (e, t, n) => {
		t.pathSelectionState = (0, s.readVersionAndDescriptor)(e).null;
	}, (e, t) => {
		let n = { null: (0, s.pathSelectionStateToReference)(t.pathSelectionState) };
		(0, s.writeVersionAndDescriptor)(e, "", "null", n);
	}), u(1025, (e) => e.workPath !== void 0, (e, t, i, { width: a, height: o }) => {
		t.workPath = { paths: [] }, (0, n.readVectorMask)(e, t.workPath, a, o, i()), (0, r.skipBytes)(e, i());
	}, (e, t, r, { width: i, height: a }) => {
		(0, n.writeVectorMask)(e, t.workPath, i, a);
	});
	var I = 999;
	u(2e3, (e) => e.savedPaths ? Math.min(e.savedPaths.length, I) : 0, (e, t, i, { signature: a, id: o, name: s, width: c, height: l }) => {
		if (a !== "8BIM") {
			e.logMissingFeatures && e.log(`Unhandled image resource: ${a} ${o}`), (0, r.skipBytes)(e, i());
			return;
		}
		let u = t.savedPaths ??= [], d = {
			name: b(e, s),
			paths: []
		};
		(0, n.readVectorMask)(e, d, c, l, i()), (0, r.skipBytes)(e, i());
		let f = t.savedPathsOrigination?.[u.length];
		f && (d.vectorOrigination = { keyDescriptorList: f }), u.push(d);
	}, (e, t, r, { width: i, height: a }) => {
		(0, n.writeVectorMask)(e, t.savedPaths[r], i, a);
	}, {
		keyCount: I,
		name: (e, t) => x(e.savedPaths[t].name)
	}), u(3e3, (e) => !!e.savedPaths?.some((e) => e.vectorOrigination), (e, t, i) => {
		(0, s.readVersionAndDescriptor)(e).keyRootDescriptorList.forEach((e, r) => {
			let i = (0, n.parseKeyDescriptorList)(e);
			if (!i.length) return;
			let a = t.savedPaths?.[r];
			a ? a.vectorOrigination = { keyDescriptorList: i } : (t.savedPathsOrigination ??= [])[r] = i;
		}), (0, r.skipBytes)(e, i());
	}, (e, t) => {
		let r = { keyRootDescriptorList: t.savedPaths.slice(0, I).map((e) => (0, n.serializeKeyDescriptorList)(e.vectorOrigination?.keyDescriptorList ?? [])) };
		(0, s.writeVersionAndDescriptor)(e, "", "null", r);
	}, { name: () => "OriginDataIRB" }), u(2999, (e) => e.clippingPath !== void 0, (e, t, n) => {
		let i = y(e), a = (0, r.readFixedPoint32)(e);
		(0, r.skipBytes)(e, n()), t.clippingPath = {
			name: i,
			flatness: a
		};
	}, (e, t) => {
		S(e, t.clippingPath.name), (0, i.writeFixedPoint32)(e, t.clippingPath.flatness), (0, i.writeUint16)(e, 1);
	});
	var se = (0, a.createEnum)("FrmD", "auto", {
		auto: "Auto",
		none: "None",
		dispose: "Disp"
	});
	function ce(e) {
		let t = [];
		return e.outputSettings !== void 0 && t.push("mset"), e.animations !== void 0 && t.push("mani", "mfri"), t;
	}
	u(4e3, (e) => ce(e).length, (e, t, n) => {
		let i = (0, r.readSignature)(e);
		if (i === "mset") t.outputSettings = (0, s.readVersionAndDescriptor)(e, !0), (0, r.skipBytes)(e, n());
		else if (i === "mfri") (0, r.skipBytes)(e, n());
		else if (i === "mani") (0, r.checkSignature)(e, "IRFR"), (0, r.readSection)(e, 1, (n) => {
			for (; n() > 0;) {
				(0, r.checkSignature)(e, "8BIM");
				let n = (0, r.readSignature)(e);
				(0, r.readSection)(e, 1, (i) => {
					if (n === "AnDs") {
						let n = (0, s.readVersionAndDescriptor)(e);
						t.animations = {
							frames: n.FrIn.map((e) => {
								let t = {
									id: e.FrID,
									delay: (e.FrDl || 0) / 100,
									dispose: e.FrDs ? se.decode(e.FrDs) : "auto"
								};
								return e.FrGA !== void 0 && (t.globalAngle = e.FrGA), e.FrGL !== void 0 && (t.globalAltitude = e.FrGL), t;
							}),
							animations: n.FSts.map((e) => ({
								id: e.FsID,
								frames: e.FsFr,
								repeats: e.LCnt,
								activeFrame: e.AFrm || 0
							}))
						}, n.AFSt !== void 0 && (t.animations.activeAnimation = n.AFSt), (0, r.skipBytes)(e, i());
					} else if (n === "Roll") {
						let t = (0, r.readBytes)(e, i());
						e.logDevFeatures && e.log("#4000 Roll", t);
					} else e.logMissingFeatures && e.log("Unhandled subsection in #4000", n), (0, r.skipBytes)(e, i());
				});
			}
		}), (0, r.skipBytes)(e, n());
		else if (i === "mopt") {
			let t = (0, r.readBytes)(e, n());
			e.logDevFeatures && e.log("#4000 mopt", t);
		} else e.logMissingFeatures && e.log(`Unhandled plug-in resource key: ${i}`), (0, r.skipBytes)(e, n());
	}, (e, t, n) => {
		let r = ce(t)[n];
		if (r === "mset") (0, i.writeSignature)(e, "mset"), (0, s.writeVersionAndDescriptor)(e, "", "null", t.outputSettings, s.outputSettingsRoot);
		else if (r === "mfri") {
			let n = t.animations;
			(0, i.writeSignature)(e, "mfri"), (0, i.writeUint32)(e, 2), (0, i.writeUint32)(e, 16), (0, i.writeUint32)(e, n.frames.length), (0, i.writeUint32)(e, n.animations[0]?.activeFrame ?? 0), (0, i.writeUint32)(e, n.animations.length), (0, i.writeUint32)(e, 0);
		} else r === "mani" && ((0, i.writeSignature)(e, "mani"), (0, i.writeSignature)(e, "IRFR"), (0, i.writeSection)(e, 1, () => {
			(0, i.writeSignature)(e, "8BIM"), (0, i.writeSignature)(e, "AnDs"), (0, i.writeSection)(e, 1, () => {
				let n = Object.assign(Object.assign({}, t.animations.activeAnimation === void 0 ? {} : { AFSt: t.animations.activeAnimation }), {
					FrIn: [],
					FSts: []
				});
				for (let e = 0; e < t.animations.frames.length; e++) {
					let r = t.animations.frames[e], i = { FrID: r.id };
					r.delay && (i.FrDl = Math.round(r.delay * 100)), i.FrDs = se.encode(r.dispose), r.globalAngle !== void 0 && (i.FrGA = r.globalAngle), r.globalAltitude !== void 0 && (i.FrGL = r.globalAltitude), n.FrIn.push(i);
				}
				for (let e = 0; e < t.animations.animations.length; e++) {
					let r = t.animations.animations[e], i = {
						FsID: r.id,
						AFrm: r.activeFrame | 0,
						FsFr: r.frames,
						LCnt: r.repeats | 0
					};
					n.FSts.push(i);
				}
				(0, s.writeVersionAndDescriptor)(e, "", "null", n);
			}), (0, i.writeSignature)(e, "8BIM"), (0, i.writeSignature)(e, "Roll"), (0, i.writeSection)(e, 1, () => {
				(0, i.writeZeros)(e, 8);
			});
		}));
	}, { keyCount: 1e3 });
})), nt = /* @__PURE__ */ e(((e, t, n) => {
	var r = n && n.__rest || function(e, t) {
		var n = {};
		for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
		if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
		return n;
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.supportedColorModes = void 0, e.getUtf8Decoder = f, e.getUtf8StrictDecoder = p, e.getGbkStrictDecoder = m, e.decodeUtf8 = h, e.createReader = g, e.warnOrThrow = _, e.readUint8 = v, e.peekUint8 = y, e.readInt16 = b, e.readUint16 = x, e.readUint16LE = S, e.readInt32 = C, e.readInt32LE = w, e.readUint32 = T, e.readFloat32 = E, e.readFloat64 = D, e.readFixedPoint32 = O, e.readFixedPointPath32 = k, e.readBytes = A, e.readSignature = j, e.validSignatureAt = M, e.readPascalString = N, e.readUnicodeString = ee, e.readUnicodeStringWithLength = ie, e.readUnicodeStringWithLengthLE = ae, e.readAsciiString = oe, e.skipBytes = I, e.checkSignature = se, e.readPsd = ue, e.readLayerInfo = de, e.getCompositeImageData = U, e.getCompositeCanvas = W, e.getLayerImageData = G, e.getLayerMaskImageData = _e, e.getLayerRealMaskImageData = K, e.getLayerCanvas = q, e.getLayerMaskCanvas = ve, e.getLayerRealMaskCanvas = ye, e.getFilterEffectsMaskImageData = J, e.getFilterEffectsMaskExtraImageData = be, e.getFilterEffectsMaskCanvas = Y, e.getFilterEffectsMaskExtraCanvas = X, e.decodeLayerPixels = we, e.readGlobalLayerMaskInfo = De, e.readAdditionalLayerInfo = je, e.readDataZip = Ke, e.readDataRLE = et, e.readSection = nt, e.readColor = rt, e.readPatternSafe = at, e.readPattern = ot, e.consumeMemory = ut;
	var i = Ye(), a = Ze(), o = st(), s = $e(), c = tt();
	e.supportedColorModes = [
		0,
		1,
		3,
		2,
		4
	];
	var l = [
		"bitmap",
		"grayscale",
		"indexed",
		"RGB",
		"CMYK",
		"",
		"",
		"multichannel",
		"duotone",
		"lab"
	];
	function u(e) {
		let t = e.width * e.height * 4;
		for (let n = 0; n < t; n += 4) {
			let t = e.data[n];
			e.data[n + 1] = t, e.data[n + 2] = t;
		}
	}
	function d(e, t) {
		try {
			return typeof TextDecoder < "u" ? new TextDecoder(e, t) : null;
		} catch {
			return null;
		}
	}
	function f(e) {
		return e.utf8Decoder === void 0 && (e.utf8Decoder = d("utf-8", { ignoreBOM: !0 })), e.utf8Decoder;
	}
	function p(e) {
		return e.utf8StrictDecoder === void 0 && (e.utf8StrictDecoder = d("utf-8", {
			ignoreBOM: !0,
			fatal: !0
		})), e.utf8StrictDecoder;
	}
	function m(e) {
		return e.gbkDecoder === void 0 && (e.gbkDecoder = d("gbk", { fatal: !0 })), e.gbkDecoder;
	}
	function h(e, t) {
		let n = t.byteLength > 1e3 ? f(e) : null;
		return n ? n.decode(t) : (0, s.decodeString)(t);
	}
	function g(e, t, n) {
		return {
			view: new DataView(e, t, n),
			offset: 0,
			strict: !1,
			debug: !1,
			large: !1,
			globalAlpha: !1,
			log: console.log
		};
	}
	function _(e, t) {
		if (e.strict) throw Error(t);
		e.debug && e.log(t);
	}
	function v(e) {
		return e.offset += 1, e.view.getUint8(e.offset - 1);
	}
	function y(e) {
		return e.view.getUint8(e.offset);
	}
	function b(e) {
		return e.offset += 2, e.view.getInt16(e.offset - 2, !1);
	}
	function x(e) {
		return e.offset += 2, e.view.getUint16(e.offset - 2, !1);
	}
	function S(e) {
		return e.offset += 2, e.view.getUint16(e.offset - 2, !0);
	}
	function C(e) {
		return e.offset += 4, e.view.getInt32(e.offset - 4, !1);
	}
	function w(e) {
		return e.offset += 4, e.view.getInt32(e.offset - 4, !0);
	}
	function T(e) {
		return e.offset += 4, e.view.getUint32(e.offset - 4, !1);
	}
	function E(e) {
		return e.offset += 4, e.view.getFloat32(e.offset - 4, !1);
	}
	function D(e) {
		return e.offset += 8, e.view.getFloat64(e.offset - 8, !1);
	}
	function O(e) {
		return C(e) / 65536;
	}
	function k(e) {
		return C(e) / (1 << 24);
	}
	function A(e, t) {
		if (!(t >= 0)) throw Error(`Invalid length: ${t}`);
		let n = e.offset, r = e.view.byteLength;
		if (e.offset += t, n + t > r) {
			if (_(e, "Reading bytes exceeding buffer length"), t > 104857600) throw Error("Reading past end of file");
			ut(e, t);
			let i = new Uint8Array(t), a = Math.min(t, r - n);
			return a > 0 && i.set(new Uint8Array(e.view.buffer, e.view.byteOffset + n, a)), i;
		}
		return new Uint8Array(e.view.buffer, e.view.byteOffset + n, t);
	}
	function j(e) {
		return ce(e, 4);
	}
	function M(e, t) {
		let n = String.fromCharCode(e.view.getUint8(t)) + String.fromCharCode(e.view.getUint8(t + 1)) + String.fromCharCode(e.view.getUint8(t + 2)) + String.fromCharCode(e.view.getUint8(t + 3));
		return n == "8BIM" || n == "8B64";
	}
	function N(e, t) {
		let n = v(e), r = n ? ce(e, n) : "";
		for (; ++n % t;) e.offset++;
		return r;
	}
	function ee(e) {
		return ie(e, T(e));
	}
	var P = 8192, F = 64;
	function te(e, t) {
		if (e.offset < 0 || e.offset + t > e.view.byteLength) throw RangeError("Offset is outside the bounds of the DataView");
	}
	function ne(e, t, n) {
		if (!(t > 0)) return "";
		te(e, t * 2);
		let r = e.view, i = e.offset, a = "";
		if (t <= F) {
			for (let e = 0; e < t; e++, i += 2) a += String.fromCharCode(r.getUint16(i, n));
			return e.offset = i, a.charCodeAt(a.length - 1) === 0 && (a = a.substring(0, a.length - 1)), a;
		}
		let o = new Uint16Array(Math.min(t, P));
		for (let e = 0; e < t; e += P) {
			let s = Math.min(P, t - e);
			for (let e = 0; e < s; e++, i += 2) o[e] = r.getUint16(i, n);
			a += String.fromCharCode.apply(null, s === o.length ? o : o.subarray(0, s));
		}
		return e.offset = i, a.charCodeAt(a.length - 1) === 0 && (a = a.substring(0, a.length - 1)), a;
	}
	function re(e) {
		let t = "";
		for (let n = 0; n < e.length; n += P) t += String.fromCharCode.apply(null, e.subarray(n, n + P));
		return t;
	}
	function ie(e, t) {
		return ne(e, t, !1);
	}
	function ae(e, t) {
		return ne(e, t, !0);
	}
	function oe(e, t) {
		if (!(t > 0)) return "";
		if (te(e, t), t <= F) {
			let n = e.view, r = "";
			for (let i = 0, a = e.offset; i < t; i++, a++) r += String.fromCharCode(n.getUint8(a));
			return e.offset += t, r;
		}
		let n = re(new Uint8Array(e.view.buffer, e.view.byteOffset + e.offset, t));
		return e.offset += t, n;
	}
	function I(e, t) {
		e.offset += t;
	}
	function se(e, t, n) {
		let r = e.offset, i = j(e);
		if (i !== t && i !== n) throw Error(`Invalid signature: '${i}' at 0x${r.toString(16)}`);
	}
	function ce(e, t) {
		let n = A(e, t);
		if (t > F) return re(n);
		let r = "";
		for (let e = 0; e < n.length; e++) r += String.fromCharCode(n[e]);
		return r;
	}
	function le(e) {
		return e === "8BIM" || e === "MeSa" || e === "AgHg" || e === "PHUT" || e === "DCSR";
	}
	function ue(t, n = {}) {
		se(t, "8BPS");
		let i = x(t);
		if (i !== 1 && i !== 2) throw Error(`Invalid PSD file version: ${i}`);
		I(t, 6);
		let o = x(t), s = T(t), u = T(t), d = x(t), f = x(t), p = i === 1 ? 3e4 : 3e5;
		if (u > p || s > p) throw Error(`Invalid size: ${u}x${s}`);
		if (o < 1 || o > 57) throw Error(`Invalid channel count: ${o}`);
		if (![
			1,
			8,
			16,
			32
		].includes(d)) throw Error(`Invalid bitsPerChannel: ${d}`);
		if (e.supportedColorModes.indexOf(f) === -1) throw Error(`Color mode not supported: ${l[f] ?? f}`);
		let m = {
			width: u,
			height: s,
			channels: o,
			bitsPerChannel: d,
			colorMode: f
		};
		Object.assign(t, n), t.large = i === 2, t.globalAlpha = !1, t.layersInGlobalInfo = !1;
		let h = t.imageResourcesWhitelist;
		t.imageResourcesWhitelistSet = h ? h instanceof Set ? h : new Set(h) : void 0, "totalMemoryLimit" in t || (t.totalMemoryLimit = 2147483648), nt(t, 1, (e) => {
			if (e()) {
				if (f === 2) {
					if (e() != 768) throw Error("Invalid color palette size");
					m.palette = [];
					for (let e = 0; e < 256; e++) m.palette.push({
						r: v(t),
						g: 0,
						b: 0
					});
					for (let e = 0; e < 256; e++) m.palette[e].g = v(t);
					for (let e = 0; e < 256; e++) m.palette[e].b = v(t);
				}
				I(t, e());
			}
		});
		let g = {}, _ = 0;
		nt(t, 1, (e) => {
			for (; e() >= 12;) {
				let e = ke(t, le), n = x(t), r = v(t), i = A(t, r);
				I(t, (r + 1) % 2), nt(t, 2, (r) => {
					let a = c.resourceHandlersMap[n];
					if (a) {
						if (n === 1036 && t.skipThumbnail || !(0, c.shouldReadResource)(a, t.imageResourcesWhitelistSet)) I(t, r());
						else try {
							a.read(t, g, r, {
								signature: e,
								id: n,
								name: i,
								width: u,
								height: s
							});
						} catch (e) {
							if (t.throwForMissingFeatures) throw e;
							I(t, r());
						}
					} else t.logMissingFeatures && t.log(`Unhandled image resource: ${n} (${r()})`), I(t, r());
				});
			}
			_ = e(), I(t, e());
		}), _ && !fe(t, t.offset) && fe(t, t.offset - _) && (t.offset -= _);
		let { layersGroup: b, layerGroupsEnabledId: S, savedPathsOrigination: C } = g, w = r(g, [
			"layersGroup",
			"layerGroupsEnabledId",
			"savedPathsOrigination"
		]);
		Object.keys(w).length && (m.imageResources = w), nt(t, 1, (e) => {
			if (nt(t, 2, (e) => {
				de(t, m, g), I(t, e());
			}, void 0, t.large), e() > 0) {
				let e = De(t);
				e && (m.globalLayerMaskInfo = e);
			} else I(t, e());
			for (; e() > 0;) {
				for (; e() && y(t) === 0;) I(t, 1);
				e() >= 12 ? je(t, m, m, g) : I(t, e());
			}
		}, void 0, t.large);
		let E = m.children && m.children.length;
		if (!(t.skipCompositeImageData && (t.skipLayerImageData || E))) {
			if (t.useRawData) {
				let e = Math.min(t.offset, t.view.byteLength);
				m.rawCompositeData = new Uint8Array(t.view.buffer, t.view.byteOffset + e, t.view.byteLength - e), m.rawCompositeDataInfo = {
					large: t.large,
					globalAlpha: t.globalAlpha
				}, t.layersInGlobalInfo && (m.rawCompositeDataInfo.layersInGlobalInfo = !0);
			} else {
				let e = Ne(t, m);
				t.useImageData ? m.imageData = e : m.canvas = (0, a.imageDataToCanvas)(e);
			}
		}
		return m;
	}
	function de(e, t, n) {
		let { layersGroup: r = [], layerGroupsEnabledId: i = [] } = n, o = b(e);
		o < 0 && (e.globalAlpha = !0, o = -o);
		let s = [], c = [];
		for (let a = 0; a < o; a++) {
			let { layer: o, channels: l } = L(e, t, n);
			r[a] !== void 0 && (o.linkGroup = r[a]), i[a] !== void 0 && (o.linkGroupEnabled = !!i[a]), s.push(o), c.push(l);
		}
		for (let n = 0; n < o; n++) V(e, t, s[n], c[n]);
		t.children ||= [];
		let l = [t];
		for (let e = s.length - 1; e >= 0; e--) {
			let t = s[e], n = t.sectionDivider ? t.sectionDivider.type : 0;
			n === 1 || n === 2 ? (t.opened = n === 1, t.children = [], delete t.canvas, delete t.imageData, t.sectionDivider?.key && (t.blendMode = a.toBlendMode[t.sectionDivider.key] ?? t.blendMode), l[l.length - 1].children.unshift(t), l.push(t)) : n === 3 ? l.length > 1 && l.pop() : l[l.length - 1].children.unshift(t);
		}
	}
	function L(e, t, n) {
		let r = {};
		if (r.top = C(e), r.left = C(e), r.bottom = C(e), r.right = C(e), !pe(r, e)) throw Error("Invalid layer size");
		let i = x(e), o = [];
		for (let t = 0; t < i; t++) {
			let t = b(e), n = T(e);
			if (e.large) {
				if (n !== 0) throw Error("Sizes larger than 4GB are not supported");
				n = T(e);
			}
			o.push({
				id: t,
				length: n
			});
		}
		se(e, "8BIM");
		let s = j(e);
		if (!a.toBlendMode[s]) {
			if (e.throwForMissingFeatures) throw Error(`Invalid blend mode: '${s}'`);
			e.logMissingFeatures && e.log(`Unknown blend mode: '${s}', using normal blend mode`);
		}
		r.blendMode = a.toBlendMode[s] || "normal", r.opacity = v(e) / 255, r.clipping = v(e) === 1;
		let c = v(e);
		return r.transparencyProtected = !!(c & 1), r.hidden = !!(c & 2), c & 32 && (r.effectsOpen = !0), I(e, 1), nt(e, 1, (i) => {
			R(e, r);
			let a = ge(e);
			for (a && (r.blendingRanges = a), r.name = N(e, 1); i() > 4 && !M(e, e.offset);) e.offset++;
			for (; i() >= 12;) je(e, r, t, n);
			I(e, i());
		}), {
			layer: r,
			channels: o
		};
	}
	function fe(e, t) {
		let n = e.large ? 8 : 4;
		if (t < 0 || t + n > e.view.byteLength) return !1;
		let r = e.large ? e.view.getUint32(t) * 4294967296 + e.view.getUint32(t + 4) : e.view.getUint32(t);
		return t + n + r <= e.view.byteLength;
	}
	function pe(e, t) {
		let n = (e.right || 0) - (e.left || 0), r = (e.bottom || 0) - (e.top || 0), i = t.large ? 3e5 : 3e4;
		return n <= i && r <= i;
	}
	function R(e, t) {
		return nt(e, 1, (n) => {
			if (!n()) return;
			let r = {};
			if (t.mask = r, r.top = C(e), r.left = C(e), r.bottom = C(e), r.right = C(e), !pe(r, e)) throw Error("Invalid mask size");
			r.defaultColor = v(e);
			let i = v(e);
			if (r.positionRelativeToLayer = !!(i & 1), r.disabled = !!(i & 2), r.fromVectorData = !!(i & 8), he(e, i, n())) {
				let n = {};
				t.realMask = n;
				let r = v(e);
				if (n.positionRelativeToLayer = !!(r & 1), n.disabled = !!(r & 2), n.fromVectorData = !!(r & 8), n.defaultColor = v(e), n.top = C(e), n.left = C(e), n.bottom = C(e), n.right = C(e), !pe(n, e)) throw Error("Invalid realMask size");
			}
			if (i & 16) {
				let t = v(e);
				t & 1 && (r.userMaskDensity = v(e) / 255), t & 2 && (r.userMaskFeather = D(e)), t & 4 && (r.vectorMaskDensity = v(e) / 255), t & 8 && (r.vectorMaskFeather = D(e));
			}
			I(e, n());
		});
	}
	function z(e) {
		return 1 + (e & 1 ? 1 : 0) + (e & 2 ? 8 : 0) + (e & 4 ? 1 : 0) + (e & 8 ? 8 : 0);
	}
	function me(e, t, n) {
		if (n < 1) return !1;
		let r = e.getUint8(t);
		if (r === 0 || r & -16) return !1;
		let i = z(r);
		if (n < i || n - i > 3) return !1;
		for (let r = i; r < n; r++) if (e.getUint8(t + r) !== 0) return !1;
		return !0;
	}
	function he(e, t, n) {
		if (n < 18) return !1;
		if (!(t & 16)) return !0;
		let { view: r, offset: i } = e;
		return me(r, i, n) ? !1 : me(r, i + 18, n - 18) ? !0 : n === 18 || n - 18 >= z(r.getUint8(i + 18));
	}
	function B(e) {
		return [
			v(e),
			v(e),
			v(e),
			v(e)
		];
	}
	function ge(e) {
		return nt(e, 1, (t) => {
			let n = B(e), r = B(e), i = [];
			for (; t() > 0;) {
				let t = B(e), n = B(e);
				i.push({
					sourceRange: t,
					destRange: n
				});
			}
			return {
				compositeGrayBlendSource: n,
				compositeGraphBlendDestinationRange: r,
				ranges: i
			};
		});
	}
	function V(e, t, n, r) {
		if (e.skipLayerImageData) return;
		let { colorMode: i = 3, bitsPerChannel: a = 8 } = t;
		n.rawData = {
			colorMode: i,
			bitsPerChannel: a,
			channels: [],
			large: e.large
		};
		for (let t of r) {
			let r = e.offset, i = 0, a;
			if (t.length >= 2) {
				if (i = x(e), i > 3 && (--e.offset, i = x(e)), i > 3 && (e.offset -= 4, i = x(e)), i > 3) throw Error(`Invalid compression: ${i}`);
				t.length > 2 && (a = A(e, t.length - 2));
			}
			e.offset = r + t.length, n.rawData.channels.push({
				id: t.id,
				compression: i,
				data: a
			});
		}
		if (!e.useRawData) try {
			Te(n, e);
		} catch (t) {
			if (e.throwForMissingFeatures || t.message === "Exceeded memory limit") throw t;
			e.logMissingFeatures && e.log(`Failed to decode layer image data: ${t.message}`), delete n.rawData;
		}
	}
	function H({ data: e }, t) {
		let n = e instanceof Float32Array ? 1 : e instanceof Uint16Array ? 65535 : 255, r = (t ? 4 : 3) | 0, i = e.length | 0, a = (t ? 5 : 4) | 0;
		for (let t = r; t < i; t = t + a | 0) e[t] = n;
	}
	function U(e) {
		let t = e.rawCompositeData;
		if (!t) return;
		let n = g(t.buffer, t.byteOffset, t.byteLength), r = e.rawCompositeDataInfo;
		return r && (n.large = r.large, n.globalAlpha = r.globalAlpha, n.layersInGlobalInfo = !!r.layersInGlobalInfo), Ne(n, e);
	}
	function W(e) {
		return Se(U(e));
	}
	function G(e) {
		return Ee(e, Z.Layer, !1, void 0);
	}
	function _e(e) {
		return Ee(e, Z.Mask, !1, void 0);
	}
	function K(e) {
		return Ee(e, Z.RealMask, !1, void 0);
	}
	function q(e) {
		return Se(G(e));
	}
	function ve(e) {
		return Se(_e(e));
	}
	function ye(e) {
		return Se(K(e));
	}
	function J(e) {
		let { depth: t, channels: n, colorMode: r = 3 } = e, i = Math.max(0, e.right - e.left), a = Math.max(0, e.bottom - e.top);
		if (!i || !a) return;
		let o = r === 4;
		if (o && t !== 8 && t !== 16) throw Error("bitsPerChannel not supported");
		let s = o ? 5 : 4, c = n.length - 1, l = Math.min(o ? 4 : r === 1 ? 1 : 3, n.length - 2), d = Me(i, a, t, s, void 0);
		for (let e = 0; e < n.length; e++) {
			let r = n[e];
			r && (e < l ? xe(r, d, i, a, t, e, s) : e === c && xe(r, d, i, a, t, s - 1, s));
		}
		if (r === 1 && u(d), n[c] || H(d, o), o) {
			let e = d;
			d = Me(e.width, e.height, t, 4, void 0), Re(e, d, !1);
		}
		return d;
	}
	function be(e) {
		let { extra: t, depth: n } = e;
		if (!t) return;
		let r = Math.max(0, t.right - t.left), i = Math.max(0, t.bottom - t.top);
		if (!r || !i) return;
		let a = Me(r, i, n, 4, void 0);
		return xe(t, a, r, i, n, 0, 4), u(a), H(a, !1), a;
	}
	function Y(e) {
		return Se(J(e));
	}
	function X(e) {
		return Se(be(e));
	}
	function xe({ compressionMode: e, data: t }, n, r, i, a, o, s) {
		Q(g(t.buffer, t.byteOffset, t.byteLength), t.byteLength, n, e, r, i, a, o, !0, s);
	}
	function Se(e) {
		return e && (0, a.imageDataToCanvas)(e);
	}
	function Ce(e, t, n) {
		t && (n ? e.imageData = t : e.canvas = (0, a.imageDataToCanvas)(t));
	}
	function we(e, t) {
		Te(e, { useImageData: t });
	}
	function Te(e, t) {
		let { throwForMissingFeatures: n, useImageData: r } = t, i = Ee(e, Z.Layer, n, t.totalMemoryLimit, t);
		if (Ce(e, i, r), t.totalMemoryLimit !== void 0 && (t.totalMemoryLimit -= i?.data.byteLength ?? 0), e.mask) {
			let i = Ee(e, Z.Mask, n, t.totalMemoryLimit, t);
			Ce(e.mask, i, r), t.totalMemoryLimit !== void 0 && (t.totalMemoryLimit -= i?.data.byteLength ?? 0);
		}
		if (e.realMask) {
			let i = Ee(e, Z.RealMask, n, t.totalMemoryLimit, t);
			Ce(e.realMask, i, r), t.totalMemoryLimit !== void 0 && (t.totalMemoryLimit -= i?.data.byteLength ?? 0);
		}
		delete e.rawData;
	}
	var Z;
	(function(e) {
		e[e.Layer = 0] = "Layer", e[e.Mask = 1] = "Mask", e[e.RealMask = 2] = "RealMask";
	})(Z ||= {});
	function Ee(e, t, n, r, i) {
		if (!e.rawData) return;
		let { colorMode: o, bitsPerChannel: s, channels: c, large: l } = e.rawData, d = Math.max(0, (e.right || 0) - (e.left || 0)), f = Math.max(0, (e.bottom || 0) - (e.top || 0)), p = o === 4, m, h, _ = !1;
		if (d && f && t === Z.Layer) {
			if (p) {
				if (s !== 8 && s !== 16) throw Error("bitsPerChannel not supported");
				m = Me(d, f, s, 5, r);
			} else m = Me(d, f, s, 4, r);
		}
		for (let { id: o, compression: v, data: y } of c) {
			if (!y) continue;
			let c = g(y.buffer, y.byteOffset, y.byteLength);
			if (c.debug = !!i?.debug, i?.log && (c.log = i.log), r !== void 0 && (c.totalMemoryLimit = Math.max(0, r - (m?.data.byteLength ?? 0))), o === -2 || o === -3) {
				if (o === -2 && t !== Z.Mask || o === -3 && t !== Z.RealMask) continue;
				let n = o === -2 ? e.mask : e.realMask;
				if (!n) throw Error(`Missing layer ${o === -2 ? "mask" : "real mask"} data`);
				let i = Math.max(0, (n.right || 0) - (n.left || 0)), a = Math.max(0, (n.bottom || 0) - (n.top || 0));
				i && a && (h = Me(i, a, s, 4, r), r !== void 0 && (c.totalMemoryLimit = Math.max(0, c.totalMemoryLimit - h.data.byteLength)), Q(c, y.byteLength, h, v, i, a, s, 0, l, 4), u(h), H(h, !1));
			} else {
				if (t !== Z.Layer) continue;
				let e = (0, a.offsetForChannel)(o, p), r = m;
				if (e < 0 && (r = void 0, n)) throw Error(`Channel not supported: ${o}`);
				Q(c, y.byteLength, r, v, d, f, s, e, l, p ? 5 : 4);
			}
			o === -1 && (_ = !0);
		}
		if (m && (o === 1 && u(m), _ || H(m, p), p)) {
			let e = m, t = r === void 0 ? void 0 : Math.max(0, r - e.data.byteLength);
			m = Me(e.width, e.height, s, 4, t), Re(e, m, !1);
		}
		return t === Z.Layer ? m : h;
	}
	function Q(e, t, n, r, i, a, o, s, c, l) {
		if (t) {
			if (r === 0) t !== i * a * Math.floor(o / 8) && _(e, `Invalid length (${t}, ${i * a * Math.floor(o / 8)})`), He(A(e, t), n, o, l, s);
			else if (r === 1) et(e, n, i, a, o, l, [s], c);
			else if (r === 2) Ke(A(e, t), n, i, a, o, l, s, !1, e);
			else if (r === 3) Ke(A(e, t), n, i, a, o, l, s, !0, e);
			else throw Error(`Invalid Compression type: ${r}`);
		}
	}
	function De(e) {
		return nt(e, 1, (t) => {
			if (!t()) return;
			let n = x(e), r = x(e), i = x(e), a = x(e), o = x(e), s = Math.min(x(e), 100) / 100, c = v(e);
			return I(e, t()), {
				overlayColorSpace: n,
				colorSpace1: r,
				colorSpace2: i,
				colorSpace3: a,
				colorSpace4: o,
				opacity: s,
				kind: c
			};
		});
	}
	var Oe = [
		0,
		1,
		-1,
		2,
		-2,
		3,
		-3,
		4,
		-4
	];
	function ke(e, t) {
		let n = e.offset, r = "";
		for (let i of Oe) {
			try {
				e.offset = n + i, r = j(e);
			} catch {}
			if (t(r)) break;
		}
		if (!t(r)) throw Error(`Invalid signature: '${r}' at 0x${n.toString(16)}`);
		return r;
	}
	function Ae(e) {
		return e === "8BIM" || e === "8B64";
	}
	function je(e, t, n, r) {
		let i = ke(e, Ae), s = j(e), c = i === "8B64" || e.large && a.largeAdditionalInfoKeys.indexOf(s) !== -1;
		if (e.large && i === "8BIM" && a.largeAdditionalInfoKeysObserved.indexOf(s) !== -1) {
			let t = e.offset + 8 <= e.view.byteLength ? e.view.getUint32(e.offset + 4) : 0, n = t === 943868237 || t === 943863348;
			c = e.view.getUint32(e.offset) === 0 && !n;
		}
		nt(e, 2, (i) => {
			let a = o.infoHandlersMap[s];
			a ? a.read(e, t, i, n, r) : (e.logMissingFeatures && s !== "GenI" && s !== "OCIO" && s !== "CAI " && e.log(`Unhandled additional info: ${s}`), I(e, i())), i() && (e.logMissingFeatures && e.log(`Unread ${i()} bytes left for additional info: ${s}`), I(e, i()));
		}, !1, c);
	}
	function Me(e, t, n, r, i) {
		let o = e * t * r * Math.max(1, n / 8);
		if (i !== void 0 && o > i) throw Error("Exceeded memory limit");
		if (n === 1 || n === 8) return r === 4 ? (0, a.createImageData)(e, t) : {
			width: e,
			height: t,
			data: new Uint8ClampedArray(e * t * r)
		};
		if (n === 16) return {
			width: e,
			height: t,
			data: new Uint16Array(e * t * r)
		};
		if (n === 32) return {
			width: e,
			height: t,
			data: new Float32Array(e * t * r)
		};
		throw Error(`Invalid bitDepth (${n})`);
	}
	function Ne(t, n) {
		let r = x(t), i = n.bitsPerChannel ?? 8, { width: o, height: s } = n;
		if (e.supportedColorModes.indexOf(n.colorMode) === -1) throw Error(`Color mode not supported: ${n.colorMode}`);
		if (r !== 0 && r !== 1) throw Error(`Compression type not supported: ${r}`);
		let c = Me(o, s, i, 4, t.totalMemoryLimit);
		switch (t.totalMemoryLimit !== void 0 && (t.totalMemoryLimit -= c.data.byteLength), (0, a.resetImageData)(c), n.colorMode) {
			case 0: {
				if (i !== 1) throw Error("Invalid bitsPerChannel for bitmap color mode");
				let e = Math.ceil(o / 8), n;
				r === 0 ? n = A(t, e * s) : (n = new Uint8Array(e * s), et(t, {
					data: n,
					width: e,
					height: s
				}, e, s, 8, 1, [0], t.large)), (0, a.decodeBitmap)(n, c.data, o, s);
				break;
			}
			case 3:
			case 1:
				Fe(t, r, c, i, 4, Pe(t, n, n.colorMode === 1 ? 1 : 3, 3)), n.colorMode === 1 && u(c);
				break;
			case 2: {
				if (i !== 8) throw Error("bitsPerChannel not supported");
				if (!n.palette) throw Error("Missing color palette");
				let e = Pe(t, n, 1, -1), a = {
					width: o,
					height: s,
					data: new Uint8Array(o * s)
				};
				Fe(t, r, a, 8, 1, e), ze(a, c, n.palette, n.imageResources?.transparencyIndex ?? -1);
				break;
			}
			case 4: {
				if (i !== 8 && i !== 16) throw Error("bitsPerChannel not supported");
				let e = Pe(t, n, 4, 4), a = Me(o, s, i, 5, t.totalMemoryLimit);
				H(a, !0), Fe(t, r, a, i, 5, e), Re(a, c, !!t.globalAlpha);
				break;
			}
			default: throw Error(`Color mode not supported: ${n.colorMode}`);
		}
		return t.globalAlpha && n.colorMode !== 4 && Ie(c), c;
	}
	function Pe(e, t, n, r) {
		let i = t.channels ?? n + +!!e.globalAlpha;
		if (i < n) throw Error(`Invalid channel count: ${i}`);
		let a = t.imageResources?.alphaChannelNames ?? [], o = a.length, s = !!e.layersInGlobalInfo && a[0] === "Transparency" && o === i - n, c = e.globalAlpha || s || i - n > o, l = [];
		for (let e = 0; e < i; e++) e < n ? l.push(e) : e === n && c && r >= 0 ? l.push(r) : l.push(-1);
		return l;
	}
	function Fe(e, t, n, r, i, a) {
		if (t === 0) {
			let t = n.width * n.height * Be(r);
			for (let o of a) o < 0 ? I(e, t) : He(A(e, t), n, r, i, o);
		} else if (t === 1) et(e, n, n.width, n.height, r, i, a, e.large);
		else throw Error(`Compression not supported: ${t}`);
	}
	function Ie({ data: e, width: t, height: n }) {
		let r = t * n * 4;
		if (e instanceof Float32Array) for (let t = 0; t < r; t += 4) {
			let n = e[t + 3];
			if (n > 0 && n < 1) {
				let r = 1 / n, i = 1 - r;
				for (let n = 0; n < 3; n++) {
					let a = e[t + n] * r + i;
					e[t + n] = a < 0 ? 0 : a;
				}
			}
		}
		else if (e instanceof Uint16Array) for (let t = 0; t < r; t += 4) {
			let n = e[t + 3];
			if (n !== 0 && n !== 65535) {
				let r = 65535 / n, i = 65535 * (1 - r);
				for (let n = 0; n < 3; n++) {
					let a = Math.round(e[t + n] * r + i);
					e[t + n] = a < 0 ? 0 : a > 65535 ? 65535 : a;
				}
			}
		}
		else for (let t = 0; t < r; t += 4) {
			let n = e[t + 3];
			if (n != 0 && n != 255) {
				let r = 1 / (n / 255), i = 255 * (1 - r);
				e[t + 0] = e[t + 0] * r + i, e[t + 1] = e[t + 1] * r + i, e[t + 2] = e[t + 2] * r + i;
			}
		}
	}
	function Le(e, t) {
		return e = Math.round(t / 255 * e), e <= 0 ? 0 : e >= t ? t : e;
	}
	function Re(e, t, n) {
		let r = t.width * t.height * 4, i = e.data, o = t.data, s = i instanceof Uint16Array ? 65535 : 255, c = o instanceof Uint16Array ? 65535 : 255, l = [
			0,
			0,
			0
		];
		for (let e = 0, t = 0; t < r; e += 5, t += 4) {
			let r = i[e + 4], u = 1 - i[e] / s, d = 1 - i[e + 1] / s, f = 1 - i[e + 2] / s, p = 1 - i[e + 3] / s;
			if (n && r > 0 && r < s) {
				let e = s / r;
				u = Math.min(1, u * e), d = Math.min(1, d * e), f = Math.min(1, f * e), p = Math.min(1, p * e);
			}
			(0, a.cmykToRgbValues)(u, d, f, p, l), o[t] = Le(l[0], c), o[t + 1] = Le(l[1], c), o[t + 2] = Le(l[2], c), o[t + 3] = s === c ? r : Math.round(r * c / s);
		}
	}
	function ze(e, t, n, r) {
		let i = e.width * e.height, a = e.data, o = t.data;
		for (let e = 0, t = 0; e < i; e++, t += 4) {
			let i = a[e], s = n[i];
			o[t + 0] = s.r, o[t + 1] = s.g, o[t + 2] = s.b, o[t + 3] = i === r ? 0 : 255;
		}
	}
	function Be(e) {
		switch (e) {
			case 1:
			case 8: return 1;
			case 16: return 2;
			case 32: return 4;
			default: throw Error(`Invalid bitDepth (${e})`);
		}
	}
	function Ve(e, t) {
		if (e.BYTES_PER_ELEMENT !== t) throw Error("Invalid array types");
	}
	function He(e, t, n, r, i) {
		let a = Be(n);
		if (!t || i < 0 || i >= r) return;
		let o = t.data;
		Ve(o, a);
		let s = Math.min(t.width * t.height, Math.floor(e.byteLength / a)) | 0;
		if (a === 1) for (let t = 0, n = i | 0; t < s; t++, n = n + r | 0) o[n] = e[t];
		else if (a === 2) for (let t = 0, n = 0, a = i | 0; t < s; t++, n += 2, a = a + r | 0) o[a] = e[n] << 8 | e[n + 1];
		else {
			let t = new DataView(e.buffer, e.byteOffset, e.byteLength);
			for (let e = 0, n = 0, a = i | 0; e < s; e++, n += 4, a = a + r | 0) o[a] = t.getFloat32(n, !1);
		}
	}
	function Ue(e, t, n) {
		for (let r = 0; r < n; r++) {
			let n = r * t;
			for (let r = 1, i = n + 1; r < t; r++, i++) e[i] = e[i - 1] + e[i];
		}
	}
	var We = /* @__PURE__ */ Error("Decompressed data exceeds expected size");
	function Ge(e, t, n, r = !1) {
		let a = new Uint8Array(t), o = 0, s = !1, c = new i.Inflate({
			chunkSize: Math.max(1024, Math.min(t, 65536)),
			raw: r
		});
		c.onData = (e) => {
			let n = e, r = Math.min(n.length, t - o);
			if (r > 0 && a.set(r === n.length ? n : n.subarray(0, r), o), o += r, r < n.length) throw s = !0, We;
		}, c.onEnd = (e) => {
			c.err = e, c.msg = c.strm?.msg || "";
		};
		try {
			c.push(e, !0);
		} catch (e) {
			if (e !== We) throw e;
		}
		if (s) n && _(n, We.message);
		else if (c.err && c.msg === "incorrect data check" && !r) return n && _(n, `Invalid zip data: ${c.msg}`), Ge(e.subarray(2), t, n, !0);
		else if (c.err) throw Error(`Invalid zip data: ${c.msg}`);
		return a;
	}
	function Ke(e, t, n, r, i, a, o, s, c) {
		let l = Be(i);
		if (!t || o < 0 || o >= a) return;
		let u = t.data;
		Ve(u, l);
		let d = n * r * l;
		c && ut(c, d);
		try {
			let t = Ge(e, d, c);
			if (l === 1) for (let e = 0, i = 0; e < r; e++) {
				let r = 0;
				for (let c = 0, l = o + e * n * a; c < n; c++, i++, l += a) {
					let e = t[i];
					s && (e = r = r + e & 255), u[l] = e;
				}
			}
			else if (l === 2) for (let e = 0, i = 0; e < r; e++) {
				let r = 0;
				for (let c = 0, l = o + e * n * a; c < n; c++, i += 2, l += a) {
					let e = t[i] << 8 | t[i + 1];
					s && (e = r = r + e & 65535), u[l] = e;
				}
			}
			else {
				let e = new Uint32Array(u.buffer, u.byteOffset, u.length);
				if (s) {
					Ue(t, n * 4, r);
					for (let i = 0, s = o; i < r; i++) {
						let r = n * 4 * i;
						for (let i = 0; i < n; i++, r++, s += a) {
							let i = r + n, a = i + n, o = a + n;
							e[s] = (t[r] << 24 | t[i] << 16 | t[a] << 8 | t[o]) >>> 0;
						}
					}
				} else {
					let i = new DataView(t.buffer, t.byteOffset, t.byteLength);
					for (let t = 0, s = 0, c = o, l = n * r; t < l; t++, s += 4, c += a) e[c] = i.getUint32(s, !1);
				}
			}
		} finally {
			c && dt(c, d);
		}
	}
	function qe(e, t, n, r, i) {
		let a = 0;
		for (; t < n && a < i;) {
			let o = e[t++];
			if (o > 128) {
				if (t >= n) break;
				let s = e[t++], c = 257 - o;
				c > i - a && (c = i - a), r.fill(s, a, a + c), a += c;
			} else if (o < 128) {
				let s = o + 1;
				for (s > i - a && (s = i - a), s > n - t && (s = n - t); s > 0; s--) r[a++] = e[t++];
			}
		}
		return a;
	}
	function Je(e, t, n, r, i, a, o, s, c) {
		let l = e.length | 0;
		for (let u = 0; u < a; u++, n++) {
			let a = (r < l ? r : l) | 0;
			r += t[n];
			let d = (r < l ? r : l) | 0, f = s + u * i * c | 0, p = 0;
			for (; a < d && p < i;) {
				let t = e[a++] | 0;
				if (t > 128) {
					if (a >= d) break;
					let n = e[a++] | 0, r = 257 - t | 0;
					r > i - p && (r = i - p | 0), p = p + r | 0;
					for (let e = f + r * c | 0; f < e; f = f + c | 0) o[f] = n;
				} else if (t < 128) {
					let n = t + 1 | 0;
					n > i - p && (n = i - p | 0), n > d - a && (n = d - a | 0), p = p + n | 0;
					for (let t = a + n | 0; a < t; a = a + 1 | 0, f = f + c | 0) o[f] = e[a];
				}
			}
		}
	}
	function Xe(e, t, n, r, i, a) {
		if (n === 2) for (let n = 0, o = 0; n < t; n++, o += 2, i += a) r[i] = e[o] << 8 | e[o + 1];
		else {
			let n = new DataView(e.buffer, e.byteOffset, e.byteLength);
			for (let e = 0, o = 0; e < t; e++, o += 4, i += a) r[i] = n.getFloat32(o, !1);
		}
	}
	function Qe(e, t, n, r, i, a, o, s, c, l, u) {
		let d = e.length, f = i * l;
		for (let p = 0; p < a; p++, n++) {
			let a = r < d ? r : d;
			r += t[n];
			let m = r < d ? r : d;
			if (a >= m) continue;
			let h = qe(e, a, m, u, f);
			Xe(u, Math.floor(h / l), l, o, s + p * i * c, c);
		}
	}
	function et(e, t, n, r, i, a, o, s) {
		let c = t && t.data, l = o.length * r, u = l * (s ? 4 : 2), d = e.view.byteLength, f = Be(i), p;
		ut(e, u);
		try {
			if (e.offset + u > d) throw Error("RLE row lengths exceed buffer length");
			p = s ? new Uint32Array(l) : new Uint16Array(l);
			let t = 0;
			if (s) for (let n = 0; n < l; n++) t += p[n] = T(e);
			else for (let n = 0; n < l; n++) t += p[n] = x(e);
			t > d - e.offset && _(e, "RLE data exceeds buffer length"), c && Ve(c, f);
		} catch (t) {
			throw dt(e, u), t;
		}
		let m = new Uint8Array(e.view.buffer, e.view.byteOffset, d), h = c && f > 1 ? new Uint8Array(n * f) : void 0, g = e.offset;
		for (let e = 0, t = 0; e < o.length; e++, t += r) {
			let i = o[e] | 0, s = g;
			for (let e = 0; e < r; e++) g += p[t + e];
			c && i >= 0 && i < a && (f === 1 ? Je(m, p, t, s, n, r, c, i, a) : Qe(m, p, t, s, n, r, c, i, a, f, h));
		}
		e.offset = g, dt(e, u);
	}
	function nt(e, t, n, r = !0, i = !1) {
		let a = T(e);
		if (i) {
			if (a !== 0) throw Error("Sizes larger than 4GB are not supported");
			a = T(e);
		}
		if (a <= 0 && r) return;
		let o = e.offset + a;
		if (o > e.view.byteLength) throw Error("Section exceeds file size");
		let s = n(() => o - e.offset);
		for (e.offset !== o && (e.offset > o ? _(e, "Exceeded section limits") : _(e, "Unread section data")); a % t;) a++, o++;
		return e.offset = o, s;
	}
	function rt(e) {
		switch (x(e)) {
			case 0: {
				let t = x(e) / 257, n = x(e) / 257, r = x(e) / 257;
				return I(e, 2), {
					r: t,
					g: n,
					b: r
				};
			}
			case 1: {
				let t = x(e) / 65535, n = x(e) / 65535, r = x(e) / 65535;
				return I(e, 2), {
					h: t,
					s: n,
					b: r
				};
			}
			case 2: return {
				c: (65535 - x(e)) / 257,
				m: (65535 - x(e)) / 257,
				y: (65535 - x(e)) / 257,
				k: (65535 - x(e)) / 257
			};
			case 7: {
				let t = b(e) / 1e4, n = b(e), r = b(e), i = (0, a.normalizeLabAB)(n, 100), o = (0, a.normalizeLabAB)(r, 100);
				return I(e, 2), {
					l: t,
					a: i,
					b: o
				};
			}
			case 8: {
				let t = x(e) * 255 / 1e4;
				return I(e, 6), { k: t };
			}
			default: throw Error("Invalid color space");
		}
	}
	var it = 3e4;
	function at(e) {
		let t = e.view.getUint32(e.offset);
		for (; t % 4;) t++;
		let n = e.offset + 4 + t;
		try {
			return ot(e);
		} catch (t) {
			if (e.throwForMissingFeatures) throw t;
			e.logMissingFeatures && e.log(`Skipped pattern: ${t.message}`), e.offset = n;
			return;
		}
	}
	function ot(e) {
		let t = T(e);
		for (; t % 4;) t++;
		let n = e.offset + t, r = T(e);
		if (r !== 1) throw Error(`Invalid pattern version: ${r}`);
		let i = T(e), a = b(e), o = b(e);
		if (i !== 3 && i !== 1 && i !== 2 && i !== 4) throw Error(`Unsupported pattern color mode: ${i}`);
		let s = ee(e), c = N(e, 1), l = [];
		if (i === 2) {
			for (let t = 0; t < 256; t++) l.push({
				r: v(e),
				g: v(e),
				b: v(e)
			});
			e.view.getUint32(e.offset) !== 3 && I(e, 4);
		}
		let u = T(e);
		if (u !== 3) throw Error(`Invalid pattern VMAL version: ${u}`);
		T(e);
		let d = T(e), f = T(e), p = T(e), m = T(e), h = T(e), _ = m - f, y = p - d;
		if (_ < 0 || y < 0) throw Error("Invalid pattern bounds");
		if (_ > it || y > it) throw Error(`Pattern too large (${_}x${y})`);
		if (h > 64) throw Error(`Invalid pattern channel count: ${h}`);
		if (_ * y > (Math.min(n, e.view.byteLength) - e.offset) * 64) throw Error("Pattern data out of bounds");
		let S = i === 3 ? 3 : i === 4 ? 4 : 1, C = i === 4, w = C ? 4 : 3, E = [], D = 0;
		for (let t = 0, r = 0; t < h + 2 && e.offset + 4 <= n; t++) {
			if (!T(e)) continue;
			let t = T(e);
			if (!t) continue;
			if (t < 23) throw Error("Invalid pattern channel length");
			let n = T(e), i = T(e), a = T(e), o = T(e), s = T(e), c = x(e), l = v(e), u = A(e, t - 23), h = c === 8 || c === 16 || c === 32 ? c : n;
			if (h !== 8 && h !== 16 && h !== 32) throw Error(`Unsupported pattern pixel depth: ${h}`);
			if (i < d || a < f || o > p || s > m || o < i || s < a) throw Error("Pattern channel bounds outside of pattern bounds");
			let g = r < S ? r : r === S ? w : -1;
			if (r++, g === -1) continue;
			let _ = s - a, y = o - i, b = h / 8 * _, C = b * y;
			if (l === 0) {
				if (u.byteLength < C) throw Error("Pattern channel data out of bounds");
			} else if (l === 1) {
				if (C > u.byteLength * 64) throw Error("Pattern channel data out of bounds");
				D = Math.max(D, C);
			} else throw Error("Invalid pattern compression mode");
			E.push({
				target: g,
				depth: h,
				compressionMode: l,
				cdata: u,
				ctop: i,
				cleft: a,
				w: _,
				h: y,
				rowBytes: b,
				channelSize: C
			});
		}
		let O = _ * y * 4, k = C ? _ * y * 5 : 0;
		ut(e, O + k + D), dt(e, O + k + D);
		let j = new Uint8Array(O);
		for (let e = 3; e < j.byteLength; e += 4) j[e] = 255;
		let M = C ? new Uint8Array(k).fill(255) : void 0;
		for (let { target: e, depth: t, compressionMode: n, cdata: r, ctop: a, cleft: o, w: s, h: c, rowBytes: u, channelSize: p } of E) {
			let m = r;
			n === 1 && (m = new Uint8Array(p), et(g(r.buffer, r.byteOffset, r.byteLength), {
				data: m,
				width: u,
				height: c
			}, u, c, 8, 1, [0], !1)), t !== 8 && (m = ct(m, s * c, t));
			let h = o - f, v = a - d;
			if (M) lt(m, M, s, c, (h + v * _) * 5 + e, _ * 5, 5);
			else if (e === 3 || i === 3) lt(m, j, s, c, (h + v * _) * 4 + e, _ * 4, 4);
			else if (i === 2) {
				let e = /* @__PURE__ */ new Uint8Array(768);
				for (let t = 0; t < 256; t++) e[t * 3 + 0] = l[t].r, e[t * 3 + 1] = l[t].g, e[t * 3 + 2] = l[t].b;
				for (let t = 0; t < c; t++) for (let n = 0, r = t * s, i = (h + (t + v) * _) * 4; n < s; n++, r++, i += 4) {
					let t = m[r] * 3;
					j[i + 0] = e[t + 0], j[i + 1] = e[t + 1], j[i + 2] = e[t + 2];
				}
			} else for (let e = 0; e < c; e++) for (let t = 0, n = e * s, r = (h + (e + v) * _) * 4; t < s; t++, n++, r += 4) {
				let e = m[n];
				j[r + 0] = e, j[r + 1] = e, j[r + 2] = e;
			}
		}
		return M && Re({
			width: _,
			height: y,
			data: M
		}, {
			width: _,
			height: y,
			data: j
		}, !1), ut(e, O), e.offset = n, {
			id: c,
			name: s,
			x: a,
			y: o,
			bounds: {
				x: f,
				y: d,
				w: _,
				h: y
			},
			data: j
		};
	}
	function ct(e, t, n) {
		let r = new Uint8Array(t);
		if (n === 16) for (let n = 0; n < t; n++) r[n] = Math.round((e[n * 2] << 8 | e[n * 2 + 1]) / 257);
		else {
			let n = new DataView(e.buffer, e.byteOffset, e.byteLength);
			for (let e = 0; e < t; e++) {
				let t = n.getFloat32(e * 4, !1);
				r[e] = t > 0 ? t < 1 ? Math.round(t * 255) : 255 : 0;
			}
		}
		return r;
	}
	function lt(e, t, n, r, i, a, o) {
		for (let s = 0, c = 0; s < r; s++) for (let r = 0, l = i + s * a; r < n; r++, c++, l += o) t[l] = e[c];
	}
	function ut(e, t) {
		if (!(t >= 0)) throw Error("Invalid size");
		if (e.totalMemoryLimit !== void 0) {
			if (e.totalMemoryLimit < t) throw Error("Exceeded memory limit");
			e.totalMemoryLimit -= t;
		}
	}
	function dt(e, t) {
		e.totalMemoryLimit !== void 0 && (e.totalMemoryLimit += t);
	}
})), rt = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.readEffects = l, e.writeEffects = d;
	var t = Ze(), n = nt(), r = ct(), i = [
		void 0,
		"outer bevel",
		"inner bevel",
		"emboss",
		"pillow emboss",
		"stroke emboss"
	];
	function a(e) {
		return (0, n.checkSignature)(e, "8BIM"), t.toBlendMode[(0, n.readSignature)(e)] || "normal";
	}
	function o(e, n) {
		(0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, t.fromBlendMode[n] || "norm");
	}
	function s(e) {
		return (0, n.readUint8)(e) / 255;
	}
	function c(e, t) {
		(0, r.writeUint8)(e, Math.round(t * 255) | 0);
	}
	function l(e) {
		let t = (0, n.readUint16)(e);
		if (t !== 0) throw Error(`Invalid effects layer version: ${t}`);
		let r = (0, n.readUint16)(e), o = {};
		for (let t = 0; t < r; t++) {
			(0, n.checkSignature)(e, "8BIM");
			let t = (0, n.readSignature)(e);
			switch (t) {
				case "cmnS": {
					let t = (0, n.readUint32)(e), r = (0, n.readUint32)(e);
					if ((0, n.readUint8)(e), (0, n.skipBytes)(e, 2), t !== 7 || r !== 0) throw Error("Invalid effects common state");
					break;
				}
				case "dsdw":
				case "isdw": {
					let r = (0, n.readUint32)(e), i = (0, n.readUint32)(e);
					if (r !== 41 && r !== 51) throw Error(`Invalid shadow size: ${r}`);
					if (i !== 0 && i !== 2) throw Error(`Invalid shadow version: ${i}`);
					let c = (0, n.readFixedPoint32)(e);
					(0, n.readFixedPoint32)(e);
					let l = (0, n.readFixedPoint32)(e), u = (0, n.readFixedPoint32)(e), d = (0, n.readColor)(e), f = a(e), p = !!(0, n.readUint8)(e), m = !!(0, n.readUint8)(e), h = s(e);
					r >= 51 && (0, n.readColor)(e);
					let g = {
						size: {
							units: "Pixels",
							value: c
						},
						distance: {
							units: "Pixels",
							value: u
						},
						angle: l,
						color: d,
						blendMode: f,
						enabled: p,
						useGlobalLight: m,
						opacity: h
					};
					t === "dsdw" ? o.dropShadow = [g] : o.innerShadow = [g];
					break;
				}
				case "oglw": {
					let t = (0, n.readUint32)(e), r = (0, n.readUint32)(e);
					if (t !== 32 && t !== 42) throw Error(`Invalid outer glow size: ${t}`);
					if (r !== 0 && r !== 2) throw Error(`Invalid outer glow version: ${r}`);
					let i = (0, n.readFixedPoint32)(e);
					(0, n.readFixedPoint32)(e);
					let c = (0, n.readColor)(e), l = a(e), u = !!(0, n.readUint8)(e), d = s(e);
					t >= 42 && (0, n.readColor)(e), o.outerGlow = {
						size: {
							units: "Pixels",
							value: i
						},
						color: c,
						blendMode: l,
						enabled: u,
						opacity: d
					};
					break;
				}
				case "iglw": {
					let t = (0, n.readUint32)(e), r = (0, n.readUint32)(e);
					if (t !== 32 && t !== 43) throw Error(`Invalid inner glow size: ${t}`);
					if (r !== 0 && r !== 2) throw Error(`Invalid inner glow version: ${r}`);
					let i = (0, n.readFixedPoint32)(e);
					(0, n.readFixedPoint32)(e);
					let c = (0, n.readColor)(e), l = a(e), u = !!(0, n.readUint8)(e), d = s(e);
					t >= 43 && ((0, n.readUint8)(e), (0, n.readColor)(e)), o.innerGlow = {
						size: {
							units: "Pixels",
							value: i
						},
						color: c,
						blendMode: l,
						enabled: u,
						opacity: d
					};
					break;
				}
				case "bevl": {
					let t = (0, n.readUint32)(e), r = (0, n.readUint32)(e);
					if (t !== 58 && t !== 78) throw Error(`Invalid bevel size: ${t}`);
					if (r !== 0 && r !== 2) throw Error(`Invalid bevel version: ${r}`);
					let c = (0, n.readFixedPoint32)(e), l = (0, n.readFixedPoint32)(e), u = (0, n.readFixedPoint32)(e), d = a(e), f = a(e), p = (0, n.readColor)(e), m = (0, n.readColor)(e), h = i[(0, n.readUint8)(e)] || "inner bevel", g = s(e), _ = s(e), v = !!(0, n.readUint8)(e), y = !!(0, n.readUint8)(e), b = (0, n.readUint8)(e) ? "down" : "up";
					t >= 78 && ((0, n.readColor)(e), (0, n.readColor)(e)), o.bevel = {
						size: {
							units: "Pixels",
							value: u
						},
						angle: c,
						strength: l,
						highlightBlendMode: d,
						shadowBlendMode: f,
						highlightColor: p,
						shadowColor: m,
						style: h,
						highlightOpacity: g,
						shadowOpacity: _,
						enabled: v,
						useGlobalLight: y,
						direction: b
					};
					break;
				}
				case "sofi": {
					let t = (0, n.readUint32)(e), r = (0, n.readUint32)(e);
					if (t !== 34) throw Error(`Invalid effects solid fill info size: ${t}`);
					if (r !== 2) throw Error(`Invalid effects solid fill info version: ${r}`);
					let i = a(e), c = (0, n.readColor)(e), l = s(e), u = !!(0, n.readUint8)(e);
					(0, n.readColor)(e), o.solidFill = [{
						blendMode: i,
						color: c,
						opacity: l,
						enabled: u
					}];
					break;
				}
				default: throw Error(`Invalid effect type: '${t}'`);
			}
		}
		return o;
	}
	function u(e, t) {
		(0, r.writeUint32)(e, 51), (0, r.writeUint32)(e, 2), (0, r.writeFixedPoint32)(e, t.size && t.size.value || 0), (0, r.writeFixedPoint32)(e, 0), (0, r.writeFixedPoint32)(e, t.angle || 0), (0, r.writeFixedPoint32)(e, t.distance && t.distance.value || 0), (0, r.writeColor)(e, t.color), o(e, t.blendMode), (0, r.writeUint8)(e, +!!t.enabled), (0, r.writeUint8)(e, +!!t.useGlobalLight), c(e, t.opacity ?? 1), (0, r.writeColor)(e, t.color);
	}
	function d(e, t) {
		let n = t.dropShadow?.[0], a = t.innerShadow?.[0], s = t.outerGlow, l = t.innerGlow, d = t.bevel, f = t.solidFill?.[0], p = 1;
		if (n && p++, a && p++, s && p++, l && p++, d && p++, f && p++, (0, r.writeUint16)(e, 0), (0, r.writeUint16)(e, p), (0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "cmnS"), (0, r.writeUint32)(e, 7), (0, r.writeUint32)(e, 0), (0, r.writeUint8)(e, 1), (0, r.writeZeros)(e, 2), n && ((0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "dsdw"), u(e, n)), a && ((0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "isdw"), u(e, a)), s && ((0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "oglw"), (0, r.writeUint32)(e, 42), (0, r.writeUint32)(e, 2), (0, r.writeFixedPoint32)(e, s.size?.value || 0), (0, r.writeFixedPoint32)(e, 0), (0, r.writeColor)(e, s.color), o(e, s.blendMode), (0, r.writeUint8)(e, +!!s.enabled), c(e, s.opacity ?? 1), (0, r.writeColor)(e, s.color)), l && ((0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "iglw"), (0, r.writeUint32)(e, 43), (0, r.writeUint32)(e, 2), (0, r.writeFixedPoint32)(e, l.size?.value || 0), (0, r.writeFixedPoint32)(e, 0), (0, r.writeColor)(e, l.color), o(e, l.blendMode), (0, r.writeUint8)(e, +!!l.enabled), c(e, l.opacity ?? 1), (0, r.writeUint8)(e, 0), (0, r.writeColor)(e, l.color)), d) {
			(0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "bevl"), (0, r.writeUint32)(e, 78), (0, r.writeUint32)(e, 2), (0, r.writeFixedPoint32)(e, d.angle || 0), (0, r.writeFixedPoint32)(e, d.strength || 0), (0, r.writeFixedPoint32)(e, d.size?.value || 0), o(e, d.highlightBlendMode), o(e, d.shadowBlendMode), (0, r.writeColor)(e, d.highlightColor), (0, r.writeColor)(e, d.shadowColor);
			let t = i.indexOf(d.style);
			(0, r.writeUint8)(e, t <= 0 ? i.indexOf("inner bevel") : t), c(e, d.highlightOpacity ?? 1), c(e, d.shadowOpacity ?? 1), (0, r.writeUint8)(e, +!!d.enabled), (0, r.writeUint8)(e, +!!d.useGlobalLight), (0, r.writeUint8)(e, +(d.direction === "down")), (0, r.writeColor)(e, d.highlightColor), (0, r.writeColor)(e, d.shadowColor);
		}
		f && ((0, r.writeSignature)(e, "8BIM"), (0, r.writeSignature)(e, "sofi"), (0, r.writeUint32)(e, 34), (0, r.writeUint32)(e, 2), o(e, f.blendMode), (0, r.writeColor)(e, f.color), c(e, f.opacity ?? 1), (0, r.writeUint8)(e, +!!f.enabled), (0, r.writeColor)(e, f.color));
	}
})), it = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.setProperty = i, e.parseEngineData = o, e.serializeEngineData = l;
	var t = nt();
	function n(e) {
		return e === 32 || e === 10 || e === 13 || e === 9;
	}
	function r(e) {
		return e >= 48 && e <= 57 || e === 46 || e === 45;
	}
	function i(e, t, n) {
		t === "__proto__" ? Object.defineProperty(e, t, {
			value: n,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[t] = n;
	}
	var a = 64;
	function o(e, o) {
		let s = 0;
		function c() {
			for (; s < e.length && n(e[s]);) s++;
		}
		function l() {
			let t = e[s];
			return s++, t === 92 && (t = e[s], s++), t;
		}
		function u() {
			let n = "";
			if (e[s] === 41) return s++, n;
			if (e[s] !== 254 || e[s + 1] !== 255) {
				for (; s < e.length && e[s] !== 41;) n += String.fromCharCode(l());
				return (0, t.consumeMemory)(o, n.length * 2), s++, n;
			}
			for (s += 2; s < e.length && e[s] !== 41;) {
				let e = l(), t = l(), r = e << 8 | t;
				n += String.fromCharCode(r);
			}
			return (0, t.consumeMemory)(o, n.length * 2), s++, n;
		}
		let d = null, f = [];
		function p(e) {
			f.length ? (m(e), f.push(e)) : (f.push(e), d = e);
		}
		function m(e) {
			if (!f.length) throw Error("Invalid data");
			(0, t.consumeMemory)(o, a);
			let n = f[f.length - 1];
			if (typeof n == "string") {
				let t = f[f.length - 2];
				i(t, n, e), g();
			} else if (Array.isArray(n)) n.push(e);
			else throw Error("Invalid data");
		}
		function h(e) {
			f.length || p({});
			let n = f[f.length - 1];
			if (typeof n == "string" || Array.isArray(n)) m(e === "nil" ? null : `/${e}`);
			else if (n && typeof n == "object") (0, t.consumeMemory)(o, a + e.length * 2), f.push(e);
			else throw Error("Invalid data");
		}
		function g() {
			if (!f.length) throw Error("Invalid data");
			f.pop();
		}
		c();
		let _ = e.length, v = 0, y = "";
		for (; _ > 0 && e[_ - 1] === 0;) _--;
		for (; s < _;) {
			let t = s, i = e[t];
			if (i === 60 && e[t + 1] === 60) s += 2, p({});
			else if (i === 62 && e[t + 1] === 62) s += 2, g();
			else if (i === 47) {
				s += 1;
				let t = s;
				for (; s < e.length && !n(e[s]);) s++;
				let r = "";
				for (let n = t; n < s; n++) r += String.fromCharCode(e[n]);
				h(r);
			} else if (i === 40) s += 1, m(u());
			else if (i === 91) s += 1, p([]);
			else if (i === 93) s += 1, g();
			else if (i === 110 && e[t + 1] === 117 && e[t + 2] === 108 && e[t + 3] === 108) s += 4, m(null);
			else if (i === 116 && e[t + 1] === 114 && e[t + 2] === 117 && e[t + 3] === 101) s += 4, m(!0);
			else if (i === 102 && e[t + 1] === 97 && e[t + 2] === 108 && e[t + 3] === 115 && e[t + 4] === 101) s += 5, m(!1);
			else if (r(i)) {
				let t = "";
				for (; s < e.length && r(e[s]);) t += String.fromCharCode(e[s]), s++;
				m(parseFloat(t));
			} else s += 1, v || (y = `'${String.fromCharCode(i)}' (${i}) at ${s}`), v++;
			c();
		}
		return v && o.log(`Invalid tokens in engine data (${v} in total, first: ${y})`), d;
	}
	var s = /* @__PURE__ */ "Axis.XY.Zone.WordSpacing.FirstLineIndent.GlyphSpacing.StartIndent.EndIndent.SpaceBefore.SpaceAfter.LetterSpacing.Values.GridSize.GridLeading.PointBase.BoxBounds.TransformPoint0.TransformPoint1.TransformPoint2.FontSize.Leading.HorizontalScale.VerticalScale.BaselineShift.Tsume.OutlineWidth.AutoLeading".split("."), c = ["RunLengthArray"];
	function l(e, t = !1) {
		let n = /* @__PURE__ */ new Uint8Array(1024), r = 0, i = 0;
		function a(e) {
			if (r >= n.length) {
				let e = new Uint8Array(n.length * 2);
				e.set(n), n = e;
			}
			n[r] = e, r++;
		}
		function o(e) {
			for (let t = 0; t < e.length; t++) a(e.charCodeAt(t));
		}
		function l() {
			if (t) o(" ");
			else for (let e = 0; e < i; e++) o("	");
		}
		function u(e, n) {
			l(), o(`/${e}`), _(n, e, !0), t || o("\n");
		}
		function d(e) {
			return Number.isFinite(e) ? e : 0;
		}
		function f(e) {
			return d(e).toString();
		}
		function p(e) {
			return d(e).toFixed(5).replace(/(\d)0+$/g, "$1").replace(/^0+\.([1-9])/g, ".$1").replace(/^-0+\.0(\d)/g, "-.0$1");
		}
		function m(e, t) {
			return e = d(e), t && s.indexOf(t) !== -1 || (e | 0) !== e ? p(e) : f(e);
		}
		function h(e) {
			let t = Object.keys(e);
			return t.indexOf("98") !== -1 && t.unshift(...t.splice(t.indexOf("98"), 1)), t.indexOf("99") !== -1 && t.unshift(...t.splice(t.indexOf("99"), 1)), t;
		}
		function g(e) {
			(e === 40 || e === 41 || e === 92) && a(92), a(e);
		}
		function _(e, n, r = !1) {
			function s() {
				r ? o(" ") : l();
			}
			if (e == null) s(), o(t ? "/nil" : "null");
			else if (typeof e == "number") s(), o(m(e, n));
			else if (typeof e == "boolean") s(), o(e ? "true" : "false");
			else if (typeof e == "string") {
				if (s(), (n === "99" || n === "98") && e.charAt(0) === "/") o(e);
				else {
					o("("), a(254), a(255);
					for (let t = 0; t < e.length; t++) {
						let n = e.charCodeAt(t);
						g(n >> 8 & 255), g(n & 255);
					}
					o(")");
				}
			} else if (Array.isArray(e)) {
				if (s(), e.every((e) => typeof e == "number")) {
					o("[");
					let t = c.indexOf(n) !== -1;
					for (let n of e) o(" "), o(t ? m(n) : p(n));
					o(" ]");
				} else {
					o("["), t || o("\n");
					for (let r of e) _(r, n), t || o("\n");
					l(), o("]");
				}
			} else if (typeof e == "object") {
				r && !t && o("\n"), l(), o("<<"), t || o("\n"), i++;
				for (let t of h(e)) e[t] !== void 0 && u(t, e[t]);
				i--, l(), o(">>");
			}
		}
		if (t) {
			if (typeof e == "object") for (let t of h(e)) e[t] !== void 0 && u(t, e[t]);
		} else o("\n\n"), _(e);
		return n.slice(0, r);
	}
})), at = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decodeEngineData = D, e.decodeLegacyTextData = k, e.encodeEngineData = j;
	var t = Ze(), n = {
		name: "MyriadPro-Regular",
		script: 0,
		type: 0,
		synthetic: 0
	}, r = {
		justification: "left",
		firstLineIndent: 0,
		startIndent: 0,
		endIndent: 0,
		spaceBefore: 0,
		spaceAfter: 0,
		autoHyphenate: !0,
		hyphenatedWordSize: 6,
		preHyphen: 2,
		postHyphen: 2,
		consecutiveHyphens: 8,
		zone: 36,
		wordSpacing: [
			.8,
			1,
			1.33
		],
		letterSpacing: [
			0,
			0,
			0
		],
		glyphSpacing: [
			1,
			1,
			1
		],
		autoLeading: 1.2,
		leadingType: 0,
		hanging: !1,
		burasagari: !1,
		kinsokuOrder: 0,
		everyLineComposer: !1
	}, i = {
		font: n,
		fontSize: 12,
		fauxBold: !1,
		fauxItalic: !1,
		autoLeading: !0,
		leading: 0,
		horizontalScale: 1,
		verticalScale: 1,
		tracking: 0,
		autoKerning: !0,
		kerning: 0,
		baselineShift: 0,
		fontCaps: 0,
		fontBaseline: 0,
		underline: !1,
		strikethrough: !1,
		ligatures: !0,
		dLigatures: !1,
		baselineDirection: 2,
		tsume: 0,
		styleRunAlignment: 2,
		language: 0,
		noBreak: !1,
		fillColor: {
			r: 0,
			g: 0,
			b: 0
		},
		strokeColor: {
			r: 0,
			g: 0,
			b: 0
		},
		fillFlag: !0,
		strokeFlag: !1,
		fillFirst: !0,
		yUnderline: 1,
		outlineWidth: 1,
		characterDirection: 0,
		hindiNumbers: !1,
		kashida: 1,
		diacriticPos: 2
	}, a = {
		isOn: !1,
		show: !1,
		size: 18,
		leading: 22,
		color: {
			r: 0,
			g: 0,
			b: 255
		},
		leadingFillColor: {
			r: 0,
			g: 0,
			b: 255
		},
		alignLineHeightToGridFlags: !1
	}, o = [
		"justification",
		"firstLineIndent",
		"startIndent",
		"endIndent",
		"spaceBefore",
		"spaceAfter",
		"autoHyphenate",
		"hyphenatedWordSize",
		"preHyphen",
		"postHyphen",
		"consecutiveHyphens",
		"zone",
		"wordSpacing",
		"letterSpacing",
		"glyphSpacing",
		"autoLeading",
		"leadingType",
		"hanging",
		"burasagari",
		"kinsokuOrder",
		"everyLineComposer"
	], s = /* @__PURE__ */ "font.fontSize.fauxBold.fauxItalic.autoLeading.leading.horizontalScale.verticalScale.tracking.autoKerning.kerning.baselineShift.fontCaps.fontBaseline.underline.strikethrough.ligatures.dLigatures.baselineDirection.tsume.styleRunAlignment.language.noBreak.fillColor.strokeColor.fillFlag.strokeFlag.fillFirst.yUnderline.outlineWidth.characterDirection.hindiNumbers.kashida.diacriticPos".split("."), c = [
		"none",
		"crisp",
		"strong",
		"smooth",
		"sharp",
		void 0,
		"platformLCD",
		"platform"
	], l = [
		"left",
		"right",
		"center",
		"justify-left",
		"justify-right",
		"justify-center",
		"justify-all"
	];
	function u(e) {
		return e.substring(0, 1).toUpperCase() + e.substring(1);
	}
	function d(e) {
		let t = e.Values;
		switch (e.Type) {
			case 0: return { k: t[1] * 255 };
			case 1: return t[0] === 1 ? {
				r: t[1] * 255,
				g: t[2] * 255,
				b: t[3] * 255
			} : {
				r: t[1] * 255,
				g: t[2] * 255,
				b: t[3] * 255,
				a: t[0] * 255
			};
			case 2: return {
				c: t[1] * 255,
				m: t[2] * 255,
				y: t[3] * 255,
				k: t[4] * 255
			};
			default: throw Error("Unknown color type in text layer");
		}
	}
	function f(e, n, r) {
		e = (0, t.clamp)(e || 0, 0, 1), n = (0, t.clamp)(n || 0, 0, 1), r = (0, t.clamp)(r || 0, 0, 1);
		let i = e * 6 % 6, a = Math.floor(i), o = i - a, s = r * (1 - n), c = r * (1 - n * o), l = r * (1 - n * (1 - o));
		switch (a) {
			case 0: return [
				r,
				l,
				s
			];
			case 1: return [
				c,
				r,
				s
			];
			case 2: return [
				s,
				r,
				l
			];
			case 3: return [
				s,
				c,
				r
			];
			case 4: return [
				l,
				s,
				r
			];
			default: return [
				r,
				s,
				c
			];
		}
	}
	function p(e) {
		if (!e) return {
			Type: 1,
			Values: [
				0,
				0,
				0,
				0
			]
		};
		if ("r" in e) return {
			Type: 1,
			Values: [
				"a" in e ? e.a / 255 : 1,
				e.r / 255,
				e.g / 255,
				e.b / 255
			]
		};
		if ("fr" in e) return {
			Type: 1,
			Values: [
				1,
				(0, t.clamp)(e.fr || 0, 0, 1),
				(0, t.clamp)(e.fg || 0, 0, 1),
				(0, t.clamp)(e.fb || 0, 0, 1)
			]
		};
		if ("h" in e) {
			let [t, n, r] = f(e.h, e.s, e.b);
			return {
				Type: 1,
				Values: [
					1,
					t,
					n,
					r
				]
			};
		}
		if ("c" in e) return {
			Type: 2,
			Values: [
				1,
				e.c / 255,
				e.m / 255,
				e.y / 255,
				e.k / 255
			]
		};
		if ("l" in e) throw Error("LAB colors are not supported in text layers, use RGB, CMYK or grayscale color instead");
		if ("k" in e) return {
			Type: 0,
			Values: [1, e.k / 255]
		};
		throw Error("Invalid color type in text layer");
	}
	function m(e, t) {
		if (!e || !t || e.length !== t.length) return !1;
		for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return !1;
		return !0;
	}
	function h(e, t) {
		if (!e || !t) return !1;
		for (let n of Object.keys(e)) if (e[n] !== t[n]) return !1;
		for (let n of Object.keys(t)) if (e[n] !== t[n]) return !1;
		return !0;
	}
	function g(e, t) {
		for (let n = 0; n < e.length; n++) if (e[n].name === t.name && (e[n].synthetic || 0) === (t.synthetic || 0)) return n;
		return e.push(t), e.length - 1;
	}
	function _(e, t, n) {
		let r = {};
		for (let i of t) {
			let t = u(i);
			if (e[t] !== void 0) {
				if (i === "justification") r[i] = l[e[t]] ?? "left";
				else if (i === "font") {
					let a = n[e[t]];
					a && (r[i] = a);
				} else r[i] = i === "fillColor" || i === "strokeColor" ? d(e[t]) : e[t];
			}
		}
		return r;
	}
	function v(e, t, n) {
		let r = {};
		for (let i of t) {
			let t = u(i);
			e[i] !== void 0 && (r[t] = i === "justification" ? Math.max(0, l.indexOf(e[i] ?? "left")) : i === "font" ? g(n, e[i]) : i === "fillColor" || i === "strokeColor" ? p(e[i]) : e[i]);
		}
		return r;
	}
	function y(e, t) {
		return _(e, o, t);
	}
	function b(e, t) {
		return _(e, s, t);
	}
	function x(e, t) {
		return v(e, o, t);
	}
	function S(e, t) {
		return v(e, s, t);
	}
	function C(e, t, n) {
		if (t.length) {
			for (let r of n) {
				let n = t[0].style[r];
				if (n !== void 0) {
					let i = !1;
					i = Array.isArray(n) ? t.every((e) => m(e.style[r], n)) : typeof n == "object" ? t.every((e) => h(e.style[r], n)) : t.every((e) => e.style[r] === n), i && (e[r] = n);
				}
				if (e[r] !== void 0) for (let e of t) {
					let t = !1;
					t = Array.isArray(n) ? m(e.style[r], n) : typeof n == "object" ? h(e.style[r], n) : e.style[r] === n, t && delete e.style[r];
				}
			}
			t.every((e) => Object.keys(e.style).length === 0) && (t.length = 0);
		}
	}
	function w(e) {
		return !!e && "r" in e && e.r === 0 && e.g === 0 && e.b === 255;
	}
	function T(e, t) {
		try {
			return e ? d(e) : t;
		} catch {
			return t;
		}
	}
	function E(e) {
		if (!e || typeof e != "object") return;
		let t = {
			isOn: !!e.GridIsOn,
			show: !!e.ShowGrid,
			size: e.GridSize ?? a.size,
			leading: e.GridLeading ?? a.leading,
			color: T(e.GridColor, a.color),
			leadingFillColor: T(e.GridLeadingFillColor, a.leadingFillColor),
			alignLineHeightToGridFlags: !!e.AlignLineHeightToGridFlags
		};
		return !t.isOn && !t.show && t.size === a.size && t.leading === a.leading && !t.alignLineHeightToGridFlags && w(t.color) && w(t.leadingFillColor) ? void 0 : t;
	}
	function D(e) {
		let t = e.EngineDict, n = e.ResourceDict, r = n.FontSet.map((e) => ({
			name: e.Name,
			script: e.Script,
			type: e.FontType,
			synthetic: e.Synthetic
		})), i = t.Editor.Text.replace(/\r/g, "\n"), a = 0;
		/\n$/.test(i) && (i = i.substring(0, i.length - 1), a = 1);
		let l = {
			text: i,
			antiAlias: c[t.AntiAlias] ?? "smooth",
			useFractionalGlyphWidths: !!t.UseFractionalGlyphWidths,
			superscriptSize: n.SuperscriptSize,
			superscriptPosition: n.SuperscriptPosition,
			subscriptSize: n.SubscriptSize,
			subscriptPosition: n.SubscriptPosition,
			smallCapSize: n.SmallCapSize
		}, u = t.Rendered?.Shapes?.Children?.[0]?.Cookie?.Photoshop;
		u && (l.shapeType = u.ShapeType === 1 ? "box" : "point", u.PointBase && (l.pointBase = u.PointBase), u.BoxBounds && (l.boxBounds = u.BoxBounds));
		let d = E(t.GridInfo);
		d && (l.gridInfo = d);
		let f = t.ParagraphRun;
		l.paragraphStyle = {}, l.paragraphStyleRuns = [];
		for (let e = 0; e < f.RunArray.length; e++) {
			let t = f.RunArray[e], n = f.RunLengthArray[e], i = y(t.ParagraphSheet.Properties, r);
			l.paragraphStyleRuns.push({
				length: n,
				style: i
			});
		}
		for (let e = a; l.paragraphStyleRuns.length && e > 0; e--) --l.paragraphStyleRuns[l.paragraphStyleRuns.length - 1].length === 0 && l.paragraphStyleRuns.length === 1 && l.paragraphStyleRuns.pop();
		C(l.paragraphStyle, l.paragraphStyleRuns, o), l.paragraphStyleRuns.length || delete l.paragraphStyleRuns;
		let p = t.StyleRun, m = n.StyleSheetSet?.[n.TheNormalStyleSheet ?? 0]?.StyleSheetData?.Font, h = (m === void 0 ? void 0 : r[m]) ?? r[0];
		l.style = {}, l.styleRuns = [];
		for (let e = 0; e < p.RunArray.length; e++) {
			let t = p.RunLengthArray[e], n = b(p.RunArray[e].StyleSheet.StyleSheetData, r);
			!n.font && h && (n.font = h), l.styleRuns.push({
				length: t,
				style: n
			});
		}
		for (let e = a; l.styleRuns.length && e > 0; e--) --l.styleRuns[l.styleRuns.length - 1].length === 0 && l.styleRuns.pop();
		return C(l.style, l.styleRuns, s), l.styleRuns.length || delete l.styleRuns, l;
	}
	var O = (e) => e / 65536;
	function k(e) {
		let t = [], n = "";
		for (let r of e.lines) for (let { code: e, style: i } of r.chars) {
			n += String.fromCharCode(e);
			let r = t[t.length - 1];
			r && r.mark === i ? r.length++ : t.push({
				length: 1,
				mark: i
			});
		}
		n.endsWith("\r") && (n = n.slice(0, -1), --t[t.length - 1].length === 0 && t.pop());
		let r = t.map(({ length: t, mark: n }) => {
			let r = e.styles.find((e) => e.mark === n) ?? e.styles[0], i = r && (e.faces.find((e) => e.mark === r.faceMark) ?? e.faces[0]), a = {};
			return i && (a.font = {
				name: i.name,
				script: i.script
			}), r && (a.fontSize = O(r.size), a.autoLeading = r.leading === 0, r.leading && (a.leading = O(r.leading)), a.tracking = Math.round(O(r.tracking) * 1e3), a.autoKerning = r.autoKerning, a.kerning = Math.round(O(r.kerning) * 1e3), a.baselineShift = O(r.baselineShift)), a.fillColor = e.color, {
				length: t,
				style: a
			};
		}), i = {
			text: n.replace(/\r/g, "\n"),
			transform: e.transform,
			antiAlias: e.antiAlias ? "smooth" : "none",
			orientation: e.lines[0]?.orientation === 1 ? "vertical" : "horizontal",
			paragraphStyle: { justification: l[e.lines[0]?.alignment ?? 0] ?? "left" },
			style: {},
			styleRuns: r
		};
		return C(i.style, i.styleRuns, s), i.styleRuns.length || delete i.styleRuns, i;
	}
	function A(e, t) {
		if (!e || !t.length) return e;
		let n = 0, r = 0;
		return e.map((e) => {
			let i = Math.max(0, e.length || 0), a = n + i, o = 0;
			for (; r < t.length && t[r] < a;) t[r] >= n && o++, r++;
			return n = a, Object.assign(Object.assign({}, e), { length: i - o });
		});
	}
	function j(e) {
		let t = e.text || "", o = [];
		for (let e = 0; e < t.length - 1; e++) t.charCodeAt(e) === 13 && t.charCodeAt(e + 1) === 10 && o.push(e);
		let s = `${t.replace(/\r?\n/g, "\r")}\r`, l = [{
			name: "AdobeInvisFont",
			script: 0,
			type: 0,
			synthetic: 0
		}], u = e.style?.font || (e.styleRuns?.find((e) => e.style.font))?.style.font || n, d = [], f = [], m = A(e.paragraphStyleRuns, o);
		if (m && m.length) {
			let t = s.length;
			for (let n of m) {
				let i = Math.min(n.length, t);
				t -= i, t === 1 && n === m[m.length - 1] && (i++, t--), i && (f.push(i), d.push({
					ParagraphSheet: {
						DefaultStyleSheet: 0,
						Properties: x(Object.assign(Object.assign(Object.assign({}, r), e.paragraphStyle), n.style), l)
					},
					Adjustments: {
						Axis: [
							1,
							0,
							1
						],
						XY: [0, 0]
					}
				}));
			}
			t && (f.push(t), d.push({
				ParagraphSheet: {
					DefaultStyleSheet: 0,
					Properties: x(Object.assign(Object.assign({}, r), e.paragraphStyle), l)
				},
				Adjustments: {
					Axis: [
						1,
						0,
						1
					],
					XY: [0, 0]
				}
			}));
		} else for (let t = 0, n = 0; t < s.length; t++) s.charCodeAt(t) === 13 && (f.push(t - n + 1), d.push({
			ParagraphSheet: {
				DefaultStyleSheet: 0,
				Properties: x(Object.assign(Object.assign({}, r), e.paragraphStyle), l)
			},
			Adjustments: {
				Axis: [
					1,
					0,
					1
				],
				XY: [0, 0]
			}
		}), n = t + 1);
		let h = S(Object.assign(Object.assign({}, i), { font: u }), l), g = e.styleRuns?.length ? A(e.styleRuns, o) : [{
			length: s.length,
			style: e.style || {}
		}], _ = [], v = [], y = s.length;
		for (let t of g) {
			let n = Math.min(t.length, y);
			y -= n, n && (y === 1 && t === g[g.length - 1] && (n++, y--), v.push(n), _.push({ StyleSheet: { StyleSheetData: S(Object.assign(Object.assign({
				kerning: 0,
				autoKerning: !0,
				fillColor: {
					r: 0,
					g: 0,
					b: 0
				}
			}, e.style), t.style), l) } }));
		}
		y && (v.push(y), _.push({ StyleSheet: { StyleSheetData: S(Object.assign({
			kerning: 0,
			autoKerning: !0,
			fillColor: {
				r: 0,
				g: 0,
				b: 0
			}
		}, e.style), l) } }));
		let b = Object.assign(Object.assign({}, a), e.gridInfo), C = c.indexOf(e.antiAlias ?? "sharp"), w = e.orientation === "vertical" ? 2 : 0, T = +(e.orientation === "vertical"), E = +(e.shapeType === "box"), D = { ShapeType: E };
		E === 0 ? D.PointBase = e.pointBase || [0, 0] : D.BoxBounds = e.boxBounds || [
			0,
			0,
			0,
			0
		], D.Base = {
			ShapeType: E,
			TransformPoint0: [1, 0],
			TransformPoint1: [0, 1],
			TransformPoint2: [0, 0]
		};
		let O = {
			KinsokuSet: [{
				Name: "PhotoshopKinsokuHard",
				NoStart: "、。，．・：；？！ー―’”）〕］｝〉》」』】ヽヾゝゞ々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ゛゜?!)]},.:;℃℉¢％‰",
				NoEnd: "‘“（〔［｛〈《「『【([{￥＄£＠§〒＃",
				Keep: "―‥",
				Hanging: "、。.,"
			}, {
				Name: "PhotoshopKinsokuSoft",
				NoStart: "、。，．・：；？！’”）〕］｝〉》」』】ヽヾゝゞ々",
				NoEnd: "‘“（〔［｛〈《「『【",
				Keep: "―‥",
				Hanging: "、。.,"
			}],
			MojiKumiSet: [
				{ InternalName: "Photoshop6MojiKumiSet1" },
				{ InternalName: "Photoshop6MojiKumiSet2" },
				{ InternalName: "Photoshop6MojiKumiSet3" },
				{ InternalName: "Photoshop6MojiKumiSet4" }
			],
			TheNormalStyleSheet: 0,
			TheNormalParagraphSheet: 0,
			ParagraphSheetSet: [{
				Name: "Normal RGB",
				DefaultStyleSheet: 0,
				Properties: x(Object.assign(Object.assign({}, r), e.paragraphStyle), l)
			}],
			StyleSheetSet: [{
				Name: "Normal RGB",
				StyleSheetData: h
			}],
			FontSet: l.map((e) => ({
				Name: e.name,
				Script: e.script || 0,
				FontType: e.type || 0,
				Synthetic: e.synthetic || 0
			})),
			SuperscriptSize: e.superscriptSize ?? .583,
			SuperscriptPosition: e.superscriptPosition ?? .333,
			SubscriptSize: e.subscriptSize ?? .583,
			SubscriptPosition: e.subscriptPosition ?? .333,
			SmallCapSize: e.smallCapSize ?? .7
		};
		return {
			EngineDict: {
				Editor: { Text: s },
				ParagraphRun: {
					DefaultRunData: {
						ParagraphSheet: {
							DefaultStyleSheet: 0,
							Properties: {}
						},
						Adjustments: {
							Axis: [
								1,
								0,
								1
							],
							XY: [0, 0]
						}
					},
					RunArray: d,
					RunLengthArray: f,
					IsJoinable: 1
				},
				StyleRun: {
					DefaultRunData: { StyleSheet: { StyleSheetData: {} } },
					RunArray: _,
					RunLengthArray: v,
					IsJoinable: 2
				},
				GridInfo: {
					GridIsOn: !!b.isOn,
					ShowGrid: !!b.show,
					GridSize: b.size ?? 18,
					GridLeading: b.leading ?? 22,
					GridColor: p(b.color),
					GridLeadingFillColor: p(b.leadingFillColor),
					AlignLineHeightToGridFlags: !!b.alignLineHeightToGridFlags
				},
				AntiAlias: C === -1 ? c.indexOf("sharp") : C,
				UseFractionalGlyphWidths: e.useFractionalGlyphWidths ?? !0,
				Rendered: {
					Version: 1,
					Shapes: {
						WritingDirection: w,
						Children: [{
							ShapeType: E,
							Procession: T,
							Lines: {
								WritingDirection: w,
								Children: []
							},
							Cookie: { Photoshop: D }
						}]
					}
				}
			},
			ResourceDict: Object.assign({}, O),
			DocumentResources: Object.assign({}, O)
		};
	}
})), ot = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decodeEngineData2 = d;
	var t = it(), n = { 0: {
		uproot: !0,
		children: {
			0: { name: "Type" },
			1: { name: "Values" }
		}
	} }, r = {
		0: { name: "Font" },
		1: { name: "FontSize" },
		2: { name: "FauxBold" },
		3: { name: "FauxItalic" },
		4: { name: "AutoLeading" },
		5: { name: "Leading" },
		6: { name: "HorizontalScale" },
		7: { name: "VerticalScale" },
		8: { name: "Tracking" },
		9: { name: "BaselineShift" },
		11: { name: "Kerning?" },
		12: { name: "FontCaps" },
		13: { name: "FontBaseline" },
		15: { name: "Strikethrough?" },
		16: { name: "Underline?" },
		18: { name: "Ligatures" },
		19: { name: "DLigatures" },
		23: { name: "Fractions" },
		24: { name: "Ordinals" },
		28: { name: "StylisticAlternates" },
		30: { name: "OldStyle?" },
		35: { name: "BaselineDirection" },
		38: { name: "Language" },
		52: { name: "NoBreak" },
		53: {
			name: "FillColor",
			children: n
		},
		54: {
			name: "StrokeColor",
			children: n
		},
		55: { children: { 99: { uproot: !0 } } },
		79: { children: n }
	}, i = {
		0: { name: "Justification" },
		1: { name: "FirstLineIndent" },
		2: { name: "StartIndent" },
		3: { name: "EndIndent" },
		4: { name: "SpaceBefore" },
		5: { name: "SpaceAfter" },
		7: { name: "AutoLeading" },
		9: { name: "AutoHyphenate" },
		10: { name: "HyphenatedWordSize" },
		11: { name: "PreHyphen" },
		12: { name: "PostHyphen" },
		13: { name: "ConsecutiveHyphens?" },
		14: { name: "Zone" },
		15: { name: "HypenateCapitalizedWords" },
		17: { name: "WordSpacing" },
		18: { name: "LetterSpacing" },
		19: { name: "GlyphSpacing" },
		32: {
			name: "StyleSheet",
			children: r
		}
	}, a = {
		name: "StyleSheetData",
		children: r
	}, o = {
		0: {
			name: "ResourceDict",
			children: {
				1: {
					name: "FontSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							uproot: !0,
							children: { 0: {
								uproot: !0,
								children: {
									0: { name: "Name" },
									2: { name: "FontType" }
								}
							} }
						} }
					} }
				},
				2: {
					name: "2",
					children: {}
				},
				3: {
					name: "MojiKumiSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							uproot: !0,
							children: { 0: { name: "InternalName" } }
						} }
					} }
				},
				4: {
					name: "KinsokuSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							uproot: !0,
							children: {
								0: { name: "Name" },
								5: {
									uproot: !0,
									children: {
										0: { name: "NoStart" },
										1: { name: "NoEnd" },
										2: { name: "Keep" },
										3: { name: "Hanging" },
										4: { name: "Name" }
									}
								}
							}
						} }
					} }
				},
				5: {
					name: "StyleSheetSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							uproot: !0,
							children: {
								0: { name: "Name" },
								6: a
							}
						} }
					} }
				},
				6: {
					name: "ParagraphSheetSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							uproot: !0,
							children: {
								0: { name: "Name" },
								5: {
									name: "Properties",
									children: i
								},
								6: { name: "DefaultStyleSheet" }
							}
						} }
					} }
				},
				8: {
					name: "TextFrameSet",
					children: { 0: {
						uproot: !0,
						children: { 0: {
							name: "path",
							children: {
								0: { name: "name" },
								1: {
									name: "bezierCurve",
									children: { 0: { name: "controlPoints" } }
								},
								2: {
									name: "data",
									children: {
										0: { name: "type" },
										1: { name: "orientation" },
										2: { name: "frameMatrix" },
										4: { name: "4" },
										6: { name: "textRange" },
										7: { name: "rowGutter" },
										8: { name: "columnGutter" },
										9: { name: "9" },
										10: {
											name: "baselineAlignment",
											children: {
												0: { name: "flag" },
												1: { name: "min" }
											}
										},
										11: {
											name: "pathData",
											children: {
												1: { name: "1" },
												0: { name: "reversed" },
												2: { name: "2" },
												3: { name: "3" },
												4: { name: "spacing" },
												5: { name: "5" },
												6: { name: "6" },
												7: { name: "7" },
												18: { name: "18" }
											}
										},
										12: { name: "12" },
										13: { name: "13" }
									}
								},
								3: { name: "3" },
								97: { name: "uuid" }
							}
						} }
					} }
				},
				9: {
					name: "Predefined",
					children: {
						0: { children: { 0: { uproot: !0 } } },
						1: { children: { 0: { uproot: !0 } } }
					}
				}
			}
		},
		1: {
			name: "EngineDict",
			children: {
				0: {
					name: "0",
					children: {
						3: { name: "SuperscriptSize" },
						4: { name: "SuperscriptPosition" },
						5: { name: "SubscriptSize" },
						6: { name: "SubscriptPosition" },
						7: { name: "SmallCapSize" },
						8: { name: "UseFractionalGlyphWidths" },
						15: { children: { 0: { uproot: !0 } } }
					}
				},
				1: {
					name: "Editors?",
					children: {
						0: {
							name: "Editor",
							children: {
								0: { name: "Text" },
								5: {
									name: "ParagraphRun",
									children: { 0: {
										name: "RunArray",
										children: {
											0: {
												name: "ParagraphSheet",
												children: { 0: {
													uproot: !0,
													children: {
														0: { name: "0" },
														5: {
															name: "5",
															children: i
														},
														6: { name: "6" }
													}
												} }
											},
											1: { name: "RunLength" }
										}
									} }
								},
								6: {
									name: "StyleRun",
									children: { 0: {
										name: "RunArray",
										children: {
											0: {
												name: "StyleSheet",
												children: { 0: {
													uproot: !0,
													children: { 6: a }
												} }
											},
											1: { name: "RunLength" }
										}
									} }
								}
							}
						},
						1: { name: "FontVectorData ???" }
					}
				},
				2: {
					name: "StyleSheet",
					children: r
				},
				3: {
					name: "ParagraphSheet",
					children: i
				}
			}
		}
	}, s = 256;
	function c(e, t) {
		return Object.prototype.hasOwnProperty.call(e, t) ? e[t] : void 0;
	}
	function l(e, n, r) {
		if (r > s) throw Error(`Engine data is nested too deeply (more than ${s} levels)`);
		if (e == null) return e;
		if (Array.isArray(e)) return e.map((e) => l(e, n, r + 1));
		if (typeof e != "object") return e;
		let i = Object.keys(e), a = i.find((e) => e !== "99" && c(n, e)?.uproot), o;
		if (a !== void 0) {
			if (o = l(e[a], c(n, a).children ?? {}, r + 1), typeof o != "object" || !o || (e[99] && (o._type = e[99]), Array.isArray(o))) return o;
		} else o = {};
		for (let s of i) {
			if (s === a) continue;
			let i = c(n, s);
			if (s === "99") a === void 0 && (o._type = e[s]);
			else {
				let n = i?.name || s;
				a !== void 0 && n in o || (0, t.setProperty)(o, n, l(e[s], i?.children ?? {}, r + 1));
			}
		}
		return o;
	}
	function u() {
		return {
			FontSet: [],
			StyleSheetSet: [],
			ParagraphSheetSet: []
		};
	}
	function d(e) {
		let t = l(e, o, 0);
		return !t || typeof t != "object" || Array.isArray(t) ? {
			ResourceDict: u(),
			EngineDict: {}
		} : (t.ResourceDict && typeof t.ResourceDict == "object" || (t.ResourceDict = u()), t);
	}
})), st = /* @__PURE__ */ e(((e, t, n) => {
	var r = n && n.__rest || function(e, t) {
		var n = {};
		for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
		if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
		return n;
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.booleanOperations = e.infoHandlersMap = e.infoHandlers = void 0, e.readBezierKnot = v, e.readVectorMask = b, e.writeVectorMask = x, e.parseKeyDescriptorList = w, e.serializeKeyDescriptorList = T, e.hasMultiEffects = Ie;
	var i = Qe(), a = rt(), o = Ze(), s = nt(), c = ct(), l = et(), u = it(), d = at(), f = ot(), p = "abcdefghijklmnopqrstuvwxyz";
	e.infoHandlers = [], e.infoHandlersMap = {};
	function m(t, n, r, i) {
		let a = {
			key: t,
			has: n,
			read: r,
			write: i
		};
		e.infoHandlers.push(a), e.infoHandlersMap[a.key] = a;
	}
	function h(t, n) {
		e.infoHandlersMap[t] = e.infoHandlersMap[n];
	}
	function g(e) {
		return (t) => t[e] !== void 0;
	}
	function _(e) {
		if ((0, s.readUint32)(e)) throw Error(`Resource size above 4 GB limit at ${e.offset.toString(16)}`);
		return (0, s.readUint32)(e);
	}
	m("TySh", g("text"), (e, t, n) => {
		if ((0, s.readInt16)(e) !== 1) throw Error("Invalid TySh version");
		let r = [];
		for (let t = 0; t < 6; t++) r.push((0, s.readFloat64)(e));
		if ((0, s.readInt16)(e) !== 50) throw Error("Invalid TySh text version");
		let i = (0, l.readVersionAndDescriptor)(e);
		if ((0, s.readInt16)(e) !== 1) throw Error("Invalid TySh warp version");
		let a = (0, l.readVersionAndDescriptor)(e);
		if (t.text = {
			transform: r,
			left: (0, s.readFloat32)(e),
			top: (0, s.readFloat32)(e),
			right: (0, s.readFloat32)(e),
			bottom: (0, s.readFloat32)(e),
			text: i["Txt "].replace(/\r/g, "\n"),
			index: i.TextIndex || 0,
			gridding: l.textGridding.decode(i.textGridding),
			antiAlias: l.Annt.decode(i.AntA),
			orientation: l.Ornt.decode(i.Ornt),
			warp: {
				style: l.warpStyle.decode(a.warpStyle),
				value: a.warpValue || 0,
				perspective: a.warpPerspective || 0,
				perspectiveOther: a.warpPerspectiveOther || 0,
				rotate: l.Ornt.decode(a.warpRotate)
			}
		}, i.bounds && (t.text.bounds = (0, l.descBoundsToBounds)(i.bounds)), i.boundingBox && (t.text.boundingBox = (0, l.descBoundsToBounds)(i.boundingBox)), i.substitutesUsed !== void 0 && (t.text.substitutesUsed = i.substitutesUsed), i.TxtC && (t.text.clickPoint = (0, l.horzVrtcToXY)(i.TxtC)), (i.TxPT !== void 0 || i.TxPR !== void 0 || i.TxMP !== void 0) && (t.text.textOnPath = {}, i.TxPT !== void 0 && (t.text.textOnPath.type = i.TxPT.split(".")[1]), i.TxPR !== void 0 && (t.text.textOnPath.direction = i.TxPR.split(".")[1]), i.TxMP !== void 0 && (t.text.textOnPath.mirror = i.TxMP)), i.VAlign !== void 0 && (t.text.verticalAlignment = i.VAlign), i.EngineData) {
			let n = (0, u.parseEngineData)(i.EngineData, e), r = (0, d.decodeEngineData)(n);
			t.text = Object.assign(Object.assign(Object.assign({}, t.text), r), { antiAlias: t.text.antiAlias ?? r.antiAlias });
		}
		(0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.text, r = n.warp || {}, i = n.transform || [
			1,
			0,
			0,
			1,
			0,
			0
		], a = Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({ "Txt ": (n.text || "").replace(/\r?\n/g, "\r") }, n.clickPoint ? { TxtC: (0, l.xyToHorzVrtc)(n.clickPoint) } : {}), n.substitutesUsed === void 0 ? {} : { substitutesUsed: !!n.substitutesUsed }), {
			textGridding: l.textGridding.encode(n.gridding),
			Ornt: l.Ornt.encode(n.orientation),
			AntA: l.Annt.encode(n.antiAlias)
		}), n.textOnPath?.type === void 0 ? {} : { TxPT: `TxPT.${n.textOnPath.type}` }), n.textOnPath?.direction === void 0 ? {} : { TxPR: `TxPR.${n.textOnPath.direction}` }), n.textOnPath?.mirror === void 0 ? {} : { TxMP: !!n.textOnPath.mirror }), n.bounds ? { bounds: (0, l.boundsToDescBounds)(n.bounds) } : {}), n.boundingBox ? { boundingBox: (0, l.boundsToDescBounds)(n.boundingBox) } : {}), { TextIndex: n.index || 0 }), n.verticalAlignment === void 0 ? {} : { VAlign: n.verticalAlignment }), { EngineData: (0, u.serializeEngineData)((0, d.encodeEngineData)(n)) });
		(0, c.writeInt16)(e, 1);
		for (let t = 0; t < 6; t++) (0, c.writeFloat64)(e, i[t]);
		(0, c.writeInt16)(e, 50), (0, l.writeVersionAndDescriptor)(e, "", "TxLr", a, "text"), (0, c.writeInt16)(e, 1), (0, l.writeVersionAndDescriptor)(e, "", "warp", ie(r)), (0, c.writeFloat32)(e, n.left ?? 0), (0, c.writeFloat32)(e, n.top ?? 0), (0, c.writeFloat32)(e, n.right ?? 0), (0, c.writeFloat32)(e, n.bottom ?? 0);
	}), m("tySh", () => !1, (e, t, n) => {
		if ((0, s.readInt16)(e) !== 1) throw Error("Invalid tySh version");
		let r = [];
		for (let t = 0; t < 6; t++) r.push((0, s.readFloat64)(e));
		if ((0, s.readInt16)(e) !== 6) throw Error("Invalid tySh font version");
		let i = {
			transform: r,
			faces: [],
			styles: [],
			lines: [],
			color: {
				r: 0,
				g: 0,
				b: 0
			},
			antiAlias: !1
		}, a = (0, s.readInt16)(e);
		for (let t = 0; t < a; t++) {
			let t = (0, s.readInt16)(e);
			(0, s.readInt32)(e);
			let r = (0, s.readPascalString)(e, 1), a = (0, s.readPascalString)(e, 1), o = (0, s.readPascalString)(e, 1), c = (0, s.readInt16)(e), l = (0, s.readInt32)(e);
			if (l < 0 || l * 4 > n()) throw Error("Invalid tySh design axes count");
			(0, s.skipBytes)(e, l * 4), i.faces.push({
				mark: t,
				name: r,
				familyName: a,
				styleName: o,
				script: c
			});
		}
		let o = (0, s.readInt16)(e);
		for (let t = 0; t < o; t++) {
			let t = (0, s.readInt16)(e), n = (0, s.readInt16)(e), r = (0, s.readInt32)(e), a = (0, s.readInt32)(e), o = (0, s.readInt32)(e), c = (0, s.readInt32)(e), l = (0, s.readInt32)(e), u = !!(0, s.readUint8)(e);
			(0, s.readUint8)(e), i.styles.push({
				mark: t,
				faceMark: n,
				size: r,
				tracking: a,
				kerning: o,
				leading: c,
				baselineShift: l,
				autoKerning: u
			});
		}
		(0, s.readInt16)(e), (0, s.readInt32)(e), (0, s.readInt32)(e), (0, s.readInt32)(e), (0, s.readInt32)(e), (0, s.readInt32)(e), (0, s.readInt32)(e);
		let c = (0, s.readInt16)(e);
		for (let t = 0; t < c; t++) {
			let t = (0, s.readInt32)(e), r = (0, s.readInt16)(e), a = (0, s.readInt16)(e);
			if (t < 0 || t * 4 > n()) throw Error("Invalid tySh character count");
			let o = [];
			for (let n = 0; n < t; n++) {
				let t = (0, s.readUint16)(e), n = (0, s.readInt16)(e);
				o.push({
					code: t,
					style: n
				});
			}
			i.lines.push({
				orientation: r,
				alignment: a,
				chars: o
			});
		}
		i.color = (0, s.readColor)(e), i.antiAlias = !!(0, s.readUint8)(e), t.text ||= (0, d.decodeLegacyTextData)(i), (0, s.skipBytes)(e, n());
	}, () => {}), m("SoCo", (e) => e.vectorFill !== void 0 && e.vectorStroke === void 0 && e.vectorFill.type === "color", (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.vectorFill = (0, l.parseVectorContent)(r), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let { descriptor: n } = (0, l.serializeVectorContent)(t.vectorFill);
		(0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("GdFl", (e) => e.vectorFill !== void 0 && e.vectorStroke === void 0 && (e.vectorFill.type === "solid" || e.vectorFill.type === "noise"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.vectorFill = (0, l.parseVectorContent)(r), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let { descriptor: n } = (0, l.serializeVectorContent)(t.vectorFill);
		(0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("PtFl", (e) => e.vectorFill !== void 0 && e.vectorStroke === void 0 && e.vectorFill.type === "pattern", (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.vectorFill = (0, l.parseVectorContent)(r), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let { descriptor: n } = (0, l.serializeVectorContent)(t.vectorFill);
		(0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("vscg", (e) => e.vectorFill !== void 0 && e.vectorStroke !== void 0, (e, t, n) => {
		(0, s.readSignature)(e);
		let r = (0, l.readVersionAndDescriptor)(e);
		t.vectorFill = (0, l.parseVectorContent)(r), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let { descriptor: n, key: r } = (0, l.serializeVectorContent)(t.vectorFill);
		(0, c.writeSignature)(e, r), (0, l.writeVersionAndDescriptor)(e, "", "null", n);
	});
	function v(e, t, n) {
		let r = (0, s.readFixedPointPath32)(e) * n, i = (0, s.readFixedPointPath32)(e) * t, a = (0, s.readFixedPointPath32)(e) * n, o = (0, s.readFixedPointPath32)(e) * t, c = (0, s.readFixedPointPath32)(e) * n;
		return [
			i,
			r,
			o,
			a,
			(0, s.readFixedPointPath32)(e) * t,
			c
		];
	}
	function y(e, t, n, r) {
		(0, c.writeFixedPointPath32)(e, t[1] / r), (0, c.writeFixedPointPath32)(e, t[0] / n), (0, c.writeFixedPointPath32)(e, t[3] / r), (0, c.writeFixedPointPath32)(e, t[2] / n), (0, c.writeFixedPointPath32)(e, t[5] / r), (0, c.writeFixedPointPath32)(e, t[4] / n);
	}
	e.booleanOperations = [
		"exclude",
		"combine",
		"subtract",
		"intersect"
	];
	function b(t, n, r, i, a) {
		let o = t.offset + a, c = n.paths, l;
		for (; o - t.offset >= 26;) {
			let a = (0, s.readUint16)(t);
			switch (a) {
				case 0:
				case 3: {
					(0, s.readUint16)(t);
					let n = (0, s.readInt16)(t), r = (0, s.readUint16)(t);
					(0, s.skipBytes)(t, 18), l = {
						open: a === 3,
						knots: [],
						fillRule: r === 2 ? "non-zero" : "even-odd"
					}, n !== -1 && (l.operation = e.booleanOperations[n]), c.push(l);
					break;
				}
				case 1:
				case 2:
				case 4:
				case 5:
					if (!l) throw Error("Bezier knot record without subpath length record");
					l.knots.push({
						linked: a === 1 || a === 4,
						points: v(t, r, i)
					});
					break;
				case 6:
					(0, s.skipBytes)(t, 24);
					break;
				case 7: {
					let e = (0, s.readFixedPointPath32)(t), r = (0, s.readFixedPointPath32)(t), i = (0, s.readFixedPointPath32)(t), a = (0, s.readFixedPointPath32)(t), o = (0, s.readFixedPointPath32)(t);
					(0, s.skipBytes)(t, 4), n.clipboard = {
						top: e,
						left: r,
						bottom: i,
						right: a,
						resolution: o
					};
					break;
				}
				case 8:
					n.fillStartsWithAllPixels = !!(0, s.readUint16)(t), (0, s.skipBytes)(t, 22);
					break;
				default: throw Error("Invalid vmsk section");
			}
		}
		return c;
	}
	function x(t, n, r, i, a = !1) {
		(0, c.writeUint16)(t, 6), (0, c.writeZeros)(t, 24);
		let o = n.clipboard;
		o && ((0, c.writeUint16)(t, 7), (0, c.writeFixedPointPath32)(t, o.top), (0, c.writeFixedPointPath32)(t, o.left), (0, c.writeFixedPointPath32)(t, o.bottom), (0, c.writeFixedPointPath32)(t, o.right), (0, c.writeFixedPointPath32)(t, o.resolution), (0, c.writeZeros)(t, 4)), (0, c.writeUint16)(t, 8), (0, c.writeUint16)(t, +!!n.fillStartsWithAllPixels), (0, c.writeZeros)(t, 22);
		let s = -1;
		for (let o of n.paths) {
			(o.operation || s < 0) && s++, (0, c.writeUint16)(t, o.open ? 3 : 0), (0, c.writeUint16)(t, o.knots.length), (0, c.writeUint16)(t, o.operation ? e.booleanOperations.indexOf(o.operation) : -1), (0, c.writeUint16)(t, o.fillRule === "non-zero" ? 2 : 1), (0, c.writeZeros)(t, 4), (0, c.writeUint32)(t, a ? s : 0), (0, c.writeZeros)(t, 10);
			let n = o.open ? 4 : 1, l = o.open ? 5 : 2;
			for (let { linked: e, points: a } of o.knots) (0, c.writeUint16)(t, e ? n : l), y(t, a, r, i);
		}
	}
	m("vmsk", g("vectorMask"), (e, t, n, { width: r, height: i }) => {
		if ((0, s.readUint32)(e) !== 3) throw Error("Invalid vmsk version");
		t.vectorMask = { paths: [] };
		let a = t.vectorMask, o = (0, s.readUint32)(e);
		a.invert = !!(o & 1), a.notLink = !!(o & 2), a.disable = !!(o & 4), b(e, a, r, i, n()), (0, s.skipBytes)(e, n());
	}, (e, t, { width: n, height: r }) => {
		let i = t.vectorMask, a = +!!i.invert | (i.notLink ? 2 : 0) | (i.disable ? 4 : 0);
		(0, c.writeUint32)(e, 3), (0, c.writeUint32)(e, a), x(e, i, n, r, !0);
	}), h("vsms", "vmsk"), m("vowv", g("vowv"), (e, t) => {
		t.vowv = (0, s.readUint32)(e);
	}, (e, t) => {
		(0, c.writeUint32)(e, t.vowv);
	});
	function S(e) {
		return [
			(0, l.horzVrtcToXY)(e.rectangleCornerA),
			(0, l.horzVrtcToXY)(e.rectangleCornerB),
			(0, l.horzVrtcToXY)(e.rectangleCornerC),
			(0, l.horzVrtcToXY)(e.rectangleCornerD)
		];
	}
	function C(e) {
		return {
			rectangleCornerA: (0, l.xyToHorzVrtc)(e[0]),
			rectangleCornerB: (0, l.xyToHorzVrtc)(e[1]),
			rectangleCornerC: (0, l.xyToHorzVrtc)(e[2]),
			rectangleCornerD: (0, l.xyToHorzVrtc)(e[3])
		};
	}
	function w(e) {
		let t = [];
		for (let n of e.keyDescriptorList) {
			let e = {};
			n.keyShapeInvalidated != null && (e.keyShapeInvalidated = n.keyShapeInvalidated), n.keyOriginType != null && (e.keyOriginType = n.keyOriginType), n.keyOriginResolution != null && (e.keyOriginResolution = n.keyOriginResolution), n.keyOriginShapeBBox && (e.keyOriginShapeBoundingBox = {
				top: (0, l.parseUnitsOrNumber)(n.keyOriginShapeBBox["Top "]),
				left: (0, l.parseUnitsOrNumber)(n.keyOriginShapeBBox.Left),
				bottom: (0, l.parseUnitsOrNumber)(n.keyOriginShapeBBox.Btom),
				right: (0, l.parseUnitsOrNumber)(n.keyOriginShapeBBox.Rght)
			});
			let r = n.keyOriginRRectRadii;
			r && (e.keyOriginRRectRadii = {
				topRight: (0, l.parseUnits)(r.topRight),
				topLeft: (0, l.parseUnits)(r.topLeft),
				bottomLeft: (0, l.parseUnits)(r.bottomLeft),
				bottomRight: (0, l.parseUnits)(r.bottomRight)
			}), n.keyOriginBoxCorners && (e.keyOriginBoxCorners = S(n.keyOriginBoxCorners)), n.keyOriginPolySides != null && (e.keyOriginPolySides = n.keyOriginPolySides), n.keyOriginPolyCornerRadius != null && (e.keyOriginPolyCornerRadius = n.keyOriginPolyCornerRadius), n.keyOriginPolyStarRatio && (e.keyOriginPolyStarRatio = (0, l.parsePercent)(n.keyOriginPolyStarRatio)), n.keyOriginPolyPreviousTightBoxCorners && (e.keyOriginPolyPreviousTightBoxCorners = S(n.keyOriginPolyPreviousTightBoxCorners)), n.keyOriginPolyTrueRectCorners && (e.keyOriginPolyTrueRectCorners = S(n.keyOriginPolyTrueRectCorners)), n.keyOriginPolyPixelHSF != null && (e.keyOriginPolyPixelHSF = n.keyOriginPolyPixelHSF), n.keyOriginLineStart && (e.keyOriginLineStart = (0, l.horzVrtcToXY)(n.keyOriginLineStart)), n.keyOriginLineEnd && (e.keyOriginLineEnd = (0, l.horzVrtcToXY)(n.keyOriginLineEnd)), n.keyOriginLineWeight != null && (e.keyOriginLineWeight = n.keyOriginLineWeight), n.keyOriginLineArrowSt != null && (e.keyOriginLineArrowStart = n.keyOriginLineArrowSt), n.keyOriginLineArrowEnd != null && (e.keyOriginLineArrowEnd = n.keyOriginLineArrowEnd), n.keyOriginLineArrWdth != null && (e.keyOriginLineArrowWidth = n.keyOriginLineArrWdth), n.keyOriginLineArrLngth != null && (e.keyOriginLineArrowLength = n.keyOriginLineArrLngth), n.keyOriginLineArrConc != null && (e.keyOriginLineArrowConcavity = n.keyOriginLineArrConc);
			let i = n.Trnf;
			i && (e.transform = [
				i.xx,
				i.xy,
				i.yx,
				i.yy,
				i.tx,
				i.ty
			]), t.push(e);
		}
		return t;
	}
	function T(e) {
		let t = { keyDescriptorList: [] };
		for (let n = 0; n < e.length; n++) {
			let r = e[n];
			t.keyDescriptorList.push({});
			let i = t.keyDescriptorList[t.keyDescriptorList.length - 1];
			r.keyOriginType != null && (i.keyOriginType = r.keyOriginType), r.keyOriginResolution != null && (i.keyOriginResolution = r.keyOriginResolution);
			let a = r.keyOriginRRectRadii;
			a && (i.keyOriginRRectRadii = {
				unitValueQuadVersion: 1,
				topRight: (0, l.unitsValue)(a.topRight, "topRight"),
				topLeft: (0, l.unitsValue)(a.topLeft, "topLeft"),
				bottomLeft: (0, l.unitsValue)(a.bottomLeft, "bottomLeft"),
				bottomRight: (0, l.unitsValue)(a.bottomRight, "bottomRight")
			});
			let o = r.keyOriginShapeBoundingBox;
			o && (i.keyOriginShapeBBox = {
				unitValueQuadVersion: 1,
				"Top ": (0, l.unitsValue)(o.top, "top"),
				Left: (0, l.unitsValue)(o.left, "left"),
				Btom: (0, l.unitsValue)(o.bottom, "bottom"),
				Rght: (0, l.unitsValue)(o.right, "right")
			});
			let s = r.keyOriginBoxCorners;
			s && s.length === 4 && (i.keyOriginBoxCorners = C(s)), r.keyOriginPolySides != null && (i.keyOriginPolySides = r.keyOriginPolySides), r.keyOriginPolyCornerRadius != null && (i.keyOriginPolyCornerRadius = r.keyOriginPolyCornerRadius), r.keyOriginPolyStarRatio != null && (i.keyOriginPolyStarRatio = (0, l.unitsPercentF)(r.keyOriginPolyStarRatio));
			let c = r.keyOriginPolyPreviousTightBoxCorners;
			c && c.length === 4 && (i.keyOriginPolyPreviousTightBoxCorners = C(c));
			let u = r.keyOriginPolyTrueRectCorners;
			u && u.length === 4 && (i.keyOriginPolyTrueRectCorners = C(u)), r.keyOriginPolyPixelHSF != null && (i.keyOriginPolyPixelHSF = r.keyOriginPolyPixelHSF), r.keyOriginLineEnd && (i.keyOriginLineEnd = (0, l.xyToHorzVrtc)(r.keyOriginLineEnd)), r.keyOriginLineStart && (i.keyOriginLineStart = (0, l.xyToHorzVrtc)(r.keyOriginLineStart)), r.keyOriginLineWeight != null && (i.keyOriginLineWeight = r.keyOriginLineWeight), r.keyOriginLineArrowStart != null && (i.keyOriginLineArrowSt = !!r.keyOriginLineArrowStart), r.keyOriginLineArrowEnd != null && (i.keyOriginLineArrowEnd = !!r.keyOriginLineArrowEnd), r.keyOriginLineArrowWidth != null && (i.keyOriginLineArrWdth = r.keyOriginLineArrowWidth), r.keyOriginLineArrowLength != null && (i.keyOriginLineArrLngth = r.keyOriginLineArrowLength), r.keyOriginLineArrowConcavity != null && (i.keyOriginLineArrConc = r.keyOriginLineArrowConcavity);
			let d = r.transform;
			d && d.length === 6 && (i.Trnf = {
				xx: d[0],
				xy: d[1],
				yx: d[2],
				yy: d[3],
				tx: d[4],
				ty: d[5]
			}), r.keyShapeInvalidated != null && (i.keyShapeInvalidated = r.keyShapeInvalidated), i.keyOriginIndex = n;
		}
		return t;
	}
	m("vogk", g("vectorOrigination"), (e, t, n) => {
		if ((0, s.readInt32)(e) !== 1) throw Error("Invalid vogk version");
		t.vectorOrigination = { keyDescriptorList: w((0, l.readVersionAndDescriptor)(e)) }, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = T(t.vectorOrigination.keyDescriptorList);
		(0, c.writeInt32)(e, 1), (0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("lmfx", (e) => e.effects !== void 0 && !Fe(e) && Ie(e.effects), (e, t, n) => {
		if ((0, s.readUint32)(e) !== 0) throw Error("Invalid lmfx version");
		let r = (0, l.readVersionAndDescriptor)(e);
		t.effects = (0, l.parseEffects)(r, e), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = (0, l.serializeEffects)(t.effects, e, !0);
		(0, c.writeUint32)(e, 0), (0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("lrFX", g("effects"), (e, t, n) => {
		t.effects ||= (0, a.readEffects)(e), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		(0, a.writeEffects)(e, t.effects);
	}), m("luni", g("name"), (e, t, n) => {
		if (n() > 4) {
			let r = (0, s.readUint32)(e);
			n() >= r * 2 ? t.name = (0, s.readUnicodeStringWithLength)(e, r) : e.logDevFeatures && e.log("name in luni section is too long");
		} else e.logDevFeatures && e.log("empty luni section");
		(0, s.skipBytes)(e, n());
	}, (e, t) => {
		(0, c.writeUnicodeString)(e, t.name);
	}), m("lnsr", g("nameSource"), (e, t) => t.nameSource = (0, s.readSignature)(e), (e, t) => (0, c.writeSignature)(e, t.nameSource));
	function E(e) {
		return !!(e.animationFrames || e.timeline || e.comps);
	}
	function D(e, t) {
		if (!t.explicitLayerIds) {
			let n = /* @__PURE__ */ new Set(), r = (e) => {
				for (let t of e ?? []) t.id !== void 0 && n.add(t.id), r(t.children);
			};
			r(e.children), t.explicitLayerIds = n;
		}
		return t.explicitLayerIds;
	}
	function O(e, t) {
		let n = t.layerToId.get(e) ?? e.id;
		if (n === void 0) throw Error("Missing layer id");
		return n;
	}
	m("lyid", (e) => e.id !== void 0 || E(e), (e, t) => {
		t.id = (0, s.readUint32)(e);
	}, (e, t, n, r) => {
		let i;
		if (t.id !== void 0) {
			if (i = t.id, r.layerIds.has(i)) {
				let e = D(n, r);
				for (; r.layerIds.has(i) || e.has(i);) i += 100;
			}
		} else {
			let e = D(n, r);
			for (i = r.nextGeneratedLayerId ?? 1; r.layerIds.has(i) || e.has(i);) i++;
			r.nextGeneratedLayerId = i + 1;
		}
		(0, c.writeUint32)(e, i), r.layerIds.add(i), r.layerToId.set(t, i);
	}), m("lsct", g("sectionDivider"), (e, t, n) => {
		t.sectionDivider = { type: (0, s.readUint32)(e) }, n() && ((0, s.checkSignature)(e, "8BIM"), t.sectionDivider.key = (0, s.readSignature)(e)), n() && (t.sectionDivider.subType = (0, s.readUint32)(e));
	}, (e, t) => {
		(0, c.writeUint32)(e, t.sectionDivider.type), t.sectionDivider.key && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, t.sectionDivider.key), t.sectionDivider.subType !== void 0 && (0, c.writeUint32)(e, t.sectionDivider.subType));
	}), h("lsdk", "lsct"), m("clbl", g("blendClippendElements"), (e, t) => {
		t.blendClippendElements = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.blendClippendElements), (0, c.writeZeros)(e, 3);
	}), m("infx", g("blendInteriorElements"), (e, t) => {
		t.blendInteriorElements = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.blendInteriorElements), (0, c.writeZeros)(e, 3);
	}), m("knko", g("knockout"), (e, t) => {
		t.knockout = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.knockout), (0, c.writeZeros)(e, 3);
	}), m("lmgm", g("layerMaskAsGlobalMask"), (e, t) => {
		t.layerMaskAsGlobalMask = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.layerMaskAsGlobalMask), (0, c.writeZeros)(e, 3);
	}), m("vmgm", g("vectorMaskAsGlobalMask"), (e, t) => {
		t.vectorMaskAsGlobalMask = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.vectorMaskAsGlobalMask), (0, c.writeZeros)(e, 3);
	}), m("ffxi", g("foreignEffectId"), (e, t) => {
		t.foreignEffectId = (0, s.readInt32)(e);
	}, (e, t) => {
		(0, c.writeInt32)(e, t.foreignEffectId);
	}), m("shpa", g("patternData"), (e, t, n) => {
		if ((0, s.readInt32)(e) !== 0) throw Error("Invalid shpa version");
		let r = (0, s.readInt32)(e);
		t.patternData = [];
		for (let i = 0; i < r && n() > 0; i++) {
			let r = (0, s.readSignature)(e), i = (0, s.readSignature)(e), a = (0, s.readInt32)(e), o = !!(0, s.readUint8)(e);
			(0, s.skipBytes)(e, 3);
			let c = [];
			for (let t = 0; t < a && n() > 0; t++) {
				let t = l.patternColorHandling.decode("." + (0, s.readSignature)(e));
				(0, s.readPascalString)(e, 1);
				let n = (0, s.readUnicodeString)(e), r = (0, s.readPascalString)(e, 1);
				c.push({
					colorHandling: t,
					name: n,
					id: r
				});
			}
			t.patternData.push({
				signature: r,
				key: i,
				copyOnSheetDuplication: o,
				patterns: c
			});
		}
		(0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.patternData;
		(0, c.writeInt32)(e, 0), (0, c.writeInt32)(e, n.length);
		for (let t of n) {
			(0, c.writeSignature)(e, t.signature), (0, c.writeSignature)(e, t.key), (0, c.writeInt32)(e, t.patterns.length), (0, c.writeUint8)(e, +!!t.copyOnSheetDuplication), (0, c.writeZeros)(e, 3);
			for (let n of t.patterns) (0, c.writeSignature)(e, l.patternColorHandling.encode(n.colorHandling).split(".")[1]), (0, c.writePascalString)(e, n.name.replace(/[^\x20-\x7e]/g, "?"), 1), (0, c.writeUnicodeString)(e, n.name), (0, c.writePascalString)(e, n.id, 1);
		}
	}), m("lspf", g("protected"), (e, t) => {
		let n = (0, s.readUint32)(e);
		t.protected = {
			transparency: !!(n & 1),
			composite: !!(n & 2),
			position: !!(n & 4)
		}, n & 8 && (t.protected.artboards = !0), n & 2147483648 && (t.protected.all = !0);
	}, (e, t) => {
		let n = +!!t.protected.transparency | (t.protected.composite ? 2 : 0) | (t.protected.position ? 4 : 0) | (t.protected.artboards ? 8 : 0) | (t.protected.all ? 2147483648 : 0);
		(0, c.writeUint32)(e, n >>> 0);
	}), m("lclr", g("layerColor"), (e, t) => {
		let n = (0, s.readUint16)(e);
		(0, s.skipBytes)(e, 6), t.layerColor = o.layerColors[n];
	}, (e, t) => {
		let n = o.layerColors.indexOf(t.layerColor);
		(0, c.writeUint16)(e, n === -1 ? 0 : n), (0, c.writeZeros)(e, 6);
	});
	function k(e) {
		let t = {};
		return e.exportAs && (t.exportAs = {}, e.exportAs.exportOption !== void 0 && (t.exportAs.exportOption = e.exportAs.exportOption), e.exportAs.scaleSettings !== void 0 && (t.exportAs.scaleSettings = e.exportAs.scaleSettings)), e.generator_45_assets && (t.assets = e.generator_45_assets.json), e.layerTime !== void 0 && (t.layerTime = e.layerTime), e.crema && (t.crema = e.crema.json), t;
	}
	function A(e) {
		let t = {
			_name: "",
			_classID: e.assets === void 0 ? "null" : "generatorSettings"
		};
		return e.exportAs && (t.exportAs = {
			_name: "",
			_classID: "null"
		}, e.exportAs.exportOption !== void 0 && (t.exportAs.exportOption = e.exportAs.exportOption), e.exportAs.scaleSettings !== void 0 && (t.exportAs.scaleSettings = e.exportAs.scaleSettings)), e.assets !== void 0 && (t.generator_45_assets = {
			_name: "",
			_classID: "generatorSettings",
			json: e.assets
		}), e.layerTime !== void 0 && (t.layerTime = e.layerTime), e.crema !== void 0 && (t.crema = {
			_name: "",
			_classID: "null",
			json: e.crema
		}), { generatorSettings: t };
	}
	function j(e) {
		return e.width !== void 0;
	}
	var M = (0, o.createEnum)("knockout", "none", {
		none: "none",
		shallow: "shallow",
		deep: "deep"
	});
	function N(e, t) {
		e["Md  "] !== void 0 && (t.blendMode = l.BlnM.decode(e["Md  "])), e.Opct !== void 0 && (t.opacity = (0, l.parsePercent)(e.Opct)), e.fillOpacity !== void 0 && (t.fillOpacity = (0, l.parsePercent)(e.fillOpacity)), e.blendInterior !== void 0 && (t.blendInteriorElements = e.blendInterior), e.blendClipped !== void 0 && (t.blendClippedElements = e.blendClipped), e.knockout !== void 0 && (t.knockout = M.decode(e.knockout));
	}
	function ee(e) {
		let t = {};
		return e.blendMode !== void 0 && (t["Md  "] = l.BlnM.encode(e.blendMode)), e.opacity !== void 0 && (t.Opct = (0, l.unitsPercentF)(e.opacity)), e.fillOpacity !== void 0 && (t.fillOpacity = (0, l.unitsPercentF)(e.fillOpacity)), e.blendInteriorElements !== void 0 && (t.blendInterior = !!e.blendInteriorElements), e.blendClippedElements !== void 0 && (t.blendClipped = !!e.blendClippedElements), e.knockout !== void 0 && (t.knockout = M.encode(e.knockout)), Object.keys(t).length ? t : void 0;
	}
	function P(e, t) {
		let n = e.textLayerSettings;
		n && (t.text = {
			warp: {
				style: l.warpStyle.decode(n.warpStyle),
				value: n.warpValue || 0,
				perspective: n.warpPerspective || 0,
				perspectiveOther: n.warpPerspectiveOther || 0,
				rotate: l.Ornt.decode(n.warpRotate)
			},
			warpRect: n.textLayerSettingsWarpRect || [
				0,
				0,
				0,
				0
			]
		}), e.placedLayerSettings && (t.placedLayerCompId = e.placedLayerSettings.placedLayerCompID);
	}
	function F(e) {
		let t = {}, n = e.text;
		return n && (t.textLayerSettings = {
			warpStyle: l.warpStyle.encode(n.warp.style),
			warpValue: n.warp.value || 0,
			warpPerspective: n.warp.perspective || 0,
			warpPerspectiveOther: n.warp.perspectiveOther || 0,
			warpRotate: l.Ornt.encode(n.warp.rotate),
			textLayerSettingsWarpRect: n.warpRect || [
				0,
				0,
				0,
				0
			]
		}), e.placedLayerCompId !== void 0 && (t.placedLayerSettings = { placedLayerCompID: e.placedLayerCompId }), Object.keys(t).length ? t : void 0;
	}
	m("shmd", (e) => e.timestamp !== void 0 || e.animationFrames !== void 0 || e.animationFrameFlags !== void 0 || e.timeline !== void 0 || e.comps !== void 0 || e.generatorSettings !== void 0 && !j(e), (e, t, n) => {
		let r = (0, s.readUint32)(e);
		for (let n = 0; n < r; n++) {
			let n = (0, s.readSignature)(e);
			if (n !== "8BIM" && n !== "8ELE") throw Error(`Invalid shmd signature: '${n}'`);
			let r = (0, s.readSignature)(e);
			(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
			let i = e.offset + 4 + e.view.getUint32(e.offset);
			try {
				(0, s.readSection)(e, 1, (n) => {
					if (r === "cust") {
						let n = (0, l.readVersionAndDescriptor)(e);
						n.layerTime !== void 0 && (t.timestamp = n.layerTime);
					} else if (r === "mlst") {
						let n = (0, l.readVersionAndDescriptor)(e);
						t.animationFrames = [];
						for (let r = 0; r < n.LaSt.length; r++) {
							let i = n.LaSt[r], a = { frames: i.FrLs };
							i.enab !== void 0 && (a.enable = i.enab), i.Ofst && (a.offset = (0, l.horzVrtcToXY)(i.Ofst)), i.IMsk?.Ofst && (a.maskOffset = (0, l.horzVrtcToXY)(i.IMsk.Ofst)), i.VMsk?.Ofst && (a.vectorMaskOffset = (0, l.horzVrtcToXY)(i.VMsk.Ofst)), i.FXRf && (a.referencePoint = (0, l.horzVrtcToXY)(i.FXRf)), i.Lefx && (a.effects = (0, l.parseEffects)(i.Lefx, e)), i.blendOptions && N(i.blendOptions, a), i.LSpc && P(i.LSpc, a), t.animationFrames.push(a);
						}
					} else if (r === "mdyn") {
						(0, s.readUint16)(e);
						let n = (0, s.readUint8)(e), r = (0, s.readUint8)(e);
						t.animationFrameFlags = {
							propagateFrameOne: !n,
							unifyLayerPosition: !!(r & 1),
							unifyLayerStyle: !!(r & 2),
							unifyLayerVisibility: !!(r & 4)
						};
					} else if (r === "tmln") {
						let n = (0, l.readVersionAndDescriptor)(e), r = n.timeScope, i = {
							start: (0, l.frac)(r.Strt),
							duration: (0, l.frac)(r.duration),
							inTime: (0, l.frac)(r.inTime),
							outTime: (0, l.frac)(r.outTime),
							autoScope: n.autoScope,
							audioLevel: n.audioLevel
						};
						n.trackList && (i.tracks = (0, l.parseTrackList)(n.trackList, e)), t.timeline = i;
					} else if (r === "cmls") {
						let n = (0, l.readVersionAndDescriptor)(e);
						t.comps = { settings: [] }, n.origFXRefPoint && (t.comps.originalEffectsReferencePoint = {
							x: n.origFXRefPoint.Hrzn,
							y: n.origFXRefPoint.Vrtc
						});
						for (let r of n.layerSettings) {
							t.comps.settings.push({ compList: r.compList });
							let n = t.comps.settings[t.comps.settings.length - 1];
							"enab" in r && (n.enabled = r.enab), r.Ofst && (n.offset = {
								x: r.Ofst.Hrzn,
								y: r.Ofst.Vrtc
							}), r.vectorMask?.Ofst && (n.vectorMaskOffset = (0, l.horzVrtcToXY)(r.vectorMask.Ofst)), r.Lefx && (n.effects = (0, l.parseEffects)(r.Lefx, e)), r.blendOptions && N(r.blendOptions, n), r.FXRefPoint && (n.effectsReferencePoint = {
								x: r.FXRefPoint.Hrzn,
								y: r.FXRefPoint.Vrtc
							}), r.layerSpecific && P(r.layerSpecific, n);
						}
					} else if (r === "extn") {
						let n = (0, l.readVersionAndDescriptor)(e);
						n.generatorSettings && (t.generatorSettings = k(n.generatorSettings));
					} else e.logMissingFeatures && e.log("Unhandled \"shmd\" section key", r);
					(0, s.skipBytes)(e, n());
				});
			} catch (t) {
				if (e.throwForMissingFeatures) throw t;
				e.logMissingFeatures && e.log(`Failed to read "shmd" section key ${r}: ${t.message}`), e.offset = i;
			}
		}
		(0, s.skipBytes)(e, n());
	}, (e, t, n, i) => {
		let { animationFrames: a, animationFrameFlags: o, timestamp: s, timeline: u, comps: d } = t, f = j(t) ? void 0 : t.generatorSettings, p = 0;
		a && p++, o && p++, u && p++, s !== void 0 && p++, d && p++, f && p++, (0, c.writeUint32)(e, p), a && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "mlst"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			let n = {
				LaID: O(t, i),
				LaSt: []
			};
			for (let t = 0; t < a.length; t++) {
				let r = a[t], i = {};
				r.enable !== void 0 && (i.enab = r.enable), i.FrLs = r.frames, r.offset && (i.Ofst = (0, l.xyToHorzVrtc)(r.offset)), r.maskOffset && (i.IMsk = { Ofst: (0, l.xyToHorzVrtc)(r.maskOffset) }), r.vectorMaskOffset && (i.VMsk = { Ofst: (0, l.xyToHorzVrtc)(r.vectorMaskOffset) }), r.referencePoint && (i.FXRf = (0, l.xyToHorzVrtc)(r.referencePoint));
				let o = F(r);
				o && (i.LSpc = o), r.effects && (i.Lefx = (0, l.serializeEffects)(r.effects, e, Ie(r.effects)));
				let s = ee(r);
				s && (i.blendOptions = s), n.LaSt.push(i);
			}
			(0, l.writeVersionAndDescriptor)(e, "", "null", n, l.layerStateRoot);
		}, !0)), o && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "mdyn"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			(0, c.writeUint16)(e, 0), (0, c.writeUint8)(e, o.propagateFrameOne ? 0 : 15), (0, c.writeUint8)(e, +!!o.unifyLayerPosition | (o.unifyLayerStyle ? 2 : 0) | (o.unifyLayerVisibility ? 4 : 0));
		})), u && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "tmln"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			let n = {
				Vrsn: 1,
				timeScope: {
					Vrsn: 1,
					Strt: u.start,
					duration: u.duration,
					inTime: u.inTime,
					outTime: u.outTime
				},
				autoScope: u.autoScope,
				audioLevel: u.audioLevel
			};
			u.tracks && (n.trackList = (0, l.serializeTrackList)(u.tracks, e)), n.LyrI = O(t, i), (0, l.writeVersionAndDescriptor)(e, "", "null", n, "anim");
		}, !0)), s !== void 0 && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "cust"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			let t = { layerTime: s };
			(0, l.writeVersionAndDescriptor)(e, "", "metadata", t);
		}, !0)), d && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "cmls"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			let n = {};
			d.originalEffectsReferencePoint && (n.origFXRefPoint = {
				Hrzn: d.originalEffectsReferencePoint.x,
				Vrtc: d.originalEffectsReferencePoint.y
			}), n.LyrI = O(t, i), n.layerSettings = [];
			for (let t of d.settings) {
				let i = {};
				if (t.enabled !== void 0 && (i.enab = t.enabled), t.offset && (i.Ofst = (0, l.xyToHorzVrtc)(t.offset)), t.vectorMaskOffset && (i.vectorMask = { Ofst: (0, l.xyToHorzVrtc)(t.vectorMaskOffset) }), t.effects) {
					let n = (0, l.serializeEffects)(t.effects, e, !0), { numModifyingFX: a } = n;
					i.Lefx = r(n, ["numModifyingFX"]);
				}
				let a = ee(t);
				a && (i.blendOptions = a), t.effectsReferencePoint && (i.FXRefPoint = {
					Hrzn: t.effectsReferencePoint.x,
					Vrtc: t.effectsReferencePoint.y
				});
				let o = F(t);
				o && (i.layerSpecific = o), i.compList = t.compList, n.layerSettings.push(i);
			}
			(0, l.writeVersionAndDescriptor)(e, "", "null", n, l.layerStateRoot);
		}, !0)), f && ((0, c.writeSignature)(e, "8BIM"), (0, c.writeSignature)(e, "extn"), (0, c.writeUint8)(e, 0), (0, c.writeZeros)(e, 3), (0, c.writeSection)(e, 2, () => {
			(0, l.writeVersionAndDescriptor)(e, "", "null", A(f));
		}, !0));
	}), m("PxSc", g("pixelSource"), (e, t) => {
		let n = (0, l.readVersionAndDescriptor)(e, !0);
		n.pixelSourceType === 1986285651 ? t.pixelSource = {
			type: "vdPS",
			origin: {
				x: n.origin.Hrzn,
				y: n.origin.Vrtc
			},
			interpretation: {
				interpretAlpha: n.interpretation.interpretAlpha.split(".")[1],
				profile: n.interpretation.profile
			},
			frameReader: {
				type: "QTFR",
				link: {
					name: n.frameReader["Lnk "]["Nm  "],
					fullPath: n.frameReader["Lnk "].fullPath,
					originalPath: n.frameReader["Lnk "].originalPath,
					relativePath: n.frameReader["Lnk "].relPath,
					alias: n.frameReader["Lnk "].alis
				},
				mediaDescriptor: n.frameReader.mediaDescriptor
			},
			showAlteredVideo: n.showAlteredVideo
		} : e.log("Unknown pixelSourceType");
	}, (e, t) => {
		let n = t.pixelSource, r = {
			_name: "",
			_classID: "PixelSource",
			pixelSourceType: 1986285651,
			descVersion: 1,
			origin: {
				Hrzn: n.origin.x,
				Vrtc: n.origin.y
			},
			interpretation: {
				_name: "",
				_classID: "footageInterpretation",
				Vrsn: 1,
				interpretAlpha: `alphaInterpretation.${n.interpretation.interpretAlpha}`,
				profile: n.interpretation.profile
			},
			frameReader: {
				_name: "",
				_classID: "FrameReader",
				frameReaderType: 1364477522,
				descVersion: 1,
				"Lnk ": {
					_name: "",
					_classID: "ExternalFileLink",
					descVersion: 2,
					"Nm  ": n.frameReader.link.name,
					fullPath: n.frameReader.link.fullPath,
					originalPath: n.frameReader.link.originalPath,
					alis: n.frameReader.link.alias,
					relPath: n.frameReader.link.relativePath
				},
				mediaDescriptor: n.frameReader.mediaDescriptor
			},
			showAlteredVideo: n.showAlteredVideo
		};
		(0, l.writeVersionAndDescriptor)(e, "", "PixelSource", r);
	}), m("vstk", g("vectorStroke"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.vectorStroke = {
			strokeEnabled: r.strokeEnabled,
			fillEnabled: r.fillEnabled,
			lineWidth: (0, l.parseUnits)(r.strokeStyleLineWidth),
			lineDashOffset: (0, l.parseUnits)(r.strokeStyleLineDashOffset),
			miterLimit: r.strokeStyleMiterLimit,
			lineCapType: l.strokeStyleLineCapType.decode(r.strokeStyleLineCapType),
			lineJoinType: l.strokeStyleLineJoinType.decode(r.strokeStyleLineJoinType),
			lineAlignment: l.strokeStyleLineAlignment.decode(r.strokeStyleLineAlignment),
			scaleLock: r.strokeStyleScaleLock,
			strokeAdjust: r.strokeStyleStrokeAdjust,
			lineDashSet: (r.strokeStyleLineDashSet || []).map(l.parseUnits),
			blendMode: l.BlnM.decode(r.strokeStyleBlendMode),
			opacity: (0, l.parsePercent)(r.strokeStyleOpacity),
			content: (0, l.parseVectorContent)(r.strokeStyleContent),
			resolution: r.strokeStyleResolution
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.vectorStroke, r = {
			strokeStyleVersion: 2,
			strokeEnabled: !!n.strokeEnabled,
			fillEnabled: !!n.fillEnabled,
			strokeStyleLineWidth: n.lineWidth || {
				value: 3,
				units: "Points"
			},
			strokeStyleLineDashOffset: n.lineDashOffset || {
				value: 0,
				units: "Points"
			},
			strokeStyleMiterLimit: n.miterLimit ?? 100,
			strokeStyleLineCapType: l.strokeStyleLineCapType.encode(n.lineCapType),
			strokeStyleLineJoinType: l.strokeStyleLineJoinType.encode(n.lineJoinType),
			strokeStyleLineAlignment: l.strokeStyleLineAlignment.encode(n.lineAlignment),
			strokeStyleScaleLock: !!n.scaleLock,
			strokeStyleStrokeAdjust: !!n.strokeAdjust,
			strokeStyleLineDashSet: n.lineDashSet || [],
			strokeStyleBlendMode: l.BlnM.encode(n.blendMode),
			strokeStyleOpacity: (0, l.unitsPercent)(n.opacity ?? 1),
			strokeStyleContent: (0, l.serializeVectorContent)(n.content || {
				type: "color",
				color: {
					r: 0,
					g: 0,
					b: 0
				}
			}).descriptor,
			strokeStyleResolution: n.resolution ?? 72
		};
		(0, l.writeVersionAndDescriptor)(e, "", "strokeStyle", r);
	}), m("artb", g("artboard"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e), i = r.artboardRect;
		t.artboard = {
			rect: {
				top: i["Top "],
				left: i.Left,
				bottom: i.Btom,
				right: i.Rght
			},
			guideIndices: r.guideIndeces,
			presetName: r.artboardPresetName
		}, r["Clr "] && (t.artboard.color = (0, l.parseColor)(r["Clr "])), r.artboardBackgroundType !== void 0 && (t.artboard.backgroundType = r.artboardBackgroundType), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.artboard, r = n.rect, i = {
			artboardRect: {
				"Top ": r.top,
				Left: r.left,
				Btom: r.bottom,
				Rght: r.right
			},
			guideIndeces: n.guideIndices || [],
			artboardPresetName: n.presetName || "",
			"Clr ": (0, l.serializeColor)(n.color),
			artboardBackgroundType: n.backgroundType ?? 1
		};
		(0, l.writeVersionAndDescriptor)(e, "", "artboard", i);
	}), m("sn2P", g("usingAlignedRendering"), (e, t) => t.usingAlignedRendering = !!(0, s.readUint32)(e), (e, t) => (0, c.writeUint32)(e, +!!t.usingAlignedRendering));
	var te = [
		"unknown",
		"vector",
		"raster",
		"image stack"
	];
	function ne(e) {
		let t = Object.assign(Object.assign({ style: l.warpStyle.decode(e.warpStyle) }, e.warpValues ? { values: e.warpValues } : { value: e.warpValue || 0 }), {
			perspective: e.warpPerspective || 0,
			perspectiveOther: e.warpPerspectiveOther || 0,
			rotate: l.Ornt.decode(e.warpRotate),
			bounds: e.bounds && {
				top: (0, l.parseUnitsOrNumber)(e.bounds["Top "]),
				left: (0, l.parseUnitsOrNumber)(e.bounds.Left),
				bottom: (0, l.parseUnitsOrNumber)(e.bounds.Btom),
				right: (0, l.parseUnitsOrNumber)(e.bounds.Rght)
			},
			uOrder: e.uOrder,
			vOrder: e.vOrder
		});
		(e.deformNumRows != null || e.deformNumCols != null) && (t.deformNumRows = e.deformNumRows, t.deformNumCols = e.deformNumCols);
		let n = e.customEnvelopeWarp;
		if (n) {
			t.customEnvelopeWarp = { meshPoints: [] };
			let e = n.meshPoints.find((e) => e.type === "Hrzn")?.values || [], r = n.meshPoints.find((e) => e.type === "Vrtc")?.values || [];
			for (let n = 0; n < e.length; n++) t.customEnvelopeWarp.meshPoints.push({
				x: e[n],
				y: r[n]
			});
			(n.quiltSliceX || n.quiltSliceY) && (t.customEnvelopeWarp.quiltSliceX = n.quiltSliceX?.[0]?.values || [], t.customEnvelopeWarp.quiltSliceY = n.quiltSliceY?.[0]?.values || []);
		}
		return t;
	}
	function re(e) {
		return e.deformNumCols != null || e.deformNumRows != null || e.customEnvelopeWarp?.quiltSliceX || e.customEnvelopeWarp?.quiltSliceY;
	}
	function ie(e) {
		let t = e.bounds, n = Object.assign(Object.assign({ warpStyle: l.warpStyle.encode(e.style) }, e.values ? { warpValues: e.values } : { warpValue: e.value || 0 }), {
			warpPerspective: e.perspective || 0,
			warpPerspectiveOther: e.perspectiveOther || 0,
			warpRotate: l.Ornt.encode(e.rotate),
			bounds: {
				"Top ": (0, l.unitsValue)(t && t.top || {
					units: "Pixels",
					value: 0
				}, "bounds.top"),
				Left: (0, l.unitsValue)(t && t.left || {
					units: "Pixels",
					value: 0
				}, "bounds.left"),
				Btom: (0, l.unitsValue)(t && t.bottom || {
					units: "Pixels",
					value: 0
				}, "bounds.bottom"),
				Rght: (0, l.unitsValue)(t && t.right || {
					units: "Pixels",
					value: 0
				}, "bounds.right")
			},
			uOrder: e.uOrder || 0,
			vOrder: e.vOrder || 0
		}), r = re(e);
		if (r) {
			let t = n;
			t.deformNumRows = e.deformNumRows || 0, t.deformNumCols = e.deformNumCols || 0;
		}
		let i = e.customEnvelopeWarp;
		if (i) {
			let e = i.meshPoints || [];
			if (r) {
				let t = n;
				t.customEnvelopeWarp = {
					_name: "",
					_classID: "customEnvelopeWarp",
					quiltSliceX: [{
						type: "quiltSliceX",
						values: i.quiltSliceX || []
					}],
					quiltSliceY: [{
						type: "quiltSliceY",
						values: i.quiltSliceY || []
					}],
					meshPoints: [{
						type: "Hrzn",
						values: e.map((e) => e.x)
					}, {
						type: "Vrtc",
						values: e.map((e) => e.y)
					}]
				};
			} else n.customEnvelopeWarp = {
				_name: "",
				_classID: "customEnvelopeWarp",
				meshPoints: [{
					type: "Hrzn",
					values: e.map((e) => e.x)
				}, {
					type: "Vrtc",
					values: e.map((e) => e.y)
				}]
			};
		}
		return n;
	}
	m("PlLd", (e) => !!e.placedLayer && !e.placedLayer.external, (e, t, n) => {
		if ((0, s.readSignature)(e) !== "plcL") throw Error("Invalid PlLd signature");
		if ((0, s.readInt32)(e) !== 3) throw Error("Invalid PlLd version");
		let r = (0, s.readPascalString)(e, 1), i = (0, s.readInt32)(e), a = (0, s.readInt32)(e);
		(0, s.readInt32)(e);
		let o = (0, s.readInt32)(e);
		if (!te[o]) throw Error("Invalid PlLd type");
		let c = [];
		for (let t = 0; t < 8; t++) c.push((0, s.readFloat64)(e));
		let u = (0, s.readInt32)(e);
		if (u !== 0) throw Error(`Invalid Warp version ${u}`);
		let d = (0, l.readVersionAndDescriptor)(e);
		t.placedLayer = t.placedLayer || {
			id: r,
			type: te[o],
			pageNumber: i,
			totalPages: a,
			transform: c,
			warp: ne(d)
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.placedLayer;
		if ((0, c.writeSignature)(e, "plcL"), (0, c.writeInt32)(e, 3), !n.id || typeof n.id != "string" || !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(n.id)) throw Error("Placed layer ID must be in a GUID format (example: 20953ddb-9391-11ec-b4f1-c15674f50bc4)");
		if ((0, c.writePascalString)(e, n.id, 1), (0, c.writeInt32)(e, n.pageNumber || 1), (0, c.writeInt32)(e, n.totalPages || 1), (0, c.writeInt32)(e, 16), te.indexOf(n.type) === -1) throw Error("Invalid placedLayer type");
		(0, c.writeInt32)(e, te.indexOf(n.type));
		for (let t = 0; t < 8; t++) (0, c.writeFloat64)(e, n.transform[t]);
		(0, c.writeInt32)(e, 0);
		let r = W(n), i = re(r) ? "quiltWarp" : "warp";
		(0, l.writeVersionAndDescriptor)(e, "", i, ie(r), i);
	});
	var ae = [
		"_name",
		"_classID",
		"presetKind",
		"Adjs"
	], oe = [
		"_name",
		"_classID",
		"Chnl",
		"Inpt",
		"Otpt",
		"Gmm "
	];
	function I(e) {
		let t = Math.floor(e.byteLength / 4);
		return new Float32Array(e.buffer.slice(e.byteOffset, e.byteOffset + t * 4), 0, t);
	}
	function se(e) {
		let t = Math.floor(e.byteLength / 4);
		return new Uint32Array(e.buffer.slice(e.byteOffset, e.byteOffset + t * 4), 0, t);
	}
	function ce(e) {
		return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
	}
	function le(e) {
		let t = [];
		for (let n = 0; n < e.length; n += 2) t.push({
			x: e[n],
			y: e[n + 1]
		});
		return t;
	}
	function ue(e) {
		let t = [];
		for (let n = 0; n < e.length; n++) t.push(e[n].x, e[n].y);
		return t;
	}
	function de(e) {
		return le(I(e));
	}
	function L(e) {
		return {
			x: (0, l.parseUnits)(e.Hrzn),
			y: (0, l.parseUnits)(e.Vrtc)
		};
	}
	function fe(e) {
		return {
			_name: "",
			_classID: "Pnt ",
			Hrzn: (0, l.unitsValue)(e.x, "x"),
			Vrtc: (0, l.unitsValue)(e.y, "y")
		};
	}
	var pe = [
		["red", "R"],
		["orange", "O"],
		["yellow", "Y"],
		["green", "G"],
		["aqua", "A"],
		["blue", "B"],
		["purple", "P"],
		["magenta", "M"]
	], R = [
		["version", "CrVe"],
		["processVersion", "PrVN"],
		["processVersionCode", "PrVe"],
		["whiteBalance", "WBal"],
		["temperature", "Temp"],
		["tint", "Tint"],
		["exposure", "Ex12"],
		["contrast", "Cr12"],
		["highlights", "Hi12"],
		["shadows", "Sh12"],
		["whites", "Wh12"],
		["blacks", "Bk12"],
		["texture", "CrTx"],
		["clarity", "Cl12"],
		["dehaze", "Dhze"],
		["vibrance", "Vibr"],
		["saturation", "Strt"],
		["parametricCurve.shadows", "PC_S"],
		["parametricCurve.darks", "PC_D"],
		["parametricCurve.lights", "PC_L"],
		["parametricCurve.highlights", "PC_H"],
		["parametricCurve.shadowSplit", "PC_1"],
		["parametricCurve.midtoneSplit", "PC_2"],
		["parametricCurve.highlightSplit", "PC_3"],
		["pointCurve.composite", "Crv "],
		["pointCurve.red", "CrvR"],
		["pointCurve.green", "CrvG"],
		["pointCurve.blue", "CrvB"],
		...pe.map(([e, t]) => [`hsl.hue.${e}`, `HA_${t}`]),
		...pe.map(([e, t]) => [`hsl.saturation.${e}`, `SA_${t}`]),
		...pe.map(([e, t]) => [`hsl.luminance.${e}`, `LA_${t}`]),
		["colorGrading.shadows.hue", "STSH"],
		["colorGrading.shadows.saturation", "STSS"],
		["colorGrading.shadows.luminance", "CgSL"],
		["colorGrading.midtones.hue", "CgMH"],
		["colorGrading.midtones.saturation", "CgMS"],
		["colorGrading.midtones.luminance", "CgML"],
		["colorGrading.highlights.hue", "STHH"],
		["colorGrading.highlights.saturation", "STHS"],
		["colorGrading.highlights.luminance", "CgHL"],
		["colorGrading.global.hue", "CgGH"],
		["colorGrading.global.saturation", "CgGS"],
		["colorGrading.global.luminance", "CgGL"],
		["colorGrading.blending", "CgBl"],
		["colorGrading.balance", "STB "],
		["sharpening.amount", "Shrp"],
		["sharpening.radius", "ShpR"],
		["sharpening.detail", "ShpD"],
		["sharpening.masking", "ShpM"],
		["noiseReduction.luminance", "LNR "],
		["noiseReduction.luminanceDetail", "LNRD"],
		["noiseReduction.luminanceContrast", "LNRC"],
		["noiseReduction.color", "CNR "],
		["noiseReduction.colorDetail", "CNRD"],
		["noiseReduction.colorSmoothness", "CNRS"],
		["grain.amount", "GRNA"],
		["grain.size", "GRNS"],
		["grain.roughness", "GRNF"],
		["postCropVignette.amount", "PCVA"],
		["postCropVignette.midpoint", "PCVM"],
		["postCropVignette.feather", "PCVF"],
		["postCropVignette.roundness", "PCVR"]
	], z = [
		"Crv ",
		"CrvR",
		"CrvG",
		"CrvB"
	], me = 2783;
	function he(e, t) {
		let n = {};
		for (let [t, r] of R) {
			let i = e[r];
			if (i === void 0) continue;
			if (r === "WBal") i = i.split(".")[1];
			else if (z.includes(r)) {
				let e = i;
				i = [];
				for (let t = 0; t + 1 < e.length; t += 2) i.push({
					input: e[t],
					output: e[t + 1]
				});
			}
			let a = t.split("."), o = n;
			for (let e = 0; e < a.length - 1; e++) o = o[a[e]] = o[a[e]] ?? {};
			o[a[a.length - 1]] = i;
		}
		for (let n of Object.keys(e)) n !== "_name" && n !== "_classID" && !R.some((e) => e[1] === n) && t.logMissingFeatures && t.log(`Unhandled Camera Raw Filter setting: ${n}`);
		return n;
	}
	function B(e) {
		let t = {
			_name: "",
			_classID: l.cameraRawFilterClassID
		};
		for (let [n, r] of R) {
			let i = e;
			for (let e of n.split(".")) i = i?.[e];
			i !== void 0 && (r === "WBal" ? i = `WBal.${i}` : z.includes(r) ? i = i.flatMap((e) => [Math.round(e.input), Math.round(e.output)]) : typeof i == "number" && r !== "Ex12" && r !== "ShpR" && (i = Math.round(i)), t[r] = i);
		}
		return t;
	}
	function ge(e, t) {
		let n = {
			name: e["Nm  "],
			opacity: (0, l.parsePercent)(e.blendOptions.Opct),
			blendMode: l.BlnM.decode(e.blendOptions["Md  "]),
			enabled: e.enab,
			hasOptions: e.hasoptions,
			foregroundColor: (0, l.parseColor)(e.FrgC),
			backgroundColor: (0, l.parseColor)(e.BckC)
		};
		if ("Fltr" in e && e.Fltr._classID === l.cameraRawFilterClassID) return Object.assign(Object.assign({}, n), {
			type: "camera raw",
			filter: he(e.Fltr, t)
		});
		if ("Fltr" in e) switch (e.Fltr._classID) {
			case "boxblur": return Object.assign(Object.assign({}, n), {
				type: "box blur",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "GsnB": return Object.assign(Object.assign({}, n), {
				type: "gaussian blur",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "MtnB": return Object.assign(Object.assign({}, n), {
				type: "motion blur",
				filter: {
					angle: e.Fltr.Angl,
					distance: (0, l.parseUnits)(e.Fltr.Dstn)
				}
			});
			case "RdlB": return Object.assign(Object.assign({}, n), {
				type: "radial blur",
				filter: {
					amount: e.Fltr.Amnt,
					method: l.BlrM.decode(e.Fltr.BlrM),
					quality: l.BlrQ.decode(e.Fltr.BlrQ)
				}
			});
			case "shapeBlur": return Object.assign(Object.assign({}, n), {
				type: "shape blur",
				filter: {
					radius: (0, l.parseUnits)(e.Fltr["Rds "]),
					customShape: {
						name: e.Fltr.customShape["Nm  "],
						id: e.Fltr.customShape.Idnt
					}
				}
			});
			case "SmrB": return Object.assign(Object.assign({}, n), {
				type: "smart blur",
				filter: {
					radius: e.Fltr["Rds "],
					threshold: e.Fltr.Thsh,
					quality: l.SmBQ.decode(e.Fltr.SmBQ),
					mode: l.SmBM.decode(e.Fltr.SmBM)
				}
			});
			case "surfaceBlur": return Object.assign(Object.assign({}, n), {
				type: "surface blur",
				filter: {
					radius: (0, l.parseUnits)(e.Fltr["Rds "]),
					threshold: e.Fltr.Thsh
				}
			});
			case "Dspl": return Object.assign(Object.assign({}, n), {
				type: "displace",
				filter: {
					horizontalScale: e.Fltr.HrzS,
					verticalScale: e.Fltr.VrtS,
					displacementMap: l.DspM.decode(e.Fltr.DspM),
					undefinedAreas: l.UndA.decode(e.Fltr.UndA),
					displacementFile: {
						signature: e.Fltr.DspF.sig,
						path: e.Fltr.DspF.path
					}
				}
			});
			case "Pnch": return Object.assign(Object.assign({}, n), {
				type: "pinch",
				filter: { amount: e.Fltr.Amnt }
			});
			case "Plr ": return Object.assign(Object.assign({}, n), {
				type: "polar coordinates",
				filter: { conversion: l.Cnvr.decode(e.Fltr.Cnvr) }
			});
			case "Rple": return Object.assign(Object.assign({}, n), {
				type: "ripple",
				filter: {
					amount: e.Fltr.Amnt,
					size: l.RplS.decode(e.Fltr.RplS)
				}
			});
			case "Shr ": return Object.assign(Object.assign({}, n), {
				type: "shear",
				filter: {
					shearPoints: e.Fltr.ShrP.map((e) => ({
						x: e.Hrzn,
						y: e.Vrtc
					})),
					shearStart: e.Fltr.ShrS,
					shearEnd: e.Fltr.ShrE,
					undefinedAreas: l.UndA.decode(e.Fltr.UndA)
				}
			});
			case "Sphr": return Object.assign(Object.assign({}, n), {
				type: "spherize",
				filter: {
					amount: e.Fltr.Amnt,
					mode: l.SphM.decode(e.Fltr.SphM)
				}
			});
			case "Twrl": return Object.assign(Object.assign({}, n), {
				type: "twirl",
				filter: { angle: e.Fltr.Angl }
			});
			case "Wave": return Object.assign(Object.assign({}, n), {
				type: "wave",
				filter: {
					numberOfGenerators: e.Fltr.NmbG,
					type: l.Wvtp.decode(e.Fltr.Wvtp),
					wavelength: {
						min: e.Fltr.WLMn,
						max: e.Fltr.WLMx
					},
					amplitude: {
						min: e.Fltr.AmMn,
						max: e.Fltr.AmMx
					},
					scale: {
						x: e.Fltr.SclH,
						y: e.Fltr.SclV
					},
					randomSeed: e.Fltr.RndS,
					undefinedAreas: l.UndA.decode(e.Fltr.UndA)
				}
			});
			case "ZgZg": return Object.assign(Object.assign({}, n), {
				type: "zigzag",
				filter: {
					amount: e.Fltr.Amnt,
					ridges: e.Fltr.NmbR,
					style: l.ZZTy.decode(e.Fltr.ZZTy)
				}
			});
			case "AdNs": return Object.assign(Object.assign({}, n), {
				type: "add noise",
				filter: {
					amount: (0, l.parsePercent)(e.Fltr.Nose),
					distribution: l.Dstr.decode(e.Fltr.Dstr),
					monochromatic: e.Fltr.Mnch,
					randomSeed: e.Fltr.FlRs
				}
			});
			case "DstS": return Object.assign(Object.assign({}, n), {
				type: "dust and scratches",
				filter: {
					radius: e.Fltr["Rds "],
					threshold: e.Fltr.Thsh
				}
			});
			case "Mdn ": return Object.assign(Object.assign({}, n), {
				type: "median",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "denoise": return Object.assign(Object.assign({}, n), {
				type: "reduce noise",
				filter: {
					preset: e.Fltr.preset,
					removeJpegArtifact: e.Fltr.removeJPEGArtifact,
					reduceColorNoise: (0, l.parsePercent)(e.Fltr.ClNs),
					sharpenDetails: (0, l.parsePercent)(e.Fltr.Shrp),
					channelDenoise: e.Fltr.channelDenoise.map((e) => Object.assign({
						channels: e.Chnl.map(l.Chnl.decode),
						amount: e.Amnt
					}, e.EdgF ? { preserveDetails: e.EdgF } : {}))
				}
			});
			case "ClrH": return Object.assign(Object.assign({}, n), {
				type: "color halftone",
				filter: {
					radius: e.Fltr["Rds "],
					angle1: e.Fltr.Ang1,
					angle2: e.Fltr.Ang2,
					angle3: e.Fltr.Ang3,
					angle4: e.Fltr.Ang4
				}
			});
			case "Crst": return Object.assign(Object.assign({}, n), {
				type: "crystallize",
				filter: {
					cellSize: e.Fltr.ClSz,
					randomSeed: e.Fltr.FlRs
				}
			});
			case "Mztn": return Object.assign(Object.assign({}, n), {
				type: "mezzotint",
				filter: {
					type: l.MztT.decode(e.Fltr.MztT),
					randomSeed: e.Fltr.FlRs
				}
			});
			case "Msc ": return Object.assign(Object.assign({}, n), {
				type: "mosaic",
				filter: { cellSize: (0, l.parseUnits)(e.Fltr.ClSz) }
			});
			case "Pntl": return Object.assign(Object.assign({}, n), {
				type: "pointillize",
				filter: {
					cellSize: e.Fltr.ClSz,
					randomSeed: e.Fltr.FlRs
				}
			});
			case "Clds": return Object.assign(Object.assign({}, n), {
				type: "clouds",
				filter: { randomSeed: e.Fltr.FlRs }
			});
			case "DfrC": return Object.assign(Object.assign({}, n), {
				type: "difference clouds",
				filter: { randomSeed: e.Fltr.FlRs }
			});
			case "Fbrs": return Object.assign(Object.assign({}, n), {
				type: "fibers",
				filter: {
					variance: e.Fltr.Vrnc,
					strength: e.Fltr.Strg,
					randomSeed: e.Fltr.RndS
				}
			});
			case "LnsF": return Object.assign(Object.assign({}, n), {
				type: "lens flare",
				filter: {
					brightness: e.Fltr.Brgh,
					position: {
						x: e.Fltr.FlrC.Hrzn,
						y: e.Fltr.FlrC.Vrtc
					},
					lensType: l.Lns.decode(e.Fltr["Lns "])
				}
			});
			case "smartSharpen": return Object.assign(Object.assign({}, n), {
				type: "smart sharpen",
				filter: {
					amount: (0, l.parsePercent)(e.Fltr.Amnt),
					radius: (0, l.parseUnits)(e.Fltr["Rds "]),
					threshold: e.Fltr.Thsh,
					angle: e.Fltr.Angl,
					moreAccurate: e.Fltr.moreAccurate,
					blur: l.blurType.decode(e.Fltr.blur),
					preset: e.Fltr.preset,
					shadow: {
						fadeAmount: (0, l.parsePercent)(e.Fltr.sdwM.Amnt),
						tonalWidth: (0, l.parsePercent)(e.Fltr.sdwM.Wdth),
						radius: e.Fltr.sdwM["Rds "]
					},
					highlight: {
						fadeAmount: (0, l.parsePercent)(e.Fltr.hglM.Amnt),
						tonalWidth: (0, l.parsePercent)(e.Fltr.hglM.Wdth),
						radius: e.Fltr.hglM["Rds "]
					}
				}
			});
			case "UnsM": return Object.assign(Object.assign({}, n), {
				type: "unsharp mask",
				filter: {
					amount: (0, l.parsePercent)(e.Fltr.Amnt),
					radius: (0, l.parseUnits)(e.Fltr["Rds "]),
					threshold: e.Fltr.Thsh
				}
			});
			case "Dfs ": return Object.assign(Object.assign({}, n), {
				type: "diffuse",
				filter: {
					mode: l.DfsM.decode(e.Fltr["Md  "]),
					randomSeed: e.Fltr.FlRs
				}
			});
			case "Embs": return Object.assign(Object.assign({}, n), {
				type: "emboss",
				filter: {
					angle: e.Fltr.Angl,
					height: e.Fltr.Hght,
					amount: e.Fltr.Amnt
				}
			});
			case "Extr": return Object.assign(Object.assign({}, n), {
				type: "extrude",
				filter: {
					type: l.ExtT.decode(e.Fltr.ExtT),
					size: e.Fltr.ExtS,
					depth: e.Fltr.ExtD,
					depthMode: l.ExtR.decode(e.Fltr.ExtR),
					randomSeed: e.Fltr.FlRs,
					solidFrontFaces: e.Fltr.ExtF,
					maskIncompleteBlocks: e.Fltr.ExtM
				}
			});
			case "Tls ": return Object.assign(Object.assign({}, n), {
				type: "tiles",
				filter: {
					numberOfTiles: e.Fltr.TlNm,
					maximumOffset: e.Fltr.TlOf,
					fillEmptyAreaWith: l.FlCl.decode(e.Fltr.FlCl),
					randomSeed: e.Fltr.FlRs
				}
			});
			case "TrcC": return Object.assign(Object.assign({}, n), {
				type: "trace contour",
				filter: {
					level: e.Fltr["Lvl "],
					edge: l.CntE.decode(e.Fltr["Edg "])
				}
			});
			case "Wnd ": return Object.assign(Object.assign({}, n), {
				type: "wind",
				filter: {
					method: l.WndM.decode(e.Fltr.WndM),
					direction: l.Drct.decode(e.Fltr.Drct)
				}
			});
			case "Dntr": return Object.assign(Object.assign({}, n), {
				type: "de-interlace",
				filter: {
					eliminate: l.IntE.decode(e.Fltr.IntE),
					newFieldsBy: l.IntC.decode(e.Fltr.IntC)
				}
			});
			case "Cstm": return Object.assign(Object.assign({}, n), {
				type: "custom",
				filter: {
					scale: e.Fltr["Scl "],
					offset: e.Fltr.Ofst,
					matrix: e.Fltr.Mtrx
				}
			});
			case "HghP": return Object.assign(Object.assign({}, n), {
				type: "high pass",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "Mxm ": return Object.assign(Object.assign({}, n), {
				type: "maximum",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "Mnm ": return Object.assign(Object.assign({}, n), {
				type: "minimum",
				filter: { radius: (0, l.parseUnits)(e.Fltr["Rds "]) }
			});
			case "Ofst": return Object.assign(Object.assign({}, n), {
				type: "offset",
				filter: {
					horizontal: e.Fltr.Hrzn,
					vertical: e.Fltr.Vrtc,
					undefinedAreas: l.FlMd.decode(e.Fltr["Fl  "])
				}
			});
			case "rigidTransform": return Object.assign(Object.assign({}, n), {
				type: "puppet",
				filter: {
					rigidType: e.Fltr.rigidType,
					bounds: [
						{
							x: e.Fltr.PuX0,
							y: e.Fltr.PuY0
						},
						{
							x: e.Fltr.PuX1,
							y: e.Fltr.PuY1
						},
						{
							x: e.Fltr.PuX2,
							y: e.Fltr.PuY2
						},
						{
							x: e.Fltr.PuX3,
							y: e.Fltr.PuY3
						}
					],
					puppetShapeList: (e.Fltr.puppetShapeList || []).map((e) => ({
						rigidType: e.rigidType,
						originalVertexArray: de(e.originalVertexArray),
						deformedVertexArray: de(e.deformedVertexArray),
						indexArray: Array.from(se(e.indexArray)),
						pinOffsets: le(e.pinOffsets),
						posFinalPins: le(e.posFinalPins),
						pinVertexIndices: e.pinVertexIndices,
						selectedPin: e.selectedPin,
						pinPosition: le(e.PinP),
						pinRotation: e.PnRt,
						pinOverlay: e.PnOv,
						pinDepth: e.PnDp,
						meshQuality: e.meshQuality,
						meshExpansion: e.meshExpansion,
						meshRigidity: e.meshRigidity,
						imageResolution: e.imageResolution,
						meshBoundaryPath: { pathComponents: e.meshBoundaryPath.pathComponents.map((e) => ({
							shapeOperation: e.shapeOperation.split(".")[1],
							paths: e.SbpL.map((e) => ({
								closed: e.Clsp,
								points: e["Pts "].map((e) => ({
									anchor: L(e.Anch),
									forward: L(e["Fwd "]),
									backward: L(e["Bwd "]),
									smooth: e.Smoo
								}))
							}))
						})) }
					}))
				}
			});
			case "PbPl": {
				let t = [], r = e.Fltr;
				for (let e = 0; e < 26 && r[`PN${p[e]}a`]; e++) for (let n = 0; n < 26 && r[`PN${p[e]}${p[n]}`]; n++) t.push({
					name: r[`PN${p[e]}${p[n]}`],
					value: r[`PF${p[e]}${p[n]}`]
				});
				return Object.assign(Object.assign({}, n), {
					type: "oil paint plugin",
					filter: {
						name: e.Fltr.KnNm,
						gpu: e.Fltr.GpuY,
						lighting: e.Fltr.LIWy,
						parameters: t
					}
				});
			}
			case "HsbP": return Object.assign(Object.assign({}, n), {
				type: "hsb/hsl",
				filter: {
					inputMode: l.ClrS.decode(e.Fltr.Inpt),
					rowOrder: l.ClrS.decode(e.Fltr.Otpt)
				}
			});
			case "oilPaint": return Object.assign(Object.assign({}, n), {
				type: "oil paint",
				filter: {
					lightingOn: e.Fltr.lightingOn,
					stylization: e.Fltr.stylization,
					cleanliness: e.Fltr.cleanliness,
					brushScale: e.Fltr.brushScale,
					microBrush: e.Fltr.microBrush,
					lightDirection: e.Fltr.LghD,
					specularity: e.Fltr.specularity
				}
			});
			case "LqFy": return Object.assign(Object.assign({}, n), {
				type: "liquify",
				filter: { liquifyMesh: e.Fltr.LqMe }
			});
			case "perspectiveWarpTransform": return Object.assign(Object.assign({}, n), {
				type: "perspective warp",
				filter: {
					vertices: e.Fltr.vertices.map(L),
					warpedVertices: e.Fltr.warpedVertices.map(L),
					quads: e.Fltr.quads.map((e) => e.indices)
				}
			});
			case "Crvs": return Object.assign(Object.assign({}, n), {
				type: "curves",
				filter: Object.assign(Object.assign({}, e.Fltr.presetKind === void 0 ? {} : { presetKind: l.presetKindType.decode(e.Fltr.presetKind) }), e.Fltr.Adjs ? { adjustments: e.Fltr.Adjs.map((e) => {
					let t = e.Chnl.map(l.Chnl.decode);
					if (e["Crv "]) return {
						channels: t,
						curve: e["Crv "].map((e) => {
							let t = {
								x: e.Hrzn,
								y: e.Vrtc
							};
							return e.Cnty && (t.curved = !0), t;
						})
					};
					if (e.Mpng) return {
						channels: t,
						values: e.Mpng
					};
					throw Error("Unknown curve adjustment");
				}) } : {})
			});
			case "Lvls": {
				let r = e.Fltr.Adjs, i = (e, t) => Object.keys(e).every((e) => t.indexOf(e) !== -1);
				if (!i(e.Fltr, ae) || r && !r.every((e) => i(e, oe))) {
					if (t.throwForMissingFeatures) throw Error("Unknown levels filter settings");
					t.logMissingFeatures && t.log("Skipped levels smart filter with unknown settings");
					return;
				}
				return Object.assign(Object.assign({}, n), {
					type: "levels",
					filter: Object.assign(Object.assign({}, e.Fltr.presetKind === void 0 ? {} : { presetKind: l.presetKindType.decode(e.Fltr.presetKind) }), r ? { adjustments: r.map((e) => {
						let t = { channels: e.Chnl.map(l.Chnl.decode) };
						return e.Inpt && (t.shadowInput = e.Inpt[0], t.highlightInput = e.Inpt[1]), e.Otpt && (t.shadowOutput = e.Otpt[0], t.highlightOutput = e.Otpt[1]), e["Gmm "] !== void 0 && (t.midtoneInput = e["Gmm "]), t;
					}) } : {})
				});
			}
			case "BrgC": return Object.assign(Object.assign({}, n), {
				type: "brightness/contrast",
				filter: {
					brightness: e.Fltr.Brgh,
					contrast: e.Fltr.Cntr,
					useLegacy: !!e.Fltr.useLegacy
				}
			});
			default:
				if (t.throwForMissingFeatures) throw Error(`Unknown filter classId: ${e.Fltr._classID}`);
				t.logMissingFeatures && t.log(`Unhandled smart filter: ${e.Fltr._classID} (${e["Nm  "]})`);
				return;
		}
		else switch (e.filterID) {
			case 1098281575: return Object.assign(Object.assign({}, n), { type: "average" });
			case 1114403360: return Object.assign(Object.assign({}, n), { type: "blur" });
			case 1114403405: return Object.assign(Object.assign({}, n), { type: "blur more" });
			case 1148416099: return Object.assign(Object.assign({}, n), { type: "despeckle" });
			case 1180922912: return Object.assign(Object.assign({}, n), { type: "facet" });
			case 1181902701: return Object.assign(Object.assign({}, n), { type: "fragment" });
			case 1399353968: return Object.assign(Object.assign({}, n), { type: "sharpen" });
			case 1399353925: return Object.assign(Object.assign({}, n), { type: "sharpen edges" });
			case 1399353933: return Object.assign(Object.assign({}, n), { type: "sharpen more" });
			case 1181639749: return Object.assign(Object.assign({}, n), { type: "find edges" });
			case 1399616122: return Object.assign(Object.assign({}, n), { type: "solarize" });
			case 1314149187: return Object.assign(Object.assign({}, n), { type: "ntsc colors" });
			case 1231976050: return Object.assign(Object.assign({}, n), { type: "invert" });
			default:
				if (t.throwForMissingFeatures) throw Error(`Unknown filterID: ${e.filterID}`);
				t.logMissingFeatures && t.log(`Unhandled smart filter: ${e.filterID} (${e["Nm  "]})`);
				return;
		}
	}
	function V(e, t) {
		return {
			enabled: e.enab,
			validAtPosition: e.validAtPosition,
			maskEnabled: e.filterMaskEnable,
			maskLinked: e.filterMaskLinked,
			maskExtendWithWhite: e.filterMaskExtendWithWhite,
			list: e.filterFXList.map((e) => ge(e, t)).filter((e) => !!e)
		};
	}
	function H(e) {
		return (0, l.unitsValue)(e.radius, "radius");
	}
	function U(e) {
		let t = {
			_name: "",
			_classID: "filterFX",
			"Nm  ": e.name,
			blendOptions: {
				_name: "",
				_classID: "blendOptions",
				Opct: (0, l.unitsPercentF)(e.opacity),
				"Md  ": l.BlnM.encode(e.blendMode)
			},
			enab: e.enabled,
			hasoptions: e.hasOptions,
			FrgC: (0, l.serializeColor)(e.foregroundColor),
			BckC: (0, l.serializeColor)(e.backgroundColor)
		};
		switch (e.type) {
			case "average": return Object.assign(Object.assign({}, t), { filterID: 1098281575 });
			case "blur": return Object.assign(Object.assign({}, t), { filterID: 1114403360 });
			case "blur more": return Object.assign(Object.assign({}, t), { filterID: 1114403405 });
			case "box blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Box Blur",
					_classID: "boxblur",
					"Rds ": H(e.filter)
				},
				filterID: 697
			});
			case "gaussian blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Gaussian Blur",
					_classID: "GsnB",
					"Rds ": H(e.filter)
				},
				filterID: 1198747202
			});
			case "motion blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Motion Blur",
					_classID: "MtnB",
					Angl: e.filter.angle,
					Dstn: (0, l.unitsValue)(e.filter.distance, "distance")
				},
				filterID: 1299476034
			});
			case "radial blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Radial Blur",
					_classID: "RdlB",
					Amnt: e.filter.amount,
					BlrM: l.BlrM.encode(e.filter.method),
					BlrQ: l.BlrQ.encode(e.filter.quality)
				},
				filterID: 1382313026
			});
			case "shape blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Shape Blur",
					_classID: "shapeBlur",
					"Rds ": H(e.filter),
					customShape: {
						_name: "",
						_classID: "customShape",
						"Nm  ": e.filter.customShape.name,
						Idnt: e.filter.customShape.id
					}
				},
				filterID: 702
			});
			case "smart blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Smart Blur",
					_classID: "SmrB",
					"Rds ": e.filter.radius,
					Thsh: e.filter.threshold,
					SmBQ: l.SmBQ.encode(e.filter.quality),
					SmBM: l.SmBM.encode(e.filter.mode)
				},
				filterID: 1399681602
			});
			case "surface blur": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Surface Blur",
					_classID: "surfaceBlur",
					"Rds ": H(e.filter),
					Thsh: e.filter.threshold
				},
				filterID: 701
			});
			case "displace": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Displace",
					_classID: "Dspl",
					HrzS: e.filter.horizontalScale,
					VrtS: e.filter.verticalScale,
					DspM: l.DspM.encode(e.filter.displacementMap),
					UndA: l.UndA.encode(e.filter.undefinedAreas),
					DspF: {
						sig: e.filter.displacementFile.signature,
						path: e.filter.displacementFile.path
					}
				},
				filterID: 1148416108
			});
			case "pinch": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Pinch",
					_classID: "Pnch",
					Amnt: e.filter.amount
				},
				filterID: 1349411688
			});
			case "polar coordinates": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Polar Coordinates",
					_classID: "Plr ",
					Cnvr: l.Cnvr.encode(e.filter.conversion)
				},
				filterID: 1349284384
			});
			case "ripple": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Ripple",
					_classID: "Rple",
					Amnt: e.filter.amount,
					RplS: l.RplS.encode(e.filter.size)
				},
				filterID: 1383099493
			});
			case "shear": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Shear",
					_classID: "Shr ",
					ShrP: e.filter.shearPoints.map((e) => ({
						_name: "",
						_classID: "Pnt ",
						Hrzn: e.x,
						Vrtc: e.y
					})),
					UndA: l.UndA.encode(e.filter.undefinedAreas),
					ShrS: e.filter.shearStart,
					ShrE: e.filter.shearEnd
				},
				filterID: 1399353888
			});
			case "spherize": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Spherize",
					_classID: "Sphr",
					Amnt: e.filter.amount,
					SphM: l.SphM.encode(e.filter.mode)
				},
				filterID: 1399875698
			});
			case "twirl": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Twirl",
					_classID: "Twrl",
					Angl: e.filter.angle
				},
				filterID: 1417114220
			});
			case "wave": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Wave",
					_classID: "Wave",
					Wvtp: l.Wvtp.encode(e.filter.type),
					NmbG: e.filter.numberOfGenerators,
					WLMn: e.filter.wavelength.min,
					WLMx: e.filter.wavelength.max,
					AmMn: e.filter.amplitude.min,
					AmMx: e.filter.amplitude.max,
					SclH: e.filter.scale.x,
					SclV: e.filter.scale.y,
					UndA: l.UndA.encode(e.filter.undefinedAreas),
					RndS: e.filter.randomSeed
				},
				filterID: 1466005093
			});
			case "zigzag": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "ZigZag",
					_classID: "ZgZg",
					Amnt: e.filter.amount,
					NmbR: e.filter.ridges,
					ZZTy: l.ZZTy.encode(e.filter.style)
				},
				filterID: 1516722791
			});
			case "add noise": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Add Noise",
					_classID: "AdNs",
					Dstr: l.Dstr.encode(e.filter.distribution),
					Nose: (0, l.unitsPercentF)(e.filter.amount),
					Mnch: e.filter.monochromatic,
					FlRs: e.filter.randomSeed
				},
				filterID: 1097092723
			});
			case "despeckle": return Object.assign(Object.assign({}, t), { filterID: 1148416099 });
			case "dust and scratches": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Dust & Scratches",
					_classID: "DstS",
					"Rds ": e.filter.radius,
					Thsh: e.filter.threshold
				},
				filterID: 1148417107
			});
			case "median": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Median",
					_classID: "Mdn ",
					"Rds ": H(e.filter)
				},
				filterID: 1298427424
			});
			case "reduce noise": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Reduce Noise",
					_classID: "denoise",
					ClNs: (0, l.unitsPercentF)(e.filter.reduceColorNoise),
					Shrp: (0, l.unitsPercentF)(e.filter.sharpenDetails),
					removeJPEGArtifact: e.filter.removeJpegArtifact,
					channelDenoise: e.filter.channelDenoise.map((e) => Object.assign({
						_name: "",
						_classID: "channelDenoiseParams",
						Chnl: e.channels.map((e) => l.Chnl.encode(e)),
						Amnt: e.amount
					}, e.preserveDetails ? { EdgF: e.preserveDetails } : {})),
					preset: e.filter.preset
				},
				filterID: 633
			});
			case "color halftone": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Color Halftone",
					_classID: "ClrH",
					"Rds ": e.filter.radius,
					Ang1: e.filter.angle1,
					Ang2: e.filter.angle2,
					Ang3: e.filter.angle3,
					Ang4: e.filter.angle4
				},
				filterID: 1131180616
			});
			case "crystallize": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Crystallize",
					_classID: "Crst",
					ClSz: e.filter.cellSize,
					FlRs: e.filter.randomSeed
				},
				filterID: 1131574132
			});
			case "facet": return Object.assign(Object.assign({}, t), { filterID: 1180922912 });
			case "fragment": return Object.assign(Object.assign({}, t), { filterID: 1181902701 });
			case "mezzotint": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Mezzotint",
					_classID: "Mztn",
					MztT: l.MztT.encode(e.filter.type),
					FlRs: e.filter.randomSeed
				},
				filterID: 1299870830
			});
			case "mosaic": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Mosaic",
					_classID: "Msc ",
					ClSz: (0, l.unitsValue)(e.filter.cellSize, "cellSize")
				},
				filterID: 1299407648
			});
			case "pointillize": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Pointillize",
					_classID: "Pntl",
					ClSz: e.filter.cellSize,
					FlRs: e.filter.randomSeed
				},
				filterID: 1349416044
			});
			case "clouds": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Clouds",
					_classID: "Clds",
					FlRs: e.filter.randomSeed
				},
				filterID: 1131177075
			});
			case "difference clouds": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Difference Clouds",
					_classID: "DfrC",
					FlRs: e.filter.randomSeed
				},
				filterID: 1147564611
			});
			case "fibers": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Fibers",
					_classID: "Fbrs",
					Vrnc: e.filter.variance,
					Strg: e.filter.strength,
					RndS: e.filter.randomSeed
				},
				filterID: 1180856947
			});
			case "lens flare": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Lens Flare",
					_classID: "LnsF",
					Brgh: e.filter.brightness,
					FlrC: {
						_name: "",
						_classID: "Pnt ",
						Hrzn: e.filter.position.x,
						Vrtc: e.filter.position.y
					},
					"Lns ": l.Lns.encode(e.filter.lensType)
				},
				filterID: 1282306886
			});
			case "sharpen": return Object.assign(Object.assign({}, t), { filterID: 1399353968 });
			case "sharpen edges": return Object.assign(Object.assign({}, t), { filterID: 1399353925 });
			case "sharpen more": return Object.assign(Object.assign({}, t), { filterID: 1399353933 });
			case "smart sharpen": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Smart Sharpen",
					_classID: "smartSharpen",
					Amnt: (0, l.unitsPercentF)(e.filter.amount),
					"Rds ": H(e.filter),
					Thsh: e.filter.threshold,
					Angl: e.filter.angle,
					moreAccurate: e.filter.moreAccurate,
					blur: l.blurType.encode(e.filter.blur),
					preset: e.filter.preset,
					sdwM: {
						_name: "Parameters",
						_classID: "adaptCorrectTones",
						Amnt: (0, l.unitsPercentF)(e.filter.shadow.fadeAmount),
						Wdth: (0, l.unitsPercentF)(e.filter.shadow.tonalWidth),
						"Rds ": e.filter.shadow.radius
					},
					hglM: {
						_name: "Parameters",
						_classID: "adaptCorrectTones",
						Amnt: (0, l.unitsPercentF)(e.filter.highlight.fadeAmount),
						Wdth: (0, l.unitsPercentF)(e.filter.highlight.tonalWidth),
						"Rds ": e.filter.highlight.radius
					}
				},
				filterID: 698
			});
			case "unsharp mask": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Unsharp Mask",
					_classID: "UnsM",
					Amnt: (0, l.unitsPercentF)(e.filter.amount),
					"Rds ": H(e.filter),
					Thsh: e.filter.threshold
				},
				filterID: 1433301837
			});
			case "diffuse": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Diffuse",
					_classID: "Dfs ",
					"Md  ": l.DfsM.encode(e.filter.mode),
					FlRs: e.filter.randomSeed
				},
				filterID: 1147564832
			});
			case "emboss": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Emboss",
					_classID: "Embs",
					Angl: e.filter.angle,
					Hght: e.filter.height,
					Amnt: e.filter.amount
				},
				filterID: 1164796531
			});
			case "extrude": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Extrude",
					_classID: "Extr",
					ExtS: e.filter.size,
					ExtD: e.filter.depth,
					ExtF: e.filter.solidFrontFaces,
					ExtM: e.filter.maskIncompleteBlocks,
					ExtT: l.ExtT.encode(e.filter.type),
					ExtR: l.ExtR.encode(e.filter.depthMode),
					FlRs: e.filter.randomSeed
				},
				filterID: 1165522034
			});
			case "find edges": return Object.assign(Object.assign({}, t), { filterID: 1181639749 });
			case "solarize": return Object.assign(Object.assign({}, t), { filterID: 1399616122 });
			case "tiles": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Tiles",
					_classID: "Tls ",
					TlNm: e.filter.numberOfTiles,
					TlOf: e.filter.maximumOffset,
					FlCl: l.FlCl.encode(e.filter.fillEmptyAreaWith),
					FlRs: e.filter.randomSeed
				},
				filterID: 1416393504
			});
			case "trace contour": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Trace Contour",
					_classID: "TrcC",
					"Lvl ": e.filter.level,
					"Edg ": l.CntE.encode(e.filter.edge)
				},
				filterID: 1416782659
			});
			case "wind": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Wind",
					_classID: "Wnd ",
					WndM: l.WndM.encode(e.filter.method),
					Drct: l.Drct.encode(e.filter.direction)
				},
				filterID: 1466852384
			});
			case "de-interlace": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "De-Interlace",
					_classID: "Dntr",
					IntE: l.IntE.encode(e.filter.eliminate),
					IntC: l.IntC.encode(e.filter.newFieldsBy)
				},
				filterID: 1148089458
			});
			case "ntsc colors": return Object.assign(Object.assign({}, t), { filterID: 1314149187 });
			case "invert": return Object.assign(Object.assign({}, t), { filterID: 1231976050 });
			case "custom": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Custom",
					_classID: "Cstm",
					"Scl ": e.filter.scale,
					Ofst: e.filter.offset,
					Mtrx: e.filter.matrix
				},
				filterID: 1131639917
			});
			case "high pass": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "High Pass",
					_classID: "HghP",
					"Rds ": H(e.filter)
				},
				filterID: 1214736464
			});
			case "maximum": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Maximum",
					_classID: "Mxm ",
					"Rds ": H(e.filter)
				},
				filterID: 1299737888
			});
			case "minimum": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Minimum",
					_classID: "Mnm ",
					"Rds ": H(e.filter)
				},
				filterID: 1299082528
			});
			case "offset": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Offset",
					_classID: "Ofst",
					Hrzn: e.filter.horizontal,
					Vrtc: e.filter.vertical,
					"Fl  ": l.FlMd.encode(e.filter.undefinedAreas)
				},
				filterID: 1332114292
			});
			case "puppet": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Rigid Transform",
					_classID: "rigidTransform",
					null: ["Ordn.Trgt"],
					rigidType: e.filter.rigidType,
					puppetShapeList: (e.filter.puppetShapeList || []).map((e) => ({
						_name: "",
						_classID: "puppetShape",
						rigidType: e.rigidType,
						VrsM: 1,
						VrsN: 0,
						originalVertexArray: ce(new Float32Array(ue(e.originalVertexArray))),
						deformedVertexArray: ce(new Float32Array(ue(e.deformedVertexArray))),
						indexArray: ce(new Uint32Array(e.indexArray)),
						pinOffsets: ue(e.pinOffsets),
						posFinalPins: ue(e.posFinalPins),
						pinVertexIndices: e.pinVertexIndices,
						PinP: ue(e.pinPosition),
						PnRt: e.pinRotation,
						PnOv: e.pinOverlay,
						PnDp: e.pinDepth,
						meshQuality: e.meshQuality,
						meshExpansion: e.meshExpansion,
						meshRigidity: e.meshRigidity,
						imageResolution: e.imageResolution,
						meshBoundaryPath: {
							_name: "",
							_classID: "pathClass",
							pathComponents: e.meshBoundaryPath.pathComponents.map((e) => ({
								_name: "",
								_classID: "PaCm",
								shapeOperation: `shapeOperation.${e.shapeOperation}`,
								SbpL: e.paths.map((e) => ({
									_name: "",
									_classID: "Sbpl",
									Clsp: e.closed,
									"Pts ": e.points.map((e) => ({
										_name: "",
										_classID: "Pthp",
										Anch: fe(e.anchor),
										"Fwd ": fe(e.forward),
										"Bwd ": fe(e.backward),
										Smoo: e.smooth
									}))
								}))
							}))
						},
						selectedPin: e.selectedPin
					})),
					PuX0: e.filter.bounds[0].x,
					PuX1: e.filter.bounds[1].x,
					PuX2: e.filter.bounds[2].x,
					PuX3: e.filter.bounds[3].x,
					PuY0: e.filter.bounds[0].y,
					PuY1: e.filter.bounds[1].y,
					PuY2: e.filter.bounds[2].y,
					PuY3: e.filter.bounds[3].y
				},
				filterID: 991
			});
			case "oil paint plugin": {
				let n = {};
				for (let t = 0; t < e.filter.parameters.length; t++) {
					let { name: r, value: i } = e.filter.parameters[t], a = `${p[Math.floor(t / 26)]}${p[t % 26]}`;
					n[`PN${a}`] = r, n[`PT${a}`] = 0, n[`PF${a}`] = i;
				}
				return Object.assign(Object.assign({}, t), {
					Fltr: Object.assign({
						_name: "Oil Paint Plugin",
						_classID: "PbPl",
						KnNm: e.filter.name,
						GpuY: e.filter.gpu,
						LIWy: e.filter.lighting,
						FPth: "1"
					}, n),
					filterID: 1348620396
				});
			}
			case "oil paint": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Oil Paint",
					_classID: "oilPaint",
					lightingOn: e.filter.lightingOn,
					stylization: e.filter.stylization,
					cleanliness: e.filter.cleanliness,
					brushScale: e.filter.brushScale,
					microBrush: e.filter.microBrush,
					LghD: e.filter.lightDirection,
					specularity: e.filter.specularity
				},
				filterID: 1122
			});
			case "liquify": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Liquify",
					_classID: "LqFy",
					LqMe: e.filter.liquifyMesh
				},
				filterID: 1282492025
			});
			case "perspective warp": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Perspective Warp",
					_classID: "perspectiveWarpTransform",
					vertices: e.filter.vertices.map(fe),
					warpedVertices: e.filter.warpedVertices.map(fe),
					quads: e.filter.quads.map((e) => ({
						_name: "",
						_classID: "quadIndices",
						indices: e
					}))
				},
				filterID: 442
			});
			case "curves": return Object.assign(Object.assign({}, t), {
				Fltr: Object.assign(Object.assign({
					_name: "Curves",
					_classID: "Crvs"
				}, e.filter.presetKind === void 0 ? {} : { presetKind: l.presetKindType.encode(e.filter.presetKind) }), e.filter.adjustments ? { Adjs: e.filter.adjustments.map((e) => "curve" in e ? {
					_name: "",
					_classID: "CrvA",
					Chnl: e.channels.map(l.Chnl.encode),
					"Crv ": e.curve.map((e) => Object.assign({
						_name: "",
						_classID: "Pnt ",
						Hrzn: e.x,
						Vrtc: e.y
					}, e.curved ? { Cnty: !0 } : {}))
				} : {
					_name: "",
					_classID: "CrvA",
					Chnl: e.channels.map(l.Chnl.encode),
					Mpng: e.values
				}) } : {}),
				filterID: 1131574899
			});
			case "levels": return Object.assign(Object.assign({}, t), {
				Fltr: Object.assign(Object.assign({
					_name: "Levels",
					_classID: "Lvls"
				}, e.filter.presetKind === void 0 ? {} : { presetKind: l.presetKindType.encode(e.filter.presetKind) }), e.filter.adjustments ? { Adjs: e.filter.adjustments.map((e) => {
					let t = {
						_name: "",
						_classID: "LvlA",
						Chnl: e.channels.map(l.Chnl.encode)
					};
					return (e.shadowInput !== void 0 || e.highlightInput !== void 0) && (t.Inpt = [Math.round(e.shadowInput ?? 0), Math.round(e.highlightInput ?? 255)]), (e.shadowOutput !== void 0 || e.highlightOutput !== void 0) && (t.Otpt = [Math.round(e.shadowOutput ?? 0), Math.round(e.highlightOutput ?? 255)]), e.midtoneInput !== void 0 && (t["Gmm "] = e.midtoneInput), t;
				}) } : {}),
				filterID: 1282829427
			});
			case "camera raw": return Object.assign(Object.assign({}, t), {
				Fltr: B(e.filter),
				filterID: me
			});
			case "brightness/contrast": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "Brightness/Contrast",
					_classID: "BrgC",
					Brgh: e.filter.brightness,
					Cntr: e.filter.contrast,
					useLegacy: !!e.filter.useLegacy
				},
				filterID: 1114793795
			});
			case "hsb/hsl": return Object.assign(Object.assign({}, t), {
				Fltr: {
					_name: "HSB/HSL",
					_classID: "HsbP",
					Inpt: l.ClrS.encode(e.filter.inputMode),
					Otpt: l.ClrS.encode(e.filter.rowOrder)
				},
				filterID: 1215521360
			});
			default: throw Error(`Unknown filter type: ${e.type}`);
		}
	}
	function W(e) {
		if (e.warp) return e.warp;
		if (!e.width || !e.height) throw Error("You must provide width and height of the linked image in placedLayer");
		let t = e.width, n = e.height, r = t / 3, i = t * 2 / 3, a = t, o = n / 3, s = n * 2 / 3, c = n;
		return {
			style: "custom",
			value: 0,
			perspective: 0,
			perspectiveOther: 0,
			rotate: "horizontal",
			bounds: {
				top: {
					value: 0,
					units: "Pixels"
				},
				left: {
					value: 0,
					units: "Pixels"
				},
				bottom: {
					value: n,
					units: "Pixels"
				},
				right: {
					value: t,
					units: "Pixels"
				}
			},
			uOrder: 4,
			vOrder: 4,
			customEnvelopeWarp: { meshPoints: [
				{
					x: 0,
					y: 0
				},
				{
					x: r,
					y: 0
				},
				{
					x: i,
					y: 0
				},
				{
					x: a,
					y: 0
				},
				{
					x: 0,
					y: o
				},
				{
					x: r,
					y: o
				},
				{
					x: i,
					y: o
				},
				{
					x: a,
					y: o
				},
				{
					x: 0,
					y: s
				},
				{
					x: r,
					y: s
				},
				{
					x: i,
					y: s
				},
				{
					x: a,
					y: s
				},
				{
					x: 0,
					y: c
				},
				{
					x: r,
					y: c
				},
				{
					x: i,
					y: c
				},
				{
					x: a,
					y: c
				}
			] }
		};
	}
	m("SoLd", (e) => !!e.placedLayer && !e.placedLayer.external, (e, t, n) => {
		if ((0, s.readSignature)(e) !== "soLD") throw Error("Invalid SoLd type");
		let r = (0, s.readInt32)(e);
		if (r !== 4 && r !== 5) throw Error("Invalid SoLd version");
		let i = (0, l.readVersionAndDescriptor)(e, !0);
		t.placedLayer = {
			id: i.Idnt,
			placed: i.placed,
			type: te[i.Type],
			pageNumber: i.PgNm,
			totalPages: i.totalPages,
			frameStep: (0, l.frac)(i.frameStep),
			duration: (0, l.frac)(i.duration),
			frameCount: i.frameCount,
			transform: i.Trnf,
			width: i["Sz  "].Wdth,
			height: i["Sz  "].Hght,
			resolution: (0, l.parseUnits)(i.Rslt),
			warp: ne(i.quiltWarp || i.warp)
		}, i.nonAffineTransform && i.nonAffineTransform.some((e, t) => e !== i.Trnf[t]) && (t.placedLayer.nonAffineTransform = i.nonAffineTransform), i.Crop && (t.placedLayer.crop = i.Crop), i.comp && (t.placedLayer.comp = i.comp), i.compInfo && (t.placedLayer.compInfo = {
			compID: i.compInfo.compID,
			originalCompID: i.compInfo.originalCompID
		}), i.filterFX && (t.placedLayer.filter = V(i.filterFX, e)), i.Impr && (t.placedLayer.imported = !0), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		(0, c.writeSignature)(e, "soLD"), (0, c.writeInt32)(e, 4);
		let n = t.placedLayer;
		if (!n.id || typeof n.id != "string" || !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(n.id)) throw Error("Placed layer ID must be in a GUID format (example: 20953ddb-9391-11ec-b4f1-c15674f50bc4)");
		let r = te.indexOf(n.type);
		if (r === -1) throw Error("Invalid placedLayer type");
		let i = W(n), a = i.bounds, o = n.width || (a ? a.right.value - a.left.value : 0), s = n.height || (a ? a.bottom.value - a.top.value : 0), u = Object.assign(Object.assign({
			Idnt: n.id,
			placed: n.placed ?? n.id,
			PgNm: n.pageNumber || 1,
			totalPages: n.totalPages || 1
		}, n.crop ? { Crop: n.crop } : {}), {
			frameStep: n.frameStep || {
				numerator: 0,
				denominator: 600
			},
			duration: n.duration || {
				numerator: 0,
				denominator: 600
			},
			frameCount: n.frameCount || 0,
			Annt: 16,
			Type: r,
			Trnf: n.transform,
			nonAffineTransform: n.nonAffineTransform ?? n.transform,
			warp: ie(i),
			"Sz  ": {
				_name: "",
				_classID: "Pnt ",
				Wdth: o,
				Hght: s
			},
			Rslt: n.resolution ? (0, l.unitsValue)(n.resolution, "resolution") : {
				units: "Density",
				value: 72
			}
		});
		if (n.filter && (u.filterFX = {
			_name: "",
			_classID: "filterFXStyle",
			enab: n.filter.enabled,
			validAtPosition: n.filter.validAtPosition,
			filterMaskEnable: n.filter.maskEnabled,
			filterMaskLinked: n.filter.maskLinked,
			filterMaskExtendWithWhite: n.filter.maskExtendWithWhite,
			filterFXList: n.filter.list.map((e) => U(e))
		}), n.warp && re(n.warp)) {
			let e = ie(n.warp);
			u.quiltWarp = e, u.warp = {
				warpStyle: "warpStyle.warpNone",
				warpValue: e.warpValue,
				warpPerspective: e.warpPerspective,
				warpPerspectiveOther: e.warpPerspectiveOther,
				warpRotate: e.warpRotate,
				bounds: e.bounds,
				uOrder: e.uOrder,
				vOrder: e.vOrder
			};
		} else delete u.quiltWarp;
		n.comp && (u.comp = n.comp), n.compInfo && (u.compInfo = n.compInfo), n.imported && (u.Impr = {}), (0, l.writeVersionAndDescriptor)(e, "", "null", u, u.quiltWarp ? "quiltWarp" : "warp");
	});
	var G = e.infoHandlersMap.SoLd;
	m("SoLE", (e) => !!e.placedLayer?.external, (e, t, n, r, i) => {
		G.read(e, t, n, r, i), t.placedLayer.external = !0;
	}, G.write), m("fxrp", g("referencePoint"), (e, t) => {
		t.referencePoint = {
			x: (0, s.readFloat64)(e),
			y: (0, s.readFloat64)(e)
		};
	}, (e, t) => {
		(0, c.writeFloat64)(e, t.referencePoint.x), (0, c.writeFloat64)(e, t.referencePoint.y);
	});
	function _e(e, t) {
		m(e, () => !1, (e, n, r, i, a) => {
			if (!e.layersInGlobalInfo && (i.bitsPerChannel === t || !i.children?.length)) {
				let t = i.children;
				i.children = [];
				try {
					(0, s.readLayerInfo)(e, i, a);
				} catch (e) {
					throw i.children = t, e;
				}
				e.layersInGlobalInfo = !0;
			}
			(0, s.skipBytes)(e, r());
		}, () => {});
	}
	_e("Lr16", 16), _e("Lr32", 32), _e("Layr", void 0);
	for (let e of [
		"Mtrn",
		"Mt16",
		"Mt32"
	]) m(e, () => !1, (e, t, n) => {
		e.globalAlpha = !0, (0, s.skipBytes)(e, n());
	}, () => {});
	m("LMsk", g("userMask"), (e, t) => {
		if (t.userMask = {
			colorSpace: (0, s.readColor)(e),
			opacity: (0, s.readUint16)(e) / 100
		}, (0, s.readUint8)(e) !== 128) throw Error("Invalid flag value");
		(0, s.skipBytes)(e, 1);
	}, (e, t) => {
		let n = t.userMask;
		(0, c.writeColor)(e, n.colorSpace), (0, c.writeUint16)(e, Math.round((0, o.clamp)(n.opacity, 0, 1) * 100)), (0, c.writeUint8)(e, 128), (0, c.writeZeros)(e, 1);
	}), m("Patt", (e) => !!(e.patterns && e.patterns.length > 0), (e, t, n) => {
		for (; n() > 0;) {
			let n = (0, s.readPatternSafe)(e);
			n && (t.patterns === void 0 && (t.patterns = []), t.patterns.push(n));
		}
	}, (e, t, n, r) => {
		let i = t.patterns || [];
		for (let t of i) (0, c.writePattern)(e, t);
	}), h("Pat2", "Patt"), h("Pat3", "Patt"), o.MOCK_HANDLERS && m("CAI ", (e) => e._CAI_ !== void 0, (e, t, n) => {
		t._CAI_ = (0, s.readBytes)(e, n());
	}, (e, t) => {
		(0, c.writeBytes)(e, t._CAI_);
	}), o.MOCK_HANDLERS && m("OCIO", (e) => e._OCIO !== void 0, (e, t, n) => {
		t._OCIO = (0, s.readBytes)(e, n());
	}, (e, t) => {
		(0, c.writeBytes)(e, t._OCIO);
	}), o.MOCK_HANDLERS && m("GenI", (e) => e._GenI !== void 0, (e, t, n) => {
		t._GenI = (0, s.readBytes)(e, n());
	}, (e, t) => {
		(0, c.writeBytes)(e, t._GenI);
	});
	function K(e) {
		return {
			top: (0, s.readInt32)(e),
			left: (0, s.readInt32)(e),
			bottom: (0, s.readInt32)(e),
			right: (0, s.readInt32)(e)
		};
	}
	function q(e, t) {
		(0, c.writeInt32)(e, t.top), (0, c.writeInt32)(e, t.left), (0, c.writeInt32)(e, t.bottom), (0, c.writeInt32)(e, t.right);
	}
	m("Anno", (e) => e.annotations !== void 0, (e, t, n) => {
		let r = (0, s.readUint16)(e), i = (0, s.readUint16)(e);
		if (r !== 2 || i !== 1) throw Error("Invalid Anno version");
		let a = (0, s.readUint32)(e), o = [];
		for (let t = 0; t < a; t++) {
			let t = e.offset, n = (0, s.readUint32)(e), r = (0, s.readSignature)(e), i = !!(0, s.readUint8)(e);
			(0, s.readUint8)(e), (0, s.readUint16)(e);
			let a = K(e), c = K(e), l = (0, s.readColor)(e), u = (0, s.readPascalString)(e, 2), d = (0, s.readPascalString)(e, 2), f = (0, s.readPascalString)(e, 2);
			(0, s.readUint32)(e), (0, s.readSignature)(e);
			let p = (0, s.readUint32)(e), m;
			if (r === "txtA") {
				let t = e.offset;
				p >= 2 && (0, s.readUint16)(e) === 65279 ? m = (0, s.readUnicodeStringWithLength)(e, Math.floor((p - 2) / 2)) : (e.offset = t, m = (0, s.readAsciiString)(e, p)), m = m.replace(/\r/g, "\n");
			} else if (r === "sndA") m = (0, s.readBytes)(e, p);
			else throw Error("Unknown annotation type");
			o.push({
				type: r === "txtA" ? "text" : "sound",
				open: i,
				iconLocation: a,
				popupLocation: c,
				color: l,
				author: u,
				name: d,
				date: f,
				data: m
			}), n >= e.offset - t && (e.offset = t + n);
		}
		t.annotations = o, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.annotations;
		(0, c.writeUint16)(e, 2), (0, c.writeUint16)(e, 1), (0, c.writeUint32)(e, n.length);
		for (let t of n) {
			let n = t.type === "sound";
			if (n && !(t.data instanceof Uint8Array)) throw Error("Sound annotation data should be Uint8Array");
			if (!n && typeof t.data != "string") throw Error("Text annotation data should be string");
			let r = e.offset;
			(0, c.writeUint32)(e, 0), (0, c.writeSignature)(e, n ? "sndA" : "txtA"), (0, c.writeUint8)(e, +!!t.open), (0, c.writeUint8)(e, 28), (0, c.writeUint16)(e, 1), q(e, t.iconLocation), q(e, t.popupLocation), (0, c.writeColor)(e, t.color), (0, c.writePascalString)(e, t.author || "", 2), (0, c.writePascalString)(e, t.name || "", 2), (0, c.writePascalString)(e, t.date || "", 2);
			let i = e.offset;
			(0, c.writeUint32)(e, 0), (0, c.writeSignature)(e, n ? "sndM" : "txtC"), (0, c.writeUint32)(e, 0);
			let a = e.offset;
			if (n) (0, c.writeBytes)(e, t.data);
			else {
				(0, c.writeUint16)(e, 65279);
				let n = t.data.replace(/\n/g, "\r");
				for (let t = 0; t < n.length; t++) (0, c.writeUint16)(e, n.charCodeAt(t));
			}
			e.view.setUint32(r, e.offset - r, !1), e.view.setUint32(i, e.offset - i, !1), e.view.setUint32(a - 4, e.offset - a, !1);
		}
	});
	function ve(e) {
		let t = (0, s.readSignature)(e);
		return /^[\0 ]*$/.test(t) ? "" : t.trim();
	}
	function ye(e) {
		m(e, (t) => {
			let n = t;
			return !(!n.linkedFiles || !n.linkedFiles.length || e === "lnkE" && !n.linkedFiles.some((e) => e.linkedFile));
		}, (t, n, r, i) => {
			let a = n;
			for (a.linkedFiles = a.linkedFiles || []; r() > 8;) {
				let n = _(t), i = t.offset, o = (0, s.readSignature)(t), c = (0, s.readInt32)(t), u = (0, s.readPascalString)(t, 1), d = (0, s.readUnicodeString)(t), f = ve(t), p = ve(t), m = _(t), h = (0, s.readUint8)(t) ? (0, l.readVersionAndDescriptor)(t) : void 0, g = o === "liFE" ? (0, l.readVersionAndDescriptor)(t) : void 0, v = {
					id: u,
					name: d
				};
				if (f && (v.type = f), p && (v.creator = p), h && (v.descriptor = { compInfo: {
					compID: h.compInfo.compID,
					originalCompID: h.compInfo.originalCompID
				} }), o === "liFE" && c > 3) {
					let e = (0, s.readInt32)(t), n = (0, s.readUint8)(t), r = (0, s.readUint8)(t), i = (0, s.readUint8)(t), a = (0, s.readUint8)(t), o = (0, s.readFloat64)(t), c = Math.floor(o), l = (o - c) * 1e3;
					try {
						v.time = new Date(Date.UTC(e, n, r, i, a, c, l)).toISOString();
					} catch {
						v.time = (/* @__PURE__ */ new Date(0)).toISOString();
					}
				}
				let y = o === "liFE" ? _(t) : 0;
				if (o === "liFD" && m > r()) throw Error("Invalid linked file data size");
				if (o === "liFA" && (0, s.skipBytes)(t, 8), o === "liFD" && (v.data = (0, s.readBytes)(t, m)), c >= 5 && (v.childDocumentID = (0, s.readUnicodeString)(t)), c >= 6 && (v.assetModTime = (0, s.readFloat64)(t)), c >= 7 && (v.assetLockedState = (0, s.readUint8)(t)), o === "liFE" && c === 2) {
					if (y > r()) throw Error("Invalid linked file size");
					v.data = (0, s.readBytes)(t, y);
				}
				for (t.skipLinkedFilesData && (v.data = void 0), e === "lnkE" && (v.linkedFile = {
					fileSize: y,
					name: g?.["Nm  "] || "",
					fullPath: g?.fullPath || "",
					originalPath: g?.originalPath || "",
					relativePath: g?.relPath || ""
				}, g?.alis !== void 0 && (v.linkedFile.alias = g.alis)), a.linkedFiles.push(v); n % 4;) n++;
				t.offset = i + n;
			}
			(0, s.skipBytes)(t, r());
		}, (t, n) => {
			let r = n;
			for (let n of r.linkedFiles) {
				if (e === "lnkE" != !!n.linkedFile) continue;
				let r = e === "lnkE", i = 2;
				n.assetLockedState == null ? n.assetModTime == null ? n.childDocumentID == null ? r && !n.data && (i = 4) : i = 5 : i = 6 : i = 7, (0, c.writeUint64)(t, 0);
				let a = t.offset;
				if ((0, c.writeSignature)(t, r ? "liFE" : n.data ? "liFD" : "liFA"), (0, c.writeInt32)(t, i), !n.id || typeof n.id != "string" || !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(n.id)) throw Error("Linked file ID must be in a GUID format (example: 20953ddb-9391-11ec-b4f1-c15674f50bc4)");
				if ((0, c.writePascalString)(t, n.id, 1), (0, c.writeUnicodeStringWithPadding)(t, n.name || ""), (0, c.writeSignature)(t, n.type ? `${n.type}    `.substring(0, 4) : "    "), (0, c.writeSignature)(t, n.creator ? `${n.creator}    `.substring(0, 4) : "\0\0\0\0"), (0, c.writeUint64)(t, !r && n.data ? n.data.byteLength : 0), n.descriptor && n.descriptor.compInfo) {
					let e = { compInfo: {
						compID: n.descriptor.compInfo.compID,
						originalCompID: n.descriptor.compInfo.originalCompID
					} };
					(0, c.writeUint8)(t, 1), (0, l.writeVersionAndDescriptor)(t, "", "null", e);
				} else (0, c.writeUint8)(t, 0);
				if (r) {
					let e = Object.assign(Object.assign({
						descVersion: 2,
						"Nm  ": n.linkedFile?.name ?? "",
						fullPath: n.linkedFile?.fullPath ?? ""
					}, n.linkedFile?.alias === void 0 ? {} : { alis: n.linkedFile.alias }), {
						originalPath: n.linkedFile?.originalPath ?? "",
						relPath: n.linkedFile?.relativePath ?? ""
					});
					(0, l.writeVersionAndDescriptor)(t, "", "ExternalFileLink", e);
				}
				if (r && i > 3) {
					let e = n.time ? new Date(n.time) : /* @__PURE__ */ new Date();
					(0, c.writeInt32)(t, e.getUTCFullYear()), (0, c.writeUint8)(t, e.getUTCMonth()), (0, c.writeUint8)(t, e.getUTCDate()), (0, c.writeUint8)(t, e.getUTCHours()), (0, c.writeUint8)(t, e.getUTCMinutes()), (0, c.writeFloat64)(t, e.getUTCSeconds() + e.getUTCMilliseconds() / 1e3);
				}
				r ? (0, c.writeUint64)(t, (i === 2 ? n.data?.byteLength : n.linkedFile?.fileSize) || 0) : n.data ? (0, c.writeBytes)(t, n.data) : (0, c.writeZeros)(t, 8), i >= 5 && (0, c.writeUnicodeStringWithPadding)(t, n.childDocumentID || ""), i >= 6 && (0, c.writeFloat64)(t, n.assetModTime || 0), i >= 7 && (0, c.writeUint8)(t, n.assetLockedState || 0), r && i === 2 && n.data && (0, c.writeBytes)(t, n.data);
				let o = t.offset - a;
				for (t.view.setUint32(a - 4, o, !1); o % 4;) o++, (0, c.writeUint8)(t, 0);
			}
		});
	}
	ye("lnk2"), ye("lnkE"), h("lnkD", "lnk2"), h("lnk3", "lnk2"), m("pths", (e) => e.imageResources?.savedPaths !== void 0, (e, t, n, r) => {
		if (!n()) return;
		if (e.imageResourcesWhitelistSet && !e.imageResourcesWhitelistSet.has("savedPaths")) {
			(0, s.skipBytes)(e, n());
			return;
		}
		let i = (0, l.readVersionAndDescriptor)(e, !0), a = r.imageResources ??= {}, o = a.savedPaths ??= [];
		for (let e = 0; e < i.pathList.length && e < o.length; e++) {
			let { pathUnicodeName: t, pathSymmetryClass: n } = i.pathList[e], r = o[e];
			a.clippingPath && a.clippingPath.name === r.name && (a.clippingPath.name = t), r.name = t, n && (r.symmetryMode = n.pathSymmetryMode.split(".")[1]);
		}
		(0, s.skipBytes)(e, n());
	}, (e, t, n) => {
		let r = { pathList: n.imageResources.savedPaths.map((e) => Object.assign({
			_name: "",
			_classID: "pathInfoClass",
			pathUnicodeName: e.name
		}, e.symmetryMode ? { pathSymmetryClass: {
			_name: "",
			_classID: "pathSymmetryClass",
			pathSymmetryMode: `pathSymmetryModeEnum.${e.symmetryMode}`
		} } : {})) };
		(0, l.writeVersionAndDescriptor)(e, "", "pathsDataClass", r);
	}), m("lyvr", g("version"), (e, t) => t.version = (0, s.readUint32)(e), (e, t) => (0, c.writeUint32)(e, t.version)), m("lfxs", (e) => e.effects !== void 0 && Fe(e), (e, t, n) => {
		if ((0, s.readUint32)(e) !== 0) throw Error("Invalid lfxs version");
		let r = (0, l.readVersionAndDescriptor)(e);
		t.effects = (0, l.parseEffects)(r, e), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = (0, l.serializeEffects)(t.effects, e, !0);
		(0, c.writeUint32)(e, 0), (0, l.writeVersionAndDescriptor)(e, "", "null", n);
	});
	function J(e) {
		return (t) => !!t.adjustment && t.adjustment.type === e;
	}
	m("brit", J("brightness/contrast"), (e, t, n) => {
		t.adjustment ||= {
			type: "brightness/contrast",
			brightness: (0, s.readInt16)(e),
			contrast: (0, s.readInt16)(e),
			meanValue: (0, s.readInt16)(e),
			labColorOnly: !!(0, s.readUint8)(e),
			useLegacy: !0
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeInt16)(e, n.brightness || 0), (0, c.writeInt16)(e, n.contrast || 0), (0, c.writeInt16)(e, n.meanValue ?? 127), (0, c.writeUint8)(e, +!!n.labColorOnly), (0, c.writeZeros)(e, 1);
	});
	function be(e) {
		return {
			shadowInput: (0, s.readInt16)(e),
			highlightInput: (0, s.readInt16)(e),
			shadowOutput: (0, s.readInt16)(e),
			highlightOutput: (0, s.readInt16)(e),
			midtoneInput: (0, s.readInt16)(e) / 100
		};
	}
	var Y = {
		shadowInput: 0,
		highlightInput: 255,
		shadowOutput: 0,
		highlightOutput: 255,
		midtoneInput: 1
	};
	function X(e) {
		return e.shadowInput === 0 && e.highlightInput === 255 && e.shadowOutput === 0 && e.highlightOutput === 255 && e.midtoneInput === 1;
	}
	function xe(e, t) {
		(0, c.writeInt16)(e, t.shadowInput), (0, c.writeInt16)(e, t.highlightInput), (0, c.writeInt16)(e, t.shadowOutput), (0, c.writeInt16)(e, t.highlightOutput), (0, c.writeInt16)(e, Math.round(t.midtoneInput * 100));
	}
	m("levl", J("levels"), (e, t, n) => {
		if ((0, s.readUint16)(e) !== 2) throw Error("Invalid levl version");
		let r = [];
		for (let t = 0; t < 29 && n() >= 10; t++) r.push(be(e));
		if (n() >= 8) {
			let t = (0, s.readSignature)(e), i;
			if (t === "ls\0") i = (0, s.readUint16)(e);
			else {
				if (t !== "Lvls") throw Error("Invalid levl signature");
				if ((0, s.readUint16)(e) !== 3) throw Error("Invalid levl version");
				i = (0, s.readUint16)(e);
			}
			for (; r.length < i && n() >= 10;) r.push(be(e));
		}
		for (; r.length && X(r[r.length - 1]);) r.pop();
		t.adjustment = Object.assign(Object.assign({}, t.adjustment), {
			type: "levels",
			channels: r
		}), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment.channels || [];
		(0, c.writeUint16)(e, 2);
		for (let t = 0; t < 29; t++) xe(e, n[t] || Y);
		(0, c.writeSignature)(e, "Lvls"), (0, c.writeUint16)(e, 3), (0, c.writeUint16)(e, 62);
		for (let t = 29; t < 62; t++) xe(e, n[t] || Y);
	});
	function Se(e) {
		let t = (0, s.readUint16)(e), n = [];
		for (let r = 0; r < t; r++) {
			let t = (0, s.readInt16)(e), r = (0, s.readInt16)(e);
			n.push({
				input: r,
				output: t
			});
		}
		return n;
	}
	function Ce(e, t) {
		(0, c.writeUint16)(e, t.length);
		for (let n of t) (0, c.writeUint16)(e, n.output), (0, c.writeUint16)(e, n.input);
	}
	m("curv", J("curves"), (e, t, n) => {
		let r = !!(0, s.readUint8)(e), i = (0, s.readUint16)(e);
		if (i !== 1 && i !== 4) throw Error("Invalid curv version");
		let a = (0, s.readUint32)(e), o = [], c = () => r ? Array.from((0, s.readBytes)(e, 256)) : Se(e);
		if (i === 1) {
			for (let e = 0; e < 32; e++) if (a & 1 << e) {
				for (; o.length < e;) o.push([]);
				o.push(c());
			}
		} else {
			if (a > 64) throw Error("Invalid curv channel count");
			for (let e = 0; e < a; e++) o.push(c());
		}
		if (i === 1 && n() >= 10 && (0, s.readSignature)(e) === "Crv ") {
			(0, s.readUint16)(e);
			let t = (0, s.readUint32)(e);
			for (let r = 0; r < t && n() >= 2; r++) {
				let t = (0, s.readUint16)(e), n = c();
				for (; o.length < t;) o.push([]);
				o[t] = n;
			}
		}
		t.adjustment = Object.assign(Object.assign(Object.assign({}, t.adjustment), { type: "curves" }), r ? { values: o } : { channels: o }), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment, r = !!n.values, i = (r ? n.values : n.channels) || [], a = [], s = 0;
		for (let e = 0; e < i.length; e++) i[e]?.length && (e < 32 && (s |= 1 << e), a.push(e));
		let l = (t) => {
			if (r) for (let n = 0; n < 256; n++) (0, c.writeUint8)(e, (0, o.clamp)(Math.round(t[n] ?? n), 0, 255));
			else Ce(e, t);
		};
		(0, c.writeUint8)(e, +!!r), (0, c.writeUint16)(e, 1), (0, c.writeUint32)(e, s >>> 0);
		for (let e of a) e < 32 && l(i[e]);
		(0, c.writeSignature)(e, "Crv "), (0, c.writeUint16)(e, 4), (0, c.writeUint32)(e, a.length);
		for (let t of a) (0, c.writeUint16)(e, t), l(i[t]);
	}), m("expA", J("exposure"), (e, t, n) => {
		if ((0, s.readUint16)(e) !== 1) throw Error("Invalid expA version");
		t.adjustment = Object.assign(Object.assign({}, t.adjustment), {
			type: "exposure",
			exposure: (0, s.readFloat32)(e),
			offset: (0, s.readFloat32)(e),
			gamma: (0, s.readFloat32)(e)
		}), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, 1), (0, c.writeFloat32)(e, n.exposure), (0, c.writeFloat32)(e, n.offset), (0, c.writeFloat32)(e, n.gamma), (0, c.writeZeros)(e, 2);
	}), m("vibA", J("vibrance"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.adjustment = { type: "vibrance" }, r.vibrance !== void 0 && (t.adjustment.vibrance = r.vibrance), r.Strt !== void 0 && (t.adjustment.saturation = r.Strt), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment, r = {};
		n.vibrance !== void 0 && (r.vibrance = n.vibrance), n.saturation !== void 0 && (r.Strt = n.saturation), (0, l.writeVersionAndDescriptor)(e, "", "null", r);
	});
	function we(e) {
		return {
			a: (0, s.readInt16)(e),
			b: (0, s.readInt16)(e),
			c: (0, s.readInt16)(e),
			d: (0, s.readInt16)(e),
			hue: (0, s.readInt16)(e),
			saturation: (0, s.readInt16)(e),
			lightness: (0, s.readInt16)(e)
		};
	}
	function Te(e, t) {
		let n = t || {};
		(0, c.writeInt16)(e, n.a || 0), (0, c.writeInt16)(e, n.b || 0), (0, c.writeInt16)(e, n.c || 0), (0, c.writeInt16)(e, n.d || 0), (0, c.writeInt16)(e, n.hue || 0), (0, c.writeInt16)(e, n.saturation || 0), (0, c.writeInt16)(e, n.lightness || 0);
	}
	m("hue2", J("hue/saturation"), (e, t, n) => {
		if ((0, s.readUint16)(e) !== 2) throw Error("Invalid hue2 version");
		let r = !!(0, s.readUint8)(e);
		(0, s.skipBytes)(e, 1);
		let i = (0, s.readInt16)(e), a = (0, s.readInt16)(e), o = (0, s.readInt16)(e);
		t.adjustment = Object.assign(Object.assign({}, t.adjustment), {
			type: "hue/saturation",
			colorize: r,
			colorization: {
				hue: i < 0 ? i + 360 : i,
				saturation: a,
				lightness: o
			},
			master: {
				hue: (0, s.readInt16)(e),
				saturation: (0, s.readInt16)(e),
				lightness: (0, s.readInt16)(e)
			},
			reds: we(e),
			yellows: we(e),
			greens: we(e),
			cyans: we(e),
			blues: we(e),
			magentas: we(e)
		}), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, 2), (0, c.writeUint8)(e, +!!n.colorize), (0, c.writeUint8)(e, 0);
		let r = Math.round(n.colorization?.hue ?? 0);
		(0, c.writeInt16)(e, r > 180 ? r - 360 : r), (0, c.writeInt16)(e, Math.round(n.colorization?.saturation ?? 0)), (0, c.writeInt16)(e, Math.round(n.colorization?.lightness ?? 0)), (0, c.writeInt16)(e, Math.round(n.master?.hue ?? 0)), (0, c.writeInt16)(e, Math.round(n.master?.saturation ?? 0)), (0, c.writeInt16)(e, Math.round(n.master?.lightness ?? 0)), Te(e, n.reds), Te(e, n.yellows), Te(e, n.greens), Te(e, n.cyans), Te(e, n.blues), Te(e, n.magentas);
	});
	function Z(e) {
		return {
			cyanRed: (0, s.readInt16)(e),
			magentaGreen: (0, s.readInt16)(e),
			yellowBlue: (0, s.readInt16)(e)
		};
	}
	function Ee(e, t) {
		(0, c.writeInt16)(e, t.cyanRed || 0), (0, c.writeInt16)(e, t.magentaGreen || 0), (0, c.writeInt16)(e, t.yellowBlue || 0);
	}
	m("blnc", J("color balance"), (e, t, n) => {
		t.adjustment = {
			type: "color balance",
			shadows: Z(e),
			midtones: Z(e),
			highlights: Z(e),
			preserveLuminosity: !!(0, s.readUint8)(e)
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		Ee(e, n.shadows || {}), Ee(e, n.midtones || {}), Ee(e, n.highlights || {}), (0, c.writeUint8)(e, +!!n.preserveLuminosity), (0, c.writeZeros)(e, 1);
	}), m("blwh", J("black & white"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		t.adjustment = {
			type: "black & white",
			reds: r["Rd  "],
			yellows: r.Yllw,
			greens: r["Grn "],
			cyans: r["Cyn "],
			blues: r["Bl  "],
			magentas: r.Mgnt,
			useTint: !!r.useTint,
			presetKind: r.bwPresetKind,
			presetFileName: r.blackAndWhitePresetFileName
		}, r.tintColor !== void 0 && (t.adjustment.tintColor = (0, l.parseColor)(r.tintColor)), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment, r = {
			"Rd  ": n.reds || 0,
			Yllw: n.yellows || 0,
			"Grn ": n.greens || 0,
			"Cyn ": n.cyans || 0,
			"Bl  ": n.blues || 0,
			Mgnt: n.magentas || 0,
			useTint: !!n.useTint,
			tintColor: (0, l.serializeColor)(n.tintColor),
			bwPresetKind: n.presetKind || 0,
			blackAndWhitePresetFileName: n.presetFileName || ""
		};
		(0, l.writeVersionAndDescriptor)(e, "", "null", r);
	}), m("phfl", J("photo filter"), (e, t, n) => {
		let r = (0, s.readUint16)(e);
		if (r !== 2 && r !== 3) throw Error("Invalid phfl version");
		let i;
		if (r === 2) i = (0, s.readColor)(e);
		else {
			let t = (0, s.readInt32)(e) / 32768, n = (0, s.readInt32)(e) / 32768, r = (0, s.readInt32)(e) / 32768;
			if (!(t >= 0 && n >= 0 && r >= 0 && t <= 2 && n <= 2 && r <= 2)) throw Error("Invalid phfl XYZ color");
			let a = (e) => e > 216 / 24389 ? Math.cbrt(e) : (24389 / 27 * e + 16) / 116;
			i = {
				l: Math.max(0, 116 * a(n) - 16) / 100,
				a: (0, o.normalizeLabAB)(500 * (a(t) - a(n))),
				b: (0, o.normalizeLabAB)(200 * (a(n) - a(r)))
			};
		}
		t.adjustment = {
			type: "photo filter",
			color: i,
			density: (0, s.readUint32)(e) / 100,
			preserveLuminosity: !!(0, s.readUint8)(e)
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, 2), (0, c.writeColor)(e, n.color || {
			l: 0,
			a: 0,
			b: 0
		}), (0, c.writeUint32)(e, Math.round(Math.max(0, n.density || 0) * 100)), (0, c.writeUint8)(e, +!!n.preserveLuminosity), (0, c.writeZeros)(e, 3);
	});
	function Q(e) {
		let t = (0, s.readInt16)(e), n = (0, s.readInt16)(e), r = (0, s.readInt16)(e);
		return (0, s.skipBytes)(e, 2), {
			red: t,
			green: n,
			blue: r,
			constant: (0, s.readInt16)(e)
		};
	}
	function De(e, t) {
		let n = t || {};
		(0, c.writeInt16)(e, n.red), (0, c.writeInt16)(e, n.green), (0, c.writeInt16)(e, n.blue), (0, c.writeZeros)(e, 2), (0, c.writeInt16)(e, n.constant);
	}
	m("mixr", J("channel mixer"), (e, t, n) => {
		if ((0, s.readUint16)(e) !== 1) throw Error("Invalid mixr version");
		let r = t.adjustment = Object.assign(Object.assign({}, t.adjustment), {
			type: "channel mixer",
			monochrome: !!(0, s.readUint16)(e)
		});
		r.monochrome || (r.red = Q(e), r.green = Q(e), r.blue = Q(e)), r.gray = Q(e), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, 1), (0, c.writeUint16)(e, +!!n.monochrome), n.monochrome ? (De(e, n.gray), (0, c.writeZeros)(e, 30)) : (De(e, n.red), De(e, n.green), De(e, n.blue), De(e, n.gray));
	});
	var Oe = (0, o.createEnum)("colorLookupType", "3dlut", {
		"3dlut": "3DLUT",
		abstractProfile: "abstractProfile",
		deviceLinkProfile: "deviceLinkProfile"
	}), ke = (0, o.createEnum)("LUTFormatType", "look", {
		look: "LUTFormatLOOK",
		cube: "LUTFormatCUBE",
		"3dl": "LUTFormat3DL"
	}), Ae = (0, o.createEnum)("colorLookupOrder", "rgb", {
		rgb: "rgbOrder",
		bgr: "bgrOrder"
	});
	m("clrL", J("color lookup"), (e, t, n) => {
		if ((0, s.readUint16)(e) !== 1) throw Error("Invalid clrL version");
		let r = (0, l.readVersionAndDescriptor)(e);
		t.adjustment = { type: "color lookup" };
		let i = t.adjustment;
		r.lookupType !== void 0 && (i.lookupType = Oe.decode(r.lookupType)), r["Nm  "] !== void 0 && (i.name = r["Nm  "]), r.Dthr !== void 0 && (i.dither = r.Dthr), r.profile !== void 0 && (i.profile = r.profile), r.LUTFormat !== void 0 && (i.lutFormat = ke.decode(r.LUTFormat)), r.dataOrder !== void 0 && (i.dataOrder = Ae.decode(r.dataOrder)), r.tableOrder !== void 0 && (i.tableOrder = Ae.decode(r.tableOrder)), r.LUT3DFileData !== void 0 && (i.lut3DFileData = r.LUT3DFileData), r.LUT3DFileName !== void 0 && (i.lut3DFileName = r.LUT3DFileName), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment, r = {};
		n.lookupType !== void 0 && (r.lookupType = Oe.encode(n.lookupType)), n.name !== void 0 && (r["Nm  "] = n.name), n.dither !== void 0 && (r.Dthr = n.dither), n.profile !== void 0 && (r.profile = n.profile), n.lutFormat !== void 0 && (r.LUTFormat = ke.encode(n.lutFormat)), n.dataOrder !== void 0 && (r.dataOrder = Ae.encode(n.dataOrder)), n.tableOrder !== void 0 && (r.tableOrder = Ae.encode(n.tableOrder)), n.lut3DFileData !== void 0 && (r.LUT3DFileData = n.lut3DFileData), n.lut3DFileName !== void 0 && (r.LUT3DFileName = n.lut3DFileName), (0, c.writeUint16)(e, 1), (0, l.writeVersionAndDescriptor)(e, "", "null", r);
	}), m("nvrt", J("invert"), (e, t, n) => {
		t.adjustment = { type: "invert" }, (0, s.skipBytes)(e, n());
	}, () => {}), m("post", J("posterize"), (e, t, n) => {
		t.adjustment = {
			type: "posterize",
			levels: (0, s.readUint16)(e)
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, n.levels ?? 4), (0, c.writeZeros)(e, 2);
	}), m("thrs", J("threshold"), (e, t, n) => {
		t.adjustment = {
			type: "threshold",
			level: (0, s.readUint16)(e)
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, n.level ?? 128), (0, c.writeZeros)(e, 2);
	});
	var je = [
		"",
		"",
		"",
		"rgb",
		"hsb",
		"",
		"lab"
	];
	m("grdm", J("gradient map"), (e, t, n) => {
		let r = (0, s.readUint16)(e);
		if (r !== 1 && r !== 3) throw Error("Invalid grdm version");
		let i = {
			type: "gradient map",
			gradientType: "solid"
		};
		i.reverse = !!(0, s.readUint8)(e), i.dither = !!(0, s.readUint8)(e);
		let a = !!(0, s.readUint8)(e);
		if (e.offset--, a) {
			let t = (0, s.readSignature)(e);
			i.method = l.gradientInterpolationMethodType.decode(`gradientInterpolationMethodType.${t}`);
		}
		i.name = (0, s.readUnicodeString)(e), i.colorStops = [], i.opacityStops = [];
		let o = (0, s.readUint16)(e);
		for (let t = 0; t < o; t++) i.colorStops.push({
			location: (0, s.readUint32)(e),
			midpoint: (0, s.readUint32)(e) / 100,
			color: (0, s.readColor)(e)
		}), (0, s.skipBytes)(e, 2);
		let c = (0, s.readUint16)(e);
		for (let t = 0; t < c; t++) i.opacityStops.push({
			location: (0, s.readUint32)(e),
			midpoint: (0, s.readUint32)(e) / 100,
			opacity: (0, s.readUint16)(e) / 255
		});
		if ((0, s.readUint16)(e) !== 2) throw Error("Invalid grdm expansion count");
		if (i.smoothness = (0, s.readUint16)(e) / 4096, (0, s.readUint16)(e) !== 32) throw Error("Invalid grdm length");
		i.gradientType = (0, s.readUint16)(e) ? "noise" : "solid", i.randomSeed = (0, s.readUint32)(e), i.addTransparency = !!(0, s.readUint16)(e), i.restrictColors = !!(0, s.readUint16)(e), i.roughness = (0, s.readUint32)(e) / 4096, i.colorModel = je[(0, s.readUint16)(e)] || "rgb", i.min = [
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768
		], i.max = [
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768,
			(0, s.readUint16)(e) / 32768
		], (0, s.skipBytes)(e, n());
		for (let e of i.colorStops) e.location /= 4096;
		for (let e of i.opacityStops) e.location /= 4096;
		t.adjustment = i;
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, n.method === void 0 ? 1 : 3), (0, c.writeUint8)(e, +!!n.reverse), (0, c.writeUint8)(e, +!!n.dither), n.method !== void 0 && (0, c.writeSignature)(e, l.gradientInterpolationMethodType.encode(n.method).split(".")[1]), (0, c.writeUnicodeStringWithPadding)(e, n.name || ""), (0, c.writeUint16)(e, n.colorStops && n.colorStops.length || 0);
		let r = Math.round((0, o.clamp)(n.smoothness ?? 1, 0, 1) * 4096);
		for (let t of n.colorStops || []) (0, c.writeUint32)(e, Math.round((0, o.clamp)(t.location, 0, 1) * 4096)), (0, c.writeUint32)(e, Math.round(t.midpoint * 100)), (0, c.writeColor)(e, t.color), (0, c.writeZeros)(e, 2);
		(0, c.writeUint16)(e, n.opacityStops && n.opacityStops.length || 0);
		for (let t of n.opacityStops || []) (0, c.writeUint32)(e, Math.round((0, o.clamp)(t.location, 0, 1) * 4096)), (0, c.writeUint32)(e, Math.round(t.midpoint * 100)), (0, c.writeUint16)(e, Math.round((0, o.clamp)(t.opacity, 0, 1) * 255));
		(0, c.writeUint16)(e, 2), (0, c.writeUint16)(e, r), (0, c.writeUint16)(e, 32), (0, c.writeUint16)(e, +(n.gradientType === "noise")), (0, c.writeUint32)(e, n.randomSeed || 0), (0, c.writeUint16)(e, +!!n.addTransparency), (0, c.writeUint16)(e, +!!n.restrictColors), (0, c.writeUint32)(e, Math.round((n.roughness ?? 1) * 4096));
		let i = je.indexOf(n.colorModel ?? "rgb");
		(0, c.writeUint16)(e, i === -1 ? 3 : i);
		for (let t = 0; t < 4; t++) (0, c.writeUint16)(e, Math.round((n.min && n.min[t] || 0) * 32768));
		for (let t = 0; t < 4; t++) (0, c.writeUint16)(e, Math.round((n.max && n.max[t] || 0) * 32768));
		(0, c.writeZeros)(e, 4);
	});
	function Me(e) {
		return {
			c: (0, s.readInt16)(e),
			m: (0, s.readInt16)(e),
			y: (0, s.readInt16)(e),
			k: (0, s.readInt16)(e)
		};
	}
	function Ne(e, t) {
		let n = t || {};
		(0, c.writeInt16)(e, n.c), (0, c.writeInt16)(e, n.m), (0, c.writeInt16)(e, n.y), (0, c.writeInt16)(e, n.k);
	}
	m("selc", J("selective color"), (e, t) => {
		if ((0, s.readUint16)(e) !== 1) throw Error("Invalid selc version");
		let n = (0, s.readUint16)(e) ? "absolute" : "relative";
		(0, s.skipBytes)(e, 8), t.adjustment = {
			type: "selective color",
			mode: n,
			reds: Me(e),
			yellows: Me(e),
			greens: Me(e),
			cyans: Me(e),
			blues: Me(e),
			magentas: Me(e),
			whites: Me(e),
			neutrals: Me(e),
			blacks: Me(e)
		};
	}, (e, t) => {
		let n = t.adjustment;
		(0, c.writeUint16)(e, 1), (0, c.writeUint16)(e, +(n.mode === "absolute")), (0, c.writeZeros)(e, 8), Ne(e, n.reds), Ne(e, n.yellows), Ne(e, n.greens), Ne(e, n.cyans), Ne(e, n.blues), Ne(e, n.magentas), Ne(e, n.whites), Ne(e, n.neutrals), Ne(e, n.blacks);
	}), m("CgEd", (e) => {
		let t = e.adjustment;
		return t ? t.type === "brightness/contrast" && !t.useLegacy || (t.type === "levels" || t.type === "curves" || t.type === "exposure" || t.type === "channel mixer" || t.type === "hue/saturation") && t.presetFileName !== void 0 : !1;
	}, (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		if (r.Vrsn !== 1) throw Error("Invalid CgEd version");
		t.adjustment = "presetFileName" in r ? Object.assign(Object.assign({}, t.adjustment), {
			presetKind: r.presetKind,
			presetFileName: r.presetFileName
		}) : "curvesPresetFileName" in r ? Object.assign(Object.assign({}, t.adjustment), {
			presetKind: r.curvesPresetKind,
			presetFileName: r.curvesPresetFileName
		}) : "mixerPresetFileName" in r ? Object.assign(Object.assign({}, t.adjustment), {
			presetKind: r.mixerPresetKind,
			presetFileName: r.mixerPresetFileName
		}) : {
			type: "brightness/contrast",
			brightness: r.Brgh,
			contrast: r.Cntr,
			meanValue: r.means,
			useLegacy: !!r.useLegacy,
			labColorOnly: !!r["Lab "],
			auto: !!r.Auto
		}, (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.adjustment;
		if (n.type === "levels" || n.type === "exposure" || n.type === "hue/saturation") {
			let t = {
				Vrsn: 1,
				presetKind: n.presetKind ?? 1,
				presetFileName: n.presetFileName || ""
			};
			(0, l.writeVersionAndDescriptor)(e, "", "null", t);
		} else if (n.type === "curves") {
			let t = {
				Vrsn: 1,
				curvesPresetKind: n.presetKind ?? 1,
				curvesPresetFileName: n.presetFileName || ""
			};
			(0, l.writeVersionAndDescriptor)(e, "", "null", t);
		} else if (n.type === "channel mixer") {
			let t = {
				Vrsn: 1,
				mixerPresetKind: n.presetKind ?? 1,
				mixerPresetFileName: n.presetFileName || ""
			};
			(0, l.writeVersionAndDescriptor)(e, "", "null", t);
		} else if (n.type === "brightness/contrast") {
			let t = {
				Vrsn: 1,
				Brgh: n.brightness || 0,
				Cntr: n.contrast || 0,
				means: n.meanValue ?? 127,
				"Lab ": !!n.labColorOnly,
				useLegacy: !!n.useLegacy,
				Auto: !!n.auto
			};
			(0, l.writeVersionAndDescriptor)(e, "", "null", t);
		} else throw Error("Unhandled CgEd case");
	});
	function Pe(e) {
		let t = [];
		function n(e) {
			if (e.children) for (let r of e.children) r.text?.index !== void 0 && (t[r.text.index] = r), n(r);
		}
		return n(e), t;
	}
	m("Txt2", g("engineData"), (e, t, n, r) => {
		let a = (0, s.readBytes)(e, n());
		t.engineData = (0, i.fromByteArray)(a);
		let o = Pe(r), c = (0, u.parseEngineData)(a, e), l = (0, f.decodeEngineData2)(c).ResourceDict.TextFrameSet;
		if (l) for (let e = 0; e < l.length; e++) {
			let t = o[e];
			l[e].path && t?.text && (t.text.textPath = l[e].path);
		}
	}, (e, t) => {
		let n = (0, i.toByteArray)(t.engineData);
		(0, c.writeBytes)(e, n);
	}), m("FEid", g("filterEffectsMasks"), (e, t, n, r) => {
		let i = (0, s.readInt32)(e);
		if (i < 1 || i > 3) throw Error(`Invalid filterEffects version ${i}`);
		for (t.filterEffectsMasks = []; n() > 8;) {
			if ((0, s.readUint32)(e)) throw Error("filterEffects: 64 bit length is not supported");
			let i = (0, s.readUint32)(e), a = e.offset + i, o = (0, s.readPascalString)(e, 1), c = (0, s.readInt32)(e);
			if (c !== 1) throw Error(`Invalid filterEffect version ${c}`);
			if ((0, s.readUint32)(e)) throw Error("filterEffect: 64 bit length is not supported");
			(0, s.readUint32)(e);
			let l = (0, s.readInt32)(e), u = (0, s.readInt32)(e), d = (0, s.readInt32)(e), f = (0, s.readInt32)(e), p = (0, s.readInt32)(e), m = (0, s.readInt32)(e), h = [];
			for (let t = 0; t < m + 2; t++) if ((0, s.readInt32)(e)) {
				if ((0, s.readUint32)(e)) throw Error("filterEffect: 64 bit length is not supported");
				let t = (0, s.readUint32)(e);
				if (!t) throw Error("filterEffect: Empty channel");
				let r = (0, s.readUint16)(e);
				if (t - 2 > n()) throw Error("filterEffect: Invalid channel length");
				let i = (0, s.readBytes)(e, t - 2);
				h.push({
					compressionMode: r,
					data: i
				});
			} else h.push(void 0);
			if (t.filterEffectsMasks.push({
				id: o,
				top: l,
				left: u,
				bottom: d,
				right: f,
				depth: p,
				colorMode: r.colorMode,
				channels: h
			}), e.offset < a && (0, s.readUint8)(e)) {
				let r = (0, s.readInt32)(e), i = (0, s.readInt32)(e), a = (0, s.readInt32)(e), o = (0, s.readInt32)(e);
				if ((0, s.readUint32)(e)) throw Error("filterEffect: 64 bit length is not supported");
				let c = (0, s.readUint32)(e), l = (0, s.readUint16)(e);
				if (c - 2 > n()) throw Error("filterEffect: Invalid extra channel length");
				let u = (0, s.readBytes)(e, c - 2);
				t.filterEffectsMasks[t.filterEffectsMasks.length - 1].extra = {
					top: r,
					left: i,
					bottom: a,
					right: o,
					compressionMode: l,
					data: u
				};
			}
			e.offset = a;
			let g = i;
			for (; g % 4;) e.offset++, g++;
		}
	}, (e, t) => {
		(0, c.writeInt32)(e, 3);
		for (let n of t.filterEffectsMasks) {
			(0, c.writeUint32)(e, 0), (0, c.writeUint32)(e, 0);
			let t = e.offset;
			(0, c.writePascalString)(e, n.id, 1), (0, c.writeInt32)(e, 1), (0, c.writeUint32)(e, 0), (0, c.writeUint32)(e, 0);
			let r = e.offset;
			(0, c.writeInt32)(e, n.top), (0, c.writeInt32)(e, n.left), (0, c.writeInt32)(e, n.bottom), (0, c.writeInt32)(e, n.right), (0, c.writeInt32)(e, n.depth);
			let i = Math.max(0, n.channels.length - 2);
			(0, c.writeInt32)(e, i);
			for (let t = 0; t < i + 2; t++) {
				let r = n.channels[t];
				(0, c.writeInt32)(e, +!!r), r && ((0, c.writeUint32)(e, 0), (0, c.writeUint32)(e, r.data.length + 2), (0, c.writeUint16)(e, r.compressionMode), (0, c.writeBytes)(e, r.data));
			}
			e.view.setUint32(r - 4, e.offset - r, !1);
			let a = n.extra;
			a && ((0, c.writeUint8)(e, 1), (0, c.writeInt32)(e, a.top), (0, c.writeInt32)(e, a.left), (0, c.writeInt32)(e, a.bottom), (0, c.writeInt32)(e, a.right), (0, c.writeUint32)(e, 0), (0, c.writeUint32)(e, a.data.byteLength + 2), (0, c.writeUint16)(e, a.compressionMode), (0, c.writeBytes)(e, a.data));
			let o = e.offset - t;
			for (e.view.setUint32(t - 4, o, !1); o % 4;) (0, c.writeZeros)(e, 1), o++;
		}
	}), h("FXid", "FEid"), h("FELS", "FEid"), h("hue ", "hue2"), h("plLd", "PlLd"), h("abdd", "artb"), m("FMsk", g("filterMask"), (e, t) => {
		t.filterMask = {
			colorSpace: (0, s.readColor)(e),
			opacity: (0, s.readUint16)(e) / 100
		};
	}, (e, t) => {
		(0, c.writeColor)(e, t.filterMask.colorSpace), (0, c.writeUint16)(e, Math.round((0, o.clamp)(t.filterMask.opacity ?? 1, 0, 1) * 100));
	}), m("artd", (e) => e.artboards !== void 0, (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e), i = t.artboards = { count: r["Cnt "] };
		r.autoExpandOffset && (i.autoExpandOffset = {
			horizontal: r.autoExpandOffset.Hrzn,
			vertical: r.autoExpandOffset.Vrtc
		}), r.origin && (i.origin = {
			horizontal: r.origin.Hrzn,
			vertical: r.origin.Vrtc
		}), r.autoExpandEnabled !== void 0 && (i.autoExpandEnabled = r.autoExpandEnabled), r.autoNestEnabled !== void 0 && (i.autoNestEnabled = r.autoNestEnabled), r.autoPositionEnabled !== void 0 && (i.autoPositionEnabled = r.autoPositionEnabled), i.shrinkwrapOnSaveEnabled = !!r.shrinkwrapOnSaveEnabled, r.docDefaultNewArtboardBackgroundColor && (i.docDefaultNewArtboardBackgroundColor = (0, l.parseColor)(r.docDefaultNewArtboardBackgroundColor)), r.docDefaultNewArtboardBackgroundType !== void 0 && (i.docDefaultNewArtboardBackgroundType = r.docDefaultNewArtboardBackgroundType), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.artboards, r = {
			"Cnt ": n.count,
			autoExpandOffset: n.autoExpandOffset ? {
				Hrzn: n.autoExpandOffset.horizontal,
				Vrtc: n.autoExpandOffset.vertical
			} : {
				Hrzn: 0,
				Vrtc: 0
			},
			origin: n.origin ? {
				Hrzn: n.origin.horizontal,
				Vrtc: n.origin.vertical
			} : {
				Hrzn: 0,
				Vrtc: 0
			},
			autoExpandEnabled: n.autoExpandEnabled ?? !0,
			autoNestEnabled: n.autoNestEnabled ?? !0,
			autoPositionEnabled: n.autoPositionEnabled ?? !0,
			shrinkwrapOnSaveEnabled: n.shrinkwrapOnSaveEnabled ?? !0,
			docDefaultNewArtboardBackgroundColor: (0, l.serializeColor)(n.docDefaultNewArtboardBackgroundColor),
			docDefaultNewArtboardBackgroundType: n.docDefaultNewArtboardBackgroundType ?? 1
		};
		(0, l.writeVersionAndDescriptor)(e, "", "null", r, "artd");
	});
	function Fe(e) {
		return !!e.children;
	}
	function Ie(e) {
		return Object.keys(e).map((t) => e[t]).some((e) => Array.isArray(e) && e.length > 1);
	}
	m("lfx2", (e) => e.effects !== void 0 && !Fe(e) && !Ie(e.effects), (e, t, n) => {
		if ((0, s.readUint32)(e) !== 0) throw Error("Invalid lfx2 version");
		let r = (0, l.readVersionAndDescriptor)(e);
		t.effects = (0, l.parseEffects)(r, e), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = (0, l.serializeEffects)(t.effects, e, !0);
		(0, c.writeUint32)(e, 0), (0, l.writeVersionAndDescriptor)(e, "", "null", n);
	}), m("cinf", g("compositorUsed"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		function i(e) {
			return e.split(".")[1];
		}
		t.compositorUsed = {
			description: r.description,
			reason: r.reason,
			engine: i(r.Engn)
		}, r.Vrsn && (t.compositorUsed.version = r.Vrsn), r.psVersion && (t.compositorUsed.photoshopVersion = r.psVersion), r.enableCompCore && (t.compositorUsed.enableCompCore = i(r.enableCompCore)), r.enableCompCoreGPU && (t.compositorUsed.enableCompCoreGPU = i(r.enableCompCoreGPU)), r.enableCompCoreThreads && (t.compositorUsed.enableCompCoreThreads = i(r.enableCompCoreThreads)), r.compCoreSupport && (t.compositorUsed.compCoreSupport = i(r.compCoreSupport)), r.compCoreGPUSupport && (t.compositorUsed.compCoreGPUSupport = i(r.compCoreGPUSupport)), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.compositorUsed, r = { Vrsn: n.version || {
			major: 1,
			minor: 0,
			fix: 0
		} };
		n.photoshopVersion && (r.psVersion = n.photoshopVersion), r.description = n.description, r.reason = n.reason, r.Engn = `Engn.${n.engine}`, n.enableCompCore && (r.enableCompCore = `enable.${n.enableCompCore}`), n.enableCompCoreGPU && (r.enableCompCoreGPU = `enable.${n.enableCompCoreGPU}`), n.enableCompCoreThreads && (r.enableCompCoreThreads = `enable.${n.enableCompCoreThreads}`), n.compCoreSupport && (r.compCoreSupport = `reason.${n.compCoreSupport}`), n.compCoreGPUSupport && (r.compCoreGPUSupport = `reason.${n.compCoreGPUSupport}`), (0, l.writeVersionAndDescriptor)(e, "", "null", r);
	}), m("extn", (e) => e.generatorSettings !== void 0 && j(e), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		r.generatorSettings && (t.generatorSettings = k(r.generatorSettings)), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		(0, l.writeVersionAndDescriptor)(e, "", "null", A(t.generatorSettings));
	}), m("extd", () => !1, (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e);
		r.generatorSettings && t.generatorSettings === void 0 && (t.generatorSettings = k(r.generatorSettings)), (0, s.skipBytes)(e, n());
	}, () => {}), m("frgb", g("framedGroup"), (e, t, n) => {
		let r = (0, l.readVersionAndDescriptor)(e), i = r.framedGroupRect;
		t.framedGroup = {
			rect: {
				top: i["Top "],
				left: i.Left,
				bottom: i.Btom,
				right: i.Rght
			},
			type: r.framedGroupType
		}, r.LockPPI !== void 0 && (t.framedGroup.lockPPI = r.LockPPI), r.PreferredResolution !== void 0 && (t.framedGroup.preferredResolution = r.PreferredResolution), r.SavedIteratedName !== void 0 && (t.framedGroup.savedIteratedName = r.SavedIteratedName), (0, s.skipBytes)(e, n());
	}, (e, t) => {
		let n = t.framedGroup, r = n.rect, i = {
			framedGroupRect: {
				_name: "",
				_classID: "classFloatRect",
				"Top ": r.top,
				Left: r.left,
				Btom: r.bottom,
				Rght: r.right
			},
			framedGroupType: n.type
		};
		n.lockPPI !== void 0 && (i.LockPPI = n.lockPPI), n.preferredResolution !== void 0 && (i.PreferredResolution = n.preferredResolution), n.savedIteratedName !== void 0 && (i.SavedIteratedName = n.savedIteratedName), (0, l.writeVersionAndDescriptor)(e, "", "framedGroup", i);
	}), m("anFX", g("animationEffects"), (e, t, n) => {
		t.animationEffects = (0, s.readBytes)(e, n());
	}, (e, t) => {
		(0, c.writeBytes)(e, t.animationEffects);
	}), m("PxSD", g("pixelSourceData"), (e, t, n) => {
		for (t.pixelSourceData = []; n() >= 8;) {
			let r = _(e);
			if (r > n()) throw Error("Invalid PxSD data length");
			t.pixelSourceData.push((0, s.readBytes)(e, r));
		}
		(0, s.skipBytes)(e, n());
	}, (e, t) => {
		for (let n of t.pixelSourceData) (0, c.writeUint32)(e, 0), (0, c.writeUint32)(e, n.byteLength), (0, c.writeBytes)(e, n);
	}), m("iOpa", g("fillOpacity"), (e, t) => {
		t.fillOpacity = (0, s.readUint8)(e) / 255, (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, Math.round((0, o.clamp)(t.fillOpacity, 0, 1) * 255)), (0, c.writeZeros)(e, 3);
	}), m("brst", g("channelBlendingRestrictions"), (e, t, n) => {
		for (t.channelBlendingRestrictions = []; n() >= 4;) t.channelBlendingRestrictions.push((0, s.readInt32)(e));
	}, (e, t) => {
		for (let n of t.channelBlendingRestrictions) (0, c.writeInt32)(e, n);
	}), m("tsly", g("transparencyShapesLayer"), (e, t) => {
		t.transparencyShapesLayer = !!(0, s.readUint8)(e), (0, s.skipBytes)(e, 3);
	}, (e, t) => {
		(0, c.writeUint8)(e, +!!t.transparencyShapesLayer), (0, c.writeZeros)(e, 3);
	});
})), ct = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createWriter = o, e.getWriterBuffer = s, e.getWriterBufferNoCopy = c, e.writeUint8 = l, e.writeInt16 = u, e.writeUint16 = d, e.writeUint16LE = f, e.writeInt32 = p, e.writeInt32LE = m, e.writeUint32 = h, e.writeFloat32 = g, e.writeFloat64 = _, e.writeFixedPoint32 = v, e.writeFixedPointPath32 = y, e.writeBytes = b, e.writeZeros = x, e.writeSignature = S, e.writeAsciiString = C, e.writePascalString = w, e.writeUnicodeStringWithoutLength = T, e.writeUnicodeStringWithoutLengthLE = E, e.writeUnicodeString = D, e.writeUnicodeStringWithPadding = O, e.getRLEChannelBound = k, e.writeUint64 = j, e.writeSection = M, e.writePsd = re, e.writeColor = Y, e.writePattern = X;
	var t = Ze(), n = Ye(), r = st(), i = tt(), a = nt();
	function o(e = 4096) {
		let t = new ArrayBuffer(e);
		return {
			buffer: t,
			view: new DataView(t),
			offset: 0,
			tempBuffer: void 0,
			log: console.log
		};
	}
	function s(e) {
		return e.buffer.slice(0, e.offset);
	}
	function c(e) {
		return new Uint8Array(e.buffer, 0, e.offset);
	}
	function l(e, t) {
		let n = H(e, 1);
		e.view.setUint8(n, t);
	}
	function u(e, t) {
		let n = H(e, 2);
		e.view.setInt16(n, t, !1);
	}
	function d(e, t) {
		let n = H(e, 2);
		e.view.setUint16(n, t, !1);
	}
	function f(e, t) {
		let n = H(e, 2);
		e.view.setUint16(n, t, !0);
	}
	function p(e, t) {
		let n = H(e, 4);
		e.view.setInt32(n, t, !1);
	}
	function m(e, t) {
		let n = H(e, 4);
		e.view.setInt32(n, t, !0);
	}
	function h(e, t) {
		let n = H(e, 4);
		e.view.setUint32(n, t, !1);
	}
	function g(e, t) {
		let n = H(e, 4);
		e.view.setFloat32(n, t, !1);
	}
	function _(e, t) {
		let n = H(e, 8);
		e.view.setFloat64(n, t, !1);
	}
	function v(e, t) {
		p(e, t * 65536);
	}
	function y(e, t) {
		p(e, t * (1 << 24));
	}
	function b(e, t) {
		t && (V(e, e.offset + t.length), new Uint8Array(e.buffer).set(t, e.offset), e.offset += t.length);
	}
	function x(e, t) {
		for (let n = 0; n < t; n++) l(e, 0);
	}
	function S(e, t) {
		if (t.length !== 4) throw Error(`Invalid signature: '${t}'`);
		for (let n = 0; n < 4; n++) l(e, t.charCodeAt(n));
	}
	function C(e, t) {
		for (let n = 0; n < t.length; n++) l(e, t.charCodeAt(n));
	}
	function w(e, t, n) {
		let r = t.length;
		if (r > 255) throw Error("String too long");
		l(e, r);
		for (let n = 0; n < r; n++) {
			let r = t.charCodeAt(n);
			l(e, r < 128 ? r : 63);
		}
		for (; ++r % n;) l(e, 0);
	}
	function T(e, t) {
		for (let n = 0; n < t.length; n++) d(e, t.charCodeAt(n));
	}
	function E(e, t) {
		for (let n = 0; n < t.length; n++) f(e, t.charCodeAt(n));
	}
	function D(e, t) {
		h(e, t.length), T(e, t);
	}
	function O(e, t) {
		h(e, t.length + 1);
		for (let n = 0; n < t.length; n++) d(e, t.charCodeAt(n));
		d(e, 0);
	}
	function k(e, t, n) {
		return t * ((n ? 4 : 2) + e + Math.ceil(e / 128));
	}
	function A(e = [], t) {
		let n = 0;
		for (let r of e) {
			for (let e of [
				r,
				r.mask,
				r.realMask
			]) if (e) {
				let { width: r, height: i } = K(e);
				n = Math.max(n, k(r, i, t));
			}
			r.children && (n = Math.max(n, A(r.children, t)));
		}
		return n;
	}
	function j(e, t) {
		h(e, Math.floor(t / 4294967296)), h(e, t >>> 0);
	}
	function M(e, t, n, r = !1, i = !1) {
		let a = e.offset;
		i && h(e, 0), h(e, 0);
		let o = e.offset;
		n();
		let s = e.offset - o, c = s;
		for (; c % t;) l(e, 0), c++;
		if (r && (s = c), i) e.view.setUint32(a, Math.floor(s / 4294967296), !1), e.view.setUint32(a + 4, s >>> 0, !1);
		else {
			if (s > 4294967295) throw Error("Section too large, use PSB format instead");
			e.view.setUint32(a, s, !1);
		}
	}
	function N(e, t) {
		let n = e && e.data.BYTES_PER_ELEMENT;
		if (n !== void 0 && n !== 1 && n !== 2 && !(e.data instanceof Float32Array)) throw Error(`${t} has incorrect bitDepth (only Uint8Array, Uint8ClampedArray, Uint16Array and Float32Array data is supported for writing)`);
	}
	var ee = {
		0: [1],
		1: [
			8,
			16,
			32
		],
		2: [8],
		3: [
			8,
			16,
			32
		],
		4: [8, 16]
	}, P = {
		0: "Bitmap",
		1: "Grayscale",
		2: "Indexed",
		3: "RGB",
		4: "CMYK",
		7: "Multichannel",
		8: "Duotone",
		9: "Lab"
	};
	function F(e) {
		return e === 3 ? 3 : e === 4 ? 4 : 1;
	}
	var te = [
		104,
		100,
		114,
		116,
		0,
		0,
		0,
		3,
		62,
		107,
		133,
		31,
		0,
		0,
		0,
		2,
		0,
		0,
		0,
		7,
		0,
		76,
		0,
		105,
		0,
		110,
		0,
		101,
		0,
		97,
		0,
		114,
		0,
		0,
		0,
		2,
		0,
		2,
		0,
		0,
		0,
		0,
		0,
		255,
		0,
		255,
		1,
		1,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		65,
		128,
		0,
		0,
		0,
		0,
		0,
		1,
		0,
		0,
		0,
		0,
		63,
		128,
		0,
		0,
		104,
		100,
		114,
		97,
		0,
		0,
		0,
		6,
		0,
		0,
		0,
		0,
		65,
		160,
		0,
		0,
		65,
		240,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		63,
		128,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0
	];
	function ne(e) {
		var t;
		(t = e.children) == null || t.forEach(ne), N(e.imageData, "imageData"), "mask" in e && N(e.mask?.imageData, "mask imageData"), "realMask" in e && N(e.realMask?.imageData, "realMask imageData");
	}
	function re(e, n, r = {}) {
		if (!(+n.width > 0 && +n.height > 0)) throw Error("Invalid document size");
		if ((n.width > 3e4 || n.height > 3e4) && !r.psb) throw Error("Document size is too large (max is 30000x30000, use PSB format instead)");
		let o = n.colorMode ?? 3, s = n.bitsPerChannel ?? (o === 0 ? 1 : 8), c = ee[o];
		if (!c) throw Error(`${P[o] ?? o} color mode is not supported for writing`);
		if (c.indexOf(s) === -1) throw Error(`bitsPerChannel ${s} is not supported for writing in ${P[o]} color mode`);
		let u = o !== 0 && o !== 2;
		if (!u && n.children?.length) throw Error(`Layers are not supported in ${P[o]} color mode`);
		if (o === 2 && !n.palette) throw Error("Missing color palette for Indexed color mode");
		r.log && (e.log = r.log), r.logMissingFeatures && (e.logMissingFeatures = !0);
		let f = [];
		B(f, n.children), !f.length && u && f.push({}), ne(n);
		let p = Object.assign({}, n.imageResources), m = Object.assign(Object.assign({}, r), {
			layerIds: /* @__PURE__ */ new Set(),
			layerToId: /* @__PURE__ */ new Map(),
			colorMode: o,
			bitsPerChannel: s
		}), g = s === 16 || s === 32;
		m.generateThumbnail && (p.thumbnail = U(n));
		let _ = n.imageData;
		if (!_ && n.canvas && (_ = n.canvas.getContext("2d").getImageData(0, 0, n.canvas.width, n.canvas.height)), !_ && n.rawCompositeData && (_ = (0, a.getCompositeImageData)(n)), _ && (n.width !== _.width || n.height !== _.height)) throw Error("Document canvas must have the same size as document");
		let v = !!_ && u && (0, t.hasAlpha)(_);
		if (e.tempBuffer = new Uint8Array(A(n.children, !!r.psb)), S(e, "8BPS"), d(e, r.psb ? 2 : 1), x(e, 6), d(e, F(o) + +!!v), h(e, n.height), h(e, n.width), d(e, s), d(e, o), M(e, 1, () => {
			if (o === 2) {
				let t = n.palette;
				for (let n = 0; n < 256; n++) l(e, t[n]?.r ?? 0);
				for (let n = 0; n < 256; n++) l(e, t[n]?.g ?? 0);
				for (let n = 0; n < 256; n++) l(e, t[n]?.b ?? 0);
			} else s === 32 && b(e, new Uint8Array(te));
		}), p.layersGroup = f.map((e) => e.linkGroup || 0), p.layerGroupsEnabledId = f.map((e) => e.linkGroupEnabled == 0 ? 0 : 1), M(e, 1, () => {
			for (let t of i.resourceHandlers) {
				let r = t.has(p), i = r === !1 ? 0 : r === !0 ? 1 : r;
				for (let r = 0; r < i; r++) {
					let i = t.keyCount > 1 ? t.key + r : t.key, a = t.name ? t.name(p, r) : "";
					S(e, "8BIM"), d(e, i), w(e, a, 2), M(e, 2, () => t.write(e, p, r, n));
				}
			}
		}), M(e, 2, () => {
			g || !u ? M(e, 4, () => {}, !0, m.psb) : de(e, f, n, v, m), me(e, n.globalLayerMaskInfo), g && (v && ie(e, s === 16 ? "Mt16" : "Mt32", !!m.psb, () => {}), ie(e, s === 16 ? "Lr16" : "Lr32", !!m.psb, () => {
				L(e, f, n, v, m);
			})), he(e, n, n, m);
		}, void 0, !!m.psb), e.tempBuffer = void 0, o === 3 && s === 8 && (!_ || ae(_))) {
			d(e, 1);
			let i = v ? [
				0,
				1,
				2,
				3
			] : [
				0,
				1,
				2
			], a = ue(_, n.width, n.height, v), o = i.length * k(a.width, a.height, !!r.psb);
			V(e, e.offset + o);
			let s = new Uint8Array(e.buffer, e.offset, o);
			e.offset += (0, t.writeDataRLE)(s, a, i, !!r.psb).length;
		} else se(e, n, _, o, s, v, !!r.psb);
	}
	function ie(e, t, n, r) {
		S(e, n ? "8B64" : "8BIM"), S(e, t), M(e, 4, r, !1, n);
	}
	function ae(e) {
		return e.data.BYTES_PER_ELEMENT === 1;
	}
	function oe(e, n, r, i) {
		let { data: a, width: o, height: s } = e, c = o * s, l = a instanceof Float32Array, u = l ? 1 : a instanceof Uint16Array ? 65535 : 255, d = r === 32, f = d ? 1 : r === 16 ? 65535 : 255, p = F(n), m = () => d ? new Float32Array(c) : r === 16 ? new Uint16Array(c) : new Uint8Array(c), h = [];
		for (let e = 0; e < p; e++) h.push(m());
		let g = m(), _ = (e) => l ? (0, t.clamp)(e, 0, 1) ** (1 / 2.2) : e / u, v = (e) => d ? e ** 2.2 : Math.round((0, t.clamp)(e, 0, 1) * f), y = l === d && u === f, b = (e) => y ? d ? e : Math.round(e) : v(_(e)), x = (e) => y ? e : d ? e / u : Math.round((0, t.clamp)(e / u, 0, 1) * f), S = [
			0,
			0,
			0,
			0
		];
		for (let e = 0, r = 0; e < c; e++, r += 4) {
			let o = a[r + 3], s = x(o);
			g[e] = s;
			let c = i && o !== u && o > 0 ? (0, t.clamp)(o / u, 0, 1) : 1;
			if (n === 4) {
				(0, t.rgbToCmykValues)(_(a[r]), _(a[r + 1]), _(a[r + 2]), S);
				for (let n = 0; n < 4; n++) h[n][e] = Math.round((1 - (0, t.clamp)(S[n] * c, 0, 1)) * f);
			} else for (let t = 0; t < p; t++) {
				let i;
				if (n === 3) i = b(a[r + t]);
				else {
					let e = a[r], t = a[r + 1], n = a[r + 2];
					i = b(e === t && t === n ? e : .299 * e + .587 * t + .114 * n);
				}
				c !== 1 && (i = d ? i * c + 1 - c : Math.round(i * c + f * (1 - c))), h[t][e] = i;
			}
		}
		return {
			colors: h,
			alpha: g
		};
	}
	function I(e, r, i, a) {
		return e instanceof Uint8Array ? a.compress ? {
			data: (0, n.deflate)(e),
			compression: 2
		} : {
			data: (0, t.writeDataRLEBytes)(e, r, i, !!a.psb),
			compression: 1
		} : {
			data: (0, t.writeDataZipWithPrediction)(e, r, i),
			compression: 3
		};
	}
	function se(e, n, r, i, a, o, s) {
		let { width: c, height: l } = n, u = r ?? {
			data: new Uint8Array(c * l * 4),
			width: c,
			height: l
		}, f = [];
		if (i === 0 || i === 2) {
			let r = i === 0 ? ce(u) : le(u, n.palette, n.imageResources?.transparencyIndex), a = i === 0 ? Math.ceil(c / 8) : c;
			i === 0 ? (d(e, 0), f.push(r)) : (d(e, 1), f.push((0, t.writeDataRLEBytes)(r, a, l, s)));
		} else {
			let { colors: n, alpha: r } = oe(u, i, a, o), p = o ? [...n, r] : n;
			if (a === 8) {
				let n = p.map((e) => (0, t.writeDataRLEBytes)(e, c, l, s)), r = l * (s ? 4 : 2);
				d(e, 1);
				for (let e of n) f.push(e.subarray(0, r));
				for (let e of n) f.push(e.subarray(r));
			} else {
				d(e, 0);
				for (let e of p) f.push((0, t.planarToBytes)(e));
			}
		}
		for (let t of f) b(e, t);
	}
	function ce({ data: e, width: t, height: n }) {
		let r = Math.ceil(t / 8), i = new Uint8Array(r * n), a = e instanceof Float32Array ? 1 : e instanceof Uint16Array ? 65535 : 255;
		for (let o = 0, s = 0; o < n; o++) for (let n = 0; n < t; n++, s += 4) {
			let t = e[s + 3] / a;
			(.299 * e[s] + .587 * e[s + 1] + .114 * e[s + 2]) / a * t + (1 - t) < .5 && (i[o * r + (n >> 3)] |= 128 >> (n & 7));
		}
		return i;
	}
	function le({ data: e, width: n, height: r }, i, a) {
		let o = n * r, s = new Uint8Array(o), c = e instanceof Uint16Array ? 8 : 0, l = /* @__PURE__ */ new Map();
		for (let e = 0; e < i.length && e < 256; e++) {
			let t = i[e].r << 16 | i[e].g << 8 | i[e].b;
			e !== a && !l.has(t) && l.set(t, e);
		}
		for (let n = 0, r = 0; n < o; n++, r += 4) {
			let o = (n) => e instanceof Float32Array ? Math.round((0, t.clamp)(n, 0, 1) ** (1 / 2.2) * 255) : n >>> c, u = e instanceof Float32Array ? e[r + 3] * 255 : e[r + 3] >>> c;
			if (a !== void 0 && a >= 0 && u < 128) {
				s[n] = a;
				continue;
			}
			let d = o(e[r]), f = o(e[r + 1]), p = o(e[r + 2]), m = d << 16 | f << 8 | p, h = l.get(m);
			if (h === void 0) {
				let e = Infinity;
				h = 0;
				for (let t = 0; t < i.length && t < 256; t++) {
					if (t === a) continue;
					let n = i[t].r - d, r = i[t].g - f, o = i[t].b - p, s = n * n + r * r + o * o;
					s < e && (e = s, h = t);
				}
				l.set(m, h);
			}
			s[n] = h;
		}
		return s;
	}
	function ue(e, t, n, r) {
		if (!e) return {
			data: new Uint8Array(t * n * 4),
			width: t,
			height: n
		};
		let i = t * n * 4, a = e.data, o;
		if (r) for (let e = 0; e < i; e += 4) {
			let t = a[e + 3];
			if (t != 0 && t != 255) {
				o ||= new Uint8Array(a.buffer, a.byteOffset, i).slice();
				let n = t / 255, r = 255 * (1 - n);
				o[e + 0] = a[e + 0] * n + r, o[e + 1] = a[e + 1] * n + r, o[e + 2] = a[e + 2] * n + r;
			}
		}
		return o ? {
			data: o,
			width: t,
			height: n
		} : e;
	}
	function de(e, t, n, r, i) {
		M(e, 4, () => L(e, t, n, r, i), !0, i.psb);
	}
	function L(e, n, r, i, a) {
		u(e, i ? -n.length : n.length);
		let o = n.map((t, n) => _e(e, t, n === 0, a));
		for (let n of o) {
			let { layer: i, top: o, left: s, bottom: c, right: f, channels: m } = n;
			p(e, o), p(e, s), p(e, c), p(e, f), d(e, m.length);
			for (let t of m) u(e, t.id), a.psb ? j(e, t.length) : h(e, t.length);
			S(e, "8BIM"), S(e, t.fromBlendMode[i.blendMode] || "norm"), l(e, Math.round((0, t.clamp)(i.opacity ?? 1, 0, 1) * 255)), l(e, +!!i.clipping);
			let g = 8;
			i.transparencyProtected && (g |= 1), i.hidden && (g |= 2), (i.vectorMask || i.sectionDivider && i.sectionDivider.type !== 0 || i.adjustment) && (g |= 16), i.effectsOpen && (g |= 32), l(e, g), l(e, 0), M(e, 1, () => {
				pe(e, i, n), z(e, i), w(e, (i.name || "").substring(0, 255), 4), he(e, i, r, a);
			});
		}
		for (let t of o) for (let n of t.channels) d(e, n.compression), n.data && b(e, n.data);
	}
	function fe(e) {
		return e.mask ? {
			mask: e.mask,
			realMask: e.realMask
		} : {
			mask: e.realMask,
			realMask: void 0
		};
	}
	function pe(e, t, n) {
		let { mask: r, realMask: i } = fe(t);
		M(e, 4, () => {
			if (!r && !i) return;
			let t = 0, a = 0, o = 0;
			r && (r.userMaskDensity !== void 0 && (t |= 1), r.userMaskFeather !== void 0 && (t |= 2), r.vectorMaskDensity !== void 0 && (t |= 4), r.vectorMaskFeather !== void 0 && (t |= 8), r.disabled && (a |= 2), r.positionRelativeToLayer && (a |= 1), r.fromVectorData && (a |= 8), t && (a |= 16));
			let s = n.mask || {};
			if (p(e, s.top || 0), p(e, s.left || 0), p(e, s.bottom || 0), p(e, s.right || 0), l(e, r && r.defaultColor || 0), l(e, a), i) {
				i.disabled && (o |= 2), i.positionRelativeToLayer && (o |= 1), i.fromVectorData && (o |= 8);
				let t = n.realMask || {};
				l(e, o), l(e, i.defaultColor || 0), p(e, t.top || 0), p(e, t.left || 0), p(e, t.bottom || 0), p(e, t.right || 0);
			}
			t && r && (l(e, t), r.userMaskDensity !== void 0 && l(e, Math.round(r.userMaskDensity * 255)), r.userMaskFeather !== void 0 && _(e, r.userMaskFeather), r.vectorMaskDensity !== void 0 && l(e, Math.round(r.vectorMaskDensity * 255)), r.vectorMaskFeather !== void 0 && _(e, r.vectorMaskFeather));
		}, !0);
	}
	function R(e, t) {
		l(e, t[0]), l(e, t[1]), l(e, t[2]), l(e, t[3]);
	}
	function z(e, t) {
		M(e, 1, () => {
			let n = t.blendingRanges;
			if (n) {
				R(e, n.compositeGrayBlendSource), R(e, n.compositeGraphBlendDestinationRange);
				for (let t of n.ranges) R(e, t.sourceRange), R(e, t.destRange);
			}
		});
	}
	function me(e, n) {
		M(e, 1, () => {
			n && (d(e, n.overlayColorSpace), d(e, n.colorSpace1), d(e, n.colorSpace2), d(e, n.colorSpace3), d(e, n.colorSpace4), d(e, Math.round((0, t.clamp)(n.opacity, 0, 1) * 100)), l(e, n.kind), x(e, 3));
		});
	}
	function he(e, n, i, a) {
		for (let o of r.infoHandlers) {
			let s = o.key;
			if (!(s === "Txt2" && a.invalidateTextLayers) && (s === "vmsk" && r.infoHandlersMap.vscg.has(n) && (s = "vsms"), o.has(n))) {
				let r = a.psb && t.largeAdditionalInfoKeys.indexOf(s) !== -1, c = s !== "Txt2" && s !== "cinf" && s !== "extn" && s !== "CAI " && s !== "OCIO", l = s === "levl" || s === "Txt2" || s === "luni" || s === "vmsk" || s === "artb" || s === "artd" || s === "vogk" || s === "SoLd" || s === "SoLE" || s === "lnk2" || s === "vscg" || s === "vsms" || s === "GdFl" || s === "lmfx" || s === "lrFX" || s === "cinf" || s === "PlLd" || s === "Anno" || s === "CAI " || s === "OCIO" || s === "GenI" || s === "FEid" || s === "curv" || s === "CgEd" || s === "vibA" || s === "blwh" || s === "grdm";
				S(e, r ? "8B64" : "8BIM"), S(e, s), M(e, l ? 4 : 2, () => {
					o.write(e, n, i, a);
				}, c, r);
			}
		}
	}
	function B(e, n) {
		if (n) for (let r of n) {
			if (r.children && r.canvas) throw Error("Invalid layer, cannot have both 'canvas' and 'children' properties");
			if (r.children && r.imageData) throw Error("Invalid layer, cannot have both 'imageData' and 'children' properties");
			r.children ? (e.push({
				name: "</Layer group>",
				sectionDivider: { type: 3 }
			}), B(e, r.children), e.push(Object.assign(Object.assign({}, r), {
				blendMode: r.blendMode === "pass through" ? "normal" : r.blendMode,
				sectionDivider: {
					type: r.opened === !1 ? 2 : 1,
					key: t.fromBlendMode[r.blendMode] || "pass",
					subType: 0
				}
			}))) : e.push(Object.assign({}, r));
		}
	}
	function ge(e, t) {
		let n = Math.max(e.buffer.byteLength * 2, t), r = new ArrayBuffer(n), i = new Uint8Array(r), a = new Uint8Array(e.buffer);
		i.set(a), e.buffer = r, e.view = new DataView(e.buffer);
	}
	function V(e, t) {
		t > e.buffer.byteLength && ge(e, t);
	}
	function H(e, t) {
		let n = e.offset;
		return V(e, e.offset += t), n;
	}
	function U(e) {
		let n = (0, t.createCanvas)(10, 10), r = 1;
		e.width > e.height ? (n.width = 160, n.height = Math.max(1, Math.floor(e.height * (n.width / e.width))), r = n.width / e.width) : (n.height = 160, n.width = Math.max(1, Math.floor(e.width * (n.height / e.height))), r = n.height / e.height);
		let i = n.getContext("2d");
		return i.scale(r, r), e.imageData ? i.drawImage((0, t.imageDataToCanvas)(e.imageData), 0, 0) : e.canvas && i.drawImage(e.canvas, 0, 0), n;
	}
	function W(e, n, r, i, a) {
		let o = r.top | 0, s = r.left | 0, c = r.right | 0, l = r.bottom | 0, { width: u, height: d } = K(r), f = r.imageData;
		if (!f && r.canvas && u && d && (f = r.canvas.getContext("2d").getImageData(0, 0, u, d)), f && (f.width !== u || f.height !== d)) throw Error("Invalid imageData dimentions");
		c = s + u, l = o + d;
		let p, m, h = i.bitsPerChannel ?? 8;
		if (!f) p = /* @__PURE__ */ new Uint8Array(), m = 1;
		else if (h !== 8 || !ae(f)) {
			let { colors: e } = oe(f, 3, h, !1);
			({data: p, compression: m} = I(e[0], u, d, i));
		} else i.compress ? (p = (0, t.writeDataZipWithoutPrediction)(f, [0]), m = 2) : (p = (0, t.writeDataRLE)(e, f, [0], !!i.psb).slice(), m = 1);
		n.channels.push({
			id: a ? -3 : -2,
			compression: m,
			data: p,
			length: 2 + p.length
		}), n[a ? "realMask" : "mask"] = {
			top: o,
			left: s,
			right: c,
			bottom: l
		};
	}
	function G(e) {
		return e ? {
			top: e.top || 0,
			left: e.left || 0,
			right: e.right || 0,
			bottom: e.bottom || 0
		} : void 0;
	}
	function _e(e, t, n, r) {
		let i = t;
		if (t.rawData) {
			let { colorMode: n, bitsPerChannel: o, large: s } = t.rawData, c = r;
			if (s === !!r.psb && n === (c.colorMode ?? 3) && o === (c.bitsPerChannel ?? 8)) {
				let { mask: e, realMask: n } = fe(t);
				return Object.assign(Object.assign({
					layer: t,
					channels: t.rawData.channels.map((e) => Object.assign(Object.assign({}, e), { length: 2 + (e.data?.byteLength ?? 0) }))
				}, G(t)), {
					mask: G(e),
					realMask: G(n)
				});
			}
			i = Object.assign(Object.assign({}, t), {
				rawData: void 0,
				canvas: void 0,
				imageData: (0, a.getLayerImageData)(t),
				mask: t.mask && Object.assign(Object.assign({}, t.mask), {
					canvas: void 0,
					imageData: (0, a.getLayerMaskImageData)(t)
				}),
				realMask: t.realMask && Object.assign(Object.assign({}, t.realMask), {
					canvas: void 0,
					imageData: (0, a.getLayerRealMaskImageData)(t)
				})
			});
			let l = A([Object.assign(Object.assign({}, i), { children: void 0 })], !!r.psb);
			e.tempBuffer.byteLength < l && (e.tempBuffer = new Uint8Array(l));
		}
		let o = e.tempBuffer, { mask: s, realMask: c } = fe(i), l = ve(o, i, n, r);
		return s && W(o, l, s, r, !1), c && W(o, l, c, r, !0), l.layer = t, l;
	}
	function K({ canvas: e, imageData: t }) {
		return {
			width: t?.width ?? e?.width ?? 0,
			height: t?.height ?? e?.height ?? 0
		};
	}
	function q(e, n, r, i, a) {
		let o = ae(e) ? (0, t.createImageData)(i, a) : {
			width: i,
			height: a,
			data: new e.data.constructor(i * a * 4)
		}, s = e.data, c = o.data;
		for (let t = 0; t < a; t++) for (let a = 0; a < i; a++) {
			let o = (a + n + (t + r) * e.width) * 4, l = (a + t * i) * 4;
			c[l] = s[o], c[l + 1] = s[o + 1], c[l + 2] = s[o + 2], c[l + 3] = s[o + 3];
		}
		return o;
	}
	function ve(e, n, r, i) {
		let a = n.top | 0, o = n.left | 0, s = n.right | 0, c = n.bottom | 0, l = [
			{
				id: -1,
				compression: 0,
				data: void 0,
				length: 2
			},
			{
				id: 0,
				compression: 0,
				data: void 0,
				length: 2
			},
			{
				id: 1,
				compression: 0,
				data: void 0,
				length: 2
			},
			{
				id: 2,
				compression: 0,
				data: void 0,
				length: 2
			}
		], { width: u, height: d } = K(n);
		if (!(n.canvas || n.imageData) || !u || !d) return (n.right === void 0 || s > o) && (s = o), (n.bottom === void 0 || c > a) && (c = a), {
			layer: n,
			top: a,
			left: o,
			right: s,
			bottom: c,
			channels: l
		};
		s = o + u, c = a + d;
		let f = n.imageData || n.canvas.getContext("2d").getImageData(0, 0, u, d);
		if (i.trimImageData) {
			let e = be(f);
			if (e.left !== 0 || e.top !== 0 || e.right !== f.width || e.bottom !== f.height) {
				if (o += e.left, a += e.top, s -= f.width - e.right, c -= f.height - e.bottom, u = s - o, d = c - a, !u || !d) return {
					layer: n,
					top: a,
					left: o,
					right: s,
					bottom: c,
					channels: l
				};
				f = q(f, e.left, e.top, u, d);
			}
		}
		let p = [
			0,
			1,
			2
		];
		(!r || i.noBackground || n.mask || (0, t.hasAlpha)(f)) && p.unshift(-1);
		let m = i.colorMode ?? 3, h = i.bitsPerChannel ?? 8;
		if (m !== 3 || h !== 8 || !ae(f)) {
			let { colors: e, alpha: t } = oe(f, m, h, !1), r = p[0] === -1 ? [-1] : [];
			for (let t = 0; t < e.length; t++) r.push(t);
			return l = r.map((n) => {
				let { data: r, compression: a } = I(n === -1 ? t : e[n], u, d, i);
				return {
					id: n,
					compression: a,
					data: r,
					length: 2 + r.length
				};
			}), {
				layer: n,
				top: a,
				left: o,
				right: s,
				bottom: c,
				channels: l
			};
		}
		return l = p.map((n) => {
			let r = (0, t.offsetForChannel)(n, !1), a, o;
			return i.compress ? (a = (0, t.writeDataZipWithoutPrediction)(f, [r]), o = 2) : (a = (0, t.writeDataRLE)(e, f, [r], !!i.psb).slice(), o = 1), {
				id: n,
				compression: o,
				data: a,
				length: 2 + a.length
			};
		}), {
			layer: n,
			top: a,
			left: o,
			right: s,
			bottom: c,
			channels: l
		};
	}
	function ye({ data: e, width: t }, n, r, i) {
		let a = (n * t + r) * 4 + 3 | 0, o = a + (i - r) * 4 | 0;
		for (let t = a; t < o; t = t + 4 | 0) if (e[t] !== 0) return !1;
		return !0;
	}
	function J({ data: e, width: t }, n, r, i) {
		let a = t * 4 | 0, o = r * a + n * 4 + 3 | 0;
		for (let t = r, n = o; t < i; t++, n = n + a | 0) if (e[n] !== 0) return !1;
		return !0;
	}
	function be(e) {
		let t = 0, n = 0, r = e.width, i = e.height;
		for (; t < i && ye(e, t, n, r);) t++;
		for (; i > t && ye(e, i - 1, n, r);) i--;
		for (; n < r && J(e, n, t, i);) n++;
		for (; r > n && J(e, r - 1, t, i);) r--;
		return {
			top: t,
			left: n,
			right: r,
			bottom: i
		};
	}
	function Y(e, n) {
		n ? "r" in n ? (d(e, 0), d(e, Math.round(n.r * 257)), d(e, Math.round(n.g * 257)), d(e, Math.round(n.b * 257)), d(e, 0)) : "fr" in n ? (d(e, 0), d(e, Math.round(n.fr * 255 * 257)), d(e, Math.round(n.fg * 255 * 257)), d(e, Math.round(n.fb * 255 * 257)), d(e, 0)) : "l" in n ? (d(e, 7), u(e, Math.round(n.l * 1e4)), u(e, Math.round((0, t.denormalizeLabAB)(n.a, 100))), u(e, Math.round((0, t.denormalizeLabAB)(n.b, 100))), d(e, 0)) : "h" in n ? (d(e, 1), d(e, Math.round(n.h * 65535)), d(e, Math.round(n.s * 65535)), d(e, Math.round(n.b * 65535)), d(e, 0)) : "c" in n ? (d(e, 2), d(e, 65535 - Math.round((0, t.clamp)(n.c, 0, 255) * 257)), d(e, 65535 - Math.round((0, t.clamp)(n.m, 0, 255) * 257)), d(e, 65535 - Math.round((0, t.clamp)(n.y, 0, 255) * 257)), d(e, 65535 - Math.round((0, t.clamp)(n.k, 0, 255) * 257))) : (d(e, 8), d(e, Math.round(n.k * 1e4 / 255)), x(e, 6)) : (d(e, 0), x(e, 8));
	}
	function X(e, n) {
		let r = n.bounds.w, i = n.bounds.h, a = {
			width: r,
			height: i,
			data: n.data
		};
		h(e, 0);
		let o = e.offset;
		h(e, 1), h(e, 3), u(e, n.x), u(e, n.y), D(e, n.name + "\0"), w(e, n.id, 1), h(e, 3), h(e, 0);
		let s = e.offset, c = n.bounds.y, f = n.bounds.x, p = c + i, m = f + r;
		h(e, c), h(e, f), h(e, p), h(e, m), h(e, 24);
		let g = new Uint8Array(k(r, i, !1));
		for (let n = 0; n < 26; n++) {
			let r = n < 3 ? n : n === 25 ? 3 : -1;
			if (r < 0) {
				h(e, 0);
				continue;
			}
			let i = (0, t.writeDataRLE)(g, a, [r], !1);
			h(e, 1), h(e, i.length + 4 + 16 + 2 + 1), h(e, 8), h(e, c), h(e, f), h(e, p), h(e, m), d(e, 8), l(e, 1), b(e, i);
		}
		let _ = e.offset - s, v = e.offset - o;
		for (; v % 4;) x(e, 1), v++;
		e.view.setUint32(s - 4, _, !1), e.view.setUint32(o - 4, v, !1);
	}
})), lt = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.readAbr = f;
	var t = et(), n = nt(), r = [
		"off",
		"fade",
		"pen pressure",
		"pen tilt",
		"stylus wheel",
		"initial direction",
		"direction",
		"initial rotation",
		"rotation"
	], i = [
		"round point",
		"round blunt",
		"round curve",
		"round angle",
		"round fan",
		"flat point",
		"flat blunt",
		"flat curve",
		"flat angle",
		"flat fan"
	], a = [
		"erodible point",
		"erodible flat",
		"erodible round",
		"erodible square",
		"erodible triangle",
		"custom"
	], o = 1e4, s = {
		_: "brush",
		MixB: "mixer brush",
		SmTl: "smudge brush"
	};
	function c(e) {
		return {
			control: r[e.bVTy],
			steps: e.fStp,
			jitter: (0, t.parsePercent)(e.jitter),
			minimum: (0, t.parsePercent)(e["Mnm "])
		};
	}
	function l(e) {
		switch (e._classID) {
			case "computedBrush": return {
				type: "computed",
				size: (0, t.parseUnitsToNumber)(e.Dmtr, "Pixels"),
				angle: (0, t.parseAngle)(e.Angl),
				roundness: (0, t.parsePercent)(e.Rndn),
				spacingOn: e.Intr,
				spacing: (0, t.parsePercent)(e.Spcn),
				flipX: e.flipX,
				flipY: e.flipY,
				hardness: (0, t.parsePercent)(e.Hrdn)
			};
			case "sampledBrush": return {
				type: "sampled",
				size: (0, t.parseUnitsToNumber)(e.Dmtr, "Pixels"),
				angle: (0, t.parseAngle)(e.Angl),
				roundness: (0, t.parsePercent)(e.Rndn),
				spacingOn: e.Intr,
				spacing: (0, t.parsePercent)(e.Spcn),
				flipX: e.flipX,
				flipY: e.flipY,
				name: e["Nm  "],
				sampledData: e.sampledData
			};
			case "dBrush": return {
				type: "dynamic",
				shape: i[e["Shp "]],
				angle: (0, t.parseAngle)(e.Angl),
				size: (0, t.parseUnitsToNumber)(e.Dmtr, "Pixels"),
				density: (0, t.parsePercent)(e.Dnst),
				length: (0, t.parsePercent)(e.Lngt),
				clumping: (0, t.parsePercent)(e.clumping),
				thickness: (0, t.parsePercent)(e.thickness),
				stiffness: (0, t.parsePercent)(e.stiffness),
				physics: e.physics,
				spacing: (0, t.parsePercent)(e.Spcn),
				spacingOn: e.Intr,
				flipX: e.flipX,
				flipY: e.flipY
			};
			case "dTips": return Object.assign(Object.assign({
				type: "tips",
				angle: (0, t.parseAngle)(e.Angl),
				size: (0, t.parseUnitsToNumber)(e.Dmtr, "Pixels"),
				shape: i[e["Shp "]],
				physics: e.physics,
				spacing: (0, t.parsePercent)(e.Spcn),
				spacingOn: e.Intr,
				flipX: e.flipX,
				flipY: e.flipY,
				tipsType: a[e.dtipsType],
				tipsLengthRatio: (0, t.parsePercent)(e.dtipsLengthRatio),
				tipsHardness: (0, t.parsePercent)(e.dtipsHardness)
			}, e.dtipsGridSize && e.dtipsErodibleTipHeightMap ? {
				tipsGridSize: e.dtipsGridSize,
				tipsErodibleTipHeightMap: u(e.dtipsErodibleTipHeightMap)
			} : {}), {
				tipsAirbrushCutoffAngle: e.dtipsAirbrushCutoffAngle,
				tipsAirbrushGranularity: (0, t.parsePercent)(e.dtipsAirbrushGranularity),
				tipsAirbrushStreakiness: (0, t.parsePercent)(e.dtipsAirbrushStreakiness),
				tipsAirbrushSplatSize: (0, t.parsePercent)(e.dtipsAirbrushSplatSize),
				tipsAirbrushSplatCount: e.dtipsAirbrushSplatCount
			});
			default: throw Error(`Unknown brush classId: ${e._classID}`);
		}
	}
	function u(e) {
		let t = [];
		for (let n = 0; n < e.byteLength; n++) t.push(e[n]);
		return t;
	}
	function d(e, r) {
		let i = (0, n.createReader)(e.view.buffer, e.view.byteOffset + e.offset, r - e.offset);
		return (0, t.readVersionAndDescriptor)(i, !0);
	}
	function f(e, t = {}) {
		let r = (0, n.createReader)(e.buffer, e.byteOffset, e.byteLength);
		r.logMissingFeatures = t.logMissingFeatures, r.throwForMissingFeatures = t.throwForMissingFeatures, r.totalMemoryLimit = "totalMemoryLimit" in t ? t.totalMemoryLimit : 2147483648;
		let i = (e, n) => {
			if (t.throwForMissingFeatures) throw e;
			t.logMissingFeatures && r.log(`Skipped ${n}: ${e.message}`);
		};
		if (r.view.byteLength < 4) throw Error("Invalid ABR file");
		let a = (0, n.readInt16)(r), o = [], s = [], c = [], l = [], u;
		if (a === 1 || a === 2) h(r, a, o, s, i);
		else if (a === 6 || a === 7 || a === 9 || a === 10) {
			let e = (0, n.readInt16)(r);
			if (e !== 1 && e !== 2) throw Error("Unsupported ABR minor version");
			for (; r.offset + 12 <= r.view.byteLength;) {
				(0, n.checkSignature)(r, "8BIM");
				let a = (0, n.readSignature)(r), f = (0, n.readUint32)(r), m = Math.min(r.offset + f, r.view.byteLength);
				try {
					switch (a) {
						case "samp":
							for (; r.offset + 4 <= m;) {
								let t = (0, n.readUint32)(r);
								for (; t & 3;) t++;
								let a = Math.min(r.offset + t, m);
								try {
									let t = p(r, a, e);
									o.push(t);
								} catch (e) {
									i(e, "brush sample");
								}
								r.offset = a;
							}
							break;
						case "desc": {
							let e = d(r, m);
							for (let [t, n] of (e.Brsh || []).entries()) try {
								let e = _(n);
								s.push(e), l[t] = e;
							} catch (e) {
								i(e, `brush "${n["Nm  "]}"`);
							}
							break;
						}
						case "patt":
							for (; r.offset + 4 <= m;) {
								let e = (0, n.readPatternSafe)(r);
								e && c.push(e);
							}
							break;
						case "phry":
							u = d(r, m).hierarchy;
							break;
						default: t.logMissingFeatures && r.log(`Unhandled brush section: ${a}`);
					}
				} catch (e) {
					i(e, `brush section ${a}`);
				}
				for (r.offset = m; r.offset % 4;) r.offset++;
			}
		} else throw Error(`Unsupported ABR version (${a})`);
		if (u) {
			let e = [], t = 0;
			for (let n of u) if (n._classID === "Grup") e.push(n["Nm  "]);
			else if (n._classID === "groupEnd") e.pop();
			else if (n._classID === "preset") {
				let n = l[t];
				n && e.length && (n.group = e.slice()), t++;
			}
		}
		return {
			samples: o,
			patterns: c,
			brushes: s
		};
	}
	function p(e, t, r) {
		let i = (0, n.readPascalString)(e, 1);
		return (0, n.skipBytes)(e, r === 1 ? 10 : 264), m(e, t, i);
	}
	function m(e, t, r) {
		let i = (0, n.readInt32)(e), a = (0, n.readInt32)(e), s = (0, n.readInt32)(e) - i, c = (0, n.readInt32)(e) - a;
		if (c <= 0 || s <= 0) throw Error("Invalid bounds");
		if (c > o || s > o) throw Error(`Brush sample too large (${c}x${s})`);
		let l = (0, n.readInt16)(e), u = (0, n.readUint8)(e);
		if (l !== 8 && l !== 16) throw Error("Invalid depth");
		if (u !== 0 && u !== 1) throw Error("Invalid compression");
		let d = c * (l === 16 ? 2 : 1);
		if ((u === 0 ? s * d : s * (2 + Math.ceil(d / 128) * 2)) > t - e.offset) throw Error("Brush sample data out of bounds");
		(0, n.consumeMemory)(e, c * s * (l === 16 ? 3 : 1));
		let f = new Uint8Array(c * s);
		if (l === 8) {
			if (u === 0) f.set((0, n.readBytes)(e, f.byteLength));
			else if (u === 1) (0, n.readDataRLE)(e, {
				width: c,
				height: s,
				data: f
			}, c, s, l, 1, [0], !1);
			else throw Error("Invalid compression");
		} else if (l === 16) {
			let t = new Uint16Array(c * s);
			if (u === 0) for (let r = 0; r < t.length; r++) t[r] = (0, n.readUint16)(e);
			else if (u === 1) (0, n.readDataRLE)(e, {
				width: c,
				height: s,
				data: t
			}, c, s, l, 1, [0], !1);
			else throw Error("Invalid compression");
			let r = 0;
			for (let e = 0; e < t.length; e++) r = Math.max(r, t[e]);
			let i = r > 32768 ? 255 / 65535 : 255 / 32768;
			for (let e = 0; e < f.byteLength; e++) f[e] = Math.round(t[e] * i);
		} else throw Error("Invalid depth");
		return {
			id: r,
			bounds: {
				x: a,
				y: i,
				w: c,
				h: s
			},
			alpha: f
		};
	}
	function h(e, t, r, i, a) {
		let o = (0, n.readUint16)(e);
		for (let s = 0; s < o; s++) {
			let o = (0, n.readUint16)(e), c = (0, n.readUint32)(e), l = e.offset + c;
			if (l > e.view.byteLength) {
				a(/* @__PURE__ */ Error("Brush data out of bounds"), `brush ${s + 1}`);
				break;
			}
			try {
				if (o === 1) {
					(0, n.skipBytes)(e, 4);
					let t = (0, n.readUint16)(e), r = (0, n.readUint16)(e), a = (0, n.readUint16)(e), o = (0, n.readInt16)(e), s = (0, n.readUint16)(e);
					if (e.offset > l) throw Error("Brush data out of bounds");
					i.push(g("", {
						type: "computed",
						size: r,
						angle: o,
						roundness: a / 100,
						spacingOn: t !== 0,
						spacing: t / 100,
						flipX: !1,
						flipY: !1,
						hardness: s / 100
					}));
				} else if (o === 2) {
					(0, n.skipBytes)(e, 4);
					let a = (0, n.readUint16)(e), o = t === 2 ? (0, n.readUnicodeString)(e) : "";
					(0, n.skipBytes)(e, 9);
					let c = m(e, l, `brush-${s + 1}`);
					r.push(c), i.push(g(o, {
						type: "sampled",
						size: Math.max(c.bounds.w, c.bounds.h),
						angle: 0,
						roundness: 1,
						spacingOn: a !== 0,
						spacing: a / 100,
						flipX: !1,
						flipY: !1,
						name: o,
						sampledData: c.id
					}));
				} else throw Error(`Unknown brush type: ${o}`);
			} catch (e) {
				a(e, `brush ${s + 1}`);
			}
			e.offset = l;
		}
	}
	function g(e, t) {
		return {
			name: e,
			shape: t,
			spacing: 1,
			wetEdges: !1,
			noise: !1,
			buildUp: !1,
			useBrushSize: !0
		};
	}
	function _(e) {
		let n = {
			name: e["Nm  "],
			shape: l(e.Brsh),
			spacing: (0, t.parsePercent)(e.Spcn),
			wetEdges: e.Wtdg,
			noise: e.Nose,
			buildUp: !!e["Rpt "],
			useBrushSize: e.useBrushSize
		};
		e.interpretation != null && (n.interpretation = e.interpretation), e.protectTexture != null && (n.protectTexture = e.protectTexture), e.useTipDynamics && (n.shapeDynamics = {
			tiltScale: (0, t.parsePercent)(e.tiltScale),
			sizeDynamics: c(e.szVr),
			angleDynamics: c(e.angleDynamics),
			roundnessDynamics: c(e.roundnessDynamics),
			flipX: e.flipX,
			flipY: e.flipY,
			brushProjection: e.brushProjection,
			minimumDiameter: (0, t.parsePercent)(e.minimumDiameter),
			minimumRoundness: (0, t.parsePercent)(e.minimumRoundness)
		}), e.useScatter && (n.scatter = {
			count: e["Cnt "],
			bothAxes: e.bothAxes,
			countDynamics: c(e.countDynamics),
			scatterDynamics: c(e.scatterDynamics)
		}), e.useTexture && e.Txtr && (n.texture = {
			id: e.Txtr.Idnt,
			name: e.Txtr["Nm  "],
			blendMode: t.BlnM.decode(e.textureBlendMode),
			depth: (0, t.parsePercent)(e.textureDepth),
			depthMinimum: (0, t.parsePercent)(e.minimumDepth),
			depthDynamics: c(e.textureDepthDynamics),
			scale: (0, t.parsePercent)(e.textureScale),
			invert: e.InvT,
			brightness: e.textureBrightness,
			contrast: e.textureContrast,
			textureEachTip: !!e.TxtC
		});
		let r = e.dualBrush;
		r && r.useDualBrush && (n.dualBrush = {
			flip: r.Flip,
			shape: l(r.Brsh),
			blendMode: t.BlnM.decode(r.BlnM),
			useScatter: r.useScatter,
			spacing: (0, t.parsePercent)(r.Spcn),
			count: r["Cnt "],
			bothAxes: r.bothAxes,
			countDynamics: c(r.countDynamics),
			scatterDynamics: c(r.scatterDynamics)
		}), e.useColorDynamics && (n.colorDynamics = {
			foregroundBackground: c(e.clVr),
			hue: (0, t.parsePercent)(e["H   "]),
			saturation: (0, t.parsePercent)(e.Strt),
			brightness: (0, t.parsePercent)(e.Brgh),
			purity: (0, t.parsePercent)(e.purity),
			perTip: e.colorDynamicsPerTip
		}), e.usePaintDynamics && (n.transfer = {
			flowDynamics: c(e.prVr),
			opacityDynamics: c(e.opVr)
		}, e.wtVr && (n.transfer.wetnessDynamics = c(e.wtVr)), e.mxVr && (n.transfer.mixDynamics = c(e.mxVr))), e.useBrushPose && (n.brushPose = {
			overrideAngle: e.overridePoseAngle,
			overrideTiltX: e.overridePoseTiltX,
			overrideTiltY: e.overridePoseTiltY,
			overridePressure: e.overridePosePressure,
			pressure: (0, t.parsePercent)(e.brushPosePressure),
			tiltX: e.brushPoseTiltX,
			tiltY: e.brushPoseTiltY,
			angle: e.brushPoseAngle
		});
		let i = e.toolOptions;
		return i && (n.toolOptions = {
			type: s[i._classID] || "brush",
			brushPreset: i.brushPreset,
			flow: i.flow ?? 100,
			smooth: i.Smoo ?? 0,
			mode: t.BlnM.decode(i["Md  "] || "BlnM.Nrml"),
			opacity: i.Opct ?? 100,
			smoothing: !!i.smoothing,
			smoothingValue: i.smoothingValue || 0,
			smoothingRadiusMode: !!i.smoothingRadiusMode,
			smoothingCatchup: !!i.smoothingCatchup,
			smoothingCatchupAtEnd: !!i.smoothingCatchupAtEnd,
			smoothingZoomCompensation: !!i.smoothingZoomCompensation,
			pressureSmoothing: !!i.pressureSmoothing,
			usePressureOverridesSize: !!i.usePressureOverridesSize,
			usePressureOverridesOpacity: !!i.usePressureOverridesOpacity,
			useLegacy: !!i.useLegacy
		}, i.prVr && (n.toolOptions.flowDynamics = c(i.prVr)), i.opVr && (n.toolOptions.opacityDynamics = c(i.opVr)), i.szVr && (n.toolOptions.sizeDynamics = c(i.szVr)), "wetness" in i && (n.toolOptions.wetness = i.wetness), "dryness" in i && (n.toolOptions.dryness = i.dryness), "mix" in i && (n.toolOptions.mix = i.mix), "autoFill" in i && (n.toolOptions.autoFill = i.autoFill), "autoClean" in i && (n.toolOptions.autoClean = i.autoClean), "loadSolidColorOnly" in i && (n.toolOptions.loadSolidColorOnly = i.loadSolidColorOnly), "sampleAllLayers" in i && (n.toolOptions.sampleAllLayers = i.sampleAllLayers), "SmdF" in i && (n.toolOptions.smudgeFingerPainting = i.SmdF), "SmdS" in i && (n.toolOptions.smudgeSampleAllLayers = i.SmdS), "Prs " in i && (n.toolOptions.strength = i["Prs "])), n;
	}
})), ut = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.readCsh = r;
	var t = st(), n = nt();
	function r(e, r = {}) {
		let i = (0, n.createReader)(e.buffer, e.byteOffset, e.byteLength);
		i.totalMemoryLimit = "totalMemoryLimit" in r ? r.totalMemoryLimit : 2147483648;
		let a = { shapes: [] };
		if ((0, n.checkSignature)(i, "cush"), (0, n.readUint32)(i) !== 2) throw Error("Invalid version");
		let o = (0, n.readUint32)(i);
		for (let e = 0; e < o; e++) {
			let e = (0, n.readUnicodeString)(i);
			for (; i.offset % 4;) i.offset++;
			if ((0, n.readUint32)(i) !== 1) throw Error("Invalid shape version");
			let r = (0, n.readUint32)(i), o = i.offset + r, s = (0, n.readPascalString)(i, 1), c = (0, n.readUint32)(i), l = (0, n.readUint32)(i), u = (0, n.readUint32)(i), d = (0, n.readUint32)(i) - l, f = u - c, p = { paths: [] };
			(0, t.readVectorMask)(i, p, d, f, o - i.offset), a.shapes.push(Object.assign({
				name: e,
				id: s,
				width: d,
				height: f
			}, p)), i.offset = o;
		}
		return a;
	}
})), dt = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.readAse = n;
	var t = nt();
	function n(e, n = {}) {
		let i = (0, t.createReader)(e.buffer, e.byteOffset, e.byteLength);
		if (i.totalMemoryLimit = "totalMemoryLimit" in n ? n.totalMemoryLimit : 2147483648, (0, t.readSignature)(i) !== "ASEF") throw Error("Invalid signature");
		let a = (0, t.readUint16)(i);
		if ((0, t.readUint16)(i), a !== 1) throw Error("Invalid version");
		let o = (0, t.readUint32)(i), s = { colors: [] }, c = s;
		for (let e = 0; e < o && i.offset + 6 <= i.view.byteLength; e++) {
			let e = (0, t.readUint16)(i), a = (0, t.readUint32)(i), o = Math.min(i.offset + a, i.view.byteLength), l = (0, t.createReader)(i.view.buffer, i.view.byteOffset + i.offset, o - i.offset);
			l.totalMemoryLimit = i.totalMemoryLimit;
			try {
				switch (e) {
					case 1: {
						let e = r(l);
						if (e) c.colors.push(e);
						else {
							if (n.throwForMissingFeatures) throw Error("Unsupported color mode");
							n.logMissingFeatures && i.log("Skipped color with unsupported color mode");
						}
						break;
					}
					case 49153: {
						let e = (0, t.readUint16)(l), n = (0, t.readUnicodeStringWithLength)(l, e);
						s.colors.push(c = {
							name: n,
							colors: []
						});
						break;
					}
					case 49154:
						c = s;
						break;
					default:
						if (n.throwForMissingFeatures) throw Error(`Invalid block type: ${e}`);
						n.logMissingFeatures && i.log(`Skipped unknown block type: ${e}`);
				}
			} catch (e) {
				if (n.throwForMissingFeatures) throw e;
				n.logMissingFeatures && i.log(`Skipped invalid block: ${e.message}`);
			}
			i.totalMemoryLimit = l.totalMemoryLimit, i.offset = o;
		}
		return s;
	}
	function r(e) {
		let n = (0, t.readUint16)(e), r = (0, t.readUnicodeStringWithLength)(e, n), a = (0, t.readSignature)(e), o = () => {
			let n = (0, t.readFloat32)(e);
			return isFinite(n) ? n : 0;
		}, s = () => i[e.offset + 2 <= e.view.byteLength ? (0, t.readUint16)(e) : 2] || "normal";
		switch (a) {
			case "RGB ": return {
				name: r,
				color: {
					r: o(),
					g: o(),
					b: o(),
					type: s()
				}
			};
			case "CMYK": return {
				name: r,
				color: {
					c: o(),
					m: o(),
					y: o(),
					k: o(),
					type: s()
				}
			};
			case "Gray": return {
				name: r,
				color: {
					k: o(),
					type: s()
				}
			};
			case "LAB ": return {
				name: r,
				color: {
					l: o(),
					a: o(),
					b: o(),
					type: s()
				}
			};
			default: return;
		}
	}
	var i = [
		"global",
		"spot",
		"normal"
	];
})), ft = /* @__PURE__ */ e(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Compression = e.ChannelID = e.LayerCompCapturedInfo = e.SectionDividerType = e.ColorMode = void 0;
	var t;
	(function(e) {
		e[e.Bitmap = 0] = "Bitmap", e[e.Grayscale = 1] = "Grayscale", e[e.Indexed = 2] = "Indexed", e[e.RGB = 3] = "RGB", e[e.CMYK = 4] = "CMYK", e[e.Multichannel = 7] = "Multichannel", e[e.Duotone = 8] = "Duotone", e[e.Lab = 9] = "Lab";
	})(t || (e.ColorMode = t = {}));
	var n;
	(function(e) {
		e[e.Other = 0] = "Other", e[e.OpenFolder = 1] = "OpenFolder", e[e.ClosedFolder = 2] = "ClosedFolder", e[e.BoundingSectionDivider = 3] = "BoundingSectionDivider";
	})(n || (e.SectionDividerType = n = {}));
	var r;
	(function(e) {
		e[e.None = 0] = "None", e[e.Visibility = 1] = "Visibility", e[e.Position = 2] = "Position", e[e.Appearance = 4] = "Appearance";
	})(r || (e.LayerCompCapturedInfo = r = {}));
	var i;
	(function(e) {
		e[e.Color0 = 0] = "Color0", e[e.Color1 = 1] = "Color1", e[e.Color2 = 2] = "Color2", e[e.Color3 = 3] = "Color3", e[e.Transparency = -1] = "Transparency", e[e.UserMask = -2] = "UserMask", e[e.RealUserMask = -3] = "RealUserMask";
	})(i || (e.ChannelID = i = {}));
	var a;
	(function(e) {
		e[e.RawData = 0] = "RawData", e[e.RleCompressed = 1] = "RleCompressed", e[e.ZipWithoutPrediction = 2] = "ZipWithoutPrediction", e[e.ZipWithPrediction = 3] = "ZipWithPrediction";
	})(a || (e.Compression = a = {}));
})), pt = (/* @__PURE__ */ e(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__exportStar || function(e, t) {
		for (var n in e) n !== "default" && !Object.prototype.hasOwnProperty.call(t, n) && r(t, e, n);
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getFilterEffectsMaskExtraCanvas = e.getFilterEffectsMaskCanvas = e.getFilterEffectsMaskExtraImageData = e.getFilterEffectsMaskImageData = e.getCompositeCanvas = e.getCompositeImageData = e.getLayerRealMaskCanvas = e.getLayerMaskCanvas = e.getLayerCanvas = e.getLayerRealMaskImageData = e.getLayerMaskImageData = e.getLayerImageData = e.decodeLayerPixels = e.byteArrayToBase64 = e.initializeCanvas = void 0, e.readPsd = l, e.writePsd = u, e.writePsdUint8Array = d, e.writePsdBuffer = f;
	var a = ct(), o = nt();
	Object.defineProperty(e, "decodeLayerPixels", {
		enumerable: !0,
		get: function() {
			return o.decodeLayerPixels;
		}
	}), Object.defineProperty(e, "getLayerImageData", {
		enumerable: !0,
		get: function() {
			return o.getLayerImageData;
		}
	}), Object.defineProperty(e, "getLayerMaskImageData", {
		enumerable: !0,
		get: function() {
			return o.getLayerMaskImageData;
		}
	}), Object.defineProperty(e, "getLayerRealMaskImageData", {
		enumerable: !0,
		get: function() {
			return o.getLayerRealMaskImageData;
		}
	}), Object.defineProperty(e, "getLayerCanvas", {
		enumerable: !0,
		get: function() {
			return o.getLayerCanvas;
		}
	}), Object.defineProperty(e, "getLayerMaskCanvas", {
		enumerable: !0,
		get: function() {
			return o.getLayerMaskCanvas;
		}
	}), Object.defineProperty(e, "getLayerRealMaskCanvas", {
		enumerable: !0,
		get: function() {
			return o.getLayerRealMaskCanvas;
		}
	}), Object.defineProperty(e, "getCompositeImageData", {
		enumerable: !0,
		get: function() {
			return o.getCompositeImageData;
		}
	}), Object.defineProperty(e, "getCompositeCanvas", {
		enumerable: !0,
		get: function() {
			return o.getCompositeCanvas;
		}
	}), Object.defineProperty(e, "getFilterEffectsMaskImageData", {
		enumerable: !0,
		get: function() {
			return o.getFilterEffectsMaskImageData;
		}
	}), Object.defineProperty(e, "getFilterEffectsMaskExtraImageData", {
		enumerable: !0,
		get: function() {
			return o.getFilterEffectsMaskExtraImageData;
		}
	}), Object.defineProperty(e, "getFilterEffectsMaskCanvas", {
		enumerable: !0,
		get: function() {
			return o.getFilterEffectsMaskCanvas;
		}
	}), Object.defineProperty(e, "getFilterEffectsMaskExtraCanvas", {
		enumerable: !0,
		get: function() {
			return o.getFilterEffectsMaskExtraCanvas;
		}
	});
	var s = Qe();
	i(lt(), e), i(ut(), e), i(dt(), e);
	var c = Ze();
	Object.defineProperty(e, "initializeCanvas", {
		enumerable: !0,
		get: function() {
			return c.initializeCanvas;
		}
	}), i(ft(), e), e.byteArrayToBase64 = s.fromByteArray;
	function l(e, t) {
		let n = "buffer" in e ? (0, o.createReader)(e.buffer, e.byteOffset, e.byteLength) : (0, o.createReader)(e);
		return (0, o.readPsd)(n, t);
	}
	function u(e, t) {
		let n = (0, a.createWriter)();
		return (0, a.writePsd)(n, e, t), (0, a.getWriterBuffer)(n);
	}
	function d(e, t) {
		let n = (0, a.createWriter)();
		return (0, a.writePsd)(n, e, t), (0, a.getWriterBufferNoCopy)(n);
	}
	function f(e, t) {
		if (typeof Buffer > "u") throw Error("Buffer not supported on this platform");
		return Buffer.from(d(e, t));
	}
})))(), mt = 268435456;
function ht(e) {
	return e.width * e.height * e.layers > mt;
}
// src/format/psd/convert.ts
function gt(e) {
	return v.includes(e ?? "") ? e : "normal";
}
function _t(e) {
	return !!(e?.composite || e?.all);
}
function vt(e) {
	if (e instanceof Uint8ClampedArray) return e;
	if (e instanceof Uint8Array) return new Uint8ClampedArray(e);
	let t = new Uint8ClampedArray(e.length);
	if (e instanceof Uint16Array) {
		for (let n = 0; n < e.length; n++) t[n] = Math.round(e[n] / 257);
		return t;
	}
	for (let n = 0; n < e.length; n++) {
		let r = Math.min(1, Math.max(0, e[n]));
		t[n] = Math.round((n % 4 == 3 ? r : r ** (1 / 2.2)) * 255);
	}
	return t;
}
function yt(e) {
	if (!(e instanceof Float32Array)) return vt(e);
	let t = new Uint8ClampedArray(e.length);
	for (let n = 0; n < e.length; n++) t[n] = Math.round(Math.min(1, Math.max(0, e[n])) * 255);
	return t;
}
function bt(e, t) {
	let n = e.rgba.slice();
	for (let r = 0; r < e.height; r++) {
		let i = e.top + r - t.top;
		for (let a = 0; a < e.width; a++) {
			let o = e.left + a - t.left, s = o >= 0 && o < t.width && i >= 0 && i < t.height ? t.data[(i * t.width + o) * 4] : t.defaultColor, c = (r * e.width + a) * 4 + 3;
			n[c] = Math.round(n[c] * s / 255);
		}
	}
	return n;
}
function xt(e) {
	let t = [], n = 0, r = (e, i, a) => {
		for (let o of e) {
			let e = i && !o.hidden, s = a * (o.opacity ?? 1);
			o.children ? (n++, r(o.children, e, s), n++) : t.push({
				node: o,
				visible: e,
				opacity: s,
				recordIndex: n++
			});
		}
	};
	return r(e, !0, 1), t;
}
// src/format/psd/decode.ts
var St = [
	56,
	66,
	80,
	83
];
function Ct(e) {
	return e.length >= 4 && St.every((t, n) => e[n] === t);
}
var wt = !1;
function Tt() {
	wt || (wt = !0, (0, pt.initializeCanvas)((e, t) => {
		if (typeof document > "u") throw Error("canvas を作成できない環境です");
		let n = document.createElement("canvas");
		return n.width = e, n.height = t, n;
	}, (e, t) => ({
		width: e,
		height: t,
		data: new Uint8ClampedArray(e * t * 4)
	})));
}
var Et = mt * 8, Dt = {
	useImageData: !0,
	skipThumbnail: !0,
	skipLinkedFilesData: !0
};
function Ot(e, t) {
	return Tt(), (0, pt.readPsd)(e, {
		...Dt,
		totalMemoryLimit: Et,
		...t
	});
}
function kt(e) {
	let t = Ot(e, {
		skipLayerImageData: !0,
		skipCompositeImageData: !0
	});
	return {
		width: t.width,
		height: t.height,
		layerCount: xt(t.children ?? []).length
	};
}
function At(e) {
	return e.realMask ? e.realMask : e.mask && !e.mask.fromVectorData ? e.mask : void 0;
}
function jt(e) {
	let t = e.left ?? 0, n = e.top ?? 0, r = Math.max(0, (e.right ?? 0) - t), i = Math.max(0, (e.bottom ?? 0) - n), a = e.imageData, o = a && a.width === r && a.height === i;
	return {
		left: t,
		top: n,
		width: o ? r : 0,
		height: o ? i : 0,
		data: o ? yt(a.data) : /* @__PURE__ */ new Uint8ClampedArray(),
		defaultColor: e.defaultColor ?? 0
	};
}
function Mt(e, t, n) {
	let r = {
		name: e.name ?? "",
		visible: t,
		opacity: n,
		blendMode: gt(e.blendMode),
		locked: _t(e.protected)
	}, i = e.imageData, a = e.left ?? 0, o = e.top ?? 0;
	if (!i || i.width === 0 || i.height === 0) return {
		...r,
		left: a,
		top: o,
		width: 0,
		height: 0,
		rgba: /* @__PURE__ */ new Uint8ClampedArray()
	};
	let s = {
		left: a,
		top: o,
		width: i.width,
		height: i.height,
		rgba: vt(i.data)
	}, c = At(e), l = c && !c.disabled ? bt(s, jt(c)) : s.rgba;
	return {
		...r,
		...s,
		rgba: l
	};
}
function Nt(e) {
	let t = Ot(e, { skipCompositeImageData: !0 }), n = xt(t.children ?? []), r = t.imageResources?.layerState, i = r === void 0 ? -1 : n.findIndex((e) => e.recordIndex === r);
	return {
		width: t.width,
		height: t.height,
		layers: n.map((e) => Mt(e.node, e.visible, e.opacity)),
		activeIndex: i >= 0 ? i : null
	};
}
function Pt(e) {
	let t = Ot(e, { skipLayerImageData: !0 }), n = t.imageData;
	return !n || n.width !== t.width || n.height !== t.height ? null : {
		width: n.width,
		height: n.height,
		rgba: vt(n.data)
	};
}
// src/format/psd/bounds.ts
function Ft(e, t, n) {
	let r = n, i = t, a = 0, o = 0;
	for (let s = 0; s < n; s++) for (let n = 0; n < t; n++) e[(s * t + n) * 4 + 3] !== 0 && (s < r && (r = s), n < i && (i = n), s >= a && (a = s + 1), n >= o && (o = n + 1));
	return r < a ? {
		top: r,
		left: i,
		bottom: a,
		right: o
	} : null;
}
// src/format/psd/packbits.ts
var It = 128, Lt = 3;
function Rt(e, t) {
	let n = e[t], r = 1;
	for (; r < It && t + r < e.length && e[t + r] === n;) r++;
	return r;
}
function zt(e) {
	let t = new Uint8Array(e.length + Math.ceil(e.length / It)), n = 0, r = 0;
	for (; r < e.length;) {
		let i = Rt(e, r);
		if (i >= Lt) {
			t[n++] = 257 - i, t[n++] = e[r], r += i;
			continue;
		}
		let a = r + 1;
		for (; a < e.length && a - r < It && Rt(e, a) < Lt;) a++;
		t[n++] = a - r - 1, t.set(e.subarray(r, a), n), n += a - r, r = a;
	}
	return t.slice(0, n);
}
// src/format/psd/srgb-icc.ts
var Bt = "AAAByGxjbXMCEAAAbW50clJHQiBYWVogB+IAAwAUAAkADgAdYWNzcE1TRlQAAAAAc2F3c2N0cmwAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1oYW5knZEAPUCAsD1AdCyBnqUijgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJZGVzYwAAAPAAAABfY3BydAAAAQwAAAAMd3RwdAAAARgAAAAUclhZWgAAASwAAAAUZ1hZWgAAAUAAAAAUYlhZWgAAAVQAAAAUclRSQwAAAWgAAABgZ1RSQwAAAWgAAABgYlRSQwAAAWgAAABgZGVzYwAAAAAAAAAFdVJHQgAAAAAAAAAAAAAAAHRleHQAAAAAQ0MwAFhZWiAAAAAAAADzVAABAAAAARbJWFlaIAAAAAAAAG+gAAA48gAAA49YWVogAAAAAAAAYpYAALeJAAAY2lhZWiAAAAAAAAAkoAAAD4UAALbEY3VydgAAAAAAAAAqAAAAfAD4AZwCdQODBMkGTggSChgMYg70Ec8U9hhqHC4gQySsKWoufjPrObM/1kZXTTZUdlwXZB1shnVWfo2ILJI2nKunjLLbvpnKx9dl5Hfx+f//";
function Vt() {
	let e = atob(Bt);
	return Uint8Array.from(e, (e) => e.charCodeAt(0));
}
// src/format/psd/writer.ts
var Ht = class {
	#e = /* @__PURE__ */ new Uint8Array(1024);
	#t = new DataView(this.#e.buffer);
	offset = 0;
	#n(e) {
		let t = this.offset + e;
		if (t <= this.#e.length) return;
		let n = this.#e.length * 2;
		for (; n < t;) n *= 2;
		let r = new Uint8Array(n);
		r.set(this.#e.subarray(0, this.offset)), this.#e = r, this.#t = new DataView(r.buffer);
	}
	u8(e) {
		this.#n(1), this.#t.setUint8(this.offset, e), this.offset += 1;
	}
	u16(e) {
		this.#n(2), this.#t.setUint16(this.offset, e), this.offset += 2;
	}
	i16(e) {
		this.#n(2), this.#t.setInt16(this.offset, e), this.offset += 2;
	}
	u32(e) {
		this.#n(4), this.#t.setUint32(this.offset, e), this.offset += 4;
	}
	i32(e) {
		this.#n(4), this.#t.setInt32(this.offset, e), this.offset += 4;
	}
	ascii(e) {
		for (let t = 0; t < e.length; t++) this.u8(e.charCodeAt(t));
	}
	bytes(e) {
		this.#n(e.length), this.#e.set(e, this.offset), this.offset += e.length;
	}
	section(e, t) {
		let n = this.offset;
		this.u32(0);
		let r = this.offset;
		for (t(); (this.offset - r) % e !== 0;) this.u8(0);
		let i = this.offset - r;
		Ut(i), this.#t.setUint32(n, i);
	}
	result() {
		return this.#e.slice(0, this.offset);
	}
};
function Ut(e) {
	if (e > 4294967295) throw Error(`PSD のセクションが 4 GB を超えるため、書き出せません(${e} バイト)`);
}
// src/format/psd/encode.ts
var Wt = {
	normal: "norm",
	multiply: "mul ",
	screen: "scrn",
	overlay: "over",
	darken: "dark",
	lighten: "lite"
}, Gt = 3, Kt = 1;
function qt(e, t, n, r, i, a) {
	let o = new Uint8Array(a - i);
	for (let s = i; s < a; s++) o[s - i] = e[(r * t + s) * 4 + n];
	return o;
}
var Jt = [
	{
		id: -1,
		offset: 3
	},
	{
		id: 0,
		offset: 0
	},
	{
		id: 1,
		offset: 1
	},
	{
		id: 2,
		offset: 2
	}
];
function Yt(e, t, n) {
	return Jt.map(({ id: r, offset: i }) => {
		if (!n) return {
			id: r,
			rows: [],
			length: 2
		};
		let a = [];
		for (let r = n.top; r < n.bottom; r++) a.push(zt(qt(t.rgba, e.width, i, r, n.left, n.right)));
		let o = a.reduce((e, t) => e + t.length, 0);
		return {
			id: r,
			rows: a,
			length: 2 + a.length * 2 + o
		};
	});
}
function Xt(e, t, n) {
	let r = Array.from(t.slice(0, 255), (e) => {
		let t = e.charCodeAt(0);
		return t < 128 ? t : 63;
	});
	e.u8(r.length);
	for (let t of r) e.u8(t);
	for (let t = r.length + 1; t % n !== 0; t++) e.u8(0);
}
function Zt(e, t, n, r) {
	e.ascii("8BIM"), e.ascii(t), e.section(n, r);
}
var Qt = 2;
function $t(e, t, n) {
	let r = t.layers.map((e) => {
		let n = Ft(e.rgba, t.width, t.height);
		return {
			layer: e,
			bounds: n,
			channels: Yt(t, e, n)
		};
	});
	Ut(r.reduce((e, t) => e + t.channels.reduce((e, t) => e + t.length, 0), 0)), e.i16(n ? -t.layers.length : t.layers.length);
	for (let { layer: t, bounds: n, channels: i } of r) {
		e.i32(n?.top ?? 0), e.i32(n?.left ?? 0), e.i32(n?.bottom ?? 0), e.i32(n?.right ?? 0), e.u16(i.length);
		for (let t of i) e.i16(t.id), e.u32(t.length);
		e.ascii("8BIM"), e.ascii(Wt[t.blendMode]), e.u8(Math.round(t.opacity * 255)), e.u8(0), e.u8(8 | (t.visible ? 0 : 2)), e.u8(0), e.section(1, () => {
			e.u32(0), e.u32(0), Xt(e, t.name, 4), Zt(e, "luni", 4, () => {
				e.u32(t.name.length);
				for (let n = 0; n < t.name.length; n++) e.u16(t.name.charCodeAt(n));
			}), Zt(e, "lspf", 2, () => e.u32(t.locked ? Qt : 0));
		});
	}
	for (let { channels: t } of r) for (let n of t) if (n.rows.length === 0) e.u16(0);
	else {
		e.u16(Kt);
		for (let t of n.rows) e.u16(t.length);
		for (let t of n.rows) e.bytes(t);
	}
}
function en(e) {
	for (let t = 3; t < e.length; t += 4) if (e[t] !== 255) return !0;
	return !1;
}
function tn(e) {
	let t = e.slice();
	for (let e = 0; e < t.length; e += 4) {
		let n = t[e + 3];
		if (n !== 255) for (let r = 0; r < 3; r++) t[e + r] = Math.round((t[e + r] * n + 255 * (255 - n)) / 255);
	}
	return t;
}
function nn(e, t, n, r) {
	let i = r.flatMap((e) => Array.from({ length: t.height }, (r, i) => zt(qt(n, t.width, e, i, 0, t.width))));
	e.u16(Kt);
	for (let t of i) e.u16(t.length);
	for (let t of i) e.bytes(t);
}
function rn(e, t, n) {
	e.ascii("8BIM"), e.u16(t), e.u16(0), e.section(2, n);
}
var an = 1 / 65536, on = 32767, sn = 1005, cn = 1024, ln = 1039, un = 1, dn = 1;
function fn(e, t) {
	let n = Math.round(Math.min(on, Math.max(an, t.dpi)) * 65536);
	rn(e, sn, () => {
		for (let t = 0; t < 2; t++) e.u32(n), e.u16(un), e.u16(dn);
	}), rn(e, ln, () => e.bytes(Vt())), rn(e, cn, () => e.u16(t.activeIndex));
}
var pn = 3e4;
function mn(e, t) {
	if (e > 3e4 || t > 3e4) throw RangeError(`PSD の幅・高さは ${pn} ピクセルまでです(${e} x ${t} ピクセル)`);
}
var hn = 32767;
function gn(e) {
	if (e > 32767) throw Error(`PSD に記録できるレイヤーは ${hn} 枚までのため、書き出せません(${e} 枚)`);
}
function _n(e) {
	mn(e.width, e.height), gn(e.layers.length);
	let t = en(e.composite), n = t ? [
		0,
		1,
		2,
		3
	] : [
		0,
		1,
		2
	], r = new Ht();
	r.ascii("8BPS"), r.u16(1);
	for (let e = 0; e < 6; e++) r.u8(0);
	return r.u16(n.length), r.u32(e.height), r.u32(e.width), r.u16(8), r.u16(Gt), r.section(1, () => {}), r.section(1, () => fn(r, e)), r.section(2, () => {
		r.section(4, () => {
			e.layers.length > 0 && $t(r, e, t);
		}), r.u32(0);
	}), nn(r, e, t ? tn(e.composite) : e.composite, n), r.result();
}
// src/input/eyedropper.ts
var vn = (e) => Math.round(e).toString(16).padStart(2, "0");
function yn(e) {
	if ((e[3] ?? 0) === 0) return null;
	let t = e[0] ?? 0, n = e[1] ?? 0, r = e[2] ?? 0;
	return `#${vn(t)}${vn(n)}${vn(r)}`;
}
function bn(e, t) {
	let n = Math.floor(e.x), r = Math.floor(e.y);
	return n >= 0 && r >= 0 && n < t.width && r < t.height ? {
		x: n,
		y: r
	} : null;
}
// src/input/policy.ts
function xn(e) {
	return !e.pressureEnabled || e.pointerType !== "pen" ? e.lineWidth : e.lineWidth * Math.min(1, Math.max(e.pressure, .1));
}
function Sn(e) {
	return e.activeStrokePointerId !== null && e.pointerId === e.activeStrokePointerId ? "restart" : e.readOnly && !e.nonEditing || !ge.includes(e.pointerType) || !e.pointerTypes.includes(e.pointerType) || e.palmRejection && e.pointerType === "touch" && e.penDetected || !e.layerDrawable && !e.nonEditing ? "ignore" : e.activeStrokePointerType === null ? "start" : e.palmRejection && e.activeStrokePointerType === "touch" && e.pointerType === "pen" ? "replace" : "ignore";
}
function Cn(e, t, n, r, i) {
	let a = n.width > 0 ? r / n.width : 1, o = n.height > 0 ? i / n.height : 1;
	return {
		x: (e - n.left) * a,
		y: (t - n.top) * o
	};
}
function wn(e, t) {
	let n = e[0];
	if (!n) return null;
	let r = Infinity, i = Infinity, a = -Infinity, o = -Infinity, s = (e, t, n) => {
		r = Math.min(r, e - n), i = Math.min(i, t - n), a = Math.max(a, e + n), o = Math.max(o, t + n);
	};
	s(n.x, n.y, n.width / 2);
	for (let t = 1; t < e.length; t++) {
		let n = e[t - 1], r = e[t], i = (n.width + r.width) / 4;
		s(n.x, n.y, i), s(r.x, r.y, i);
	}
	let c = (e, t) => Math.min(t, Math.max(0, e)), l = c(Math.floor(r - 1), t.width), u = c(Math.floor(i - 1), t.height), d = c(Math.ceil(a + 1), t.width), f = c(Math.ceil(o + 1), t.height);
	return {
		x: l,
		y: u,
		width: d - l,
		height: f - u
	};
}
function Tn(e) {
	return e.isStrokePointer ? e.pointerType === "mouse" && e.buttons === 0 ? "finish" : "extend" : "ignore";
}
function En(e) {
	return e.readOnly && !e.nonEditing || !e.pointerTypes.includes("pen") ? !1 : e.touchTypes.includes("stylus");
}
function Dn(e, t) {
	return e && t ? "intersect" : e ? "add" : t ? "subtract" : "replace";
}
function On(e, t, n) {
	let r = (e) => Math.round(e) + 0;
	return n ? Math.abs(e) >= Math.abs(t) ? {
		dx: r(e),
		dy: 0
	} : {
		dx: 0,
		dy: r(t)
	} : {
		dx: r(e),
		dy: r(t)
	};
}
// src/model/History.ts
var kn = class {
	limit;
	onChange = null;
	done = [];
	undone = [];
	constructor(e) {
		this.limit = e;
	}
	push(e) {
		this.done.push(e), this.done.length > this.limit && this.done.shift(), this.undone.length = 0, this.onChange?.();
	}
	undo() {
		let e = this.done.pop();
		return e ? (e.undo(), this.undone.push(e), this.onChange?.(), !0) : !1;
	}
	redo() {
		let e = this.undone.pop();
		return e ? (e.redo(), this.done.push(e), this.onChange?.(), !0) : !1;
	}
	canUndo() {
		return this.done.length > 0;
	}
	canRedo() {
		return this.undone.length > 0;
	}
	clear() {
		this.done.length = 0, this.undone.length = 0, this.onChange?.();
	}
}, An = ["canvas", "scale"], jn = [
	"top-left",
	"top",
	"top-right",
	"left",
	"center",
	"right",
	"bottom-left",
	"bottom",
	"bottom-right"
], Mn = ["smooth", "nearest"];
function Nn(e) {
	if (e === void 0 && (e = {}), typeof e != "object" || !e || Array.isArray(e)) throw TypeError("options にはオブジェクトを指定してください");
	let t = e;
	return {
		mode: t.mode === void 0 ? "canvas" : _e(t.mode, An, "mode"),
		anchor: t.anchor === void 0 ? "center" : _e(t.anchor, jn, "anchor"),
		interpolation: t.interpolation === void 0 ? "smooth" : _e(t.interpolation, Mn, "interpolation")
	};
}
function Pn(e) {
	return {
		x: e.endsWith("left") ? 0 : e.endsWith("right") ? 1 : .5,
		y: e.startsWith("top") ? 0 : e.startsWith("bottom") ? 1 : .5
	};
}
function Fn(e, t, n) {
	let r = Pn(n);
	return {
		x: Math.floor((t.width - e.width) * r.x),
		y: Math.floor((t.height - e.height) * r.y)
	};
}
// src/render/resample.ts
function In(e, t) {
	let n = new Int32Array(t);
	for (let r = 0; r < t; r++) n[r] = Math.min(e - 1, Math.floor((2 * r + 1) * e / (2 * t)));
	return n;
}
function Ln(e, t, n, r, i) {
	let a = new Uint8ClampedArray(r * i * 4), o = In(t, r), s = In(n, i), c = e.byteOffset % 4 == 0 ? e : e.slice(), l = new Uint32Array(c.buffer, c.byteOffset, t * n), u = new Uint32Array(a.buffer);
	for (let e = 0; e < i; e++) {
		let n = s[e] * t, i = e * r;
		for (let e = 0; e < r; e++) u[i + e] = l[n + o[e]];
	}
	return a;
}
// src/model/LayerStack.ts
var Rn = class {
	locale = "ja";
	list = [];
	activeLayerId = "";
	nameCounter = 0;
	idCounter = 0;
	usedIds = /* @__PURE__ */ new Set();
	get layers() {
		return this.list;
	}
	get activeId() {
		return this.activeLayerId;
	}
	get active() {
		return this.require(this.activeLayerId);
	}
	create(e, t = {}, n) {
		this.nameCounter++;
		let r = n ?? this.newId();
		return this.usedIds.add(r), {
			id: r,
			surface: e,
			name: t.name ?? F(this.locale, this.nameCounter),
			visible: t.visible ?? !0,
			opacity: t.opacity ?? 1,
			locked: t.locked ?? !1,
			blendMode: t.blendMode ?? "normal"
		};
	}
	newId() {
		let e;
		do
			e = `layer-${++this.idCounter}`;
		while (this.usedIds.has(e));
		return e;
	}
	insert(e, t) {
		this.list.splice(t, 0, e);
	}
	remove(e) {
		let t = this.indexOf(e);
		return this.list.splice(t, 1), t;
	}
	move(e, t) {
		let n = this.indexOf(e), [r] = this.list.splice(n, 1);
		this.list.splice(t, 0, r);
	}
	indexOf(e) {
		let t = this.list.findIndex((t) => t.id === e);
		return t < 0 && this.require(e), t;
	}
	get(e) {
		return this.list.find((t) => t.id === e) ?? null;
	}
	require(e) {
		if (typeof e != "string") throw TypeError("layerId には文字列を指定してください");
		let t = this.get(e);
		if (!t) throw RangeError(`存在しないレイヤー ID です: ${e}`);
		return t;
	}
	setActive(e) {
		this.require(e), this.activeLayerId = e;
	}
	info() {
		return this.list.map((e) => zn(e));
	}
	setOrder(e, t) {
		this.list = [...e], this.setActive(t);
	}
	replaceAll(e, t) {
		this.setOrder(e, t), this.nameCounter = e.length;
	}
};
function zn(e) {
	return {
		id: e.id,
		name: e.name,
		visible: e.visible,
		opacity: e.opacity,
		locked: e.locked,
		blendMode: e.blendMode
	};
}
// src/render/color.ts
var Bn = null;
function Vn(e) {
	if (Bn ??= document.createElement("canvas").getContext("2d"), !Bn) return !0;
	Bn.fillStyle = "#000000", Bn.fillStyle = e;
	let t = Bn.fillStyle;
	return Bn.fillStyle = "#ffffff", Bn.fillStyle = e, t === Bn.fillStyle;
}
function Hn(e, t) {
	if (!Vn(e)) throw RangeError(`${t} に CSS カラーとして解釈できない値が指定されました: ${e}`);
	return e;
}
// src/render/blend.ts
function Un(e) {
	return e === "normal" ? "source-over" : e;
}
// src/render/surface.ts
function Wn(e) {
	let t = e.getContext("2d");
	if (!t) throw Error("canvas の 2D コンテキストを取得できません");
	return t;
}
function Gn(e, t) {
	let n = document.createElement("canvas");
	return n.width = e, n.height = t, n;
}
function Kn(e) {
	let t = Gn(e.width, e.height);
	return Wn(t).drawImage(e, 0, 0), t;
}
function qn(e, t) {
	let n = Gn(t.width, t.height);
	return Wn(n).drawImage(e, t.x, t.y, t.width, t.height, 0, 0, t.width, t.height), n;
}
function Jn(e, t, n) {
	let r = Wn(e);
	r.save(), r.setTransform(1, 0, 0, 1, 0, 0), r.globalAlpha = 1, r.globalCompositeOperation = "source-over", r.clearRect(n.x, n.y, n.width, n.height), r.drawImage(t, n.x, n.y), r.restore();
}
function Yn(e, t) {
	Jn(e, t, {
		x: 0,
		y: 0,
		width: e.width,
		height: e.height
	});
}
function Xn(e) {
	let t = Wn(e);
	t.save(), t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, e.width, e.height), t.restore();
}
function Zn(e, t) {
	e.save(), e.setTransform(1, 0, 0, 1, 0, 0), e.globalAlpha = t.opacity, e.globalCompositeOperation = Un(t.blendMode), e.drawImage(t.surface, 0, 0), e.restore();
}
function Qn(e, t, n) {
	let r = Wn(e);
	r.save(), r.setTransform(1, 0, 0, 1, 0, 0), r.globalAlpha = 1, r.globalCompositeOperation = "source-over", r.clearRect(0, 0, e.width, e.height), n !== null && (r.fillStyle = n, r.fillRect(0, 0, e.width, e.height)), r.restore();
	for (let e of t) e.visible && Zn(r, e);
}
function $n(e, t, n) {
	return new Promise((r, i) => {
		e.toBlob((e) => e ? r(e) : i(/* @__PURE__ */ Error("画像を書き出せませんでした")), t, n);
	});
}
// src/render/selection.ts
var er = {
	mask: null,
	floating: null
}, tr = /* @__PURE__ */ new WeakMap();
function nr(e) {
	let t = tr.get(e);
	return t || (t = new Path2D(z(e)), tr.set(e, t)), t;
}
function rr(e, t, n) {
	let r = Wn(e);
	r.save(), r.setTransform(1, 0, 0, 1, 0, 0), r.globalAlpha = 1, r.globalCompositeOperation = "source-over", r.clip(nr(t)), n(r), r.restore();
}
function ir(e, t) {
	let n = Gn(t.width, t.height), r = Wn(n);
	return r.translate(-t.x, -t.y), r.clip(nr(t)), r.drawImage(e, 0, 0), n;
}
function ar(e, t) {
	rr(e, t, (e) => e.clearRect(t.x, t.y, t.width, t.height));
}
function or(e, t, n) {
	let r = Gn(t.width, t.height), i = Wn(r);
	return i.translate(-t.x, -t.y), n && i.clip(nr(n)), i.drawImage(e, 0, 0), r;
}
function sr(e, t = e.x, n = e.y) {
	return {
		x: t,
		y: n,
		width: e.image.width,
		height: e.image.height
	};
}
function cr(e, t, n) {
	let r = Kn(e.surface);
	if (t) {
		let i = ir(e.surface, t);
		return n || ar(r, t), {
			layer: e,
			base: r,
			image: i,
			x: t.x,
			y: t.y
		};
	}
	let i = Kn(e.surface);
	return n || Wn(r).clearRect(0, 0, r.width, r.height), {
		layer: e,
		base: r,
		image: i,
		x: 0,
		y: 0
	};
}
function lr(e, t, n) {
	let r = Math.max(0, Math.min(e.x, t.x)), i = Math.max(0, Math.min(e.y, t.y)), a = Math.min(n.width, Math.max(e.x + e.width, t.x + t.width)), o = Math.min(n.height, Math.max(e.y + e.height, t.y + t.height));
	return a <= r || o <= i ? null : {
		x: r,
		y: i,
		width: a - r,
		height: o - i
	};
}
function ur(e, t, n, r) {
	if (!r) return;
	let i = Wn(e.layer.surface);
	i.save(), i.setTransform(1, 0, 0, 1, 0, 0), i.globalAlpha = 1, i.globalCompositeOperation = "source-over", i.beginPath(), i.rect(r.x, r.y, r.width, r.height), i.clip(), i.clearRect(r.x, r.y, r.width, r.height), i.drawImage(e.base, 0, 0), i.drawImage(e.image, t, n), i.restore();
}
// src/render/SelectionOverlay.ts
var dr = "http://www.w3.org/2000/svg", fr = 4, pr = /* @__PURE__ */ new WeakMap();
function mr(e) {
	let t = pr.get(e.data);
	return t === void 0 && (t = he({
		...e,
		x: 0,
		y: 0
	}), pr.set(e.data, t)), t;
}
var hr = 600, gr = class {
	el;
	#e;
	#t;
	constructor(e) {
		let t = (t) => {
			let n = e.createElementNS(dr, "path");
			return n.setAttribute("fill", "none"), n.setAttribute("stroke", t), n.setAttribute("stroke-width", "1"), n.setAttribute("vector-effect", "non-scaling-stroke"), n.setAttribute("shape-rendering", "crispEdges"), n;
		};
		this.#e = t("#ffffff"), this.#t = t("#000000"), this.#t.setAttribute("stroke-dasharray", `${fr} ${fr}`), this.el = e.createElementNS(dr, "g"), this.el.appendChild(this.#e), this.el.appendChild(this.#t);
	}
	set(e, t = 0, n = 0) {
		this.#e.setAttribute("d", e), this.#t.setAttribute("d", e), t === 0 && n === 0 ? this.el.removeAttribute("transform") : this.el.setAttribute("transform", `translate(${t} ${n})`);
	}
	setStroke(e, t) {
		let n = String(1 / e), r = fr / e;
		this.#e.setAttribute("stroke-width", n), this.#t.setAttribute("stroke-width", n), this.#t.setAttribute("stroke-dasharray", `${r} ${r}`), this.#t.setAttribute("stroke-dashoffset", String(t / e));
	}
}, _r = class {
	el;
	#e;
	#t;
	#n;
	#r;
	#i = !1;
	#a = !1;
	#o = 0;
	#s = 0;
	#c = NaN;
	constructor(e) {
		let t = e.createElementNS(dr, "svg");
		t.style.position = "absolute", t.style.display = "block", t.style.pointerEvents = "none", t.style.overflow = "visible", t.setAttribute("aria-hidden", "true"), t.setAttribute("preserveAspectRatio", "none"), this.#n = e.defaultView;
		let n = this.#n?.matchMedia("(prefers-reduced-motion: reduce)").matches ?? !1;
		this.#r = !n, this.#e = new gr(e), this.#t = new gr(e), t.appendChild(this.#e.el), t.appendChild(this.#t.el), this.el = t, this.#l();
	}
	setSize(e, t, n, r) {
		this.el.setAttribute("viewBox", `0 0 ${e} ${t}`), this.el.style.width = `${n}px`, this.el.style.height = `${r}px`, this.el.style.marginTop = `${-r}px`;
	}
	setMask(e) {
		this.#i = e !== null, e ? this.#e.set(mr(e), e.x, e.y) : this.#e.set(""), this.#l();
	}
	setPreview(e) {
		this.#a = e !== null, this.#t.set(e ?? ""), this.#l();
	}
	dispose() {
		this.#o && this.#n?.cancelAnimationFrame(this.#o), this.#o = 0;
	}
	#l() {
		let e = this.#i || this.#a;
		this.el.style.visibility = e ? "visible" : "hidden", e && !this.#o && this.#n && (this.#o = this.#n.requestAnimationFrame(this.#u));
	}
	#u = (e) => {
		if (this.#o = 0, !(this.#i || this.#a)) return;
		let t = parseFloat(this.el.style.width), n = this.el.getBoundingClientRect().width, r = t > 0 && n > 0 ? n / t : 1, i = this.#r ? -(e / hr % 1) * fr * 2 : 0;
		(r !== this.#s || i !== this.#c) && (this.#s = r, this.#c = i, this.#e.setStroke(r, i), this.#t.setStroke(r, i)), this.#o = this.#n.requestAnimationFrame(this.#u);
	};
};
// src/brush/input.ts
function vr(e) {
	if (typeof e.altitudeAngle == "number" && typeof e.azimuthAngle == "number") return {
		altitude: e.altitudeAngle,
		azimuth: e.azimuthAngle
	};
	let { tiltX: t, tiltY: n } = e;
	if (t === 0 && n === 0) return {
		altitude: Math.PI / 2,
		azimuth: 0
	};
	let r = Math.tan(t * Math.PI / 180), i = Math.tan(n * Math.PI / 180), a;
	return t === 0 ? a = n > 0 ? Math.PI / 2 : 3 * Math.PI / 2 : n === 0 ? a = t > 0 ? 0 : Math.PI : (a = Math.atan2(i, r), a < 0 && (a += 2 * Math.PI)), {
		altitude: Math.atan(1 / Math.hypot(r, i)),
		azimuth: a
	};
}
var yr = 3, br = .15, xr = 1.5, Sr = 40, Cr = 4, wr = class {
	#e = xr;
	#t = null;
	next(e) {
		let t = this.#t;
		if (this.#t = e, t) {
			let n = Math.max(e.t - t.t, Cr), r = Math.hypot(e.x - t.x, e.y - t.y) / n;
			this.#e += (r - this.#e) * (1 - Math.exp(-n / Sr));
		}
		return Math.min(1, Math.max(br, 1 - this.#e / yr));
	}
};
function Tr(e, t, n, r) {
	return e * (1 - n * (1 - t ** +r));
}
function Er(e, t, n) {
	return e * (1 - t * (1 - n));
}
function Dr(e, t) {
	let n = 1 - e / (Math.PI / 2);
	return Math.min(1, Math.max(0, n)) * t;
}
// src/brush/gpen.ts
function Or(e, t) {
	return t <= 0 || e >= t ? 1 : Math.sin(Math.PI / 2 * (Math.max(0, e) / t));
}
function kr(e, t, n, r) {
	if (e.length === 1) return [e[0].w / 2];
	let i = e.length > 0 ? e[e.length - 1].d : 0;
	return e.map((e) => {
		let a = e.w / 2 * Or(e.d, t);
		return r && (a *= Or(i - e.d, n)), a;
	});
}
function Ar(e, t, n, r, i, a) {
	let o = r - e, s = i - t, c = Math.hypot(o, s);
	if (c === 0 || c <= Math.abs(n - a)) return null;
	let l = Math.atan2(s, o), u = Math.acos((n - a) / c), d = [
		[e + n * Math.cos(l + u), t + n * Math.sin(l + u)],
		[r + a * Math.cos(l + u), i + a * Math.sin(l + u)],
		[r + a * Math.cos(l - u), i + a * Math.sin(l - u)],
		[e + n * Math.cos(l - u), t + n * Math.sin(l - u)]
	], f = 0;
	for (let e = 0; e < 4; e++) {
		let [t, n] = d[e], [r, i] = d[(e + 1) % 4];
		f += t * i - r * n;
	}
	return f >= 0 ? d : d.reverse();
}
// src/brush/smoothing.ts
var jr = 80, Mr = class {
	smoothing;
	#e = 0;
	#t = 0;
	#n = 0;
	#r = !1;
	constructor(e) {
		this.smoothing = e;
	}
	push(e, t, n) {
		let r = this.smoothing * jr;
		if (!this.#r || r <= 0) this.#e = e, this.#t = t;
		else {
			let i = 1 - Math.exp(-Math.max(0, n - this.#n) / r);
			this.#e += (e - this.#e) * i, this.#t += (t - this.#t) * i;
		}
		return this.#r = !0, this.#n = n, {
			x: this.#e,
			y: this.#t
		};
	}
	finish(e, t) {
		return this.#e = e, this.#t = t, {
			x: e,
			y: t
		};
	}
}, Nr = .5, Pr = class {
	opts;
	#e = new wr();
	#t;
	#n = null;
	#r = null;
	#i = 0;
	#a = 0;
	#o = 0;
	constructor(e) {
		this.opts = e, this.#t = new Mr(e.smoothing);
	}
	push(e) {
		let t = e.pressure === null ? this.#e.next({
			x: e.cx,
			y: e.cy,
			t: e.t
		}) : Math.min(1, Math.max(0, e.pressure)), { x: n, y: r } = this.#t.push(e.x, e.y, e.t);
		this.#r = e.tilt ? e.tilt.azimuth : null;
		let i = e.tilt ? Dr(e.tilt.altitude, this.opts.tilt) : 0;
		return this.#s(n, r, t, i, e.t);
	}
	finish(e) {
		let { x: t, y: n } = this.#t.finish(e.x, e.y), r = this.#n;
		return this.#s(t, n, r ? r.p : 1, r ? r.tilt : 0, e.t);
	}
	#s(e, t, n, r, i) {
		this.#n ? Math.hypot(e - this.#a, t - this.#o) >= Nr && (this.#i = Math.atan2(t - this.#o, e - this.#a), this.#a = e, this.#o = t) : (this.#a = e, this.#o = t);
		let a = {
			x: e,
			y: t,
			p: n,
			tilt: r,
			angle: this.#r ?? this.#i,
			t: i
		};
		return this.#n = a, a;
	}
}, Fr = class {
	minX = Infinity;
	minY = Infinity;
	maxX = -Infinity;
	maxY = -Infinity;
	include(e, t, n) {
		this.minX = Math.min(this.minX, e - n), this.minY = Math.min(this.minY, t - n), this.maxX = Math.max(this.maxX, e + n), this.maxY = Math.max(this.maxY, t + n);
	}
	merge(e) {
		this.minX = Math.min(this.minX, e.minX), this.minY = Math.min(this.minY, e.minY), this.maxX = Math.max(this.maxX, e.maxX), this.maxY = Math.max(this.maxY, e.maxY);
	}
	rect(e, t) {
		if (!(this.minX <= this.maxX)) return null;
		let n = Math.max(0, Math.floor(this.minX - 2)), r = Math.max(0, Math.floor(this.minY - 2)), i = Math.min(e, Math.ceil(this.maxX + 2)), a = Math.min(t, Math.ceil(this.maxY + 2));
		return i <= n || a <= r ? null : {
			x: n,
			y: r,
			width: i - n,
			height: a - r
		};
	}
};
// src/render/brush/engine.ts
function Ir(e, t, n, r, i, a = null) {
	let { x: o, y: s, width: c, height: l } = r, u = Wn(e);
	u.save(), u.setTransform(1, 0, 0, 1, 0, 0), a && u.clip(a), u.globalAlpha = 1, u.globalCompositeOperation = "source-over", u.clearRect(o, s, c, l), u.drawImage(t, o, s, c, l, o, s, c, l), u.globalAlpha = i, u.drawImage(n, o, s, c, l, o, s, c, l), u.restore();
}
// src/render/brush/gpen.ts
var Lr = 1.4, Rr = .25, zr = 2, Br = class {
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o;
	#s;
	#c = [];
	#l = new Fr();
	#u;
	#d;
	#f = 0;
	constructor(e) {
		this.#d = e.clip ?? null, this.#e = e.layer, this.#t = e.backup, this.#i = e.color, this.#o = e.lineWidth, this.#a = e.settings, this.#n = Gn(e.layer.width, e.layer.height);
		let t = [e.settings.taperStart, e.settings.taperEnd].filter((e) => e > 0);
		this.#u = Math.max(Rr * 2, Math.min(zr, ...t.map((e) => e / 2))), this.#r = Gn(e.layer.width, e.layer.height), this.#s = new Pr({
			smoothing: e.settings.smoothing,
			tilt: 0
		});
	}
	add(e) {
		let t = new Fr(), n = !1;
		for (let r of e) {
			let e = this.#s.push(r), i = Er(this.#a.opacity, this.#a.opacityPressure, e.p);
			i > this.#f && (this.#f = i, n = !0);
			let a = Tr(this.#o, e.p, this.#a.sizePressure, Lr), o = this.#p(e.x, e.y, a);
			o > 0 && this.#m(this.#c.length - o, t);
		}
		this.#_(n ? this.#l : t);
	}
	end(e) {
		if (e) {
			let t = this.#s.finish(e);
			this.#p(t.x, t.y, Tr(this.#o, t.p, this.#a.sizePressure, Lr));
		}
		if (this.#c.length === 2) {
			let [e, t] = this.#c;
			this.#c.splice(1, 0, {
				x: (e.x + t.x) / 2,
				y: (e.y + t.y) / 2,
				w: (e.w + t.w) / 2,
				d: (e.d + t.d) / 2
			});
		}
		let t = Wn(this.#n);
		t.save(), t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, this.#n.width, this.#n.height), t.restore();
		let n = kr(this.#c, this.#a.taperStart, this.#a.taperEnd, !0);
		this.#g((e) => {
			for (let t = 0; t < this.#c.length; t++) this.#h(e, n, t);
		}), this.#_(this.#l);
	}
	dirtyRect() {
		return this.#l.rect(this.#e.width, this.#e.height);
	}
	#p(e, t, n) {
		let r = this.#c[this.#c.length - 1];
		if (this.#l.include(e, t, n / 2), !r) return this.#c.push({
			x: e,
			y: t,
			w: n,
			d: 0
		}), 1;
		let i = Math.hypot(e - r.x, t - r.y);
		if (i < Rr) return 0;
		let a = Math.ceil(i / this.#u);
		for (let o = 1; o <= a; o++) {
			let s = o / a;
			this.#c.push({
				x: r.x + (e - r.x) * s,
				y: r.y + (t - r.y) * s,
				w: r.w + (n - r.w) * s,
				d: r.d + i * s
			});
		}
		return a;
	}
	#m(e, t) {
		let n = Math.max(0, e - 1), r = this.#c.slice(n), i = r.map((e) => e.w / 2 * Or(e.d, this.#a.taperStart));
		this.#g((t) => {
			for (let r = e - n; r < i.length; r++) this.#h(t, i, r, n);
		});
		for (let e of r) t.include(e.x, e.y, e.w / 2);
	}
	#h(e, t, n, r = 0) {
		let i = this.#c[n + r], a = t[n];
		if (a > 0 && (e.moveTo(i.x + a, i.y), e.arc(i.x, i.y, a, 0, Math.PI * 2)), n === 0) return;
		let o = this.#c[n - 1 + r], s = Ar(o.x, o.y, t[n - 1], i.x, i.y, a);
		if (s) {
			e.moveTo(s[0][0], s[0][1]);
			for (let t = 1; t < 4; t++) e.lineTo(s[t][0], s[t][1]);
			e.closePath();
		}
	}
	#g(e) {
		let t = Wn(this.#n);
		t.save(), t.setTransform(1, 0, 0, 1, 0, 0), t.globalAlpha = 1, t.globalCompositeOperation = "source-over", t.fillStyle = "#000000", t.beginPath(), e(t), t.fill("nonzero"), t.restore();
	}
	#_(e) {
		let t = e.rect(this.#e.width, this.#e.height);
		if (!t) return;
		let { x: n, y: r, width: i, height: a } = t, o = Wn(this.#r);
		o.save(), o.setTransform(1, 0, 0, 1, 0, 0), o.globalAlpha = 1, o.beginPath(), o.rect(n, r, i, a), o.clip(), o.globalCompositeOperation = "copy", o.drawImage(this.#n, n, r, i, a, n, r, i, a), o.globalCompositeOperation = "source-in", o.fillStyle = this.#i, o.fillRect(n, r, i, a), o.restore(), Ir(this.#e, this.#t, this.#r, t, this.#f, this.#d);
	}
};
// src/brush/noise.ts
function Vr(e) {
	let t = e | 0;
	return () => {
		t = t + 1831565813 | 0;
		let e = Math.imul(t ^ t >>> 15, 1 | t);
		return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
var Hr = 256, Ur = 1.5;
Hr * Ur;
var Wr = {
	fine: {
		seed: 7901,
		octaves: [
			{
				period: 16,
				amp: .06
			},
			{
				period: 8,
				amp: .12
			},
			{
				period: 4,
				amp: .3
			},
			{
				period: 2,
				amp: .4
			}
		]
	},
	coarse: {
		seed: 7902,
		octaves: [
			{
				period: 64,
				amp: .08
			},
			{
				period: 32,
				amp: .12
			},
			{
				period: 16,
				amp: .18
			},
			{
				period: 8,
				amp: .22
			},
			{
				period: 4,
				amp: .22
			},
			{
				period: 2,
				amp: .18
			}
		]
	}
};
function Gr(e, t) {
	let n = new Float32Array(Hr * Hr), r = Vr(e);
	for (let { period: e, amp: i } of t) {
		let t = Hr / e, a = new Float32Array(t * t);
		for (let e = 0; e < a.length; e++) a[e] = r();
		for (let r = 0; r < Hr; r++) {
			let o = r / e, s = Math.floor(o), c = o - s, l = c * c * (3 - 2 * c), u = s % t * t, d = (s + 1) % t * t;
			for (let o = 0; o < Hr; o++) {
				let s = o / e, c = Math.floor(s), f = s - c, p = f * f * (3 - 2 * f), m = c % t, h = (c + 1) % t, g = a[u + m] + (a[u + h] - a[u + m]) * p, _ = a[d + m] + (a[d + h] - a[d + m]) * p;
				n[r * Hr + o] += (g + (_ - g) * l) * i;
			}
		}
	}
	return n;
}
function Kr(e) {
	let t = Array.from(e.keys()).sort((t, n) => e[t] - e[n] || t - n), n = new Float32Array(e.length);
	return t.forEach((e, r) => n[e] = r / (t.length - 1)), n;
}
function qr(e) {
	let t = /* @__PURE__ */ new Float32Array(147456);
	for (let n = 0; n < 384; n++) {
		let r = n / Ur, i = Math.floor(r), a = r - i, o = i % Hr * Hr, s = (i + 1) % Hr * Hr;
		for (let r = 0; r < 384; r++) {
			let i = r / Ur, c = Math.floor(i), l = i - c, u = c % Hr, d = (c + 1) % Hr, f = e[o + u] + (e[o + d] - e[o + u]) * l, p = e[s + u] + (e[s + d] - e[s + u]) * l;
			t[n * 384 + r] = f + (p - f) * a;
		}
	}
	return t;
}
var Jr = {};
function Yr(e) {
	let t = Jr[e];
	if (!t) {
		let { seed: n, octaves: r } = Wr[e];
		t = Kr(qr(Gr(n, r))), Jr[e] = t;
	}
	return t;
}
// src/brush/pencil.ts
function Xr(e, t) {
	return Math.min(1, Math.max(.05, .25 + .75 * e ** .8 - .4 * t));
}
function Zr(e, t) {
	let n = e / 2;
	return {
		rx: n * (1 + 3 * t * t),
		ry: n * (1 + .6 * t),
		density: 1 - .45 * t
	};
}
var Qr = .5, $r = .08;
function ei(e, t, n) {
	let r = Math.min(1, Math.max(0, (n - e) / (t - e)));
	return r * r * (3 - 2 * r);
}
function ti(e, t) {
	return Math.max(.5, Zr(e, t).rx * .3);
}
var ni = class {
	#e;
	#t;
	#n;
	#r;
	#i = Yr("fine");
	#a = new Fr();
	bounds = new Fr();
	constructor(e, t, n) {
		this.#e = e, this.#t = t, this.#n = n, this.#r = new Float32Array(e * t);
	}
	at(e, t) {
		return e < 0 || t < 0 || e >= this.#e || t >= this.#t ? 0 : this.#r[t * this.#e + e];
	}
	get data() {
		return this.#r;
	}
	takeDirty() {
		let e = this.#a;
		return this.#a = new Fr(), e;
	}
	dab(e, t, n) {
		if (!(t > 0)) return;
		let { rx: r, ry: i, density: a } = Zr(t, e.tilt), o = Math.max(.5, r), s = Math.max(.5, i), c = n * a * Math.min(1, r / o, i / s), l = Xr(e.p, e.tilt), u = 1 - l - $r, d = 1 - l + $r, f = this.#n, p = 1 - .07999999999999996 ** (ti(t, e.tilt) / Math.max(1, s * 2)), m = Math.cos(e.angle), h = Math.sin(e.angle), g = Math.max(o, s) + 1, _ = Math.min(o, s) < 1, v = Math.max(0, Math.floor(e.x - g)), y = Math.max(0, Math.floor(e.y - g)), b = Math.min(this.#e - 1, Math.ceil(e.x + g)), x = Math.min(this.#t - 1, Math.ceil(e.y + g)), S = this.#r, C = this.#i;
		for (let t = y; t <= x; t++) {
			let n = t + .5 - e.y, r = t % 384 * 384;
			for (let i = v; i <= b; i++) {
				let a = i + .5 - e.x, l = (a * m + n * h) / o, g = (-a * h + n * m) / s, v = l * l + g * g;
				if (v >= 1 && !_) continue;
				let y = Math.sqrt(v), b = y < 1 ? 1 - ei(Qr, 1, y) : 0, x = b, w = 1;
				if (_) {
					let e = Math.hypot(a, n), t = y > 0 ? e / y : Math.min(o, s), r = Math.min(1, Math.max(0, .5 - (e - t))), i = Math.min(1, Math.max(0, 1.5 - t));
					if (x = b + (+(r > 0) - b) * i, w = 1 + (r - 1) * i, x <= 0) continue;
				}
				let T = ei(u, d, C[r + i % 384]), E = c * w * (1 - f + f * T), D = t * this.#e + i, O = S[D];
				O < E && (S[D] = O + (E - O) * x * p);
			}
		}
		this.#a.include(e.x, e.y, g), this.bounds.include(e.x, e.y, g);
	}
}, ri = .25;
function ii(e, t, n) {
	let r = (t - e) % (2 * Math.PI);
	return r > Math.PI && (r -= 2 * Math.PI), r < -Math.PI && (r += 2 * Math.PI), e + r * n;
}
function ai(e, t, n) {
	return {
		x: e.x + (t.x - e.x) * n,
		y: e.y + (t.y - e.y) * n,
		p: e.p + (t.p - e.p) * n,
		tilt: e.tilt + (t.tilt - e.tilt) * n,
		angle: ii(e.angle, t.angle, n),
		t: e.t + (t.t - e.t) * n
	};
}
var oi = class {
	spacing;
	#e = null;
	#t = null;
	#n = 0;
	constructor(e) {
		this.spacing = e;
	}
	push(e, t) {
		let n = this.#e;
		if (this.#e = e, !n) {
			this.#t = e, t(e);
			return;
		}
		let r = Math.hypot(e.x - n.x, e.y - n.y);
		if (r === 0) return;
		let i = 0;
		for (;;) {
			let a = Math.max(ri, this.spacing(this.#t)) - this.#n;
			if (i + a > r + 1e-9) {
				this.#n += r - i;
				return;
			}
			i += a;
			let o = ai(n, e, Math.min(1, i / r));
			this.#t = o, this.#n = 0, t(o);
		}
	}
}, si = 1, ci = class {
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
	constructor(e) {
		this.#u = e.clip ?? null;
		let { width: t, height: n } = e.layer;
		this.#e = e.layer, this.#t = e.backup, this.#n = e.color, this.#i = e.lineWidth, this.#r = e.settings, this.#a = new Pr({
			smoothing: e.settings.smoothing,
			tilt: e.settings.tilt
		}), this.#o = new oi((e) => ti(this.#d(e), e.tilt)), this.#s = new ni(t, n, e.settings.grain), this.#c = Gn(t, n), this.#l = Gn(t, n);
	}
	add(e) {
		for (let t of e) this.#f(this.#a.push(t));
		this.#p();
	}
	end(e) {
		e && this.#f(this.#a.finish(e)), this.#p();
	}
	dirtyRect() {
		return this.#s.bounds.rect(this.#e.width, this.#e.height);
	}
	#d(e) {
		return Tr(this.#i, e.p, this.#r.sizePressure, si);
	}
	#f(e) {
		this.#o.push(e, (e) => {
			let t = Er(this.#r.opacity, this.#r.opacityPressure, e.p);
			this.#s.dab(e, this.#d(e), t);
		});
	}
	#p() {
		let e = this.#s.takeDirty().rect(this.#e.width, this.#e.height);
		if (!e) return;
		let { x: t, y: n, width: r, height: i } = e, a = new ImageData(r, i), o = a.data, s = this.#s.data, c = this.#e.width;
		for (let e = 0; e < i; e++) {
			let i = (n + e) * c + t, a = e * r * 4 + 3;
			for (let e = 0; e < r; e++, i++, a += 4) o[a] = Math.round(s[i] * 255);
		}
		Wn(this.#c).putImageData(a, t, n);
		let l = Wn(this.#l);
		l.save(), l.setTransform(1, 0, 0, 1, 0, 0), l.globalAlpha = 1, l.beginPath(), l.rect(t, n, r, i), l.clip(), l.globalCompositeOperation = "copy", l.drawImage(this.#c, t, n, r, i, t, n, r, i), l.globalCompositeOperation = "source-in", l.fillStyle = this.#n, l.fillRect(t, n, r, i), l.restore(), Ir(this.#e, this.#t, this.#l, e, 1, this.#u);
	}
}, li = 2e-4, ui = /* @__PURE__ */ new Float32Array(256);
for (let e = 0; e < 256; e++) {
	let t = e / 255;
	ui[e] = t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4;
}
var di = /* @__PURE__ */ new Float32Array(256);
for (let e = 0; e < 256; e++) di[e] = fi(ui[e]);
function fi(e) {
	let t = Math.max(li, Math.min(1, e));
	return (1 - t) * (1 - t) / (2 * t);
}
function pi(e) {
	return 1 + e - Math.sqrt(e * e + 2 * e);
}
var mi = 4096, hi = /* @__PURE__ */ new Uint8ClampedArray(4097);
for (let e = 0; e <= mi; e++) {
	let t = e / mi, n = t <= .0031308 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - .055;
	hi[e] = Math.round(n * 255);
}
function gi(e) {
	let t = pi(e), n = hi[t <= 0 ? 0 : t >= 1 ? mi : t * mi + .5 | 0];
	return n < 255 && Math.abs(di[n + 1] - e) < Math.abs(di[n] - e) ? n++ : n > 0 && Math.abs(di[n - 1] - e) < Math.abs(di[n] - e) && n--, n;
}
function _i(e, t, n) {
	let r = Math.max(1, e / 2);
	return {
		rx: r * (n ? 1 + 1.8 * t : 1.15),
		ry: r * (1 + .3 * t)
	};
}
var vi = 1, yi = 1500, bi = 2;
function xi(e) {
	return Math.ceil(e * yi / 16);
}
var $ = 16, Si = 160, Ci = 1e-4, wi = 1e-5, Ti = .24, Ei = 2, Di = .15, Oi = 1.6, ki = .006, Ai = 3, ji = .03, Mi = .08, Ni = .12, Pi = .24;
function Fi(e, t, n) {
	let r = Math.min(1, Math.max(0, (n - e) / (t - e)));
	return r * r * (3 - 2 * r);
}
var Ii = class {
	x;
	y;
	width;
	height;
	n;
	tw;
	th;
	w;
	pa;
	pr;
	pg;
	pb;
	da;
	dr;
	dg;
	db;
	placed;
	base;
	touched;
	orig;
	h;
	w2;
	pa2;
	pr2;
	pg2;
	pb2;
	constructor(e, t, n, r, i, a) {
		this.x = e, this.y = t, this.width = n, this.height = r;
		let o = n * r;
		this.n = o, this.tw = Math.ceil(n / $), this.th = Math.ceil(r / $);
		let s = () => new Float32Array(o);
		this.w = s(), this.pa = s(), this.pr = s(), this.pg = s(), this.pb = s(), this.da = s(), this.dr = s(), this.dg = s(), this.db = s(), this.placed = s(), this.base = s(), this.touched = new Uint8Array(o), this.orig = i, this.h = s();
		for (let i = 0; i < r; i++) {
			let r = (t + i) % 384 * 384;
			for (let t = 0; t < n; t++) this.h[i * n + t] = a[r + (e + t) % 384];
		}
		this.w2 = s(), this.pa2 = s(), this.pr2 = s(), this.pg2 = s(), this.pb2 = s();
		for (let e = 0; e < o; e++) {
			let t = i[e * 4 + 3] / 255;
			t !== 0 && (this.da[e] = t, this.base[e] = t, this.dr[e] = di[i[e * 4]] * t, this.dg[e] = di[i[e * 4 + 1]] * t, this.db[e] = di[i[e * 4 + 2]] * t);
		}
	}
	copyFrom(e) {
		let t = e.x - this.x, n = e.y - this.y, r = [
			"w",
			"pa",
			"pr",
			"pg",
			"pb",
			"da",
			"dr",
			"dg",
			"db",
			"placed",
			"base",
			"touched"
		];
		for (let i = 0; i < e.height; i++) {
			let a = i * e.width, o = (i + n) * this.width + t;
			for (let t of r) this[t].set(e[t].subarray(a, a + e.width), o);
		}
	}
}, Li = class {
	#e;
	#t;
	#n;
	#r = Yr("coarse");
	#i = null;
	#a;
	#o = /* @__PURE__ */ new Set();
	#s = /* @__PURE__ */ new Set();
	bounds = new Fr();
	#c = null;
	#l = 0;
	#u = null;
	#d = 0;
	#f;
	#p = !1;
	constructor(e) {
		this.#e = e;
		let { settings: t, color: n } = e;
		this.#t = new Pr({
			smoothing: t.smoothing,
			tilt: t.tilt
		}), this.#n = new oi((e) => Math.max(.75, this.#m(e).ry * .12)), this.#a = [
			di[n[0]],
			di[n[1]],
			di[n[2]]
		], this.#f = xi(t.water);
	}
	get drying() {
		return this.#u !== null && !this.#p;
	}
	add(e) {
		for (let t of e) this.#h(this.#t.push(t));
	}
	end(e, t) {
		this.#u === null && (e && this.#h(this.#t.finish(e)), this.#u = t, this.#f === 0 && this.#b());
	}
	advance(e, t = 3) {
		if (!this.drying) return 0;
		let n = Math.floor((e - this.#u) / 16) - this.#d, r = 0;
		for (; r < Math.min(n, t) && this.#d < this.#f; r++) this.#v(), this.#d++;
		return this.#d >= this.#f && this.#b(), r;
	}
	dryAll() {
		if (!this.#p) {
			for (this.#u === null && this.end(null, 0); this.#d < this.#f;) this.#v(), this.#d++;
			this.#b();
		}
	}
	takeChanged() {
		let e = this.#i;
		if (!e || this.#o.size === 0) return null;
		let t = new Fr();
		for (let n of this.#o) {
			let r = e.x + n % e.tw * $, i = e.y + Math.floor(n / e.tw) * $;
			t.include(r + $ / 2, i + $ / 2, $ / 2);
		}
		return this.#o.clear(), Ri(t, e);
	}
	render(e) {
		let t = new Uint8ClampedArray(e.width * e.height * 4), n = this.#i;
		for (let r = 0; r < e.height; r++) {
			let i = e.y + r;
			for (let a = 0; a < e.width; a++) {
				let o = e.x + a, s = (r * e.width + a) * 4;
				if (!n || o < n.x || i < n.y || o >= n.x + n.width || i >= n.y + n.height) {
					t.set(this.#e.read(o, i, 1, 1), s);
					continue;
				}
				let c = (i - n.y) * n.width + (o - n.x);
				if (!n.touched[c]) {
					t[s] = n.orig[c * 4], t[s + 1] = n.orig[c * 4 + 1], t[s + 2] = n.orig[c * 4 + 2], t[s + 3] = n.orig[c * 4 + 3];
					continue;
				}
				let l = n.pa[c] + n.da[c];
				l * 255 < .5 || (t[s] = gi((n.pr[c] + n.dr[c]) / l), t[s + 1] = gi((n.pg[c] + n.dg[c]) / l), t[s + 2] = gi((n.pb[c] + n.db[c]) / l), t[s + 3] = Math.round(Math.min(1, l) * 255));
			}
		}
		return t;
	}
	#m(e) {
		return _i(Tr(this.#e.lineWidth, e.p, this.#e.settings.sizePressure, vi), e.tilt, this.#e.pen);
	}
	#h(e) {
		this.#n.push(e, (e) => {
			this.#c === null && (this.#c = e.t);
			let t = Math.floor((e.t - this.#c) / 16) - this.#l;
			for (let e = 0; e < Math.min(t, bi); e++) this.#v();
			t > 0 && (this.#l += t), this.#_(e);
		});
	}
	#g(e, t, n, r) {
		let { width: i, height: a } = this.#e, o = this.#i, s = Math.max(0, e), c = Math.max(0, t), l = Math.min(i, n), u = Math.min(a, r);
		if (o && s >= o.x && c >= o.y && l <= o.x + o.width && u <= o.y + o.height) return o;
		let d = Math.max(0, Math.floor(e - Si)), f = Math.max(0, Math.floor(t - Si)), p = Math.min(i, Math.ceil(n + Si)), m = Math.min(a, Math.ceil(r + Si));
		o && (d = Math.min(d, o.x), f = Math.min(f, o.y), p = Math.max(p, o.x + o.width), m = Math.max(m, o.y + o.height));
		let h = p - d, g = m - f, _ = new Ii(d, f, h, g, this.#e.read(d, f, h, g), this.#r);
		if (o) {
			_.copyFrom(o);
			let e = (e) => {
				let t = /* @__PURE__ */ new Set();
				for (let n of e) {
					let e = n % o.tw * $ + o.x - _.x, r = Math.floor(n / o.tw) * $ + o.y - _.y;
					for (let n = Math.floor(r / $); n <= Math.floor((r + $ - 1) / $); n++) for (let r = Math.floor(e / $); r <= Math.floor((e + $ - 1) / $); r++) r < _.tw && n < _.th && t.add(n * _.tw + r);
				}
				return t;
			};
			this.#s = e(this.#s), this.#o = e(this.#o);
		}
		return this.#i = _, _;
	}
	#_(e) {
		let t = this.#e.settings, n = Tr(this.#e.lineWidth, e.p, t.sizePressure, vi);
		if (!(n > 0)) return;
		let r = Math.min(1, n / 2), { rx: i, ry: a } = this.#m(e), o = Math.max(i, a) + 1, { width: s, height: c } = this.#e;
		if (e.x + o <= 0 || e.y + o <= 0 || e.x - o >= s || e.y - o >= c) return;
		let l = this.#g(e.x - o, e.y - o, e.x + o, e.y + o), u = Math.cos(e.angle), d = Math.sin(e.angle), f = 1 - .09999999999999998 ** (Math.max(.75, a * .12) / Math.max(1, a * 2)), p = t.water * (.4 + .6 * e.p), m = Er(t.opacity, t.opacityPressure, e.p) * (this.#e.color[3] / 255) * r, h = Math.min(.9, t.mixing * Mi * f), g = t.granulation, _ = Math.max(l.x, Math.floor(e.x - o)), v = Math.max(l.y, Math.floor(e.y - o)), y = Math.min(l.x + l.width - 1, Math.ceil(e.x + o)), b = Math.min(l.y + l.height - 1, Math.ceil(e.y + o)), x = this.#a, S = l.h, C = 0, w = 0, T = 0, E = 0, D = 0;
		for (let t = v; t <= b; t++) {
			let n = t + .5 - e.y;
			for (let r = _; r <= y; r++) {
				let o = r + .5 - e.x, s = (o * u + n * d) / i, c = (-o * d + n * u) / a, f = s * s + c * c;
				if (f >= 1) continue;
				let _ = (t - l.y) * l.width + (r - l.x), v = S[_], y = (1 - Fi(.9, 1, Math.sqrt(f))) * (1 + .6 * g * (.5 - v));
				if (y <= 0) continue;
				l.touched[_] = 1, D += y;
				let b = l.da[_];
				if (h > 0 && b > 0) {
					let e = Math.min(.9, h * y);
					C += b * y, w += l.dr[_] * y, T += l.dg[_] * y, E += l.db[_] * y, l.pa[_] += b * e, l.pr[_] += l.dr[_] * e, l.pg[_] += l.dg[_] * e, l.pb[_] += l.db[_] * e, l.da[_] = b * (1 - e), l.dr[_] *= 1 - e, l.dg[_] *= 1 - e, l.db[_] *= 1 - e;
				}
				let O = m * y, k = Math.max(l.placed[_], l.pa[_] + l.da[_] - l.base[_]);
				if (k < O) {
					let e = O - k;
					l.placed[_] = O, l.pa[_] += e, l.pr[_] += x[0] * e, l.pg[_] += x[1] * e, l.pb[_] += x[2] * e;
				}
				let A = p * Oi;
				l.w[_] < A && (l.w[_] = A);
			}
		}
		if (C > 0 && D > 0) {
			let e = Math.min(1, t.mixing * Ni * (C / D) * f);
			x[0] += (w / C - x[0]) * e, x[1] += (T / C - x[1]) * e, x[2] += (E / C - x[2]) * e;
		}
		for (let e = Math.floor((v - l.y) / $); e <= Math.floor((b - l.y) / $); e++) for (let t = Math.floor((_ - l.x) / $); t <= Math.floor((y - l.x) / $); t++) {
			let n = e * l.tw + t;
			this.#s.add(n), this.#o.add(n);
		}
		this.bounds.include(e.x, e.y, o);
	}
	#v() {
		let e = this.#i;
		if (!e || this.#s.size === 0) return;
		let t = this.#e.settings, n = Ti, r = Di, i = this.#u !== null, a = i ? Ai * t.edge : 0, o = t.granulation, s = i ? 1 + t.edge : 1, { width: c, height: l, w: u, pa: d, pr: f, pg: p, pb: m, w2: h, pa2: g, pr2: _, pg2: v, pb2: y } = e, { da: b, dr: x, dg: S, db: C, touched: w, h: T } = e, E = /* @__PURE__ */ new Set();
		for (let t of this.#s) {
			let n = t % e.tw, r = Math.floor(t / e.tw);
			for (let t = -1; t <= 1; t++) for (let i = -1; i <= 1; i++) {
				let a = n + i, o = r + t;
				a >= 0 && o >= 0 && a < e.tw && o < e.th && E.add(o * e.tw + a);
			}
		}
		let D = [...E].sort((e, t) => e - t), O = r * .4;
		for (let t = 0; t < Ei; t++) {
			if (t > 0) for (let t of D) {
				let n = t % e.tw * $, r = Math.floor(t / e.tw) * $, i = Math.min(c, n + $), a = Math.min(l, r + $);
				for (let e = r; e < a; e++) {
					let t = e * c + n, r = e * c + i;
					u.set(h.subarray(t, r), t), d.set(g.subarray(t, r), t), f.set(_.subarray(t, r), t), p.set(v.subarray(t, r), t), m.set(y.subarray(t, r), t);
				}
			}
			for (let t of D) {
				let i = t % e.tw * $, a = Math.floor(t / e.tw) * $, o = Math.min(c, i + $), b = Math.min(l, a + $);
				for (let e = a; e < b; e++) for (let t = i; t < o; t++) {
					let i = e * c + t, a = u[i], o = t > 0 ? u[i - 1] : -1, b = t < c - 1 ? u[i + 1] : -1, x = e > 0 ? u[i - c] : -1, S = e < l - 1 ? u[i + c] : -1, C = Math.max(Math.abs(o - a), Math.abs(b - a), Math.abs(x - a), Math.abs(S - a));
					if (a < Ci ? Math.max(o, b, x, S) < O : C < wi && o >= 0 && b >= 0 && x >= 0 && S >= 0) {
						h[i] = a, g[i] = d[i], _[i] = f[i], v[i] = p[i], y[i] = m[i];
						continue;
					}
					let w = T[i], E = a < Ci ? r * (.4 + 1.2 * w) : 0, D = d[i], k = f[i], A = p[i], j = m[i], M = a, N = D, ee = k, P = A, F = j, te = 0;
					for (let e = 0; e < 4; e++) {
						let t = e === 0 ? o : e === 1 ? b : e === 2 ? x : S;
						if (t < 0 || t === a) continue;
						let l = e === 0 ? i - 1 : e === 1 ? i + 1 : e === 2 ? i - c : i + c;
						if (t > a) {
							if (t < E) continue;
							let e = n * (t - a) * (1 - .5 * w), r = Math.min(Pi, e / t * s);
							M += e, N += d[l] * r, ee += f[l] * r, P += p[l] * r, F += m[l] * r;
						} else {
							let e = T[l];
							if (t < Ci && a < r * (.4 + 1.2 * e)) continue;
							let i = n * (a - t) * (1 - .5 * e);
							M -= i, te += Math.min(Pi, i / a * s);
						}
					}
					h[i] = M, g[i] = N - D * te, _[i] = ee - k * te, v[i] = P - A * te, y[i] = F - j * te;
				}
			}
		}
		let k = /* @__PURE__ */ new Set();
		for (let t of D) {
			let n = t % e.tw * $, r = Math.floor(t / e.tw) * $, i = Math.min(c, n + $), s = Math.min(l, r + $), E = !1;
			for (let e = r; e < s; e++) for (let t = n; t < i; t++) {
				let n = e * c + t, r = h[n];
				if (r > Ci) {
					w[n] = 1;
					let i = 0;
					t > 0 && h[n - 1] < Ci && i++, t < c - 1 && h[n + 1] < Ci && i++, e > 0 && h[n - c] < Ci && i++, e < l - 1 && h[n + c] < Ci && i++, r = Math.max(0, r - ki * (1 + a * i / 4));
				}
				u[n] = r;
				let i = g[n], s = _[n], D = v[n], O = y[n];
				if (i > Ci) {
					let e = Math.min(1, r / .5), t = ji * (1 + 2 * o * (1 - T[n])) * (1 - .85 * e);
					r < .01 && (t = 1), t = Math.min(1, t), b[n] += i * t, x[n] += s * t, S[n] += D * t, C[n] += O * t, i *= 1 - t, s *= 1 - t, D *= 1 - t, O *= 1 - t;
				} else i = s = D = O = 0;
				d[n] = i, f[n] = s, p[n] = D, m[n] = O, (r > Ci || i > Ci) && (E = !0);
			}
			E && k.add(t), this.#o.add(t);
		}
		this.#s = k, this.#y();
	}
	#y() {
		let e = this.#i;
		for (let t of this.#s) {
			let n = e.x + t % e.tw * $, r = e.y + Math.floor(t / e.tw) * $;
			this.bounds.include(n + $ / 2, r + $ / 2, $ / 2);
		}
	}
	#b() {
		this.#p = !0;
		let e = this.#i;
		if (!e) return;
		let { w: t, pa: n, pr: r, pg: i, pb: a, da: o, dr: s, dg: c, db: l } = e;
		for (let u = 0; u < e.n; u++) t[u] = 0, n[u] <= 0 || (o[u] += n[u], s[u] += r[u], c[u] += i[u], l[u] += a[u], n[u] = r[u] = i[u] = a[u] = 0);
		this.#s.clear();
		for (let t = 0; t < e.tw * e.th; t++) this.#o.add(t);
	}
};
function Ri(e, t) {
	let n = Math.max(t.x, Math.floor(e.minX)), r = Math.max(t.y, Math.floor(e.minY)), i = Math.min(t.x + t.width, Math.ceil(e.maxX)), a = Math.min(t.y + t.height, Math.ceil(e.maxY));
	return i <= n || a <= r ? null : {
		x: n,
		y: r,
		width: i - n,
		height: a - r
	};
}
// src/render/brush/watercolor.ts
var zi = 8;
function Bi(e) {
	let t = Wn(Gn(1, 1));
	t.fillStyle = e, t.fillRect(0, 0, 1, 1);
	let n = t.getImageData(0, 0, 1, 1).data;
	return [
		n[0],
		n[1],
		n[2],
		n[3]
	];
}
var Vi = class {
	#e;
	#t;
	#n;
	constructor(e) {
		this.#n = e.clip ?? null, this.#e = e.layer;
		let t = Wn(e.backup);
		this.#t = new Li({
			width: e.layer.width,
			height: e.layer.height,
			read: (e, n, r, i) => t.getImageData(e, n, r, i).data,
			color: Bi(e.color),
			lineWidth: e.lineWidth,
			pen: e.pen,
			settings: e.settings
		});
	}
	add(e) {
		this.#t.add(e), this.#r();
	}
	end(e) {
		this.#t.end(e, e ? e.t : performance.now()), this.#r();
	}
	dirtyRect() {
		return this.#t.bounds.rect(this.#e.width, this.#e.height);
	}
	isDrying() {
		return this.#t.drying;
	}
	advance(e) {
		let t = performance.now(), n = 1;
		for (; n > 0 && performance.now() - t < zi;) n = this.#t.advance(e, 1);
		this.#r();
	}
	dryAll() {
		this.#t.dryAll(), this.#r();
	}
	#r() {
		let e = this.#t.takeChanged();
		if (!e) return;
		let t = new ImageData(this.#t.render(e), e.width, e.height);
		if (!this.#n) {
			Wn(this.#e).putImageData(t, e.x, e.y);
			return;
		}
		let n = Gn(e.width, e.height);
		Wn(n).putImageData(t, 0, 0);
		let r = Wn(this.#e);
		r.save(), r.setTransform(1, 0, 0, 1, 0, 0), r.globalAlpha = 1, r.globalCompositeOperation = "source-over", r.clip(this.#n), r.clearRect(e.x, e.y, e.width, e.height), r.drawImage(n, e.x, e.y), r.restore();
	}
};
// src/render/brush/index.ts
function Hi(e, t) {
	let n = {
		layer: t.layer,
		backup: t.backup,
		color: t.color,
		lineWidth: t.lineWidth,
		clip: t.clip
	};
	switch (e) {
		case "gpen": return new Br({
			...n,
			settings: { ...t.settings.gpen }
		});
		case "pencil": return new ci({
			...n,
			settings: { ...t.settings.pencil }
		});
		case "watercolor": return new Vi({
			...n,
			settings: { ...t.settings.watercolor },
			pen: t.pen
		});
		default: return null;
	}
}
// src/render/stroke.ts
function Ui(e, t) {
	let n = Wn(e);
	return n.save(), n.setTransform(1, 0, 0, 1, 0, 0), t.clip && n.clip(t.clip), n.globalAlpha = 1, n.globalCompositeOperation = t.tool === "eraser" ? "destination-out" : "source-over", n.strokeStyle = t.color, n.fillStyle = t.color, n.lineCap = "round", n.lineJoin = "round", n;
}
function Wi(e, t, n) {
	let r = Ui(e, n);
	r.beginPath(), r.arc(t.x, t.y, t.width / 2, 0, Math.PI * 2), r.fill(), r.restore();
}
function Gi(e, t, n, r) {
	let i = Ui(e, r);
	i.lineWidth = (t.width + n.width) / 2, i.beginPath(), i.moveTo(t.x, t.y), i.lineTo(n.x, n.y), i.stroke(), i.restore();
}
// src/Paint79.ts
var Ki = [
	"strokestart",
	"strokeend",
	"change",
	"historychange",
	"toolchange",
	"brushchange",
	"layerchange",
	"readonlychange",
	"selectionchange"
], qi = "source には Blob、ArrayBuffer、Uint8Array、URL 文字列のいずれかを指定してください";
function Ji(e) {
	return e === "eyedropper" || e === "marquee" || e === "lasso";
}
function Yi(e) {
	let t = e.points[0], n = e.points[e.points.length - 1];
	return e.tool === "marquee" ? `M${t.x} ${t.y}H${n.x}V${n.y}H${t.x}Z` : "M" + e.points.map((e) => `${e.x} ${e.y}`).join("L");
}
function Xi(e) {
	return {
		name: e.name,
		visible: e.visible,
		opacity: e.opacity,
		locked: e.locked,
		blendMode: e.blendMode
	};
}
async function Zi(e) {
	if (e instanceof Uint8Array) return e;
	if (e instanceof ArrayBuffer) return new Uint8Array(e);
	if (e instanceof Blob) return new Uint8Array(await e.arrayBuffer());
	if (typeof e == "string") {
		let t = await fetch(e);
		if (!t.ok) throw Error(`画像を取得できません(HTTP ${t.status}): ${e}`);
		return new Uint8Array(await t.arrayBuffer());
	}
	throw TypeError(qi);
}
async function Qi(e, t = !1) {
	try {
		let n = new Blob([e]);
		return await (t ? createImageBitmap(n, { colorSpaceConversion: "none" }) : createImageBitmap(n));
	} catch (e) {
		throw Error("画像をデコードできません", { cause: e });
	}
}
async function $i(e) {
	if (typeof ImageBitmap < "u" && e instanceof ImageBitmap) return e;
	if (e instanceof HTMLImageElement) {
		if (!e.complete || e.naturalWidth === 0) try {
			await e.decode();
		} catch (e) {
			throw Error("画像をデコードできません", { cause: e });
		}
		return e;
	}
	return Qi(await Zi(e));
}
function ea(e) {
	return e instanceof HTMLImageElement ? {
		width: e.naturalWidth,
		height: e.naturalHeight
	} : {
		width: e.width,
		height: e.height
	};
}
function ta(e) {
	let t = Wn(Gn(1, 1));
	t.drawImage(e, 0, 0);
	try {
		return t.getImageData(0, 0, 1, 1), !1;
	} catch {
		return !0;
	}
}
function na(e, t, n, r) {
	return ra(t, n, (i) => {
		r ? i.drawImage(e, 0, 0, t, n) : i.drawImage(e, 0, 0);
	});
}
function ra(e, t, n) {
	let r = Gn(e, t);
	try {
		let i = Wn(r);
		if (i.fillStyle = "#000000", i.fillRect(e - 1, t - 1, 1, 1), i.getImageData(e - 1, t - 1, 1, 1).data[3] !== 255) throw Error("canvas に描画できません");
		i.clearRect(e - 1, t - 1, 1, 1), n(i);
	} catch (n) {
		throw Error(`この大きさの画像は読み込めません: ${e} x ${t}`, { cause: n });
	}
	if (r.width !== e || r.height !== t) throw Error(`この大きさの画像は読み込めません: ${e} x ${t}`);
	return r;
}
function ia(e, t, n) {
	return ra(e, t, (e) => {
		if (n.width === 0 || n.height === 0) return;
		let t = new ImageData(n.rgba, n.width, n.height);
		e.putImageData(t, n.left, n.top);
	});
}
function aa(e, t, n) {
	let { width: r, height: i } = t;
	try {
		if (n.mode === "canvas") {
			let a = Fn(e, t, n.anchor);
			return ra(r, i, (t) => t.drawImage(e, a.x, a.y));
		}
		return n.interpolation === "nearest" ? ra(r, i, (t) => {
			let n = Wn(e).getImageData(0, 0, e.width, e.height).data, a = Ln(n, e.width, e.height, r, i);
			t.putImageData(new ImageData(a, r, i), 0, 0);
		}) : ra(r, i, (t) => {
			t.imageSmoothingEnabled = !0, t.imageSmoothingQuality = "high", t.drawImage(e, 0, 0, r, i);
		});
	} catch (e) {
		throw Error(`この大きさの canvas を作成できません: ${r} x ${i}`, { cause: e });
	}
}
// src/index.ts
var oa = class {
	static async hasData(e) {
		return C(await Zi(e));
	}
	#e;
	#t;
	#n = new Rn();
	#r;
	#i = new Ne(Ki);
	#a = [];
	#o = !1;
	#s = !1;
	#c = null;
	#l = null;
	#u = null;
	#d = er;
	#f;
	#p = null;
	#m = {
		canUndo: !1,
		canRedo: !1
	};
	#h;
	constructor(e, t) {
		if (!(e instanceof HTMLElement)) throw TypeError("container には HTMLElement を指定してください");
		this.#t = Te(t, {
			containerWidth: e.clientWidth,
			containerHeight: e.clientHeight,
			devicePixelRatio: window.devicePixelRatio
		}), this.#h = Me(t?.brushSettings), Hn(this.#t.color, "color"), this.#t.background !== null && Hn(this.#t.background, "background"), this.#r = new kn(this.#t.historyLimit), this.#r.onChange = () => this.#w(), this.#n.locale = this.#t.locale;
		let n = document.createElement("canvas");
		n.style.display = "block", n.style.touchAction = "none", n.style.userSelect = "none", n.style.setProperty("-webkit-user-select", "none"), n.style.setProperty("-webkit-touch-callout", "none"), this.#e = n, this.#f = new _r(e.ownerDocument), this.#v();
		let r = this.#n.create(this.#_());
		this.#n.insert(r, 0), this.#n.setActive(r.id), e.appendChild(n), e.appendChild(this.#f.el), this.#x(), this.#B();
	}
	setTool(e) {
		this.#g(), this.#T("tool", K(e));
	}
	getTool() {
		return this.#g(), this.#t.tool;
	}
	setColor(e) {
		this.#g(), this.#T("color", Hn(q(e), "color"));
	}
	getColor() {
		return this.#g(), this.#t.color;
	}
	setLineWidth(e) {
		this.#g(), this.#T("lineWidth", ve(e));
	}
	getLineWidth() {
		return this.#g(), this.#t.lineWidth;
	}
	setReadOnly(e) {
		this.#g();
		let t = W(e, "flag");
		this.#t.readOnly !== t && (this.#t.readOnly = t, this.#S("readonlychange", { readOnly: t }));
	}
	isReadOnly() {
		return this.#g(), this.#t.readOnly;
	}
	setBrushSettings(e, t) {
		this.#g();
		let n = Oe(e), r = {
			...this.#h[n],
			...je(n, t)
		}, i = this.#h[n];
		Object.entries(r).some(([e, t]) => i[e] !== t) && (this.#h[n] = r, this.#S("brushchange", {
			tool: n,
			settings: { ...r }
		}));
	}
	getBrushSettings(e) {
		return this.#g(), { ...this.#h[Oe(e)] };
	}
	setLocale(e) {
		this.#g(), this.#t.locale = ee(e), this.#n.locale = this.#t.locale;
	}
	getLocale() {
		return this.#g(), this.#t.locale;
	}
	getLayers() {
		return this.#g(), this.#n.info();
	}
	getLayer(e) {
		if (this.#g(), typeof e != "string") throw TypeError("layerId には文字列を指定してください");
		let t = this.#n.get(e);
		return t ? zn(t) : null;
	}
	addLayer(e) {
		this.#g(), this.#fe();
		let t = Z(e), n = this.#n.layers.length, r = e?.index === void 0 ? this.#n.indexOf(this.#n.activeId) + 1 : J(e.index, n), i = this.#P(), a = this.#n.create(this.#_(), t);
		return this.#n.insert(a, r), this.#I(i), a.id;
	}
	removeLayer(e) {
		if (this.#g(), this.#fe(), this.#n.require(e), this.#n.layers.length <= 1) return !1;
		this.#me(this.#n.require(e));
		let t = this.#P(), n = this.#n.activeId === e, r = this.#n.remove(e);
		return n && this.#n.setActive(this.#n.layers[Math.max(0, r - 1)].id), this.#I(t), !0;
	}
	duplicateLayer(e) {
		this.#g(), this.#fe();
		let t = this.#n.require(e);
		this.#me(t);
		let n = this.#P(), r = this.#n.create(Kn(t.surface), {
			...Xi(t),
			name: te(this.#t.locale, t.name)
		});
		return this.#n.insert(r, this.#n.indexOf(e) + 1), this.#I(n), r.id;
	}
	moveLayer(e, t) {
		if (this.#g(), this.#fe(), this.#n.require(e), J(t, this.#n.layers.length - 1), this.#n.indexOf(e) === t) return;
		let n = this.#P();
		this.#n.move(e, t), this.#I(n);
	}
	mergeDown(e) {
		this.#g(), this.#fe();
		let t = this.#n.require(e), n = this.#n.indexOf(e);
		if (n === 0) return !1;
		let r = this.#n.layers[n - 1];
		this.#me(t, r);
		let i = this.#P(), a = Kn(r.surface);
		Zn(Wn(r.surface), t);
		let o = Kn(r.surface);
		this.#n.remove(e), this.#n.activeId === e && this.#n.setActive(r.id);
		let s = this.#P();
		return this.#D(() => {
			this.#F(i), Yn(r.surface, a);
		}, () => {
			this.#F(s), Yn(r.surface, o);
		}, !0), !0;
	}
	setLayerProperties(e, t) {
		this.#g(), this.#fe();
		let n = this.#n.require(e), r = Z(t);
		if (Object.keys(r).filter((e) => r[e] !== n[e]).length === 0) return;
		let i = this.#P();
		Object.assign(n, r), this.#I(i);
	}
	getActiveLayerId() {
		return this.#g(), this.#n.activeId;
	}
	setActiveLayer(e) {
		this.#g(), this.#n.require(e), this.#n.activeId !== e && (this.#u?.kind === "move" && this.#Z(), this.#d.floating && (this.#d = {
			mask: this.#d.mask,
			floating: null
		}), this.#n.setActive(e), this.#C());
	}
	clearLayer(e) {
		this.#g(), this.#fe();
		let t = e === void 0 ? this.#n.active : this.#n.require(e);
		this.#me(t);
		let n = Kn(t.surface);
		Xn(t.surface), this.#D(() => Yn(t.surface, n), () => Xn(t.surface), !1);
	}
	undo() {
		return this.#g(), this.#fe(), this.#he(), this.#Z(), this.#r.undo();
	}
	redo() {
		return this.#g(), this.#fe(), this.#he(), this.#Z(), this.#r.redo();
	}
	canUndo() {
		return this.#g(), this.#r.canUndo();
	}
	canRedo() {
		return this.#g(), this.#r.canRedo();
	}
	clearHistory() {
		this.#g(), this.#fe(), this.#r.clear();
	}
	clear() {
		this.#g(), this.#fe(), this.#he(), this.#Z();
		let e = [...this.#n.layers], t = e.map((e) => Kn(e.surface));
		e.forEach((e) => Xn(e.surface)), this.#D(() => e.forEach((e, n) => Yn(e.surface, t[n])), () => e.forEach((e) => Xn(e.surface)), !1);
	}
	resize(e, t, n) {
		this.#g(), this.#fe(), U(e, "width"), U(t, "height");
		let r = Nn(n);
		if (e === this.#t.width && t === this.#t.height) return;
		let i = [...this.#n.layers];
		if (ht({
			width: e,
			height: t,
			layers: i.length
		})) throw RangeError(`レイヤーのピクセル数の合計が上限(${mt})を超えるため、この大きさにはできません: ${e} x ${t}`);
		let a = {
			width: e,
			height: t
		}, o = this.#y().map((e) => aa(e.surface, a, r));
		this.#he(), this.#Z();
		let s = {
			width: this.#t.width,
			height: this.#t.height
		}, c = i.map((e) => e.surface), l = (e, t) => {
			this.#t.width = e.width, this.#t.height = e.height, i.forEach((e, n) => e.surface = t[n]), this.#v();
		};
		l(a, o), this.#D(() => l(s, c), () => l(a, o), !1, {
			before: this.#d,
			after: er
		});
	}
	getSize() {
		return this.#g(), {
			width: this.#t.width,
			height: this.#t.height
		};
	}
	setBackground(e) {
		this.#g(), this.#fe();
		let t = ye(e);
		t !== null && Hn(t, "background");
		let n = this.#t.background;
		t !== n && (this.#t.background = t, this.#D(() => this.#t.background = n, () => this.#t.background = t, !1));
	}
	getBackground() {
		return this.#g(), this.#t.background;
	}
	getCanvas() {
		return this.#g(), this.#e;
	}
	cancelStroke() {
		return this.#g(), this.#he() || this.#te() || this.#Z();
	}
	selectAll() {
		this.#g(), this.#A(), this.#N(ce(this.#k()));
	}
	deselect() {
		this.#g(), this.#A(), this.#N(null);
	}
	invertSelection() {
		this.#g(), this.#A();
		let e = this.#d.mask;
		e && this.#N(fe(e, this.#k()));
	}
	selectRect(e, t, n, r, i) {
		this.#g();
		let a = Y(e, "x"), o = Y(t, "y"), s = Y(n, "width"), c = Y(r, "height");
		if (s < 0 || c < 0) throw RangeError(`width, height には 0 以上の数値を指定してください: ${s}, ${c}`);
		let { mode: l } = Se(i);
		this.#A();
		let u = I({
			x: a,
			y: o
		}, {
			x: a + s,
			y: o + c
		}, this.#k());
		this.#N(L(this.#d.mask, u, l, this.#k()));
	}
	selectLasso(e, t) {
		this.#g();
		let n = xe(e), { mode: r } = Se(t);
		this.#A();
		let i = ue(n, this.#k());
		this.#N(L(this.#d.mask, i, r, this.#k()));
	}
	hasSelection() {
		return this.#g(), this.#d.mask !== null;
	}
	getSelectionBounds() {
		this.#g();
		let e = this.#d.mask;
		return e ? R(e, this.#k()) : null;
	}
	moveSelectedPixels(e, t) {
		this.#g();
		let n = X(e, "dx"), r = X(t, "dy");
		this.#fe();
		let i = this.#n.active;
		if (this.#me(i), n === 0 && r === 0) return;
		let a = this.#K(i, !1);
		this.#q(a, n, r), this.#J(a);
	}
	async copy(e) {
		this.#g();
		let { merged: t } = Ce(e);
		this.#fe();
		let n = this.#y(), r = t ? this.#b(n) : n.find((e) => e.id === this.#n.activeId).surface;
		return $n(this.#j(r), "image/png");
	}
	async cut() {
		this.#g(), this.#fe();
		let e = this.#n.active;
		this.#me(e);
		let t = this.#j(e.surface), n = this.#d.mask;
		return this.#M(e, n), $n(t, "image/png");
	}
	eraseSelection() {
		this.#g(), this.#fe();
		let e = this.#n.active;
		this.#me(e);
		let t = this.#d.mask;
		return !t || !R(t, this.#k()) ? !1 : (this.#M(e, t), !0);
	}
	async paste(e, t) {
		this.#g();
		let { x: n, y: r } = we(t);
		this.#fe(), this.#Z();
		let i = await $i(e);
		if (this.#g(), this.#fe(), ta(i)) throw Error("別オリジンの画像を CORS の許可なしに読み込んだ場合など、ピクセルを読み出せない画像は貼り付けられません");
		let { width: a, height: o } = ea(i), s = na(i, a, o, !1);
		this.#Z();
		let c = this.#k(), l = n ?? Math.floor((c.width - a) / 2), u = r ?? Math.floor((c.height - o) / 2), d = this.#P(), f = this.#d, p = this.#n.create(this.#_()), m = {
			layer: p,
			base: this.#_(),
			image: s,
			x: l,
			y: u
		};
		ur(m, l, u, {
			x: 0,
			y: 0,
			...c
		}), this.#n.insert(p, this.#n.indexOf(this.#n.activeId) + 1), this.#n.setActive(p.id);
		let h = this.#P();
		return this.#D(() => this.#F(d), () => this.#F(h), !0, {
			before: f,
			after: {
				mask: se({
					x: l,
					y: u,
					width: a,
					height: o
				}),
				floating: m
			}
		}), p.id;
	}
	async exportPNG(e) {
		this.#g(), this.#fe();
		let t = e?.embedData === void 0 || W(e.embedData, "embedData"), n = this.#y(), r = {
			width: this.#t.width,
			height: this.#t.height,
			pixelRatio: 1,
			background: this.#t.background,
			activeLayerId: this.#n.activeId
		}, i = n.map((e) => ({
			id: e.id,
			...Xi(e)
		})), a = $n(this.#b(n), "image/png");
		if (!t) return a;
		let o = n.map((e) => $n(e.surface, "image/png")), s = async (e) => new Uint8Array(await (await e).arrayBuffer()), [c, ...l] = await Promise.all([s(a), ...o.map(s)]), u = S(c, {
			...r,
			layers: i.map((e, t) => ({
				...e,
				image: l[t]
			}))
		});
		return new Blob([u], { type: "image/png" });
	}
	async exportPSD() {
		this.#g(), this.#fe();
		let { width: e, height: t } = this.#t;
		mn(e, t);
		let n = (e) => Wn(e).getImageData(0, 0, e.width, e.height).data, r = this.#y(), i = r.map((e) => ({
			...Xi(e),
			rgba: n(e.surface)
		})), a = this.#t.background;
		if (a !== null) {
			let r = Gn(e, t), o = Wn(r);
			o.fillStyle = a, o.fillRect(0, 0, e, t), i.unshift({
				name: ne(this.#t.locale),
				visible: !0,
				opacity: 1,
				blendMode: "normal",
				locked: !1,
				rgba: n(r)
			});
		}
		let o = _n({
			width: e,
			height: t,
			dpi: 72,
			activeIndex: r.findIndex((e) => e.id === this.#n.activeId) + (a === null ? 0 : 1),
			layers: i,
			composite: n(this.#b(r))
		});
		return new Blob([o], { type: "image/vnd.adobe.photoshop" });
	}
	async open(e, t) {
		this.#g(), this.#fe();
		let n = t?.ignoreMismatch !== void 0 && W(t.ignoreMismatch, "ignoreMismatch"), r = await Zi(e);
		if (Ct(r)) return this.#R(r);
		let i = j(r, { ignoreMismatch: n }), a;
		if (i.status === "restored") {
			let { data: e, size: t } = i, n = await this.#L(e, t);
			if (n) {
				this.#g(), this.#fe(), this.#he(), this.#Z(), this.#t.width = t.width, this.#t.height = t.height, this.#t.background = e.background !== null && Vn(e.background) ? e.background : null;
				let r = e.layers.map((e, t) => this.#n.create(n[t], Xi(e), e.id));
				return this.#n.replaceAll(r, e.activeLayerId), this.#z(), { restored: !0 };
			}
			a = "corrupted";
		} else a = i.status;
		let o = await Qi(r);
		this.#g();
		let { width: s, height: c } = o, l = na(o, s, c, !1);
		o.close(), this.#fe(), this.#he(), this.#Z(), this.#t.width = s, this.#t.height = c;
		let u = this.#n.create(l, { name: F(this.#t.locale, 1) });
		return this.#n.replaceAll([u], u.id), this.#z(), {
			restored: !1,
			reason: a
		};
	}
	toDataURL(e, t) {
		return this.#g(), this.#fe(), this.#b(this.#y()).toDataURL(e, t);
	}
	async toBlob(e, t) {
		return this.#g(), this.#fe(), $n(this.#b(this.#y()), e, t);
	}
	async loadImage(e, t) {
		this.#g(), this.#fe();
		let n = t?.layerId === void 0 ? null : this.#n.require(t.layerId).id, r = await $i(e);
		if (this.#g(), this.#fe(), ta(r)) throw Error("別オリジンの画像を CORS の許可なしに読み込んだ場合など、ピクセルを読み出せない画像は描画できません");
		let i = (e) => {
			let t = Wn(e);
			t.save(), t.setTransform(1, 0, 0, 1, 0, 0), t.drawImage(r, 0, 0), t.restore();
		};
		if (n !== null) {
			let e = this.#n.require(n);
			this.#me(e);
			let t = Kn(e.surface);
			i(e.surface);
			let r = Kn(e.surface);
			return this.#D(() => Yn(e.surface, t), () => Yn(e.surface, r), !1), e.id;
		}
		let a = this.#P(), o = this.#n.create(this.#_());
		return i(o.surface), this.#n.insert(o, this.#n.indexOf(this.#n.activeId) + 1), this.#I(a), o.id;
	}
	on(e, t) {
		this.#g(), this.#i.on(e, t);
	}
	off(e, t) {
		this.#g(), this.#i.off(e, t);
	}
	destroy() {
		this.#g(), this.#p && cancelAnimationFrame(this.#p.frame), this.#p = null, this.#c = null, this.#l = null, this.#u = null, this.#a.forEach((e) => e()), this.#a.length = 0, this.#i.clear(), this.#r.onChange = null, this.#r.clear(), this.#e.remove(), this.#f.dispose(), this.#f.el.remove();
		let e = this.#d.floating;
		for (let t of [...this.#n.layers.map((e) => e.surface), ...e ? [e.base, e.image] : []]) t.width = 0, t.height = 0;
		this.#d = er, this.#o = !0;
	}
	#g() {
		if (this.#o) throw Error("この Paint79 インスタンスは destroy() 済みです");
	}
	#_() {
		return Gn(this.#e.width, this.#e.height);
	}
	#v() {
		let { width: e, height: t, pixelRatio: n } = this.#t;
		this.#e.width = e, this.#e.height = t, this.#e.style.width = `${e / n}px`, this.#e.style.height = `${t / n}px`, this.#f.setSize(e, t, e / n, t / n);
	}
	#y() {
		let e = this.#c, t = this.#u?.kind === "move" ? this.#u.move : null;
		return this.#n.layers.map((n) => e && e.layer === n ? {
			...n,
			surface: e.backup
		} : t && t.layer === n ? {
			...n,
			surface: t.backup
		} : n);
	}
	#b(e) {
		if (!this.#c && this.#u?.kind !== "move") return this.#e;
		let t = Gn(this.#e.width, this.#e.height);
		return Qn(t, e, this.#t.background), t;
	}
	#x() {
		Qn(this.#e, this.#n.layers, this.#t.background);
	}
	#S(e, t) {
		this.#i.emit(e, t);
	}
	#C() {
		this.#S("layerchange", {
			layers: this.#n.info(),
			activeLayerId: this.#n.activeId
		});
	}
	#w() {
		let e = {
			canUndo: this.#r.canUndo(),
			canRedo: this.#r.canRedo()
		}, t = this.#m;
		(e.canUndo !== t.canUndo || e.canRedo !== t.canRedo) && (this.#m = e, this.#S("historychange", { ...e }));
	}
	#T(e, t) {
		this.#t[e] !== t && (this.#t[e] = t, this.#S("toolchange", {
			tool: this.#t.tool,
			color: this.#t.color,
			lineWidth: this.#t.lineWidth
		}));
	}
	#E(e) {
		this.#x(), e && this.#C(), this.#S("change", {});
	}
	#D(e, t, n, r = {
		before: this.#d,
		after: {
			mask: this.#d.mask,
			floating: null
		}
	}) {
		this.#r.push({
			undo: () => {
				e(), this.#O(r.before), this.#E(n);
			},
			redo: () => {
				t(), this.#O(r.after), this.#E(n);
			}
		}), this.#O(r.after), this.#E(n);
	}
	#O(e) {
		let t = this.#d;
		this.#d = e, t.mask !== e.mask && (this.#f.setMask(e.mask), this.#S("selectionchange", {
			hasSelection: e.mask !== null,
			bounds: e.mask ? R(e.mask, this.#k()) : null
		}));
	}
	#k() {
		return {
			width: this.#t.width,
			height: this.#t.height
		};
	}
	#A() {
		this.#fe(), this.#Z();
	}
	#j(e) {
		let t = this.#d.mask, n = this.#k(), r = t ? R(t, n) : {
			x: 0,
			y: 0,
			...n
		};
		if (!r) throw Error("選択範囲がすべてキャンバスの外にあるため、画素を取り出せません");
		return or(e, r, t);
	}
	#M(e, t) {
		let n = this.#k(), r = (t && R(t, n)) ?? {
			x: 0,
			y: 0,
			...n
		}, i = qn(e.surface, r);
		t ? ar(e.surface, t) : Xn(e.surface);
		let a = qn(e.surface, r);
		this.#D(() => Jn(e.surface, i, r), () => Jn(e.surface, a, r), !1);
	}
	#N(e) {
		this.#O({
			mask: e,
			floating: null
		});
	}
	#P() {
		let e = [...this.#n.layers];
		return {
			order: e,
			activeId: this.#n.activeId,
			props: e.map((e) => [e, Xi(e)])
		};
	}
	#F(e) {
		for (let [t, n] of e.props) Object.assign(t, n);
		this.#n.setOrder(e.order, e.activeId);
	}
	#I(e) {
		let t = this.#P();
		this.#D(() => this.#F(e), () => this.#F(t), !0);
	}
	async #L(e, t) {
		if (ht({
			...t,
			layers: e.layers.length
		})) throw Error(`レイヤーのピクセル数の合計が上限(${mt})を超えるため、読み込めません`);
		let n = [];
		for (let r of e.layers) {
			let e;
			try {
				e = await Qi(r.image, !0);
			} catch {
				return null;
			}
			n.push(na(e, t.width, t.height, !1)), e.close();
		}
		return n;
	}
	#R(e) {
		this.#g();
		let t;
		try {
			t = kt(e);
		} catch (e) {
			throw Error("PSD を読み込めません", { cause: e });
		}
		let { width: n, height: r } = t;
		if (ht({
			width: n,
			height: r,
			layers: Math.max(1, t.layerCount)
		})) throw Error(`レイヤーのピクセル数の合計が上限(${mt})を超えるため、読み込めません`);
		let i = "no-data";
		if (t.layerCount > 0) {
			let t = null;
			try {
				t = Nt(e);
			} catch {
				i = "corrupted";
			}
			if (t) {
				let e = t.layers.map((e) => ia(n, r, e));
				this.#fe(), this.#he(), this.#Z(), this.#t.width = n, this.#t.height = r, this.#t.background = null;
				let i = t.layers.map((t, n) => this.#n.create(e[n], Xi(t))), a = i[t.activeIndex ?? i.length - 1];
				return this.#n.replaceAll(i, a.id), this.#z(), { restored: !0 };
			}
		}
		let a;
		try {
			a = Pt(e);
		} catch (e) {
			throw Error("PSD を読み込めません", { cause: e });
		}
		if (!a) throw Error("PSD に統合画像がないため、読み込めません");
		let o = ia(n, r, {
			left: 0,
			top: 0,
			...a
		});
		this.#he(), this.#Z(), this.#t.width = n, this.#t.height = r;
		let s = this.#n.create(o, { name: F(this.#t.locale, 1) });
		return this.#n.replaceAll([s], s.id), this.#z(), {
			restored: !1,
			reason: i
		};
	}
	#z() {
		this.#v(), this.#O(er), this.#r.clear(), this.#x(), this.#C(), this.#S("change", {});
	}
	#B() {
		let e = (e, t) => {
			let n = (e) => t(e);
			this.#e.addEventListener(e, n), this.#a.push(() => this.#e.removeEventListener(e, n));
		};
		e("pointerdown", (e) => this.#V(e)), e("pointermove", (e) => this.#oe(e)), e("pointerup", (e) => this.#se(e)), e("pointercancel", (e) => this.#pe(e)), e("lostpointercapture", (e) => this.#ce(e));
		let t = (e) => {
			let t = e.changedTouches;
			t && En({
				touchTypes: Array.from(t, (e) => e.touchType),
				readOnly: this.#t.readOnly,
				pointerTypes: this.#t.pointerTypes,
				nonEditing: Ji(this.#t.tool)
			}) && e.preventDefault();
		};
		for (let e of ["touchstart", "touchmove"]) this.#e.addEventListener(e, t, { passive: !1 }), this.#a.push(() => this.#e.removeEventListener(e, t));
	}
	#V(e) {
		if (e.pointerType === "pen" && (this.#s = !0), e.pointerType === "mouse" && e.button !== 0) return;
		let t = this.#n.active, n = this.#t.tool, r = this.#c ?? this.#l ?? this.#u, i = Sn({
			pointerType: e.pointerType,
			readOnly: this.#t.readOnly,
			pointerTypes: this.#t.pointerTypes,
			palmRejection: this.#t.palmRejection,
			penDetected: this.#s,
			layerDrawable: t.visible && !t.locked,
			pointerId: e.pointerId,
			activeStrokePointerType: r?.pointerType ?? null,
			activeStrokePointerId: r?.pointerId ?? null,
			nonEditing: Ji(n)
		});
		i !== "ignore" && (i === "restart" ? (this.#c && this.#le(this.#c, null), this.#l = null, this.#u && this.#X(this.#u, null), this.#V(e)) : (e.preventDefault(), this.#fe(), i === "replace" && !this.#he() && !this.#te() && this.#Z(), n === "eyedropper" ? this.#$(e) : n === "marquee" || n === "lasso" ? this.#W(e, n) : n === "move" ? this.#G(e, t) : this.#re(e, t)));
	}
	#H() {
		let e = this.#e.getBoundingClientRect();
		return {
			left: e.left,
			top: e.top,
			width: e.width,
			height: e.height
		};
	}
	#U(e, t) {
		return Cn(e.clientX, e.clientY, t, this.#t.width, this.#t.height);
	}
	#W(e, t) {
		this.#Q(e.pointerId);
		let n = this.#H(), r = {
			kind: "select",
			pointerId: e.pointerId,
			pointerType: e.pointerType,
			tool: t,
			mode: Dn(e.shiftKey, e.altKey),
			rect: n,
			points: [this.#U(e, n)]
		};
		this.#u = r, this.#f.setPreview(Yi(r));
	}
	#G(e, t) {
		this.#Q(e.pointerId);
		let n = this.#H();
		this.#u = {
			kind: "move",
			pointerId: e.pointerId,
			pointerType: e.pointerType,
			rect: n,
			start: this.#U(e, n),
			move: this.#K(t, e.altKey)
		};
	}
	#K(e, t) {
		let n = this.#d, r = n.floating && n.floating.layer === e ? n.floating : null, i;
		return i = r ? t ? {
			...r,
			base: Kn(e.surface)
		} : r : cr(e, n.mask, t), {
			layer: e,
			backup: Kn(e.surface),
			selBefore: n,
			floating: i,
			dx: 0,
			dy: 0
		};
	}
	#q(e, t, n) {
		if (t === e.dx && n === e.dy) return;
		let r = e.floating, i = lr(sr(r, r.x + e.dx, r.y + e.dy), sr(r, r.x + t, r.y + n), this.#k());
		ur(r, r.x + t, r.y + n, i), e.dx = t, e.dy = n;
		let a = e.selBefore.mask;
		this.#f.setMask(a && pe(a, t, n)), this.#x();
	}
	#J(e) {
		let { layer: t, backup: n, selBefore: r, floating: i, dx: a, dy: o } = e;
		if (a === 0 && o === 0) {
			Yn(t.surface, n), this.#f.setMask(this.#d.mask), this.#x();
			return;
		}
		let s = lr(sr(i), sr(i, i.x + a, i.y + o), this.#k()), c = s && qn(n, s), l = s && qn(t.surface, s), u = r.mask;
		this.#D(() => {
			s && c && Jn(t.surface, c, s);
		}, () => {
			s && l && Jn(t.surface, l, s);
		}, !1, {
			before: r,
			after: {
				mask: u && pe(u, a, o),
				floating: {
					...i,
					x: i.x + a,
					y: i.y + o
				}
			}
		});
	}
	#Y(e, t) {
		if (e.kind === "move") {
			let n = t[t.length - 1];
			if (!n) return;
			let r = this.#U(n, e.rect), { dx: i, dy: a } = On(r.x - e.start.x, r.y - e.start.y, n.shiftKey);
			this.#q(e.move, i, a);
		} else {
			for (let n of t) {
				let t = this.#U(n, e.rect), r = e.points[e.points.length - 1];
				(t.x !== r.x || t.y !== r.y) && (e.tool === "marquee" && e.points.length > 1 ? e.points[1] = t : e.points.push(t));
			}
			this.#f.setPreview(Yi(e));
		}
	}
	#X(e, t) {
		if (t && this.#Y(e, [t]), this.#u = null, e.kind === "move") {
			this.#J(e.move);
			return;
		}
		this.#f.setPreview(null);
		let n = this.#k(), r = e.points[0], i = e.points[e.points.length - 1], a = e.tool === "marquee" ? I(r, i, n) : ue(e.points, n);
		this.#N(L(this.#d.mask, a, e.mode, n));
	}
	#Z() {
		let e = this.#u;
		return e ? (this.#u = null, e.kind === "move" ? (Yn(e.move.layer.surface, e.move.backup), this.#f.setMask(this.#d.mask), this.#x(), !0) : (this.#f.setPreview(null), !0)) : !1;
	}
	#Q(e) {
		try {
			this.#e.setPointerCapture(e);
		} catch {}
	}
	#$(e) {
		this.#Q(e.pointerId), this.#l = {
			pointerId: e.pointerId,
			pointerType: e.pointerType,
			colorBefore: this.#t.color
		}, this.#ee(e);
	}
	#ee(e) {
		let t = this.#e.getBoundingClientRect(), n = bn(Cn(e.clientX, e.clientY, t, this.#t.width, this.#t.height), this.#t);
		if (!n) return;
		let r = yn(Wn(this.#e).getImageData(n.x, n.y, 1, 1).data);
		r !== null && this.#T("color", r);
	}
	#te() {
		let e = this.#l;
		return e ? (this.#l = null, this.#T("color", e.colorBefore), !0) : !1;
	}
	#ne(e, t) {
		let { x: n, y: r } = Cn(e.clientX, e.clientY, t.rect, this.#t.width, this.#t.height);
		return {
			x: n,
			y: r,
			width: xn({
				lineWidth: t.lineWidth,
				pressureEnabled: this.#t.pressure,
				pointerType: t.pointerType,
				pressure: e.pressure
			})
		};
	}
	#re(e, t) {
		this.#Q(e.pointerId);
		let n = this.#e.getBoundingClientRect(), r = this.#d.mask ? nr(this.#d.mask) : null, i = this.#d;
		i.floating && (this.#d = {
			mask: i.mask,
			floating: null
		});
		let a = {
			pointerId: e.pointerId,
			pointerType: e.pointerType,
			layer: t,
			backup: Kn(t.surface),
			points: [],
			style: {
				tool: this.#t.tool,
				color: this.#t.color,
				clip: r
			},
			lineWidth: this.#t.lineWidth,
			rect: {
				left: n.left,
				top: n.top,
				width: n.width,
				height: n.height
			},
			engine: null,
			selBefore: i
		};
		a.engine = Hi(this.#t.tool, {
			layer: t.surface,
			backup: a.backup,
			color: this.#t.color,
			lineWidth: this.#t.lineWidth,
			settings: this.#h,
			pen: a.pointerType === "pen",
			clip: r
		});
		let o = this.#ne(e, a);
		this.#c = a, a.engine ? a.engine.add([this.#ie(e, a)]) : (a.points.push(o), Wi(t.surface, o, a.style)), this.#x(), this.#S("strokestart", {
			pointerType: a.pointerType,
			layerId: t.id,
			x: o.x,
			y: o.y,
			pressure: e.pressure
		});
	}
	#ie(e, t) {
		let { x: n, y: r } = Cn(e.clientX, e.clientY, t.rect, this.#t.width, this.#t.height), i = t.pointerType === "pen";
		return {
			x: n,
			y: r,
			cx: e.clientX,
			cy: e.clientY,
			t: e.timeStamp,
			pressure: i && this.#t.pressure ? e.pressure : null,
			tilt: i ? vr(e) : null
		};
	}
	#ae(e, t) {
		if (e.engine) e.engine.add(t.map((t) => this.#ie(t, e))), this.#x();
		else {
			for (let n of t) {
				let t = this.#ne(n, e), r = e.points[e.points.length - 1];
				(t.x !== r.x || t.y !== r.y) && (Gi(e.layer.surface, r, t, e.style), e.points.push(t));
			}
			this.#x();
		}
	}
	#oe(e) {
		let t = this.#u;
		if (t && e.pointerId === t.pointerId) {
			if (Tn({
				isStrokePointer: !0,
				pointerType: e.pointerType,
				buttons: e.buttons
			}) === "finish") {
				this.#X(t, null);
				return;
			}
			let n = typeof e.getCoalescedEvents == "function" ? e.getCoalescedEvents() : [];
			this.#Y(t, n.length > 0 ? n : [e]);
			return;
		}
		let n = this.#l;
		if (n && e.pointerId === n.pointerId) {
			Tn({
				isStrokePointer: !0,
				pointerType: e.pointerType,
				buttons: e.buttons
			}) === "finish" ? this.#l = null : this.#ee(e);
			return;
		}
		let r = this.#c, i = Tn({
			isStrokePointer: r !== null && e.pointerId === r.pointerId,
			pointerType: e.pointerType,
			buttons: e.buttons
		});
		if (!r || i === "ignore") return;
		if (i === "finish") {
			this.#le(r, null);
			return;
		}
		let a = typeof e.getCoalescedEvents == "function" ? e.getCoalescedEvents() : [];
		this.#ae(r, a.length > 0 ? a : [e]);
	}
	#se(e) {
		this.#l?.pointerId === e.pointerId && (this.#l = null), this.#u?.pointerId === e.pointerId && this.#X(this.#u, e);
		let t = this.#c;
		t && e.pointerId === t.pointerId && this.#le(t, e);
	}
	#ce(e) {
		this.#l?.pointerId === e.pointerId && (this.#l = null), this.#u?.pointerId === e.pointerId && this.#X(this.#u, null);
		let t = this.#c;
		t && e.pointerId === t.pointerId && this.#le(t, null);
	}
	#le(e, t) {
		if (e.engine) e.engine.end(t ? this.#ie(t, e) : null);
		else if (t) {
			let { x: n, y: r } = Cn(t.clientX, t.clientY, e.rect, this.#t.width, this.#t.height), i = e.points[e.points.length - 1];
			if (n !== i.x || r !== i.y) {
				let t = {
					x: n,
					y: r,
					width: i.width
				};
				Gi(e.layer.surface, i, t, e.style), e.points.push(t);
			}
		}
		this.#c = null, this.#x(), e.engine?.isDrying?.() ? (this.#p = {
			stroke: e,
			frame: requestAnimationFrame((e) => this.#de(e))
		}, this.#S("strokeend", {
			pointerType: e.pointerType,
			layerId: e.layer.id
		})) : (this.#ue(e), this.#S("strokeend", {
			pointerType: e.pointerType,
			layerId: e.layer.id
		}), this.#S("change", {}));
	}
	#ue(e) {
		let { layer: t, backup: n } = e, r = e.engine ? e.engine.dirtyRect() : wn(e.points, {
			width: this.#t.width,
			height: this.#t.height
		});
		if (r && r.width > 0 && r.height > 0) {
			let i = qn(n, r), a = qn(t.surface, r), o = this.#d.mask === e.selBefore.mask ? e.selBefore : this.#d, s = {
				mask: this.#d.mask,
				floating: null
			};
			this.#d = s, this.#r.push({
				undo: () => {
					Jn(t.surface, i, r), this.#O(o), this.#E(!1);
				},
				redo: () => {
					Jn(t.surface, a, r), this.#O(s), this.#E(!1);
				}
			});
		}
	}
	#de(e) {
		let t = this.#p;
		if (!t) return;
		let n = t.stroke.engine;
		n.advance?.(e), this.#x(), n.isDrying?.() ? t.frame = requestAnimationFrame((e) => this.#de(e)) : (this.#p = null, this.#ue(t.stroke), this.#S("change", {}));
	}
	#fe() {
		let e = this.#p;
		e && (cancelAnimationFrame(e.frame), this.#p = null, e.stroke.engine.dryAll?.(), this.#x(), this.#ue(e.stroke), this.#S("change", {}));
	}
	#pe(e) {
		this.#l?.pointerId === e.pointerId && this.#te(), this.#u?.pointerId === e.pointerId && this.#Z(), this.#c && e.pointerId === this.#c.pointerId && this.#he();
	}
	#me(...e) {
		this.#c && e.includes(this.#c.layer) && this.#he(), this.#Z();
	}
	#he() {
		let e = this.#c;
		return e ? (this.#c = null, Yn(e.layer.surface, e.backup), this.#x(), !0) : !1;
	}
};
export { oa as default };

//# sourceMappingURL=paint79.mjs.map