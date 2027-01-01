import { useEffect, useState } from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { connectConfirm, type Answer, type Request } from './confirm';
import { ConfirmForm } from './ConfirmForm';
import { LeaveArt } from './LeaveArt';

export function ConfirmDialog() {
  const [request, setRequest] = useState<(Request & { key: number }) | null>(null);
  const [shown, setShown] = useState(false);
  // Each question gets a fresh box, so nothing is left over from the one before.
  useEffect(() => { let asked = 0; connectConfirm((next) => { setRequest({ ...next, key: ++asked }); setShown(true); }); }, []);
  const answer = (value: Answer) => { setShown(false); request?.done(value); };
  return (
    <AlertDialog key={request?.key} open={shown} onOpenChange={(open) => !open && answer(null)}>
      {request && (
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
          <AlertDialogHeader className={request.art && 'place-items-center! text-center!'}>
            {request.art === 'leave' && <LeaveArt />}
            <AlertDialogTitle className="text-xl leading-tight tracking-tight">{request.title}</AlertDialogTitle>
            <AlertDialogDescription>{request.message}</AlertDialogDescription>
          </AlertDialogHeader>
          <ConfirmForm request={request} onAnswer={answer} />
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
