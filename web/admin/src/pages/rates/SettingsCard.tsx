import type { ReactNode } from 'react';
import { SectionHeader } from '@/components/SectionHeader';
import { TextField } from '@/components/TextField';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import type { Group, Values } from './fields';

type Props = { group: Group; values: Values; onChange: (key: string, value: string) => void; wide?: boolean; children?: ReactNode };

export const SettingsCard = ({ group, values, onChange, wide, children }: Props) => (
  <Card className="gap-5">
    <SectionHeader icon={group.icon} title={group.title} note={group.note} />
    <CardContent className="grid gap-6">
      <FieldGroup className={cn('grid grid-cols-1 items-start gap-5 md:grid-cols-2', wide && 'md:grid-cols-3')}>
        {group.fields.map((f) => <TextField key={f.key} id={`r-${f.key}`} icon={f.icon} label={f.label} note={f.note} type="number" step="any" required value={values[f.key]} onChange={(e) => onChange(f.key, e.target.value)} />)}
      </FieldGroup>
      {children}
    </CardContent>
  </Card>
);
