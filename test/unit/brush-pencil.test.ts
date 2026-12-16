import { describe, expect, it } from 'vitest';
import { PencilCoverage, pencilLevel, pencilTip } from '../../src/brush/pencil';

describe('pencilLevel(紙のうち色が乗る割合)', () => {
  it("min(1, max(0.05, 0.25 + 0.75 × P^0.8 − 0.4 × T'))", () => {
    expect(pencilLevel(1, 0)).toBe(1);
    expect(pencilLevel(0.5, 0)).toBeCloseTo(0.25 + 0.75 * Math.pow(0.5, 0.8), 10);
    expect(pencilLevel(0.5, 0.5)).toBeCloseTo(0.25 + 0.75 * Math.pow(0.5, 0.8) - 0.2, 10);
    expect(pencilLevel(0, 1)).toBe(0.05);
  });
});

describe('pencilTip(芯の腹)', () => {
  it("寝かせるほど、向きに沿って長く(1 + 3T'²)、幅が広く(1 + 0.6T')、薄く(1 − 0.45T')なる", () => {
    expect(pencilTip(10, 0)).toEqual({ rx: 5, ry: 5, density: 1 });
    const t = pencilTip(10, 0.5);
    expect(t.rx).toBeCloseTo(5 * 1.75, 10);
    expect(t.ry).toBeCloseTo(5 * 1.3, 10);
    expect(t.density).toBeCloseTo(1 - 0.225, 10);
  });
});

/** (cx, cy) を中心とする半径 r の円の中のピクセルの濃さ */
function alphasIn(c: PencilCoverage, cx: number, cy: number, r: number): number[] {
  const out: number[] = [];
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) out.push(c.at(x, y));
    }
  }
  return out;
}

function dabMany(c: PencilCoverage, n: number, p: number, tilt = 0, angle = 0) {
  for (let i = 0; i < n; i++) c.dab({ x: 100, y: 100, p, tilt, angle }, 80, 0.8);
}

describe('PencilCoverage', () => {
  it('grain が 0 なら、紙の凹凸によらず一様に塗る', () => {
    const c = new PencilCoverage(200, 200, 0);
    dabMany(c, 40, 0.3);
    for (const a of alphasIn(c, 100, 100, 15)) expect(a).toBeCloseTo(0.8, 2);
  });

  it('grain が 1 なら、紙のうち pencilLevel の割合にだけ色が乗る(筆圧が弱いほど少ない)', () => {
    for (const p of [0.2, 0.5, 0.9]) {
      const c = new PencilCoverage(200, 200, 1);
      dabMany(c, 40, p);
      const alphas = alphasIn(c, 100, 100, 18);
      const covered = alphas.filter((a) => a > 0.4).length / alphas.length;
      expect(Math.abs(covered - pencilLevel(p, 0))).toBeLessThan(0.08);
    }
  });

  it('1 本のストロークの中で何度なぞっても、濃さはブラシ先の濃さを超えない', () => {
    const c = new PencilCoverage(200, 200, 0.5);
    dabMany(c, 200, 1);
    for (const a of alphasIn(c, 100, 100, 40)) expect(a).toBeLessThanOrEqual(0.8 + 1e-6);
  });

  it('紙の凹みにも、濃さの (1 − grain) 倍までは色が乗る', () => {
    const c = new PencilCoverage(200, 200, 0.4);
    dabMany(c, 60, 0.1);
    const alphas = alphasIn(c, 100, 100, 18);
    expect(Math.min(...alphas)).toBeCloseTo(0.8 * 0.6, 2);
  });

  it('寝かせると、ブラシ先は向きに沿って長い楕円になる', () => {
    const c = new PencilCoverage(200, 200, 0);
    c.dab({ x: 100, y: 100, p: 1, tilt: 0.8, angle: Math.PI / 2 }, 20, 1);
    // 向き(下向き)に沿った半径は 10 × (1 + 3 × 0.64) ≒ 29、直交する向きは 10 × 1.48 ≒ 15
    expect(c.at(100, 100 + 25)).toBeGreaterThan(0);
    expect(c.at(100 + 25, 100)).toBe(0);
    expect(c.at(100 + 12, 100)).toBeGreaterThan(0);
  });
  it('太さ 0 のブラシ先は、何も描かない', () => {
    const c = new PencilCoverage(100, 100, 0);
    c.dab({ x: 50, y: 50, p: 1, tilt: 0, angle: 0 }, 0, 1);
    for (const a of alphasIn(c, 50, 50, 4)) expect(a).toBe(0);
  });

  it('1 ピクセルより細いブラシ先は、太さに応じて薄く塗る(半径の下限で太く描かない)', () => {
    const total = (size: number) => {
      const c = new PencilCoverage(100, 100, 0);
      for (let x = 20; x <= 80; x += 0.5) c.dab({ x, y: 50.5, p: 1, tilt: 0, angle: 0 }, size, 1);
      return alphasIn(c, 50, 50, 3).reduce((a, b) => a + b, 0);
    };
    expect(total(0.1)).toBeLessThan(total(1) * 0.2);
  });

  it('太さ 1 の線も、ピクセルの境目に沿って描いた場合に消えず、隣り合う 2 行に分けて塗る', () => {
    const line = (y: number) => {
      const c = new PencilCoverage(100, 100, 0);
      for (let x = 20; x <= 80; x += 0.5) c.dab({ x, y, p: 1, tilt: 0, angle: 0 }, 1, 1);
      return c;
    };
    // 境目(y = 50)に沿った線は、上下の 2 行に半分ずつ
    const edge = line(50);
    expect(edge.at(50, 49)).toBeGreaterThan(0.3);
    expect(edge.at(50, 50)).toBeGreaterThan(0.3);
    expect(edge.at(50, 49) + edge.at(50, 50)).toBeLessThan(1.1);
    // ピクセルの中心(y = 50.5)に沿った線は、その行を濃く塗る
    const center = line(50.5);
    expect(center.at(50, 50)).toBeGreaterThan(0.6);
  });
});
