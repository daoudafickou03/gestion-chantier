import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { usePaiements } from '../../../hooks/usePaiements';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import { formatFCFA, PAIEMENT_TYPE_LABELS, PAIEMENT_MODE_LABELS } from '../../../lib/utils';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

export default function PaiementsTab({ chantierId }: { chantierId: string }) {
  const navigation = useNavigation<Nav>();
  const { paiements, total, isLoading, errorMessage, reload } = usePaiements(chantierId);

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
      {paiements.length > 0 && (
        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total reçu</Text>
          <Text style={styles.totalValue}>{formatFCFA(total)}</Text>
        </View>
      )}

      {paiements.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucun paiement enregistré pour ce chantier.
          </Text>
        </View>
      ) : (
        paiements.map((paiement) => (
          <View key={paiement.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardType}>
                {PAIEMENT_TYPE_LABELS[paiement.type]}
              </Text>
              <Text style={styles.cardMontant}>{formatFCFA(paiement.montant)}</Text>
            </View>
            <View style={styles.cardMetaRow}>
              <Text style={styles.cardMeta}>
                {PAIEMENT_MODE_LABELS[paiement.mode]}
              </Text>
              <Text style={styles.cardMeta}>{paiement.date}</Text>
            </View>
            {paiement.motif ? (
              <Text style={styles.cardMotif}>{paiement.motif}</Text>
            ) : null}
          </View>
        ))
      )}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={() => navigation.navigate('PaiementForm', { chantierId })}
      >
        <Icon name="plus" size={16} color={colors.textPrimary} />
        <Text style={styles.addButtonText}>Ajouter un paiement</Text>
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
    backgroundColor: colors.successLight,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  totalLabel: {
    fontSize: 13,
    color: colors.success,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.success,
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
  cardType: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardMontant: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.success,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  cardMotif: {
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