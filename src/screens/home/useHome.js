// What Home shows: the rate, the person's name and their newest transfers.
import React, { useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useStore } from '../../store';
import { fetchHistory } from '../../services/send/transfers';
import { useLivePricing, refreshPricing, timeLabel } from '../../services/send/pricing';

const HOME_TX_LIMIT = 20;

export default function useHome() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { pricing, updatedAt, status } = useLivePricing();
  const rateNote = status === 'cached' ? `Saved rate from ${timeLabel(updatedAt)}`
    : status === 'failed' ? 'Could not update the rate' : status === 'loading' && !updatedAt ? 'Updating rate...' : '';
  const [refreshing, setRefreshing] = React.useState(false);
  const loadHistory = useCallback(() => fetchHistory().then((txs) => txs && dispatch({ type: 'SERVER_TXS', txs })).catch(() => {}), [dispatch]);
  const onRefresh = () => { setRefreshing(true); Promise.all([refreshPricing(), loadHistory()]).finally(() => setRefreshing(false)); };

  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle('light');
      loadHistory();
      return () => StatusBar.setStyle('dark');
    }, [loadHistory])
  );

  return {
    recent: state.txs.slice(0, HOME_TX_LIMIT),
    firstName: (state.profile?.name || '').split(' ')[0],
    pricing,
    rateNote,
    refreshing,
    onRefresh,
    send: () => nav.navigate('SendMoney'),
  };
}
