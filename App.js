import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StripeProvider } from '@stripe/stripe-react-native';
import Store from './src/store';
import Nav from './src/navigation';
import ErrorBoundary from './src/components/ui/ErrorBoundary';
import { STRIPE_KEY } from './src/services/payments';
import NetworkBanner from './src/components/ui/NetworkBanner';
import { refreshPricing } from './src/services/pricing';

refreshPricing();

const Payments = ({ children }) =>
  STRIPE_KEY ? <StripeProvider publishableKey={STRIPE_KEY} merchantIdentifier="merchant.com.tworays.remit" urlScheme="com.tworays.remit">{children}</StripeProvider> : children;

export default function App() {
  return (
    <SafeAreaProvider>
      <Payments>
        <Store>
          {/* first, so a screen's own status bar wins */}
          <StatusBar style="dark" />
          <ErrorBoundary>
            <Nav />
          </ErrorBoundary>
          <NetworkBanner />
        </Store>
      </Payments>
    </SafeAreaProvider>
  );
}
