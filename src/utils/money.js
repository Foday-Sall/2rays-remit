export function fmtGmd(n) {
  const neg = n < 0;
  const abs = Math.abs(n);
  const s = abs
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + 'D ' + s;
}

export function fmtUsd(n) {
  return '$' + n.toFixed(2);
}
