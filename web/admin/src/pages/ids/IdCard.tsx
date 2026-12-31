import { useState } from 'react';
import { IdPhotos } from '@/components/IdPhotos';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { when } from '@/lib/format';
import { Decide } from './Decide';
import type { IdRow } from '@/lib/types';

const DOCS: Record<string, string> = { drivers_license: "Driver's license", passport: 'Passport', state_id: 'State ID' };

export function IdCard({ k }: { k: IdRow }) {
  const [shown, setShown] = useState(false);
  const name = `${k.first_name || ''} ${k.last_name || ''}`.trim();
  return (
    <Card>
      <div className="text-sm break-words text-muted-foreground">
        <p className="text-[15px] text-foreground"><b>{name}</b> <StatusBadge status={k.status} /></p>
        <p>Born {k.birth_date} · {DOCS[k.doc_type] || k.doc_type}</p>
        <p>{k.email || ''} · sent {when(k.submitted_at)}</p>
        {k.reviewed_by && <p>Checked by {k.reviewed_by}{k.reason ? ` · ${k.reason}` : ''}</p>}
      </div>
      {shown && <IdPhotos userId={k.user_id} />}
      <div className="mt-3.5 flex flex-wrap gap-2">
        {!shown && <Button variant="secondary" onClick={() => setShown(true)}>Show photos</Button>}
        <Decide k={k} name={name} />
      </div>
    </Card>
  );
}
