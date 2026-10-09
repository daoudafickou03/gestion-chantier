import { supabase } from '../lib/supabase';
import type { Devis, DevisLigne } from '../lib/types';

export async function listDevisDuChantier(chantierId: string): Promise<Devis[]> {
  const { data, error } = await supabase
    .from('devis')
    .select('*')
    .eq('chantier_id', chantierId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getDevis(devisId: string): Promise<Devis> {
  const { data, error } = await supabase
    .from('devis')
    .select('*')
    .eq('id', devisId)
    .single();
  if (error) throw error;
  return data;
}

export async function getDevisLignes(devisId: string): Promise<DevisLigne[]> {
  const { data, error } = await supabase
    .from('devis_lignes')
    .select('*')
    .eq('devis_id', devisId)
    .order('ordre', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createDevis(input: {
  chantier_id: string;
  titre: string;
  notes?: string | null;
}): Promise<Devis> {
  const { data, error } = await supabase
    .from('devis')
    .insert({
      chantier_id: input.chantier_id,
      titre: input.titre,
      notes: input.notes ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateDevis(
  devisId: string,
  patch: Partial<Pick<Devis, 'titre' | 'notes'>>
): Promise<void> {
  const { error } = await supabase.from('devis').update(patch).eq('id', devisId);
  if (error) throw error;
}

export async function deleteDevis(devisId: string): Promise<void> {
  const { error } = await supabase.from('devis').delete().eq('id', devisId);
  if (error) throw error;
}

export async function replaceDevisLignes(
  devisId: string,
  lignes: Omit<DevisLigne, 'id' | 'devis_id'>[]
): Promise<void> {
  // Simple : on supprime tout puis on réinsère.
  // Plus tard, on pourra faire un diff pour optimiser.
  const { error: delError } = await supabase
    .from('devis_lignes')
    .delete()
    .eq('devis_id', devisId);
  if (delError) throw delError;

  if (lignes.length === 0) return;

  const rows = lignes.map((l, idx) => ({
    devis_id: devisId,
    section: l.section,
    designation: l.designation,
    quantite: l.quantite,
    unite: l.unite,
    prix_unitaire: l.prix_unitaire,
    ordre: l.ordre ?? idx,
  }));

  const { error: insError } = await supabase.from('devis_lignes').insert(rows);
  if (insError) throw insError;
}