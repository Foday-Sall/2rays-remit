import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { NavIcon } from '@/components/NavIcon';
import { go, VIEWS, type View } from '@/hooks/useRoute';
import type { ICONS } from '@/components/navIconShapes';
import { prefetch } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { MENU } from './menu';

type IconKey = keyof typeof ICONS;
export type Counts = Partial<Record<View, number>>;
type Props = { view: View; counts: Counts; onPick?: () => void };

export function NavList({ view, counts, onPick }: Props) {
  const current = view === 'customer' ? 'customers' : view;
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<CSSProperties | null>(null);
  // The green highlight is one piece that slides to the open section.
  useLayoutEffect(() => {
    const at = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (at) setPill({ height: at.offsetHeight, transform: `translateY(${at.offsetTop}px)` });
  }, [current, counts]);
  const open = (key: View) => { go(key); onPick?.(); };
  return (
    <nav ref={nav} aria-label="Sections" className="relative flex flex-col gap-0.5">
      {pill && <i aria-hidden="true" style={pill} className="absolute inset-x-0 top-0 rounded-2xl bg-lime transition-transform duration-300 ease-[cubic-bezier(.2,0,0,1)]" />}
      {MENU.map(([group, keys]) => (
        <div key={group} className="contents">
          {group && <div className="mx-3 mt-3.5 mb-1 text-[13px] text-muted-foreground">{group}</div>}
          {keys.map((key) => (
            <button key={key} type="button" aria-current={current === key ? 'page' : undefined} onClick={() => open(key)} onPointerEnter={() => prefetch(key)} onFocus={() => prefetch(key)}
              className={cn('relative flex min-h-[46px] shrink-0 items-center gap-3 rounded-2xl px-3 text-left font-medium text-muted-foreground transition-[color,transform] active:scale-[.97]', current === key && 'font-semibold text-foreground')}>
              <NavIcon name={key as IconKey} on={current === key} />
              {VIEWS[key]}
              {!!counts[key] && <span className={cn('ml-auto rounded-full bg-[#e4e4eb] px-2.5 text-[12.5px] font-semibold text-foreground', current === key && 'bg-card')}>{counts[key]}</span>}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
