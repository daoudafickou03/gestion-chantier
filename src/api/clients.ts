// Couche d'accès aux données Client — opérations CRUD standard via
// PostgREST (pas de RPC nécessaire, cf. phase2-api-rpc.md section 2).
import { supabase } from '../lib/supabase';
import type { Client } from '../lib/types';

// La base de données utilise des colonnes snake_case (convention SQL,
// cf. phase2-modele-donnees.md) ; l'app utilise du camelCase (convention
// TS/JS). Ces deux fonctions font le pont, ici et uniquement ici, pour
// que le reste de l'app ne manipule jamais de snake_case.
type ClientRow = {
  id: string;
  nom: string;
  prenom: string | null;
  telephone: string;
  whatsapp: string | null;
  adresse: string | null;
  notes: string | null;
  archive: boolean;
  date_creation: string;
};

function fromRow(row: ClientRow): Client {
  return {
    id: row.id,
    nom: row.nom,
    prenom: row.prenom ?? undefined,
    telephone: row.telephone,
    whatsapp: row.whatsapp ?? undefined,
    adresse: row.adresse ?? undefined,
    notes: row.notes ?? undefined,
    archive: row.archive,
    dateCreation: row.date_creation,
  };
}

export type ClientInput = {
  nom: string;
  prenom?: string;
  telephone: string;
  whatsapp?: string;
  adresse?: string;
  notes?: string;
};

function toRow(input: Partial<ClientInput>) {
  return {
    ...(input.nom !== undefined && { nom: input.nom }),
    ...(input.prenom !== undefined && { prenom: input.prenom || null }),
    ...(input.telephone !== undefined && { telephone: input.telephone }),
    ...(input.whatsapp !== undefined && { whatsapp: input.whatsapp || null }),
    ...(input.adresse !== undefined && { adresse: input.adresse || null }),
    ...(input.notes !== undefined && { notes: input.notes || null }),
  };
}

// Liste des clients actifs, avec recherche optionnelle par nom/prénom
// (écran Liste Clients, cf. phase2-navigation-ecrans.md section 3.3).
export async function listClients(searchQuery?: string): Promise<Client[]> {
  let query = supabase
    .from('clients')
    .select('*')
    .eq('archive', false)
    .order('nom', { ascending: true });

  if (searchQuery && searchQuery.trim().length > 0) {
    const term = searchQuery.trim();
    query = query.or(`nom.ilike.%${term}%,prenom.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as ClientRow[]).map(fromRow);
}

export async function getClient(id: string): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ClientRow);
}

export async function createClient(input: ClientInput): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .insert(toRow(input))
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ClientRow);
}

export async function updateClient(
  id: string,
  input: Partial<ClientInput>
): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .update(toRow(input))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as ClientRow);
}

// Archivage (soft delete), jamais de suppression définitive — décision D6.
export async function archiveClient(id: string): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}