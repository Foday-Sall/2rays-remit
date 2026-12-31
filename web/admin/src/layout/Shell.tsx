import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SidebarInset } from '@/components/ui/sidebar';
import { SidebarProvider } from '@/components/ui/sidebar-provider';
import { useRoute } from '@/hooks/useRoute';
import { prefetch, summary } from '@/lib/queries';
import type { Me } from '@/lib/types';
import { PAGES } from '@/pages';
import { AppSidebar } from './AppSidebar';
import { MENU } from './menu';
import { Topbar } from './Topbar';

// An app, not a web page: the menu and the top bar stay put and only the content scrolls.
export function Shell({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute();
  const client = useQueryClient();
  const [scrolled, setScrolled] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const fetching = useIsFetching() > 0;
  const s = useQuery(summary()).data;
  const counts = { transfers: s?.waiting, ids: s?.ids, payments: s?.disputes, customers: s?.customers };
  const Page = PAGES[route.view];
  const place = `${route.view}/${route.id}/${route.q}/${route.filter}`;
  useEffect(() => { if (view.current) view.current.scrollTop = 0; setScrolled(false); }, [place]);
  // Once the first page is up, the others are fetched, so opening them is instant.
  useEffect(() => { const later = setTimeout(() => MENU.flatMap(([, keys]) => keys).forEach(prefetch), 800); return () => clearTimeout(later); }, []);
  return (
    <SidebarProvider className="h-dvh min-h-0 overflow-hidden" style={{ '--sidebar-width': '17rem' } as CSSProperties}>
      <AppSidebar view={route.view} counts={counts} email={me.email} onSignOut={onSignOut} />
      <SidebarInset className="min-h-0 min-w-0">
        <div className="mx-auto w-full max-w-[1220px] flex-none"><Topbar route={route} scrolled={scrolled} onRefresh={() => client.invalidateQueries()} refreshing={fetching} /></div>
        <div ref={view} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-0.5 pb-8">
          <div key={place} className="page mx-auto grid max-w-[1220px] grid-cols-[minmax(0,1fr)] content-start gap-3 px-3.5">
            <Page route={route} me={me} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
