import { Field, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Icon, type IconName } from '@/components/Icon';

type Props = { id: string; label: string; icon?: IconName; options: [value: string, text: string][]; value: string; onPick: (value: string) => void; className?: string };

// The list cannot hold an empty value, so "none" stands in for it.
export const SelectField = ({ id, label, icon, options, value, onPick, className }: Props) => (
  <Field className={className}>
    <FieldLabel htmlFor={id}>{icon && <Icon name={icon} small on />}{label}</FieldLabel>
    <Select value={value || 'none'} onValueChange={(v) => onPick(v === 'none' ? '' : v)}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
      <SelectContent position="popper">{options.map(([key, text]) => <SelectItem key={key} value={key || 'none'}>{text}</SelectItem>)}</SelectContent>
    </Select>
  </Field>
);
