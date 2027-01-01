import { ChevronRight } from 'lucide-react';
import { Face } from '@/components/Face';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { go } from '@/hooks/useRoute';
import { deviceName, METHOD } from '@/lib/device';
import { day, when } from '@/lib/format';
import { account, queryClient } from '@/lib/queries';
import type { AccountRow } from '@/lib/types';
import { AccountState } from './AccountState';

const WIDE = 'max-md:hidden';

// The whole row opens the person. The button is there for the keyboard.
export function AccountLine({ a }: { a: AccountRow }) {
  const how = a.last_in && [a.method && METHOD[a.method], deviceName(a.user_agent)].filter(Boolean).join(', ');
  return (
    <TableRow onClick={() => go('signins', a.id)} onPointerEnter={() => queryClient.prefetchQuery(account(a.id))} className="cursor-pointer">
      <TableCell className="py-3 whitespace-normal">
        <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-xl p-0 text-left whitespace-normal hover:bg-transparent has-[>svg]:px-0">
          <Face name={a.name || a.email} />
          <span className="min-w-0">
            <b className="block break-words">{a.name || a.email}</b><span className="block text-sm font-normal break-all text-muted-foreground">{a.email}</span>
            <span className="mt-1 block text-sm font-normal text-muted-foreground md:hidden">{a.last_in ? `Last in ${when(a.last_in)}` : `Signed up ${day(a.joined)}`}</span>
          </span>
        </Button>
      </TableCell>
      <TableCell className="max-md:pt-4 max-md:text-right max-md:align-top"><AccountState banned={a.banned} open={a.open} /></TableCell>
      <TableCell className={WIDE}>{day(a.joined)}</TableCell>
      <TableCell className={WIDE}>{a.last_in ? <>{when(a.last_in)}<span className="block text-sm text-muted-foreground">{how}</span></> : 'Not seen yet'}</TableCell>
      <TableCell className={WIDE}><ChevronRight className="size-4 opacity-50" /></TableCell>
    </TableRow>
  );
}
