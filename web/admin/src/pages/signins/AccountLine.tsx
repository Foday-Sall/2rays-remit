import { ChevronRight } from 'lucide-react';
import { Face } from '@/components/Face';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { go } from '@/hooks/useRoute';
import { day, when } from '@/lib/format';
import { account, queryClient } from '@/lib/queries';
import type { AccountRow } from '@/lib/types';
import { AccountState } from './AccountState';
import { Device } from './Device';
import { Methods } from './Method';

const WIDE = 'max-md:hidden';

// The whole row opens the person. The button is there for the keyboard.
export function AccountLine({ a }: { a: AccountRow }) {
  return (
    <TableRow onClick={() => go('signins', a.id)} onPointerEnter={() => queryClient.prefetchQuery(account(a.id))} className="cursor-pointer">
      <TableCell className="py-3 whitespace-normal">
        <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-xl p-0 text-left whitespace-normal hover:bg-transparent has-[>svg]:px-0">
          <Face name={a.name || a.email} />
          <span className="min-w-0">
            <b className="block break-words">{a.name || a.email}</b><span className="block text-sm font-normal break-all text-muted-foreground">{a.email}</span>
            <span className="mt-1 block text-sm font-normal text-muted-foreground md:hidden">{a.last_in ? `Last in ${when(a.last_in)}` : `Signed up ${day(a.joined)}`}</span>
            <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm font-normal md:hidden"><Methods ids={a.providers} />{a.last_in && <Device agent={a.user_agent} />}</span>
          </span>
        </Button>
      </TableCell>
      <TableCell className="max-md:pt-4 max-md:text-right max-md:align-top"><AccountState banned={a.banned} open={a.open} /></TableCell>
      <TableCell className={WIDE}><Methods ids={a.providers} /></TableCell>
      <TableCell className={WIDE}>{a.last_in ? <Device agent={a.user_agent} /> : <span className="text-muted-foreground">Not seen yet</span>}</TableCell>
      <TableCell className={WIDE}>{a.last_in ? when(a.last_in) : ''}<span className="block text-sm text-muted-foreground">Signed up {day(a.joined)}</span></TableCell>
      <TableCell className={WIDE}><ChevronRight className="size-4 opacity-50" /></TableCell>
    </TableRow>
  );
}
