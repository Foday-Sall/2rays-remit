import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Field = ({ id, label, wide, children, note, ...input }) => (
  <div className={wide ? 'md:col-span-2' : ''}>
    <Label htmlFor={id}>{label}</Label>
    {children ?? <Input id={id} className="h-11 rounded-2xl" {...input} />}
    {note && <p className="text-sm text-muted-foreground">{note}</p>}
  </div>
);
