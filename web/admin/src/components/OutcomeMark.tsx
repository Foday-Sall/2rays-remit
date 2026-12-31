export type Mark = keyof typeof PATHS;

const PATHS = { ok: 'm4.5 8.200 2.400 2.400 4.600-5', wait: 'M8 4.500V8l2.300 1.500', bad: 'm5.500 5.500 5 5m0-5-5 5', back: 'M5 6.500h4.500a2.200 2.200 0 0 1 0 4.500H6M6.800 4.500 4.800 6.500l2 2' };
const FILLS = { ok: '#0b7a45', wait: '#a35b04', bad: '#b11b1b', back: '#5b6380' };

export const OutcomeMark = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 16 16" className="size-[19px]" aria-hidden="true">
    <circle cx="8" cy="8" r="7.5" fill={FILLS[mark]} />
    <path d={PATHS[mark]} fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
