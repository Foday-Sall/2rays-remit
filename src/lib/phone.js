export function phoneDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

export function isGambianPhone(value = '') {
  const digits = phoneDigits(value);
  return digits.length === 7 || (digits.length === 10 && digits.startsWith('220'));
}

export function normalizeRecipientPhone(value = '') {
  const raw = String(value).trim();
  const digits = phoneDigits(raw);
  if (!digits) return null;
  if (digits.length === 7) return `+220${digits}`;
  if (digits.length === 10 && digits.startsWith('220')) return `+${digits}`;
  if (raw.startsWith('00') && digits.length >= 9 && digits.length <= 17) return `+${digits.slice(2)}`;
  if (digits.length >= 7 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function displayPhone(value = '') {
  if (isGambianPhone(value)) {
    const digits = phoneDigits(value);
    const local = digits.length === 7 ? digits : digits.slice(3);
    return `+220 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  return String(value).trim() || 'Phone number not listed';
}
