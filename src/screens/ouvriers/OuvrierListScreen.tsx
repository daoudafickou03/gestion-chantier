import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useOuvriers } from '../../hooks/useOuvriers';
import StatusBadge from '../../components/ui/StatusBadge';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, getInitials, OUVRIER_FONCTION_LABELS } from '../../lib/utils';
import type { OuvriersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<OuvriersStackParamList, 'OuvrierList'>;

export default function OuvrierListScreen() {
  const navigation = useNavigation<Nav>();
  const [searchInput, setSearchInput] = useState('');
  const { ouvriers, isLoading, isRefreshing, errorMessage, refresh } =
    useOuvriers(searchInput);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ouvriers</Text>
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un ouvrier"
            placeholderTextColor={colors.textMuted}
            value={searchInput}
            onChangeText={setSearchInput}
          />
        </View>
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
          data={ouvriers}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refresh} />
          }
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                {searchInput
                  ? 'Aucun ouvrier ne correspond à ta recherche.'
                  : 'Aucun ouvrier pour le moment. Ajoute ton premier ouvrier.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() =>
                navigation.navigate('OuvrierDetail', { ouvrierId: item.id })
              }
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {getInitials(item.nom, item.prenom)}
                </Text>
              </View>
              <View style={styles.textBlock}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.nom}
                  {item.prenom ? ` ${item.prenom}` : ''}
                </Text>
                <Text style={styles.rowSubtitle} numberOfLines={1}>
                  {OUVRIER_FONCTION_LABELS[item.fonction]} —{' '}
                  {formatFCFA(item.tarifJournalier)} / jour
                </Text>
              </View>
              <StatusBadge
                label={item.statut === 'ACTIF' ? 'Actif' : 'Inactif'}
                semantic={item.statut === 'ACTIF' ? 'success' : 'neutral'}
              />
            </Pressable>
          )}
        />
      )}

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
          ]}
          onPress={() => navigation.navigate('OuvrierForm', {})}
        >
          <Icon name="plus" size={16} color={colors.textPrimary} />
          <Text style={styles.addButtonText}>Ajouter un ouvrier</Text>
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
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowPressed: {
    backgroundColor: colors.background,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.accent,
    fontWeight: '500',
    fontSize: 14,
  },
  textBlock: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  rowSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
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