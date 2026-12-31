import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { id: string; label: string; wide?: boolean; note?: string };

export const Field = ({ id, label, wide, children, note, ...input }: Props) => (
  <div className={wide ? 'md:col-span-2' : ''}>
    <Label htmlFor={id}>{label}</Label>
    {children ?? <Input id={id} className="h-11 rounded-2xl" {...input} />}
    {note && <p className="text-sm text-muted-foreground">{note}</p>}
  </div>
);
