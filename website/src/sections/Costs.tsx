import { lazy } from 'react';
import { LoadNear } from '@/components/LoadNear';
import { LEAD, Section } from '@/components/Section';

const CostTable = lazy(() => import('@/costs/CostTable'));

export const Costs = () => (
  <div className="border-y bg-card">
    <Section id="costs" className="grid gap-9 min-[860px]:grid-cols-[2fr_3fr] min-[860px]:gap-14 [&>*]:min-w-0">
      <div>
        <h2>What it costs today</h2>
        <p className={LEAD}>One fee, added to what you send. They get your full amount at today's rate.</p>
      </div>
      <LoadNear className="min-h-[312px]"><CostTable /></LoadNear>
    </Section>
  </div>
);
