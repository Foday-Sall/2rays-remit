import { Suspense, useState, type ReactNode } from 'react';
import { useOnScreen } from '@/hooks/useOnScreen';
import { cn } from '@/lib/utils';

// The app's drawings and screens are big, so each loads only when the visitor scrolls near it.
export function LoadNear({ children, className }: { children: ReactNode; className?: string }) {
  const [box, near] = useOnScreen<HTMLDivElement>({ rootMargin: '500px' });
  const [show, setShow] = useState(false);
  if (near && !show) setShow(true);
  return <div ref={box} className={cn(className)}>{show && <Suspense fallback={null}>{children}</Suspense>}</div>;
}
