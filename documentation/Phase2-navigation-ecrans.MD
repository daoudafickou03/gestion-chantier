# Phase 2 — Conception
## Structure de navigation et spécifications des écrans

Conforme aux contraintes UX de la Phase 1 (section 7) : simplicité, gros boutons, formulaires courts, peu d'étapes, navigation intuitive.

---

## 1. Principe de navigation

**Navigation par onglets (bottom tab bar)**, limitée à l'essentiel — 4 onglets maximum, conformément aux bonnes pratiques mobiles (au-delà, la navigation devient confuse pour un usage rapide sur le terrain) :

```
┌─────────┬─────────┬─────────┬─────────┐
│ Accueil │Chantiers│ Clients │Ouvriers │
└─────────┴─────────┴─────────┴─────────┘
```

**Pourquoi pas un onglet "Documents" séparé ?**
Les documents (décharge, reçu, facture) sont toujours rattachés à un chantier précis — il est plus logique et plus rapide d'y accéder depuis la fiche du chantier concerné, plutôt que de chercher un chantier dans une liste de documents indépendante. Cela évite un onglet supplémentaire et respecte la structure entité-relation déjà définie (Document appartient à un Chantier).

**Bouton d'action rapide (FAB — Floating Action Button)**
Présent sur l'écran d'accueil, il ouvre un menu compact avec les 4 actions les plus fréquentes, conformément à la section 5.2 de la Phase 1 : *Nouveau chantier / Ajouter une dépense / Ajouter un paiement / Faire un pointage*. Cela évite au maçon de naviguer plusieurs écrans pour une action courante.

---

## 2. Arborescence des écrans

```
Connexion
  └─ Mot de passe oublié

Accueil (Tableau de bord)
  ├─ [FAB] Nouveau chantier
  ├─ [FAB] Ajouter une dépense
  ├─ [FAB] Ajouter un paiement
  └─ [FAB] Faire un pointage

Chantiers (liste + recherche + filtre statut)
  └─ Détail Chantier
       ├─ Onglet Infos (montant prévu, dates, statut, adresse)
       ├─ Onglet Travaux (étapes)
       │    └─ Détail étape (statut, montant, médias)
       ├─ Onglet Dépenses
       │    └─ Formulaire Nouvelle dépense
       ├─ Onglet Paiements
       │    └─ Formulaire Nouveau paiement
       ├─ Onglet Ouvriers & Pointages
       │    ├─ Pointage rapide du jour
       │    └─ Historique des pointages
       ├─ Onglet Documents
       │    ├─ Générer Décharge / Reçu / Facture
       │    ├─ Prévisualisation
       │    └─ Partage (WhatsApp)
       └─ Onglet Médias
            └─ Galerie photos/vidéos

Clients (liste + recherche)
  └─ Détail Client
       ├─ Infos (téléphone, WhatsApp, adresse, notes)
       └─ Liste de ses chantiers (raccourci)

Ouvriers (liste + recherche)
  └─ Détail Ouvrier
       ├─ Infos (fonction, tarif journalier)
       ├─ Historique d'intervention (chantiers, pointages)
       └─ Paies (calcul, statut, versement)

Paramètres (accessible depuis Accueil)
  ├─ Compte
  ├─ Changer le mot de passe
  └─ Déconnexion
```

---

## 3. Spécifications des écrans clés

### 3.1 Connexion
| Élément | Détail |
|---|---|
| Champs | Email, mot de passe |
| Actions | Se connecter, "Mot de passe oublié ?" |
| Comportement | Message d'erreur clair si identifiants invalides ou réseau indisponible |

### 3.2 Accueil (Tableau de bord)
| Élément | Détail |
|---|---|
| Indicateurs affichés | Nombre de chantiers actifs, total paiements reçus (période courante), total dépenses, montant restant à recevoir |
| Actions rapides | Bouton FAB → Nouveau chantier / Dépense / Paiement / Pointage |
| Format | Cartes larges, chiffres bien visibles, peu de texte |

### 3.3 Liste Chantiers
| Élément | Détail |
|---|---|
| Affichage | Nom du chantier, client, statut (badge coloré), montant restant à recevoir |
| Filtres | Par statut (À venir / En cours / Suspendu / Terminé) |
| Recherche | Par nom de chantier ou nom de client |
| Action | Bouton "+" pour créer un nouveau chantier |

### 3.4 Détail Chantier
| Élément | Détail |
|---|---|
| En-tête | Nom, client, statut modifiable, solde résumé (reste à recevoir / solde opérationnel) |
| Navigation interne | Onglets horizontaux : Infos / Travaux / Dépenses / Paiements / Ouvriers / Documents / Médias |
| Actions fréquentes | Accessibles directement depuis chaque onglet (ex. "+" pour ajouter une dépense depuis l'onglet Dépenses) |

### 3.5 Pointage rapide
| Élément | Détail |
|---|---|
| Objectif | Pointer en quelques secondes tous les ouvriers présents sur un chantier, un jour donné |
| Interface | Liste des ouvriers déjà associés au chantier, chacun avec une case à cocher "présent aujourd'hui" |
| Comportement | Un tap = un pointage enregistré ; la date du jour est pré-remplie ; blocage automatique si un pointage existe déjà pour (ouvrier, chantier, date) |
| Accès | Depuis l'onglet Ouvriers & Pointages du chantier, et depuis le FAB de l'accueil (sélection du chantier en une étape) |

### 3.6 Formulaire Nouvelle dépense
| Élément | Détail |
|---|---|
| Champs | Chantier (pré-rempli si on vient d'un chantier), catégorie, description, quantité, prix unitaire, montant (calculé auto ou saisi), date, fournisseur, commentaire |
| Comportement | Le montant se calcule automatiquement dès que quantité et prix unitaire sont renseignés, mais reste modifiable manuellement |

### 3.7 Formulaire Nouveau paiement
| Élément | Détail |
|---|---|
| Champs | Chantier (pré-rempli si applicable), montant, type (Avance / Paiement / Règlement final), mode (Espèces / Wave / Orange Money / Virement / Autre), date, motif, référence |
| Comportement | Après enregistrement, affichage immédiat du nouveau "reste à recevoir" du chantier |

### 3.8 Génération de document
| Élément | Détail |
|---|---|
| Étape 1 | Choisir le type (Décharge / Reçu / Facture) |
| Étape 2 | Prévisualisation des données reprises automatiquement (aucune ressaisie) |
| Étape 3 | Génération du PDF |
| Étape 4 | Partage direct vers WhatsApp (share sheet native) |
| Règle | Une fois généré, le document est figé (snapshot) ; toute correction nécessite une nouvelle génération, jamais une modification de l'existant |

### 3.9 Paie (depuis fiche Ouvrier)
| Élément | Détail |
|---|---|
| Affichage | Jours travaillés sur la période, montant dû, avances déjà déduites, montant net à verser |
| Action | "Marquer comme versé" → statut passe à "Payé" et une Dépense est automatiquement créée sur le chantier concerné |
| Cas multi-chantiers | Une ligne de paie distincte par chantier si l'ouvrier a travaillé sur plusieurs chantiers dans la période (conforme au modèle de données validé) |

---

## 4. Ce qui reste hors écran principal (accessible mais secondaire)

- Ajout/modification de client et d'ouvrier : formulaires courts, accessibles depuis leurs listes respectives ou directement depuis le formulaire de création de chantier ("+ Nouveau client" en ligne).
- Paramètres et déconnexion : regroupés dans un écran simple, accessible depuis l'icône profil sur l'Accueil.

---

## 5. Cohérence avec les contraintes UX

- **Pas plus de 4 onglets** → navigation simple à mémoriser.
- **FAB pour les actions fréquentes** → 1 à 2 taps pour toute action courante (pointage, dépense, paiement).
- **Formulaires courts** → champs pré-remplis autant que possible (chantier, client, date du jour).
- **Pas d'écran de type "tableau comptable complexe"** → les soldes sont toujours résumés en 2-3 chiffres clés, jamais en tableau détaillé par défaut.

---

## 7. Wireframes validés

Les écrans suivants ont été prototypés visuellement et validés lors des échanges de conception (Phase 3) :

- Accueil (tableau de bord + actions rapides)
- Pointage rapide
- Détail Chantier (en-tête + onglets)
- Formulaire Nouvelle dépense
- Génération de document (sélection type + aperçu + partage)
- Liste Clients
- Liste Ouvriers
- Fiche Ouvrier avec calcul de paie (jours travaillés, avances déduites, net à verser)
- Galerie Médias (filtrée par étape)

Ces wireframes suivent les règles du design system (Phase 3 — voir `phase3-design-system.md`) : contraste fort pour la lisibilité en extérieur, zones tactiles larges, couleurs sémantiques pour les statuts.

Écrans restants non encore wireframés, à couvrir si besoin en Phase 4 au fur et à mesure du développement : formulaire Nouveau chantier, formulaire Nouveau paiement, écran Étapes/Travaux détaillé, Paramètres/Compte.

---