import { LineIcon } from '@/components/LineIcon';
import { useState } from 'react';
import { IdPhotos } from '@/components/IdPhotos';
import { RecordCard } from '@/components/RecordCard';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { when } from '@/lib/format';
import type { IdRow } from '@/lib/types';
import { Decide } from './Decide';
import { IconTile } from '@/components/Icon';

const DOCS: Record<string, string> = { drivers_license: "Driver's license", passport: 'Passport', state_id: 'State ID' };

export function IdCard({ k }: { k: IdRow }) {
  const [shown, setShown] = useState(false);
  const name = `${k.first_name || ''} ${k.last_name || ''}`.trim();
  return (
    <RecordCard icon={<IconTile name="ids" />} title={name} tags={<StatusBadge status={k.status} />}
      lines={[`Born ${k.birth_date} · ${DOCS[k.doc_type] || k.doc_type}`, `${k.email || ''} · sent ${when(k.submitted_at)}`, k.reviewed_by && `Checked by ${k.reviewed_by}${k.reason ? ` · ${k.reason}` : ''}`]}
      actions={<>{!shown && <Button variant="secondary" onClick={() => setShown(true)}><LineIcon name="id" />Show photos</Button>}<Decide k={k} name={name} /></>}>
      {shown && <CardContent><IdPhotos userId={k.user_id} /></CardContent>}
    </RecordCard>
  );
}
