import type { LogoName } from '@/components/BrandLogo';

type Known = [shape: RegExp, name: string, logo: LogoName];
const APPS: Known[] = [[/okhttp/i, 'Android app', 'android'], [/CFNetwork|Darwin/, 'iPhone app', 'apple']];
// Most browsers also call themselves Chrome or Safari, so those two come last.
const BROWSERS: Known[] = [[/Edg/, 'Edge', 'edge'], [/SamsungBrowser/, 'Samsung Internet', 'samsung'], [/OPR\//, 'Opera', 'opera'], [/Firefox|FxiOS/, 'Firefox', 'firefox'], [/Chrome|CriOS/, 'Chrome', 'chrome'], [/Safari/, 'Safari', 'safari']];
const SYSTEMS: [RegExp, string][] = [[/iPad/, 'iPad'], [/iPhone/, 'iPhone'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/Linux|CrOS/, 'Linux']];

// What the phone or browser calls itself, in words and with its logo.
export function deviceOf(agent: string | null): { name: string; logo: LogoName } {
  const text = agent ?? '';
  const app = APPS.find(([shape]) => shape.test(text));
  if (app) return { name: app[1], logo: app[2] };
  const browser = BROWSERS.find(([shape]) => shape.test(text)), system = SYSTEMS.find(([shape]) => shape.test(text))?.[1];
  return { name: [browser?.[1], system].filter(Boolean).join(' on ') || 'Unknown device', logo: browser?.[2] ?? 'device' };
}

const METHODS: Record<string, [name: string, logo: LogoName]> = { google: ['Google', 'google'], apple: ['Apple', 'apple'], email: ['Email code', 'mail'], phone: ['Phone code', 'text'] };
export const methodOf = (key: string | null | undefined) => (key ? METHODS[key] : undefined);
