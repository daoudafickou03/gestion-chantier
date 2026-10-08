// Couche d'accès aux données Document (0008_documents.sql).
// Le PDF n'est pas stocké : il est régénéré à la demande depuis
// donneesSnapshot par src/lib/pdf.ts (expo-print), donc pdfUrl reste
// toujours undefined ici — voir la note de révision dans
// phase2-architecture.md.
import { supabase } from '../lib/supabase';
import { getChantier, getChantierSolde } from './chantiers';
import { getPaiement } from './paiements';
import { listEtapes } from './etapes';
import { today } from '../lib/utils';
import type { DocumentGenere, DocumentType } from '../lib/types';

type DocumentRow = {
  id: string;
  type: DocumentType;
  numero: string | null;
  chantier_id: string;
  client_id: string;
  montant: number;
  donnees_snapshot: Record<string, unknown>;
  date: string;
  archive: boolean;
};

function fromRow(row: DocumentRow): DocumentGenere {
  return {
    id: row.id,
    type: row.type,
    numero: row.numero ?? undefined,
    chantierId: row.chantier_id,
    clientId: row.client_id,
    montant: row.montant,
    donneesSnapshot: row.donnees_snapshot,
    date: row.date,
    archive: row.archive,
  };
}

export async function listDocuments(chantierId: string): Promise<DocumentGenere[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DocumentRow[]).map(fromRow);
}

async function insertDocument(input: {
  type: DocumentType;
  numero?: string;
  chantierId: string;
  clientId: string;
  montant: number;
  snapshot: Record<string, unknown>;
}): Promise<DocumentGenere> {
  const { data, error } = await supabase
    .from('documents')
    .insert({
      type: input.type,
      numero: input.numero ?? null,
      chantier_id: input.chantierId,
      client_id: input.clientId,
      montant: input.montant,
      donnees_snapshot: input.snapshot,
      date: today(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as DocumentRow);
}

// --- Construction des données (snapshot), réutilisée par l'aperçu ET la
// génération réelle : la Prévisualisation ne doit jamais recalculer les
// choses différemment de ce qui sera effectivement généré. ---

type SnapshotResult = {
  snapshot: Record<string, unknown>;
  montant: number;
  clientId: string;
};

export type LigneDocument = { description: string; montant: number };

export async function construireDecharge(
  chantierId: string,
  options: { lignes?: LigneDocument[] } = {}
): Promise<SnapshotResult> {
  const chantier = await getChantier(chantierId);

  // Si des lignes personnalisées sont fournies, elles remplacent la liste
  // automatique des étapes (permet de facturer des éléments précis avec
  // leur propre prix, plutôt que systématiquement tout le chantier).
  let travaux: { nom: string; montant: number | null }[];
  let montant: number;

  if (options.lignes && options.lignes.length > 0) {
    travaux = options.lignes.map((l) => ({ nom: l.description, montant: l.montant }));
    montant = options.lignes.reduce((sum, l) => sum + l.montant, 0);
  } else {
    const etapes = await listEtapes(chantierId);
    travaux = etapes.map((e) => ({ nom: e.nom, montant: e.montantPrevu ?? null }));
    montant = chantier.montantPrevu;
  }

  return {
    snapshot: {
      client: { nom: chantier.clientNom },
      chantier: { nom: chantier.nom, adresse: chantier.adresse },
      travaux,
      montant,
      date: today(),
    },
    montant,
    clientId: chantier.clientId,
  };
}

export async function construireRecu(
  chantierId: string,
  paiementId: string
): Promise<SnapshotResult> {
  const [chantier, paiement] = await Promise.all([
    getChantier(chantierId),
    getPaiement(paiementId),
  ]);

  return {
    snapshot: {
      client: { nom: chantier.clientNom },
      montant: paiement.montant,
      motif: paiement.motif ?? paiement.type,
      date: paiement.date,
    },
    montant: paiement.montant,
    clientId: chantier.clientId,
  };
}

// Pour l'aperçu d'une facture, le numéro n'est PAS attribué : il ne l'est
// qu'à la génération réelle (compteur atomique), pour ne jamais "brûler"
// un numéro sur un simple coup d'œil.
export async function construireFacture(
  chantierId: string,
  options: { numero?: string; lignes?: LigneDocument[] } = {}
): Promise<SnapshotResult> {
  const [chantier, solde] = await Promise.all([
    getChantier(chantierId),
    getChantierSolde(chantierId),
  ]);

  // Si des lignes sont fournies, le montant facturé devient leur somme
  // (ce qui est réellement facturé), tandis que montantPrevu/totalRecu/
  // resteAPayer restent affichés pour donner le contexte global du
  // chantier au client.
  const montant =
    options.lignes && options.lignes.length > 0
      ? options.lignes.reduce((sum, l) => sum + l.montant, 0)
      : chantier.montantPrevu;

  return {
    snapshot: {
      numero: options.numero ?? null,
      client: { nom: chantier.clientNom },
      chantier: { nom: chantier.nom },
      lignes: options.lignes ?? null,
      montantFacture: montant,
      montantPrevu: solde.montantPrevu,
      totalRecu: solde.totalRecu,
      resteAPayer: solde.resteARecevoir,
      date: today(),
    },
    montant,
    clientId: chantier.clientId,
  };
}

// --- Génération réelle : enregistre le document (et attribue un numéro
// de facture le cas échéant). ---

export async function genererDecharge(
  chantierId: string,
  options: { lignes?: LigneDocument[] } = {}
): Promise<DocumentGenere> {
  const { snapshot, montant, clientId } = await construireDecharge(chantierId, options);
  return insertDocument({ type: 'DECHARGE', chantierId, clientId, montant, snapshot });
}

export async function genererRecu(
  chantierId: string,
  paiementId: string
): Promise<DocumentGenere> {
  const { snapshot, montant, clientId } = await construireRecu(chantierId, paiementId);
  return insertDocument({ type: 'RECU', chantierId, clientId, montant, snapshot });
}

export async function genererFacture(
  chantierId: string,
  options: { lignes?: LigneDocument[] } = {}
): Promise<DocumentGenere> {
  const annee = new Date().getFullYear();
  const { data: numeroData, error: numeroError } = await supabase.rpc(
    'prochain_numero_facture',
    { p_annee: annee }
  );
  if (numeroError) throw new Error(numeroError.message);
  const numero = numeroData as string;

  const { snapshot, montant, clientId } = await construireFacture(chantierId, {
    numero,
    lignes: options.lignes,
  });
  return insertDocument({ type: 'FACTURE', numero, chantierId, clientId, montant, snapshot });
}