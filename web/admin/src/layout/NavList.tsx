import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { NavIcon } from '@/components/NavIcon';
import { SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar-menu';
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel } from '@/components/ui/sidebar-parts';
import { useSidebar } from '@/components/ui/sidebar-provider';
import type { ICONS } from '@/components/navIconShapes';
import { go, VIEWS, type View } from '@/hooks/useRoute';
import { prefetch } from '@/lib/queries';
import { MENU } from './menu';

type IconKey = keyof typeof ICONS;
export type Counts = Partial<Record<View, number>>;

export function NavList({ view, counts }: { view: View; counts: Counts }) {
  const { setOpenMobile } = useSidebar();
  const current = view === 'customer' ? 'customers' : view;
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<CSSProperties | null>(null);
  // The green highlight is one piece that slides to the open section.
  useLayoutEffect(() => {
    const at = nav.current?.querySelector('[data-active="true"]');
    if (at && nav.current) setPill({ height: at.clientHeight, transform: `translateY(${at.getBoundingClientRect().top - nav.current.getBoundingClientRect().top}px)` });
  }, [current]);
  return (
    <nav ref={nav} aria-label="Sections" className="relative">
      {pill && <i aria-hidden="true" style={pill} className="absolute inset-x-2 top-0 rounded-2xl bg-lime transition-transform duration-300 ease-[cubic-bezier(.2,0,0,1)]" />}
      {MENU.map(([group, keys]) => (
        <SidebarGroup key={group} className="py-1">
          {group && <SidebarGroupLabel className="px-3 text-[13px]">{group}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {keys.map((key) => (
                <SidebarMenuItem key={key}>
                  <SidebarMenuButton isActive={current === key} aria-current={current === key ? 'page' : undefined} onClick={() => { go(key); setOpenMobile(false); }} onPointerEnter={() => prefetch(key)} onFocus={() => prefetch(key)}
                    className="h-[46px] gap-3 rounded-2xl px-3 text-[15px] font-medium text-muted-foreground data-[active=true]:bg-transparent data-[active=true]:font-semibold">
                    <NavIcon name={key as IconKey} on={current === key} />
                    <span>{VIEWS[key]}</span>
                  </SidebarMenuButton>
                  {!!counts[key] && <SidebarMenuBadge className="right-3 rounded-full bg-[#e4e4eb] px-2 font-semibold peer-data-[active=true]/menu-button:bg-card peer-data-[size=default]/menu-button:top-3">{counts[key]}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </nav>
  );
}
