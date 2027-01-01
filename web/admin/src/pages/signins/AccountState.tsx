import { Tag } from '@/components/StatusBadge';

export function AccountState({ banned, open }: { banned: boolean; open: number }) {
  if (banned) return <Tag tone="red">Banned</Tag>;
  if (open) return <Tag tone="green">{open === 1 ? 'Signed in' : `${open} devices`}</Tag>;
  return <Tag>Signed out</Tag>;
}
