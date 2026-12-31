import { Nothing } from '@/components/Empty';
import { Face } from '@/components/Face';
import { Heading } from '@/components/Heading';
import { Card } from '@/components/ui/card';
import { place, round } from '@/lib/format';
import type { Recipient } from '@/lib/types';

export const Recipients = ({ rows }: { rows: Recipient[] }) => (
  <Card>
    <Heading note="Last 12 months">Sends to</Heading>
    {rows.length ? (
      <div className="mt-2 divide-y">
        {rows.map((r, i) => (
          <div key={`${r.number}-${i}`} className="flex items-center gap-3 py-2.5">
            <Face name={r.name || r.number} />
            <span className="min-w-0 flex-1"><b className="block break-words">{r.name || r.number}</b><span className="block text-sm break-words text-muted-foreground">{place(r)}, {r.number}</span></span>
            <b className="whitespace-nowrap">{round(r.cents)}</b>
          </div>
        ))}
      </div>
    ) : <Nothing>Nobody yet</Nothing>}
  </Card>
);
