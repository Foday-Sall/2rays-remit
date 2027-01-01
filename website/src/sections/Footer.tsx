import { lazy } from 'react';
import { LEGAL_DATE } from '@app/data/legalText';
import { LoadNear } from '@/components/LoadNear';

const LogoArt = lazy(() => import('@/art/LogoArt'));
const TEXT = 'mx-auto mt-3.5 text-[#c9cbd1]';

export const Footer = () => (
  <footer className="bg-footer px-5 pt-14 pb-10 text-center text-white">
    <LoadNear className="min-h-[170px]"><LogoArt /></LoadNear>
    <p className={TEXT}>Send money from the USA to The Gambia.</p>
    <p className={TEXT}>Help, refunds or a problem: <a href="mailto:info@2raysremit.com" className="inline-block p-2 underline">info@2raysremit.com</a></p>
    <p className={`${TEXT} text-[15px]`}><a href="/privacy" className="inline-block p-2 underline">Privacy Policy</a> · <a href="/terms" className="inline-block p-2 underline">Terms</a></p>
    <p className={`${TEXT} text-[15px]`}>© {LEGAL_DATE.slice(-4)} 2Rays Remit</p>
  </footer>
);
