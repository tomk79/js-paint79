import { describe, expect, it } from 'vitest';
import type { RawSample } from '../../src/brush/stroke-input';
import {
  mixPaint,
  watercolorTip,
  WatercolorStroke,
  type WatercolorStrokeOptions,
} from '../../src/brush/watercolor';

describe('mixPaint(絵の具の混色)', () => {
  it('黄色と青を混ぜると、緑になる(減法混色)', () => {
    const [r, g, b] = mixPaint([
      { rgb: [240, 208, 32], amount: 1 },
      { rgb: [30, 90, 160], amount: 1 },
    ]);
    expect(g).toBeGreaterThan(r + 30);
    expect(g).toBeGreaterThan(b + 30);
  });

  it('1 色だけなら、その色のまま', () => {
    expect(mixPaint([{ rgb: [200, 100, 50], amount: 0.7 }])).toEqual([200, 100, 50]);
  });

  it('1 色だけなら、sRGB のどの値も変わらない(描いていない色が、混色の計算で変わらないようにするため)', () => {
    for (let v = 0; v < 256; v++) {
      expect(mixPaint([{ rgb: [v, 255 - v, v], amount: 0.5 }])).toEqual([v, 255 - v, v]);
    }
  });

  it('量が多い色に寄る', () => {
    const red: [number, number, number] = [220, 30, 30];
    const white: [number, number, number] = [255, 255, 255];
    const mostlyRed = mixPaint([
      { rgb: red, amount: 3 },
      { rgb: white, amount: 1 },
    ]);
    const mostlyWhite = mixPaint([
      { rgb: red, amount: 1 },
      { rgb: white, amount: 3 },
    ]);
    expect(mostlyRed[1]).toBeLessThan(mostlyWhite[1]);
  });
});

type Rgba = [number, number, number, number];

/** 一色で塗られたレイヤー(rgba が null なら透明) */
function layerOf(rgba: Rgba | null) {
  return (_x: number, _y: number, w: number, h: number) => {
    const out = new Uint8ClampedArray(w * h * 4);
    if (rgba) for (let i = 0; i < w * h; i++) out.set(rgba, i * 4);
    return out;
  };
}

const DEFAULT_SETTINGS = {
  opacity: 0.6,
  sizePressure: 0,
  opacityPressure: 0,
  smoothing: 0,
  water: 0.6,
  mixing: 0.5,
  edge: 0.5,
  granulation: 0,
  tilt: 0.7,
};

function stroke(
  options: Omit<Partial<WatercolorStrokeOptions>, 'settings'> & {
    settings?: Partial<typeof DEFAULT_SETTINGS>;
  } = {},
) {
  return new WatercolorStroke({
    width: 300,
    height: 200,
    read: layerOf(null),
    color: [30, 90, 160, 255],
    lineWidth: 30,
    pen: true,
    ...options,
    settings: { ...DEFAULT_SETTINGS, ...options.settings },
  });
}

/** (x0, y) から (x1, y) まで、4 ピクセルごとに 16 ミリ秒の間隔で動かすペンの入力 */
function samples(x0: number, x1: number, y: number): RawSample[] {
  const out: RawSample[] = [];
  for (let x = x0, t = 0; x <= x1; x += 4, t += 16) {
    out.push({ x, y, cx: x, cy: y, t, pressure: 1, tilt: { altitude: Math.PI / 2, azimuth: 0 } });
  }
  return out;
}

function paint(s: WatercolorStroke, x0 = 60, x1 = 240, y = 100): WatercolorStroke {
  const input = samples(x0, x1, y);
  s.add(input);
  s.end(input[input.length - 1]!, input[input.length - 1]!.t);
  return s;
}

function pixelOf(s: WatercolorStroke, x: number, y: number): Rgba {
  const d = s.render({ x, y, width: 1, height: 1 });
  return [d[0]!, d[1]!, d[2]!, d[3]!];
}

/** y 方向に、不透明度が 0 より大きいピクセルが続く幅 */
function spread(s: WatercolorStroke, x: number): number {
  let n = 0;
  for (let y = 0; y < 200; y++) if (pixelOf(s, x, y)[3] > 0) n++;
  return n;
}

describe('WatercolorStroke', () => {
  it('筆圧から求めた太さが 1 ピクセルより細い点は、太さに応じて薄く描く', () => {
    const s = stroke({ settings: { water: 0, sizePressure: 1, opacity: 1 } });
    const tap: RawSample = {
      x: 150,
      y: 100,
      cx: 150,
      cy: 100,
      t: 0,
      pressure: 0.001,
      tilt: { altitude: Math.PI / 2, azimuth: 0 },
    };
    s.add([tap]);
    s.end(tap, 0);
    // 太さは 30 × 0.001 = 0.03 ピクセル
    for (let y = 97; y <= 103; y++) {
      for (let x = 147; x <= 153; x++) expect(pixelOf(s, x, y)[3]).toBeLessThan(20);
    }
  });

  it('キャンバスの外で初めて太さが 0 より大きくなっても、例外を投げない', () => {
    const s = stroke({ settings: { water: 0, sizePressure: 1 }, lineWidth: 20 });
    const at = (x: number, t: number, pressure: number): RawSample => ({
      x,
      y: 100,
      cx: x,
      cy: 100,
      t,
      pressure,
      tilt: { altitude: Math.PI / 2, azimuth: 0 },
    });
    expect(() => {
      s.add([at(150, 0, 0), at(600, 16, 0), at(602, 32, 1)]);
      s.add([at(250, 48, 1)]);
      s.end(at(250, 64, 1), 64);
    }).not.toThrow();
    // キャンバスに戻ってからの線は描く
    expect(pixelOf(s, 270, 100)[3]).toBeGreaterThan(0);
  });

  it('筆圧から求めた太さが 0 の点では、何も描かない', () => {
    const s = stroke({ settings: { water: 0, sizePressure: 1 } });
    const tap: RawSample = {
      x: 150,
      y: 100,
      cx: 150,
      cy: 100,
      t: 0,
      pressure: 0,
      tilt: { altitude: Math.PI / 2, azimuth: 0 },
    };
    s.add([tap]);
    s.end(tap, 0);
    for (let y = 95; y <= 105; y++) {
      for (let x = 145; x <= 155; x++) expect(pixelOf(s, x, y)[3]).toBe(0);
    }
  });

  it('water が 0 なら広がらず、離したときに乾く', () => {
    const s = paint(stroke({ settings: { water: 0 } }));
    expect(s.drying).toBe(false);
    expect(spread(s, 150)).toBeLessThanOrEqual(32);
    expect(pixelOf(s, 150, 100)[3]).toBeGreaterThan(100);
  });

  it('water が大きいほど、乾くまでに広く広がる', () => {
    const little = paint(stroke({ settings: { water: 0.3 } }));
    const much = paint(stroke({ settings: { water: 1 } }));
    expect(little.drying).toBe(true);
    little.dryAll();
    much.dryAll();
    const base = spread(paint(stroke({ settings: { water: 0 } })), 150);
    expect(spread(little, 150)).toBeGreaterThan(base);
    expect(spread(much, 150)).toBeGreaterThan(spread(little, 150) + 4);
  });

  it('edge が大きいと、縁が内側より濃くなる', () => {
    const s = paint(stroke({ settings: { edge: 1, water: 0.8 } }));
    s.dryAll();
    const column: number[] = [];
    for (let y = 0; y < 200; y++) column.push(pixelOf(s, 150, y)[3]);
    const inside = column.filter((a) => a > 0);
    const center = column[100]!;
    expect(Math.max(...inside)).toBeGreaterThan(center + 25);
  });

  it('同じ入力からは、同じ結果になる', () => {
    const a = paint(stroke());
    const b = paint(stroke());
    a.dryAll();
    b.dryAll();
    const rect = { x: 0, y: 0, width: 300, height: 200 };
    expect(a.render(rect)).toEqual(b.render(rect));
  });

  it('乾くのを待った場合と、一気に乾かした場合とで、結果が同じ', () => {
    const waited = paint(stroke());
    const end = 16 * 46;
    for (let t = end; waited.drying; t += 16) waited.advance(t);
    const settled = paint(stroke());
    settled.advance(end + 100);
    settled.dryAll();
    expect(settled.drying).toBe(false);
    const rect = { x: 0, y: 0, width: 300, height: 200 };
    expect(waited.render(rect)).toEqual(settled.render(rect));
  });

  it('乾くまでの時間は water × 1500 ミリ秒', () => {
    const s = paint(stroke({ settings: { water: 0.4 } }));
    const end = 16 * 45;
    s.advance(end + 590);
    expect(s.drying).toBe(true);
    for (let t = end + 590; t <= end + 620; t += 1) s.advance(t, Infinity);
    expect(s.drying).toBe(false);
  });

  it('アクティブレイヤーの色と、絵の具のように混ざる(青の上に黄色を塗ると緑)', () => {
    const s = paint(
      stroke({
        read: layerOf([30, 90, 160, 255]),
        color: [240, 208, 32, 255],
        settings: { water: 0 },
      }),
    );
    const [r, g, b, a] = pixelOf(s, 150, 100);
    expect(a).toBe(255);
    expect(g).toBeGreaterThan(r + 20);
    expect(g).toBeGreaterThan(b + 20);
  });

  it('透明な所に描くと、描画色で、濃さに応じた半透明になる', () => {
    const s = paint(stroke({ color: [200, 40, 40, 255], settings: { water: 0, opacity: 0.6 } }));
    const [r, g, b, a] = pixelOf(s, 150, 100);
    expect([r, g, b]).toEqual([200, 40, 40]);
    expect(Math.abs(a - 153)).toBeLessThanOrEqual(3);
  });

  it('筆は通った所の色を mixing の強さで拾い、その先へ引きずる', () => {
    // 左半分が赤、右半分が透明なレイヤーの上を、左から右へ黄色で塗る
    const read = (x0: number, y0: number, w: number, h: number) => {
      const out = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) if (x0 + x < 150) out.set([220, 20, 20, 255], (y * w + x) * 4);
      }
      return out;
    };
    const yellow: [number, number, number, number] = [240, 220, 30, 255];
    const none = paint(stroke({ read, color: yellow, settings: { water: 0, mixing: 0 } }), 40, 240);
    const much = paint(stroke({ read, color: yellow, settings: { water: 0, mixing: 1 } }), 40, 240);
    // 赤い所を抜けた直後は、拾った赤の分だけ緑が少ない
    expect(pixelOf(much, 170, 100)[1]).toBeLessThan(pixelOf(none, 170, 100)[1] - 10);
  });

  it('granulation が大きいほど、紙の凹凸による色むらが強い', () => {
    const variance = (granulation: number) => {
      const s = paint(stroke({ settings: { granulation, water: 0 } }));
      const xs: number[] = [];
      for (let y = 95; y <= 105; y++) for (let x = 100; x < 200; x++) xs.push(pixelOf(s, x, y)[3]);
      const m = xs.reduce((p, c) => p + c, 0) / xs.length;
      return xs.reduce((p, c) => p + (c - m) ** 2, 0) / xs.length;
    };
    expect(variance(0)).toBeLessThan(1);
    expect(variance(1)).toBeGreaterThan(variance(0) + 20);
  });

  it('描いていない所は、ストローク前のレイヤーのまま', () => {
    const orig: Rgba = [12, 34, 56, 78];
    const s = paint(stroke({ read: layerOf(orig) }));
    s.dryAll();
    expect(pixelOf(s, 5, 5)).toEqual(orig);
    expect(pixelOf(s, 150, 30)).toEqual(orig);
  });
});

describe('watercolorTip(筆の形)', () => {
  it("ペンでは、寝かせるほど向きに沿って長く(1 + 1.8T')、幅が広く(1 + 0.3T')なる", () => {
    const t = watercolorTip(20, 0.5, true);
    expect(t.rx).toBeCloseTo(10 * 1.9, 10);
    expect(t.ry).toBeCloseTo(10 * 1.15, 10);
  });

  it('マウスとタッチでは、動かしている向きに沿って 1.15 倍の長さ', () => {
    expect(watercolorTip(20, 0, false)).toEqual({ rx: 11.5, ry: 10 });
  });
});
