import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Contacts from 'expo-contacts/legacy';
import { normalizeRecipientPhone } from '../../utils/phone';
import { tidyContacts } from '../../utils/recipients';

// The phone's address book. permission is loading, granted, denied, unavailable or web.
export default function usePhoneContacts() {
  const [contacts, setContacts] = useState([]);
  const [permission, setPermission] = useState('loading');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadContacts = async () => {
      // a browser cannot read the address book; Chrome on Android gets a button instead
      if (Platform.OS === 'web') { setPermission('web'); setLoading(false); return; }
      try {
        const { granted } = await Contacts.requestPermissionsAsync();
        if (!mounted) return;
        setPermission(granted ? 'granted' : 'denied');
        if (!granted) return;
        const response = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.FirstName, Contacts.Fields.LastName, Contacts.Fields.PhoneNumbers],
          sort: Contacts.SortTypes.FirstName,
        });
        if (!mounted) return;
        const normalized = [];
        (response.data || []).forEach((entry, index) => {
          (entry.phoneNumbers || []).forEach((phone, phoneIndex) => {
            const raw = phone.number || phone.digits || '';
            const normalizedPhone = normalizeRecipientPhone(raw);
            if (!normalizedPhone) return;
            normalized.push({
              id: `${entry.id || index}-${phone.id || phoneIndex}`,
              name: entry.name || [entry.firstName, entry.lastName].filter(Boolean).join(' ') || 'Phone contact',
              phone: normalizedPhone,
            });
          });
        });
        setContacts(tidyContacts(normalized));
      } catch (_) {
        if (mounted) setPermission('unavailable');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadContacts();
    return () => { mounted = false; };
  }, []);

  return { contacts, setContacts, permission, loading };
}
