// Types reflétant fidèlement le modèle de données de la Phase 2
// (phase2-modele-donnees.md). Toute évolution du modèle doit être
// répercutée ici en premier — ces types sont la source de vérité
// côté app pour la forme des données.

export type ChantierStatut = 'A_VENIR' | 'EN_COURS' | 'SUSPENDU' | 'TERMINE';
export type EtapeStatut = 'A_FAIRE' | 'EN_COURS' | 'TERMINE';
export type PaieStatut =
  | 'A_PAYER'
  | 'PAYE'
  | 'PARTIELLEMENT_PAYE'
  | 'NON_PAYE'
  | 'AVANCE';

export type DepenseCategorie =
  | 'MATERIAUX'
  | 'TRANSPORT'
  | 'MAIN_OEUVRE'
  | 'MATERIEL'
  | 'AUTRE';

export type PaiementType = 'AVANCE' | 'PAIEMENT' | 'REGLEMENT_FINAL';
export type PaiementMode =
  | 'ESPECES'
  | 'WAVE'
  | 'ORANGE_MONEY'
  | 'VIREMENT'
  | 'AUTRE';

export type OuvrierFonction =
  | 'MACON'
  | 'FERRAILLEUR'
  | 'COFFREUR'
  | 'MANOEUVRE'
  | 'CARRELEUR'
  | 'PEINTRE'
  | 'AUTRE';

export type DocumentType = 'DECHARGE' | 'RECU' | 'FACTURE';
export type MediaType = 'PHOTO' | 'VIDEO';

export interface Client {
  id: string;
  nom: string;
  prenom?: string;
  telephone: string;
  whatsapp?: string;
  adresse?: string;
  notes?: string;
  archive: boolean;
  dateCreation: string;
}

export interface Chantier {
  id: string;
  clientId: string;
  nom: string;
  typeTravaux?: string;
  montantPrevu: number;
  adresse?: string;
  latitude?: number;
  longitude?: number;
  dateDebut?: string;
  dateFinPrevue?: string;
  description?: string;
  statut: ChantierStatut;
  archive: boolean;
  dateCreation: string;
}

export interface ChantierSolde {
  montantPrevu: number;
  totalRecu: number;
  resteARecevoir: number;
  totalDepenses: number;
  soldeOperationnel: number;
}

export interface Etape {
  id: string;
  chantierId: string;
  nom: string;
  description?: string;
  montantPrevu?: number;
  dateDebut?: string;
  dateFin?: string;
  statut: EtapeStatut;
  observations?: string;
  archive: boolean;
  ordre: number;
}

export interface Depense {
  id: string;
  chantierId: string;
  categorie: DepenseCategorie;
  description: string;
  quantite?: number;
  prixUnitaire?: number;
  montant: number;
  date: string;
  fournisseur?: string;
  commentaire?: string;
  originePaieId?: string;
  archive: boolean;
}

export interface Paiement {
  id: string;
  chantierId: string;
  clientId: string;
  montant: number;
  type: PaiementType;
  mode: PaiementMode;
  date: string;
  motif?: string;
  reference?: string;
  commentaire?: string;
  archive: boolean;
}

export interface Ouvrier {
  id: string;
  nom: string;
  prenom?: string;
  telephone?: string;
  fonction: OuvrierFonction;
  tarifJournalier: number;
  statut: 'ACTIF' | 'INACTIF';
  archive: boolean;
}

export interface Pointage {
  id: string;
  ouvrierId: string;
  chantierId: string;
  date: string;
  archive: boolean;
}

export interface AvanceOuvrier {
  id: string;
  ouvrierId: string;
  montant: number;
  date: string;
  paieId?: string;
  archive: boolean;
}

export interface Paie {
  id: string;
  ouvrierId: string;
  chantierId: string;
  periodeDebut: string;
  periodeFin: string;
  joursTravailles: number;
  montantDu: number;
  avancesDeduites: number;
  montantNet: number;
  statut: PaieStatut;
  dateVersement?: string;
  archive: boolean;
}

export interface DocumentGenere {
  id: string;
  type: DocumentType;
  numero?: string;
  chantierId: string;
  clientId: string;
  montant: number;
  donneesSnapshot: Record<string, unknown>;
  pdfUrl?: string;
  date: string;
  archive: boolean;
}

export interface Media {
  id: string;
  chantierId: string;
  etapeId?: string;
  type: MediaType;
  url: string;
  dureeSecondes?: number;
  date: string;
  archive: boolean;
}

export interface DashboardStats {
  chantiersActifs: number;
  totalPaiementsRecus: number;
  totalDepenses: number;
  resteARecevoirGlobal: number;
}

export type UniteDevis =
  | 'kg' | 't' | 'bottes' | 'camion' | 'sac'
  | 'u' | 'm' | 'm2' | 'm3' | 'forfait' | 'FCFA';

export const UNITES_DEVIS: { value: UniteDevis; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 't', label: 'tonne' },
  { value: 'bottes', label: 'bottes' },
  { value: 'camion', label: 'camion' },
  { value: 'sac', label: 'sac' },
  { value: 'u', label: 'unité' },
  { value: 'm', label: 'm' },
  { value: 'm2', label: 'm²' },
  { value: 'm3', label: 'm³' },
  { value: 'forfait', label: 'forfait' },
  { value: 'FCFA', label: 'FCFA' },
];

export type Devis = {
  id: string;
  chantier_id: string;
  titre: string;
  date: string;
  notes: string | null;
  created_at: string;
};

export type DevisLigne = {
  id: string;
  devis_id: string;
  section: string | null;
  designation: string;
  quantite: number;
  unite: UniteDevis;
  prix_unitaire: number | null;
  ordre: number;
};

// Document libre (saisie façon traitement de texte), cf. 0013_documents_libres.sql
export type BlocType = 'titre' | 'texte' | 'gras';

export interface BlocDocument {
  type: BlocType;
  texte: string;
}

export interface DocumentLibre {
  id: string;
  chantierId: string | null;
  nom: string;
  blocs: BlocDocument[];
  dateCreation: string;
  dateModification: string;
  archive: boolean;
}