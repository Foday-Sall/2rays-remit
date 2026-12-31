import { useState } from 'react';
import { IdPhotos } from '@/components/IdPhotos';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { LimitsButton } from './LimitsButton';
import { StopButton } from './StopButton';
import type { Customer, Pricing } from '@/lib/types';

export function Actions({ c, price }: { c: Customer; price: Pricing }) {
  const [seeing, setSeeing] = useState(false);
  const name = c.name || c.email, path = `/admin/api/customers/${encodeURIComponent(c.id)}`;
  return (
    <div className="grid grid-cols-2 gap-2 md:flex md:[&>:last-child]:ml-auto">
      <LimitsButton c={c} price={price} name={name} path={path} />
      {c.kyc && <Button variant="card" onClick={() => setSeeing(true)}><LineIcon name="id" />See ID</Button>}
      {c.email && <Button variant="card" asChild><a href={`mailto:${encodeURIComponent(c.email)}`}><LineIcon name="mail" />Email</a></Button>}
      <StopButton c={c} name={name} path={path} />
      <Dialog open={seeing} onOpenChange={setSeeing}>
        <DialogContent aria-describedby={undefined} className="rounded-3xl">
          <DialogTitle>ID of {name}</DialogTitle>
          <IdPhotos userId={c.id} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
