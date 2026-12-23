// fetch with a timeout and one retry, so a dead or slow network fails fast instead of hanging.
export async function fetchJson(url, options = {}, { timeoutMs = 10000, retries = 1 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      const body = await res.json().catch(() => ({}));
      if (!res.ok && res.status < 500) return { ok: false, status: res.status, body };
      if (res.ok) return { ok: true, status: res.status, body };
      throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      if (attempt >= retries) return { ok: false, status: 0, body: {}, error };
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
}
