import React from 'react';
import { StripeProvider } from '@stripe/stripe-react-native';
import { STRIPE_KEY } from '../services/server/config';

export default function Payments({ children }) {
  return STRIPE_KEY ? <StripeProvider publishableKey={STRIPE_KEY} merchantIdentifier="merchant.com.tworays.remit" urlScheme="com.tworays.remit">{children}</StripeProvider> : children;
}
