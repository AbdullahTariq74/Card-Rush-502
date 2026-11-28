/**
 * ConfirmDialog.tsx
 * A small "Are you sure?" dialog (used for Restart and Leave game).
 * Built with Modal instead of Alert.alert so it looks the same on Android, iOS and web.
 */
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ visible, title, message, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={styles.box}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.row}>
            <GameButton title="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} small />
            <GameButton title={confirmLabel} variant="danger" onPress={onConfirm} style={{ flex: 1 }} small />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,6,20,0.75)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22, width: '100%', maxWidth: 340, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  message: { color: colors.textMuted, marginTop: 8, marginBottom: 18, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 10 },
});
