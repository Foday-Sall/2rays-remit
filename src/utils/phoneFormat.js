// "+16465550134" becomes "(646) 555-0134"
export function fmtNational(phone) {
  const d = (phone || '').replace(/\D/g, '').replace(/^1/, '');
  if (d.length !== 10) return phone || '';
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

// While typing: "(XXX) XXX-XXXX"
export function maskPhone(digits) {
  const d = (digits || '').replace(/\D/g, '').slice(0, 10);
  if (d.length === 0) return '';
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

// While typing: 7 digits become "87 123 45", 9 digits "871 234 567"
export function maskGmPhone(digits) {
  const d = (digits || '').replace(/\D/g, '').slice(0, 9);
  const groups = d.length > 7 ? [3, 3, 3] : [2, 3, 2];
  const parts = [];
  let i = 0;
  for (const size of groups) {
    if (i >= d.length) break;
    parts.push(d.slice(i, i + size));
    i += size;
  }
  return parts.join(' ');
}

// "+220871234567" becomes "+220 871 234 567"
export function fmtGmPhone(phone) {
  const d = (phone || '').replace(/\D/g, '').replace(/^220/, '');
  if (d.length !== 7 && d.length !== 9) return phone || '';
  return `+220 ${maskGmPhone(d)}`;
}
