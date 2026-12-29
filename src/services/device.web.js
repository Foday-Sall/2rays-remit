// Which browser this is. Clearing the browser's data makes it a new one.
const KEY = 'tworays_device_id';

export function deviceName() {
  const ua = window.navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const system = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return system ? `${browser} on ${system}` : browser;
}

export async function deviceHeaders() {
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = window.crypto.randomUUID();
      window.localStorage.setItem(KEY, id);
    }
    return { 'x-device-id': id, 'x-device-name': deviceName() };
  } catch (e) {
    return {};
  }
}
