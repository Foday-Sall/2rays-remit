import type { ReactNode } from 'react';
import { CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// The top of a card: its name, what it covers, and a control on the right.
export const SectionHeader = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <CardHeader className="max-sm:grid-cols-1!">
    <CardTitle role="heading" aria-level={2} className="text-lg tracking-tight">{title}</CardTitle>
    {note && <CardDescription>{note}</CardDescription>}
    {children && <CardAction className="max-sm:col-start-1 max-sm:row-start-3 max-sm:max-w-full max-sm:justify-self-start">{children}</CardAction>}
  </CardHeader>
);
