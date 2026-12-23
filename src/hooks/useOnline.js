import { useNetworkState } from 'expo-network';

// Unknown (still checking) counts as online so the app never blocks on startup.
export default function useOnline() {
  const net = useNetworkState();
  return !(net.isConnected === false || net.isInternetReachable === false);
}
