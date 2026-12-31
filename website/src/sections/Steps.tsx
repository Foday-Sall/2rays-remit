import { Section } from '@/components/Section';
import { Card, CardContent } from '@/components/ui/card';

const STEPS = [
  ['Choose who gets it', 'Pick a Gambian number from your contacts or type it, then choose their wallet.'],
  ['Enter the amount', 'See the dalasi they receive, the fee, and your total before you continue.'],
  ['Pay', 'Pay in the app. Your payment is processed by Stripe.'],
];

export const Steps = () => (
  <Section id="how">
    <h2>Three steps</h2>
    <ol className="mt-[34px] grid gap-4 min-[860px]:grid-cols-3">
      {STEPS.map(([title, text], i) => (
        <li key={title}>
          <Card className="h-full py-[26px]">
            <CardContent className="px-[26px]">
              <span aria-hidden="true" className="mb-4 grid size-11 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  </Section>
);
