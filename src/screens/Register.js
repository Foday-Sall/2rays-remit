// Registration: full name + USA phone number (+1 only — USA corridor).
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { TouchableOpacity } from 'react-native';
import WIcon from '../components/Icon';
import PhoneField from '../components/PhoneField';
import PrimaryButton from '../components/PrimaryButton';
import { USFlag } from '../components/Flags';
import { colors, fonts } from '../theme';

export default function Register() {
  const nav = useNavigation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const valid = name.trim().length >= 3 && phone.replace(/\D/g, '').length === 10;

  const next = () => {
    if (!valid) {
      Alert.alert('Check your details', 'Enter your full name and a 10-digit US mobile number.');
      return;
    }
    nav.navigate('Otp', {
      profile: { name: name.trim(), phone: '+1' + phone.replace(/\D/g, '') },
    });
  };

  return (
    <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
          <WIcon name="back" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.sub}>2Rays sends money from The Gambia to the USA, so your account is tied to a US mobile number.</Text>

        <View style={styles.fieldWrap}>
          <Text style={styles.label}>Full name</Text>
          <View style={styles.field}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Lamin Touray"
              placeholderTextColor={colors.grayBlue}
              value={name}
              onChangeText={setName}
              textContentType="name"
              accessibilityLabel="Full name"
            />
          </View>
        </View>

        <View style={styles.fieldWrap}>
          <PhoneField mode="boxed" value={phone} onChange={setPhone} />
        </View>

        <View style={styles.usaRow}>
          <USFlag size={20} />
          <Text style={styles.usaText}>USA numbers only — +1 corridor</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Continue" onPress={next} disabled={!valid} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 24, paddingTop: 18 },
  back: { alignSelf: 'flex-start', marginBottom: 8 },
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14.5, color: colors.grayBlue, lineHeight: 21, marginTop: 8, marginBottom: 22 },
  fieldWrap: { marginBottom: 20 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 8 },
  field: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4F2',
    borderRadius: 14,
    height: 56,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  input: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  usaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  usaText: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginLeft: 10 },
  footer: { padding: 24 },
});
