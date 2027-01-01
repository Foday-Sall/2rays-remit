import { Icon } from '@/components/Icon';
import { Outcome } from '@/components/Outcome';
import { StatusBadge } from '@/components/StatusBadge';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { when } from '@/lib/format';
import type { Line } from './historyLines';

export const HistoryLine = ({ line }: { line: Line }) => (
  <Item size="sm" className="flex-nowrap gap-3 px-2 py-2.5">
    <ItemMedia variant="icon" className="size-12 rounded-full border-0 bg-secondary [&_.pic_svg]:size-9!"><Icon name={line.icon} on /></ItemMedia>
    <ItemContent><ItemTitle>{line.text}</ItemTitle><ItemDescription className="break-words">{[when(line.at), line.note].filter(Boolean).join(', ')}</ItemDescription></ItemContent>
    <ItemActions>{line.outcome && <Outcome status={line.outcome} />}{line.status && <StatusBadge status={line.status} />}</ItemActions>
  </Item>
);
