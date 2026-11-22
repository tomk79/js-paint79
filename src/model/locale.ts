// 言語の決定と、既定のレイヤー名(DOM 非依存)
// 仕様: docs/specs/i18n.md
export const LOCALES = [
  'en',
  'ja',
  'zh-CN',
  'zh-TW',
  'ar',
  'hi',
  'es',
  'fr',
  'bn',
  'ru',
  'pt',
  'ur',
  'id',
  'de',
  'ko',
  'vi',
] as const;
export type Locale = (typeof LOCALES)[number];

/** BCP 47 の言語タグを、対応言語の言語コードに対応付ける(docs/specs/i18n.md の「言語の決定」) */
export function resolveLocale(tag: string): Locale {
  const [primary = '', ...rest] = tag.trim().toLowerCase().split(/[-_]/);
  if (primary === 'zh') {
    // 繁体字を使う地域・文字の指定があれば繁体字、それ以外は簡体字とする。
    // BCP 47 の並び(言語-拡張言語-文字-地域-…)に従い、文字・地域サブタグの位置にあるものだけを見る。
    // 拡張・私用サブタグ(x-tw 等)の中の値を、地域と取り違えないため
    let i = 0;
    while (i < 3 && /^[a-z]{3}$/.test(rest[i] ?? '')) i++; // 拡張言語サブタグ(最大 3 つ)
    const script = /^[a-z]{4}$/.test(rest[i] ?? '') ? rest[i++] : undefined;
    const region = /^([a-z]{2}|\d{3})$/.test(rest[i] ?? '') ? rest[i] : undefined;
    const traditional = script === 'hant' || region === 'tw' || region === 'hk' || region === 'mo';
    return traditional ? 'zh-TW' : 'zh-CN';
  }
  return LOCALES.find((l) => l === primary) ?? 'en';
}

/** locale を検証する。対応していない言語は例外にせず en とする(docs/specs/api.md の「引数の検証」) */
export function validateLocale(value: unknown, name = 'locale'): Locale {
  if (typeof value !== 'string') throw new TypeError(`${name} には文字列を指定してください`);
  if (value.trim() === '') throw new RangeError(`${name} に空文字列は指定できません`);
  return resolveLocale(value);
}

interface LayerNameFormat {
  /** 新しいレイヤーの名前。{n} を通し番号に置き換える */
  layer: string;
  /** 複製したレイヤーの名前。{name} を元の名前に置き換える */
  copy: string;
  /** PSD の背景レイヤーの名前 */
  background: string;
}

// これらの名前はファイルに保存され、getLayers() で取得できるため、仕様(docs/specs/i18n.md)で定めている
const LAYER_NAMES: Record<Locale, LayerNameFormat> = {
  en: { layer: 'Layer {n}', copy: '{name} copy', background: 'Background' },
  ja: { layer: 'レイヤー {n}', copy: '{name} のコピー', background: '背景' },
  'zh-CN': { layer: '图层 {n}', copy: '{name} 拷贝', background: '背景' },
  'zh-TW': { layer: '圖層 {n}', copy: '{name} 拷貝', background: '背景' },
  ar: { layer: 'طبقة {n}', copy: 'نسخة من {name}', background: 'الخلفية' },
  hi: { layer: 'लेयर {n}', copy: '{name} की कॉपी', background: 'पृष्ठभूमि' },
  es: { layer: 'Capa {n}', copy: '{name} copia', background: 'Fondo' },
  fr: { layer: 'Calque {n}', copy: '{name} copie', background: 'Arrière-plan' },
  bn: { layer: 'লেয়ার {n}', copy: '{name}-এর কপি', background: 'পটভূমি' },
  ru: { layer: 'Слой {n}', copy: '{name} копия', background: 'Фон' },
  pt: { layer: 'Camada {n}', copy: '{name} cópia', background: 'Fundo' },
  ur: { layer: 'لیئر {n}', copy: '{name} کی کاپی', background: 'پس منظر' },
  id: { layer: 'Lapisan {n}', copy: 'Salinan {name}', background: 'Latar belakang' },
  de: { layer: 'Ebene {n}', copy: '{name} Kopie', background: 'Hintergrund' },
  ko: { layer: '레이어 {n}', copy: '{name} 사본', background: '배경' },
  vi: { layer: 'Lớp {n}', copy: '{name} bản sao', background: 'Nền' },
};

/** 新しいレイヤーの名前。通し番号は言語によらず ASCII の数字で表す */
export function newLayerName(locale: Locale, n: number): string {
  return LAYER_NAMES[locale].layer.replace('{n}', String(n));
}

export function copyLayerName(locale: Locale, name: string): string {
  // 置換文字列の $ を特別扱いさせないため、関数で置き換える
  return LAYER_NAMES[locale].copy.replace('{name}', () => name);
}

export function backgroundLayerName(locale: Locale): string {
  return LAYER_NAMES[locale].background;
}

export function isRtlLocale(locale: Locale): boolean {
  return locale === 'ar' || locale === 'ur';
}
