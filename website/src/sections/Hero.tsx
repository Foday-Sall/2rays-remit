import { lazy } from 'react';
import { LoadNear } from '@/components/LoadNear';
import { LEAD, Section, SMALL, TWO } from '@/components/Section';
import { Button } from '@/components/ui/button';

const HeroArt = lazy(() => import('@/art/HeroArt'));

export const Hero = () => (
  <Section className={TWO}>
    <div>
      <h1 className="text-success">Send dollars home. They get dalasi.</h1>
      <p className={LEAD}>2Rays Remit sends money from the USA to mobile wallets in The Gambia, with the fee shown before you pay.</p>
      <div className="mt-[26px] mb-3 flex flex-wrap gap-3">
        <Button asChild><a href="#try">See what they receive</a></Button>
        <Button variant="outline" asChild><a href="#watch">Watch the video</a></Button>
      </div>
      <p className={SMALL}>Coming soon to iPhone and Android.</p>
    </div>
    <LoadNear className="mx-auto min-h-[190px] w-full max-w-[520px]"><HeroArt /></LoadNear>
  </Section>
);
