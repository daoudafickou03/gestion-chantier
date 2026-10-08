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
import { getEtape, createEtape, updateEtape } from '../../api/etapes';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'EtapeForm'>;
type Route = RouteProp<ChantiersStackParamList, 'EtapeForm'>;

export default function EtapeFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId, etapeId } = route.params;
  const isEditing = Boolean(etapeId);

  const [nom, setNom] = useState('');
  const [montantPrevu, setMontantPrevu] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [observations, setObservations] = useState('');

  const [isLoadingEtape, setIsLoadingEtape] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!etapeId) return;
    getEtape(etapeId)
      .then((etape) => {
        setNom(etape.nom);
        setMontantPrevu(etape.montantPrevu ? String(etape.montantPrevu) : '');
        setDateDebut(etape.dateDebut ?? '');
        setDateFin(etape.dateFin ?? '');
        setObservations(etape.observations ?? '');
      })
      .catch(() => setErrorMessage("Impossible de charger cette étape."))
      .finally(() => setIsLoadingEtape(false));
  }, [etapeId]);

  async function handleSubmit() {
    setErrorMessage(null);

    if (!nom.trim()) {
      setErrorMessage("Le nom de l'étape est obligatoire.");
      return;
    }

    setIsSubmitting(true);
    try {
      const montant = montantPrevu
        ? Number(montantPrevu.replace(/[^0-9]/g, ''))
        : undefined;

      const input = {
        nom: nom.trim(),
        montantPrevu: montant,
        dateDebut: dateDebut.trim() || undefined,
        dateFin: dateFin.trim() || undefined,
        observations: observations.trim() || undefined,
      };

      if (isEditing && etapeId) {
        await updateEtape(etapeId, input);
      } else {
        await createEtape({ ...input, chantierId });
      }
      navigation.goBack();
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer cette étape. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingEtape) {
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
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>
          {isEditing ? "Modifier l'étape" : 'Nouvelle étape'}
        </Text>
      </View>

      <Field
        label="Nom *"
        value={nom}
        onChangeText={setNom}
        placeholder="Ex. Fondation, Dallage, Élévation..."
      />
      <Field
        label="Montant prévu (FCFA)"
        value={montantPrevu}
        onChangeText={setMontantPrevu}
        keyboardType="number-pad"
      />
      <Field
        label="Date de début"
        value={dateDebut}
        onChangeText={setDateDebut}
        placeholder="AAAA-MM-JJ"
      />
      <Field
        label="Date de fin"
        value={dateFin}
        onChangeText={setDateFin}
        placeholder="AAAA-MM-JJ"
      />
      <Field
        label="Observations"
        value={observations}
        onChangeText={setObservations}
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
            {isEditing ? 'Enregistrer les modifications' : "Ajouter l'étape"}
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
  keyboardType?: 'default' | 'number-pad';
  placeholder?: string;
  multiline?: boolean;
};

function Field({
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  placeholder,
  multiline = false,
}: FieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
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