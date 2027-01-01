import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/ui/card';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

export const Nothing = ({ text = 'Nothing here yet', icon = 'inbox', children }: { text?: string; icon?: IconName; children?: ReactNode }) => (
  <Empty className="gap-4 md:p-8">
    <EmptyHeader>
      <EmptyMedia className="size-20 rounded-full bg-secondary [&_.pic_svg]:size-14"><Icon name={icon} on /></EmptyMedia>
      <EmptyTitle className="text-base">{text}</EmptyTitle>
    </EmptyHeader>
    {children && <EmptyContent>{children}</EmptyContent>}
  </Empty>
);

export const EmptyCard = (props: { text: string; icon?: IconName; children?: ReactNode }) => <Card><Nothing {...props} /></Card>;
