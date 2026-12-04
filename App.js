import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Store from './src/store';
import Nav from './src/navigation';
import ErrorBoundary from './src/components/ErrorBoundary';

export default function App() {
  return (
    <SafeAreaProvider>
      <Store>
        <ErrorBoundary>
          <Nav />
        </ErrorBoundary>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
      </Store>
    </SafeAreaProvider>
  );
}
