import { useState } from 'react';

// Remembers the last row of each page already passed. Gives back where the current page starts.
export function useCursor() {
  const [passed, setPassed] = useState([]);
  return {
    after: passed.at(-1) ?? '',
    first: passed.length === 0,
    next: (last) => setPassed((p) => [...p, last]),
    back: () => setPassed((p) => p.slice(0, -1)),
    reset: () => setPassed([]),
  };
}
