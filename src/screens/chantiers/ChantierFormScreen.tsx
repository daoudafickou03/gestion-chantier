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
import { getChantier, createChantier, updateChantier } from '../../api/chantiers';
import { getClient } from '../../api/clients';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA } from '../../lib/utils';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierForm'>;
type Route = RouteProp<ChantiersStackParamList, 'ChantierForm'>;

export default function ChantierFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const chantierId = route.params?.chantierId;
  const isEditing = Boolean(chantierId);

  // Le client vient soit du picker (route.params.clientId après sélection),
  // soit du chantier existant en mode édition. Une fois le chantier créé,
  // il est figé (règle métier D — client immuable) : le champ devient
  // non modifiable en édition.
  const [clientId, setClientId] = useState<string | undefined>(
    route.params?.clientId
  );
  const [clientLabel, setClientLabel] = useState<string>('');

  const [nom, setNom] = useState('');
  const [typeTravaux, setTypeTravaux] = useState('');
  const [montantPrevu, setMontantPrevu] = useState('');
  const [adresse, setAdresse] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFinPrevue, setDateFinPrevue] = useState('');
  const [description, setDescription] = useState('');

  const [isLoadingChantier, setIsLoadingChantier] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Charge le chantier existant (mode édition).
  useEffect(() => {
    if (!chantierId) return;

    getChantier(chantierId)
      .then((chantier) => {
        setClientId(chantier.clientId);
        setClientLabel(chantier.clientNom ?? '');
        setNom(chantier.nom);
        setTypeTravaux(chantier.typeTravaux ?? '');
        setMontantPrevu(String(chantier.montantPrevu));
        setAdresse(chantier.adresse ?? '');
        setDateDebut(chantier.dateDebut ?? '');
        setDateFinPrevue(chantier.dateFinPrevue ?? '');
        setDescription(chantier.description ?? '');
      })
      .catch(() => setErrorMessage('Impossible de charger ce chantier.'))
      .finally(() => setIsLoadingChantier(false));
  }, [chantierId]);

  // Récupère le nom du client choisi via le picker (mode création).
  useEffect(() => {
    if (isEditing || !route.params?.clientId) return;
    getClient(route.params.clientId).then((client) => {
      setClientId(client.id);
      setClientLabel(`${client.nom}${client.prenom ? ' ' + client.prenom : ''}`);
    });
  }, [route.params?.clientId, isEditing]);

  async function handleSubmit() {
    setErrorMessage(null);

    if (!clientId) {
      setErrorMessage('Choisis un client pour ce chantier.');
      return;
    }
    if (!nom.trim()) {
      setErrorMessage('Le nom du chantier est obligatoire.');
      return;
    }
    const montant = Number(montantPrevu.replace(/[^0-9]/g, ''));
    if (!montant || montant <= 0) {
      setErrorMessage('Indique un montant prévu valide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const commonInput = {
        nom: nom.trim(),
        typeTravaux: typeTravaux.trim() || undefined,
        montantPrevu: montant,
        adresse: adresse.trim() || undefined,
        dateDebut: dateDebut.trim() || undefined,
        dateFinPrevue: dateFinPrevue.trim() || undefined,
        description: description.trim() || undefined,
      };

      if (isEditing && chantierId) {
        await updateChantier(chantierId, commonInput);
      } else {
        await createChantier({ ...commonInput, clientId });
      }
      // navigation.goBack() ne fait rien si cet écran a été atteint
      // directement (ex. raccourci "Nouveau chantier" de l'Accueil, qui
      // saute droit au formulaire sans passer par la liste) : dans ce
      // cas il n'y a rien "en dessous" dans l'historique de cette pile.
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('ChantierList');
      }
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer ce chantier. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingChantier) {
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
              : navigation.navigate('ChantierList')
          }
          hitSlop={12}
        >
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>
          {isEditing ? 'Modifier le chantier' : 'Nouveau chantier'}
        </Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Client *</Text>
        {isEditing ? (
          // Client figé après création (règle métier) — non modifiable.
          <View style={[styles.input, styles.inputDisabled]}>
            <Text style={styles.disabledText}>{clientLabel}</Text>
          </View>
        ) : (
          <Pressable
            style={styles.input}
            onPress={() => navigation.navigate('ChantierClientPicker')}
          >
            <Text
              style={clientLabel ? styles.selectValue : styles.selectPlaceholder}
            >
              {clientLabel || 'Choisir un client'}
            </Text>
          </Pressable>
        )}
      </View>

      <Field label="Nom du chantier *" value={nom} onChangeText={setNom} />
      <Field
        label="Type de travaux"
        value={typeTravaux}
        onChangeText={setTypeTravaux}
        placeholder="Ex. Construction villa"
      />
      <Field
        label="Montant prévu (FCFA) *"
        value={montantPrevu}
        onChangeText={setMontantPrevu}
        keyboardType="number-pad"
      />
      {Boolean(montantPrevu) && !isNaN(Number(montantPrevu.replace(/[^0-9]/g, ''))) && (
        <Text style={styles.montantPreview}>
          {formatFCFA(Number(montantPrevu.replace(/[^0-9]/g, '')))}
        </Text>
      )}
      <Field label="Adresse" value={adresse} onChangeText={setAdresse} />
      <Field
        label="Date de début"
        value={dateDebut}
        onChangeText={setDateDebut}
        placeholder="AAAA-MM-JJ"
      />
      <Field
        label="Date de fin prévue"
        value={dateFinPrevue}
        onChangeText={setDateFinPrevue}
        placeholder="AAAA-MM-JJ"
      />
      <Field
        label="Description"
        value={description}
        onChangeText={setDescription}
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
            {isEditing ? 'Enregistrer les modifications' : 'Créer le chantier'}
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
    justifyContent: 'center',
  },
  inputDisabled: {
    backgroundColor: colors.border,
  },
  disabledText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  selectValue: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  selectPlaceholder: {
    fontSize: 16,
    color: colors.textMuted,
  },
  inputMultiline: {
    minHeight: 80,
    paddingTop: spacing.sm,
    textAlignVertical: 'top',
  },
  montantPreview: {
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