import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { useOuvriers } from '../../hooks/useOuvriers';
import { listOuvriersDuChantier, affecterOuvrierAuChantier } from '../../api/chantierOuvriers';
import ListRow from '../../components/ui/ListRow';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { getInitials, OUVRIER_FONCTION_LABELS } from '../../lib/utils';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierOuvrierPicker'>;
type Route = RouteProp<ChantiersStackParamList, 'ChantierOuvrierPicker'>;

// Écran dédié, même patron que ChantierClientPickerScreen : réutilise
// useOuvriers déjà développé pour le module Ouvriers, en excluant ceux
// déjà affectés à ce chantier.
export default function ChantierOuvrierPickerScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId } = route.params;

  const [searchInput, setSearchInput] = useState('');
  const { ouvriers, isLoading } = useOuvriers(searchInput);
  const [alreadyAssignedIds, setAlreadyAssignedIds] = useState<Set<string>>(new Set());
  const [addingId, setAddingId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      listOuvriersDuChantier(chantierId).then((assigned) => {
        setAlreadyAssignedIds(new Set(assigned.map((o) => o.id)));
      });
    }, [chantierId])
  );

  const availableOuvriers = ouvriers.filter((o) => !alreadyAssignedIds.has(o.id));

  async function handleSelect(ouvrierId: string) {
    setAddingId(ouvrierId);
    await affecterOuvrierAuChantier(chantierId, ouvrierId);
    setAddingId(null);
    navigation.goBack();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Ajouter un ouvrier</Text>
      </View>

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

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={availableOuvriers}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                Tous tes ouvriers actifs sont déjà affectés à ce chantier.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ListRow
              initials={getInitials(item.nom, item.prenom)}
              title={`${item.nom}${item.prenom ? ' ' + item.prenom : ''}`}
              subtitle={OUVRIER_FONCTION_LABELS[item.fonction]}
              onPress={() => handleSelect(item.id)}
            />
          )}
        />
      )}

      {addingId && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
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
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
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
    paddingTop: spacing.xl,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  savingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(245, 243, 239, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});