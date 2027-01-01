import { TextField } from '@/components/TextField';
import type { Setting } from './fields';

type Props = { fields: Setting[]; values: Record<string, string>; onChange: (key: string, value: string) => void };

export const NumberFields = ({ fields, values, onChange }: Props) => fields.map(([key, label, , icon]) => (
  <TextField key={key} icon={icon} id={`r-${key}`} label={label} className={key === 'rate' ? 'md:col-span-2' : ''} type="number" step="any" required value={values[key]} onChange={(e) => onChange(key, e.target.value)} />
));
