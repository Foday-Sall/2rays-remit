import { cardMessage, signInMessage } from '../../utils/errorText';

test('a declined card keeps its own words', () => {
  expect(cardMessage({ type: 'card_error', message: 'Your card was declined.' })).toBe('Your card was declined.');
  expect(cardMessage({ declineCode: 'insufficient_funds', message: 'Your card has insufficient funds.' })).toBe('Your card has insufficient funds.');
  expect(cardMessage({ type: 'validation_error', message: 'Your card number is incomplete.' })).toBe('Your card number is incomplete.');
});

test('technical text from Stripe is never shown', () => {
  for (const type of ['invalid_request_error', 'authentication_error', 'api_error', undefined]) {
    expect(cardMessage({ type, message: 'Invalid API Key provided: pk_live_123' })).toBe('Payment failed. Try again.');
  }
  expect(cardMessage({ code: 'payment_intent_authentication_failure', type: 'invalid_request_error', message: 'x' })).toMatch(/did not approve/);
});

test('sign-in shows our ban notice, and nothing from Google or Apple', () => {
  expect(signInMessage({ code: 'BANNED_USER', message: 'This account cannot sign in.' })).toBe('This account cannot sign in.');
  expect(signInMessage({ status: 429, message: 'x' })).toMatch(/Too many tries/);
  expect(signInMessage({ code: 'INVALID_TOKEN', message: 'Invalid token' })).toBe('Sign-in failed. Please try again.');
});
