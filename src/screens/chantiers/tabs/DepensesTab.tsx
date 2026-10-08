import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useDepenses } from '../../../hooks/useDepenses';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import { formatFCFA, DEPENSE_CATEGORIE_LABELS } from '../../../lib/utils';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

export default function DepensesTab({ chantierId }: { chantierId: string }) {
  const navigation = useNavigation<Nav>();
  const { depenses, total, isLoading, errorMessage, reload } = useDepenses(chantierId);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorText}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <View>
      {depenses.length > 0 && (
        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total des dépenses</Text>
          <Text style={styles.totalValue}>{formatFCFA(total)}</Text>
        </View>
      )}

      {depenses.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucune dépense enregistrée pour ce chantier.
          </Text>
        </View>
      ) : (
        depenses.map((depense) => (
          <View key={depense.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardDescription} numberOfLines={1}>
                {depense.description}
              </Text>
              <Text style={styles.cardMontant}>{formatFCFA(depense.montant)}</Text>
            </View>
            <View style={styles.cardMetaRow}>
              <Text style={styles.cardMeta}>
                {DEPENSE_CATEGORIE_LABELS[depense.categorie]}
              </Text>
              <Text style={styles.cardMeta}>{depense.date}</Text>
            </View>
            {depense.fournisseur ? (
              <Text style={styles.cardFournisseur}>{depense.fournisseur}</Text>
            ) : null}
          </View>
        ))
      )}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={() => navigation.navigate('DepenseForm', { chantierId })}
      >
        <Icon name="plus" size={16} color={colors.textPrimary} />
        <Text style={styles.addButtonText}>Ajouter une dépense</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centerFill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  totalLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 4,
  },
  cardDescription: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardMontant: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  cardFournisseur: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginTop: spacing.sm,
  },
  addButtonPressed: {
    backgroundColor: colors.background,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});