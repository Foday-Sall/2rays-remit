import { BrandLogo } from '@/components/BrandLogo';
import { methodOf } from '@/lib/device';

// Google or Apple, with its logo.
export function Method({ id }: { id: string | null | undefined }) {
  const found = methodOf(id);
  return found ? <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><BrandLogo name={found[1]} className="size-4" />{found[0]}</span> : null;
}

export const Methods = ({ ids }: { ids: string[] | null }) => <span className="inline-flex flex-wrap gap-x-3 gap-y-1">{(ids ?? []).map((id) => <Method key={id} id={id} />)}</span>;
