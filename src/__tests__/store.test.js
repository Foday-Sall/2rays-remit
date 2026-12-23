import React from 'react';
import { Text } from 'react-native';
import { render, act, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Store, { useStore } from '../store';

function Probe() {
  const { state, dispatch } = useStore();
  return (
    <>
      <Text testID="balance">{String(state.balance)}</Text>
      <Text testID="registered">{String(state.registered)}</Text>
      <Text testID="txs">{String(state.txs.length)}</Text>
      <Text testID="hydrated">{String(state.hydrated)}</Text>
      <Text testID="hide" onPress={() => dispatch({ type: 'TOGGLE_HIDE' })}>x</Text>
      <Text testID="fail" onPress={() => dispatch({ type: 'PIN_FAIL' })}>x</Text>
      <Text testID="ok" onPress={() => dispatch({ type: 'PIN_OK' })}>x</Text>
      <Text testID="addtx" onPress={() => dispatch({ type: 'ADD_TX', delta: -100, tx: { id: 'n1', type: 'send', title: 'T', amount: -100, date: new Date().toISOString() } })}>x</Text>
    </>
  );
}

describe('store reducer via Store provider', () => {
  beforeEach(() => AsyncStorage.clear());

  test('hydrates with seed state on a fresh start', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    expect(screen.getByTestId('registered').props.children).toBe('false');
    expect(screen.getByTestId('txs').props.children).toBe('4');
  });

  test('ADD_TX prepends a transaction and updates balance', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    const before = Number(screen.getByTestId('balance').props.children);
    act(() => screen.getByTestId('addtx').props.onPress());
    expect(Number(screen.getByTestId('balance').props.children)).toBeCloseTo(before - 100, 2);
    expect(screen.getByTestId('txs').props.children).toBe('5');
  });

  test('TOGGLE_HIDE, PIN_FAIL and PIN_OK run without crashing', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    act(() => screen.getByTestId('hide').props.onPress());
    for (let i = 0; i < 5; i++) act(() => screen.getByTestId('fail').props.onPress());
    act(() => screen.getByTestId('ok').props.onPress());
  });

  test('restores persisted state from AsyncStorage', async () => {
    await AsyncStorage.setItem('tworays_state_v4', JSON.stringify({ registered: true, balance: 42, txs: [], pinSet: true, profile: { name: 'A', phone: '' } }));
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('balance').props.children).toBe('42'));
    expect(screen.getByTestId('registered').props.children).toBe('true');
  });
});
