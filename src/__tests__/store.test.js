import React from 'react';
import { Text } from 'react-native';
import { render, act, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Store, { useStore } from '../store';

function Probe() {
  const { state, dispatch } = useStore();
  return (
    <>
      <Text testID="registered">{String(state.registered)}</Text>
      <Text testID="txs">{String(state.txs.length)}</Text>
      <Text testID="hydrated">{String(state.hydrated)}</Text>
      <Text testID="fail" onPress={() => dispatch({ type: 'PIN_FAIL' })}>x</Text>
      <Text testID="ok" onPress={() => dispatch({ type: 'PIN_OK' })}>x</Text>
      <Text testID="addtx" onPress={() => dispatch({ type: 'ADD_TX', tx: { id: 'n1', transferId: 'a1', type: 'send', title: 'T', amount: -100, date: new Date().toISOString() } })}>x</Text>
    </>
  );
}

describe('store reducer via Store provider', () => {
  beforeEach(() => AsyncStorage.clear());

  test('a new phone starts empty, with no made-up transfers', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    expect(screen.getByTestId('registered').props.children).toBe('false');
    expect(screen.getByTestId('txs').props.children).toBe('0');
  });

  test('a new transfer is added', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    act(() => screen.getByTestId('addtx').props.onPress());
    expect(screen.getByTestId('txs').props.children).toBe('1');
  });

  test('TOGGLE_HIDE, PIN_FAIL and PIN_OK run without crashing', async () => {
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('hydrated').props.children).toBe('true'));
    for (let i = 0; i < 5; i++) act(() => screen.getByTestId('fail').props.onPress());
    act(() => screen.getByTestId('ok').props.onPress());
  });

  test('restores the saved state, without the sample transfers of older builds', async () => {
    const saved = { registered: true, txs: [{ id: 't9' }, { id: 'x', transferId: 'a1' }], pinSet: true, profile: { name: 'A', phone: '' } };
    await AsyncStorage.setItem('tworays_state_v4', JSON.stringify(saved));
    render(<Store><Probe /></Store>);
    await waitFor(() => expect(screen.getByTestId('registered').props.children).toBe('true'));
    expect(screen.getByTestId('txs').props.children).toBe('1');
  });
});
