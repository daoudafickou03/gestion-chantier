import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import {
  listDocuments,
  construireDecharge,
  construireRecu,
  construireFacture,
  genererDecharge,
  genererRecu,
  genererFacture,
  LigneDocument,
} from '../../../api/documents';
import { listDocumentsLibres } from '../../../api/documentsLibres';
import { usePaiements } from '../../../hooks/usePaiements';
import { voirDocument, partagerDocument } from '../../../lib/pdf';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../../lib/theme';
import { formatFCFA, PAIEMENT_TYPE_LABELS } from '../../../lib/utils';
import type { DocumentGenere, DocumentLibre, DocumentType } from '../../../lib/types';
import type { ChantiersStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'ChantierDetail'>;

const TYPE_LABELS: Record<DocumentType, string> = {
  DECHARGE: 'Décharge',
  RECU: 'Reçu',
  FACTURE: 'Facture',
};

export default function DocumentsTab({ chantierId }: { chantierId: string }) {
  const navigation = useNavigation<Nav>();
  const [documents, setDocuments] = useState<DocumentGenere[]>([]);
  const [docsLibres, setDocsLibres] = useState<DocumentLibre[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<DocumentType>('DECHARGE');
  const [selectedPaiementId, setSelectedPaiementId] = useState<string | null>(null);
  const [lignes, setLignes] = useState<{ description: string; montant: string }[]>([]);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { paiements } = usePaiements(chantierId);

  const reload = useCallback(() => {
    setIsLoading(true);
    listDocuments(chantierId)
      .then(setDocuments)
      .catch(() => setErrorMessage('Impossible de charger les documents.'))
      .finally(() => setIsLoading(false));

    // Chargés séparément : l'échec de l'un ne doit pas masquer l'autre.
    listDocumentsLibres(chantierId)
      .then(setDocsLibres)
      .catch((err) => {
        console.error('Erreur chargement documents libres :', err?.message ?? err);
        setDocsLibres([]);
      });
  }, [chantierId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  function ajouterLigne() {
    setLignes((prev) => [...prev, { description: '', montant: '' }]);
  }

  function modifierLigne(index: number, champ: 'description' | 'montant', valeur: string) {
    setLignes((prev) =>
      prev.map((l, i) => (i === index ? { ...l, [champ]: valeur } : l))
    );
  }

  function supprimerLigne(index: number) {
    setLignes((prev) => prev.filter((_, i) => i !== index));
  }

  // Ne garde que les lignes réellement complètes (description + montant
  // valide) — une ligne vide en cours de saisie ne doit pas être envoyée.
  function lignesValides(): LigneDocument[] {
    return lignes
      .filter((l) => l.description.trim() && Number(l.montant.replace(/[^0-9]/g, '')) > 0)
      .map((l) => ({
        description: l.description.trim(),
        montant: Number(l.montant.replace(/[^0-9]/g, '')),
      }));
  }

  function checkSelectionValide(): boolean {
    if (selectedType === 'RECU' && !selectedPaiementId) {
      setErrorMessage("Choisis d'abord le paiement concerné par le reçu.");
      return false;
    }
    return true;
  }

  // Construit le snapshot correspondant à la sélection actuelle, sans
  // rien enregistrer — utilisé par l'aperçu (pas de numéro de facture
  // consommé) et repris identiquement à la génération réelle.
  async function construireSnapshotCourant() {
    const options = { lignes: lignesValides() };
    if (selectedType === 'DECHARGE') {
      return construireDecharge(chantierId, options);
    }
    if (selectedType === 'RECU') {
      return construireRecu(chantierId, selectedPaiementId as string);
    }
    return construireFacture(chantierId, options);
  }

  async function handleVoir() {
    setErrorMessage(null);
    if (!checkSelectionValide()) return;

    setIsPreviewing(true);
    try {
      const { snapshot } = await construireSnapshotCourant();
      await voirDocument({ type: selectedType, donneesSnapshot: snapshot });
    } catch (err) {
      setErrorMessage("Impossible d'afficher l'aperçu. Vérifie ta connexion.");
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleGenerer() {
    setErrorMessage(null);
    if (!checkSelectionValide()) return;

    setIsGenerating(true);
    try {
      let document: DocumentGenere;
      if (selectedType === 'DECHARGE') {
        document = await genererDecharge(chantierId, { lignes: lignesValides() });
      } else if (selectedType === 'RECU') {
        document = await genererRecu(chantierId, selectedPaiementId as string);
      } else {
        document = await genererFacture(chantierId, { lignes: lignesValides() });
      }
      await partagerDocument(document);
      reload();
    } catch (err) {
      setErrorMessage(
        "Impossible de générer ce document. Vérifie ta connexion et réessaie."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleVoirHistorique(document: DocumentGenere) {
    try {
      await voirDocument(document);
    } catch (err) {
      Alert.alert('Erreur', "Impossible d'afficher ce document.");
    }
  }

  async function handlePartagerHistorique(document: DocumentGenere) {
    try {
      await partagerDocument(document);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de partager ce document.');
    }
  }

  return (
    <View>
      <Text style={styles.sectionTitle}>Générer un document</Text>
      <View style={styles.chipRow}>
        {(Object.keys(TYPE_LABELS) as DocumentType[]).map((type) => {
          const isActive = selectedType === type;
          return (
            <Pressable
              key={type}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => {
                setSelectedType(type);
                setSelectedPaiementId(null);
                setLignes([]);
                setErrorMessage(null);
              }}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {TYPE_LABELS[type]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedType === 'RECU' && (
        <View style={styles.paiementPicker}>
          <Text style={styles.label}>Paiement concerné</Text>
          {paiements.length === 0 ? (
            <Text style={styles.emptyText}>
              Aucun paiement enregistré pour ce chantier.
            </Text>
          ) : (
            paiements.map((paiement) => {
              const isActive = selectedPaiementId === paiement.id;
              return (
                <Pressable
                  key={paiement.id}
                  style={[styles.paiementRow, isActive && styles.paiementRowActive]}
                  onPress={() => setSelectedPaiementId(paiement.id)}
                >
                  <Text style={styles.paiementRowText}>
                    {PAIEMENT_TYPE_LABELS[paiement.type]} — {formatFCFA(paiement.montant)}
                  </Text>
                  <Text style={styles.paiementRowDate}>{paiement.date}</Text>
                </Pressable>
              );
            })
          )}
        </View>
      )}

      {(selectedType === 'DECHARGE' || selectedType === 'FACTURE') && (
        <View style={styles.lignesSection}>
          <Text style={styles.label}>
            Éléments à facturer (facultatif — sinon repris automatiquement
            {selectedType === 'DECHARGE' ? ' des travaux du chantier' : ' du montant global du chantier'})
          </Text>
          {lignes.map((ligne, index) => (
            <View key={index} style={styles.ligneRow}>
              <TextInput
                style={[styles.ligneInput, styles.ligneDescription]}
                placeholder="Description"
                placeholderTextColor={colors.textMuted}
                value={ligne.description}
                onChangeText={(text) => modifierLigne(index, 'description', text)}
              />
              <TextInput
                style={[styles.ligneInput, styles.ligneMontant]}
                placeholder="Montant"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                value={ligne.montant}
                onChangeText={(text) => modifierLigne(index, 'montant', text)}
              />
              <Pressable onPress={() => supprimerLigne(index)} hitSlop={8}>
                <Icon name="x" size={16} color={colors.danger} />
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.ajouterLigneButton} onPress={ajouterLigne}>
            <Icon name="plus" size={14} color={colors.textPrimary} />
            <Text style={styles.ajouterLigneText}>Ajouter un élément</Text>
          </Pressable>
          {lignesValides().length > 0 && (
            <Text style={styles.lignesTotalText}>
              Total : {formatFCFA(lignesValides().reduce((s, l) => s + l.montant, 0))}
            </Text>
          )}
        </View>
      )}

      {errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
            isPreviewing && styles.buttonDisabled,
          ]}
          onPress={handleVoir}
          disabled={isPreviewing || isGenerating}
        >
          {isPreviewing ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <>
              <Icon name="eye" size={16} color={colors.textPrimary} />
              <Text style={styles.secondaryButtonText}>Voir</Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.generateButton,
            pressed && styles.generateButtonPressed,
            isGenerating && styles.buttonDisabled,
          ]}
          onPress={handleGenerer}
          disabled={isPreviewing || isGenerating}
        >
          {isGenerating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Icon name="share-2" size={16} color="#FFFFFF" />
              <Text style={styles.generateButtonText}>Générer et partager</Text>
            </>
          )}
        </Pressable>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
        Documents générés
      </Text>
      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.md }} />
      ) : documents.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Aucun document généré pour ce chantier.</Text>
        </View>
      ) : (
        documents.map((doc) => (
          <View key={doc.id} style={styles.docCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.docTitle}>
                {TYPE_LABELS[doc.type]}
                {doc.numero ? ` · ${doc.numero}` : ''}
              </Text>
              <Text style={styles.docMeta}>
                {doc.date} · {formatFCFA(doc.montant)}
              </Text>
            </View>
            <View style={styles.docActions}>
              <Pressable onPress={() => handleVoirHistorique(doc)} hitSlop={8}>
                <Icon name="eye" size={18} color={colors.textSecondary} />
              </Pressable>
              <Pressable onPress={() => handlePartagerHistorique(doc)} hitSlop={8}>
                <Icon name="share-2" size={18} color={colors.accent} />
              </Pressable>
            </View>
          </View>
        ))
      )}

      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
        Documents libres
      </Text>
      <Pressable
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && styles.secondaryButtonPressed,
          { marginBottom: spacing.sm },
        ]}
        onPress={() =>
          navigation.navigate('DocumentLibreEditor', {
            chantierId,
            returnToDashboard: false,
          })
        }
      >
        <Icon name="edit-3" size={16} color={colors.textPrimary} />
        <Text style={styles.secondaryButtonText}>Nouveau document libre</Text>
      </Pressable>
      {docsLibres.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucun document libre pour ce chantier (métré, liste de matériaux...).
          </Text>
        </View>
      ) : (
        docsLibres.map((doc) => (
          <Pressable
            key={doc.id}
            style={({ pressed }) => [styles.docCard, pressed && { opacity: 0.85 }]}
            onPress={() =>
              navigation.navigate('DocumentLibreEditor', {
                chantierId,
                documentId: doc.id,
                returnToDashboard: false,
              })
            }
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.docTitle} numberOfLines={1}>
                {doc.nom}
              </Text>
              <Text style={styles.docMeta}>
                Modifié le {doc.dateModification.slice(0, 10)}
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  paiementPicker: {
    marginBottom: spacing.md,
  },
  paiementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    padding: spacing.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  paiementRowActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  paiementRowText: {
    fontSize: 13,
    color: colors.textPrimary,
  },
  paiementRowDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  lignesSection: {
    marginBottom: spacing.md,
  },
  ligneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  ligneInput: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.sm,
    fontSize: 14,
    color: colors.textPrimary,
  },
  ligneDescription: {
    flex: 2,
  },
  ligneMontant: {
    flex: 1,
  },
  ajouterLigneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  ajouterLigneText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  lignesTotalText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.success,
    marginTop: spacing.xs,
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: MIN_TOUCH_HEIGHT,
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  generateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.accent,
    borderRadius: radius.control,
  },
  generateButtonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  docTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  docMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  docActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});