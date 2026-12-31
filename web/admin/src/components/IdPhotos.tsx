import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const SIDES: [string, string][] = [['id', 'ID document'], ['selfie', 'Selfie']];

// The two photos of an ID check. Tapping one opens it large.
export function IdPhotos({ userId }: { userId: string }) {
  const [large, setLarge] = useState<[side: string, alt: string] | null>(null);
  return (
    <div className="grid grid-cols-2 gap-2">
      {SIDES.map(([side, alt]) => (
        <Button key={side} variant="ghost" aria-label={`Open ${alt}`} onClick={() => setLarge([side, alt])} className="h-auto overflow-hidden rounded-2xl p-0">
          <img src={`/admin/api/kyc/${encodeURIComponent(userId)}/${side}`} alt={alt} className="h-40 w-full object-cover" />
        </Button>
      ))}
      <Dialog open={!!large} onOpenChange={() => setLarge(null)}>
        {large && (
          <DialogContent aria-describedby={undefined} className="rounded-3xl sm:max-w-3xl">
            <DialogHeader><DialogTitle>{large[1]}</DialogTitle></DialogHeader>
            <img src={`/admin/api/kyc/${encodeURIComponent(userId)}/${large[0]}`} alt={large[1]} className="mx-auto max-h-[70dvh] max-w-full" />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
