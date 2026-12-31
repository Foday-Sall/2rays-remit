import { lazy } from 'react';
import { LoadNear } from '@/components/LoadNear';
import { Section, TWO } from '@/components/Section';

const CardArt = lazy(() => import('@/art/CardArt'));
const POINTS = [
  ['One clear total', 'The fee and what they receive are on screen before you pay.'],
  ['Locked to you', 'Open the app with your PIN or fingerprint.'],
  ['Gambian numbers only', 'The app checks the number, so money is not sent to a wrong country.'],
];

export const Why = () => (
  <Section id="why" className={TWO}>
    <LoadNear className="card-art min-h-[240px] leading-[normal]"><CardArt /></LoadNear>
    <div>
      <h2>Made for family back home</h2>
      <ul className="mt-6 grid gap-[18px]">
        {POINTS.map(([title, text]) => <li key={title}><b className="block font-bold text-[21px] leading-[normal] font-normal">{title}</b><span className="text-muted-foreground">{text}</span></li>)}
      </ul>
    </div>
  </Section>
);
