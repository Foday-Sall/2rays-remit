import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenHeader from '../../components/ui/ScreenHeader';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { PressScale } from '../../components/ui/Motion';
import Page from '../../components/ui/Page';
import WIcon from '../../components/ui/Icon';
import { kycStatus, sendKyc } from '../../services/account/kyc';
import { pickPhoto } from '../../services/account/pickPhoto';
import { colors, fonts } from '../../theme';

const DOCS = [['drivers_license', "Driver's license"], ['passport', 'Passport'], ['state_id', 'State ID']];

function PhotoBox({ label, hint, photo, onPress }) {
  return (
    <PressScale onPress={onPress} accessibilityLabel={photo ? `${label}. Tap to change` : undefined} style={[styles.box, photo && styles.filled]}>
      {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : <WIcon name="security" size={28} color={colors.blue} />}
      <Text style={styles.boxLabel}>{label}</Text>
      <Text style={styles.boxHint}>{photo ? 'Tap to change' : hint}</Text>
    </PressScale>
  );
}

function Notice({ title, text, onDone }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      <PrimaryButton label="Done" onPress={onDone} style={styles.send} />
    </View>
  );
}

export default function VerifyIdentity() {
  const nav = useNavigation();
  const [check, setCheck] = useState(null); // null while asking
  const [docType, setDocType] = useState('drivers_license');
  const [id, setId] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let on = true;
      kycStatus().then((now) => on && setCheck(now || { status: 'error' })).catch(() => on && setCheck({ status: 'error' }));
      return () => { on = false; };
    }, [])
  );

  const add = async (set, title, options) => {
    const photo = await pickPhoto(title, options).catch(() => null);
    if (photo) { set(photo); setError(''); }
  };

  const submit = async () => {
    if (busy) return;
    if (!id || !selfie) return setError('Add both photos first.');
    setBusy(true);
    setError('');
    const sent = await sendKyc(docType, id.base64, selfie.base64);
    setBusy(false);
    if (!sent.ok) return setError(sent.message);
    setId(null);
    setSelfie(null);
    setCheck({ status: 'pending' });
  };

  const status = check?.status;
  const done = () => nav.goBack();

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Verify your identity" />
        {!check ? <ActivityIndicator style={styles.wait} color={colors.blue} /> : null}
        {status === 'pending' ? <Notice title="We are checking your ID" text="A person reviews it. We will email you when it is done, and then you can send." onDone={done} /> : null}
        {status === 'approved' ? <Notice title="You are verified" text="Your ID was approved. There is nothing else to do." onDone={done} /> : null}
        {status === 'off' ? <Notice title="Nothing to do" text="You do not need to send an ID right now." onDone={done} /> : null}
        {status === 'error' ? <Notice title="Could not load" text="Check your connection, then open this page again." onDone={done} /> : null}
        {status === 'none' || status === 'rejected' ? (
          <View>
            <Text style={styles.text}>The law asks us to know who is sending money. You only do this once.</Text>
            {status === 'rejected' && check.reason ? <Text style={styles.error} accessibilityLiveRegion="polite">We could not approve it: {check.reason}</Text> : null}
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Kind of ID">
              {DOCS.map(([value, label]) => (
                <PressScale key={value} onPress={() => setDocType(value)} accessibilityLabel={label} accessibilityRole="radio" accessibilityState={{ checked: docType === value }} aria-checked={docType === value} style={[styles.chip, docType === value && styles.chipOn]}>
                  <Text style={[styles.chipText, docType === value && styles.chipTextOn]}>{label}</Text>
                </PressScale>
              ))}
            </View>
            <View style={styles.boxes}>
              <PhotoBox label="Photo of your ID" hint="All four corners, easy to read" photo={id} onPress={() => add(setId, 'Photo of your ID')} />
              <PhotoBox label="Photo of your face" hint="Face the camera in good light" photo={selfie} onPress={() => add(setSelfie, 'Photo of your face', { front: true })} />
            </View>
            {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
            <Text style={styles.agree}>By sending these, you agree that our staff may look at them to check who you are.</Text>
            <PrimaryButton label={busy ? 'Sending…' : 'Send for review'} onPress={submit} disabled={busy} style={styles.send} />
            <Text style={styles.privacy} accessibilityRole="link" onPress={() => nav.navigate('Legal', { doc: 'privacy' })}>How we use and protect your photos</Text>
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  wait: { marginTop: 48 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.gray, marginTop: 12 },
  error: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.error, marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  chip: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 99, backgroundColor: colors.white, borderWidth: 1, borderColor: 'transparent' },
  chipOn: { borderColor: colors.blue },
  chipText: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink },
  chipTextOn: { fontFamily: fonts.bold, color: colors.blue },
  boxes: { gap: 12, marginTop: 16 },
  box: { alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: 20, padding: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9D2EE' },
  filled: { borderStyle: 'solid', borderColor: colors.blue },
  preview: { width: '100%', height: 170, borderRadius: 12, resizeMode: 'cover' },
  boxLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  boxHint: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue },
  agree: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray, marginTop: 20 },
  send: { marginTop: 24 },
  privacy: { fontFamily: fonts.regular, fontSize: 14, color: colors.blue, textAlign: 'center', marginTop: 14, paddingVertical: 6 },
  notice: { alignItems: 'stretch', marginTop: 32 },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
});
