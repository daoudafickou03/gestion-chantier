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
import { getOuvrier, createOuvrier, updateOuvrier } from '../../api/ouvriers';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, OUVRIER_FONCTION_LABELS } from '../../lib/utils';
import type { OuvrierFonction } from '../../lib/types';
import type { OuvriersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<OuvriersStackParamList, 'OuvrierForm'>;
type Route = RouteProp<OuvriersStackParamList, 'OuvrierForm'>;

const FONCTIONS = Object.keys(OUVRIER_FONCTION_LABELS) as OuvrierFonction[];

export default function OuvrierFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const ouvrierId = route.params?.ouvrierId;
  const isEditing = Boolean(ouvrierId);

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [fonction, setFonction] = useState<OuvrierFonction>('MACON');
  const [tarifJournalier, setTarifJournalier] = useState('');
  const [statutActif, setStatutActif] = useState(true);

  const [isLoadingOuvrier, setIsLoadingOuvrier] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!ouvrierId) return;
    getOuvrier(ouvrierId)
      .then((ouvrier) => {
        setNom(ouvrier.nom);
        setPrenom(ouvrier.prenom ?? '');
        setTelephone(ouvrier.telephone ?? '');
        setFonction(ouvrier.fonction);
        setTarifJournalier(String(ouvrier.tarifJournalier));
        setStatutActif(ouvrier.statut === 'ACTIF');
      })
      .catch(() => setErrorMessage("Impossible de charger cet ouvrier."))
      .finally(() => setIsLoadingOuvrier(false));
  }, [ouvrierId]);

  async function handleSubmit() {
    setErrorMessage(null);

    if (!nom.trim()) {
      setErrorMessage('Le nom est obligatoire.');
      return;
    }
    const tarif = Number(tarifJournalier.replace(/[^0-9]/g, ''));
    if (!tarif || tarif <= 0) {
      setErrorMessage('Indique un tarif journalier valide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const input = {
        nom: nom.trim(),
        prenom: prenom.trim() || undefined,
        telephone: telephone.trim() || undefined,
        fonction,
        tarifJournalier: tarif,
        statut: (statutActif ? 'ACTIF' : 'INACTIF') as 'ACTIF' | 'INACTIF',
      };

      if (isEditing && ouvrierId) {
        await updateOuvrier(ouvrierId, input);
      } else {
        await createOuvrier(input);
      }
      navigation.goBack();
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer cet ouvrier. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingOuvrier) {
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
          {isEditing ? "Modifier l'ouvrier" : 'Nouvel ouvrier'}
        </Text>
      </View>

      <Field label="Nom *" value={nom} onChangeText={setNom} />
      <Field label="Prénom" value={prenom} onChangeText={setPrenom} />
      <Field
        label="Téléphone"
        value={telephone}
        onChangeText={setTelephone}
        keyboardType="phone-pad"
      />

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Fonction *</Text>
        <View style={styles.chipRow}>
          {FONCTIONS.map((option) => {
            const isActive = fonction === option;
            return (
              <Pressable
                key={option}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setFonction(option)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {OUVRIER_FONCTION_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field
        label="Tarif journalier (FCFA) *"
        value={tarifJournalier}
        onChangeText={setTarifJournalier}
        keyboardType="number-pad"
      />
      {Boolean(tarifJournalier) &&
        !isNaN(Number(tarifJournalier.replace(/[^0-9]/g, ''))) && (
          <Text style={styles.tarifPreview}>
            {formatFCFA(Number(tarifJournalier.replace(/[^0-9]/g, '')))} / jour
          </Text>
        )}

      {isEditing && (
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Statut</Text>
          <View style={styles.chipRow}>
            <Pressable
              style={[styles.chip, statutActif && styles.chipActive]}
              onPress={() => setStatutActif(true)}
            >
              <Text style={[styles.chipText, statutActif && styles.chipTextActive]}>
                Actif
              </Text>
            </Pressable>
            <Pressable
              style={[styles.chip, !statutActif && styles.chipActive]}
              onPress={() => setStatutActif(false)}
            >
              <Text style={[styles.chipText, !statutActif && styles.chipTextActive]}>
                Inactif
              </Text>
            </Pressable>
          </View>
        </View>
      )}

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
            {isEditing ? 'Enregistrer les modifications' : "Ajouter l'ouvrier"}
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
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
};

function Field({ label, value, onChangeText, keyboardType = 'default' }: FieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textMuted}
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
  tarifPreview: {
    fontSize: 13,
    color: colors.success,
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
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