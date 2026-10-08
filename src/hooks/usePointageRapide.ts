import { useCallback, useEffect, useState } from 'react';
import { listOuvriersDuChantier } from '../api/chantierOuvriers';
import { listOuvrierIdsPointes, enregistrerPointage, annulerPointage } from '../api/pointages';
import { today } from '../lib/utils';
import type { Ouvrier } from '../lib/types';

export function usePointageRapide(chantierId: string) {
  const [ouvriers, setOuvriers] = useState<Ouvrier[]>([]);
  // État local des cases cochées, modifié librement avant validation
  // (cf. wireframe_pointage_rapide : un bouton "Valider" unique).
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [initialCheckedIds, setInitialCheckedIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [ouvriersDuChantier, pointesIds] = await Promise.all([
        listOuvriersDuChantier(chantierId),
        listOuvrierIdsPointes(chantierId, today()),
      ]);
      setOuvriers(ouvriersDuChantier);
      const pointesSet = new Set(pointesIds);
      setCheckedIds(new Set(pointesSet));
      setInitialCheckedIds(pointesSet);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger le pointage. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [chantierId]);

  useEffect(() => {
    load();
  }, [load]);

  function toggle(ouvrierId: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ouvrierId)) {
        next.delete(ouvrierId);
      } else {
        next.add(ouvrierId);
      }
      return next;
    });
  }

  // Compare l'état initial (chargé depuis la base) à l'état local, et
  // n'envoie que les changements réels : nouveaux pointages à créer,
  // pointages existants à annuler. Chaque opération réussie est prise en
  // compte immédiatement (même si une autre échoue ensuite), pour qu'un
  // nouvel appui sur "Valider" ne retente jamais une opération déjà faite
  // (ce qui provoquerait une fausse erreur "déjà pointé").
  async function valider(): Promise<{ error: string | null }> {
    setIsSaving(true);
    const toCreate = [...checkedIds].filter((id) => !initialCheckedIds.has(id));
    const toCancel = [...initialCheckedIds].filter((id) => !checkedIds.has(id));

    const reconciled = new Set(initialCheckedIds);
    let firstError: string | null = null;

    for (const ouvrierId of toCreate) {
      const result = await enregistrerPointage(ouvrierId, chantierId, today());
      if (result.error) {
        firstError = firstError ?? result.error;
      } else {
        reconciled.add(ouvrierId);
      }
    }
    for (const ouvrierId of toCancel) {
      try {
        await annulerPointage(ouvrierId, chantierId, today());
        reconciled.delete(ouvrierId);
      } catch (err) {
        firstError =
          firstError ?? "Impossible d'annuler un pointage. Réessaie.";
      }
    }

    setInitialCheckedIds(reconciled);
    setCheckedIds(new Set(reconciled));
    setIsSaving(false);
    return { error: firstError };
  }

  const hasChanges =
    checkedIds.size !== initialCheckedIds.size ||
    [...checkedIds].some((id) => !initialCheckedIds.has(id));

  return {
    ouvriers,
    checkedIds,
    toggle,
    valider,
    hasChanges,
    isLoading,
    isSaving,
    errorMessage,
    reload: load,
  };
}