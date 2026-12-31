import { IdPhotos } from '@/components/IdPhotos';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Customer, Pricing } from '@/lib/types';
import { LimitsButton } from './LimitsButton';
import { StopButton } from './StopButton';

export function Actions({ c, price }: { c: Customer; price: Pricing }) {
  const name = c.name || c.email, path = `/admin/api/customers/${encodeURIComponent(c.id)}`;
  return (
    <div className="grid grid-cols-2 gap-2 md:flex md:[&>:last-child]:ml-auto">
      <LimitsButton c={c} price={price} name={name} path={path} />
      {c.kyc && (
        <Dialog>
          <DialogTrigger asChild><Button variant="card"><LineIcon name="id" />See ID</Button></DialogTrigger>
          <DialogContent aria-describedby={undefined} className="rounded-3xl">
            <DialogHeader><DialogTitle>ID of {name}</DialogTitle></DialogHeader>
            <IdPhotos userId={c.id} />
          </DialogContent>
        </Dialog>
      )}
      {c.email && <Button variant="card" asChild><a href={`mailto:${encodeURIComponent(c.email)}`}><LineIcon name="mail" />Email</a></Button>}
      <StopButton c={c} name={name} path={path} />
    </div>
  );
}
