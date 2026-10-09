import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Directory, Paths } from 'expo-file-system'; 
import * as FileSystem from 'expo-file-system/legacy';
import { deleteDevis, getDevis, getDevisLignes } from '../../api/devis';
import { colors, spacing, radius } from '../../lib/theme';
import { formatFCFA } from '../../lib/utils';
import type { Devis, DevisLigne } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'DevisDetail'>;
type Route = RouteProp<ChantiersStackParamList, 'DevisDetail'>;

export default function DevisDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { devisId } = route.params;

  const [devis, setDevis] = useState<Devis | null>(null);
  const [lignes, setLignes] = useState<DevisLigne[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      Promise.all([getDevis(devisId), getDevisLignes(devisId)])
        .then(([d, ls]) => {
          if (isActive) {
            setDevis(d);
            setLignes(ls);
          }
        })
        .catch((err) => {
          console.error('Erreur chargement devis:', err);
          if (isActive) setErrorMessage('Impossible de charger ce devis.');
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [devisId])
  );

  function handleDelete() {
    if (!devis) return;
    Alert.alert(
      'Supprimer ce devis ?',
      `« ${devis.titre} » sera définitivement supprimé.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDevis(devisId);
              navigation.goBack();
            } catch {
              Alert.alert('Erreur', 'La suppression a échoué.');
            }
          },
        },
      ]
    );
  }

async function handleExportPdf() {
  if (!devis) return;
  try {
    const html = buildHtml(devis, lignes);
    // Ouvre l'interface d'impression native (permet aussi d'enregistrer en PDF)
    await Print.printAsync({ html });
  } catch (err: any) {
    console.error('[PDF] Erreur:', err);
    Alert.alert('Erreur', "L'impression a échoué.");
  }
}

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (errorMessage || !devis) {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'Devis introuvable.'}
        </Text>
      </View>
    );
  }

  // Groupement par section
  const sections = new Map<string | null, DevisLigne[]>();
  lignes
    .slice()
    .sort((a, b) => a.ordre - b.ordre)
    .forEach((l) => {
      if (!sections.has(l.section)) sections.set(l.section, []);
      sections.get(l.section)!.push(l);
    });

  const hasPrices = lignes.some((l) => l.prix_unitaire != null);
  const totalFCFA = lignes.reduce(
    (sum, l) =>
      l.prix_unitaire != null ? sum + l.quantite * l.prix_unitaire : sum,
    0
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {devis.titre}
        </Text>
        <Pressable onPress={handleExportPdf} hitSlop={12}>
          <Icon name="share" size={18} color={colors.accent} />
        </Pressable>
        <Pressable
          onPress={() =>
            navigation.navigate('DevisForm', {
              chantierId: devis.chantier_id,
              devisId: devis.id,
            })
          }
          hitSlop={12}
        >
          <Icon name="edit-2" size={18} color={colors.accent} />
        </Pressable>
        <Pressable onPress={handleDelete} hitSlop={12}>
          <Icon name="trash-2" size={18} color={colors.danger} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.date}>
          {new Date(devis.created_at).toLocaleDateString('fr-FR')}
        </Text>

        {lignes.length === 0 && (
          <Text style={styles.emptyText}>Ce devis n'a aucune ligne.</Text>
        )}

        {Array.from(sections.entries()).map(([section, sectionLignes]) => {
          // Sous-totaux par unité dans la section
          const totalsByUnit = new Map<string, number>();
          sectionLignes.forEach((l) => {
            totalsByUnit.set(
              l.unite,
              (totalsByUnit.get(l.unite) ?? 0) + l.quantite
            );
          });
          const sousTotalFCFA = sectionLignes.reduce(
            (sum, l) =>
              l.prix_unitaire != null ? sum + l.quantite * l.prix_unitaire : sum,
            0
          );

          return (
            <View key={section ?? '__hors__'} style={styles.sectionBlock}>
              {section && (
                <Text style={styles.sectionTitle}>{section}</Text>
              )}

              {sectionLignes.map((l) => (
                <View key={l.id} style={styles.ligneRow}>
                  <Text style={styles.ligneDesignation}>{l.designation}</Text>
                  <Text style={styles.ligneQte}>
                    {l.quantite} {l.unite}
                  </Text>
                  {hasPrices && (
                    <Text style={styles.lignePrix}>
                      {l.prix_unitaire != null
                        ? formatFCFA(l.quantite * l.prix_unitaire)
                        : '—'}
                    </Text>
                  )}
                </View>
              ))}

              <View style={styles.sousTotalBox}>
                {Array.from(totalsByUnit.entries()).map(([unite, total]) => (
                  <Text key={unite} style={styles.sousTotalText}>
                    Total : {total} {unite}
                  </Text>
                ))}
                {hasPrices && sousTotalFCFA > 0 && (
                  <Text style={styles.sousTotalText}>
                    Sous-total : {formatFCFA(sousTotalFCFA)}
                  </Text>
                )}
              </View>
            </View>
          );
        })}

        {hasPrices && (
          <View style={styles.totalGeneral}>
            <Text style={styles.totalGeneralLabel}>TOTAL GÉNÉRAL</Text>
            <Text style={styles.totalGeneralValue}>{formatFCFA(totalFCFA)}</Text>
          </View>
        )}

        {devis.notes && (
          <View style={styles.notesBox}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{devis.notes}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// --- Génération HTML pour le PDF ---
function buildHtml(devis: Devis, lignes: DevisLigne[]): string {
  const sections = new Map<string | null, DevisLigne[]>();
  lignes
    .slice()
    .sort((a, b) => a.ordre - b.ordre)
    .forEach((l) => {
      if (!sections.has(l.section)) sections.set(l.section, []);
      sections.get(l.section)!.push(l);
    });

  const hasPrices = lignes.some((l) => l.prix_unitaire != null);
  const totalFCFA = lignes.reduce(
    (sum, l) =>
      l.prix_unitaire != null ? sum + l.quantite * l.prix_unitaire : sum,
    0
  );

  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)
    );

  const fmt = (n: number) =>
    new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA';

  const sectionsHtml = Array.from(sections.entries())
    .map(([section, sectionLignes]) => {
      const totalsByUnit = new Map<string, number>();
      sectionLignes.forEach((l) => {
        totalsByUnit.set(l.unite, (totalsByUnit.get(l.unite) ?? 0) + l.quantite);
      });
      const sousTotalFCFA = sectionLignes.reduce(
        (sum, l) =>
          l.prix_unitaire != null ? sum + l.quantite * l.prix_unitaire : sum,
        0
      );

      const rows = sectionLignes
        .map(
          (l) => `
        <tr>
          <td>${esc(l.designation)}</td>
          <td class="right">${l.quantite} ${esc(l.unite)}</td>
          ${
            hasPrices
              ? `<td class="right">${
                  l.prix_unitaire != null
                    ? fmt(l.quantite * l.prix_unitaire)
                    : '—'
                }</td>`
              : ''
          }
        </tr>`
        )
        .join('');

      const totalsLines = Array.from(totalsByUnit.entries())
        .map(([u, t]) => `Total : ${t} ${esc(u)}`)
        .concat(
          hasPrices && sousTotalFCFA > 0
            ? [`Sous-total : ${fmt(sousTotalFCFA)}`]
            : []
        )
        .join(' &nbsp;·&nbsp; ');

      return `
        ${
          section
            ? `<h3 class="section-title">${esc(section)}</h3>`
            : ''
        }
        <table>
          <thead>
            <tr>
              <th>Désignation</th>
              <th class="right">Quantité</th>
              ${hasPrices ? '<th class="right">Total</th>' : ''}
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="sous-total">${totalsLines}</p>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="fr">
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, Roboto, sans-serif; padding: 24px; color: #111; }
          h1 { font-size: 22px; margin: 0 0 4px; }
          .date { color: #666; font-size: 12px; margin-bottom: 24px; }
          .section-title {
            font-size: 15px;
            color: #C05A2A;
            border-bottom: 2px solid #C05A2A;
            padding-bottom: 4px;
            margin-top: 24px;
            margin-bottom: 8px;
          }
          table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
          th, td { text-align: left; padding: 6px 4px; font-size: 13px; border-bottom: 1px solid #eee; }
          th { color: #555; font-weight: 600; background: #fafafa; }
          .right { text-align: right; }
          .sous-total {
            text-align: right;
            font-size: 13px;
            font-weight: 600;
            margin: 6px 0 0;
            color: #111;
          }
          .total-general {
            margin-top: 32px;
            padding-top: 12px;
            border-top: 2px solid #111;
            display: flex;
            justify-content: space-between;
            font-size: 16px;
            font-weight: 700;
          }
          .notes {
            margin-top: 24px;
            padding: 12px;
            background: #f7f7f7;
            border-radius: 6px;
            font-size: 12px;
            color: #333;
          }
        </style>
      </head>
      <body>
        <h1>${esc(devis.titre)}</h1>
        <div class="date">${new Date(devis.created_at).toLocaleDateString('fr-FR')}</div>
        ${sectionsHtml}
        ${
          hasPrices
            ? `<div class="total-general"><span>TOTAL GÉNÉRAL</span><span>${fmt(
                totalFCFA
              )}</span></div>`
            : ''
        }
        ${
          devis.notes
            ? `<div class="notes"><strong>Notes :</strong> ${esc(devis.notes)}</div>`
            : ''
        }
      </body>
    </html>
  `;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  errorText: { color: colors.danger, fontSize: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  date: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  sectionBlock: {
    marginBottom: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: colors.accent,
    paddingLeft: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accent,
    marginBottom: spacing.xs,
  },
  ligneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: spacing.sm,
  },
  ligneDesignation: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  ligneQte: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
    minWidth: 80,
    textAlign: 'right',
  },
  lignePrix: {
    fontSize: 13,
    color: colors.textSecondary,
    minWidth: 100,
    textAlign: 'right',
  },
  sousTotalBox: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'flex-end',
  },
  sousTotalText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  totalGeneral: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.textPrimary,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalGeneralLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  totalGeneralValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accent,
  },
  notesBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
  },
  notesLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: colors.textPrimary,
  },
});