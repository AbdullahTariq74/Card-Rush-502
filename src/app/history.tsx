/**
 * history.tsx — Score history screen (BONUS)
 * Loads past games from Firebase Firestore (or from the device if Firebase is not set up / offline)
 * and shows overall stats plus one card per game with every player's final score.
 */
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameButton from '../components/GameButton';
import { GameRecord, loadHistory, LoadResult } from '../services/history';
import { colors, radius } from '../theme';

function formatDate(ms: number) {
  const d = new Date(ms);
  return `${d.toLocaleDateString()} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function GameRow({ item, index }: { item: GameRecord; index: number }) {
  const ranked = [...item.players].sort((a, b) => a.total - b.total);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60)} style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.result, { backgroundColor: item.humanWon ? colors.mint : colors.coral }]}>
          <Text style={styles.resultText}>{item.humanWon ? 'WIN' : 'LOSS'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.winner}>🏆 {item.winnerName}</Text>
          <Text style={styles.meta}>
            {formatDate(item.playedAt)} · {item.rounds} round{item.rounds === 1 ? '' : 's'}
          </Text>
        </View>
      </View>
      <View style={styles.scores}>
        {ranked.map(p => (
          <View key={p.name} style={styles.scoreRow}>
            <Text style={[styles.scoreName, p.isHuman && { color: colors.mint }]} numberOfLines={1}>
              {p.name}
              {p.isHuman ? ' (you)' : ''}
            </Text>
            <Text style={styles.scoreOut}>{p.eliminatedInRound ? `out R${p.eliminatedInRound}` : ''}</Text>
            <Text style={styles.scoreValue}>{p.total}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const [data, setData] = useState<LoadResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await loadHistory());
    } catch (e) {
      setError('Could not load history. Pull down to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload every time the screen is opened.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const records = data?.records ?? [];
  const wins = records.filter(r => r.humanWon).length;
  const winRate = records.length ? Math.round((wins / records.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <GameButton title="‹ Back" variant="ghost" small onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={styles.title}>Score history</Text>
        <View style={{ width: 70 }} />
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{records.length}</Text>
          <Text style={styles.statLabel}>games</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.mint }]}>{wins}</Text>
          <Text style={styles.statLabel}>wins</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.amber }]}>{winRate}%</Text>
          <Text style={styles.statLabel}>win rate</Text>
        </View>
      </View>

      {data ? (
        <Text style={styles.source}>
          {data.source === 'cloud' ? '☁️ Synced from Firebase' : '📱 Stored on this device'}
          {data.warning ? `\n${data.warning}` : ''}
        </Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading && !data ? (
        <ActivityIndicator color={colors.mint} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={records}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => <GameRow item={item} index={index} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.mint} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🃏</Text>
              <Text style={styles.emptyText}>No finished games yet.{'\n'}Play a full game to see it here.</Text>
              <GameButton title="Play now" onPress={() => router.replace('/')} style={{ marginTop: 16 }} />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  stats: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 8 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  source: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 10 },
  error: { color: colors.coral, textAlign: 'center', marginTop: 8 },
  list: { padding: 16, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  result: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 6 },
  resultText: { color: colors.bgDeep, fontWeight: '900', fontSize: 12 },
  winner: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  scores: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, gap: 4 },
  scoreRow: { flexDirection: 'row', alignItems: 'center' },
  scoreName: { color: colors.text, flex: 1 },
  scoreOut: { color: colors.coral, fontSize: 11, marginRight: 10 },
  scoreValue: { color: colors.text, fontWeight: '800', minWidth: 40, textAlign: 'right' },
  empty: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 48 },
  emptyText: { color: colors.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
