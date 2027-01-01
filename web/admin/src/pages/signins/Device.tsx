import { BrandLogo } from '@/components/BrandLogo';
import { deviceOf } from '@/lib/device';

export function Device({ agent }: { agent: string | null }) {
  const { name, logo } = deviceOf(agent);
  return <span className="inline-flex items-center gap-1.5"><BrandLogo name={logo} className="size-4" />{name}</span>;
}
