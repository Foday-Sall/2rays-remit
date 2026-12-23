import { birthDate, ageOn } from '../../utils/legalDetails';

test('only real dates are accepted', () => {
  expect(birthDate('2', '3', '1990')).toBe('1990-02-03');
  expect(birthDate('02', '30', '1990')).toBeNull();
  expect(birthDate('1', '1', '90')).toBeNull();
});

test('age counts the birthday itself', () => {
  const today = new Date(Date.UTC(2026, 11, 22));
  expect(ageOn('2008-12-22', today)).toBe(18);
  expect(ageOn('2008-12-23', today)).toBe(17);
});
