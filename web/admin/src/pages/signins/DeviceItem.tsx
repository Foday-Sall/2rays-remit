import type { ReactNode } from 'react';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { deviceOf } from '@/lib/device';
import { DeviceLogo } from './DeviceLogo';

type Props = { agent: string | null; lines: (string | null | undefined)[]; children?: ReactNode };

export function DeviceItem({ agent, lines, children }: Props) {
  const { name, browser, system } = deviceOf(agent);
  return (
    <Item size="sm" className="flex-nowrap gap-3 px-2 py-2.5">
      <ItemMedia variant="icon" className="size-11 rounded-full border-0 bg-secondary relative"><DeviceLogo browser={browser} system={system} /></ItemMedia>
      <ItemContent><ItemTitle>{name}</ItemTitle><ItemDescription className="line-clamp-none break-words">{lines.filter(Boolean).join(', ')}</ItemDescription></ItemContent>
      {children && <ItemActions className="text-sm">{children}</ItemActions>}
    </Item>
  );
}
