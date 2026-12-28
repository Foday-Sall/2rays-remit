import { fmtGmd, fmtUsd, gmdToUsd, fmtNational, maskPhone, fmtGmPhone, dayLabel } from '../../utils/format';
import { canReceiveMoney, numberProblem, phoneDigits, isGambianPhone, isValidGambianLocal, normalizeRecipientPhone, displayPhone } from '../../utils/phone';
import { GMD_PER_USD, FEE_GMD } from '../../theme';

describe('format helpers', () => {
  test('fmtUsd and fmtGmd return strings with currency values', () => {
    expect(typeof fmtUsd(1250)).toBe('string');
    expect(fmtUsd(1250)).toMatch(/1,?250/);
    expect(fmtGmd(5000)).toMatch(/5,?000/);
  });
  test('gmdToUsd converts using the reference rate', () => {
    const usd = gmdToUsd(GMD_PER_USD * 10);
    expect(usd).toBeCloseTo(10, 5);
  });
  test('maskPhone and fmtNational produce strings for digits', () => {
    expect(typeof maskPhone('2025550123')).toBe('string');
    expect(typeof fmtNational('2025550123')).toBe('string');
    expect(typeof fmtGmPhone('7655501')).toBe('string');
  });
  test('dayLabel labels today for a current timestamp', () => {
    expect(dayLabel(new Date().toISOString())).toMatch(/today/i);
  });
  test('fee constant is a positive number', () => {
    expect(FEE_GMD).toBeGreaterThan(0);
  });
});

describe('phone helpers', () => {
  test('phoneDigits strips non-digits', () => {
    expect(phoneDigits('+220 (765) 550-130')).toBe('220765550130');
  });
  test('only new QCell and Africell numbers can receive', () => {
    expect(['+220831234567', '00220871234567', '871234567'].every(canReceiveMoney)).toBe(true);
    expect(['+2207001234', '+220891234567', '+16465550134', ''].some(canReceiveMoney)).toBe(false);
  });

  test('typing a number warns only once it cannot become right', () => {
    for (const fine of ['', 'Fatou', '87', '8712345', '87123456', '871234567', '+220 871 234 567', '+22083123']) expect(numberProblem(fine)).toBe('');
    expect(numberProblem('7001234')).toMatch(/83 \(QCell\) or 87/);
    expect(numberProblem('8712345678')).not.toBe('');
    expect(numberProblem('+16465550134')).toMatch(/not a Gambian/);
  });

  test('Gambian detection and local validation', () => {
    expect(isGambianPhone('+2208355501')).toBe(true);
    expect(isValidGambianLocal('83 555 01 23')).toBe(true);
    expect(isValidGambianLocal('871234567')).toBe(true);
    expect(isValidGambianLocal('8355501')).toBe(false); // old 7-digit
    expect(isValidGambianLocal('891234567')).toBe(false); // Gamcel, not moved yet
    expect(isValidGambianLocal('861234567')).toBe(false);
    expect(isValidGambianLocal('7655501')).toBe(false); // 76 is not a Gambian mobile prefix
    expect(isValidGambianLocal('12')).toBe(false);
  });
  test('normalizeRecipientPhone and displayPhone are stable', () => {
    expect(normalizeRecipientPhone('+2208355501')).toBe('+2208355501');
    expect(normalizeRecipientPhone('2025550123')).toBe('+12025550123');
    expect(normalizeRecipientPhone('')).toBeNull();
    expect(displayPhone('+2208355501')).toBe('+220 83 555 01');
    expect(displayPhone('+12025550123')).toBe('+12025550123');
  });
});
