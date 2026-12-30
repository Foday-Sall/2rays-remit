import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Easing, FlatList, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import TransferIllustration from '../../components/brand/TransferIllustration';
import { RatePill, WalletArt, PayArt, SafeArt } from '../../components/brand/IntroSlides';
import { FadeIn, PressScale } from '../../components/ui/Motion';
import useResponsive from '../../hooks/useResponsive';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import Fit from '../../components/ui/Fit';
import { tap } from '../../utils/haptics';
import { useLivePricing } from '../../services/send/pricing';
import { colors, fonts } from '../../theme';

const SLIDE_MS = 4200;

function SendArt({ width }) {
  return (
    <View style={{ width }}>
      <TransferIllustration s={(v) => v * (width / 536)} />
      <RatePill />
    </View>
  );
}

const SLIDES = [
  { id: 'send', Art: SendArt, title: 'SEND MONEY HOME TO THE GAMBIA', text: 'From the USA to the people who matter, in minutes.' },
  { id: 'wallet', Art: WalletArt, title: 'STRAIGHT TO THEIR WALLET', text: 'Wave, Afrimoney, QMoney, APS Wallet, Yonna, a bank or cash pickup.' },
  { id: 'pay', Art: PayArt, title: 'PAY YOUR WAY', text: 'Card, Apple Pay or Google Pay. No balance to top up.' },
  { id: 'safe', Art: SafeArt, title: 'SAFE BY DESIGN', text: 'Built so only you can move your money.' },
];

export default function Welcome() {
  const nav = useNavigation();
  const { width, height, ui } = useResponsive();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { compactSheet } = useScene();
  const [cameFrom, setCameFrom] = useState('compact');
  const list = useRef(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  // a browser does not stretch list items to the list's height, which the art is sized from
  const [listHeight, setListHeight] = useState(0);
  useLivePricing(); // the first slide shows today's rate

  // coming back from sign-in, the scene folds up from where that screen left it
  useEffect(() => {
    if (!focused) setCameFrom('open');
  }, [focused]);

  const start = () => {
    tap();
    nav.navigate('Register');
  };

  const goTo = (next) => {
    const target = (next + SLIDES.length) % SLIDES.length;
    list.current?.scrollToIndex({ index: target, animated: true });
    setIndex(target);
    setRound((r) => r + 1);
  };

  useEffect(() => {
    if (!focused) return undefined;
    progress.setValue(0);
    const run = Animated.timing(progress, { toValue: 1, duration: SLIDE_MS, easing: Easing.linear, useNativeDriver: true });
    run.start(({ finished }) => finished && goTo(index + 1));
    return () => run.stop();
  }, [index, round, focused]);

  const onSwipeEnd = (e) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) {
      setIndex(next);
      setRound((r) => r + 1);
    }
  };

  const art = Math.min(width - 48, 360);
  const titleSize = Math.min(Math.max(Math.min(width * 0.082, height * 0.045), 24), 54);
  const textSize = { fontSize: 16 * ui, lineHeight: 23 * ui, maxWidth: 340 * ui };

  const renderSlide = ({ item, index: i }) => (
    <View style={[styles.slide, { width }, Platform.OS === 'web' && { height: listHeight }]}>
      <Fit width={art}>
        {i === index ? <item.Art key={round} width={art} /> : null}
      </Fit>
      {i === index ? (
        <FadeIn key={`t${round}`} delay={120} style={styles.copy}>
          <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.02 }]}>{item.title}</Text>
          <Text style={[styles.text, textSize]}>{item.text}</Text>
        </FadeIn>
      ) : null}
    </View>
  );

  return (
    <View style={styles.wrap}>
      {focused ? <StatusBar style="light" /> : null}
      <BrandScene from={cameFrom} to="compact" play={focused} />
      <View style={{ height: compactSheet }}>
        <View style={[styles.bars, { paddingTop: insets.top + 8 }]}>
          {SLIDES.map((slide, i) => (
            <View key={slide.id} style={styles.track}>
              <Animated.View
                style={[styles.fill, { opacity: i > index ? 0 : 1, transform: [{ scaleX: i < index ? 1 : i > index ? 0 : progress }] }]}
              />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.grow} onLayout={(e) => setListHeight(e.nativeEvent.layout.height)}>
        <FlatList
          ref={list}
          data={SLIDES}
          extraData={`${index}-${round}-${listHeight}`}
          keyExtractor={(slide) => slide.id}
          renderItem={renderSlide}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onSwipeEnd}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        />
        <Pressable style={[styles.tapZone, styles.tapLeft]} onPress={() => goTo(index - 1)} accessibilityRole="button" accessibilityLabel="Previous slide" />
        <Pressable style={[styles.tapZone, styles.tapRight]} onPress={() => goTo(index + 1)} accessibilityRole="button" accessibilityLabel="Next slide" />
      </View>
      <FadeIn delay={260} style={[styles.footer, { maxWidth: 480 * ui, paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
        <PressScale onPress={start} accessibilityLabel="Get started" style={[styles.button, { height: 58 * ui, borderRadius: 29 * ui }]}>
          <LinearGradient colors={['#2F6BFF', colors.blue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.shine, { borderRadius: 29 * ui }]}>
            <Text style={[styles.buttonText, { fontSize: 18 * ui }]}>Get started</Text>
          </LinearGradient>
        </PressScale>
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white },
  grow: { flex: 1 },
  bars: { flexDirection: 'row', gap: 6, paddingHorizontal: 24, width: '100%', maxWidth: 720, alignSelf: 'center' },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden' },
  fill: { flex: 1, backgroundColor: colors.white, transformOrigin: 'left center' },
  slide: { paddingTop: 4, paddingBottom: 8 },
  copy: { paddingHorizontal: 28, paddingTop: 14, alignItems: 'center' },
  title: { fontFamily: fonts.black, color: colors.ink, textAlign: 'center', letterSpacing: -0.5 },
  text: { marginTop: 12, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray, textAlign: 'center', maxWidth: 340 },
  tapZone: { position: 'absolute', top: 0, bottom: 0, width: '22%' },
  tapLeft: { left: 0 },
  tapRight: { right: 0 },
  footer: { paddingHorizontal: 24, paddingTop: 8, width: '100%', alignSelf: 'center' },
  button: { height: 58, borderRadius: 29, shadowColor: colors.blue, shadowOpacity: 0.32, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6, backgroundColor: colors.blue },
  shine: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.bold, fontSize: 18, color: colors.white },
});
