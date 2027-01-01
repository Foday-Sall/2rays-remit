export const METHOD: Record<string, string> = { google: 'Google', apple: 'Apple', email: 'Email code', phone: 'Phone code' };

const SYSTEMS: [RegExp, string][] = [[/iPad/, 'iPad'], [/iPhone/, 'iPhone'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/Linux|CrOS/, 'Linux']];
const BROWSERS: [RegExp, string][] = [[/Edg/, 'Edge'], [/SamsungBrowser/, 'Samsung browser'], [/OPR\//, 'Opera'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
const first = (list: [RegExp, string][], text: string) => list.find(([shape]) => shape.test(text))?.[1];

// What the phone or browser calls itself, in words.
export function deviceName(agent: string | null) {
  if (!agent) return 'Unknown device';
  if (/okhttp/i.test(agent)) return 'Android app';
  if (/CFNetwork|Darwin/.test(agent)) return 'iPhone app';
  const browser = first(BROWSERS, agent), system = first(SYSTEMS, agent);
  return browser && system ? `${browser} on ${system}` : browser || system || 'Unknown device';
}

export const isPhone = (agent: string | null) => /okhttp|CFNetwork|Darwin|iPhone|Android/i.test(agent ?? '');
