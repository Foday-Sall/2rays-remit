import type { LogoName } from '@/components/BrandLogo';

type Known = [shape: RegExp, name: string, logo: LogoName];
const APPS: Known[] = [[/okhttp/i, 'Android app', 'android'], [/CFNetwork|Darwin/, 'iPhone app', 'apple']];
// Most browsers also call themselves Chrome or Safari, so those two come last.
const BROWSERS: Known[] = [
  [/FBAN|FBAV/, 'Inside Facebook', 'facebook'], [/Instagram/, 'Inside Instagram', 'instagram'],
  [/Edg/, 'Edge', 'edge'], [/SamsungBrowser/, 'Samsung Internet', 'samsung'], [/Opera Mini|OPiOS/, 'Opera Mini', 'operamini'], [/OPR\/|OPT\/|Opera/, 'Opera', 'opera'],
  [/UCBrowser|UCWEB/, 'UC Browser', 'uc'], [/HuaweiBrowser/, 'Huawei Browser', 'huawei'], [/MiuiBrowser/, 'Mi Browser', 'xiaomi'], [/YaBrowser/, 'Yandex', 'yandex'],
  [/DuckDuckGo|Ddg\//, 'DuckDuckGo', 'duckduckgo'], [/Vivaldi/, 'Vivaldi', 'vivaldi'], [/Firefox|FxiOS/, 'Firefox', 'firefox'], [/Chrome|CriOS/, 'Chrome', 'chrome'], [/Safari/, 'Safari', 'safari'],
];
const SYSTEMS: Known[] = [[/iPad/, 'iPad', 'apple'], [/iPhone|CFNetwork|Darwin/, 'iPhone', 'apple'], [/Android|okhttp/i, 'Android', 'android'], [/Windows/, 'Windows', 'windows'], [/Mac OS X/, 'Mac', 'apple'], [/Linux|CrOS/, 'Linux', 'device']];

export type Named = { name: string; logo: LogoName };
const find = (list: Known[], text: string): Named | undefined => { const hit = list.find(([shape]) => shape.test(text)); return hit && { name: hit[1], logo: hit[2] }; };

// What a session runs on, from what the phone or browser calls itself.
export function deviceOf(agent: string | null) {
  const text = agent ?? '';
  const app = find(APPS, text), system = find(SYSTEMS, text);
  const browser = app ?? find(BROWSERS, text) ?? { name: 'Unknown browser', logo: 'device' as const };
  return { browser, system, name: app || !system ? browser.name : `${browser.name} on ${system.name}` };
}

const METHODS: Record<string, [name: string, logo: LogoName]> = { google: ['Google', 'google'], apple: ['Apple', 'apple'], email: ['Email code', 'mail'], phone: ['Phone code', 'text'], pin: ['PIN', 'pin'] };
export const methodOf = (key: string | null | undefined) => (key ? METHODS[key] : undefined);

const REFUSED: Record<string, string> = { banned: 'Banned', code: 'Wrong code', pin: 'Wrong PIN' };
export const refusedWhy = (key: string) => REFUSED[key] ?? 'Refused';
