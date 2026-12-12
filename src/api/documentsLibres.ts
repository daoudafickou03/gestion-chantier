// Couche d'accès aux documents libres (0014_documents_libres.sql).
// Contrairement à api/documents.ts (documents figés), ces documents restent
// modifiables : update écrase simplement le contenu.
import { supabase } from '../lib/supabase';
import type { BlocDocument, DocumentLibre } from '../lib/types';

type DocumentLibreRow = {
  id: string;
  chantier_id: string | null;
  nom: string;
  blocs: BlocDocument[] | null;
  date_creation: string;
  date_modification: string;
  archive: boolean;
};

function fromRow(row: DocumentLibreRow): DocumentLibre {
  return {
    id: row.id,
    chantierId: row.chantier_id,
    nom: row.nom,
    blocs: row.blocs ?? [],
    dateCreation: row.date_creation,
    dateModification: row.date_modification,
    archive: row.archive,
  };
}

export async function listDocumentsLibres(chantierId: string): Promise<DocumentLibre[]> {
  const { data, error } = await supabase
    .from('documents_libres')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('date_modification', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DocumentLibreRow[]).map(fromRow);
}

export async function listDocumentsLibresSansChantier(): Promise<DocumentLibre[]> {
  const { data, error } = await supabase
    .from('documents_libres')
    .select('*')
    .is('chantier_id', null)
    .eq('archive', false)
    .order('date_modification', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DocumentLibreRow[]).map(fromRow);
}

export async function getDocumentLibre(id: string): Promise<DocumentLibre> {
  const { data, error } = await supabase
    .from('documents_libres')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DocumentLibreRow);
}

export async function createDocumentLibre(input: {
  chantierId?: string;
  nom: string;
  blocs: BlocDocument[];
}): Promise<DocumentLibre> {
  const { data, error } = await supabase
    .from('documents_libres')
    .insert({
      chantier_id: input.chantierId ?? null,
      nom: input.nom,
      blocs: input.blocs,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DocumentLibreRow);
}

export async function updateDocumentLibre(
  id: string,
  input: { nom: string; blocs: BlocDocument[] }
): Promise<DocumentLibre> {
  const { data, error } = await supabase
    .from('documents_libres')
    .update({ nom: input.nom, blocs: input.blocs })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DocumentLibreRow);
}

// Archivage (soft delete), jamais de suppression définitive — décision D6.
export async function archiveDocumentLibre(id: string): Promise<void> {
  const { error } = await supabase
    .from('documents_libres')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}