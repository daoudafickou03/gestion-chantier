import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius } from '../../lib/theme';

// Palette sémantique unique pour tous les statuts de l'app
// (chantier, étape, paie) — cf. phase3-design-system.md section 2.
type Semantic = 'success' | 'accent' | 'warning' | 'danger' | 'neutral';

type Props = {
  label: string;
  semantic: Semantic;
};

const SEMANTIC_STYLES: Record<Semantic, { bg: string; text: string }> = {
  success: { bg: colors.successLight, text: colors.success },
  accent: { bg: colors.accentLight, text: colors.accent },
  warning: { bg: colors.warningLight, text: colors.warning },
  danger: { bg: colors.dangerLight, text: colors.danger },
  neutral: { bg: colors.border, text: colors.textSecondary },
};

// Mapping recommandé (à utiliser dans les écrans, pas ici, pour rester
// simple) :
//   Statut chantier "En cours"      -> accent
//   Statut chantier "Terminé"       -> success
//   Statut chantier "À venir"       -> warning
//   Statut chantier "Suspendu"      -> danger
//   Statut "Archivé"                -> neutral
export default function StatusBadge({ label, semantic }: Props) {
  const style = SEMANTIC_STYLES[semantic];
  return (
    <View style={[styles.badge, { backgroundColor: style.bg }]}>
      <Text style={[styles.text, { color: style.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.control,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
});
