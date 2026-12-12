import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import MetricCard from '../../components/ui/MetricCard';
import { colors, spacing, radius } from '../../lib/theme';
import { formatFCFA } from '../../lib/utils';
import type { AccueilStackParamList } from '../../navigation/types';
import { listDocumentsLibresSansChantier } from '../../api/documentsLibres';
import type { DocumentLibre } from '../../lib/types';

type Nav = NativeStackNavigationProp<AccueilStackParamList, 'Dashboard'>;

export default function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { stats, isLoading, errorMessage, reload } = useDashboardStats();
  const [documentsLibres, setDocumentsLibres] = useState<DocumentLibre[]>([]);
  const [documentsError, setDocumentsError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reload();
      let isActive = true;
      listDocumentsLibresSansChantier()
        .then((documents) => {
          if (isActive) {
            setDocumentsLibres(documents);
            setDocumentsError(null);
          }
        })
        .catch(() => {
          if (isActive) {
            setDocumentsError('Impossible de charger les documents libres.');
          }
        });
      return () => {
        isActive = false;
      };
    }, [reload])
  );

  function handleNouveauChantier() {
    // initial: false garantit que la liste des chantiers reste au fond de la
    // pile de l'onglet Chantiers (sinon le formulaire en devient le seul
    // écran, et des écrans "fantômes" refont surface plus tard).
    (navigation.getParent() as any)?.navigate('Chantiers', {
      screen: 'ChantierForm',
      params: {},
      initial: false,
    });
  }

  function handleNouveauDocumentLibre() {
    (navigation.getParent() as any)?.navigate('Chantiers', {
      screen: 'DocumentLibreEditor',
      params: { returnToDashboard: true },
      initial: false,
    });
  }

  function handleOuvrirDocumentLibre(documentId: string) {
    (navigation.getParent() as any)?.navigate('Chantiers', {
      screen: 'DocumentLibreEditor',
      params: { documentId, returnToDashboard: true },
      initial: false,
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Bonjour</Text>
      <Text style={styles.title}>Tableau de bord</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xl }} />
      ) : errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : (
        stats && (
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <MetricCard
                label="Chantiers actifs"
                value={String(stats.chantiersActifs)}
              />
              <MetricCard
                label="Reste à recevoir"
                value={formatFCFA(stats.resteARecevoirGlobal)}
              />
            </View>
            <View style={styles.gridRow}>
              <MetricCard
                label="Paiements reçus"
                value={formatFCFA(stats.totalPaiementsRecus)}
              />
              <MetricCard label="Dépenses" value={formatFCFA(stats.totalDepenses)} />
            </View>
          </View>
        )
      )}

      <Text style={styles.sectionTitle}>Actions rapides</Text>
      <View style={styles.actionsGrid}>
        <QuickAction
          icon="home"
          label="Nouveau chantier"
          onPress={handleNouveauChantier}
        />
        <QuickAction
          icon="file-plus"
          label="Ajouter dépense"
          onPress={() =>
            navigation.navigate('AccueilChantierPicker', { action: 'DEPENSE' })
          }
        />
        <QuickAction
          icon="dollar-sign"
          label="Ajouter paiement"
          onPress={() =>
            navigation.navigate('AccueilChantierPicker', { action: 'PAIEMENT' })
          }
        />
        <QuickAction
          icon="check-square"
          label="Faire un pointage"
          onPress={() =>
            navigation.navigate('AccueilChantierPicker', { action: 'POINTAGE' })
          }
        />
        <QuickAction
          icon="file-text"
          label="Nouveau document libre"
          onPress={handleNouveauDocumentLibre}
        />
      </View>

      <Text style={[styles.sectionTitle, styles.documentsTitle]}>
        Documents libres indépendants
      </Text>
      {documentsError ? (
        <Text style={styles.errorText}>{documentsError}</Text>
      ) : documentsLibres.length === 0 ? (
        <Text style={styles.emptyDocumentsText}>Aucun document enregistré.</Text>
      ) : (
        <View style={styles.documentsList}>
          {documentsLibres.map((document) => (
            <Pressable
              key={document.id}
              style={({ pressed }) => [
                styles.documentRow,
                pressed && styles.actionButtonPressed,
              ]}
              onPress={() => handleOuvrirDocumentLibre(document.id)}
            >
              <View style={styles.documentInfo}>
                <Text style={styles.documentName} numberOfLines={1}>
                  {document.nom}
                </Text>
                <Text style={styles.documentDate}>
                  Modifié le {document.dateModification.slice(0, 10)}
                </Text>
              </View>
              <Icon name="chevron-right" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.actionButton, pressed && styles.actionButtonPressed]}
      onPress={onPress}
    >
      <Icon name={icon} size={20} color={colors.textPrimary} />
      <Text style={styles.actionButtonText}>{label}</Text>
    </Pressable>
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
  greeting: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  title: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    marginTop: spacing.md,
  },
  grid: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  documentsTitle: {
    marginTop: spacing.lg,
  },
  emptyDocumentsText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  documentsList: {
    gap: spacing.xs,
  },
  documentRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  documentDate: {
    marginTop: 2,
    fontSize: 11,
    color: colors.textSecondary,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    width: '47%',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonPressed: {
    backgroundColor: colors.background,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textPrimary,
    textAlign: 'center',
  },
});