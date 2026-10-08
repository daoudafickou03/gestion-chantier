# Phase 2 — Conception
## Architecture technique

---

## 1. Vue d'ensemble

| Brique | Choix retenu |
|---|---|
| Framework mobile | React Native (TypeScript), Android + iOS |
| Backend | Supabase (BaaS) — PostgreSQL managé, Auth, Storage, API auto-générée |
| Base de données | PostgreSQL (fournie par Supabase) |
| Génération de PDF | Côté serveur (fonction Supabase Edge Function), PDF stocké dans Supabase Storage |
| Stockage médias | Supabase Storage, compression photo côté mobile avant upload, vidéos limitées en durée |
| Partage documents | Share sheet native du téléphone (React Native Share API) vers WhatsApp |
| Connectivité | En ligne avec tolérance réseau limitée (retry automatique, cache de lecture) — pas de synchronisation offline complète |

---

## 2. Justification synthétique

- **React Native** : un seul code source pour Android + iOS (D2), écosystème JS/TS riche pour les besoins du MVP (formulaires, partage, PDF), adapté à une UI simple et standard plutôt qu'un design très personnalisé.
- **Supabase** : couvre en une seule brique la base de données relationnelle (adaptée au modèle entité-relation déjà conçu), l'authentification (D — compte propriétaire unique pour le MVP), et le stockage de fichiers (documents PDF + médias). Réduit fortement le temps de développement et le coût d'infrastructure par rapport à un backend sur-mesure, ce qui est cohérent avec un MVP volontairement limité.
- **PDF côté serveur** : garantit un rendu fiable et cohérent avec le principe de snapshot déjà acté (un document généré ne change jamais rétroactivement).
- **Pas de synchronisation offline complète** : cohérent avec D1 — le réseau est lent/instable mais jamais totalement absent, donc une simple API REST avec tolérance aux coupures suffit, sans la complexité d'une base locale synchronisée.

---

## 3. Schéma logique des flux principaux

**Création d'un document (ex. facture) :**
```
App mobile (React Native)
   → envoie les données du chantier/client au backend
   → Supabase Edge Function génère le PDF
   → PDF stocké dans Supabase Storage
   → URL du PDF renvoyée à l'app
   → App ouvre la share sheet native
   → Partage vers WhatsApp
```

**Upload d'une photo de chantier :**
```
App mobile
   → compression de l'image (côté mobile)
   → upload vers Supabase Storage
   → URL enregistrée sur l'entité Media (liée au chantier/étape)
```

**Pointage d'un ouvrier :**
```
App mobile
   → requête API (via client Supabase) : INSERT Pointage
   → contrainte d'unicité (ouvrier_id, chantier_id, date) appliquée au niveau base de données
   → en cas de réseau instable : retry automatique, message clair si échec
```

---

## 4. Logique métier côté base de données

Certaines règles métier critiques seront implémentées directement au niveau de PostgreSQL (fonctions et triggers), plutôt que dans l'application mobile, pour garantir leur application systématique quelle que soit l'origine de la requête :

- calcul automatique de `montant` (Depense) quand `quantite` et `prix_unitaire` sont fournis ;
- calcul automatique de `jours_travailles`, `montant_du`, `avances_deduites`, `montant_net` (Paie) ;
- génération automatique de la dépense liée lors du versement d'une paie (règle métier 8) ;
- génération et incrémentation du numéro de facture annuel (`FAC-AAAA-NNN`) ;
- application de la contrainte d'unicité du pointage.

Cette approche évite les incohérences si, plus tard, d'autres clients (web, autre app) viennent interroger la même base.

---