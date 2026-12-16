// 選択範囲のモデル(docs/specs/selection.md の「選択範囲」)
import { describe, expect, test } from 'vitest';
import {
  boxMask,
  combineMasks,
  fullMask,
  invertMask,
  isSelected,
  maskBoundsWithin,
  maskEdgesPath,
  maskRunsPath,
  polygonMask,
  rectMask,
  translateMask,
  type Mask,
} from '../../src/model/selection';

const canvas = { width: 10, height: 8 };

/** マスクを、キャンバス全体の文字列の図にする(# が選択、. が非選択) */
function draw(m: Mask | null, size = canvas): string[] {
  const rows: string[] = [];
  for (let y = 0; y < size.height; y++) {
    let row = '';
    for (let x = 0; x < size.width; x++) row += m && isSelected(m, x, y) ? '#' : '.';
    rows.push(row);
  }
  return rows;
}

describe('rectMask', () => {
  test('画素の中心が矩形の内側にある画素を選択する', () => {
    const m = rectMask({ x: 1, y: 1 }, { x: 4, y: 3 }, canvas);
    expect(m).toMatchObject({ x: 1, y: 1, width: 3, height: 2 });
    expect(draw(m).slice(0, 4)).toEqual(['..........', '.###......', '.###......', '..........']);
  });

  test('対角の 2 点の順序によらない', () => {
    expect(rectMask({ x: 4, y: 3 }, { x: 1, y: 1 }, canvas)).toEqual(
      rectMask({ x: 1, y: 1 }, { x: 4, y: 3 }, canvas),
    );
  });

  test('中心が辺の上にある画素も選択する', () => {
    // 中心 1.5 と 3.5 は辺の上
    const m = rectMask({ x: 1.5, y: 1.5 }, { x: 3.5, y: 1.5 }, canvas);
    expect(m).toMatchObject({ x: 1, y: 1, width: 3, height: 1 });
  });

  test('2 点が同じ(動かさずに離した)場合は、画素の中心にあっても null(図形の内側がない)', () => {
    expect(rectMask({ x: 2.5, y: 2.5 }, { x: 2.5, y: 2.5 }, canvas)).toBeNull();
  });

  test('中心を含まない矩形は null(選択範囲なし)', () => {
    expect(rectMask({ x: 2, y: 2 }, { x: 2, y: 2 }, canvas)).toBeNull();
    expect(rectMask({ x: 1.6, y: 1 }, { x: 2.4, y: 5 }, canvas)).toBeNull();
  });

  test('キャンバスの外の部分は含めない', () => {
    expect(rectMask({ x: -5, y: -5 }, { x: 2, y: 100 }, canvas)).toMatchObject({
      x: 0,
      y: 0,
      width: 2,
      height: 8,
    });
    expect(rectMask({ x: 20, y: 0 }, { x: 30, y: 5 }, canvas)).toBeNull();
  });

  test('fullMask はキャンバス全体を選択する', () => {
    expect(fullMask(canvas)).toMatchObject({ x: 0, y: 0, width: 10, height: 8 });
  });
});

describe('boxMask', () => {
  test('キャンバスの外にはみ出す部分を含む、画像の矩形の選択範囲を作る', () => {
    const m = boxMask({ x: -2, y: 6, width: 4, height: 3 });
    expect({ x: m.x, y: m.y, width: m.width, height: m.height }).toEqual({
      x: -2,
      y: 6,
      width: 4,
      height: 3,
    });
    expect(maskBoundsWithin(m, canvas)).toEqual({ x: 0, y: 6, width: 2, height: 2 });
    expect(draw(m).slice(6)).toEqual(['##........', '##........']);
  });
});

describe('polygonMask', () => {
  test('多角形の内側の画素を選択する', () => {
    const m = polygonMask(
      [
        { x: 0, y: 0 },
        { x: 6, y: 0 },
        { x: 0, y: 6 },
      ],
      canvas,
    );
    expect(draw(m)).toEqual([
      '######....',
      '#####.....',
      '####......',
      '###.......',
      '##........',
      '#.........',
      '..........',
      '..........',
    ]);
  });

  test('点が 3 つ未満の場合は null', () => {
    expect(polygonMask([], canvas)).toBeNull();
    expect(
      polygonMask(
        [
          { x: 0, y: 0 },
          { x: 5, y: 5 },
        ],
        canvas,
      ),
    ).toBeNull();
  });

  test('非ゼロ回転数規則: 同じ所を 2 回囲んだ部分も内側', () => {
    // 同じ矩形を 2 周する
    const loop = [
      { x: 1, y: 1 },
      { x: 5, y: 1 },
      { x: 5, y: 5 },
      { x: 1, y: 5 },
    ];
    const m = polygonMask([...loop, ...loop], canvas);
    expect(m).toEqual(rectMask({ x: 1, y: 1 }, { x: 5, y: 5 }, canvas));
  });

  test('交差する 8 の字は、両方の輪を選択する', () => {
    const m = polygonMask(
      [
        { x: 0, y: 0 },
        { x: 8, y: 8 },
        { x: 8, y: 0 },
        { x: 0, y: 8 },
      ],
      canvas,
    );
    expect(isSelected(m!, 1, 4)).toBe(true);
    expect(isSelected(m!, 7, 4)).toBe(true);
    expect(isSelected(m!, 4, 1)).toBe(false);
  });

  test('中心が辺の上にある画素を選択する', () => {
    // 辺が画素の中心を通る三角形
    const m = polygonMask(
      [
        { x: 2.5, y: 2.5 },
        { x: 4.5, y: 2.5 },
        { x: 2.5, y: 4.5 },
      ],
      canvas,
    );
    expect(draw(m).slice(2, 5)).toEqual(['..###.....', '..##......', '..#.......']);
  });

  test('斜めの辺の上にある中心は、交点の計算の丸め誤差によらず選択する', () => {
    // (0,0)-(11,11) の辺は、すべての画素 (k, k) の中心を通る。
    // 割合 t を先に求めると、k = 7 の交点が 7.499999999999999 になる
    const size = { width: 12, height: 12 };
    const m = polygonMask(
      [
        { x: 0, y: 0 },
        { x: 11, y: 11 },
        { x: 0, y: 11 },
      ],
      size,
    );
    for (let k = 0; k < 11; k++) expect(isSelected(m!, k, k), `(${k}, ${k})`).toBe(true);
    expect(isSelected(m!, 8, 7)).toBe(false);
  });

  test('辺の上にある中心の判定は、辺の向きによらない', () => {
    // 同じ三角形を逆回りにした場合も、斜めの辺の上の画素を選択する
    const size = { width: 30, height: 30 };
    const forward = [
      { x: 0, y: 0 },
      { x: 29, y: 29 },
      { x: 0, y: 29 },
    ];
    const a = polygonMask(forward, size);
    const b = polygonMask([...forward].reverse(), size);
    for (let k = 0; k < 29; k++) {
      expect(isSelected(a!, k, k), `forward (${k}, ${k})`).toBe(true);
      expect(isSelected(b!, k, k), `reverse (${k}, ${k})`).toBe(true);
    }
  });

  test('キャンバスの外の部分は含めない', () => {
    const m = polygonMask(
      [
        { x: -10, y: -10 },
        { x: 20, y: -10 },
        { x: 20, y: 20 },
        { x: -10, y: 20 },
      ],
      canvas,
    );
    expect(m).toEqual(fullMask(canvas));
  });
});

describe('combineMasks', () => {
  const a = rectMask({ x: 0, y: 0 }, { x: 4, y: 4 }, canvas);
  const b = rectMask({ x: 2, y: 2 }, { x: 6, y: 6 }, canvas);

  test('replace は新しい図形で置き換える', () => {
    expect(combineMasks(a, b, 'replace', canvas)).toEqual(b);
    expect(combineMasks(a, null, 'replace', canvas)).toBeNull();
  });

  test('add・subtract・intersect', () => {
    expect(draw(combineMasks(a, b, 'add', canvas)).slice(0, 7)).toEqual([
      '####......',
      '####......',
      '######....',
      '######....',
      '..####....',
      '..####....',
      '..........',
    ]);
    expect(draw(combineMasks(a, b, 'subtract', canvas)).slice(0, 5)).toEqual([
      '####......',
      '####......',
      '##........',
      '##........',
      '..........',
    ]);
    expect(combineMasks(a, b, 'intersect', canvas)).toEqual(
      rectMask({ x: 2, y: 2 }, { x: 4, y: 4 }, canvas),
    );
  });

  test('それまでの選択範囲がない場合', () => {
    expect(combineMasks(null, b, 'add', canvas)).toEqual(b);
    expect(combineMasks(null, b, 'subtract', canvas)).toBeNull();
    expect(combineMasks(null, b, 'intersect', canvas)).toBeNull();
  });

  test('結果にキャンバスの外の部分を含めない', () => {
    const outside = translateMask(a!, -2, 0);
    expect(combineMasks(outside, null, 'add', canvas)).toEqual(
      rectMask({ x: 0, y: 0 }, { x: 2, y: 4 }, canvas),
    );
  });
});

describe('invertMask', () => {
  test('キャンバスのうち、選択されていない画素を選択する', () => {
    const m = rectMask({ x: 0, y: 0 }, { x: 10, y: 4 }, canvas)!;
    expect(invertMask(m, canvas)).toEqual(rectMask({ x: 0, y: 4 }, { x: 10, y: 8 }, canvas));
  });

  test('全体を選択していた場合は null', () => {
    expect(invertMask(fullMask(canvas), canvas)).toBeNull();
  });
});

describe('maskBoundsWithin', () => {
  test('キャンバスの中にある部分を囲む最小の矩形', () => {
    const m = translateMask(rectMask({ x: 0, y: 0 }, { x: 4, y: 3 }, canvas)!, -2, 6);
    expect(maskBoundsWithin(m, canvas)).toEqual({ x: 0, y: 6, width: 2, height: 2 });
  });

  test('すべてキャンバスの外にある場合は null', () => {
    const m = translateMask(rectMask({ x: 0, y: 0 }, { x: 4, y: 3 }, canvas)!, 20, 0);
    expect(maskBoundsWithin(m, canvas)).toBeNull();
  });
});

describe('パス', () => {
  // L 字形: (1,1)-(3,1) と (1,2)
  const l = combineMasks(
    rectMask({ x: 1, y: 1 }, { x: 4, y: 2 }, canvas),
    rectMask({ x: 1, y: 2 }, { x: 2, y: 3 }, canvas),
    'add',
    canvas,
  )!;

  test('maskRunsPath は行ごとの区間の矩形', () => {
    expect(maskRunsPath(l)).toBe('M1 1h3v1h-3zM1 2h1v1h-1z');
  });

  // 枠の破線を途切れずに流すため、境界は輪郭ごとに 1 本の閉じたパスにする
  test('maskEdgesPath は、境界を輪郭ごとに 1 本の閉じたパスで表す(同じ直線上の辺はまとめる)', () => {
    expect(maskEdgesPath(l)).toBe('M1 1H4V2H2V3H1Z');
  });

  test('maskEdgesPath は、穴の輪郭も別の閉じたパスで表す', () => {
    const ring = combineMasks(
      rectMask({ x: 0, y: 0 }, { x: 3, y: 3 }, canvas),
      rectMask({ x: 1, y: 1 }, { x: 2, y: 2 }, canvas),
      'subtract',
      canvas,
    )!;
    expect(maskEdgesPath(ring)).toBe('M0 0H3V3H0ZM2 1H1V2H2Z');
  });

  test('maskEdgesPath は、角だけで接する画素を別の輪郭にする', () => {
    const diagonal = combineMasks(
      rectMask({ x: 0, y: 0 }, { x: 1, y: 1 }, canvas),
      rectMask({ x: 1, y: 1 }, { x: 2, y: 2 }, canvas),
      'add',
      canvas,
    )!;
    expect(maskEdgesPath(diagonal)).toBe('M0 0H1V1H0ZM1 1H2V2H1Z');
  });

  test('maskEdgesPath は、斜めの辺の階段も 1 本につなげる', () => {
    const stairs = polygonMask(
      [
        { x: 0, y: 0 },
        { x: 3, y: 0 },
        { x: 0, y: 3 },
      ],
      canvas,
    )!;
    // 輪郭が 1 つなら、M と Z は 1 つずつ
    const d = maskEdgesPath(stairs);
    expect(d.match(/M/g)).toHaveLength(1);
    expect(d.match(/Z/g)).toHaveLength(1);
  });
});
