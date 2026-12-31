import React, { createContext, useContext, useEffect } from 'react';
export const DemoNav = createContext({ navigate() {}, goBack() {} });
export const useNavigation = () => useContext(DemoNav);
export const useRoute = () => ({ params: { contact: { name: 'Awa Ceesay', phone: 'Wave wallet', provider: 'Wave' } } });
export const useFocusEffect = (effect) => useEffect(effect, [effect]);
export const useIsFocused = () => true;
