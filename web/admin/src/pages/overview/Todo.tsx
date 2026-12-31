import { ChevronRight } from 'lucide-react';
import { NavIcon } from '@/components/NavIcon';
import { Card } from '@/components/ui/card';
import { go } from '@/hooks/useRoute';
import type { Summary } from '@/lib/types';

export function Todo({ counts }: { counts: Summary }) {
  const waiting = ([[counts.waiting, 'transfer', 'to send', 'transfers', 'PAID'], [counts.ids, 'ID', 'to review', 'ids', 'pending'], [counts.disputes, 'dispute', 'to answer', 'payments']] as [number, string, string, 'transfers' | 'ids' | 'payments', string?][]).filter(([n]) => n);
  return (
    <Card className="justify-center bg-lime py-2 md:py-2">
      {waiting.length ? waiting.map(([n, what, todo, view, filter]) => (
        <button key={view} type="button" onClick={() => go(view, '', '', filter)} className="flex min-h-14 items-center gap-3 text-left not-first:border-t not-first:border-lime-line">
          <NavIcon name={view} on />
          <b className="flex-1">{n} {what}{n === 1 ? '' : 's'} {todo}</b>
          <ChevronRight className="size-5 opacity-50" />
        </button>
      )) : <div className="py-3"><b>All done</b><p className="text-sm text-lime-text">New transfers, IDs and disputes show up here.</p></div>}
    </Card>
  );
}
