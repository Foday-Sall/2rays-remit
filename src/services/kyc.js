// The ID check a person passes once, before their first send.
import { api } from './api';
import { API_URL } from './config';

// 'off', 'none', 'pending', 'approved' or 'rejected'. Null when the server cannot be asked.
export async function kycStatus() {
  if (!API_URL) return { status: 'none', demo: true };
  const res = await api('/kyc');
  return res.ok ? res.body : null;
}

export async function sendKyc(docType, idImage, selfie) {
  if (!API_URL) return { ok: true };
  const res = await api('/kyc', { method: 'POST', body: { docType, idImage, selfie }, timeoutMs: 90000 });
  return res.ok ? { ok: true } : { ok: false, message: res.body.error || 'Could not send your photos. Check your connection and try again.' };
}
