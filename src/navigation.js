import React from 'react';
import { Alert } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Splash from './screens/auth/Splash';
import Welcome from './screens/auth/Welcome';
import Register from './screens/auth/Register';
import LegalDetails from './screens/auth/LegalDetails';
import EnterPin from './screens/pin/EnterPin';
import ForgotPin from './screens/pin/ForgotPin';
import CreatePin from './screens/pin/CreatePin';
import ConfirmPin from './screens/pin/ConfirmPin';
import SendPin from './screens/pin/SendPin';
import Unlock from './screens/pin/Unlock';
import HomeScreen from './screens/home/Home';
import SendMoney from './screens/send/SendMoney';
import Amount from './screens/send/Amount';
import ConfirmSend from './screens/send/ConfirmSend';
import Sending from './screens/send/Sending';
import Wallets from './screens/send/Wallets';
import History from './screens/home/History';
import TransactionDetail from './screens/home/TransactionDetail';
import Settings from './screens/account/Profile';
import VerifyIdentity from './screens/account/VerifyIdentity';
import Devices from './screens/account/Devices';
import CloseAccount from './screens/account/CloseAccount';
import Legal from './screens/account/Legal';
import { colors } from './theme';
import { signInPending } from './services/signin/socialSignIn';
import { onSignedOut } from './services/signin/session';
import { useStore } from './store';
import linking from './platform/linking';
import { navRef, routeChanged } from './platform/route';
import bySize from './platform/bySize';

const Stack = createNativeStackNavigator();
const SIZED = Object.fromEntries(Object.entries({ Welcome, Register, Main: HomeScreen, Wallets, Amount, ConfirmSend, History, Settings })
  .map(([name, Phone]) => [name, bySize(name, Phone)]));
// a plain fade keeps the route at the top still, so only its plane moves between send steps
const step = { animation: 'fade', animationDuration: 220 };

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    primary: colors.blue,
  },
};

export default function Nav() {
  // Coming back from Google or Apple on the web lands on the sign-in screen to finish.
  const [start] = React.useState(() => (signInPending() ? 'Register' : 'Splash'));
  const { state, dispatch } = useStore();
  const signedIn = state.registered;
  React.useEffect(() => {
    if (!signedIn) return undefined;
    return onSignedOut(() => {
      onSignedOut(null); // several calls can be refused at once; say it once
      dispatch({ type: 'LOGOUT' });
      navRef.reset({ index: 0, routes: [{ name: 'Register' }] });
      Alert.alert('Please sign in again', 'You have been away for a while. Your PIN and transfers are safe and come back when you sign in.');
    });
  }, [signedIn, dispatch]);
  return (
    <NavigationContainer ref={navRef} onReady={routeChanged} onStateChange={routeChanged} theme={navTheme} linking={linking} documentTitle={{ formatter: () => '2Rays Remit' }}>
      <Stack.Navigator initialRouteName={start} screenOptions={{ headerShown: false, animation: 'fade_from_bottom', animationDuration: 300 }}>
        <Stack.Screen name="Splash" component={Splash} />
        {/* these four share one moving background, so the page change itself must be invisible */}
        <Stack.Screen name="Welcome" component={SIZED.Welcome} options={{ animation: 'none' }} />
        <Stack.Screen name="Register" component={SIZED.Register} options={{ animation: 'none' }} />
        <Stack.Screen name="LegalDetails" component={LegalDetails} options={{ animation: 'none' }} />
        <Stack.Screen name="EnterPin" component={EnterPin} />
        <Stack.Screen name="CreatePin" component={CreatePin} />
        <Stack.Screen name="ConfirmPin" component={ConfirmPin} />
        <Stack.Screen name="ForgotPin" component={ForgotPin} />
        <Stack.Screen name="ResetPin" component={ForgotPin} />
        <Stack.Screen name="Unlock" component={Unlock} options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="Main" component={SIZED.Main} options={{ gestureEnabled: false }} />
        <Stack.Screen name="SendMoney" component={SendMoney} />
        <Stack.Screen name="Wallets" component={SIZED.Wallets} options={step} />
        <Stack.Screen name="Amount" component={SIZED.Amount} options={step} />
        <Stack.Screen name="ConfirmSend" component={SIZED.ConfirmSend} options={step} />
        <Stack.Screen name="SendPin" component={SendPin} />
        <Stack.Screen name="Sending" component={Sending} options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="History" component={SIZED.History} />
        <Stack.Screen name="TransactionDetail" component={TransactionDetail} />
        <Stack.Screen name="Settings" component={SIZED.Settings} />
        <Stack.Screen name="Devices" component={Devices} />
        <Stack.Screen name="VerifyIdentity" component={VerifyIdentity} />
        <Stack.Screen name="CloseAccount" component={CloseAccount} />
        <Stack.Screen name="Legal" component={Legal} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
