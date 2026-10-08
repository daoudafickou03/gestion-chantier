// Couche d'accès aux données Dépense. Table créée dans 0002_chantiers.sql,
// avec calcul automatique du montant côté base (trigger
// trg_depense_calc_montant) quand quantite et prix_unitaire sont fournis.
import { supabase } from '../lib/supabase';
import type { Depense, DepenseCategorie } from '../lib/types';

type DepenseRow = {
  id: string;
  chantier_id: string;
  categorie: DepenseCategorie;
  description: string;
  quantite: number | null;
  prix_unitaire: number | null;
  montant: number;
  date: string;
  fournisseur: string | null;
  commentaire: string | null;
  archive: boolean;
};

function fromRow(row: DepenseRow): Depense {
  return {
    id: row.id,
    chantierId: row.chantier_id,
    categorie: row.categorie,
    description: row.description,
    quantite: row.quantite ?? undefined,
    prixUnitaire: row.prix_unitaire ?? undefined,
    montant: row.montant,
    date: row.date,
    fournisseur: row.fournisseur ?? undefined,
    commentaire: row.commentaire ?? undefined,
    archive: row.archive,
  };
}

export type DepenseInput = {
  chantierId: string;
  categorie: DepenseCategorie;
  description: string;
  quantite?: number;
  prixUnitaire?: number;
  montant?: number; // saisi directement si quantite/prixUnitaire absents
  date: string;
  fournisseur?: string;
  commentaire?: string;
};

function toRow(input: Partial<DepenseInput>) {
  return {
    ...(input.chantierId !== undefined && { chantier_id: input.chantierId }),
    ...(input.categorie !== undefined && { categorie: input.categorie }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.quantite !== undefined && { quantite: input.quantite ?? null }),
    ...(input.prixUnitaire !== undefined && {
      prix_unitaire: input.prixUnitaire ?? null,
    }),
    ...(input.montant !== undefined && { montant: input.montant }),
    ...(input.date !== undefined && { date: input.date }),
    ...(input.fournisseur !== undefined && {
      fournisseur: input.fournisseur || null,
    }),
    ...(input.commentaire !== undefined && {
      commentaire: input.commentaire || null,
    }),
  };
}

export async function listDepenses(chantierId: string): Promise<Depense[]> {
  const { data, error } = await supabase
    .from('depenses')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DepenseRow[]).map(fromRow);
}

export async function getDepense(id: string): Promise<Depense> {
  const { data, error } = await supabase
    .from('depenses')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DepenseRow);
}

export async function createDepense(input: DepenseInput): Promise<Depense> {
  const { data, error } = await supabase
    .from('depenses')
    .insert(toRow(input))
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DepenseRow);
}

export async function updateDepense(
  id: string,
  input: Partial<Omit<DepenseInput, 'chantierId'>>
): Promise<Depense> {
  const { data, error } = await supabase
    .from('depenses')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DepenseRow);
}

export async function archiveDepense(id: string): Promise<void> {
  const { error } = await supabase
    .from('depenses')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}