import { Nothing } from '@/components/Empty';
import { Face } from '@/components/Face';
import { Heading } from '@/components/Heading';
import { Outcome } from '@/components/Outcome';
import { Card } from '@/components/ui/card';
import { go } from '@/hooks/useRoute';
import { place, whole } from '@/lib/format';
import type { LatestTransfer } from '@/lib/types';

export const Latest = ({ rows }: { rows: LatestTransfer[] }) => (
  <Card>
    <Heading>Latest transfers</Heading>
    {rows.length ? (
      <div className="mt-2 divide-y">
        {rows.map((t) => (
          <button key={t.id} type="button" onClick={() => go('customer', t.user_id)} className="flex w-full items-center gap-3 py-2.5 text-left">
            <Face name={t.recipient} />
            <span className="min-w-0 flex-1"><b className="block">{t.recipient}</b><span className="block text-sm break-words text-muted-foreground">{place(t)}, from {t.sender || 'unknown'}</span></span>
            <Outcome status={t.status} />
            <b className="whitespace-nowrap">{whole(t.send_cents / 100)}</b>
          </button>
        ))}
      </div>
    ) : <Nothing />}
  </Card>
);
