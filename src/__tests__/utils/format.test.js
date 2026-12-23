import { fmtGmd, fmtUsd, gmdToUsd, fmtNational, maskPhone, fmtGmPhone, dayLabel } from '../../utils/format';
import { phoneDigits, isGambianPhone, isValidGambianLocal, normalizeRecipientPhone, displayPhone } from '../../utils/phone';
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
  test('Gambian detection and local validation', () => {
    expect(isGambianPhone('+2208355501')).toBe(true);
    expect(isValidGambianLocal('8355501')).toBe(true);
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
