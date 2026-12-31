import { useEffect, useRef, useState } from 'react';

// Whether a box is on the screen now.
export function useOnScreen<T extends HTMLElement>(options: IntersectionObserverInit) {
  const box = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  const { threshold, rootMargin } = options;
  useEffect(() => {
    if (!box.current) return undefined;
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold, rootMargin });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, [threshold, rootMargin]);
  return [box, seen] as const;
}
