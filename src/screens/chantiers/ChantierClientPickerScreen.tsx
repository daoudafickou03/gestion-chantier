import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { useClients } from '../../hooks/useClients';
import ListRow from '../../components/ui/ListRow';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { getInitials } from '../../lib/utils';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierClientPicker'>;

// Écran dédié plutôt qu'un picker natif : plus lisible dès que la liste
// de clients grandit, et réutilise directement useClients + ListRow déjà
// développés pour le module Clients.
export default function ChantierClientPickerScreen() {
  const navigation = useNavigation<Nav>();
  const [searchInput, setSearchInput] = useState('');
  const { clients, isLoading } = useClients(searchInput);

  function handleSelect(clientId: string) {
    // Navigue vers ChantierForm déjà présent dans la pile : React Navigation
    // fusionne les nouveaux params avec ceux existants et revient dessus.
    navigation.navigate('ChantierForm', { clientId });
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Choisir un client</Text>
      </View>

      <View style={styles.searchBox}>
        <Icon name="search" size={16} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un client"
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
          data={clients}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                Aucun client. Ajoute d'abord un client depuis l'onglet Clients.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ListRow
              initials={getInitials(item.nom, item.prenom)}
              title={`${item.nom}${item.prenom ? ' ' + item.prenom : ''}`}
              subtitle={item.telephone}
              onPress={() => handleSelect(item.id)}
            />
          )}
        />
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
});