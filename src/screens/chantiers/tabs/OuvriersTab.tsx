import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { usePointageRapide } from '../../../hooks/usePointageRapide';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import { getInitials, OUVRIER_FONCTION_LABELS } from '../../../lib/utils';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

function formatDateAffichage(): string {
  const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const mois = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
  ];
  const now = new Date();
  return `${jours[now.getDay()]} ${now.getDate()} ${mois[now.getMonth()]} ${now.getFullYear()}`;
}

export default function OuvriersTab({ chantierId }: { chantierId: string }) {
  const navigation = useNavigation<Nav>();
  const {
    ouvriers,
    checkedIds,
    toggle,
    valider,
    hasChanges,
    isLoading,
    isSaving,
    errorMessage,
    reload,
  } = usePointageRapide(chantierId);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [validationSuccess, setValidationSuccess] = useState(false);

  // Recharge à chaque retour sur l'onglet (après ajout d'un ouvrier via
  // le picker, par exemple).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  async function handleValider() {
    setValidationError(null);
    setValidationSuccess(false);
    const result = await valider();
    if (result.error) {
      setValidationError(result.error);
    } else {
      setValidationSuccess(true);
    }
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
      <Text style={styles.sectionTitle}>Pointage du jour</Text>
      <View style={styles.dateRow}>
        <Icon name="calendar" size={15} color={colors.textSecondary} />
        <Text style={styles.dateText}>{formatDateAffichage()}</Text>
      </View>

      {ouvriers.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucun ouvrier affecté à ce chantier pour l'instant.
          </Text>
        </View>
      ) : (
        ouvriers.map((ouvrier) => {
          const isChecked = checkedIds.has(ouvrier.id);
          return (
            <Pressable
              key={ouvrier.id}
              style={[styles.ouvrierRow, isChecked && styles.ouvrierRowChecked]}
              onPress={() => toggle(ouvrier.id)}
            >
              <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                {isChecked && <Icon name="check" size={14} color="#FFFFFF" />}
              </View>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {getInitials(ouvrier.nom, ouvrier.prenom)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ouvrierNom}>
                  {ouvrier.nom}
                  {ouvrier.prenom ? ` ${ouvrier.prenom}` : ''}
                </Text>
                <Text style={styles.ouvrierFonction}>
                  {OUVRIER_FONCTION_LABELS[ouvrier.fonction]}
                </Text>
              </View>
            </Pressable>
          );
        })
      )}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={() =>
          navigation.navigate('ChantierOuvrierPicker', { chantierId })
        }
      >
        <Icon name="plus" size={16} color={colors.textPrimary} />
        <Text style={styles.addButtonText}>Ajouter un ouvrier au chantier</Text>
      </Pressable>

      {validationError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorBoxText}>{validationError}</Text>
        </View>
      )}
      {validationSuccess && !hasChanges && (
        <View style={styles.successBox}>
          <Text style={styles.successBoxText}>Pointage enregistré.</Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.validateButton,
          pressed && styles.validateButtonPressed,
          (!hasChanges || isSaving) && styles.validateButtonDisabled,
        ]}
        onPress={handleValider}
        disabled={!hasChanges || isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.validateButtonText}>
            Valider le pointage ({checkedIds.size})
          </Text>
        )}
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
  sectionTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  dateText: {
    fontSize: 13,
    color: colors.textSecondary,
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
  ouvrierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  ouvrierRowChecked: {
    backgroundColor: colors.successLight,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.accent,
    fontWeight: '500',
    fontSize: 13,
  },
  ouvrierNom: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  ouvrierFonction: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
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
    marginBottom: spacing.md,
  },
  addButtonPressed: {
    backgroundColor: colors.background,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorBoxText: {
    color: colors.danger,
    fontSize: 13,
  },
  successBox: {
    backgroundColor: colors.successLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  successBoxText: {
    color: colors.success,
    fontSize: 13,
  },
  validateButton: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validateButtonPressed: {
    opacity: 0.85,
  },
  validateButtonDisabled: {
    opacity: 0.5,
  },
  validateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
});