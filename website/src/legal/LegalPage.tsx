import { LEGAL_DATE } from '@app/data/legalText';
import { SMALL, Wrap } from '@/components/Section';

export const LegalPage = ({ doc }: { doc: { title: string; sections: [string, string][] } }) => (
  <main>
    <Wrap className="max-w-[780px] pt-8 pb-14">
      <a href="/" className="underline">2Rays Remit</a>
      <h1 className="mt-5 mb-1.5 text-[clamp(28px,4vw,42px)] leading-[1.12] tracking-normal">{doc.title}</h1>
      <p className={SMALL}>Last updated {LEGAL_DATE}</p>
      {doc.sections.map(([heading, text]) => <section key={heading}><h2 className="mt-7 mb-2 text-[21px] leading-[1.55]">{heading}</h2><p>{text}</p></section>)}
    </Wrap>
  </main>
);
