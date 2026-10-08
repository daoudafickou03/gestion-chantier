// Formate un montant en FCFA conformément au format acté en Phase 1 (D9) :
// espace comme séparateur de milliers, pas de décimales.
export function formatFCFA(amount: number): string {
  const rounded = Math.round(amount);
  const withSpaces = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${withSpaces} FCFA`;
}

// Initiales utilisées pour les avatars ronds (cf. wireframes Liste Clients
// et Liste Ouvriers déjà validés).
export function getInitials(nom: string, prenom?: string): string {
  const first = nom?.trim()?.[0] ?? '';
  const second = prenom?.trim()?.[0] ?? nom?.trim()?.[1] ?? '';
  return (first + second).toUpperCase();
}

export type BadgeSemantic = 'success' | 'accent' | 'warning' | 'danger' | 'neutral';

// Mapping unique statut -> libellé + couleur sémantique, réutilisé par
// la liste et le détail Chantier (cf. phase3-design-system.md section 2).
const CHANTIER_STATUT_META: Record<
  'A_VENIR' | 'EN_COURS' | 'SUSPENDU' | 'TERMINE',
  { label: string; semantic: BadgeSemantic }
> = {
  A_VENIR: { label: 'À venir', semantic: 'warning' },
  EN_COURS: { label: 'En cours', semantic: 'accent' },
  SUSPENDU: { label: 'Suspendu', semantic: 'danger' },
  TERMINE: { label: 'Terminé', semantic: 'success' },
};

export function getChantierStatutMeta(statut: keyof typeof CHANTIER_STATUT_META) {
  return CHANTIER_STATUT_META[statut];
}

const ETAPE_STATUT_META: Record<
  'A_FAIRE' | 'EN_COURS' | 'TERMINE',
  { label: string; semantic: BadgeSemantic }
> = {
  A_FAIRE: { label: 'À faire', semantic: 'neutral' },
  EN_COURS: { label: 'En cours', semantic: 'accent' },
  TERMINE: { label: 'Terminé', semantic: 'success' },
};

export function getEtapeStatutMeta(statut: keyof typeof ETAPE_STATUT_META) {
  return ETAPE_STATUT_META[statut];
}

export const OUVRIER_FONCTION_LABELS: Record<
  'MACON' | 'FERRAILLEUR' | 'COFFREUR' | 'MANOEUVRE' | 'CARRELEUR' | 'PEINTRE' | 'AUTRE',
  string
> = {
  MACON: 'Maçon',
  FERRAILLEUR: 'Ferrailleur',
  COFFREUR: 'Coffreur',
  MANOEUVRE: 'Manœuvre',
  CARRELEUR: 'Carreleur',
  PEINTRE: 'Peintre',
  AUTRE: 'Autre',
};

export const DEPENSE_CATEGORIE_LABELS: Record<
  'MATERIAUX' | 'TRANSPORT' | 'MAIN_OEUVRE' | 'MATERIEL' | 'AUTRE',
  string
> = {
  MATERIAUX: 'Matériaux',
  TRANSPORT: 'Transport',
  MAIN_OEUVRE: "Main-d'œuvre",
  MATERIEL: 'Matériel',
  AUTRE: 'Autre',
};

// Date du jour au format AAAA-MM-JJ, cohérent avec le type `date` de
// PostgreSQL (pas d'heure, pas de fuseau à gérer pour l'usage MVP).
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// Lundi de la semaine en cours, au format AAAA-MM-JJ — période par défaut
// pour le calcul de paie, cohérent avec "paiement chaque samedi" (Phase 1).
export function lundiDeLaSemaine(): string {
  const now = new Date();
  const jour = now.getDay(); // 0 = dimanche, 1 = lundi...
  const decalage = jour === 0 ? -6 : 1 - jour;
  const lundi = new Date(now);
  lundi.setDate(now.getDate() + decalage);
  return lundi.toISOString().slice(0, 10);
}

export const PAIEMENT_TYPE_LABELS: Record<
  'AVANCE' | 'PAIEMENT' | 'REGLEMENT_FINAL',
  string
> = {
  AVANCE: 'Avance',
  PAIEMENT: 'Paiement',
  REGLEMENT_FINAL: 'Règlement final',
};

export const PAIEMENT_MODE_LABELS: Record<
  'ESPECES' | 'WAVE' | 'ORANGE_MONEY' | 'VIREMENT' | 'AUTRE',
  string
> = {
  ESPECES: 'Espèces',
  WAVE: 'Wave',
  ORANGE_MONEY: 'Orange Money',
  VIREMENT: 'Virement',
  AUTRE: 'Autre',
};