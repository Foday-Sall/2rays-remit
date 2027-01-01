// The materials every icon is painted with. Drawn once for the whole page.
const MATERIALS: Record<string, string[]> = {
  blue: ['#6ea8ff', '#2f6bea', '#1c43a8'], sky: ['#c9ecff', '#73c5f5', '#3a96d8'], red: ['#ff8a7a', '#e5443b', '#a8201d'],
  orange: ['#ffc271', '#f78a1e', '#c25a06'], gold: ['#fff1b8', '#f0b429', '#a96f0a'], steel: ['#fbfcfe', '#b9c2d0', '#6d788c'],
  paper: ['#ffffff', '#f6f1e4', '#ddd3bd'], leather: ['#b9774a', '#87502b', '#573016'], dark: ['#545b70', '#252a3c', '#0f1220'], mint: ['#7fe0ad', '#22b573', '#0d7a4a'],
};

export const IconDefs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      {Object.entries(MATERIALS).map(([name, [light, mid, deep]]) => (
        <linearGradient key={name} id={`ic-${name}`} x1="0" y1="0" x2=".55" y2="1">
          <stop offset="0" stopColor={light} /><stop offset=".55" stopColor={mid} /><stop offset="1" stopColor={deep} />
        </linearGradient>
      ))}
    </defs>
  </svg>
);
