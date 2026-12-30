import { useEffect, useState } from 'react';
import { stamp, toYmd } from './dates';

// Moves on by itself after midnight.
export default function useToday() {
  const [today, setToday] = useState(() => toYmd(new Date()));
  useEffect(() => {
    const id = setInterval(() => {
      const now = toYmd(new Date());
      setToday((was) => (stamp(was) === stamp(now) ? was : now));
    }, 30000);
    return () => clearInterval(id);
  }, []);
  return today;
}
