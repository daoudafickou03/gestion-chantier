import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { getOuvrier, archiveOuvrier } from '../../api/ouvriers';
import { listPaiesOuvrier } from '../../api/paie';
import StatusBadge from '../../components/ui/StatusBadge';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, getInitials, OUVRIER_FONCTION_LABELS } from '../../lib/utils';
import type { Ouvrier, Paie } from '../../lib/types';
import type { OuvriersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<OuvriersStackParamList, 'OuvrierDetail'>;
type Route = RouteProp<OuvriersStackParamList, 'OuvrierDetail'>;

export default function OuvrierDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { ouvrierId } = route.params;

  const [ouvrier, setOuvrier] = useState<Ouvrier | null>(null);
  const [paies, setPaies] = useState<(Paie & { chantierNom?: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      Promise.all([getOuvrier(ouvrierId), listPaiesOuvrier(ouvrierId)])
        .then(([ouvrierResult, paiesResult]) => {
          if (isActive) {
            setOuvrier(ouvrierResult);
            setPaies(paiesResult);
          }
        })
        .catch(() => {
          if (isActive) setErrorMessage('Impossible de charger cet ouvrier.');
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [ouvrierId])
  );

  function handleArchive() {
    Alert.alert(
      'Archiver cet ouvrier ?',
      "Il sera masqué des listes mais son historique restera conservé.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Archiver',
          style: 'destructive',
          onPress: async () => {
            await archiveOuvrier(ouvrierId);
            navigation.goBack();
          },
        },
      ]
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (errorMessage || !ouvrier) {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'Ouvrier introuvable.'}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {getInitials(ouvrier.nom, ouvrier.prenom)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>
            {ouvrier.nom} {ouvrier.prenom ?? ''}
          </Text>
        </View>
        <StatusBadge
          label={ouvrier.statut === 'ACTIF' ? 'Actif' : 'Inactif'}
          semantic={ouvrier.statut === 'ACTIF' ? 'success' : 'neutral'}
        />
        <Pressable
          onPress={() =>
            navigation.navigate('OuvrierForm', { ouvrierId: ouvrier.id })
          }
          hitSlop={12}
        >
          <Icon name="edit-2" size={18} color={colors.accent} />
        </Pressable>
      </View>

      <InfoRow icon="tool" label="Fonction" value={OUVRIER_FONCTION_LABELS[ouvrier.fonction]} />
      <InfoRow
        icon="dollar-sign"
        label="Tarif journalier"
        value={`${formatFCFA(ouvrier.tarifJournalier)} / jour`}
      />
      {ouvrier.telephone && (
        <InfoRow icon="phone" label="Téléphone" value={ouvrier.telephone} />
      )}

      <Pressable
        style={({ pressed }) => [
          styles.paieButton,
          pressed && styles.paieButtonPressed,
        ]}
        onPress={() => navigation.navigate('Paie', { ouvrierId: ouvrier.id })}
      >
        <Icon name="dollar-sign" size={16} color="#FFFFFF" />
        <Text style={styles.paieButtonText}>Calculer / verser une paie</Text>
      </Pressable>

      <View style={styles.sectionSpacer}>
        <Text style={styles.sectionTitle}>Historique des paies</Text>
        {paies.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Aucune paie versée pour l'instant.
            </Text>
          </View>
        ) : (
          paies.map((paie) => (
            <View key={paie.id} style={styles.paieCard}>
              <View style={styles.paieCardHeader}>
                <Text style={styles.paieCardChantier} numberOfLines={1}>
                  {paie.chantierNom ?? 'Chantier inconnu'}
                </Text>
                <Text style={styles.paieCardMontant}>
                  {formatFCFA(paie.montantNet)}
                </Text>
              </View>
              <Text style={styles.paieCardPeriode}>
                {paie.periodeDebut} → {paie.periodeFin} · {paie.joursTravailles} j
              </Text>
            </View>
          ))
        )}
      </View>

      <Pressable style={styles.archiveButton} onPress={handleArchive}>
        <Icon name="archive" size={16} color={colors.danger} />
        <Text style={styles.archiveButtonText}>Archiver cet ouvrier</Text>
      </Pressable>
    </ScrollView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={16} color={colors.textSecondary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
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
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.accent,
    fontWeight: '500',
    fontSize: 15,
  },
  name: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  sectionSpacer: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  paieButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    marginTop: spacing.sm,
  },
  paieButtonPressed: {
    opacity: 0.85,
  },
  paieButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  paieCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  paieCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  paieCardChantier: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  paieCardMontant: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.success,
  },
  paieCardPeriode: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  archiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    marginTop: spacing.xl,
  },
  archiveButtonText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
});