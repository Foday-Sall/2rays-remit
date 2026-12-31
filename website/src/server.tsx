import { renderToString } from 'react-dom/server';
import { LEGAL } from '@app/data/legalText';
import { Landing } from './Landing';
import { LegalPage } from './legal/LegalPage';

// Every page of the site. Only the landing page needs a script.
export const pages = [
  {
    file: 'index.html', live: true, title: '2Rays Remit · Send money from the USA to The Gambia', html: renderToString(<Landing />),
    description: '2Rays Remit: send dollars from the USA, your family receives dalasi in The Gambia. See the fee before you pay.',
  },
  ...Object.entries(LEGAL).map(([name, doc]) => ({ file: `${name}.html`, live: false, title: `${doc.title} · 2Rays Remit`, description: '', html: renderToString(<LegalPage doc={doc} />) })),
];
