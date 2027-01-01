// The arrow glides out of the doorway and comes round again, over a soft ripple.
export const LeaveArt = () => (
  <svg viewBox="0 0 120 120" aria-hidden="true" className="leave mx-auto size-32 overflow-visible">
    <defs>
      <linearGradient id="leave-tile" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2b3050" /><stop offset="1" stopColor="#14172b" /></linearGradient>
      <clipPath id="leave-way"><rect x="52" y="40" width="30" height="40" /></clipPath>
    </defs>
    <circle className="leave-ring" cx="60" cy="60" r="36" fill="var(--lime)" />
    <circle className="leave-ring leave-late" cx="60" cy="60" r="36" fill="var(--lime)" />
    <g className="leave-tile">
      <circle cx="60" cy="60" r="44" fill="var(--lime)" />
      <rect x="30" y="30" width="60" height="60" rx="20" fill="url(#leave-tile)" />
      <g fill="none" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round">
        <path d="M57 44h-7a5 5 0 0 0-5 5v22a5 5 0 0 0 5 5h7" stroke="#fff" />
        <g clipPath="url(#leave-way)" stroke="var(--lime)"><path className="leave-arrow" d="M57 60h20m-8-8 8 8-8 8" /></g>
      </g>
    </g>
  </svg>
);
