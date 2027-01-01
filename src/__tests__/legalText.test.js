import { LEGAL } from '../data/legalText';

test('customers are not told which companies we build on', () => {
  expect(JSON.stringify(LEGAL)).not.toMatch(/stripe|waychit|cloudflare|telegram|planetscale|twilio/i);
});
