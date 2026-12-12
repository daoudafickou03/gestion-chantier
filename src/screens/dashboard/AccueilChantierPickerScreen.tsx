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
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { useChantiers } from '../../hooks/useChantiers';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import type { AccueilStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<AccueilStackParamList, 'AccueilChantierPicker'>;
type Route = RouteProp<AccueilStackParamList, 'AccueilChantierPicker'>;

const TITLES: Record<string, string> = {
  DEPENSE: 'Ajouter une dépense — choisir le chantier',
  PAIEMENT: 'Ajouter un paiement — choisir le chantier',
  POINTAGE: 'Faire un pointage — choisir le chantier',
  DOCUMENT_LIBRE: 'Nouveau document libre',
};

// Écran intermédiaire des raccourcis Accueil : ces actions appartiennent
// toujours à un chantier précis (cf. phase2-navigation-ecrans.md :
// "sélection du chantier en une étape"). Une fois choisi, on saute
// directement au bon endroit dans la pile Chantiers (un autre onglet),
// sans repasser par la fiche chantier pour Dépense/Paiement.
export default function AccueilChantierPickerScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { action } = route.params;

  const [searchInput, setSearchInput] = useState('');
  const { chantiers, isLoading } = useChantiers(searchInput);

  function handleSelect(chantierId: string) {
    const parent = navigation.getParent() as any;
    if (action === 'DEPENSE') {
      parent?.navigate('Chantiers', {
        screen: 'DepenseForm',
        params: { chantierId },
        initial: false,
      });
    } else if (action === 'PAIEMENT') {
      parent?.navigate('Chantiers', {
        screen: 'PaiementForm',
        params: { chantierId },
        initial: false,
      });
    } else if (action === 'POINTAGE') {
      parent?.navigate('Chantiers', {
        screen: 'ChantierDetail',
        params: { chantierId, initialTab: 'Ouvriers' },
        initial: false,
      });
    } else if (action === 'DOCUMENT_LIBRE') {
      parent?.navigate('Chantiers', {
        screen: 'DocumentLibreEditor',
        params: { chantierId },
        initial: false,
      });
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title} numberOfLines={2}>
          {TITLES[action]}
        </Text>
      </View>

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

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={chantiers}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <Text style={styles.emptyText}>
                Aucun chantier. Crée d'abord un chantier depuis l'onglet Chantiers.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() => handleSelect(item.id)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.nom}
                </Text>
                <Text style={styles.rowSubtitle} numberOfLines={1}>
                  {item.clientNom ?? 'Client inconnu'}
                </Text>
              </View>
              <Icon name="chevron-right" size={16} color={colors.textMuted} />
            </Pressable>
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
    flex: 1,
    fontSize: 16,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
});