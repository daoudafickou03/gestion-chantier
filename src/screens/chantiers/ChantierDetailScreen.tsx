import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { getChantier, getChantierSolde, updateChantier } from '../../api/chantiers';
import StatusBadge from '../../components/ui/StatusBadge';
import ScreenPlaceholder from '../../components/ui/ScreenPlaceholder';
import DevisTab from './tabs/DevisTab';
import InfosTab from './tabs/InfosTab';
import TravauxTab from './tabs/TravauxTab';
import OuvriersTab from './tabs/OuvriersTab';
import DepensesTab from './tabs/DepensesTab';
import PaiementsTab from './tabs/PaiementsTab';
import DocumentsTab from './tabs/DocumentsTab';
import MediasTab from './tabs/MediasTab';
import { colors, spacing, radius } from '../../lib/theme';
import { formatFCFA, getChantierStatutMeta } from '../../lib/utils';
import type { Chantier, ChantierSolde, ChantierStatut } from '../../lib/types';
import type { ChantiersStackParamList, ChantierDetailTab } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;
type Route = RouteProp<ChantiersStackParamList, 'ChantierDetail'>;

const TABS = [
  'Devis',
  'Infos',
  'Travaux',
  'Dépenses',
  'Paiements',
  'Ouvriers',
  'Documents',
  'Médias',
] as const;
type Tab = ChantierDetailTab;

const STATUT_OPTIONS: { label: string; value: ChantierStatut }[] = [
  { label: 'À venir', value: 'A_VENIR' },
  { label: 'En cours', value: 'EN_COURS' },
  { label: 'Suspendu', value: 'SUSPENDU' },
  { label: 'Terminé', value: 'TERMINE' },
];

export default function ChantierDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId } = route.params;

  const [chantier, setChantier] = useState<
    (Chantier & { clientNom?: string }) | null
  >(null);
  const [solde, setSolde] = useState<ChantierSolde | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>(route.params.initialTab ?? 'Infos');

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      Promise.all([getChantier(chantierId), getChantierSolde(chantierId)])
        .then(([chantierResult, soldeResult]) => {
          if (isActive) {
            setChantier(chantierResult);
            setSolde(soldeResult);
          }
        })
        .catch((err) => {
          console.error('Erreur chargement chantier :', err?.message ?? err);
          if (isActive) setErrorMessage('Impossible de charger ce chantier.');
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [chantierId])
  );

  function handleChangeStatut() {
    if (!chantier) return;
    Alert.alert(
      'Changer le statut',
      undefined,
      STATUT_OPTIONS.map((option) => ({
        text: option.label,
        onPress: async () => {
          await updateChantier(chantierId, { statut: option.value });
          setChantier({ ...chantier, statut: option.value });
        },
      })).concat([{ text: 'Annuler', style: 'cancel' } as any])
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (errorMessage || !chantier) {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'Chantier introuvable.'}
        </Text>
      </View>
    );
  }

  const meta = getChantierStatutMeta(chantier.statut);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.chantierNom} numberOfLines={1}>
            {chantier.nom}
          </Text>
          <Text style={styles.clientNom} numberOfLines={1}>
            {chantier.clientNom ?? 'Client inconnu'}
          </Text>
        </View>
        <Pressable onPress={handleChangeStatut}>
          <StatusBadge label={meta.label} semantic={meta.semantic} />
        </Pressable>
        <Pressable
          onPress={() =>
            navigation.navigate('ChantierForm', { chantierId: chantier.id })
          }
          hitSlop={12}
        >
          <Icon name="edit-2" size={18} color={colors.accent} />
        </Pressable>
      </View>

      {solde && (
        <View style={styles.soldeRow}>
          <View style={styles.soldeCard}>
            <Text style={styles.soldeLabel}>Reste à recevoir</Text>
            <Text style={styles.soldeValue}>
              {formatFCFA(solde.resteARecevoir)}
            </Text>
          </View>
          <View style={styles.soldeCard}>
            <Text style={styles.soldeLabel}>Solde opérationnel</Text>
            <Text style={styles.soldeValue}>
              {formatFCFA(solde.soldeOperationnel)}
            </Text>
          </View>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabBar}
      >
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={styles.tabItem}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}
            >
              {tab}
            </Text>
            {activeTab === tab && <View style={styles.tabIndicator} />}
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView style={styles.tabContent} contentContainerStyle={{ padding: spacing.md }}>
        {activeTab === 'Infos' ? (
          <InfosTab chantier={chantier} />
        ) : activeTab === 'Devis' ? (
          <DevisTab chantierId={chantier.id} />
        ) :activeTab === 'Travaux' ? (
          <TravauxTab chantierId={chantier.id} />
        ) : activeTab === 'Dépenses' ? (
          <DepensesTab chantierId={chantier.id} />
        ) : activeTab === 'Paiements' ? (
          <PaiementsTab chantierId={chantier.id} />
        ) : activeTab === 'Documents' ? (
          <DocumentsTab chantierId={chantier.id} />
        ) : activeTab === 'Médias' ? (
          <MediasTab chantierId={chantier.id} />
        ) : activeTab === 'Ouvriers' ? (
          <OuvriersTab chantierId={chantier.id} />
        ) : (
          <ScreenPlaceholder title={activeTab} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    padding: spacing.md,
  },
  chantierNom: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  clientNom: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  soldeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  soldeCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.sm,
  },
  soldeLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  soldeValue: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  tabBar: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  tabItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  tabLabelActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  tabIndicator: {
    marginTop: 6,
    height: 2,
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: 1,
  },
  tabContent: {
    flex: 1,
  },
});