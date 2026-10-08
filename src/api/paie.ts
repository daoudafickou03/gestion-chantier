// Couche d'accès aux données Paie. Appelle des fonctions RPC PostgreSQL
// (0007_paie.sql) plutôt que des requêtes directes : le calcul (jours
// travaillés, avances déduites) et le versement (transactionnel : paie +
// avances rattachées + dépense générée) doivent rester une source de
// vérité unique côté base, jamais recalculés dans l'app.
import { supabase } from '../lib/supabase';
import type { Paie } from '../lib/types';

export type CalculPaie = {
  joursTravailles: number;
  montantDu: number;
  avancesDeduites: number;
  montantNet: number;
};

export async function calculerPaie(
  ouvrierId: string,
  chantierId: string,
  periodeDebut: string,
  periodeFin: string
): Promise<CalculPaie> {
  const { data, error } = await supabase.rpc('calculer_paie', {
    p_ouvrier_id: ouvrierId,
    p_chantier_id: chantierId,
    p_periode_debut: periodeDebut,
    p_periode_fin: periodeFin,
  });

  if (error) throw new Error(error.message);
  return data as CalculPaie;
}

export async function verserPaie(
  ouvrierId: string,
  chantierId: string,
  periodeDebut: string,
  periodeFin: string,
  dateVersement: string
): Promise<CalculPaie & { id: string }> {
  const { data, error } = await supabase.rpc('verser_paie', {
    p_ouvrier_id: ouvrierId,
    p_chantier_id: chantierId,
    p_periode_debut: periodeDebut,
    p_periode_fin: periodeFin,
    p_date_versement: dateVersement,
  });

  if (error) throw new Error(error.message);
  return data as CalculPaie & { id: string };
}

export async function enregistrerAvanceOuvrier(
  ouvrierId: string,
  chantierId: string,
  montant: number,
  date: string
): Promise<void> {
  const { error } = await supabase.rpc('enregistrer_avance_ouvrier', {
    p_ouvrier_id: ouvrierId,
    p_chantier_id: chantierId,
    p_montant: montant,
    p_date: date,
  });

  if (error) throw new Error(error.message);
}

type PaieRow = {
  id: string;
  ouvrier_id: string;
  chantier_id: string;
  periode_debut: string;
  periode_fin: string;
  jours_travailles: number;
  montant_du: number;
  avances_deduites: number;
  montant_net: number;
  statut: Paie['statut'];
  date_versement: string | null;
  archive: boolean;
  chantiers?: { nom: string } | null;
};

// Historique des paies d'un ouvrier (écran Détail Ouvrier).
export async function listPaiesOuvrier(
  ouvrierId: string
): Promise<(Paie & { chantierNom?: string })[]> {
  const { data, error } = await supabase
    .from('paies')
    .select('*, chantiers(nom)')
    .eq('ouvrier_id', ouvrierId)
    .eq('archive', false)
    .order('date_versement', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as PaieRow[]).map((row) => ({
    id: row.id,
    ouvrierId: row.ouvrier_id,
    chantierId: row.chantier_id,
    periodeDebut: row.periode_debut,
    periodeFin: row.periode_fin,
    joursTravailles: row.jours_travailles,
    montantDu: row.montant_du,
    avancesDeduites: row.avances_deduites,
    montantNet: row.montant_net,
    statut: row.statut,
    dateVersement: row.date_versement ?? undefined,
    archive: row.archive,
    chantierNom: row.chantiers?.nom,
  }));
}