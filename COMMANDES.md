# Commandes utiles — Carnet de chantier

Toutes les commandes du projet, regroupées par usage. À exécuter depuis
la racine du projet (`carnet-chantier-app` ou équivalent) sauf mention contraire.

---

## Installation initiale

```bash
# Installer toutes les dépendances du projet
npm install

# Copier le modèle de variables d'environnement, puis renseigner les
# vraies clés Supabase (Project Settings > API) dans le fichier .env créé
cp .env.example .env
```

---

## Lancer l'application en développement (Expo Go)

```bash
# Lancement standard (réseau local)
npm start

# Lancement en mode tunnel — à utiliser si le lancement standard ne se
# connecte pas depuis le téléphone (pare-feu, réseau isolé, etc.)
npx expo start --tunnel

# Comme ci-dessus, mais en vidant le cache Metro (utile après un
# changement de fichier qui ne semble pas pris en compte)
npx expo start --tunnel -c
```

---

## Diagnostic et correction des dépendances

À utiliser dès qu'un comportement bizarre apparaît après l'ajout d'un
nouveau paquet, ou avant de lancer un build EAS.

```bash
# Vérifie les incompatibilités de versions et problèmes de configuration
npx expo-doctor

# Corrige automatiquement les versions de paquets pour qu'elles
# correspondent au SDK Expo installé (au lieu de deviner soi-même les
# bons numéros de version)
npx expo install --fix

# Installer un paquet en laissant Expo choisir la bonne version
npx expo install <nom-du-paquet>
# Exemples utilisés dans ce projet :
npx expo install expo-print expo-sharing expo-image-picker expo-image-manipulator expo-file-system
npx expo install expo-font
npm install base64-arraybuffer
```

---

## Réinitialiser complètement les dépendances

À utiliser en cas de comportement incohérent qui persiste malgré les
commandes ci-dessus (installation corrompue, changement de version
majeure comme un changement de SDK Expo).

**Windows (PowerShell/cmd) :**
```bash
rmdir /s /q node_modules
del /f /q package-lock.json
npm install
```

**Mac/Linux :**
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## Build autonome (EAS Build) — pour tester sur un vrai téléphone

À utiliser pour obtenir un fichier installable (`.apk`), sans dépendre
d'un ordinateur allumé avec Expo Go.

```bash
# Une seule fois : installer l'outil EAS
npm install -g eas-cli

# Une seule fois : se connecter avec un compte expo.dev (gratuit)
eas login

# Une seule fois : configurer le projet (crée eas.json)
eas build:configure

# À chaque nouvelle version à tester : lancer le build Android
eas build --platform android --profile preview
```

### Obtenir un lien de téléchargement direct (sans passer par la page Expo)

```bash
# Liste le dernier build avec tous ses détails, y compris le lien
# direct vers le fichier .apk (champ "artifacts" > "buildUrl")
eas build:list --platform android --limit 1 --json
```

**Le lien de build (page d'installation et lien direct) expire au bout de
30 jours** (limite du plan gratuit Expo). Passé ce délai, il faut relancer
un build pour en obtenir un nouveau.

**Mettre à jour l'app installée n'exige pas de la désinstaller d'abord** :
tant que le nom de package et la signature restent identiques (le cas par
défaut avec EAS), installer un nouvel APK par-dessus l'ancien fonctionne
comme une mise à jour classique, sans perte de données.

---

## Mettre à jour l'app après une modification

**Cas 1 — Changement JavaScript/TypeScript uniquement** (écrans, logique,
styles — la majorité des changements courants) : pas besoin de rebuild.

```bash
eas update --branch preview --message "description du changement"
```

L'app installée récupère la mise à jour toute seule au prochain lancement,
en quelques secondes.

> Nécessite d'avoir exécuté une fois `npx expo install expo-updates` puis
> `eas update:configure`, et d'avoir reconstruit l'app une dernière fois
> après cette configuration (le mécanisme de mise à jour doit être intégré
> au binaire natif avant de pouvoir l'utiliser).

**Cas 2 — Ajout ou modification d'une dépendance native** (ex. un nouveau
paquet installé via `npx expo install`, une modification de `app.json`) :
un vrai rebuild est nécessaire, `eas update` ne suffit pas.

```bash
eas build --platform android --profile preview
```

Puis réinstaller le nouvel APK (pas besoin de désinstaller l'ancien, cf.
ci-dessus).

---

## Base de données (Supabase)

Les migrations SQL ne s'exécutent pas via une commande dans ce projet :
elles se collent une par une dans **Supabase > SQL Editor**, **dans
l'ordre numéroté**, à chaque fois qu'un nouveau fichier apparaît dans
`supabase/migrations/`.

Ordre d'exécution (au moment de la rédaction de ce fichier) :
```
0001_clients.sql
0002_chantiers.sql
0003_etapes.sql
0004_fix_get_chantier_solde.sql
0005_ouvriers.sql
0006_pointages.sql
0007_paie.sql
0008_documents.sql
0009_medias.sql
0010_dashboard.sql
0011_fix_avance_depense.sql
0012_fix_double_versement_paie.sql
0013_devis.sql
0014_documents_libres.sql
0015_documents_libres_sans_chantier.sql
```

---

## Diagnostic avancé (crash au démarrage, comportement natif)

À utiliser uniquement si l'application plante sans message d'erreur
exploitable dans l'app elle-même (nécessite Android Platform Tools,
téléchargeable sur developer.android.com/tools/releases/platform-tools).

```bash
# Vide les anciens logs
adb logcat -c

# Affiche uniquement les erreurs — relancer l'app pendant que cette
# commande tourne, puis chercher un bloc "FATAL EXCEPTION"
adb logcat *:E
```

Sur le téléphone, activer au préalable :
Paramètres > À propos du téléphone > taper 7 fois sur "Numéro de build"
(active le mode développeur), puis Paramètres > Options pour
développeurs > activer "Débogage USB".