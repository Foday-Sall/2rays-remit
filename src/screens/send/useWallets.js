// Choosing a wallet or a bank, and the number the money goes to.
import { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { WALLETS, ANY_BANK } from '../../utils/providers';
import { tap } from '../../utils/haptics';
import { gambianLocalNumber, isValidGambianLocal } from '../../utils/phone';

export default function useWallets() {
  const nav = useNavigation();
  const route = useRoute();
  const contact = route.params?.contact || { name: 'New recipient', phone: '' };
  const [method, setMethod] = useState('');
  const [localNumber, setNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const wallet = WALLETS.find((item) => item.id === method) || null;
  // a bank send asks for the account number only
  const bank = method === 'bank' ? ANY_BANK : null;
  const numberOk = Boolean(wallet) && isValidGambianLocal(localNumber);

  useEffect(() => {
    setNumber(gambianLocalNumber(contact.phone));
  }, [contact.id, contact.phone]);

  const canContinue = wallet
    ? isValidGambianLocal(localNumber)
    : bank !== null && /^\d{6,20}$/.test(accountNumber.trim());

  const continueToAmount = () => {
    if (!canContinue) return;
    const recipient = wallet
      ? { ...contact, phone: `+220${localNumber.replace(/\D/g, '')}`, provider: wallet.name, country: 'The Gambia' }
      : { ...contact, phone: accountNumber.trim(), provider: bank.name, country: 'The Gambia', accountNumber: accountNumber.trim() };
    nav.navigate('Amount', { contact: recipient, wallet, bank });
  };

  const chooseMethod = (key) => {
    tap();
    setMethod((current) => current === key ? '' : key);
  };

  const setLocalNumber = (value) => setNumber(value.replace(/\D/g, '').slice(0, 9));
  const numberBad = (localNumber.length >= 9 || (localNumber.length >= 2 && !/^8[37]/.test(localNumber))) && !numberOk;

  return { contact, method, wallet, numberOk, numberBad, localNumber, setLocalNumber, accountNumber, setAccountNumber, canContinue, continueToAmount, chooseMethod };
}
