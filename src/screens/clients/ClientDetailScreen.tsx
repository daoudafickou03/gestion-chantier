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
import { getClient, archiveClient } from '../../api/clients';
import { listChantiersDuClient } from '../../api/chantiers';
import StatusBadge from '../../components/ui/StatusBadge';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { getInitials, formatFCFA, getChantierStatutMeta } from '../../lib/utils';
import type { Client, Chantier } from '../../lib/types';
import type { ClientsStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ClientsStackParamList, 'ClientDetail'>;
type Route = RouteProp<ClientsStackParamList, 'ClientDetail'>;

export default function ClientDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { clientId } = route.params;

  const [client, setClient] = useState<Client | null>(null);
  const [chantiers, setChantiers] = useState<Chantier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // useFocusEffect (pas useEffect) : recharge les données à chaque retour
  // sur cet écran, par exemple après une modification depuis le formulaire.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      Promise.all([getClient(clientId), listChantiersDuClient(clientId)])
        .then(([clientResult, chantiersResult]) => {
          if (isActive) {
            setClient(clientResult);
            setChantiers(chantiersResult);
          }
        })
        .catch(() => {
          if (isActive) setErrorMessage('Impossible de charger ce client.');
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [clientId])
  );

  // Navigation vers un autre onglet (Chantiers) : ClientDetailScreen est
  // enregistré dans la pile Clients, pas Chantiers. navigation.getParent()
  // remonte au Tab.Navigator pour naviguer vers l'écran d'un autre onglet
  // — cas normal en React Navigation, mais qui sort du typage strict de
  // ClientsStackParamList, d'où le cast ciblé ici uniquement.
  function handleOpenChantier(chantierId: string) {
    (navigation as any).getParent()?.navigate('Chantiers', {
      screen: 'ChantierDetail',
      params: { chantierId },
    });
  }

  function handleArchive() {
    Alert.alert(
      'Archiver ce client ?',
      "Le client sera masqué des listes mais son historique restera conservé.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Archiver',
          style: 'destructive',
          onPress: async () => {
            await archiveClient(clientId);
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

  if (errorMessage || !client) {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'Client introuvable.'}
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
            {getInitials(client.nom, client.prenom)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>
            {client.nom} {client.prenom ?? ''}
          </Text>
        </View>
        <Pressable
          onPress={() =>
            navigation.navigate('ClientForm', { clientId: client.id })
          }
          hitSlop={12}
        >
          <Icon name="edit-2" size={18} color={colors.accent} />
        </Pressable>
      </View>

      <InfoRow icon="phone" label="Téléphone" value={client.telephone} />
      {client.whatsapp && (
        <InfoRow icon="message-circle" label="WhatsApp" value={client.whatsapp} />
      )}
      {client.adresse && (
        <InfoRow icon="map-pin" label="Adresse" value={client.adresse} />
      )}
      {client.notes && <InfoRow icon="file-text" label="Notes" value={client.notes} />}

      <View style={styles.sectionSpacer}>
        <Text style={styles.sectionTitle}>Chantiers de ce client</Text>
        {chantiers.length === 0 ? (
          <View style={styles.emptyChantiersBox}>
            <Text style={styles.emptyChantiersText}>
              Aucun chantier pour ce client pour l'instant.
            </Text>
          </View>
        ) : (
          chantiers.map((chantier) => {
            const meta = getChantierStatutMeta(chantier.statut);
            return (
              <Pressable
                key={chantier.id}
                style={({ pressed }) => [
                  styles.chantierCard,
                  pressed && styles.chantierCardPressed,
                ]}
                onPress={() => handleOpenChantier(chantier.id)}
              >
                <View style={styles.chantierCardHeader}>
                  <Text style={styles.chantierCardNom} numberOfLines={1}>
                    {chantier.nom}
                  </Text>
                  <StatusBadge label={meta.label} semantic={meta.semantic} />
                </View>
                <Text style={styles.chantierCardMontant}>
                  {formatFCFA(chantier.montantPrevu)}
                </Text>
              </Pressable>
            );
          })
        )}
      </View>

      <Pressable style={styles.archiveButton} onPress={handleArchive}>
        <Icon name="archive" size={16} color={colors.danger} />
        <Text style={styles.archiveButtonText}>Archiver ce client</Text>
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
  emptyChantiersBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  emptyChantiersText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  chantierCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  chantierCardPressed: {
    opacity: 0.85,
  },
  chantierCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 4,
  },
  chantierCardNom: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  chantierCardMontant: {
    fontSize: 13,
    color: colors.textSecondary,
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