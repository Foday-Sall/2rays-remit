import React from 'react';
import { Alert } from 'react-native';
import { render, act, fireEvent } from '@testing-library/react-native';
import CloseAccount from '../screens/account/CloseAccount';
import { closeAccount } from '../services/account/account';

const mockNav = { reset: jest.fn(), goBack: jest.fn() };
const mockDispatch = jest.fn();
const mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('@react-navigation/native', () => ({ useNavigation: () => mockNav }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockInsets, SafeAreaView: 'SafeAreaView' }));
jest.mock('../store', () => ({ useStore: () => ({ state: {}, dispatch: mockDispatch }) }));
jest.mock('../services/account/account', () => ({ closeAccount: jest.fn() }));

let view;
const press = () => fireEvent.press(view.getByLabelText('Delete my account'));
const type = (text) => fireEvent.changeText(view.getByLabelText('Type DELETE to continue'), text);
const answer = (label) => act(async () => { await Alert.alert.mock.calls[0][2].find((b) => b.text === label).onPress?.(); });

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  closeAccount.mockResolvedValue();
  view = render(<CloseAccount />);
  await act(async () => {});
});

test('nothing happens until DELETE is typed', () => {
  press();
  type('DELET');
  press();
  expect(Alert.alert).not.toHaveBeenCalled();
});

test('asks once more, and keeping the account deletes nothing', async () => {
  type('delete ');
  press();
  expect(Alert.alert.mock.calls[0][0]).toBe('Are you sure?');
  expect(closeAccount).not.toHaveBeenCalled();
  await answer('Keep my account');
  expect(closeAccount).not.toHaveBeenCalled();
});

test('deletes and leaves the app after the last yes', async () => {
  type('DELETE');
  press();
  await answer('Yes, delete it');
  expect(closeAccount).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledWith({ type: 'LOGOUT' });
  expect(mockNav.reset).toHaveBeenCalled();
});

test('stays signed in when the server refuses', async () => {
  closeAccount.mockRejectedValue(new Error('A transfer is still on its way.'));
  type('DELETE');
  press();
  await answer('Yes, delete it');
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(Alert.alert).toHaveBeenLastCalledWith('Account not deleted', 'A transfer is still on its way.');
});
