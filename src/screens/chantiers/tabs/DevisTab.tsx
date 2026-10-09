import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { listDevisDuChantier, deleteDevis } from '../../../api/devis';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import type { Devis } from '../../../lib/types';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

type Props = { chantierId: string };

export default function DevisTab({ chantierId }: Props) {
  const navigation = useNavigation<Nav>();
  const [devisList, setDevisList] = useState<Devis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      listDevisDuChantier(chantierId)
        .then((rows) => {
          if (isActive) setDevisList(rows);
        })
        .catch((err) => {
          console.error('Erreur chargement devis:', err);
          if (isActive) setErrorMessage('Impossible de charger les devis.');
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [chantierId])
  );

  function handleDelete(devis: Devis) {
    Alert.alert(
      'Supprimer ce devis ?',
      `« ${devis.titre} » sera définitivement supprimé.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDevis(devis.id);
              setDevisList((prev) => prev.filter((d) => d.id !== devis.id));
            } catch (e) {
              Alert.alert('Erreur', 'La suppression a échoué.');
            }
          },
        },
      ]
    );
  }

  if (isLoading) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />;
  }

  if (errorMessage) {
    return <Text style={styles.errorText}>{errorMessage}</Text>;
  }

  return (
    <View>
      <Pressable
        style={styles.newButton}
        onPress={() => navigation.navigate('DevisForm', { chantierId })}
      >
        <Icon name="plus" size={18} color={colors.accent} />
        <Text style={styles.newButtonText}>Nouveau devis</Text>
      </Pressable>

      {devisList.length === 0 ? (
        <View style={styles.emptyBox}>
          <Icon name="file-text" size={28} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>Aucun devis pour ce chantier</Text>
          <Text style={styles.emptyText}>
            Créez votre premier devis (ferraillage, maçonnerie, peinture…).
          </Text>
        </View>
      ) : (
        devisList.map((devis) => (
          <Pressable
            key={devis.id}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={() => navigation.navigate('DevisDetail', { devisId: devis.id })}
            onLongPress={() => handleDelete(devis)}
          >
            <View style={styles.cardLeft}>
              <Icon name="file-text" size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {devis.titre}
              </Text>
              <Text style={styles.cardDate}>
                {new Date(devis.created_at).toLocaleDateString('fr-FR')}
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        ))
      )}

      {devisList.length > 0 && (
        <Text style={styles.hint}>Appui long sur un devis pour le supprimer.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderStyle: 'dashed',
    marginBottom: spacing.md,
  },
  newButtonText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '500',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardPressed: { opacity: 0.85 },
  cardLeft: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    gap: spacing.xs,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
  hint: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});