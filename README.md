# BookHub — site de l'auteur Nkili Jović

Site vitrine pour le romancier **Nkili Jović** : une page unique qui présente l'auteur,
son portrait et ses deux ouvrages, avec un accès protégé aux versions intégrales
(livre en PDF et chapitres audio).

L'accès n'est plus libre : l'auteur autorise nominativement chaque personne depuis une
interface d'administration. Une autorisation ouvre **5 minutes de téléchargement** à
partir du premier fichier, puis se referme.

## Sommaire

- [Stack](#stack)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Scripts](#scripts)
- [Structure du projet](#structure-du-projet)
- [Fonctionnement des accès](#fonctionnement-des-accès)
- [Espace auteur (/admin)](#espace-auteur-admin)
- [Gérer le catalogue](#gérer-le-catalogue)
- [Déploiement](#déploiement)
- [Conventions](#conventions)

## Stack

- **Next.js 16** (App Router) et **React 19**
- **TypeScript**
- **Tailwind CSS v4** (design system dans `app/globals.css`)
- **jose** pour les jetons de téléchargement et la session admin
- **google-spreadsheet** + **google-auth-library** : liste blanche, réglages et contacts
- **lucide-react** pour les icônes

Aucune base de données : le catalogue est dans le code et les données d'accès vivent
dans un classeur Google Sheets.

## Prérequis

- **Node.js 24.x** (version alignée sur Vercel ; Next.js 16 exige au minimum 20.9)
- **pnpm ≥ 10**

Le projet se gère avec **pnpm uniquement**. `package-lock.json` n'existe pas et un
script `preinstall` bloque npm, yarn et bun avec un message explicite.

Si pnpm n'est pas encore installé :

```bash
corepack enable
pnpm --version
```

## Installation

```bash
pnpm install
```

Créez ensuite un fichier `.env.local` à la racine (voir la section suivante), puis :

```bash
pnpm dev
```

Le site est disponible sur [http://localhost:3000](http://localhost:3000) et
l'administration sur [http://localhost:3000/admin](http://localhost:3000/admin).

## Variables d'environnement

À placer dans `.env.local` en développement, et dans les réglages du projet sur
Vercel en production. `.env.local` ne doit jamais être commité.

| Variable | Rôle |
| --- | --- |
| `DOWNLOAD_SECRET` | Clé qui signe les jetons de téléchargement. Sans elle, toute demande d'accès répond « Service indisponible ». Générez-la avec `openssl rand -base64 32`. |
| `ADMIN_SESSION_SECRET` | Clé qui signe le cookie de session admin. Si elle est absente, `DOWNLOAD_SECRET` est utilisé. |
| `ADMIN_PASSWORD` | Mot de passe d'amorçage de l'administration. Utilisé **uniquement** tant qu'aucun hash n'existe dans l'onglet `Config`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Email du compte de service Google autorisé sur le classeur. |
| `GOOGLE_PRIVATE_KEY` | Clé privée du compte de service. Conservez les `\n` échappés : ils sont reconvertis en sauts de ligne au chargement. |
| `GOOGLE_SHEET_ID` | Identifiant du classeur Google Sheets (la partie entre `/d/` et `/edit` dans son URL). |

Le compte de service doit avoir les droits **Éditeur** sur le classeur : le site crée
et modifie les onglets `Acces` et `Config`.

## Scripts

| Commande | Description |
| --- | --- |
| `pnpm dev` | Serveur de développement. |
| `pnpm build` | Build de production. |
| `pnpm start` | Lance le build de production. |
| `pnpm lint` | Analyse ESLint. |
| `pnpm typecheck` | Vérification TypeScript sans génération de fichiers. |

## Structure du projet

```
app/
  layout.tsx              Fonts, métadonnées et favicon
  page.tsx                Page unique : Hero → Portrait → Works → Contact
  actions.ts              Server Action d'accès (liste blanche + JWT)
  api/download/route.ts   Téléchargement protégé (autorisation revérifiée)
  admin/
    page.tsx              Login ou tableau de bord (noindex)
    actions.ts            Connexion, autorisations, mot de passe
  globals.css             Design system, animations, thème Tailwind

components/site/          Sections et composants d'interface
  Header, Hero, Portrait, Works, Contact
  BookActions, AccessDialog, Dialog
  ScrollEffects, BackToTop, FadeImage
  PaperSheets, PaperSheet, CornerMark

components/admin/         Interface d'administration
  AdminLogin, AdminDashboard, PasswordField

lib/
  books.ts                Catalogue des ouvrages (source unique)
  messages.ts             Textes affichés (visiteur et administration)
  bookFiles.ts            Inventaire réel des fichiers de private/<slug>/
  access.ts               Interrupteur général des téléchargements
  downloadSecret.ts       Lecture de DOWNLOAD_SECRET
  googleSheets.ts         Connexion au classeur et ajout des contacts
  accessSheet.ts          Liste blanche des accès (onglet Acces)
  settingsSheet.ts        Réglages admin (onglet Config)
  adminAuth.ts            Hash scrypt, cookie de session, vérifications

private/<slug>/           Fichiers non publics des ouvrages
  livre.pdf
  chapitre-1.mp3 …

public/                   Couvertures, décor et favicons
scripts/check-pnpm.mjs    Garde-fou « pnpm uniquement »
```

## Fonctionnement des accès

### Les onglets du classeur

La **première feuille** reste la liste de contacts (`Date | Pseudo | Email`). Deux
onglets sont créés automatiquement s'ils manquent :

**`Acces`** — journal des autorisations :

| Colonne | Rôle |
| --- | --- |
| `Id` | UUID stable, utilisé dans le jeton |
| `Pseudo` | Identifiant autorisé (facultatif) |
| `Email` | Identifiant autorisé (facultatif) |
| `CreeLe` | Date ISO de création |
| `PremierTelechargement` | Date ISO du premier fichier téléchargé |
| `ExpireLe` | `PremierTelechargement + 5 minutes` |
| `Revoque` | `TRUE` lorsque l'accès est coupé manuellement |

Les lignes ne sont **jamais supprimées** : l'onglet sert de journal. Une autorisation
est valide si elle n'est ni révoquée ni expirée.

**`Config`** — réglages de l'administration :

| Clé | Valeur |
| --- | --- |
| `adminPasswordHash` | `scrypt$<sel>$<hash>` — jamais le mot de passe en clair |
| `passwordUpdatedAt` | Date ISO de la dernière modification |

### Parcours du visiteur

1. Le visiteur clique sur « Accéder au livre » et saisit **au moins un** identifiant :
   pseudo ou email.
2. Le serveur cherche une autorisation correspondante dans `Acces`. Une seule
   correspondance suffit ; casse et espaces superflus sont ignorés.
3. Si l'autorisation est valide, un JWT de 15 minutes est signé pour cet ouvrage.
4. La liste des fichiers est renvoyée par `GET /api/download?token=…&list=true`.
5. Au **premier téléchargement**, le serveur inscrit la date et fixe l'expiration à
   5 minutes plus tard.
6. Les téléchargements suivants sont autorisés jusqu'à l'expiration. Ensuite, la
   réponse est `403` et l'interface indique que l'accès est terminé.
7. Si la personne ne télécharge jamais, l'autorisation reste valable sans limite.
8. Une révocation depuis l'administration est effective immédiatement : chaque
   requête revérifie l'état de l'autorisation dans la feuille.

Aucun compte à rebours n'est affiché : l'interface reste simple, et l'expiration est
appliquée côté serveur à chaque requête. Les contacts ne sont enregistrés dans la
première feuille que si le pseudo **et** l'email sont fournis ; cet enregistrement
reste facultatif.

### Fermer temporairement les téléchargements

Passez `DOWNLOADS_OPEN` à `false` dans `lib/access.ts`. Les boutons d'accès
disparaissent et le serveur refuse toute demande, même envoyée directement à l'API.

## Espace auteur (/admin)

Une icône de cadenas, à droite de « Contact » dans l'en-tête, mène à
[`/admin`](http://localhost:3000/admin). La page est exclue de l'indexation.

### Première connexion

1. Renseignez `ADMIN_PASSWORD` dans `.env.local` (ou sur Vercel).
2. Connectez-vous avec ce mot de passe : le site calcule un hash scrypt et l'écrit
   dans l'onglet `Config`.
3. Ensuite, **le hash fait foi** : `ADMIN_PASSWORD` n'est plus accepté. Pour
   récupérer l'accès en cas de perte, supprimez la ligne `adminPasswordHash` de
   l'onglet `Config` : la variable d'environnement redevient la clé d'amorçage.

### Tableau de bord

- **Autoriser un accès** : pseudo et/ou email (au moins un des deux).
- **Journal des accès** : identifiant, dates, état (autorisée, en cours, expirée,
  révoquée), bouton **Révoquer** et bouton **Réautoriser** pour les accès expirés.
  La réautorisation crée une nouvelle ligne, valable jusqu'au premier téléchargement,
  puis pendant 5 minutes. L'historique est conservé.
- **Mot de passe** : mot de passe actuel, nouveau (12 caractères minimum) et
  confirmation. Le changement déconnecte les autres sessions.

Le cookie de session est `httpOnly`, `SameSite=Lax`, sécurisé en production et valable
8 heures. Chaque action d'administration revérifie la session et la version du mot de
passe côté serveur.

### Dépannage

Les écrans n'exposent aucun détail technique. Les textes affichés sont centralisés
dans `lib/messages.ts` : chacun décrit la situation et l'action attendue — contacter
l'auteur (`jovicnkili@gmail.com`) pour un visiteur, contacter l'administrateur du
système pour l'auteur connecté, ou recharger la page.

Le diagnostic réel est écrit dans le terminal du serveur, sous la forme
`<message technique> : <erreur complète>`. Correspondances utiles :

| Trace dans les journaux | Cause probable |
| --- | --- |
| `Les variables GOOGLE_* sont manquantes` | `.env.local` incomplet — redémarrez le serveur après l'avoir modifié. |
| `Le compte de service Google est refusé` | E-mail ou clé privée invalides (vérifiez les `\n` échappés). |
| `Le compte de service n'a pas les droits d'édition` | Classeur non partagé en **Éditeur**, ou quota dépassé. |
| `Le classeur est introuvable` | `GOOGLE_SHEET_ID` erroné. |
| `La ligne d'en-tête d'un onglet est vide` | `Acces` ou `Config` a été vidé : rétablissez les colonnes. |
| `Google Sheets est momentanément injoignable` | Panne réseau ou quota temporaire : la lecture est rejouée automatiquement. |

Une panne de Google Sheets ne donne jamais l'accès : l'application refuse (échec
fermé) et invite à réessayer.

### État de chargement

La fenêtre d'accès affiche une barre indéterminée pendant la vérification, puis des
lignes de squelette le temps que la liste des fichiers arrive. Chaque fichier en cours
de téléchargement montre son propre indicateur. Ces animations respectent
`prefers-reduced-motion`.

## Gérer le catalogue

### Ajouter un ouvrage

1. Déposer la couverture dans `public/` (JPEG ou PNG).
2. Ajouter une entrée dans `BOOKS` (`lib/books.ts`) : `slug`, titre, genre, année,
   synopsis, citation et extrait. L'import statique de la couverture fournit
   automatiquement ses dimensions et sa miniature floue.
3. Créer `private/<slug>/` et y déposer `livre.pdf` et/ou les chapitres audio.

La page d'accueil, la fenêtre d'accès et la route de téléchargement se mettent à
jour sans autre modification.

### Ajouter un chapitre audio

Déposez un fichier `chapitre-N.mp3` (ou `.m4a`, `.ogg`, `.wav`) dans
`private/<slug>/`. Les libellés (« Chapitres I à VI en audio », bouton principal,
onglets de la fenêtre) sont recalculés automatiquement au build suivant.

## Déploiement

Le site est déployé sur **Vercel**. Aucun nom de domaine personnalisé n'est requis :
l'URL `*.vercel.app` fournie par Vercel suffit.

1. Pousser le dépôt (avec `pnpm-lock.yaml` : c'est lui qui indique à Vercel d'utiliser
   pnpm).
2. Renseigner les variables d'environnement dans *Project Settings → Environment
   Variables*, y compris `ADMIN_PASSWORD` pour l'amorçage.
3. Déployer. `next.config.ts` inclut déjà `private/**/*` dans le bundle serveur via
   `outputFileTracingIncludes`, afin que la route de téléchargement puisse lire les
   fichiers en production.

Les fichiers de `private/` sont volumineux : gardez un œil sur la taille du dépôt et
sur les limites de Vercel si le catalogue grandit.

## Conventions

- **Langue** : interface, commentaires et documentation en français.
- **Design** : pas d'arrondis ni d'ombres ; la hiérarchie passe par l'échelle
  typographique et les filets. Les couleurs et tailles viennent des jetons définis
  dans `app/globals.css`.
- **Composants serveur par défaut** ; n'ajoutez `'use client'` que lorsque l'état ou
  les événements du navigateur l'exigent.
- **Accessibilité** : contenu visible sans JavaScript, animations désactivées avec
  `prefers-reduced-motion`, fenêtres natives `<dialog>`.
- **Paquets** : toujours `pnpm add`, `pnpm remove`, `pnpm install`. Ne créez jamais de
  `package-lock.json`, `yarn.lock` ou `bun.lockb`.
