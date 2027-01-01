import { BrandLogo } from '@/components/BrandLogo';
import type { Named } from '@/lib/device';

// The browser, with the phone or computer it runs on in the corner.
export const DeviceLogo = ({ browser, system }: { browser: Named; system?: Named }) => (
  <>
    <BrandLogo name={browser.logo} className="size-6!" />
    {system && system.logo !== browser.logo && <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-card shadow-sm"><BrandLogo name={system.logo} className="size-3!" /></span>}
  </>
);
