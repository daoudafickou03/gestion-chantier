# Module Authentification — Phase 4

## Ce que couvre ce module

- Connexion par email/mot de passe (Supabase Auth).
- Persistance de session (le maçon reste connecté entre deux ouvertures de l'app).
- Récupération de mot de passe par email.
- Bascule automatique entre écrans de connexion et application principale selon l'état de la session.

Correspond aux décisions actées :
- Authentification email classique (Option A, cf. échange de conception).
- Design system Phase 3 (couleurs, typographie, zones tactiles ≥ 48px).

## Dépendances

Toutes les dépendances nécessaires (Supabase, navigation, stockage local, etc.) sont déjà listées dans le `package.json` à la racine du projet. Un simple `npm install` à la racine suffit — pas besoin d'installer quoi que ce soit séparément pour ce module.

## Configuration

1. Créer un projet sur [supabase.com](https://supabase.com).
2. Copier `.env.example` vers `.env` et renseigner l'URL et la clé anonyme du projet (Project Settings > API).
3. Dans Supabase > Authentication > Providers, vérifier que "Email" est activé.
4. Dans Supabase > Authentication > URL Configuration, configurer le lien de redirection pour la réinitialisation de mot de passe (nécessaire pour que le lien reçu par email fonctionne correctement avec l'app mobile — deep link à configurer, sera précisé lors de l'intégration complète de la navigation).
5. Créer manuellement le compte du maçon (email + mot de passe) depuis Supabase > Authentication > Users, puisqu'il n'y a pas d'écran d'inscription pour ce MVP mono-utilisateur.

## Structure des fichiers

```
App.tsx                              → point d'entrée, branche AuthProvider + RootNavigator
src/lib/theme.ts                     → tokens du design system (couleurs, tailles, espacements)
src/lib/supabase.ts                  → client Supabase configuré avec persistance de session
src/context/AuthContext.tsx          → logique d'authentification (connexion, déconnexion, reset)
src/screens/auth/LoginScreen.tsx     → écran de connexion
src/screens/auth/ForgotPasswordScreen.tsx → écran de récupération de mot de passe
src/navigation/RootNavigator.tsx     → bascule Auth / App selon la session
```

## Ce qui n'est volontairement pas dans ce module

- Écran d'inscription : pas nécessaire pour un compte propriétaire unique (MVP).
- Gestion de rôles/permissions : prévue seulement en V3 (multi-utilisateurs).
- Le vrai tableau de bord : remplacé ici par un simple indicateur de chargement (`AppPlaceholder`), à développer dans le prochain module.

## Comment tester ce module isolément

1. Configurer `.env` avec un vrai projet Supabase.
2. Créer un utilisateur de test dans Supabase > Authentication > Users.
3. Lancer l'app (`npx expo start`), se connecter avec cet utilisateur.
4. Vérifier : message d'erreur clair si mauvais mot de passe, session conservée après fermeture/réouverture de l'app, lien de réinitialisation reçu par email.

## Prochaine étape suggérée

Développer le module suivant : **Clients** (CRUD simple), qui servira aussi de base pour valider le pattern de formulaire réutilisé ensuite pour Chantiers et Ouvriers.
