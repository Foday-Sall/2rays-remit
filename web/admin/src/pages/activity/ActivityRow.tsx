import { LineIcon } from '@/components/LineIcon';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { DONE, noteOf, ON_TRANSFER } from '@/lib/changes';
import { ref, when } from '@/lib/format';
import type { AuditRow } from '@/lib/types';

export function ActivityRow({ a }: { a: AuditRow }) {
  const [title, icon = 'plane'] = DONE[a.action] || [a.action];
  return (
    <Item size="sm" className="flex-nowrap gap-3 px-2">
      <ItemMedia variant="icon" className="size-[42px] rounded-full border-0 bg-lime text-brand-ink"><LineIcon name={icon} /></ItemMedia>
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription className="line-clamp-none break-words">{[a.name || (ON_TRANSFER.includes(a.action) && ref(a.target)), noteOf(a)].filter(Boolean).join(' · ')}</ItemDescription>
        <ItemDescription className="line-clamp-none break-words">{a.admin_email} · {when(a.created_at)}</ItemDescription>
      </ItemContent>
    </Item>
  );
}
