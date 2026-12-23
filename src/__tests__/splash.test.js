// Splash plays the intro, then moves on.
import React from 'react';
import { render, act } from '@testing-library/react-native';
import Splash from '../screens/auth/Splash';

const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ replace: mockReplace }) }));
const mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockInsets }));
let mockRegistered = false;
jest.mock('../store', () => ({ useStore: () => ({ state: { hydrated: true, registered: mockRegistered } }) }));
beforeEach(() => {
  jest.useFakeTimers();
  mockReplace.mockClear();
  mockRegistered = false;
});

// render, then let the reduce-motion check settle
async function show() {
  const view = render(<Splash />);
  await act(async () => {});
  return view;
}

test('opens Welcome after the intro, not before', async () => {
  await show();
  act(() => jest.advanceTimersByTime(1000));
  expect(mockReplace).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(900));
  act(() => jest.advanceTimersByTime(1800));
  expect(mockReplace).toHaveBeenCalledWith('Welcome');
});

test('someone with an account goes straight to Unlock', async () => {
  mockRegistered = true;
  await show();
  act(() => jest.advanceTimersByTime(1400));
  expect(mockReplace).toHaveBeenCalledWith('Unlock');
});
