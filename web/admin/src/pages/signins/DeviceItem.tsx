import { Laptop, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { deviceName, isPhone } from '@/lib/device';

type Props = { agent: string | null; lines: (string | null | undefined)[]; children?: ReactNode };

export const DeviceItem = ({ agent, lines, children }: Props) => (
  <Item size="sm" className="flex-nowrap gap-3 px-2 py-2.5">
    <ItemMedia variant="icon" className="size-11 rounded-full border-0 bg-secondary [&_svg]:size-5!">{isPhone(agent) ? <Smartphone aria-hidden="true" /> : <Laptop aria-hidden="true" />}</ItemMedia>
    <ItemContent><ItemTitle>{deviceName(agent)}</ItemTitle><ItemDescription className="line-clamp-none break-words">{lines.filter(Boolean).join(', ')}</ItemDescription></ItemContent>
    {children && <ItemActions>{children}</ItemActions>}
  </Item>
);
