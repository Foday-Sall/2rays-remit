import { lazy } from 'react';
import { LoadNear } from '@/components/LoadNear';
import { LEAD, Section, SMALL, TWO } from '@/components/Section';

const DemoPhone = lazy(() => import('@/demo/DemoPhone'));

export const TryIt = () => (
  <Section id="try" className={TWO}>
    <div>
      <h2>Try the app right here</h2>
      <p className={LEAD}>This is the real amount screen from the app. Tap an amount or type your own, then review.</p>
      <p className={`${SMALL} mt-3.5`}>This is today's rate and fee from our server. No money moves on this page.</p>
    </div>
    <div className="mx-auto h-[calc(800px*var(--k))] w-[calc(410px*var(--k))] [--k:.74] min-[371px]:[--k:.84] min-[441px]:[--k:1]">
      <div className="h-[800px] w-[410px] origin-top-left [transform:scale(var(--k))] rounded-[52px] bg-[#101938] p-2.5 shadow-[0_30px_60px_-25px_rgba(11,44,216,.45)]">
        <LoadNear className="flex h-[780px] w-[390px] flex-col overflow-hidden rounded-[42px] bg-white leading-[normal]"><DemoPhone /></LoadNear>
      </div>
    </div>
  </Section>
);
