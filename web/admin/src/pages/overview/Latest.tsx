import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { Outcome } from '@/components/Outcome';
import { PersonItem } from '@/components/PersonItem';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { go } from '@/hooks/useRoute';
import { place, whole } from '@/lib/format';
import type { LatestTransfer } from '@/lib/types';

export const Latest = ({ rows }: { rows: LatestTransfer[] }) => (
  <Card>
    <SectionHeader icon="transfers" title="Latest transfers" />
    <CardContent className="px-3 md:px-4">
      {rows.length ? (
        <ItemList>
          {rows.map((t) => (
            <PersonItem key={t.id} name={t.recipient} note={`${place(t)}, from ${t.sender || 'unknown'}`} onOpen={() => go('customer', t.user_id)}>
              <Outcome status={t.status} /><b className="whitespace-nowrap">{whole(t.send_cents / 100)}</b>
            </PersonItem>
          ))}
        </ItemList>
      ) : <Nothing />}
    </CardContent>
  </Card>
);
