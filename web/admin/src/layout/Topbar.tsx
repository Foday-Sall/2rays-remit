import { ChevronLeft, Menu, RotateCw, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { go, VIEWS, type Route } from '@/hooks/useRoute';
import { cn } from '@/lib/utils';

type Props = { route: Route; scrolled: boolean; onMenu: () => void; onRefresh: () => void; refreshing: boolean };

export function Topbar({ route, scrolled, onMenu, onRefresh, refreshing }: Props) {
  const [typed, setTyped] = useState({ for: '', text: '' });
  const key = `${route.view}?${route.q}`;
  const value = typed.for === key ? typed.text : route.q;
  const find = (e: FormEvent) => {
    e.preventDefault();
    go(['customers', 'customer'].includes(route.view) ? 'customers' : 'transfers', '', value.trim());
  };
  return (
    <header className={cn('flex flex-none flex-wrap items-center gap-2.5 border-b border-transparent px-3.5 pt-3.5 pb-3 transition-colors lg:px-[max(22px,calc(100%-1210px))] lg:pt-[18px] lg:pl-2', scrolled && 'border-[#e2e2e9]')}>
      <Button variant="ghost" size="icon" aria-label="Open menu" className="-ml-2.5 lg:hidden" onClick={onMenu}><Menu className="size-6" /></Button>
      {route.view === 'customer' && <Button variant="card" size="icon" aria-label="Back to customers" onClick={() => go('customers')}><ChevronLeft /></Button>}
      <h1 className="flex-1 text-[23px] font-semibold tracking-tight lg:text-[27px]">{VIEWS[route.view]}</h1>
      <form role="search" onSubmit={find} className="order-9 flex flex-[1_0_100%] items-center gap-2.5 rounded-full bg-card px-4 text-muted-foreground focus-within:ring-3 focus-within:ring-ring lg:order-none lg:flex-[0_1_310px]">
        <Search className="size-5" aria-hidden="true" />
        <input type="search" aria-label="Search name, phone or email" placeholder="Search name, phone or email" value={value} onChange={(e) => setTyped({ for: key, text: e.target.value })} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none" />
      </form>
      <Button variant="card" size="icon" aria-label="Refresh" onClick={onRefresh}><RotateCw className={cn(refreshing && 'animate-spin')} /></Button>
    </header>
  );
}
