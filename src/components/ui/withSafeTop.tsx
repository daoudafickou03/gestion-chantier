import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../lib/theme';

// Problème corrigé : avec headerShown: false sur nos navigateurs (pour
// utiliser nos propres en-têtes personnalisés), React Navigation ne
// réserve plus automatiquement l'espace de la barre de statut / encoche.
// Le contenu de chaque écran (titre, bouton retour...) se retrouvait
// sous l'horloge et la batterie du téléphone.
//
// Plutôt que de corriger chaque écran un par un, on enveloppe chaque
// composant enregistré dans la navigation avec ce wrapper unique
// (cf. AppTabNavigator.tsx et RootNavigator.tsx), qui ajoute le bon
// espacement en haut, quel que soit le téléphone (encoche, perforation,
// barre de statut classique...).
export function withSafeTop<P extends object>(Component: React.ComponentType<P>) {
  return function SafeTopWrapper(props: P) {
    const insets = useSafeAreaInsets();
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Component {...props} />
      </View>
    );
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});