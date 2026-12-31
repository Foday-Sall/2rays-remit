import { LEGAL_DATE } from '@app/data/legalText';
import { SMALL, Wrap } from '@/components/Section';

export const LegalPage = ({ doc }: { doc: { title: string; sections: [string, string][] } }) => (
  <main>
    <Wrap className="max-w-[780px] pt-8 pb-14">
      <a href="/" className="text-primary underline">2Rays Remit</a>
      <h2 className="mt-5 mb-1.5">{doc.title}</h2>
      <p className={SMALL}>Last updated {LEGAL_DATE}</p>
      {doc.sections.map(([heading, text]) => <section key={heading}><h3 className="mt-7 mb-2">{heading}</h3><p>{text}</p></section>)}
    </Wrap>
  </main>
);
