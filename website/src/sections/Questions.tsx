import { Section } from '@/components/Section';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const QUESTIONS = [
  ['Can I use it now?', 'You can create an account on the web today. Payments are still in test mode, so no money is sent yet. The iPhone and Android apps are coming soon.'],
  ['How much is the fee?', 'It depends on the amount. You see it, with your total, before you pay.'],
  ['Where can I send?', 'From the USA to Gambian phone numbers with a mobile wallet.'],
  ['Is the rate on this page final?', 'It is today\'s rate and it can change. The rate shown in the app when you pay is the one that counts.'],
];

export const Questions = () => (
  <Section id="faq" className="max-w-[780px]">
    <h2>Questions</h2>
    <Accordion type="multiple" className="mt-3 grid gap-3">
      {QUESTIONS.map(([question, answer]) => <AccordionItem key={question} value={question}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent><p>{answer}</p></AccordionContent></AccordionItem>)}
    </Accordion>
  </Section>
);
