import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

export const Nothing = ({ text = 'Nothing here yet', children }: { text?: string; children?: ReactNode }) => (
  <Empty className="gap-4 md:p-8">
    <EmptyHeader>
      <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
      <EmptyTitle className="text-base">{text}</EmptyTitle>
    </EmptyHeader>
    {children && <EmptyContent>{children}</EmptyContent>}
  </Empty>
);

export const EmptyCard = (props: { text: string; children?: ReactNode }) => <Card><Nothing {...props} /></Card>;
