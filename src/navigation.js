// Root stack (auth + modals) with a bottom-tab main area:
// Home · Send · History · Profile — styled like the reference (white bar,
// brand-blue active state, GT Walsheim labels).
import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import WIcon from './components/Icon';

import Splash from './screens/Splash';
import Welcome from './screens/Welcome';
import Register from './screens/Register';
import Otp from './screens/Otp';
import { CreatePin, ConfirmPin, Unlock } from './screens/PinScreens';
import Dashboard from './screens/Dashboard';
import SendMoney from './screens/SendMoney';
import Amount from './screens/Amount';
import ConfirmSend from './screens/ConfirmSend';
import Sending from './screens/Sending';
import TopUp from './screens/TopUp';
import Bank from './screens/Bank';
import Wallets from './screens/Wallets';
import History from './screens/History';
import Profile from './screens/Profile';

import { colors, fonts } from './theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TABS = [
  { name: 'Home', component: Dashboard, icon: 'home', label: 'Home' },
  { name: 'SendMoney', component: SendMoney, icon: 'airplane', label: 'Send' },
  { name: 'History', component: History, icon: 'clock', label: 'History' },
  { name: 'Profile', component: Profile, icon: 'person', label: 'Profile' },
];

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.grayBlue,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: colors.hairline,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11 },
        tabBarIcon: ({ color, size }) => {
          const tab = TABS.find((t) => t.name === route.name);
          return <WIcon name={tab ? tab.icon : 'home'} size={22} color={color} />;
        },
      })}
    >
      {TABS.map((t) => (
        <Tab.Screen key={t.name} name={t.name} component={t.component} options={{ tabBarLabel: t.label }} />
      ))}
    </Tab.Navigator>
  );
}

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
        <Stack.Screen name="CreatePin" component={CreatePin} />
        <Stack.Screen name="ConfirmPin" component={ConfirmPin} />
        <Stack.Screen name="Unlock" component={Unlock} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Main" component={Tabs} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Amount" component={Amount} />
        <Stack.Screen name="ConfirmSend" component={ConfirmSend} />
        <Stack.Screen name="Sending" component={Sending} options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="TopUp" component={TopUp} />
        <Stack.Screen name="Wallets" component={Wallets} />
        <Stack.Screen name="Bank" component={Bank} />
        <Stack.Screen name="History" component={History} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
