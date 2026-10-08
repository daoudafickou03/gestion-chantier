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
import { getDepense, createDepense, updateDepense } from '../../api/depenses';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, DEPENSE_CATEGORIE_LABELS, today } from '../../lib/utils';
import type { DepenseCategorie } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'DepenseForm'>;
type Route = RouteProp<ChantiersStackParamList, 'DepenseForm'>;

const CATEGORIES = Object.keys(DEPENSE_CATEGORIE_LABELS) as DepenseCategorie[];

export default function DepenseFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId, depenseId } = route.params;
  const isEditing = Boolean(depenseId);

  const [categorie, setCategorie] = useState<DepenseCategorie>('MATERIAUX');
  const [description, setDescription] = useState('');
  const [quantite, setQuantite] = useState('');
  const [prixUnitaire, setPrixUnitaire] = useState('');
  const [montantManuel, setMontantManuel] = useState('');
  const [date, setDate] = useState(today());
  const [fournisseur, setFournisseur] = useState('');
  const [commentaire, setCommentaire] = useState('');

  const [isLoadingDepense, setIsLoadingDepense] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!depenseId) return;
    getDepense(depenseId)
      .then((depense) => {
        setCategorie(depense.categorie);
        setDescription(depense.description);
        setQuantite(depense.quantite ? String(depense.quantite) : '');
        setPrixUnitaire(depense.prixUnitaire ? String(depense.prixUnitaire) : '');
        setMontantManuel(String(depense.montant));
        setDate(depense.date);
        setFournisseur(depense.fournisseur ?? '');
        setCommentaire(depense.commentaire ?? '');
      })
      .catch(() => setErrorMessage('Impossible de charger cette dépense.'))
      .finally(() => setIsLoadingDepense(false));
  }, [depenseId]);

  // Montant calculé automatiquement si quantité + prix unitaire sont
  // renseignés (règle métier EF-04), sinon saisi manuellement.
  const quantiteNum = Number(quantite.replace(',', '.'));
  const prixUnitaireNum = Number(prixUnitaire.replace(/[^0-9]/g, ''));
  const montantCalcule =
    quantite && prixUnitaire && !isNaN(quantiteNum) && !isNaN(prixUnitaireNum)
      ? quantiteNum * prixUnitaireNum
      : null;

  async function handleSubmit() {
    setErrorMessage(null);

    if (!description.trim()) {
      setErrorMessage('La description est obligatoire.');
      return;
    }

    const montantFinal =
      montantCalcule ?? Number(montantManuel.replace(/[^0-9]/g, ''));

    if (!montantFinal || montantFinal <= 0) {
      setErrorMessage(
        'Indique un montant valide (ou une quantité et un prix unitaire).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const input = {
        categorie,
        description: description.trim(),
        quantite: quantite ? quantiteNum : undefined,
        prixUnitaire: prixUnitaire ? prixUnitaireNum : undefined,
        montant: montantFinal,
        date,
        fournisseur: fournisseur.trim() || undefined,
        commentaire: commentaire.trim() || undefined,
      };

      if (isEditing && depenseId) {
        await updateDepense(depenseId, input);
      } else {
        await createDepense({ ...input, chantierId });
      }
      // Repli si cet écran a été atteint directement (raccourci Accueil)
      // sans ChantierDetail en dessous dans l'historique de cette pile.
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('ChantierDetail', { chantierId, initialTab: 'Dépenses' });
      }
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer cette dépense. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingDepense) {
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
              : navigation.navigate('ChantierDetail', { chantierId, initialTab: 'Dépenses' })
          }
          hitSlop={12}
        >
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>
          {isEditing ? 'Modifier la dépense' : 'Nouvelle dépense'}
        </Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Catégorie</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((option) => {
            const isActive = categorie === option;
            return (
              <Pressable
                key={option}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setCategorie(option)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {DEPENSE_CATEGORIE_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field
        label="Description *"
        value={description}
        onChangeText={setDescription}
        placeholder="Ex. Sacs de ciment"
      />

      <View style={styles.row}>
        <View style={[styles.fieldGroup, styles.rowField]}>
          <Text style={styles.label}>Quantité</Text>
          <TextInput
            style={styles.input}
            value={quantite}
            onChangeText={setQuantite}
            keyboardType="decimal-pad"
            placeholderTextColor={colors.textMuted}
          />
        </View>
        <View style={[styles.fieldGroup, styles.rowField]}>
          <Text style={styles.label}>Prix unitaire</Text>
          <TextInput
            style={styles.input}
            value={prixUnitaire}
            onChangeText={setPrixUnitaire}
            keyboardType="number-pad"
            placeholderTextColor={colors.textMuted}
          />
        </View>
      </View>

      {montantCalcule !== null ? (
        <View style={styles.montantBox}>
          <Text style={styles.montantLabel}>Montant calculé</Text>
          <Text style={styles.montantValue}>{formatFCFA(montantCalcule)}</Text>
        </View>
      ) : (
        <Field
          label="Montant (FCFA) *"
          value={montantManuel}
          onChangeText={setMontantManuel}
          keyboardType="number-pad"
          placeholder="Saisis un montant si pas de quantité/prix unitaire"
        />
      )}

      <Field
        label="Date"
        value={date}
        onChangeText={setDate}
        placeholder="AAAA-MM-JJ"
      />
      <Field
        label="Fournisseur"
        value={fournisseur}
        onChangeText={setFournisseur}
      />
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
            {isEditing ? 'Enregistrer les modifications' : 'Enregistrer la dépense'}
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
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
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
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowField: {
    flex: 1,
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
  montantBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.successLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  montantLabel: {
    fontSize: 13,
    color: colors.success,
  },
  montantValue: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.success,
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