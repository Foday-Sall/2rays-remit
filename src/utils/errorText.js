// What a customer may read. Raw text from Google, Apple or Stripe can show how we are set up.
export function cardMessage(error, fallback = 'Payment failed. Try again.') {
  if ((error?.code || error?.stripeErrorCode) && [error.code, error.stripeErrorCode].includes('payment_intent_authentication_failure')) {
    return 'Your bank did not approve the payment. Try again or use another card.';
  }
  const forTheCustomer = ['card_error', 'validation_error'].includes(error?.type) || error?.declineCode || error?.decline_code;
  return forTheCustomer ? error.message : fallback;
}

export function signInMessage(error, fallback = 'Sign-in failed. Please try again.') {
  if (error?.code === 'BANNED_USER') return error.message;
  if (error?.status === 429) return 'Too many tries. Wait a minute and try again.';
  return fallback;
}
