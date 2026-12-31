import amount from '@/images/amount.webp';
import pay from '@/images/pay.webp';
import who from '@/images/who.webp';
import { Section, SMALL } from '@/components/Section';

const STEPS = [
  { title: 'Choose who gets it', text: 'Pick a Gambian number from your contacts or type it, then choose their wallet.', screen: who, alt: 'A list of contacts with Gambian numbers', drop: '' },
  { title: 'Enter the amount', text: 'See the dalasi they receive, the fee, and your total before you continue.', screen: amount, alt: 'One hundred dollars typed in, with the dalasi they get', drop: 'min-[860px]:mt-12' },
  { title: 'Pay', text: 'Pay in the app. Your payment is processed by Stripe.', screen: pay, alt: 'A choice of card, Apple Pay or Google Pay', drop: 'min-[860px]:mt-24' },
];

export const Steps = () => (
  <Section id="how" soft>
    <h2>How to send</h2>
    <p className={`${SMALL} mt-3`}>Screens from the app, with example names and amounts.</p>
    <ol className="mt-9 grid gap-10 min-[860px]:grid-cols-3 min-[860px]:gap-8">
      {STEPS.map(({ title, text, screen, alt, drop }) => (
        <li key={title} className={`grid grid-cols-[132px_1fr] items-center gap-5 min-[860px]:block ${drop}`}>
          <img src={screen} alt={alt} width={472} height={630} loading="lazy" className="h-auto w-full max-w-[290px] rounded-2xl border min-[860px]:mb-6 min-[860px]:rounded-3xl" />
          <div><h3>{title}</h3><p>{text}</p></div>
        </li>
      ))}
    </ol>
  </Section>
);
