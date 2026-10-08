// Couche d'accès aux données Chantier.
// Rappel règle métier : client_id est figé après création (trigger
// PostgreSQL trg_chantier_client_immutable, cf. 0002_chantiers.sql).
import { supabase } from '../lib/supabase';
import type { Chantier, ChantierSolde, ChantierStatut } from '../lib/types';

type ChantierRow = {
  id: string;
  client_id: string;
  nom: string;
  type_travaux: string | null;
  montant_prevu: number;
  adresse: string | null;
  latitude: number | null;
  longitude: number | null;
  date_debut: string | null;
  date_fin_prevue: string | null;
  description: string | null;
  statut: ChantierStatut;
  archive: boolean;
  date_creation: string;
  // Présent uniquement si on a demandé la jointure clients(nom, prenom).
  clients?: { nom: string; prenom: string | null } | null;
};

function fromRow(row: ChantierRow): Chantier & { clientNom?: string } {
  return {
    id: row.id,
    clientId: row.client_id,
    nom: row.nom,
    typeTravaux: row.type_travaux ?? undefined,
    montantPrevu: row.montant_prevu,
    adresse: row.adresse ?? undefined,
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
    dateDebut: row.date_debut ?? undefined,
    dateFinPrevue: row.date_fin_prevue ?? undefined,
    description: row.description ?? undefined,
    statut: row.statut,
    archive: row.archive,
    dateCreation: row.date_creation,
    clientNom: row.clients
      ? `${row.clients.nom}${row.clients.prenom ? ' ' + row.clients.prenom : ''}`
      : undefined,
  };
}

export type ChantierInput = {
  clientId: string;
  nom: string;
  typeTravaux?: string;
  montantPrevu: number;
  adresse?: string;
  dateDebut?: string;
  dateFinPrevue?: string;
  description?: string;
  statut?: ChantierStatut;
};

function toRow(input: Partial<ChantierInput>) {
  return {
    ...(input.clientId !== undefined && { client_id: input.clientId }),
    ...(input.nom !== undefined && { nom: input.nom }),
    ...(input.typeTravaux !== undefined && {
      type_travaux: input.typeTravaux || null,
    }),
    ...(input.montantPrevu !== undefined && { montant_prevu: input.montantPrevu }),
    ...(input.adresse !== undefined && { adresse: input.adresse || null }),
    ...(input.dateDebut !== undefined && { date_debut: input.dateDebut || null }),
    ...(input.dateFinPrevue !== undefined && {
      date_fin_prevue: input.dateFinPrevue || null,
    }),
    ...(input.description !== undefined && {
      description: input.description || null,
    }),
    ...(input.statut !== undefined && { statut: input.statut }),
  };
}

// Liste des chantiers actifs, avec recherche par nom et filtre par statut
// (écran Liste Chantiers, cf. phase2-navigation-ecrans.md section 3.3).
// On récupère aussi le nom du client via une jointure Supabase (relation
// détectée automatiquement grâce à la contrainte de clé étrangère).
export async function listChantiers(
  searchQuery?: string,
  statutFilter?: ChantierStatut
): Promise<(Chantier & { clientNom?: string })[]> {
  let query = supabase
    .from('chantiers')
    .select('*, clients(nom, prenom)')
    .eq('archive', false)
    .order('date_creation', { ascending: false });

  if (searchQuery && searchQuery.trim().length > 0) {
    query = query.ilike('nom', `%${searchQuery.trim()}%`);
  }
  if (statutFilter) {
    query = query.eq('statut', statutFilter);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as ChantierRow[]).map(fromRow);
}

export async function getChantier(
  id: string
): Promise<Chantier & { clientNom?: string }> {
  const { data, error } = await supabase
    .from('chantiers')
    .select('*, clients(nom, prenom)')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ChantierRow);
}

export async function createChantier(input: ChantierInput): Promise<Chantier> {
  const { data, error } = await supabase
    .from('chantiers')
    .insert(toRow(input))
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ChantierRow);
}

// clientId volontairement exclu du type : immuable après création
// (appliqué aussi côté base de données par trigger, en double sécurité).
export async function updateChantier(
  id: string,
  input: Partial<Omit<ChantierInput, 'clientId'>>
): Promise<Chantier> {
  const { data, error } = await supabase
    .from('chantiers')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ChantierRow);
}

export async function archiveChantier(id: string): Promise<void> {
  const { error } = await supabase
    .from('chantiers')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// Symétrique de listChantiersDeOuvrier : liste des chantiers d'un client,
// utilisée par la fiche Client (section "Chantiers de ce client").
export async function listChantiersDuClient(
  clientId: string
): Promise<Chantier[]> {
  const { data, error } = await supabase
    .from('chantiers')
    .select('*')
    .eq('client_id', clientId)
    .eq('archive', false)
    .order('date_creation', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ChantierRow[]).map(fromRow);
}

// Appelle la fonction RPC get_chantier_solde (0002_chantiers.sql, corrigée
// par 0004_fix_get_chantier_solde.sql).
export async function getChantierSolde(chantierId: string): Promise<ChantierSolde> {
  const { data, error } = await supabase.rpc('get_chantier_solde', {
    p_chantier_id: chantierId,
  });

  if (error) throw new Error(error.message);
  return data as ChantierSolde;
}