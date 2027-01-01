import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { DONE, noteOf, ON_TRANSFER } from '@/lib/changes';
import { ref, when } from '@/lib/format';
import type { AuditRow } from '@/lib/types';
import { Icon } from '@/components/Icon';

export function ActivityRow({ a }: { a: AuditRow }) {
  const [title, icon = 'send'] = DONE[a.action] || [a.action];
  return (
    <Item size="sm" className="flex-nowrap gap-3 px-2">
      <ItemMedia variant="icon" className="size-12 rounded-full border-0 bg-secondary [&_.pic_svg]:size-9!"><Icon name={icon} on /></ItemMedia>
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription className="line-clamp-none break-words">{[a.name || (ON_TRANSFER.includes(a.action) && ref(a.target)), noteOf(a)].filter(Boolean).join(' · ')}</ItemDescription>
        <ItemDescription className="line-clamp-none break-words">{a.admin_email} · {when(a.created_at)}</ItemDescription>
      </ItemContent>
    </Item>
  );
}
