import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, PressableProps } from 'react-native';
import { colors, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';

type Variant = 'primary' | 'secondary';

type Props = PressableProps & {
  label: string;
  variant?: Variant;
  isLoading?: boolean;
};

// Bouton unique pour toute l'app — garantit la cohérence visuelle
// (design system Phase 3 : un seul bouton principal par écran,
// hauteur tactile minimale de 48px).
export default function AppButton({
  label,
  variant = 'primary',
  isLoading = false,
  disabled,
  style,
  ...rest
}: Props) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
        (disabled || isLoading) && styles.disabled,
        typeof style === 'function' ? undefined : style,
      ]}
      disabled={disabled || isLoading}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.accent} />
      ) : (
        <Text style={isPrimary ? styles.primaryText : styles.secondaryText}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primary: {
    backgroundColor: colors.accent,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  secondaryText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
});
