import type { ComponentProps, ReactNode } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Icon, type IconName } from '@/components/Icon';

type Props = ComponentProps<'input'> & { id: string; label: string; icon?: IconName; note?: string; children?: ReactNode };

export const TextField = ({ id, label, icon, note, className, children, ...input }: Props) => (
  <Field className={className}>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <div className="relative">
      {icon && <Icon name={icon} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 [&_svg]:size-9" />}
      <Input id={id} aria-describedby={note ? `${id}-note` : undefined} className={icon && 'h-13 pl-14'} {...input} />
    </div>
    {note && <FieldDescription id={`${id}-note`}>{note}</FieldDescription>}
    {children}
  </Field>
);
