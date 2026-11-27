/**
 * GameButton.tsx
 * The app's reusable button with a springy press animation.
 * variant: primary (mint), secondary (outlined), danger (coral), ghost (text only).
 */
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}

export default function GameButton({ title, onPress, variant = 'primary', disabled, style, small }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[animated, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => (scale.value = withSpring(0.94))}
        onPressOut={() => (scale.value = withSpring(1))}
        accessibilityRole="button"
        style={[styles.base, small && styles.small, styles[variant], disabled && styles.disabled]}
      >
        <Text style={[styles.text, small && styles.smallText, variant === 'primary' || variant === 'danger' ? styles.darkText : null]}>
          {title}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { paddingVertical: 14, paddingHorizontal: 22, borderRadius: radius.md, alignItems: 'center' },
  small: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.sm + 2 },
  primary: { backgroundColor: colors.mint },
  secondary: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.border },
  danger: { backgroundColor: colors.coral },
  ghost: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.4 },
  text: { color: colors.text, fontWeight: '800', fontSize: 16 },
  smallText: { fontSize: 14 },
  darkText: { color: colors.bgDeep },
});
