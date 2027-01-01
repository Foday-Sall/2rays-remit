import type { ReactNode } from 'react';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Face } from './Face';

type Props = { name: string; note: ReactNode; onOpen?: () => void; children: ReactNode };

export function PersonItem({ name, note, onOpen, children }: Props) {
  const row = (
    <>
      <ItemMedia><Face name={name} /></ItemMedia>
      <ItemContent><ItemTitle className="break-words">{name}</ItemTitle><ItemDescription className="break-words">{note}</ItemDescription></ItemContent>
      <ItemActions className="gap-3">{children}</ItemActions>
    </>
  );
  const look = 'w-full flex-nowrap gap-3 px-2 py-2.5 text-left';
  return onOpen ? <Item asChild size="sm" className={`${look} hover:bg-accent`}><button type="button" onClick={onOpen}>{row}</button></Item> : <Item size="sm" className={look}>{row}</Item>;
}
