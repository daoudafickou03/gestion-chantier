import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useEtapes } from '../../../hooks/useEtapes';
import { updateEtape } from '../../../api/etapes';
import StatusBadge from '../../../components/ui/StatusBadge';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import { formatFCFA, getEtapeStatutMeta } from '../../../lib/utils';
import type { EtapeStatut } from '../../../lib/types';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

const STATUT_OPTIONS: { label: string; value: EtapeStatut }[] = [
  { label: 'À faire', value: 'A_FAIRE' },
  { label: 'En cours', value: 'EN_COURS' },
  { label: 'Terminé', value: 'TERMINE' },
];

export default function TravauxTab({ chantierId }: { chantierId: string }) {
  const navigation = useNavigation<Nav>();
  const { etapes, isLoading, errorMessage, reload } = useEtapes(chantierId);

  // Recharge la liste à chaque retour sur l'onglet (après ajout/édition).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  function handleChangeStatut(etapeId: string, currentStatut: EtapeStatut) {
    Alert.alert(
      "Statut de l'étape",
      undefined,
      STATUT_OPTIONS.map((option) => ({
        text: option.label,
        onPress: async () => {
          await updateEtape(etapeId, { statut: option.value });
          reload();
        },
      })).concat([{ text: 'Annuler', style: 'cancel' } as any])
    );
  }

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
      {etapes.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucune étape pour ce chantier. Ajoute la première (fondation,
            dallage...).
          </Text>
        </View>
      ) : (
        etapes.map((etape) => {
          const meta = getEtapeStatutMeta(etape.statut);
          return (
            <View key={etape.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {etape.nom}
                </Text>
                <Pressable onPress={() => handleChangeStatut(etape.id, etape.statut)}>
                  <StatusBadge label={meta.label} semantic={meta.semantic} />
                </Pressable>
              </View>
              {etape.montantPrevu ? (
                <Text style={styles.cardMontant}>
                  {formatFCFA(etape.montantPrevu)}
                </Text>
              ) : null}
              {(etape.dateDebut || etape.dateFin) && (
                <Text style={styles.cardDates}>
                  {etape.dateDebut ?? '—'} → {etape.dateFin ?? '—'}
                </Text>
              )}
            </View>
          );
        })
      )}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={() => navigation.navigate('EtapeForm', { chantierId })}
      >
        <Icon name="plus" size={16} color={colors.textPrimary} />
        <Text style={styles.addButtonText}>Ajouter une étape</Text>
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
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardMontant: {
    fontSize: 13,
    color: colors.textPrimary,
  },
  cardDates: {
    fontSize: 12,
    color: colors.textSecondary,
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