// Couche d'accès aux données Étape (Travaux) — n'a pas d'écran propre,
// n'existe que dans l'onglet Travaux d'un chantier (cf. 0003_etapes.sql).
import { supabase } from '../lib/supabase';
import type { Etape, EtapeStatut } from '../lib/types';

type EtapeRow = {
  id: string;
  chantier_id: string;
  nom: string;
  description: string | null;
  montant_prevu: number | null;
  date_debut: string | null;
  date_fin: string | null;
  statut: EtapeStatut;
  observations: string | null;
  archive: boolean;
  ordre: number;
};

function fromRow(row: EtapeRow): Etape {
  return {
    id: row.id,
    chantierId: row.chantier_id,
    nom: row.nom,
    description: row.description ?? undefined,
    montantPrevu: row.montant_prevu ?? undefined,
    dateDebut: row.date_debut ?? undefined,
    dateFin: row.date_fin ?? undefined,
    statut: row.statut,
    observations: row.observations ?? undefined,
    archive: row.archive,
    ordre: row.ordre,
  };
}

export type EtapeInput = {
  chantierId: string;
  nom: string;
  description?: string;
  montantPrevu?: number;
  dateDebut?: string;
  dateFin?: string;
  statut?: EtapeStatut;
  observations?: string;
};

function toRow(input: Partial<EtapeInput>) {
  return {
    ...(input.chantierId !== undefined && { chantier_id: input.chantierId }),
    ...(input.nom !== undefined && { nom: input.nom }),
    ...(input.description !== undefined && {
      description: input.description || null,
    }),
    ...(input.montantPrevu !== undefined && { montant_prevu: input.montantPrevu }),
    ...(input.dateDebut !== undefined && { date_debut: input.dateDebut || null }),
    ...(input.dateFin !== undefined && { date_fin: input.dateFin || null }),
    ...(input.statut !== undefined && { statut: input.statut }),
    ...(input.observations !== undefined && {
      observations: input.observations || null,
    }),
  };
}

// Liste des étapes d'un chantier, triées par ordre manuel puis nom.
export async function listEtapes(chantierId: string): Promise<Etape[]> {
  const { data, error } = await supabase
    .from('etapes')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('ordre', { ascending: true })
    .order('nom', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as EtapeRow[]).map(fromRow);
}

export async function getEtape(id: string): Promise<Etape> {
  const { data, error } = await supabase
    .from('etapes')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as EtapeRow);
}

export async function createEtape(input: EtapeInput): Promise<Etape> {
  // Place la nouvelle étape en fin de liste (ordre = max + 1) pour respecter
  // l'ordre naturel des travaux (fondation, dallage, élévation...).
  const { data: existing } = await supabase
    .from('etapes')
    .select('ordre')
    .eq('chantier_id', input.chantierId)
    .order('ordre', { ascending: false })
    .limit(1);

  const nextOrdre = existing && existing.length > 0 ? existing[0].ordre + 1 : 0;

  const { data, error } = await supabase
    .from('etapes')
    .insert({ ...toRow(input), ordre: nextOrdre })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as EtapeRow);
}

export async function updateEtape(
  id: string,
  input: Partial<Omit<EtapeInput, 'chantierId'>>
): Promise<Etape> {
  const { data, error } = await supabase
    .from('etapes')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as EtapeRow);
}

export async function archiveEtape(id: string): Promise<void> {
  const { error } = await supabase
    .from('etapes')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}