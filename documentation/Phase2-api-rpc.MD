# Phase 2 — Conception
## Contrats API / Fonctions Supabase (RPC)

---

## 1. Principe général

Avec Supabase, deux mécanismes coexistent :

1. **API REST auto-générée (PostgREST)** — utilisée directement pour les opérations simples de type CRUD (créer, lire, modifier, archiver) sur les entités qui ne nécessitent pas de calcul particulier : Client, Ouvrier, Etape, Media, et lecture de Chantier/Depense/Paiement.
2. **Fonctions RPC personnalisées (PostgreSQL functions)** — utilisées pour toute opération qui implique un calcul, une règle métier transactionnelle, ou plusieurs écritures liées (ex. verser une paie qui crée aussi une dépense). Elles sont appelées depuis l'app via `supabase.rpc('nom_fonction', { params })`.

**Sécurité (Row Level Security)** : pour le MVP mono-utilisateur, une politique simple suffit — toutes les tables sont restreintes à l'utilisateur propriétaire authentifié (`auth.uid() = utilisateur_id` ou équivalent). Cela prépare néanmoins le terrain pour un futur multi-utilisateurs (V3) sans tout redéfinir.

---

## 2. Opérations CRUD standard (via PostgREST, pas de RPC nécessaire)

| Entité | Opérations | Remarque |
|---|---|---|
| Client | Créer, lire, modifier, archiver, rechercher (`ilike` sur nom/prénom) | — |
| Chantier | Créer, lire, modifier (sauf `client_id`, figé — cf. décision Phase 2), archiver, rechercher | `client_id` protégé par une contrainte : non modifiable après création (trigger `BEFORE UPDATE`) |
| Etape | Créer, lire, modifier, archiver | Rattachée à un chantier |
| Ouvrier | Créer, lire, modifier, archiver, rechercher | — |
| Media | Créer (après upload Storage), lire, archiver | Upload du fichier binaire géré séparément via Supabase Storage, puis insertion de la ligne Media avec l'URL |

---

## 3. Fonctions RPC métier

### 3.1 `get_dashboard_stats()`
**Usage** : écran Accueil.
**Entrée** : aucune (utilise l'utilisateur authentifié).
**Sortie** :
```json
{
  "chantiers_actifs": 4,
  "total_paiements_recus": 2450000,
  "total_depenses": 1380000,
  "reste_a_recevoir_global": 1120000
}
```

---

### 3.2 `get_chantier_solde(chantier_id UUID)`
**Usage** : en-tête de la fiche Chantier, et à chaque écran d'ajout de dépense/paiement pour affichage immédiat du solde à jour.
**Sortie** :
```json
{
  "montant_prevu": 3000000,
  "total_recu": 1800000,
  "reste_a_recevoir": 1200000,
  "total_depenses": 950000,
  "solde_operationnel": 850000
}
```

---

### 3.3 `enregistrer_depense(chantier_id, categorie, description, quantite, prix_unitaire, montant, date, fournisseur, commentaire)`
**Usage** : formulaire Nouvelle dépense.
**Comportement** :
- si `quantite` et `prix_unitaire` sont fournis, `montant` est recalculé automatiquement côté serveur (source de vérité unique, même si l'app a déjà pré-calculé côté client pour l'affichage) ;
- retourne la dépense créée + le nouveau solde du chantier (évite un second appel).

---

### 3.4 `enregistrer_paiement(chantier_id, client_id, montant, type, mode, date, motif, reference, commentaire)`
**Usage** : formulaire Nouveau paiement.
**Comportement** :
- vérifie que `client_id` correspond bien au `client_id` du chantier (cohérence, cf. décision "client figé") ;
- retourne le paiement créé + le nouveau solde du chantier.

---

### 3.5 `enregistrer_pointage(ouvrier_id, chantier_id, date)`
**Usage** : écran Pointage rapide.
**Comportement** :
- tente l'insertion ; si la contrainte d'unicité `(ouvrier_id, chantier_id, date)` est violée, retourne une erreur métier claire (`"Ouvrier déjà pointé sur ce chantier à cette date"`) plutôt qu'une erreur SQL brute — important pour l'affichage d'un message compréhensible côté app (ENF non-fonctionnelle "messages compréhensibles").

---

### 3.6 `annuler_pointage(pointage_id)`
**Usage** : correction d'une erreur de pointage (ex. tap accidentel).
**Comportement** : archive le pointage (soft delete, D6) plutôt que de le supprimer.

---

### 3.7 `calculer_paie(ouvrier_id, chantier_id, periode_debut, periode_fin)`
**Usage** : écran Paie — aperçu avant versement, sans écrire en base (fonction de lecture/calcul uniquement).
**Sortie** :
```json
{
  "jours_travailles": 5,
  "tarif_journalier": 5000,
  "montant_du": 25000,
  "avances_non_compensees": 5000,
  "montant_net": 20000
}
```

---

### 3.8 `verser_paie(ouvrier_id, chantier_id, periode_debut, periode_fin, date_versement)`
**Usage** : bouton "Marquer comme versé" sur l'écran Paie.
**Comportement (transactionnel — tout ou rien)** :
1. Crée l'enregistrement `Paie` avec les valeurs calculées (via la même logique que `calculer_paie`).
2. Marque les `AvanceOuvrier` non compensées de l'ouvrier comme rattachées à cette paie (`paie_id`).
3. Crée automatiquement une `Depense` sur le chantier concerné (catégorie "Main-d'œuvre", montant = `montant_net`), conformément à la règle métier 8.
4. Passe le statut de la Paie à "Payé".

Si une seule de ces étapes échoue, aucune n'est appliquée (transaction PostgreSQL).

---

### 3.9 `enregistrer_avance_ouvrier(ouvrier_id, montant, date)`
**Usage** : quand le maçon verse une avance à un ouvrier en dehors du cycle de paie normal.
**Comportement** : crée une `AvanceOuvrier` avec `paie_id = null` (sera automatiquement rattachée à la prochaine paie via `verser_paie`).

---

### 3.10 `generer_document(type, chantier_id, options)`
**Usage** : écran Génération de document (décharge / reçu / facture).
**Comportement** :
1. Récupère les données actuelles du chantier/client/travaux concernés.
2. Fige ces données dans `donnees_snapshot` (JSON).
3. Si `type = "Facture"`, appelle `prochain_numero_facture(annee)` pour obtenir le numéro séquentiel.
4. Déclenche la génération du PDF via une Edge Function dédiée (`generate-pdf`), qui reçoit le snapshot et retourne le fichier.
5. Stocke le PDF dans Supabase Storage, enregistre l'URL sur le Document.
**Sortie** : le Document créé, avec son `pdf_url`, prêt à être partagé.

---

### 3.11 `prochain_numero_facture(annee INT)`
**Usage** : appelée en interne par `generer_document`, jamais directement par l'app.
**Comportement** : incrémente un compteur par année (table `compteur_facture` ou séquence PostgreSQL réinitialisée manuellement chaque 1er janvier) et retourne le numéro formaté `FAC-AAAA-NNN`.

---

## 4. Triggers PostgreSQL (logique automatique, sans appel explicite depuis l'app)

| Trigger | Table | Déclencheur | Action |
|---|---|---|---|
| `trg_chantier_client_immutable` | Chantier | `BEFORE UPDATE` | Empêche la modification de `client_id` une fois le chantier créé |
| `trg_depense_calc_montant` | Depense | `BEFORE INSERT/UPDATE` | Recalcule `montant` si `quantite` et `prix_unitaire` sont renseignés |
| `trg_pointage_unique` | Pointage | Contrainte `UNIQUE` | Empêche un doublon (ouvrier, chantier, date) |

---

## 5. Edge Function dédiée

### `generate-pdf`
**Rôle** : reçoit un JSON (snapshot du document + type), génère le rendu HTML puis le PDF, et retourne le fichier binaire à stocker.
**Séparée du reste des RPC** car la génération de PDF est plus lourde en ressources qu'une fonction SQL classique — elle tourne comme une fonction serverless dédiée (Deno, sur l'infrastructure Supabase Edge Functions).

---

## 6. Résumé du mapping écran → fonction

| Écran | Fonction(s) appelée(s) |
|---|---|
| Accueil | `get_dashboard_stats()` |
| Détail Chantier (en-tête) | `get_chantier_solde(chantier_id)` |
| Nouvelle dépense | `enregistrer_depense(...)` |
| Nouveau paiement | `enregistrer_paiement(...)` |
| Pointage rapide | `enregistrer_pointage(...)`, `annuler_pointage(...)` |
| Paie (aperçu) | `calculer_paie(...)` |
| Paie (versement) | `verser_paie(...)` |
| Avance ouvrier | `enregistrer_avance_ouvrier(...)` |
| Génération de document | `generer_document(...)` (→ `prochain_numero_facture`, Edge Function `generate-pdf`) |

---