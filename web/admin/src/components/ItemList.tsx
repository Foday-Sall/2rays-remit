import { Children, Fragment, type ReactNode } from 'react';
import { ItemGroup, ItemSeparator } from '@/components/ui/item';

// Rows with a thin line between them.
export const ItemList = ({ children }: { children: ReactNode }) => (
  <ItemGroup>{Children.toArray(children).map((row, i) => <Fragment key={i}>{i > 0 && <ItemSeparator />}<div role="listitem">{row}</div></Fragment>)}</ItemGroup>
);
