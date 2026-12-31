import { useEffect, useState } from 'react';
import AssemblingLogo from '@app/components/brand/AssemblingLogo';
import { useOnScreen } from '@/hooks/useOnScreen';

// The logo puts itself together each time it comes into view.
export default function LogoArt() {
  const [box, seen] = useOnScreen<HTMLDivElement>({ threshold: 0.4 });
  const [run, setRun] = useState(0);
  useEffect(() => { if (seen) setRun((n) => n + 1); }, [seen]);
  return <div ref={box} className="flex min-h-[167px] justify-center"><AssemblingLogo key={run} width={150} /></div>;
}
