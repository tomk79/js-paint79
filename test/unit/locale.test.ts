import { describe, expect, test } from 'vitest';
import {
  backgroundLayerName,
  copyLayerName,
  isRtlLocale,
  LOCALES,
  newLayerName,
  resolveLocale,
  validateLocale,
  type Locale,
} from '../../src/model/locale';

describe('resolveLocale', () => {
  test('主言語サブタグで対応言語を決める', () => {
    expect(resolveLocale('ja-JP')).toBe('ja');
    expect(resolveLocale('en-GB')).toBe('en');
    expect(resolveLocale('pt-BR')).toBe('pt');
    expect(resolveLocale('de')).toBe('de');
  });

  test('中国語は、文字サブタグ Hant または地域 TW / HK / MO なら zh-TW、それ以外は zh-CN', () => {
    expect(resolveLocale('zh')).toBe('zh-CN');
    expect(resolveLocale('zh-CN')).toBe('zh-CN');
    expect(resolveLocale('zh-Hans-CN')).toBe('zh-CN');
    expect(resolveLocale('zh-SG')).toBe('zh-CN');
    expect(resolveLocale('zh-TW')).toBe('zh-TW');
    expect(resolveLocale('zh-HK')).toBe('zh-TW');
    expect(resolveLocale('zh-MO')).toBe('zh-TW');
    expect(resolveLocale('zh-Hant')).toBe('zh-TW');
    expect(resolveLocale('zh-Hant-CN')).toBe('zh-TW');
  });

  test('中国語の文字サブタグ・地域サブタグは、その位置にあるものだけで判定する', () => {
    // 拡張言語サブタグの後の文字・地域サブタグ
    expect(resolveLocale('zh-yue-HK')).toBe('zh-TW');
    expect(resolveLocale('zh-cmn-Hant')).toBe('zh-TW');
    expect(resolveLocale('zh-Latn-TW')).toBe('zh-TW');
    // 拡張・私用サブタグの中の値は、文字・地域サブタグではない
    expect(resolveLocale('zh-Hans-CN-x-tw')).toBe('zh-CN');
    expect(resolveLocale('zh-CN-u-rg-hkzzzz')).toBe('zh-CN');
    expect(resolveLocale('zh-x-hant')).toBe('zh-CN');
    // 文字サブタグの位置にない Hant、地域サブタグの位置にない TW
    expect(resolveLocale('zh-CN-hant')).toBe('zh-CN');
  });

  test('大文字・小文字を区別せず、前後の空白を無視し、区切りに _ も使える', () => {
    expect(resolveLocale(' JA ')).toBe('ja');
    expect(resolveLocale('zh_tw')).toBe('zh-TW');
    expect(resolveLocale('ZH-hant')).toBe('zh-TW');
    expect(resolveLocale('Pt_br')).toBe('pt');
  });

  test('対応していない言語は en', () => {
    expect(resolveLocale('it')).toBe('en');
    expect(resolveLocale('jv')).toBe('en');
    expect(resolveLocale('x-private')).toBe('en');
  });
});

describe('validateLocale', () => {
  test('文字列を検証し、言語コードを返す', () => {
    expect(validateLocale('ko-KR')).toBe('ko');
  });

  test('文字列でない場合は TypeError、空文字列(空白のみを含む)の場合は RangeError', () => {
    expect(() => validateLocale(1)).toThrow(TypeError);
    expect(() => validateLocale(null)).toThrow(TypeError);
    expect(() => validateLocale('')).toThrow(RangeError);
    expect(() => validateLocale('  ')).toThrow(RangeError);
  });
});

// docs/specs/i18n.md の「既定のレイヤー名」の表
const NAMES: Record<Locale, [string, string, string]> = {
  en: ['Layer 3', 'Sketch copy', 'Background'],
  ja: ['レイヤー 3', 'Sketch のコピー', '背景'],
  'zh-CN': ['图层 3', 'Sketch 拷贝', '背景'],
  'zh-TW': ['圖層 3', 'Sketch 拷貝', '背景'],
  ar: ['طبقة 3', 'نسخة من Sketch', 'الخلفية'],
  hi: ['लेयर 3', 'Sketch की कॉपी', 'पृष्ठभूमि'],
  es: ['Capa 3', 'Sketch copia', 'Fondo'],
  fr: ['Calque 3', 'Sketch copie', 'Arrière-plan'],
  bn: ['লেয়ার 3', 'Sketch-এর কপি', 'পটভূমি'],
  ru: ['Слой 3', 'Sketch копия', 'Фон'],
  pt: ['Camada 3', 'Sketch cópia', 'Fundo'],
  ur: ['لیئر 3', 'Sketch کی کاپی', 'پس منظر'],
  id: ['Lapisan 3', 'Salinan Sketch', 'Latar belakang'],
  de: ['Ebene 3', 'Sketch Kopie', 'Hintergrund'],
  ko: ['레이어 3', 'Sketch 사본', '배경'],
  vi: ['Lớp 3', 'Sketch bản sao', 'Nền'],
};

describe('既定のレイヤー名', () => {
  test.each(LOCALES)('%s', (locale) => {
    const [layer, copy, background] = NAMES[locale];
    expect(newLayerName(locale, 3)).toBe(layer);
    expect(copyLayerName(locale, 'Sketch')).toBe(copy);
    expect(backgroundLayerName(locale)).toBe(background);
  });

  test('対応言語は 16 言語', () => {
    expect([...LOCALES].sort()).toEqual(Object.keys(NAMES).sort());
  });
});

describe('isRtlLocale', () => {
  test('ar と ur だけが右から左', () => {
    expect(LOCALES.filter(isRtlLocale)).toEqual(['ar', 'ur']);
  });
});
