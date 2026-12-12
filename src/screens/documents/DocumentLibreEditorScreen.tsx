import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import {
  getDocumentLibre,
  createDocumentLibre,
  updateDocumentLibre,
  archiveDocumentLibre,
} from '../../api/documentsLibres';
import { voirDocumentLibre, partagerDocumentLibre } from '../../lib/pdf';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import type { BlocDocument, BlocType } from '../../lib/types';
import type { ChantiersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ChantiersStackParamList, 'DocumentLibreEditor'>;
type Route = RouteProp<ChantiersStackParamList, 'DocumentLibreEditor'>;

// Chaque bloc a une clé locale (jamais enregistrée) pour que React garde
// le bon champ de saisie quand on déplace ou supprime des blocs.
type BlocLocal = BlocDocument & { key: string };

let keyCounter = 0;
function newKey(): string {
  keyCounter += 1;
  return `bloc-${keyCounter}`;
}

function withKeys(blocs: BlocDocument[]): BlocLocal[] {
  return blocs.map((b) => ({ ...b, key: newKey() }));
}

function withoutKeys(blocs: BlocLocal[]): BlocDocument[] {
  return blocs.map(({ type, texte }) => ({ type, texte }));
}

function serialize(nom: string, blocs: BlocLocal[]): string {
  return JSON.stringify({ nom, blocs: withoutKeys(blocs) });
}

const TYPE_LABELS: Record<BlocType, string> = {
  titre: 'Titre',
  texte: 'Texte',
  gras: 'Gras',
};

const PLACEHOLDERS: Record<BlocType, string> = {
  titre: 'Titre (ex. Semelles)',
  texte: 'Texte libre. Entrée = nouvelle ligne.',
  gras: 'Texte en gras',
};

export default function DocumentLibreEditorScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { chantierId } = route.params;
  const existingId = route.params.documentId;
  const returnToDashboard = route.params.returnToDashboard ?? false;

  const [documentId, setDocumentId] = useState<string | undefined>(existingId);
  const [nom, setNom] = useState('');
  const [blocs, setBlocs] = useState<BlocLocal[]>(() =>
    withKeys([
      { type: 'titre', texte: '' },
      { type: 'texte', texte: '' },
    ])
  );
  const [isLoading, setIsLoading] = useState(Boolean(existingId));
  const [isSaving, setIsSaving] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState(false);

  // Contenu tel qu'enregistré en base : sert à savoir s'il y a des
  // modifications non enregistrées.
  const savedSnapshot = useRef<string | null>(null);
  if (savedSnapshot.current === null) {
    savedSnapshot.current = serialize('', blocs);
  }
  const dirty = serialize(nom, blocs) !== savedSnapshot.current;

  const savingRef = useRef(false);
  const allowLeave = useRef(false);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  function goToDashboard() {
    allowLeave.current = true;
    if (navigation.canGoBack()) navigation.popToTop();
    (navigation.getParent() as any)?.navigate('Accueil');
  }

  useEffect(() => {
    if (!existingId) return;
    getDocumentLibre(existingId)
      .then((doc) => {
        const loaded = withKeys(
          doc.blocs.length > 0 ? doc.blocs : [{ type: 'texte', texte: '' }]
        );
        setNom(doc.nom);
        setBlocs(loaded);
        savedSnapshot.current = serialize(doc.nom, loaded);
      })
      .catch(() => setErrorMessage('Impossible de charger ce document.'))
      .finally(() => setIsLoading(false));
  }, [existingId]);

  // Demande confirmation avant de quitter avec des modifications non
  // enregistrées (bouton retour de l'en-tête, geste ou bouton Android).
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (allowLeave.current || !dirtyRef.current) return;
      e.preventDefault();
      Alert.alert(
        'Quitter sans enregistrer ?',
        'Les modifications non enregistrées seront perdues.',
        [
          { text: 'Rester', style: 'cancel' },
          {
            text: 'Quitter',
            style: 'destructive',
            onPress: () => {
              allowLeave.current = true;
              navigation.dispatch(e.data.action);
            },
          },
        ]
      );
    });
    return unsubscribe;
  }, [navigation]);

  function leave() {
    if (returnToDashboard) {
      goToDashboard();
      return;
    }

    allowLeave.current = true;
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (chantierId) {
      navigation.navigate('ChantierDetail', { chantierId, initialTab: 'Documents' });
    } else {
      navigation.navigate('ChantierList');
    }
  }

  function handleBack() {
    if (returnToDashboard) {
      if (dirtyRef.current) {
        Alert.alert(
          'Quitter sans enregistrer ?',
          'Les modifications non enregistrées seront perdues.',
          [
            { text: 'Rester', style: 'cancel' },
            { text: 'Quitter', style: 'destructive', onPress: goToDashboard },
          ]
        );
      } else {
        goToDashboard();
      }
      return;
    }

    if (navigation.canGoBack()) {
      navigation.goBack(); // le garde "beforeRemove" gère les modifications en cours
    } else {
      leave();
    }
  }

  function updateBloc(key: string, patch: Partial<BlocDocument>) {
    setSavedMessage(false);
    setBlocs((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  }

  function addBloc(type: BlocType) {
    setSavedMessage(false);
    setBlocs((prev) => [...prev, { key: newKey(), type, texte: '' }]);
  }

  function insertAfter(key: string) {
    setSavedMessage(false);
    setBlocs((prev) => {
      const index = prev.findIndex((b) => b.key === key);
      if (index < 0) return prev;
      const copy = [...prev];
      copy.splice(index + 1, 0, { key: newKey(), type: 'texte', texte: '' });
      return copy;
    });
  }

  function removeBloc(key: string) {
    setSavedMessage(false);
    // Toujours garder au moins un bloc pour avoir où écrire.
    setBlocs((prev) => (prev.length > 1 ? prev.filter((b) => b.key !== key) : prev));
  }

  function moveBloc(key: string, direction: -1 | 1) {
    setSavedMessage(false);
    setBlocs((prev) => {
      const i = prev.findIndex((b) => b.key === key);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const copy = [...prev];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  async function handleEnregistrer() {
    // Garde-fou contre un double appui : sans lui, deux créations
    // pourraient partir avant que le bouton ne se désactive.
    if (savingRef.current) return;
    setErrorMessage(null);

    if (!nom.trim()) {
      setErrorMessage('Donne un nom au document pour pouvoir le retrouver.');
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    try {
      const contenu = withoutKeys(blocs);
      if (documentId) {
        await updateDocumentLibre(documentId, { nom: nom.trim(), blocs: contenu });
      } else {
        const created = await createDocumentLibre({
          chantierId,
          nom: nom.trim(),
          blocs: contenu,
        });
        // Les enregistrements suivants mettent à jour ce document au lieu
        // d'en créer un nouveau.
        setDocumentId(created.id);
      }
      savedSnapshot.current = serialize(nom, blocs);
      setSavedMessage(true);
    } catch (err) {
      setErrorMessage(
        "Impossible d'enregistrer ce document. Vérifie ta connexion et réessaie."
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleVoir() {
    setErrorMessage(null);
    setIsBusy(true);
    try {
      await voirDocumentLibre(withoutKeys(blocs));
    } catch (err) {
      setErrorMessage("Impossible d'afficher l'aperçu.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handlePartager() {
    setErrorMessage(null);
    setIsBusy(true);
    try {
      await partagerDocumentLibre(withoutKeys(blocs));
    } catch (err) {
      setErrorMessage('Impossible de partager ce document.');
    } finally {
      setIsBusy(false);
    }
  }

  function handleSupprimer() {
    if (!documentId) return;
    Alert.alert('Supprimer ce document ?', 'Il sera retiré de la liste.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveDocumentLibre(documentId);
            leave();
          } catch (err) {
            setErrorMessage('Impossible de supprimer ce document.');
          }
        },
      },
    ]);
  }

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const saveDisabled = isSaving || !dirty;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Document libre</Text>
        <Pressable
          style={[styles.saveButton, saveDisabled && styles.saveButtonDisabled]}
          onPress={handleEnregistrer}
          disabled={saveDisabled}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Enregistrer</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Nom du document</Text>
        <TextInput
          style={styles.nomInput}
          value={nom}
          onChangeText={(text) => {
            setNom(text);
            setSavedMessage(false);
          }}
          placeholder="Ex. Métré fondations"
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.hint}>
          Sert à retrouver le document dans la liste, il n'est pas imprimé.
        </Text>

        {blocs.map((bloc, index) => (
          <View key={bloc.key} style={styles.blocCard}>
            <View style={styles.blocToolbar}>
              <View style={styles.typeChips}>
                {(Object.keys(TYPE_LABELS) as BlocType[]).map((type) => {
                  const isActive = bloc.type === type;
                  return (
                    <Pressable
                      key={type}
                      style={[styles.chip, isActive && styles.chipActive]}
                      onPress={() => updateBloc(bloc.key, { type })}
                    >
                      <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                        {TYPE_LABELS[type]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.blocActions}>
                <Pressable
                  onPress={() => moveBloc(bloc.key, -1)}
                  disabled={index === 0}
                  hitSlop={8}
                >
                  <Icon
                    name="arrow-up"
                    size={16}
                    color={index === 0 ? colors.border : colors.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={() => moveBloc(bloc.key, 1)}
                  disabled={index === blocs.length - 1}
                  hitSlop={8}
                >
                  <Icon
                    name="arrow-down"
                    size={16}
                    color={
                      index === blocs.length - 1 ? colors.border : colors.textSecondary
                    }
                  />
                </Pressable>
                <Pressable onPress={() => insertAfter(bloc.key)} hitSlop={8}>
                  <Icon name="plus-square" size={16} color={colors.textSecondary} />
                </Pressable>
                <Pressable onPress={() => removeBloc(bloc.key)} hitSlop={8}>
                  <Icon name="trash-2" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </View>
            <TextInput
              style={[
                styles.blocInput,
                bloc.type === 'titre' && styles.blocInputTitre,
                bloc.type === 'gras' && styles.blocInputGras,
              ]}
              value={bloc.texte}
              onChangeText={(text) => updateBloc(bloc.key, { texte: text })}
              placeholder={PLACEHOLDERS[bloc.type]}
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
            />
          </View>
        ))}

        <View style={styles.addRow}>
          <Pressable style={styles.addButton} onPress={() => addBloc('titre')}>
            <Icon name="plus" size={14} color={colors.textPrimary} />
            <Text style={styles.addButtonText}>Titre</Text>
          </Pressable>
          <Pressable style={styles.addButton} onPress={() => addBloc('texte')}>
            <Icon name="plus" size={14} color={colors.textPrimary} />
            <Text style={styles.addButtonText}>Texte</Text>
          </Pressable>
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}
        {savedMessage && !dirty && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>Document enregistré.</Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
              isBusy && styles.buttonDisabled,
            ]}
            onPress={handleVoir}
            disabled={isBusy}
          >
            <Icon name="eye" size={16} color={colors.textPrimary} />
            <Text style={styles.secondaryButtonText}>Voir</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
              isBusy && styles.buttonDisabled,
            ]}
            onPress={handlePartager}
            disabled={isBusy}
          >
            <Icon name="share-2" size={16} color={colors.textPrimary} />
            <Text style={styles.secondaryButtonText}>Partager en PDF</Text>
          </Pressable>
        </View>

        {documentId && (
          <Pressable style={styles.deleteButton} onPress={handleSupprimer}>
            <Icon name="trash-2" size={16} color={colors.danger} />
            <Text style={styles.deleteButtonText}>Supprimer ce document</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  saveButton: {
    minHeight: 40,
    minWidth: 104,
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  nomInput: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  blocCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  blocToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  typeChips: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  blocActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  blocInput: {
    minHeight: 44,
    fontSize: 16,
    color: colors.textPrimary,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  blocInputTitre: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
  blocInputGras: {
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  addButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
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
  successBox: {
    backgroundColor: colors.successLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: MIN_TOUCH_HEIGHT,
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
  buttonDisabled: {
    opacity: 0.6,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT,
    marginTop: spacing.lg,
  },
  deleteButtonText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
});