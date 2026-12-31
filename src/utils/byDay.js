import { dayLabel } from './dates';

// Newest first, one group for each day.
export function byDay(txs) {
  const groups = [];
  txs.forEach((tx) => {
    const label = dayLabel(tx.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  });
  return groups;
}
