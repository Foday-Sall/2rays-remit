import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialogCancel, AlertDialogFooter } from '@/components/ui/alert-dialog';
import { TextField } from '@/components/TextField';
import type { Answer, Request, Typed } from './confirm';

export function ConfirmForm({ request, onAnswer }: { request: Request; onAnswer: (answer: Answer) => void }) {
  const { yes = 'Confirm', no = 'Cancel', danger, input, fields = [] } = request;
  const [text, setText] = useState('');
  const [typed, setTyped] = useState<Typed>(() => Object.fromEntries(fields.map(([key, , value]) => [key, value ?? ''])));
  const set = (key: string, value: string | number) => setTyped((t) => ({ ...t, [key]: value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAnswer(input ? text.trim() : fields.length ? typed : true);
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {fields.map(([key, label, , hint, picks]) => (
        <TextField key={key} id={`f-${key}`} label={label} type="number" step="any" min="0" inputMode="decimal" placeholder={hint} value={typed[key]} onChange={(e) => set(key, e.target.value)}>
          {picks && <div className="flex gap-2">{picks.map((n) => <Button key={n} variant="secondary" size="sm" onClick={() => set(key, n)}>${n}</Button>)}</div>}
        </TextField>
      ))}
      {input && <TextField id="answer" label={input} required maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />}
      <AlertDialogFooter className={request.art && 'grid! grid-cols-2 gap-2'}>
        <AlertDialogCancel>{no}</AlertDialogCancel>
        <Button type="submit" variant={danger ? 'destructive' : 'default'}>{yes}</Button>
      </AlertDialogFooter>
    </form>
  );
}
