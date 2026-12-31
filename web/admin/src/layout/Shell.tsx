import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useRoute } from '@/hooks/useRoute';
import { prefetch, summary } from '@/lib/queries';
import { PAGES } from '@/pages';
import { MENU } from './menu';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import type { Me } from '@/lib/types';

// An app, not a web page: the menu and the top bar stay put and only the content scrolls.
export function Shell({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute();
  const client = useQueryClient();
  const [menu, setMenu] = useState(false);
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
  const side = { view: route.view, counts, email: me.email, onSignOut };
  return (
    <div className="flex h-dvh overflow-hidden">
      <aside aria-label="Menu" className="hidden w-[262px] flex-none flex-col overflow-y-auto p-3.5 lg:flex"><Sidebar {...side} /></aside>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" showCloseButton={false} aria-describedby={undefined} className="w-[min(82vw,310px)] gap-0 overflow-y-auto p-3.5"><SheetTitle className="sr-only">Menu</SheetTitle><Sidebar {...side} onPick={() => setMenu(false)} /></SheetContent>
      </Sheet>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Topbar route={route} scrolled={scrolled} onMenu={() => setMenu(true)} onRefresh={() => client.invalidateQueries()} refreshing={fetching} />
        <div ref={view} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-0.5 pb-8 outline-none lg:px-[max(22px,calc(100%-1210px))] lg:pl-2">
          <div key={place} className="page grid grid-cols-[minmax(0,1fr)] content-start gap-3">
            <Page route={route} me={me} />
          </div>
        </div>
      </main>
    </div>
  );
}
