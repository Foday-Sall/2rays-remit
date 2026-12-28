import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/platform/setup';
import Payments from './src/platform/Payments';
import Frame from './src/platform/Frame';
import Store from './src/store';
import Nav from './src/navigation';
import ErrorBoundary from './src/components/ui/ErrorBoundary';
import NetworkBanner from './src/components/ui/NetworkBanner';
import { refreshPricing } from './src/services/pricing';

refreshPricing();

export default function App() {
  return (
    <SafeAreaProvider>
      <Frame>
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
      </Frame>
    </SafeAreaProvider>
  );
}
