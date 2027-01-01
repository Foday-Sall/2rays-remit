import type { ComponentProps, ReactNode } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Icon, type IconName } from '@/components/Icon';

type Props = ComponentProps<'input'> & { id: string; label: string; icon?: IconName; note?: string; children?: ReactNode };

export const TextField = ({ id, label, icon, note, className, children, ...input }: Props) => (
  <Field className={className}>
    <FieldLabel htmlFor={id}>{icon && <Icon name={icon} small on />}{label}</FieldLabel>
    <Input id={id} aria-describedby={note ? `${id}-note` : undefined} {...input} />
    {note && <FieldDescription id={`${id}-note`}>{note}</FieldDescription>}
    {children}
  </Field>
);
