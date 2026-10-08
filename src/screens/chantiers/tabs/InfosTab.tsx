import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { colors, spacing, radius } from '../../../lib/theme';
import { formatFCFA } from '../../../lib/utils';
import type { Chantier } from '../../../lib/types';

type Props = {
  chantier: Chantier & { clientNom?: string };
};

// Contenu réel (les autres onglets restent des ScreenPlaceholder en
// attendant leurs modules respectifs — cf. phase2-navigation-ecrans.md 3.4).
export default function InfosTab({ chantier }: Props) {
  return (
    <View style={styles.container}>
      <Row icon="tool" label="Type" value={chantier.typeTravaux || '—'} />
      <Row
        icon="dollar-sign"
        label="Montant prévu"
        value={formatFCFA(chantier.montantPrevu)}
      />
      <Row icon="map-pin" label="Adresse" value={chantier.adresse || '—'} />
      <Row icon="calendar" label="Début" value={chantier.dateDebut || '—'} />
      <Row
        icon="calendar"
        label="Fin prévue"
        value={chantier.dateFinPrevue || '—'}
      />
      {chantier.description ? (
        <Row icon="file-text" label="Description" value={chantier.description} />
      ) : null}
    </View>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={15} color={colors.textSecondary} style={styles.icon} />
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  icon: {
    marginTop: 2,
    marginRight: spacing.sm,
  },
  label: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
  },
  value: {
    flex: 1.4,
    fontSize: 13,
    color: colors.textPrimary,
    textAlign: 'right',
  },
});