import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useChantiers } from '../../hooks/useChantiers';
import StatusBadge from '../../components/ui/StatusBadge';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, getChantierStatutMeta } from '../../lib/utils';
import type { ChantierStatut } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierList'>;

const FILTERS: { label: string; value: ChantierStatut | undefined }[] = [
  { label: 'Tous', value: undefined },
  { label: 'À venir', value: 'A_VENIR' },
  { label: 'En cours', value: 'EN_COURS' },
  { label: 'Suspendu', value: 'SUSPENDU' },
  { label: 'Terminé', value: 'TERMINE' },
];

export default function ChantierListScreen() {
  const navigation = useNavigation<Nav>();
  const [searchInput, setSearchInput] = useState('');
  const [statutFilter, setStatutFilter] = useState<ChantierStatut | undefined>(
    undefined
  );
  const { chantiers, isLoading, isRefreshing, errorMessage, refresh } =
    useChantiers(searchInput, statutFilter);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Chantiers</Text>
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un chantier"
            placeholderTextColor={colors.textMuted}
            value={searchInput}
            onChangeText={setSearchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {FILTERS.map((filter) => {
            const isActive = statutFilter === filter.value;
            return (
              <Pressable
                key={filter.label}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setStatutFilter(filter.value)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={chantiers}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refresh} />
          }
          contentContainerStyle={{ paddingBottom: spacing.md }}
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                Aucun chantier pour le moment. Crée ton premier chantier.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = getChantierStatutMeta(item.statut);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
                onPress={() =>
                  navigation.navigate('ChantierDetail', { chantierId: item.id })
                }
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.nom}
                  </Text>
                  <StatusBadge label={meta.label} semantic={meta.semantic} />
                </View>
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                  {item.clientNom ?? 'Client inconnu'}
                </Text>
                <Text style={styles.cardMontant}>
                  {formatFCFA(item.montantPrevu)}
                </Text>
              </Pressable>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
          ]}
          onPress={() => navigation.navigate('ChantierForm', {})}
        >
          <Icon name="plus" size={16} color={colors.textPrimary} />
          <Text style={styles.addButtonText}>Nouveau chantier</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: MIN_TOUCH_HEIGHT,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
  },
  filterRow: {
    flexGrow: 0,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  filterChipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 4,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  cardMontant: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  addButtonPressed: {
    backgroundColor: colors.background,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});