import { ChevronLeft, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { go, VIEWS, type Route } from '@/hooks/useRoute';
import { cn } from '@/lib/utils';
import { SearchBox } from './SearchBox';

type Props = { route: Route; scrolled: boolean; onRefresh: () => void; refreshing: boolean };

export const Topbar = ({ route, scrolled, onRefresh, refreshing }: Props) => (
  <header className={cn('flex flex-none flex-wrap items-center gap-2.5 border-b border-transparent px-3.5 pt-3.5 pb-3 transition-colors lg:pt-[18px]', scrolled && 'border-[#e2e2e9]')}>
    <SidebarTrigger aria-label="Menu" className="-ml-1.5 size-11 [&_svg]:size-5!" />
    {route.id && <Button variant="card" size="icon" aria-label="Back to the list" onClick={() => go(route.view === 'customer' ? 'customers' : route.view)}><ChevronLeft /></Button>}
    <h1 className="flex-1 text-[23px] font-semibold tracking-tight lg:text-[27px]">{VIEWS[route.view]}</h1>
    <SearchBox route={route} />
    <Button variant="card" size="icon" aria-label="Refresh" onClick={onRefresh}><RotateCw className={cn(refreshing && 'animate-spin')} /></Button>
  </header>
);
