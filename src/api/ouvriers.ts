// Couche d'accès aux données Ouvrier — CRUD standard.
import { supabase } from '../lib/supabase';
import type { Ouvrier, OuvrierFonction } from '../lib/types';

type OuvrierRow = {
  id: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  fonction: OuvrierFonction;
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

export type OuvrierInput = {
  nom: string;
  prenom?: string;
  telephone?: string;
  fonction: OuvrierFonction;
  tarifJournalier: number;
  statut?: 'ACTIF' | 'INACTIF';
};

function toRow(input: Partial<OuvrierInput>) {
  return {
    ...(input.nom !== undefined && { nom: input.nom }),
    ...(input.prenom !== undefined && { prenom: input.prenom || null }),
    ...(input.telephone !== undefined && { telephone: input.telephone || null }),
    ...(input.fonction !== undefined && { fonction: input.fonction }),
    ...(input.tarifJournalier !== undefined && {
      tarif_journalier: input.tarifJournalier,
    }),
    ...(input.statut !== undefined && { statut: input.statut }),
  };
}

export async function listOuvriers(searchQuery?: string): Promise<Ouvrier[]> {
  let query = supabase
    .from('ouvriers')
    .select('*')
    .eq('archive', false)
    .order('nom', { ascending: true });

  if (searchQuery && searchQuery.trim().length > 0) {
    const term = searchQuery.trim();
    query = query.or(`nom.ilike.%${term}%,prenom.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as OuvrierRow[]).map(fromRow);
}

export async function getOuvrier(id: string): Promise<Ouvrier> {
  const { data, error } = await supabase
    .from('ouvriers')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as OuvrierRow);
}

export async function createOuvrier(input: OuvrierInput): Promise<Ouvrier> {
  const { data, error } = await supabase
    .from('ouvriers')
    .insert(toRow(input))
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as OuvrierRow);
}

export async function updateOuvrier(
  id: string,
  input: Partial<OuvrierInput>
): Promise<Ouvrier> {
  const { data, error } = await supabase
    .from('ouvriers')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as OuvrierRow);
}

export async function archiveOuvrier(id: string): Promise<void> {
  const { error } = await supabase
    .from('ouvriers')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}