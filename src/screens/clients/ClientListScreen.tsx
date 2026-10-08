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
import { useClients } from '../../hooks/useClients';
import ListRow from '../../components/ui/ListRow';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { getInitials } from '../../lib/utils';
import type { ClientsStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ClientsStackParamList, 'ClientList'>;

export default function ClientListScreen() {
  const navigation = useNavigation<Nav>();
  const [searchInput, setSearchInput] = useState('');
  const { clients, isLoading, isRefreshing, errorMessage, refresh } =
    useClients(searchInput);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Clients</Text>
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
          data={clients}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refresh} />
          }
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                {searchInput
                  ? 'Aucun client ne correspond à ta recherche.'
                  : 'Aucun client pour le moment. Ajoute ton premier client.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ListRow
              initials={getInitials(item.nom, item.prenom)}
              title={`${item.nom}${item.prenom ? ' ' + item.prenom : ''}`}
              subtitle={item.telephone}
              onPress={() =>
                navigation.navigate('ClientDetail', { clientId: item.id })
              }
            />
          )}
        />
      )}

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
          ]}
          onPress={() => navigation.navigate('ClientForm', {})}
        >
          <Icon name="plus" size={16} color={colors.textPrimary} />
          <Text style={styles.addButtonText}>Ajouter un client</Text>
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