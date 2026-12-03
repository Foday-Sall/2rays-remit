import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Store from './src/store';
import Nav from './src/navigation';

export default function App() {
  return (
    <SafeAreaProvider>
      <Store>
        <Nav />
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
      </Store>
    </SafeAreaProvider>
  );
}
