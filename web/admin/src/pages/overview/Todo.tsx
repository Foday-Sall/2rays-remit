import { ChevronRight } from 'lucide-react';
import { ItemList } from '@/components/ItemList';
import { NavIcon } from '@/components/NavIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item';
import { go } from '@/hooks/useRoute';
import type { Summary } from '@/lib/types';

type Task = [count: number, what: string, todo: string, view: 'transfers' | 'ids' | 'payments', filter?: string];

export function Todo({ counts }: { counts: Summary }) {
  const tasks: Task[] = [[counts.waiting, 'transfer', 'to send', 'transfers', 'PAID'], [counts.ids, 'ID', 'to review', 'ids', 'pending'], [counts.disputes, 'dispute', 'to answer', 'payments']];
  const waiting = tasks.filter(([n]) => n);
  return (
    <Card className="justify-center bg-lime py-2 md:py-2 [&_[data-slot=item-separator]]:bg-lime-line">
      {waiting.length ? (
        <CardContent className="px-3 md:px-4">
          <ItemList>
            {waiting.map(([n, what, todo, view, filter]) => (
              <Item key={view} asChild size="sm" className="w-full flex-nowrap gap-3 px-2 text-left hover:bg-white/25">
                <button type="button" onClick={() => go(view, '', '', filter)}>
                  <ItemMedia><NavIcon name={view} on /></ItemMedia>
                  <ItemContent><ItemTitle>{n} {what}{n === 1 ? '' : 's'} {todo}</ItemTitle></ItemContent>
                  <ItemActions><ChevronRight className="size-5 opacity-50" /></ItemActions>
                </button>
              </Item>
            ))}
          </ItemList>
        </CardContent>
      ) : <CardHeader className="py-3"><CardTitle>All done</CardTitle><CardDescription className="text-lime-text">New transfers, IDs and disputes show up here.</CardDescription></CardHeader>}
    </Card>
  );
}
