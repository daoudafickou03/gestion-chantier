# Phase 1 — Analyse
## Carnet de chantier numérique — Maçon indépendant

---

## 1. Acteurs

| Acteur | Description | Portée MVP |
|---|---|---|
| **Propriétaire (maçon)** | Utilisateur principal, unique compte dans le MVP. Crée et gère clients, chantiers, travaux, dépenses, paiements, ouvriers, pointages, paie, documents. | Oui |
| **Client** | N'utilise jamais l'application directement. Reçoit des documents via WhatsApp. Acteur "passif" / externe. | Indirect |
| **Ouvrier** | N'utilise jamais l'application. Ses données sont saisies par le maçon (pointage, paie). Acteur "passif" / externe. | Indirect |
| **Système (application)** | Effectue les calculs automatiques (soldes, jours travaillés, paie, totaux) et génère les documents. | Oui |

**Remarque :** dans ce MVP il n'existe qu'un seul acteur "actif" au sens strict — le maçon lui-même. C'est une simplification importante à garder en tête pour l'architecture (pas de gestion de rôles/permissions multiples pour l'instant).

---

## 2. Cas d'utilisation (Use Cases)

### Authentification
- UC1 : Se connecter
- UC2 : Se déconnecter
- UC3 : Réinitialiser son mot de passe

### Clients
- UC4 : Ajouter un client
- UC5 : Modifier un client
- UC6 : Consulter la fiche d'un client (avec ses chantiers)
- UC7 : Rechercher un client

### Chantiers
- UC8 : Créer un chantier (rattaché à un client)
- UC9 : Modifier un chantier
- UC10 : Changer le statut d'un chantier
- UC11 : Consulter la fiche d'un chantier (vue centrale : travaux, dépenses, paiements, ouvriers, documents, médias)
- UC12 : Rechercher un chantier

### Travaux
- UC13 : Ajouter une étape de travaux à un chantier
- UC14 : Modifier une étape (statut, dates, montant, observations)
- UC15 : Associer un média à une étape

### Dépenses
- UC16 : Enregistrer une dépense sur un chantier
- UC17 : Consulter l'historique des dépenses d'un chantier

### Paiements
- UC18 : Enregistrer un paiement (avance, paiement, règlement final)
- UC19 : Consulter l'historique des paiements et le reste à recevoir

### Ouvriers
- UC20 : Ajouter un ouvrier
- UC21 : Modifier un ouvrier
- UC22 : Consulter l'historique d'intervention d'un ouvrier

### Pointage
- UC23 : Pointer un ouvrier sur un chantier à une date donnée
- UC24 : Consulter les pointages d'un chantier / d'un ouvrier

### Paie
- UC25 : Calculer la paie d'un ouvrier sur une période
- UC26 : Enregistrer le versement d'une paie (génère automatiquement une dépense)
- UC27 : Consulter le statut de paie (à payer, payé, partiel, avance)

### Documents
- UC28 : Générer une décharge
- UC29 : Générer un reçu
- UC30 : Générer une facture
- UC31 : Prévisualiser un document avant génération
- UC32 : Partager un document (PDF) via WhatsApp

### Médias
- UC33 : Ajouter une photo à un chantier / une étape
- UC34 : Ajouter une vidéo à un chantier / une étape (secondaire)
- UC35 : Consulter la galerie d'un chantier

### Tableau de bord
- UC36 : Consulter les indicateurs globaux (chantiers actifs, paiements reçus, dépenses, reste à recevoir)
- UC37 : Utiliser les actions rapides (nouveau chantier, dépense, paiement, pointage)

---

## 3. Parcours principal (critère de réussite du MVP)

```
Se connecter
   ↓
Ajouter un client
   ↓
Créer un chantier (lié au client)
   ↓
Définir une ou plusieurs étapes de travaux
   ↓
Ajouter un ou plusieurs ouvriers (ou réutiliser des ouvriers existants)
   ↓
Pointer les ouvriers présents sur le chantier
   ↓
Enregistrer une dépense (ex : achat de matériaux)
   ↓
Enregistrer une avance versée par le client
   ↓
Consulter automatiquement le solde du chantier
   (reste à recevoir / solde opérationnel)
   ↓
Générer un document (décharge, reçu ou facture)
   ↓
Partager le document au client via WhatsApp
```

Ce parcours doit être réalisable **sans papier et sans passage par un cyber**. C'est le test d'acceptation du MVP dans son ensemble.

---

## 4. Exigences fonctionnelles

**EF-01** — Le système doit permettre de créer, modifier et consulter des clients.
**EF-02** — Le système doit permettre de créer, modifier et consulter des chantiers, chacun rattaché à un client unique.
**EF-03** — Le système doit permettre de décomposer un chantier en étapes de travaux, chacune avec un statut propre.
**EF-04** — Le système doit permettre d'enregistrer des dépenses rattachées à un chantier, avec calcul automatique du montant (quantité × prix unitaire) lorsque ces deux valeurs sont fournies.
**EF-05** — Le système doit permettre d'enregistrer des paiements rattachés à un chantier et à son client, avec typologie (avance, paiement, règlement final) et mode de paiement.
**EF-06** — Le système doit calculer automatiquement, pour chaque chantier : le total reçu, le reste à recevoir, le total des dépenses et le solde opérationnel.
**EF-07** — Le système doit permettre de créer des ouvriers réutilisables sur plusieurs chantiers.
**EF-08** — Le système doit permettre un pointage rapide (ouvrier + chantier + date), avec unicité stricte de cette combinaison.
**EF-09** — Le système doit calculer automatiquement les jours travaillés à partir des pointages.
**EF-10** — Le système doit calculer la paie d'un ouvrier (jours travaillés × tarif journalier) et permettre d'enregistrer le versement, ce qui doit générer automatiquement une dépense correspondante sur le chantier concerné.
**EF-11** — Le système doit générer trois types de documents PDF : décharge, reçu, facture — en réutilisant les données déjà saisies (pas de double saisie).
**EF-12** — Le système doit permettre de prévisualiser un document avant de le générer définitivement.
**EF-13** — Le système doit permettre de partager un document PDF via WhatsApp (ou le mécanisme de partage natif du téléphone).
**EF-14** — Le système doit permettre d'associer des photos (et, en secondaire, des vidéos) à un chantier ou à une étape spécifique.
**EF-15** — Le système doit offrir une recherche simple sur les clients et les chantiers.
**EF-16** — Le système doit afficher un tableau de bord avec les indicateurs clés et des raccourcis vers les actions fréquentes.
**EF-17** — Le système doit gérer l'authentification (connexion, déconnexion, récupération de mot de passe) pour un compte propriétaire unique dans le MVP.

---

## 5. Exigences non fonctionnelles

**ENF-01 — Simplicité d'usage** : interface pensée pour un usage terrain, gros boutons, formulaires courts, peu d'étapes par action.
**ENF-02 — Performance perçue** : les actions fréquentes (pointage, dépense, paiement) doivent pouvoir être réalisées en quelques secondes.
**ENF-03 — Tolérance réseau** : l'application doit rester utilisable en cas de connexion faible ou instable (à préciser : mode hors-ligne partiel, voir ambiguïtés).
**ENF-04 — Fiabilité des calculs** : tous les montants (soldes, paie, totaux) doivent être calculés automatiquement par le système, jamais laissés à la saisie manuelle, afin d'éviter les erreurs.
**ENF-05 — Sécurité minimale** : authentification obligatoire, mot de passe protégé, session gérée correctement.
**ENF-06 — Compatibilité mobile** : application utilisable confortablement sur smartphone (écran réduit, saisie tactile).
**ENF-07 — Gestion du stockage média** : les photos sont prioritaires ; les vidéos, plus coûteuses en stockage/bande passante, sont traitées en second plan (compression, limite de taille, ou report en V2 à confirmer).
**ENF-08 — Évolutivité** : l'architecture doit permettre d'ajouter, en V2/V3, la gestion multi-utilisateurs, les fournisseurs, l'inventaire, etc., sans réécriture complète.
**ENF-09 — Traçabilité** : chaque dépense, paiement, pointage et paie doit être daté et historisé (pas de suppression silencieuse des données financières).
**ENF-10 — Génération de documents fiable** : les PDF générés doivent être cohérents avec les données du chantier au moment de la génération.

---

## 6. Règles métier (consolidées et détaillées)

1. Un client peut avoir plusieurs chantiers ; un chantier appartient à un seul client.
2. Une dépense appartient obligatoirement à un chantier.
3. Un paiement appartient obligatoirement à un chantier et, par transitivité, à son client.
4. Un ouvrier peut intervenir sur plusieurs chantiers, à des périodes différentes.
5. Un pointage est unique pour la combinaison (ouvrier, chantier, date) — impossible de pointer deux fois la même personne le même jour sur le même chantier.
6. Les jours travaillés sont calculés automatiquement à partir des pointages validés (un pointage = un jour travaillé, sauf règle de demi-journée à définir — voir ambiguïtés).
7. La paie = jours travaillés × tarif journalier de l'ouvrier.
8. Une paie **effectivement versée** doit être enregistrée comme une dépense du chantier correspondant (catégorie "Main-d'œuvre").
9. Le total reçu d'un chantier = somme des paiements enregistrés pour ce chantier.
10. Le reste à recevoir = montant prévu du chantier − total reçu (mise à jour automatique).
11. Le solde opérationnel = paiements reçus − dépenses (mise à jour automatique).
12. Les documents générés (décharge, reçu, facture) réutilisent les données existantes du chantier/client — aucune ressaisie manuelle des montants ou informations déjà connues du système.
13. Un chantier a toujours un statut parmi : À venir, En cours, Suspendu, Terminé.
14. Une étape de travaux a toujours un statut parmi : À faire, En cours, Terminé.
15. Une paie a toujours un statut parmi : À payer, Payé, Partiellement payé, Non payé, Avance.

---

## 7. Ambiguïtés restantes à clarifier

Ce sont des points que le document de contexte ne tranche pas complètement, et qu'il faut décider **avant** la conception technique :

1. **Numéro de facture** : faut-il une numérotation automatique et séquentielle (ex. FAC-2026-001) ? Faut-il pouvoir la reprendre si le maçon change de téléphone ou réinstalle l'app ?
2. **Mode hors-ligne** : le contexte demande un "fonctionnement correct avec une connexion limitée". Est-ce :
   - (a) une tolérance à la lenteur réseau uniquement (connexion online obligatoire, juste optimisée), ou
   - (b) un vrai mode hors-ligne avec synchronisation différée (queue locale, conflits à gérer) ?
   Ce choix a un impact architectural majeur (base locale + synchronisation vs. backend uniquement).
3. **Demi-journées / pointage partiel** : le pointage compte-t-il uniquement des journées pleines, ou faut-il prévoir des demi-journées / heures ?
4. **Avances sur salaire des ouvriers** : le statut "Avance" existe pour la paie — comment s'articule-t-il avec le calcul jours × tarif ? Une avance est-elle déduite automatiquement de la paie suivante ?
5. **Modification/suppression de pointages et paiements déjà validés** : autorisée ou non ? Si oui, faut-il un historique de modification (audit) ?
6. **Multi-devise** : le contexte mentionne Wave, Orange Money — s'agit-il d'un seul pays/devise (probablement FCFA) ? À confirmer pour le format des montants.
7. **Stockage des médias** : combien de photos/vidéos par chantier en moyenne ? Y a-t-il une limite de taille ou de nombre prévue pour le MVP (impact coût d'hébergement) ?
8. **Partage WhatsApp** : s'agit-il d'une intégration technique (API WhatsApp Business) ou simplement du partage natif du téléphone (share sheet standard, qui ouvre WhatsApp avec le fichier) ? Le contexte semble suggérer la seconde option (plus simple), à confirmer.
9. **Gestion des taxes/TVA sur la facture** : le maçon indépendant est-il assujetti à une quelconque taxe à faire apparaître sur la facture, ou le montant est-il "brut" uniquement ?
10. **Sauvegarde du mot de passe / récupération** : par SMS, email, ou question de sécurité ? Le maçon a-t-il nécessairement un email ?
11. **Suppression de données** : peut-on supprimer un client/chantier, ou seulement l'archiver (soft delete) pour préserver l'historique financier ?

---

## 8. Décisions à prendre avant la conception technique (Phase 2)

Pour avancer sereinement vers l'architecture et le modèle de données, voici les décisions prioritaires, classées par impact :

### Impact architectural fort (à trancher en premier)
- **D1.** Mode hors-ligne ou en ligne uniquement pour le MVP ? *(détermine le choix de stack technique : base locale + sync, ou backend classique)*
- **D2.** Plateforme cible : Android uniquement, ou Android + iOS ? *(impact sur le framework : natif vs cross-platform type React Native/Flutter)*
- **D3.** Mode de partage WhatsApp : share sheet natif (simple) vs API WhatsApp Business (complexe, payant) ?

### Impact modèle de données (à trancher ensuite)
- **D4.** Granularité du pointage : journée pleine uniquement, ou demi-journées ?
- **D5.** Règle de gestion des avances sur salaire ouvrier.
- **D6.** Politique de suppression : soft delete généralisé pour toutes les entités financières ?
- **D7.** Numérotation des factures : format et logique de génération.

### Impact secondaire (peuvent attendre la Phase 2 avancée)
- **D8.** Limites de stockage média pour le MVP (nombre, taille, compression).
- **D9.** Devise et format monétaire (à confirmer : FCFA).
- **D10.** Présence ou non de TVA/taxes sur la facture.

---

## 9. Décisions actées (mises à jour suite aux échanges)

| Décision | Choix retenu | Justification / impact |
|---|---|---|
| **D1 — Connectivité** | En ligne, avec tolérance réseau limitée (retry automatique, cache en lecture seule). **Pas** de mode hors-ligne complet avec synchronisation bidirectionnelle. | Le maçon travaille avec un réseau lent/instable mais jamais totalement absent. Un vrai mode offline avec gestion de conflits serait un chantier disproportionné par rapport au besoin réel exprimé. Backend classique, pas de base locale complexe. À réévaluer en V2 si le terrain le justifie. |
| **D2 — Plateformes cibles** | Android + iOS | Nécessite un framework cross-platform (React Native ou Flutter — choix à faire en Phase 2) plutôt que du développement natif dupliqué. |
| **D3 — Partage WhatsApp** | Partage natif via la share sheet du téléphone (pas d'API WhatsApp Business) | Suffisant pour le MVP : l'objectif est de sortir un PDF de l'app vers WhatsApp, pas d'automatiser l'envoi. Plus simple, gratuit, rapide à développer. |

Ces trois décisions orientent déjà fortement l'architecture technique de la Phase 2 : backend + API classique, application mobile cross-platform, génération de PDF exportable via le mécanisme de partage standard du système d'exploitation.

| Décision | Choix retenu | Justification / impact |
|---|---|---|
| **D4 — Granularité du pointage** | Journée pleine uniquement (pas de demi-journée) | Cohérent avec le "tarif journalier" du contexte ; garde le pointage très rapide. Extensible en V1.1 si besoin réel constaté. |
| **D5 — Avances sur salaire ouvrier** | Déduction automatique : `Paie nette à verser = (jours travaillés × tarif journalier) − avances déjà enregistrées` | Évite les erreurs de calcul manuel le jour de paie ; cohérent avec la logique déjà utilisée pour les paiements clients (prévu − reçu = reste). |
| **D6 — Politique de suppression** | Archivage (soft delete) pour toutes les entités, sans exception | Préserve systématiquement l'historique financier et évite les pertes accidentelles de données sensibles (dépenses, paiements, documents). |
| **D7 — Numérotation des factures** | Automatique, réinitialisée chaque année : format `FAC-AAAA-NNN` (ex. `FAC-2026-001`) | Aspect professionnel, unicité garantie, référence facile pour le client et le maçon. |
| **D8 — Stockage média** | Compression automatique des photos à l'upload ; vidéos autorisées mais limitées en durée (30 à 60 secondes) | Maîtrise les coûts d'hébergement/bande passante sans introduire de quota visible et frustrant pour l'utilisateur. |
| **D9 — Devise** | FCFA (XOF), format d'affichage `150 000 FCFA` (espace comme séparateur de milliers, pas de décimales) | Cohérent avec les moyens de paiement mentionnés (Wave, Orange Money) et l'usage courant en Afrique de l'Ouest. |
| **D10 — TVA / taxes** | Aucune taxe pour le MVP, montant brut uniquement | La fiscalité est explicitement hors périmètre MVP (section 8). Un champ de taxe pourra être ajouté en V2 si un besoin réel apparaît. |

---