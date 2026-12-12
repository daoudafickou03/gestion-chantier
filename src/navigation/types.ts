// Types des paramètres de navigation, par pile. Un fichier par pile
// au fur et à mesure que les modules sont développés (ChantiersStackParamList,
// OuvriersStackParamList viendront avec leurs modules respectifs).

export type ClientsStackParamList = {
  ClientList: undefined;
  ClientDetail: { clientId: string };
  ClientForm: { clientId?: string }; // absent = création, présent = édition
};

// Partagé entre ChantierDetailScreen (état local des onglets) et les
// raccourcis qui doivent atterrir directement sur un onglet précis
// (ex. FAB Accueil "Faire un pointage" -> onglet Ouvriers).
export type ChantierDetailTab =
  | 'Infos'
  | 'Travaux'
  | 'Dépenses'
  | 'Paiements'
  | 'Ouvriers'
  | 'Documents'
  | 'Médias';

export type ChantiersStackParamList = {
  ChantierList: undefined;
  ChantierDetail: { chantierId: string; initialTab?: ChantierDetailTab };
  // clientId : pré-rempli quand on crée un chantier depuis la fiche d'un client.
  ChantierForm: { chantierId?: string; clientId?: string };
  ChantierClientPicker: undefined;
  EtapeForm: { chantierId: string; etapeId?: string };
  ChantierOuvrierPicker: { chantierId: string };
  DepenseForm: { chantierId: string; depenseId?: string };
  PaiementForm: { chantierId: string; paiementId?: string };
  DocumentLibreEditor: {
    chantierId?: string;
    documentId?: string;
    returnToDashboard?: boolean;
  };
};

export type OuvriersStackParamList = {
  OuvrierList: undefined;
  OuvrierDetail: { ouvrierId: string };
  OuvrierForm: { ouvrierId?: string };
  Paie: { ouvrierId: string };
};

// Action déclenchée depuis le FAB Accueil, en attente du choix d'un
// chantier (cf. phase2-navigation-ecrans.md : "sélection du chantier en
// une étape").
export type AccueilAction = 'DEPENSE' | 'PAIEMENT' | 'POINTAGE';

export type AccueilStackParamList = {
  Dashboard: undefined;
  AccueilChantierPicker: { action: AccueilAction };
};