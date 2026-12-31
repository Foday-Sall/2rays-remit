import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function ConfirmForm({ request, onAnswer }) {
  const { yes = 'Confirm', danger, input, fields = [] } = request;
  const [text, setText] = useState('');
  const [typed, setTyped] = useState(() => Object.fromEntries(fields.map(([key, , value]) => [key, value ?? ''])));
  const set = (key, value) => setTyped((t) => ({ ...t, [key]: value }));
  const submit = (e) => {
    e.preventDefault();
    onAnswer(input ? text.trim() : fields.length ? typed : true);
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {fields.map(([key, label, , hint, picks]) => (
        <div key={key}>
          <Label htmlFor={`f-${key}`}>{label}</Label>
          <Input id={`f-${key}`} type="number" step="any" min="0" inputMode="decimal" placeholder={hint} value={typed[key]} onChange={(e) => set(key, e.target.value)} />
          {picks && <div className="mt-2 flex gap-2">{picks.map((n) => <Button key={n} variant="secondary" size="sm" onClick={() => set(key, n)}>${n}</Button>)}</div>}
        </div>
      ))}
      {input && <div><Label htmlFor="answer">{input}</Label><Input id="answer" required maxLength={200} value={text} onChange={(e) => setText(e.target.value)} /></div>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => onAnswer(null)}>Cancel</Button>
        <Button type="submit" variant={danger ? 'destructive' : 'default'}>{yes}</Button>
      </div>
    </form>
  );
}
