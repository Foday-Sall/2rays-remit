export function phoneDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

const GAMBIA_CODE = '220';
// Local (no country code) Gambian mobile prefixes:
// 87 Africell, 83 QCell, 86 Comium (9-digit plan since Sept 2026; 7-digit numbers still accepted).
// Gamcel numbers are not listed here: they are 7 digits and use other ranges.
const GAMBIA_LOCAL_PREFIXES = ['83', '86', '87'];
const GAMBIA_LOCAL_LENGTHS = [7, 9];

// Strips the 00 international dial prefix when it is followed by the Gambia code.
function withoutDialPrefix(digits) {
  return digits.replace(/^00(?=220)/, '');
}

// Gambian if it has the +220 country code (with or without "+" or "00"),
// or it is a local number starting 83, 86 or 87 with 7 or 9 digits.
export function isGambianPhone(value = '') {
  const digits = withoutDialPrefix(phoneDigits(value));
  if (digits.startsWith(GAMBIA_CODE)) return GAMBIA_LOCAL_LENGTHS.includes(digits.length - GAMBIA_CODE.length);
  return GAMBIA_LOCAL_LENGTHS.includes(digits.length) && GAMBIA_LOCAL_PREFIXES.some((prefix) => digits.startsWith(prefix));
}

// True if a local number (without +220) is complete for the Gambian plan.
export function isValidGambianLocal(local = '') {
  const digits = phoneDigits(local);
  return GAMBIA_LOCAL_LENGTHS.includes(digits.length) && GAMBIA_LOCAL_PREFIXES.some((prefix) => digits.startsWith(prefix));
}

// The local part of a Gambian number, without the +220 code (empty string if not Gambian).
export function gambianLocalNumber(value = '') {
  if (!isGambianPhone(value)) return '';
  const digits = withoutDialPrefix(phoneDigits(value));
  return digits.startsWith(GAMBIA_CODE) ? digits.slice(GAMBIA_CODE.length) : digits;
}

export function normalizeRecipientPhone(value = '') {
  const raw = String(value).trim();
  const digits = phoneDigits(raw);
  if (!digits) return null;
  if (isGambianPhone(raw)) return `+${GAMBIA_CODE}${gambianLocalNumber(raw)}`;
  if (raw.startsWith('00') && digits.length >= 9 && digits.length <= 17) return `+${digits.slice(2)}`;
  if (!raw.startsWith('+') && digits.length === 10) return `+1${digits}`;
  if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (raw.startsWith('+') && digits.length >= 7 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function displayPhone(value = '') {
  if (isGambianPhone(value)) {
    const local = gambianLocalNumber(value);
    const groups = local.length === 9 ? [3, 3, 3] : [2, 3, 2];
    const parts = [];
    let i = 0;
    for (const size of groups) {
      parts.push(local.slice(i, i + size));
      i += size;
    }
    return `+220 ${parts.join(' ')}`;
  }
  return String(value).trim() || 'Phone number not listed';
}
