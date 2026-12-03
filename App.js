import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CDPHooksProvider } from '@coinbase/cdp-hooks';
import Store from './src/store';
import Nav from './src/navigation';
import { CDP_ENABLED, CDP_CONFIG } from './src/lib/cdp';

function Root() {
  return (
    <SafeAreaProvider>
      <Store>
        <Nav />
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
      </Store>
    </SafeAreaProvider>
  );
}

export default function App() {
  // Real Coinbase Embedded Wallets auth (SMS OTP, Email OTP, Google) only
  // mounts when a CDP Project ID is configured; otherwise the auth screens
  // run in demo verification mode and everything else stays demo.
  if (!CDP_ENABLED) {
    return <Root />;
  }
  return (
    <CDPHooksProvider config={CDP_CONFIG}>
      <Root />
    </CDPHooksProvider>
  );
}
