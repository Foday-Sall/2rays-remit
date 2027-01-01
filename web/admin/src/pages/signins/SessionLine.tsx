import { Face } from '@/components/Face';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { go } from '@/hooks/useRoute';
import { day, when } from '@/lib/format';
import type { OpenSession } from '@/lib/types';
import { Device } from './Device';
import { useEndSession } from './useEndSession';

const WIDE = 'max-md:hidden';

export function SessionLine({ s }: { s: OpenSession }) {
  const { end, busy } = useEndSession();
  const name = s.name || s.email;
  return (
    <TableRow>
      <TableCell className="py-3 whitespace-normal">
        <Button variant="ghost" onClick={() => go('signins', s.user_id)} className="h-auto w-full justify-start gap-3 rounded-xl p-0 text-left whitespace-normal hover:bg-transparent">
          <Face name={name} />
          <span className="min-w-0">
            <b className="block break-words">{name}</b><span className="block text-sm font-normal break-all text-muted-foreground">{s.email}</span>
            <span className="mt-1.5 block text-sm font-normal md:hidden"><Device agent={s.user_agent} /><span className="mt-1 block text-muted-foreground">Since {when(s.since)}</span></span>
          </span>
        </Button>
      </TableCell>
      <TableCell className={WIDE}><Device agent={s.user_agent} /></TableCell>
      <TableCell className={WIDE}>{when(s.since)}</TableCell>
      <TableCell className={WIDE}>{day(s.seen)}</TableCell>
      <TableCell className={WIDE}>{s.ip || 'Unknown'}</TableCell>
      <TableCell className="text-right"><Button variant="secondary" size="sm" disabled={busy} onClick={() => end(s.user_id, s, name)}>Sign out</Button></TableCell>
    </TableRow>
  );
}
