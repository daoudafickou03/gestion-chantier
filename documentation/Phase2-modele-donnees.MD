# Phase 2 — Conception
## Modèle de données

Ce document traduit les règles métier et décisions de la Phase 1 en entités, attributs et relations. Il sert de base à l'architecture technique et aux contrats API à venir.

---

## 1. Vue d'ensemble des entités

| Entité | Rôle |
|---|---|
| Utilisateur | Compte propriétaire (mono-utilisateur pour le MVP) |
| Client | Client du maçon |
| Chantier | Chantier rattaché à un client |
| Etape | Étape de travaux d'un chantier |
| Depense | Dépense rattachée à un chantier |
| Paiement | Paiement reçu, rattaché à un chantier et un client |
| Ouvrier | Ouvrier réutilisable sur plusieurs chantiers |
| Pointage | Présence d'un ouvrier sur un chantier à une date |
| AvanceOuvrier | Avance sur salaire versée à un ouvrier |
| Paie | Calcul de paie d'un ouvrier sur une période |
| Document | Décharge, reçu ou facture générés |
| Media | Photo ou vidéo rattachée à un chantier / une étape |

---

## 2. Détail des entités

### 2.1 Utilisateur
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| nom | string | requis |
| email | string | requis, unique |
| mot_de_passe_hash | string | requis |
| telephone | string | optionnel |
| date_creation | datetime | auto |

> Mono-utilisateur pour le MVP (D — non numérotée mais actée dans le contexte). L'entité est prévue dès maintenant pour ne pas casser le modèle en V3 (multi-utilisateurs).

---

### 2.2 Client
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| nom | string | requis |
| prenom | string | optionnel |
| telephone | string | requis |
| whatsapp | string | optionnel (souvent = téléphone) |
| adresse | string | optionnel |
| notes | text | optionnel |
| archive | boolean | défaut : false (D6) |
| date_creation | datetime | auto |

---

### 2.3 Chantier
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| client_id | UUID | FK → Client, requis |
| nom | string | requis |
| type_travaux | string | optionnel |
| montant_prevu | decimal | requis, ≥ 0 |
| adresse | string | optionnel |
| latitude / longitude | decimal | optionnel |
| date_debut | date | optionnel |
| date_fin_prevue | date | optionnel |
| description | text | optionnel |
| statut | enum | À venir / En cours / Suspendu / Terminé |
| archive | boolean | défaut : false (D6) |
| date_creation | datetime | auto |

**Champs calculés (non stockés, ou recalculés) :**
- `total_recu` = somme des Paiements du chantier
- `reste_a_recevoir` = montant_prevu − total_recu
- `total_depenses` = somme des Dépenses du chantier
- `solde_operationnel` = total_recu − total_depenses

---

### 2.4 Etape (Travaux)
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| chantier_id | UUID | FK → Chantier, requis |
| nom | string | requis (ex. Fondation, Dallage...) |
| description | text | optionnel |
| montant_prevu | decimal | optionnel |
| date_debut | date | optionnel |
| date_fin | date | optionnel |
| statut | enum | À faire / En cours / Terminé |
| observations | text | optionnel |
| archive | boolean | défaut : false |

---

### 2.5 Depense
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| chantier_id | UUID | FK → Chantier, requis |
| categorie | enum | Matériaux / Transport / Main-d'œuvre / Matériel / Autre |
| description | string | requis |
| quantite | decimal | optionnel |
| prix_unitaire | decimal | optionnel |
| montant | decimal | requis — calculé auto si quantite et prix_unitaire fournis, sinon saisi directement |
| date | date | requis |
| fournisseur | string | optionnel |
| commentaire | text | optionnel |
| origine_paie_id | UUID | FK → Paie, nullable (renseigné si la dépense provient d'un versement de paie, D5/règle 8) |
| archive | boolean | défaut : false |

---

### 2.6 Paiement
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| chantier_id | UUID | FK → Chantier, requis |
| client_id | UUID | FK → Client, requis (redondant avec chantier.client_id mais dénormalisé pour requêtes rapides côté client) |
| montant | decimal | requis, > 0 |
| type | enum | Avance / Paiement / Règlement final |
| mode | enum | Espèces / Wave / Orange Money / Virement / Autre |
| date | date | requis |
| motif | string | optionnel |
| reference | string | optionnel |
| commentaire | text | optionnel |
| archive | boolean | défaut : false |

---

### 2.7 Ouvrier
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| nom | string | requis |
| prenom | string | optionnel |
| telephone | string | optionnel |
| fonction | enum | Maçon / Ferrailleur / Coffreur / Manœuvre / Carreleur / Peintre / Autre |
| tarif_journalier | decimal | requis, > 0 (en FCFA, D9) |
| statut | enum | Actif / Inactif |
| archive | boolean | défaut : false |

---

### 2.8 Pointage
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| ouvrier_id | UUID | FK → Ouvrier, requis |
| chantier_id | UUID | FK → Chantier, requis |
| date | date | requis |
| archive | boolean | défaut : false |

**Contrainte d'unicité forte (règle métier 5) :**
`UNIQUE(ouvrier_id, chantier_id, date)` — un seul pointage possible pour cette combinaison (D4 : un pointage = une journée pleine, pas de demi-journée).

---

### 2.9 AvanceOuvrier
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| ouvrier_id | UUID | FK → Ouvrier, requis |
| montant | decimal | requis, > 0 |
| date | date | requis |
| paie_id | UUID | FK → Paie, nullable — renseigné une fois l'avance déduite d'une paie (D5) |
| archive | boolean | défaut : false |

> Entité séparée plutôt qu'un simple statut sur Paie : permet de tracer plusieurs avances entre deux versements de paie et de les déduire automatiquement au calcul suivant (D5).

---

### 2.10 Paie
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| ouvrier_id | UUID | FK → Ouvrier, requis |
| chantier_id | UUID | FK → Chantier, nullable (un ouvrier peut être payé pour du travail réparti sur plusieurs chantiers dans la même période — à confirmer, voir remarque) |
| periode_debut | date | requis |
| periode_fin | date | requis |
| jours_travailles | integer | calculé à partir des Pointages de la période |
| montant_du | decimal | calculé = jours_travailles × tarif_journalier |
| avances_deduites | decimal | calculé = somme des AvanceOuvrier non compensées de l'ouvrier |
| montant_net | decimal | calculé = montant_du − avances_deduites |
| statut | enum | À payer / Payé / Partiellement payé / Non payé / Avance |
| date_versement | date | nullable, renseigné au paiement effectif |
| archive | boolean | défaut : false |

**Remarque à clarifier en Phase 2 (question ouverte) :** si un ouvrier travaille sur plusieurs chantiers dans la même semaine, la paie doit-elle être **une entrée par chantier** (plusieurs petites paies, chacune génère sa propre dépense sur le bon chantier) ou **une entrée globale** avec répartition ensuite ? Je recommande **une Paie par (ouvrier, chantier, période)** — c'est-à-dire que si un ouvrier travaille sur 2 chantiers la même semaine, on aura 2 lignes de Paie distinctes. Cela respecte naturellement la règle "une paie versée devient une dépense du chantier" (règle 8) sans calcul de répartition complexe. Cette approche sera confirmée en Phase 2 avancée.

---

### 2.11 Document
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| type | enum | Décharge / Reçu / Facture |
| numero | string | requis pour Facture uniquement — format `FAC-AAAA-NNN` (D7), unique |
| chantier_id | UUID | FK → Chantier, requis |
| client_id | UUID | FK → Client, requis |
| montant | decimal | requis |
| donnees_snapshot | JSON | copie figée des données au moment de la génération (ENF-10 : cohérence garantie même si le chantier évolue ensuite) |
| pdf_url | string | chemin/URL du fichier généré |
| date | date | requis |
| archive | boolean | défaut : false |

---

### 2.12 Media
| Champ | Type | Contraintes |
|---|---|---|
| id | UUID | PK |
| chantier_id | UUID | FK → Chantier, requis |
| etape_id | UUID | FK → Etape, nullable |
| type | enum | Photo / Vidéo |
| url | string | requis |
| duree_secondes | integer | nullable, applicable aux vidéos uniquement (limite 30-60s, D8) |
| date | date | requis |
| archive | boolean | défaut : false |

---

## 3. Relations (résumé)

| Relation | Cardinalité |
|---|---|
| Utilisateur → Client | 1 → N |
| Client → Chantier | 1 → N |
| Chantier → Etape | 1 → N |
| Chantier → Depense | 1 → N |
| Chantier → Paiement | 1 → N |
| Client → Paiement | 1 → N (dénormalisé) |
| Chantier ↔ Ouvrier | N ↔ N (via Pointage) |
| Ouvrier → Pointage | 1 → N |
| Chantier → Pointage | 1 → N |
| Ouvrier → AvanceOuvrier | 1 → N |
| Ouvrier → Paie | 1 → N |
| Chantier → Paie | 1 → N |
| Paie → AvanceOuvrier | 1 → N (avances compensées par cette paie) |
| Paie → Depense | 1 → 1 (dépense générée au versement) |
| Chantier → Document | 1 → N |
| Client → Document | 1 → N |
| Chantier → Media | 1 → N |
| Etape → Media | 1 → N (optionnel) |

---

## 4. Diagramme entité-relation

Voir le fichier séparé `phase2-erd.mermaid` pour la représentation visuelle du modèle.

---

## 5. Points validés (mise à jour suite aux échanges)

| Point | Décision confirmée |
|---|---|
| **Paie multi-chantiers** | Une **Paie distincte par (ouvrier, chantier, période)**. Si un ouvrier travaille sur 2 chantiers dans la même semaine, il y aura 2 lignes de Paie, chacune générant sa propre Dépense sur le bon chantier. Pas de calcul de répartition à gérer. |
| **Client sur Chantier** | Le `client_id` d'un chantier est **figé dès la création** et ne peut plus être modifié. Cela garantit que `Paiement.client_id` reste toujours cohérent avec `Chantier.client_id`, sans risque de désynchronisation. |
| **Archivage (soft delete)** | Confirmé conformément à D6 (Phase 1) : aucune suppression définitive n'est jamais proposée dans l'interface, y compris pour un futur profil administrateur. Le champ `archive` s'applique à toutes les entités. |
| **Snapshot des documents** | Confirmé : `donnees_snapshot` fige les données au moment de la génération. Un document déjà généré (décharge, reçu, facture) **ne change jamais rétroactivement**, même si les données sources (paiement, montant, etc.) sont corrigées après coup. Pour refléter une correction, il faut générer un **nouveau document** (ex. facture rectificative), jamais modifier l'ancien. |

Ce point sur les documents a une conséquence importante à noter pour la Phase 2 (écrans) : il faudra prévoir, dans l'interface de génération de documents, un moyen simple de créer une version corrigée (par exemple un bouton "Générer une nouvelle version" plutôt qu'un "Modifier"), pour rester cohérent avec cette règle d'intégrité.

---

## 6. Modèle de données validé — prochaine étape

Le modèle de données est maintenant stabilisé. Les prochaines étapes de la Phase 2 sont :

1. **Architecture technique** : choix du framework mobile (React Native vs Flutter), du backend (ex. Node.js/NestJS, ou solution type Supabase/Firebase pour accélérer le MVP), de la base de données, et du service de génération de PDF.
2. **Structure de navigation** : arborescence des écrans et flux de navigation.
3. **Spécifications des écrans** : contenu et comportement de chaque écran clé (tableau de bord, fiche chantier, formulaire de pointage, etc.).
4. **Contrats API** : endpoints, formats de requêtes/réponses.

Souhaites-tu qu'on enchaîne maintenant sur l'architecture technique (choix de stack), ou préfères-tu d'abord la structure de navigation et les écrans, qui peuvent être définis indépendamment de la stack ?

---

## 7. Écarts avec le schéma initial (mise à jour post-implémentation)

Ce modèle a été conçu avant le développement (Phase 2). Au fil de l'implémentation (Phase 4) et des corrections post-MVP, plusieurs éléments ont été ajoutés ou modifiés en base de données **sans jamais être reportés ici ni dans le diagramme `phase2-erd.mermaid`**. Cette section corrige cet oubli — le diagramme a été régénéré pour refléter fidèlement ce qui existe réellement en base.

| Élément | Statut | Raison |
|---|---|---|
| **Utilisateur** | Jamais créé comme table `public.utilisateur` | Le compte propriétaire unique du MVP est géré directement par Supabase Auth (`auth.users`), sans table applicative dédiée. La sécurité (RLS) s'appuie sur `auth.uid()` plutôt que sur une colonne `utilisateur_id`. |
| **ChantierOuvrier** (nouvelle entité) | Ajoutée lors du module Pointage | Non prévue en Phase 2. Nécessaire pour distinguer "quels ouvriers travaillent sur ce chantier" (affectation) de "qui était présent tel jour" (Pointage) — l'écran Pointage rapide a besoin d'une liste d'ouvriers à proposer, qui n'existait dans aucune table du schéma initial. |
| **AvanceOuvrier.chantierId** (nouveau champ) | Ajouté en correctif post-MVP (migration 0011) | Bug identifié : une avance sur salaire est de l'argent réellement dépensé mais n'était enregistrée nulle part comme dépense. Une avance est maintenant rattachée à un chantier, comme n'importe quelle dépense, et génère immédiatement une ligne dans Dépense. |
| **FactureCompteur** (nouvelle entité) | Ajoutée lors du module Documents | Anticipée conceptuellement en Phase 2 (phase2-api-rpc.md mentionnait "une table compteur_facture ou une séquence PostgreSQL") mais jamais formalisée comme entité dans le modèle ni dans le diagramme. Compteur atomique par année pour la numérotation `FAC-AAAA-NNN`. |
| **Etape.ordre** (nouveau champ) | Ajouté lors du module Chantiers/Travaux | Non prévu initialement. Permet de trier manuellement les étapes (fondation avant élévation, etc.) plutôt que par ordre alphabétique ou de création. |
| **Document.donneesSnapshot** | Confirmé conforme, précisé en `jsonb` | Le type exact (`jsonb` PostgreSQL) n'était pas spécifié en Phase 2 ; c'est le choix naturel pour un objet JSON interrogeable côté base. |
| **Paie.montantDu** et **Paie.avancesDeduites** | Présents en base, absents du diagramme initial | Ces deux champs intermédiaires du calcul (avant `montantNet`) étaient bien décrits dans le texte de la Phase 2 (section 2.10) mais n'avaient pas été reportés dans le diagramme Mermaid d'origine — simple oubli de synchronisation, corrigé ici. |
| **Media.dureeSecondes** | Présent en base, absent du diagramme initial | Même situation : décrit dans le texte (section 2.12) mais manquant dans le diagramme d'origine. |

**Leçon retenue pour la suite du projet** : à chaque ajout ou modification de table en base (via une nouvelle migration SQL), ce document et le diagramme `phase2-erd.mermaid` doivent être mis à jour dans la foulée, pas après coup. Un modèle de données qui ne reflète plus la réalité de la base perd sa valeur de référence.