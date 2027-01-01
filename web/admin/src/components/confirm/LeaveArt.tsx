// A door opens and someone walks out, waving.
export const LeaveArt = () => (
  <svg viewBox="0 0 120 104" aria-hidden="true" className="leave mx-auto h-28 w-32 overflow-visible">
    <circle cx="60" cy="52" r="50" fill="#dcf07a" />
    <ellipse cx="60" cy="90" rx="40" ry="4" fill="#3d5200" opacity=".16" />
    <rect x="30" y="18" width="38" height="72" rx="5" fill="#3d5200" />
    <g className="leave-door">
      <rect x="34" y="22" width="30" height="68" rx="2" fill="#6f9400" />
      <circle cx="58" cy="57" r="2.6" fill="#f6ffd0" />
    </g>
    <g className="leave-person" stroke="#14172b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx="78" cy="38" r="8" fill="#14172b" stroke="none" />
      <path d="M77 51v18l-8 17M77 69l11 16M77 55l-9 9" />
      <path className="leave-hand" d="m78 55 13-8" />
    </g>
  </svg>
);
