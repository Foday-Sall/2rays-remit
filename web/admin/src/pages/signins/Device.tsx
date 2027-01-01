import { BrandLogo } from '@/components/BrandLogo';
import { deviceOf, type Named } from '@/lib/device';

const Part = ({ name, logo }: Named) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><BrandLogo name={logo} className="size-4" />{name}</span>;

export function Device({ agent }: { agent: string | null }) {
  const { browser, system } = deviceOf(agent);
  return <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1"><Part {...browser} />{system && !browser.name.endsWith('app') && <Part {...system} />}</span>;
}
