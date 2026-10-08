// Couche d'accès aux affectations ouvrier <-> chantier (0006_pointages.sql).
// Ne pas confondre avec les pointages (api/pointages.ts) : une affectation
// dit "cet ouvrier travaille sur ce chantier", un pointage dit "il était
// présent ce jour précis".
import { supabase } from '../lib/supabase';
import type { Ouvrier } from '../lib/types';

type OuvrierRow = {
  id: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  fonction: Ouvrier['fonction'];
  tarif_journalier: number;
  statut: 'ACTIF' | 'INACTIF';
  archive: boolean;
};

function fromRow(row: OuvrierRow): Ouvrier {
  return {
    id: row.id,
    nom: row.nom,
    prenom: row.prenom ?? undefined,
    telephone: row.telephone ?? undefined,
    fonction: row.fonction,
    tarifJournalier: row.tarif_journalier,
    statut: row.statut,
    archive: row.archive,
  };
}

// Liste des ouvriers affectés à un chantier (utilisée par l'onglet
// Ouvriers & Pointages de la fiche chantier).
export async function listOuvriersDuChantier(chantierId: string): Promise<Ouvrier[]> {
  const { data, error } = await supabase
    .from('chantier_ouvriers')
    .select('ouvriers(*)')
    .eq('chantier_id', chantierId);

  if (error) throw new Error(error.message);
  return (data as any[])
    .map((row) => row.ouvriers as OuvrierRow)
    .filter((ouvrier) => ouvrier && !ouvrier.archive)
    .map(fromRow);
}

export async function affecterOuvrierAuChantier(
  chantierId: string,
  ouvrierId: string
): Promise<void> {
  const { error } = await supabase
    .from('chantier_ouvriers')
    .insert({ chantier_id: chantierId, ouvrier_id: ouvrierId });

  // Code 23505 = violation de contrainte unique : l'ouvrier est déjà
  // affecté à ce chantier, ce n'est pas une vraie erreur pour l'utilisateur.
  if (error && error.code !== '23505') throw new Error(error.message);
}

// Symétrique de listOuvriersDuChantier : liste des chantiers auxquels un
// ouvrier est affecté (utilisé par l'écran Paie pour proposer un choix
// de chantier, cf. src/screens/paie/PaieScreen.tsx).
export async function listChantiersDeOuvrier(
  ouvrierId: string
): Promise<{ id: string; nom: string }[]> {
  const { data, error } = await supabase
    .from('chantier_ouvriers')
    .select('chantiers(id, nom, archive)')
    .eq('ouvrier_id', ouvrierId);

  if (error) throw new Error(error.message);
  return (data as any[])
    .map((row) => row.chantiers)
    .filter((chantier) => chantier && !chantier.archive)
    .map((chantier) => ({ id: chantier.id, nom: chantier.nom }));
}