import { useEffect, useState } from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { connectConfirm } from './confirm';
import { ConfirmForm } from './ConfirmForm';

export function ConfirmDialog() {
  const [request, setRequest] = useState(null);
  const [shown, setShown] = useState(false);
  // Each question gets a fresh box, so nothing is left over from the one before.
  useEffect(() => { let asked = 0; connectConfirm((next) => { setRequest({ ...next, key: ++asked }); setShown(true); }); }, []);
  const answer = (value) => { setShown(false); request.done(value); };
  return (
    <AlertDialog key={request?.key} open={shown} onOpenChange={(open) => !open && answer(null)}>
      {request && (
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
          <AlertDialogTitle className="text-[23px] leading-tight tracking-tight">{request.title}</AlertDialogTitle>
          <AlertDialogDescription>{request.message}</AlertDialogDescription>
          <ConfirmForm request={request} onAnswer={answer} />
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
