// Couche d'accès aux données Pointage (0006_pointages.sql).
// Rappel règle métier : un seul pointage actif par (ouvrier, chantier,
// date) — appliqué par un index unique partiel côté base de données.
import { supabase } from '../lib/supabase';

export type PointageResult = { error: string | null };

function toFriendlyMessage(rawMessage: string): string {
  // Violation de l'index unique partiel pointages_unique_actif.
  if (rawMessage.includes('pointages_unique_actif')) {
    return 'Cet ouvrier est déjà pointé sur ce chantier à cette date.';
  }
  return 'Impossible d\'enregistrer ce pointage. Vérifie ta connexion et réessaie.';
}

// Liste les ouvrier_id déjà pointés (actifs) pour un chantier et une date
// donnés — utilisé pour pré-cocher l'écran Pointage rapide.
export async function listOuvrierIdsPointes(
  chantierId: string,
  date: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from('pointages')
    .select('ouvrier_id')
    .eq('chantier_id', chantierId)
    .eq('date', date)
    .eq('archive', false);

  if (error) throw new Error(error.message);
  return (data as { ouvrier_id: string }[]).map((row) => row.ouvrier_id);
}

export async function enregistrerPointage(
  ouvrierId: string,
  chantierId: string,
  date: string
): Promise<PointageResult> {
  const { error } = await supabase
    .from('pointages')
    .insert({ ouvrier_id: ouvrierId, chantier_id: chantierId, date });

  if (error) {
    return { error: toFriendlyMessage(error.message) };
  }
  return { error: null };
}

// Annule un pointage actif pour (ouvrier, chantier, date) en l'archivant
// (soft delete, D6) plutôt que de le supprimer.
export async function annulerPointage(
  ouvrierId: string,
  chantierId: string,
  date: string
): Promise<void> {
  const { error } = await supabase
    .from('pointages')
    .update({ archive: true })
    .eq('ouvrier_id', ouvrierId)
    .eq('chantier_id', chantierId)
    .eq('date', date)
    .eq('archive', false);

  if (error) throw new Error(error.message);
}