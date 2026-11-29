/**
 * index.tsx — Home screen
 * Enter your name, choose how many computer opponents (1–5), then start.
 * Also links to the score History screen and shows a compact card-power legend.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameButton from '../components/GameButton';
import PlayingCard from '../components/PlayingCard';
import { Card } from '../game/types';
import { colors, radius, seatColors } from '../theme';

const NAME_KEY = 'cardrush502:name';
const MAX_NAME = 14;

const heroCards: Card[] = [
  { id: 'JS', suit: 'S', rank: 'J' },
  { id: '7H', suit: 'H', rank: '7' },
  { id: 'AS', suit: 'S', rank: 'A' },
];

const legend = [
  { card: '2', text: 'Next player draws 2 — 2s stack' },
  { card: 'A♠', text: 'Next draws 5 — pass it with any Ace' },
  { card: '8', text: 'Skips the next player' },
  { card: 'J', text: 'Wild — you choose the suit' },
  { card: '7♥', text: 'Wild — wins the round instantly' },
];

/** One hero card that fans out and gently bobs (Reanimated). */
function HeroCard({ card, index }: { card: Card; index: number }) {
  const rotate = useSharedValue(0);
  const bob = useSharedValue(0);
  useEffect(() => {
    rotate.value = withDelay(200 + index * 120, withSpring((index - 1) * 16, { damping: 10 }));
    bob.value = withDelay(1000 + index * 200, withRepeat(withSequence(withTiming(-6, { duration: 900 }), withTiming(0, { duration: 900 })), -1));
  }, [index, rotate, bob]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (index - 1) * 46 }, { translateY: bob.value + Math.abs(index - 1) * 10 }, { rotate: `${rotate.value}deg` }],
  }));
  return (
    <Animated.View style={[styles.heroCard, style]}>
      <PlayingCard card={card} size="lg" animateIn={false} />
    </Animated.View>
  );
}

export default function HomeScreen() {
  const [name, setName] = useState('');
  const [bots, setBots] = useState(3);

  // Remember the last name used on this phone.
  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY)
      .then(v => v && setName(v))
      .catch(() => {});
  }, []);

  const start = () => {
    const clean = name.trim().slice(0, MAX_NAME) || 'You';
    AsyncStorage.setItem(NAME_KEY, clean).catch(() => {});
    router.push({ pathname: '/game', params: { name: clean, bots: String(bots) } });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            {heroCards.map((c, i) => (
              <HeroCard key={c.id} card={c} index={i} />
            ))}
          </View>

          <Animated.View entering={FadeInDown.delay(150)}>
            <Text style={styles.title}>
              CARD RUSH <Text style={{ color: colors.mint }}>502</Text>
            </Text>
            <Text style={styles.tagline}>Empty your hand. Dodge the penalties. Stay under 502.</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(250)} style={styles.panel}>
            <Text style={styles.label}>YOUR NAME</Text>
            <TextInput
              value={name}
              onChangeText={t => setName(t.slice(0, MAX_NAME))}
              placeholder="Enter your name"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={MAX_NAME}
              returnKeyType="done"
            />

            <Text style={[styles.label, { marginTop: 18 }]}>COMPUTER OPPONENTS</Text>
            <View style={styles.chips}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable
                  key={n}
                  onPress={() => setBots(n)}
                  style={[styles.chip, bots === n && { backgroundColor: seatColors[n], borderColor: seatColors[n] }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: bots === n }}
                >
                  <Text style={[styles.chipText, bots === n && { color: colors.bgDeep }]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>{bots + 1} players at the table · 7 cards each</Text>

            <GameButton title="Start game" onPress={start} style={{ marginTop: 20 }} />
            <GameButton title="Score history" variant="secondary" onPress={() => router.push('/history')} style={{ marginTop: 10 }} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(350)} style={styles.panel}>
            <Text style={styles.label}>CARD POWERS</Text>
            {legend.map(l => (
              <View key={l.card} style={styles.legendRow}>
                <View style={styles.legendCard}>
                  <Text style={styles.legendCardText}>{l.card}</Text>
                </View>
                <Text style={styles.legendText}>{l.text}</Text>
              </View>
            ))}
            <Text style={styles.hint}>Match the top card by suit or rank, or draw one. Leftover cards cost points — reach 502 and you're out.</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 40, gap: 18, maxWidth: 520, width: '100%', alignSelf: 'center' },
  hero: { height: 170, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  heroCard: { position: 'absolute' },
  title: { color: colors.text, fontSize: 34, fontWeight: '900', textAlign: 'center', letterSpacing: 1 },
  tagline: { color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  panel: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.textMuted, fontWeight: '800', fontSize: 12, letterSpacing: 1.5, marginBottom: 8 },
  input: {
    backgroundColor: colors.bgDeep,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chips: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipText: { color: colors.text, fontWeight: '900', fontSize: 18 },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 },
  legendCard: { width: 38, height: 28, borderRadius: 6, backgroundColor: colors.cardFace, alignItems: 'center', justifyContent: 'center' },
  legendCardText: { color: colors.cardBlack, fontWeight: '900' },
  legendText: { color: colors.text, flex: 1 },
});
