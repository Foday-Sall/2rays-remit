import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Splash from './screens/Splash';
import Welcome from './screens/Welcome';
import Register from './screens/Register';
import Otp from './screens/Otp';
import EmailEntry from './screens/EmailEntry';
import EmailOtp from './screens/EmailOtp';
import { CreatePin, ConfirmPin, Unlock } from './screens/PinScreens';
import HomeScreen from './screens/HomeScreen';
import SendMoney from './screens/SendMoney';
import Amount from './screens/Amount';
import ConfirmSend from './screens/ConfirmSend';
import Sending from './screens/Sending';
import TopUp from './screens/TopUp';
import Bank from './screens/Bank';
import Wallets from './screens/Wallets';
import History from './screens/History';
import TransactionDetail from './screens/TransactionDetail';
import Settings from './screens/Profile';
import Devices from './screens/Devices';
import { colors } from './theme';

const Stack = createNativeStackNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    primary: colors.blue,
  },
};

export default function Nav() {
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="Splash" component={Splash} />
        <Stack.Screen name="Welcome" component={Welcome} options={{ animation: 'fade' }} />
        <Stack.Screen name="Register" component={Register} />
        <Stack.Screen name="Otp" component={Otp} />
        <Stack.Screen name="EmailEntry" component={EmailEntry} />
        <Stack.Screen name="EmailOtp" component={EmailOtp} />
        <Stack.Screen name="CreatePin" component={CreatePin} />
        <Stack.Screen name="ConfirmPin" component={ConfirmPin} />
        <Stack.Screen name="Unlock" component={Unlock} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Main" component={HomeScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="SendMoney" component={SendMoney} />
        <Stack.Screen name="Wallets" component={Wallets} />
        <Stack.Screen name="Amount" component={Amount} />
        <Stack.Screen name="ConfirmSend" component={ConfirmSend} />
        <Stack.Screen name="Sending" component={Sending} options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="TopUp" component={TopUp} />
        <Stack.Screen name="Bank" component={Bank} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="TransactionDetail" component={TransactionDetail} />
        <Stack.Screen name="Settings" component={Settings} />
        <Stack.Screen name="Devices" component={Devices} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
