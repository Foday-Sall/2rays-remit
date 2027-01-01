import React from 'react';
import { act, create } from 'react-test-renderer';

const mockReset = jest.fn();
const mockDigits = jest.fn();
const mockVerify = jest.fn();
const mockFinger = jest.fn();
const mockAsk = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ reset: mockReset }) }));
jest.mock('../services/pin/pinVault', () => ({ pinDigits: () => mockDigits(), verifyPin: (pin) => mockVerify(pin) }));
jest.mock('../services/pin/fingerprint', () => ({ canUseFingerprint: () => mockFinger(), askFingerprint: () => mockAsk() }));
jest.mock('../store', () => ({ useStore: () => ({ state: {}, dispatch: jest.fn() }) }));
const usePinCheck = require('../hooks/usePinCheck').default;

let check;
const passed = jest.fn();
const Probe = () => { check = usePinCheck({ prompt: 'x', onPass: passed }); return null; };
const type = async (digits) => { for (const d of digits) await act(async () => check.keypad.onDigit(d)); };

beforeEach(() => { jest.clearAllMocks(); mockFinger.mockResolvedValue(true); mockAsk.mockResolvedValue(false); mockVerify.mockResolvedValue(true); });

test('six digits open the app', async () => {
  mockDigits.mockResolvedValue(6);
  await act(async () => { create(<Probe />); });
  expect(mockAsk).toHaveBeenCalledTimes(1);
  await type('12345');
  expect(mockVerify).not.toHaveBeenCalled();
  await type('6');
  expect(mockVerify).toHaveBeenCalledWith('123456');
  expect(passed).toHaveBeenCalledWith(undefined);
});

test('an old PIN is typed, not skipped with a fingerprint, and then replaced', async () => {
  mockDigits.mockResolvedValue(4);
  await act(async () => { create(<Probe />); });
  expect(mockAsk).not.toHaveBeenCalled();
  expect(check.digits).toBe(4);
  await type('4821');
  expect(passed).toHaveBeenCalledWith('4821');
});
