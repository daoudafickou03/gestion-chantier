import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import {
  createDevis,
  getDevis,
  getDevisLignes,
  replaceDevisLignes,
  updateDevis,
} from '../../api/devis';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { UNITES_DEVIS } from '../../lib/types';
import type { UniteDevis } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'DevisForm'>;
type Route = RouteProp<ChantiersStackParamList, 'DevisForm'>;

type DraftLigne = {
  key: string;
  section: string | null;
  designation: string;
  quantite: string;
  unite: UniteDevis;
  prix_unitaire: string;
};

let counter = 0;
const newKey = () => `l_${Date.now()}_${counter++}`;

export default function DevisFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId, devisId } = route.params;

  const [titre, setTitre] = useState('');
  const [notes, setNotes] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  const [lignes, setLignes] = useState<DraftLigne[]>([]);
  const [isLoading, setIsLoading] = useState(!!devisId);
  const [isSaving, setIsSaving] = useState(false);

  // Modale section
  const [sectionModal, setSectionModal] = useState<{
    visible: boolean;
    value: string;
    editingOld: string | null;
  }>({ visible: false, value: '', editingOld: null });

  // Modale ligne
  const [ligneModal, setLigneModal] = useState<{
    visible: boolean;
    section: string | null;
    editingKey: string | null;
    designation: string;
    quantite: string;
    unite: UniteDevis;
    prix_unitaire: string;
  }>({
    visible: false,
    section: null,
    editingKey: null,
    designation: '',
    quantite: '',
    unite: 'kg',
    prix_unitaire: '',
  });

  useFocusEffect(
    useCallback(() => {
      if (!devisId) return;
      let isActive = true;
      setIsLoading(true);
      Promise.all([getDevis(devisId), getDevisLignes(devisId)])
        .then(([d, ls]) => {
          if (!isActive) return;
          setTitre(d.titre);
          setNotes(d.notes ?? '');
          const drafts: DraftLigne[] = ls.map((l) => ({
            key: newKey(),
            section: l.section,
            designation: l.designation,
            quantite: String(l.quantite),
            unite: l.unite,
            prix_unitaire: l.prix_unitaire != null ? String(l.prix_unitaire) : '',
          }));
          setLignes(drafts);
          const set = new Set<string>();
          drafts.forEach((d) => d.section && set.add(d.section));
          setSections(Array.from(set));
        })
        .catch((err) => {
          console.error('Erreur chargement devis:', err);
          Alert.alert('Erreur', 'Impossible de charger le devis.');
          navigation.goBack();
        })
        .finally(() => {
          if (isActive) setIsLoading(false);
        });
      return () => {
        isActive = false;
      };
    }, [devisId, navigation])
  );

  // --- Sections ---
  function openNewSection() {
    setSectionModal({ visible: true, value: '', editingOld: null });
  }
  function openEditSection(oldName: string) {
    setSectionModal({ visible: true, value: oldName, editingOld: oldName });
  }
  function confirmSection() {
    const name = sectionModal.value.trim();
    if (!name) return;
    if (sectionModal.editingOld) {
      // Renommer
      setSections((prev) =>
        prev.map((s) => (s === sectionModal.editingOld ? name : s))
      );
      setLignes((prev) =>
        prev.map((l) =>
          l.section === sectionModal.editingOld ? { ...l, section: name } : l
        )
      );
    } else {
      if (sections.includes(name)) {
        Alert.alert('Section déjà existante');
        return;
      }
      setSections((prev) => [...prev, name]);
    }
    setSectionModal({ visible: false, value: '', editingOld: null });
  }
  function deleteSection(name: string) {
    Alert.alert(
      'Supprimer la section ?',
      `Toutes les lignes de « ${name} » seront supprimées.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            setSections((prev) => prev.filter((s) => s !== name));
            setLignes((prev) => prev.filter((l) => l.section !== name));
          },
        },
      ]
    );
  }

  // --- Lignes ---
  function openNewLigne(section: string | null) {
    setLigneModal({
      visible: true,
      section,
      editingKey: null,
      designation: '',
      quantite: '',
      unite: 'kg',
      prix_unitaire: '',
    });
  }
  function openEditLigne(ligne: DraftLigne) {
    setLigneModal({
      visible: true,
      section: ligne.section,
      editingKey: ligne.key,
      designation: ligne.designation,
      quantite: ligne.quantite,
      unite: ligne.unite,
      prix_unitaire: ligne.prix_unitaire,
    });
  }
  function confirmLigne() {
    if (!ligneModal.designation.trim()) {
      Alert.alert('Désignation requise');
      return;
    }
    if (ligneModal.editingKey) {
      setLignes((prev) =>
        prev.map((l) =>
          l.key === ligneModal.editingKey
            ? {
                ...l,
                designation: ligneModal.designation.trim(),
                quantite: ligneModal.quantite,
                unite: ligneModal.unite,
                prix_unitaire: ligneModal.prix_unitaire,
              }
            : l
        )
      );
    } else {
      setLignes((prev) => [
        ...prev,
        {
          key: newKey(),
          section: ligneModal.section,
          designation: ligneModal.designation.trim(),
          quantite: ligneModal.quantite,
          unite: ligneModal.unite,
          prix_unitaire: ligneModal.prix_unitaire,
        },
      ]);
    }
    setLigneModal((s) => ({ ...s, visible: false }));
  }
  function deleteLigne(key: string) {
    setLignes((prev) => prev.filter((l) => l.key !== key));
  }

  // --- Save ---
  async function handleSave() {
    if (!titre.trim()) {
      Alert.alert('Titre requis', 'Donnez un titre au devis (ex : Ferraillage).');
      return;
    }
    const cleanLignes = lignes
      .map((l, idx) => ({
        section: l.section,
        designation: l.designation.trim(),
        quantite: parseFloat(l.quantite.replace(',', '.')) || 0,
        unite: l.unite,
        prix_unitaire: l.prix_unitaire
          ? parseFloat(l.prix_unitaire.replace(',', '.'))
          : null,
        ordre: idx,
      }))
      .filter((l) => l.designation.length > 0);

    setIsSaving(true);
    try {
      let id = devisId;
      if (id) {
        await updateDevis(id, {
          titre: titre.trim(),
          notes: notes.trim() || null,
        });
      } else {
        const created = await createDevis({
          chantier_id: chantierId,
          titre: titre.trim(),
          notes: notes.trim() || null,
        });
        id = created.id;
      }
      await replaceDevisLignes(id!, cleanLignes);
      navigation.replace('DevisDetail', { devisId: id! });
    } catch (err: any) {
      console.error('Erreur sauvegarde devis:', err);
      Alert.alert('Erreur', err?.message ?? 'La sauvegarde a échoué.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const lignesHorsSection = lignes.filter((l) => l.section === null);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {devisId ? 'Modifier le devis' : 'Nouveau devis'}
        </Text>
        <Pressable onPress={handleSave} disabled={isSaving} hitSlop={12}>
          {isSaving ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Icon name="check" size={22} color={colors.accent} />
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Titre</Text>
        <TextInput
          style={styles.input}
          value={titre}
          onChangeText={setTitre}
          placeholder="Ex : Ferraillage"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.label}>Notes (optionnel)</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Détails, conditions…"
          placeholderTextColor={colors.textMuted}
          multiline
        />

        {/* Sections */}
        {sections.map((section) => {
          const lignesSection = lignes.filter((l) => l.section === section);
          return (
            <View key={section} style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => openEditSection(section)}
                >
                  <Text style={styles.sectionTitle}>{section}</Text>
                </Pressable>
                <Pressable onPress={() => deleteSection(section)} hitSlop={8}>
                  <Icon name="trash-2" size={16} color={colors.danger} />
                </Pressable>
              </View>

              {lignesSection.length === 0 && (
                <Text style={styles.emptySection}>Aucune ligne</Text>
              )}

              {lignesSection.map((l) => (
                <LigneRow
                  key={l.key}
                  ligne={l}
                  onPress={() => openEditLigne(l)}
                  onDelete={() => deleteLigne(l.key)}
                />
              ))}

              <Pressable
                style={styles.addLineButton}
                onPress={() => openNewLigne(section)}
              >
                <Icon name="plus" size={14} color={colors.accent} />
                <Text style={styles.addLineText}>Ajouter une ligne</Text>
              </Pressable>
            </View>
          );
        })}

        {/* Lignes hors section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Hors section</Text>
          </View>

          {lignesHorsSection.length === 0 && (
            <Text style={styles.emptySection}>Aucune ligne</Text>
          )}

          {lignesHorsSection.map((l) => (
            <LigneRow
              key={l.key}
              ligne={l}
              onPress={() => openEditLigne(l)}
              onDelete={() => deleteLigne(l.key)}
            />
          ))}

          <Pressable
            style={styles.addLineButton}
            onPress={() => openNewLigne(null)}
          >
            <Icon name="plus" size={14} color={colors.accent} />
            <Text style={styles.addLineText}>Ajouter une ligne</Text>
          </Pressable>
        </View>

        <Pressable style={styles.addSectionButton} onPress={openNewSection}>
          <Icon name="layers" size={16} color={colors.accent} />
          <Text style={styles.addSectionText}>Ajouter une section</Text>
        </Pressable>
      </ScrollView>

      {/* --- Modale Section --- */}
      <Modal
        visible={sectionModal.visible}
        animationType="fade"
        transparent
        onRequestClose={() =>
          setSectionModal({ visible: false, value: '', editingOld: null })
        }
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {sectionModal.editingOld ? 'Renommer la section' : 'Nouvelle section'}
            </Text>
            <TextInput
              style={styles.input}
              value={sectionModal.value}
              onChangeText={(v) =>
                setSectionModal((s) => ({ ...s, value: v }))
              }
              placeholder="R.D.C, R+1, Fondations…"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnGhost]}
                onPress={() =>
                  setSectionModal({ visible: false, value: '', editingOld: null })
                }
              >
                <Text style={styles.modalBtnGhostText}>Annuler</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={confirmSection}
              >
                <Text style={styles.modalBtnPrimaryText}>
                  {sectionModal.editingOld ? 'Renommer' : 'Ajouter'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* --- Modale Ligne --- */}
      <Modal
        visible={ligneModal.visible}
        animationType="slide"
        transparent
        onRequestClose={() =>
          setLigneModal((s) => ({ ...s, visible: false }))
        }
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {ligneModal.editingKey ? 'Modifier la ligne' : 'Nouvelle ligne'}
              {ligneModal.section ? ` — ${ligneModal.section}` : ''}
            </Text>

            <Text style={styles.label}>Désignation</Text>
            <TextInput
              style={styles.input}
              value={ligneModal.designation}
              onChangeText={(v) =>
                setLigneModal((s) => ({ ...s, designation: v }))
              }
              placeholder="Fer 12, Ciment, Sable…"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Quantité</Text>
                <TextInput
                  style={styles.input}
                  value={ligneModal.quantite}
                  onChangeText={(v) =>
                    setLigneModal((s) => ({ ...s, quantite: v }))
                  }
                  placeholder="1350"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Prix unitaire (optionnel)</Text>
                <TextInput
                  style={styles.input}
                  value={ligneModal.prix_unitaire}
                  onChangeText={(v) =>
                    setLigneModal((s) => ({ ...s, prix_unitaire: v }))
                  }
                  placeholder="FCFA"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <Text style={styles.label}>Unité</Text>
            <View style={styles.uniteGrid}>
              {UNITES_DEVIS.map((u) => (
                <Pressable
                  key={u.value}
                  style={[
                    styles.uniteChip,
                    ligneModal.unite === u.value && styles.uniteChipActive,
                  ]}
                  onPress={() =>
                    setLigneModal((s) => ({ ...s, unite: u.value }))
                  }
                >
                  <Text
                    style={[
                      styles.uniteChipText,
                      ligneModal.unite === u.value &&
                        styles.uniteChipTextActive,
                    ]}
                  >
                    {u.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnGhost]}
                onPress={() =>
                  setLigneModal((s) => ({ ...s, visible: false }))
                }
              >
                <Text style={styles.modalBtnGhostText}>Annuler</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={confirmLigne}
              >
                <Text style={styles.modalBtnPrimaryText}>
                  {ligneModal.editingKey ? 'Modifier' : 'Ajouter'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function LigneRow({
  ligne,
  onPress,
  onDelete,
}: {
  ligne: DraftLigne;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.ligneRow, pressed && { opacity: 0.7 }]}
      onPress={onPress}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.ligneDesignation}>{ligne.designation}</Text>
        <Text style={styles.ligneQte}>
          {ligne.quantite || '—'} {ligne.unite}
          {ligne.prix_unitaire ? ` · ${ligne.prix_unitaire} FCFA/u` : ''}
        </Text>
      </View>
      <Pressable onPress={onDelete} hitSlop={8} style={styles.removeBtn}>
        <Icon name="x" size={16} color={colors.danger} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '500', color: colors.textPrimary },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: 14,
    color: colors.textPrimary,
    minHeight: MIN_TOUCH_HEIGHT,
  },
  inputMultiline: { minHeight: 72, textAlignVertical: 'top' },
  sectionBlock: {
    marginTop: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accent,
  },
  emptySection: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: spacing.xs,
  },
  ligneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  ligneDesignation: { fontSize: 14, color: colors.textPrimary },
  ligneQte: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  removeBtn: { padding: spacing.xs },
  addLineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  addLineText: { fontSize: 13, color: colors.accent },
  addSectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
  },
  addSectionText: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '500',
  },
  // Modales
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.background,
    borderRadius: radius.card,
    padding: spacing.md,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  modalBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.card,
  },
  modalBtnGhost: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalBtnGhostText: { color: colors.textSecondary, fontSize: 14 },
  modalBtnPrimary: { backgroundColor: colors.accent },
  modalBtnPrimaryText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  uniteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.xs,
  },
  uniteChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  uniteChipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  uniteChipText: { fontSize: 12, color: colors.textSecondary },
  uniteChipTextActive: { color: colors.accent, fontWeight: '500' },
});