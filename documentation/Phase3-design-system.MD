# Phase 3 — UX/UI
## Design system

Ce design system découle directement des contraintes déjà actées en Phase 1 : simplicité, gros boutons, lisibilité sur smartphone, usage en extérieur (chantier, lumière du jour souvent forte).

---

## 1. Principe directeur : lisibilité en extérieur

C'est la contrainte la plus spécifique à ce projet et souvent oubliée dans un design system générique : **l'application sera consultée en plein soleil, sur un chantier, parfois avec les mains sales ou gantées.** Cela impose deux règles non négociables :

1. **Contraste fort partout** — pas de texte gris clair sur fond blanc, pas de badges pastel à faible contraste. On privilégie des couleurs pleines et foncées pour le texte, même là où un design system "de bureau" utiliserait des tons plus doux.
2. **Zones tactiles larges** — 44px minimum de hauteur pour tout élément cliquable (déjà une bonne pratique mobile générale, mais critique ici).

---

## 2. Couleurs

### Couleur d'accent
Une teinte terracotta/brique, qui évoque naturellement le métier (brique, terre, chantier) tout en restant professionnelle — et suffisamment saturée pour rester lisible en plein jour.

| Rôle | Couleur | Usage |
|---|---|---|
| Accent principal | `#C1440E` (terracotta) | Boutons principaux, éléments actifs, onglet sélectionné |
| Accent (fond clair) | `#FBE9E1` | Fond de badge/carte liée à l'accent |

### Couleurs neutres
| Rôle | Couleur | Usage |
|---|---|---|
| Texte principal | `#1A1A18` | Quasi-noir, jamais de gris clair pour du texte important |
| Texte secondaire | `#5B5A54` | Labels, sous-titres — reste lisible en extérieur |
| Fond de page | `#F5F3EF` | Sable clair, chaleureux, pas blanc pur (moins de reflet) |
| Cartes / surfaces | `#FFFFFF` | Cartes, champs de formulaire |
| Bordures | `#DAD7CE` | Séparateurs discrets |

### Couleurs sémantiques (statuts)
Cohérentes avec les statuts définis dans le modèle de données (chantier, étape, paie) :

| Statut | Couleur | Fond badge |
|---|---|---|
| Succès / Terminé / Payé | `#2E7D32` (vert) | `#E8F5E9` |
| En cours / Actif | `#C1440E` (terracotta) | `#FBE9E1` |
| Attention / Partiel / À venir | `#B8860B` (ambre foncé) | `#FDF3DC` |
| Alerte / Suspendu / Non payé | `#B3261E` (rouge) | `#FBEAE9` |
| Neutre / Archivé | `#5B5A54` (gris) | `#EDEBE5` |

> Toutes ces couleurs sont volontairement plus foncées/saturées que des tons pastel classiques, pour rester lisibles en extérieur (cf. principe directeur).

---

## 3. Typographie

Police système native (San Francisco sur iOS, Roboto sur Android) — pas de police custom à charger, pour garder l'app légère et rapide, cohérent avec la contrainte "réseau limité".

| Style | Taille | Graisse | Usage |
|---|---|---|---|
| Titre d'écran (H1) | 22px | Medium (500) | En-tête d'écran |
| Titre de section (H2) | 18px | Medium (500) | Titres de carte, sections |
| Corps de texte | 16px | Regular (400) | Texte courant, labels de formulaire |
| Texte secondaire | 13-14px | Regular (400) | Sous-titres, métadonnées |
| Chiffre clé (métrique) | 24px | Medium (500) | Montants, indicateurs du tableau de bord |

**Règle stricte** : jamais de texte en dessous de 13px — la lisibilité en extérieur prime sur la densité d'information.

---

## 4. Espacements

Échelle simple à base de 4px :

| Token | Valeur | Usage |
|---|---|---|
| `space-xs` | 4px | Espacement interne fin |
| `space-sm` | 8px | Entre éléments proches (icône + texte) |
| `space-md` | 16px | Padding standard des cartes et écrans |
| `space-lg` | 24px | Séparation entre sections |
| `space-xl` | 32px | Marge de respiration en haut d'écran |

---

## 5. Composants de base

### Bouton principal
- Fond terracotta plein, texte blanc, hauteur 48px minimum, coins arrondis 8px.
- Un seul bouton principal par écran (l'action la plus importante).

### Bouton secondaire
- Contour terracotta ou gris, fond transparent, même hauteur.
- Utilisé pour les actions secondaires (annuler, partager).

### Carte métrique (tableau de bord)
- Fond blanc, coins arrondis 12px, padding 16px.
- Label en texte secondaire au-dessus, chiffre clé en dessous.

### Badge de statut
- Forme pilule (coins très arrondis), texte en couleur sémantique foncée sur fond clair de la même teinte (cf. tableau des couleurs sémantiques) — jamais de blanc sur couleur vive pour rester dans la logique "fond clair + texte foncé", plus doux visuellement et tout aussi lisible.

### Champ de formulaire
- Hauteur 48px minimum, fond blanc, bordure fine grise, label toujours visible au-dessus (jamais uniquement en placeholder, pour éviter la perte de repère une fois le champ rempli).

### Élément de liste (chantier, client, ouvrier)
- Ligne avec bordure basse fine plutôt que carte avec ombre — plus dense, plus rapide à scanner dans une longue liste.

### Bouton d'action rapide (FAB / grille d'actions)
- Icône + label court, disposés en grille 2 colonnes, zone tactile large (cf. écran Accueil déjà présenté).

### Barre de navigation (bas d'écran)
- 4 onglets maximum, icône + label, onglet actif en couleur d'accent, hauteur suffisante pour un tap confortable même avec des mains moins précises.

---

## 6. Icônes

Style outline (traits fins, pas de remplissage plein), cohérent et reconnaissable même à petite taille : bâtiment/chantier, personnes, reçu/facture, calendrier, photo, paramètres.

---

## 7. Cohérence avec les wireframes déjà validés

Les wireframes présentés précédemment (Accueil, Pointage rapide, Détail Chantier, Nouvelle dépense, Génération de document) suivent déjà cette structure de composants (cartes métriques, badges de statut, boutons pleins/contour, formulaires à labels visibles). Ce document formalise les règles pour que tous les écrans restants du développement (Phase 4) restent visuellement cohérents sans redécider ces choix à chaque écran.

---