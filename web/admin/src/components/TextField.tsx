import type { ComponentProps, ReactNode } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type Props = ComponentProps<'input'> & { id: string; label: string; note?: string; children?: ReactNode };

export const TextField = ({ id, label, note, className, children, ...input }: Props) => (
  <Field className={className}>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Input id={id} aria-describedby={note ? `${id}-note` : undefined} {...input} />
    {note && <FieldDescription id={`${id}-note`}>{note}</FieldDescription>}
    {children}
  </Field>
);
