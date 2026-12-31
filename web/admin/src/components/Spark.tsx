// A small line of the last 30 days.
export function Spark({ values, dark }: { values: number[]; dark?: boolean }) {
  const most = Math.max(...values, 1), line = values.map((v, i) => `${(i / (values.length - 1)) * 100},${34 - (v / most) * 30}`).join(' ');
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true" className={`mt-auto h-12 w-full pt-2 ${dark ? 'text-[#c6ee3a]' : 'text-brand'}`}>
      <polygon points={`0,36 ${line} 100,36`} fill="currentColor" opacity=".1" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
