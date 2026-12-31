import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const SIDES: [string, string][] = [['id', 'ID document'], ['selfie', 'Selfie']];

// The two photos of an ID check. Tapping one opens it large.
export function IdPhotos({ userId }: { userId: string }) {
  const [large, setLarge] = useState<[side: string, alt: string] | null>(null);
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {SIDES.map(([side, alt]) => (
        <button key={side} type="button" aria-label={`Open ${alt}`} onClick={() => setLarge([side, alt])} className="overflow-hidden rounded-2xl bg-background">
          <img src={`/admin/api/kyc/${encodeURIComponent(userId)}/${side}`} alt={alt} className="h-40 w-full object-cover" />
        </button>
      ))}
      <Dialog open={!!large} onOpenChange={() => setLarge(null)}>
        {large && (
          <DialogContent aria-describedby={undefined} className="rounded-3xl sm:max-w-3xl">
            <DialogTitle>{large[1]}</DialogTitle>
            <img src={`/admin/api/kyc/${encodeURIComponent(userId)}/${large[0]}`} alt={large[1]} className="mx-auto max-h-[70dvh] max-w-full" />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
