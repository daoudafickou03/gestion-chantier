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
import { getClient, createClient, updateClient } from '../../api/clients';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import type { ClientsStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ClientsStackParamList, 'ClientForm'>;
type Route = RouteProp<ClientsStackParamList, 'ClientForm'>;

export default function ClientFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const clientId = route.params?.clientId;
  const isEditing = Boolean(clientId);

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [adresse, setAdresse] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoadingClient, setIsLoadingClient] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId) return;

    getClient(clientId)
      .then((client) => {
        setNom(client.nom);
        setPrenom(client.prenom ?? '');
        setTelephone(client.telephone);
        setWhatsapp(client.whatsapp ?? '');
        setAdresse(client.adresse ?? '');
        setNotes(client.notes ?? '');
      })
      .catch(() => {
        setErrorMessage("Impossible de charger ce client.");
      })
      .finally(() => setIsLoadingClient(false));
  }, [clientId]);

  async function handleSubmit() {
    setErrorMessage(null);

    if (!nom.trim() || !telephone.trim()) {
      setErrorMessage('Le nom et le téléphone sont obligatoires.');
      return;
    }

    setIsSubmitting(true);
    try {
      const input = {
        nom: nom.trim(),
        prenom: prenom.trim() || undefined,
        telephone: telephone.trim(),
        whatsapp: whatsapp.trim() || undefined,
        adresse: adresse.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      if (isEditing && clientId) {
        await updateClient(clientId, input);
      } else {
        await createClient(input);
      }
      navigation.goBack();
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer ce client. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingClient) {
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
          {isEditing ? 'Modifier le client' : 'Nouveau client'}
        </Text>
      </View>

      <Field label="Nom *" value={nom} onChangeText={setNom} />
      <Field label="Prénom" value={prenom} onChangeText={setPrenom} />
      <Field
        label="Téléphone *"
        value={telephone}
        onChangeText={setTelephone}
        keyboardType="phone-pad"
      />
      <Field
        label="WhatsApp"
        value={whatsapp}
        onChangeText={setWhatsapp}
        keyboardType="phone-pad"
        placeholder="Si différent du téléphone"
      />
      <Field label="Adresse" value={adresse} onChangeText={setAdresse} />
      <Field
        label="Notes"
        value={notes}
        onChangeText={setNotes}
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
            {isEditing ? 'Enregistrer les modifications' : 'Ajouter le client'}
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
  keyboardType?: 'default' | 'phone-pad';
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