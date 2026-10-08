import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { getOuvrier } from '../../api/ouvriers';
import { listChantiersDeOuvrier } from '../../api/chantierOuvriers';
import {
  calculerPaie,
  verserPaie,
  enregistrerAvanceOuvrier,
  CalculPaie,
} from '../../api/paie';
import { colors, spacing, radius, MIN_TOUCH_HEIGHT } from '../../lib/theme';
import { formatFCFA, today, lundiDeLaSemaine } from '../../lib/utils';
import type { OuvriersStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<OuvriersStackParamList, 'Paie'>;
type Route = RouteProp<OuvriersStackParamList, 'Paie'>;

export default function PaieScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { ouvrierId } = route.params;

  const [ouvrierNom, setOuvrierNom] = useState('');
  const [chantiers, setChantiers] = useState<{ id: string; nom: string }[]>([]);
  const [chantierId, setChantierId] = useState<string | null>(null);
  const [periodeDebut, setPeriodeDebut] = useState(lundiDeLaSemaine());
  const [periodeFin, setPeriodeFin] = useState(today());

  const [isLoading, setIsLoading] = useState(true);
  const [calcul, setCalcul] = useState<CalculPaie | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isVersing, setIsVersing] = useState(false);
  // Passe à true après un versement réussi : empêche un second clic sur
  // "Marquer comme versé" de créer un doublon (bug corrigé — cf.
  // 0012_fix_double_versement_paie.sql pour le garde-fou côté base).
  const [isVerse, setIsVerse] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showAvanceForm, setShowAvanceForm] = useState(false);
  const [avanceMontant, setAvanceMontant] = useState('');
  const [isSavingAvance, setIsSavingAvance] = useState(false);
  const [avanceError, setAvanceError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getOuvrier(ouvrierId), listChantiersDeOuvrier(ouvrierId)])
      .then(([ouvrier, chantiersResult]) => {
        setOuvrierNom(`${ouvrier.nom}${ouvrier.prenom ? ' ' + ouvrier.prenom : ''}`);
        setChantiers(chantiersResult);
        if (chantiersResult.length > 0) setChantierId(chantiersResult[0].id);
      })
      .catch(() => setErrorMessage("Impossible de charger les données."))
      .finally(() => setIsLoading(false));
  }, [ouvrierId]);

  async function handleCalculer() {
    if (!chantierId) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsVerse(false);
    setIsCalculating(true);
    try {
      const result = await calculerPaie(ouvrierId, chantierId, periodeDebut, periodeFin);
      setCalcul(result);
    } catch (err) {
      setErrorMessage('Impossible de calculer la paie. Vérifie ta connexion.');
    } finally {
      setIsCalculating(false);
    }
  }

  async function handleVerser() {
    if (!chantierId || isVerse) return;
    setErrorMessage(null);
    setIsVersing(true);
    try {
      const result = await verserPaie(
        ouvrierId,
        chantierId,
        periodeDebut,
        periodeFin,
        today()
      );
      setCalcul(result);
      setIsVerse(true);
      setSuccessMessage(
        `Paie versée : ${formatFCFA(result.montantNet)}. Une dépense a été ajoutée au chantier.`
      );
    } catch (err: any) {
      setErrorMessage(
        err?.message?.includes('déjà été versée')
          ? err.message
          : "Impossible d'enregistrer le versement. Vérifie ta connexion et réessaie."
      );
      // Si l'erreur vient du garde-fou "déjà versée" (ex. double-appui
      // trop rapide avant que le bouton ne se désactive), on verrouille
      // quand même l'écran pour éviter une nouvelle tentative.
      if (err?.message?.includes('déjà été versée')) setIsVerse(true);
    } finally {
      setIsVersing(false);
    }
  }

  async function handleEnregistrerAvance() {
    setAvanceError(null);
    if (!chantierId) {
      setAvanceError('Choisis un chantier avant d\'enregistrer une avance.');
      return;
    }
    const montant = Number(avanceMontant.replace(/[^0-9]/g, ''));
    if (!montant || montant <= 0) {
      setAvanceError('Indique un montant valide.');
      return;
    }
    setIsSavingAvance(true);
    try {
      await enregistrerAvanceOuvrier(ouvrierId, chantierId, montant, today());
      setAvanceMontant('');
      setShowAvanceForm(false);
      // L'avance vient d'être enregistrée : si un calcul était déjà
      // affiché, il est maintenant obsolète (avances_deduites a changé).
      setCalcul(null);
    } catch (err) {
      setAvanceError("Impossible d'enregistrer l'avance.");
    } finally {
      setIsSavingAvance(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centerFill}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Paie — {ouvrierNom}</Text>
      </View>

      {chantiers.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Cet ouvrier n'est affecté à aucun chantier pour l'instant. Ajoute-le
            à un chantier depuis l'onglet Ouvriers de la fiche chantier avant de
            calculer une paie.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Chantier</Text>
            <View style={styles.chipRow}>
              {chantiers.map((chantier) => {
                const isActive = chantierId === chantier.id;
                return (
                  <Pressable
                    key={chantier.id}
                    style={[styles.chip, isActive && styles.chipActive]}
                    onPress={() => {
                      setChantierId(chantier.id);
                      setCalcul(null);
                      setIsVerse(false);
                    }}
                  >
                    <Text
                      style={[styles.chipText, isActive && styles.chipTextActive]}
                      numberOfLines={1}
                    >
                      {chantier.nom}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.fieldGroup, styles.rowField]}>
              <Text style={styles.label}>Période — début</Text>
              <TextInput
                style={styles.input}
                value={periodeDebut}
                onChangeText={(text) => {
                  setPeriodeDebut(text);
                  setCalcul(null);
                  setIsVerse(false);
                }}
                placeholder="AAAA-MM-JJ"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={[styles.fieldGroup, styles.rowField]}>
              <Text style={styles.label}>Période — fin</Text>
              <TextInput
                style={styles.input}
                value={periodeFin}
                onChangeText={(text) => {
                  setPeriodeFin(text);
                  setCalcul(null);
                  setIsVerse(false);
                }}
                placeholder="AAAA-MM-JJ"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
            ]}
            onPress={handleCalculer}
            disabled={isCalculating}
          >
            {isCalculating ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Text style={styles.secondaryButtonText}>Calculer</Text>
            )}
          </Pressable>

          {calcul && (
            <View style={styles.calculBox}>
              <Row label="Jours travaillés" value={String(calcul.joursTravailles)} />
              <Row label="Montant dû" value={formatFCFA(calcul.montantDu)} />
              <Row
                label="Avances déjà versées"
                value={`- ${formatFCFA(calcul.avancesDeduites)}`}
                danger
              />
              <Row label="Net à verser" value={formatFCFA(calcul.montantNet)} bold />
            </View>
          )}

          {errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}
          {successMessage && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
              (!calcul || isVersing || isVerse) && styles.primaryButtonDisabled,
            ]}
            onPress={handleVerser}
            disabled={!calcul || isVersing || isVerse}
          >
            {isVersing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isVerse ? 'Paie déjà versée ✓' : 'Marquer comme versé'}
              </Text>
            )}
          </Pressable>
        </>
      )}

      <View style={styles.avanceSection}>
        <Pressable
          style={styles.avanceToggle}
          onPress={() => setShowAvanceForm((v) => !v)}
        >
          <Icon
            name={showAvanceForm ? 'chevron-up' : 'plus'}
            size={16}
            color={colors.textPrimary}
          />
          <Text style={styles.avanceToggleText}>
            {showAvanceForm ? 'Annuler' : 'Enregistrer une avance'}
          </Text>
        </Pressable>

        {showAvanceForm && (
          <View style={styles.avanceForm}>
            {chantierId && (
              <Text style={styles.avanceHint}>
                Cette avance sera enregistrée comme dépense sur le chantier
                sélectionné ci-dessus.
              </Text>
            )}
            <Text style={styles.label}>Montant de l'avance (FCFA)</Text>
            <TextInput
              style={styles.input}
              value={avanceMontant}
              onChangeText={setAvanceMontant}
              keyboardType="number-pad"
              placeholderTextColor={colors.textMuted}
            />
            {avanceError && <Text style={styles.avanceError}>{avanceError}</Text>}
            <Pressable
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.secondaryButtonPressed,
                styles.avanceSubmit,
              ]}
              onPress={handleEnregistrerAvance}
              disabled={isSavingAvance}
            >
              {isSavingAvance ? (
                <ActivityIndicator color={colors.accent} />
              ) : (
                <Text style={styles.secondaryButtonText}>
                  Enregistrer l'avance
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function Row({
  label,
  value,
  bold = false,
  danger = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
  danger?: boolean;
}) {
  return (
    <View style={styles.calculRow}>
      <Text style={styles.calculLabel}>{label}</Text>
      <Text
        style={[
          styles.calculValue,
          bold && styles.calculValueBold,
          danger && styles.calculValueDanger,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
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
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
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
  fieldGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowField: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 220,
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
  secondaryButton: {
    minHeight: MIN_TOUCH_HEIGHT,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  calculBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  calculRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  calculLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  calculValue: {
    fontSize: 13,
    color: colors.textPrimary,
  },
  calculValueBold: {
    fontSize: 15,
    fontWeight: '500',
  },
  calculValueDanger: {
    color: colors.danger,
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
  primaryButton: {
    minHeight: MIN_TOUCH_HEIGHT,
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    opacity: 0.85,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  avanceSection: {
    marginTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  avanceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avanceToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  avanceForm: {
    marginTop: spacing.md,
  },
  avanceHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  avanceError: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  avanceSubmit: {
    marginTop: spacing.sm,
    marginBottom: 0,
  },
});