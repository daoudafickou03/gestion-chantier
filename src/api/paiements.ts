// Couche d'accès aux données Paiement. Table créée dans 0002_chantiers.sql,
// avec cohérence client/chantier déjà vérifiée côté base de données
// (trigger trg_paiement_client_coherent).
import { supabase } from '../lib/supabase';
import { getChantier } from './chantiers';
import type { Paiement, PaiementType, PaiementMode } from '../lib/types';

type PaiementRow = {
  id: string;
  chantier_id: string;
  client_id: string;
  montant: number;
  type: PaiementType;
  mode: PaiementMode;
  date: string;
  motif: string | null;
  reference: string | null;
  commentaire: string | null;
  archive: boolean;
};

function fromRow(row: PaiementRow): Paiement {
  return {
    id: row.id,
    chantierId: row.chantier_id,
    clientId: row.client_id,
    montant: row.montant,
    type: row.type,
    mode: row.mode,
    date: row.date,
    motif: row.motif ?? undefined,
    reference: row.reference ?? undefined,
    commentaire: row.commentaire ?? undefined,
    archive: row.archive,
  };
}

// clientId volontairement absent : repris automatiquement depuis le
// chantier (createPaiement), jamais choisi par l'utilisateur — garantit
// la cohérence sans dépendre uniquement du trigger côté base.
export type PaiementInput = {
  chantierId: string;
  montant: number;
  type: PaiementType;
  mode: PaiementMode;
  date: string;
  motif?: string;
  reference?: string;
  commentaire?: string;
};

function toRow(input: Partial<PaiementInput> & { clientId?: string }) {
  return {
    ...(input.chantierId !== undefined && { chantier_id: input.chantierId }),
    ...(input.clientId !== undefined && { client_id: input.clientId }),
    ...(input.montant !== undefined && { montant: input.montant }),
    ...(input.type !== undefined && { type: input.type }),
    ...(input.mode !== undefined && { mode: input.mode }),
    ...(input.date !== undefined && { date: input.date }),
    ...(input.motif !== undefined && { motif: input.motif || null }),
    ...(input.reference !== undefined && { reference: input.reference || null }),
    ...(input.commentaire !== undefined && {
      commentaire: input.commentaire || null,
    }),
  };
}

export async function listPaiements(chantierId: string): Promise<Paiement[]> {
  const { data, error } = await supabase
    .from('paiements')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as PaiementRow[]).map(fromRow);
}

export async function getPaiement(id: string): Promise<Paiement> {
  const { data, error } = await supabase
    .from('paiements')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as PaiementRow);
}

export async function createPaiement(input: PaiementInput): Promise<Paiement> {
  // Le client est repris automatiquement depuis le chantier (règle métier :
  // le paiement appartient au client du chantier, jamais un autre).
  const chantier = await getChantier(input.chantierId);

  const { data, error } = await supabase
    .from('paiements')
    .insert(toRow({ ...input, clientId: chantier.clientId }))
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as PaiementRow);
}

export async function updatePaiement(
  id: string,
  input: Partial<Omit<PaiementInput, 'chantierId'>>
): Promise<Paiement> {
  const { data, error } = await supabase
    .from('paiements')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as PaiementRow);
}

export async function archivePaiement(id: string): Promise<void> {
  const { error } = await supabase
    .from('paiements')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}