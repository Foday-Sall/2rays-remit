import type { ReactNode } from 'react';
import { IconTile, type IconName } from '@/components/Icon';
import { CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// The top of a card: its name, what it covers, and a control on the right.
export const SectionHeader = ({ title, note, icon, children }: { title: string; note?: string; icon: IconName; children?: ReactNode }) => (
  <CardHeader className="max-sm:grid-cols-1!">
    <div className="flex items-center gap-3">
      <IconTile name={icon} />
      <div className="grid gap-1">
        <CardTitle role="heading" aria-level={2} className="text-lg tracking-tight">{title}</CardTitle>
        {note && <CardDescription>{note}</CardDescription>}
      </div>
    </div>
    {children && <CardAction className="max-sm:col-start-1 max-sm:row-start-2 max-sm:max-w-full max-sm:justify-self-start">{children}</CardAction>}
  </CardHeader>
);
