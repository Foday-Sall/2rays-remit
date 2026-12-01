// Money / phone formatting helpers.
import { GMD_PER_USD } from '../theme';

export function fmtGmd(n) {
  const neg = n < 0;
  const abs = Math.abs(n);
  const s = abs
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + 'D ' + s;
}

export function gmdToUsd(gmd) {
  return gmd / GMD_PER_USD;
}

export function fmtUsd(n) {
  return '$' + n.toFixed(2);
}

// "+16465550134" -> "(646) 555-0134"
export function fmtNational(phone) {
  const d = (phone || '').replace(/\D/g, '').replace(/^1/, '');
  if (d.length !== 10) return phone || '';
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

// digits -> "(XXX) XXX-XXXX" while typing
export function maskPhone(digits) {
  const d = (digits || '').replace(/\D/g, '').slice(0, 10);
  if (d.length === 0) return '';
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export function fmtTxDate(iso) {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${months[d.getMonth()]} ${d.getDate()}, ${hh}:${mm}`;
}

export function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const strip = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = (strip(today) - strip(d)) / 86400000;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}
