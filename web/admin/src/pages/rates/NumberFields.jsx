import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export const NumberFields = ({ fields, values, onChange }) => fields.map(([key, label]) => (
  <div key={key} className={cn(key === 'rate' && 'md:col-span-2')}>
    <Label htmlFor={`r-${key}`}>{label}</Label>
    <Input id={`r-${key}`} type="number" step="any" required className="h-11 rounded-2xl" value={values[key]} onChange={(e) => onChange(key, e.target.value)} />
  </div>
));
