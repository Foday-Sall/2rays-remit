import { nextAmount } from '../../screens/send/useAmount';
import { getsLabel, initialsOf, recentRecipients, tidyContacts } from '../../utils/recipients';

jest.mock('../../services/send/pricing', () => ({ usePricing: jest.fn(), timeLabel: jest.fn() }));

test('the keypad never builds a broken amount', () => {
  expect(nextAmount('', '.')).toBe('0.');
  expect(nextAmount('0', '5')).toBe('5');
  expect(nextAmount('12.5', '.')).toBeNull();
  expect(nextAmount('12.50', '1')).toBeNull();
});

test('contacts: one row per number, named people first, bare numbers readable', () => {
  const list = tidyContacts([
    { id: 'a', name: '+220833441860', phone: '+220833441860' },
    { id: 'b', name: '+2203441860', phone: '+220833441860' },
    { id: 'c', name: '+220871112233', phone: '+220871112233' },
    { id: 'd', name: 'Fatou Touray', phone: '+220871112233' },
  ]);
  expect(list.map((c) => c.name)).toEqual(['Fatou Touray', '+220 833 441 860']);
});

test('names read naturally even when the contact is only a number', () => {
  expect(getsLabel('Fatou Touray')).toBe('Fatou gets');
  expect(getsLabel('+220 833 441 860')).toBe('They get');
  expect(initialsOf('Fatou Touray')).toBe('FT');
});

test('send again lists each wallet recipient once, and never a bank account number', () => {
  const txs = [
    { type: 'wallet', contactPhone: '+220871112233', contactName: 'Fatou' },
    { type: 'wallet', contactPhone: '+220871112233', contactName: 'Fatou' },
    { type: 'bank', contactPhone: '00123456', contactName: 'Awa' },
  ];
  expect(recentRecipients(txs).map((p) => p.name)).toEqual(['Fatou']);
});

test('only Gambian numbers can receive: they are listed first and offered again', () => {
  const list = tidyContacts([
    { id: 'a', name: 'Binta', phone: '+12025550119' },
    { id: 'b', name: '+220871112233', phone: '+220871112233' },
  ]);
  expect(list.map((c) => c.canReceive)).toEqual([true, false]);
  expect(recentRecipients([{ type: 'wallet', contactPhone: '+12025550119', contactName: 'Binta' }])).toEqual([]);
});
