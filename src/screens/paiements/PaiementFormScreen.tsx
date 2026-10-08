import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { getPaiement, createPaiement, updatePaiement } from '../../api/paiements';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import {
  formatFCFA,
  PAIEMENT_TYPE_LABELS,
  PAIEMENT_MODE_LABELS,
  today,
} from '../../lib/utils';
import type { PaiementType, PaiementMode } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'PaiementForm'>;
type Route = RouteProp<ChantiersStackParamList, 'PaiementForm'>;

const TYPES = Object.keys(PAIEMENT_TYPE_LABELS) as PaiementType[];
const MODES = Object.keys(PAIEMENT_MODE_LABELS) as PaiementMode[];

export default function PaiementFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId, paiementId } = route.params;
  const isEditing = Boolean(paiementId);

  const [montant, setMontant] = useState('');
  const [type, setType] = useState<PaiementType>('AVANCE');
  const [mode, setMode] = useState<PaiementMode>('ESPECES');
  const [date, setDate] = useState(today());
  const [motif, setMotif] = useState('');
  const [reference, setReference] = useState('');
  const [commentaire, setCommentaire] = useState('');

  const [isLoadingPaiement, setIsLoadingPaiement] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!paiementId) return;
    getPaiement(paiementId)
      .then((paiement) => {
        setMontant(String(paiement.montant));
        setType(paiement.type);
        setMode(paiement.mode);
        setDate(paiement.date);
        setMotif(paiement.motif ?? '');
        setReference(paiement.reference ?? '');
        setCommentaire(paiement.commentaire ?? '');
      })
      .catch(() => setErrorMessage('Impossible de charger ce paiement.'))
      .finally(() => setIsLoadingPaiement(false));
  }, [paiementId]);

  async function handleSubmit() {
    setErrorMessage(null);

    const montantNum = Number(montant.replace(/[^0-9]/g, ''));
    if (!montantNum || montantNum <= 0) {
      setErrorMessage('Indique un montant valide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const input = {
        montant: montantNum,
        type,
        mode,
        date,
        motif: motif.trim() || undefined,
        reference: reference.trim() || undefined,
        commentaire: commentaire.trim() || undefined,
      };

      if (isEditing && paiementId) {
        await updatePaiement(paiementId, input);
      } else {
        await createPaiement({ ...input, chantierId });
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('ChantierDetail', { chantierId, initialTab: 'Paiements' });
      }
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer ce paiement. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingPaiement) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            navigation.canGoBack()
              ? navigation.goBack()
              : navigation.navigate('ChantierDetail', { chantierId, initialTab: 'Paiements' })
          }
          hitSlop={12}
        >
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>
          {isEditing ? 'Modifier le paiement' : 'Nouveau paiement'}
        </Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Montant (FCFA) *</Text>
        <TextInput
          style={styles.input}
          value={montant}
          onChangeText={setMontant}
          keyboardType="number-pad"
          placeholderTextColor={colors.textMuted}
        />
        {Boolean(montant) && !isNaN(Number(montant.replace(/[^0-9]/g, ''))) && (
          <Text style={styles.montantPreview}>
            {formatFCFA(Number(montant.replace(/[^0-9]/g, '')))}
          </Text>
        )}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Type</Text>
        <View style={styles.chipRow}>
          {TYPES.map((option) => {
            const isActive = type === option;
            return (
              <Pressable
                key={option}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setType(option)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {PAIEMENT_TYPE_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Mode</Text>
        <View style={styles.chipRow}>
          {MODES.map((option) => {
            const isActive = mode === option;
            return (
              <Pressable
                key={option}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setMode(option)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {PAIEMENT_MODE_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field label="Date" value={date} onChangeText={setDate} placeholder="AAAA-MM-JJ" />
      <Field label="Motif" value={motif} onChangeText={setMotif} />
      <Field label="Référence" value={reference} onChangeText={setReference} />
      <Field
        label="Commentaire"
        value={commentaire}
        onChangeText={setCommentaire}
        multiline
      />

      {errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          pressed && styles.submitButtonPressed,
          isSubmitting && styles.submitButtonDisabled,
        ]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitButtonText}>
            {isEditing ? 'Enregistrer les modifications' : 'Enregistrer le paiement'}
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
};

function Field({ label, value, onChangeText, placeholder, multiline = false }: FieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  fieldGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  inputMultiline: {
    minHeight: 80,
    paddingTop: spacing.sm,
    textAlignVertical: 'top',
  },
  montantPreview: {
    fontSize: 13,
    color: colors.success,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
  submitButton: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  submitButtonPressed: {
    opacity: 0.85,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
});