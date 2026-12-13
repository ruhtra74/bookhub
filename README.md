# BookHub — site de l'auteur Nkili Jović

Site vitrine pour le romancier **Nkili Jović** : une page unique qui présente l'auteur,
son portrait et ses deux ouvrages, avec un accès protégé aux versions intégrales
(livre en PDF et chapitres audio).

Les visiteurs peuvent demander l'accès avec un pseudo et un email facultatifs ; le
serveur signe alors un jeton temporaire qui autorise le téléchargement des fichiers
de l'ouvrage concerné.

## Sommaire

- [Stack](#stack)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Scripts](#scripts)
- [Structure du projet](#structure-du-projet)
- [Fonctionnement de l'accès aux livres](#fonctionnement-de-laccès-aux-livres)
- [Gérer le catalogue](#gérer-le-catalogue)
- [Déploiement](#déploiement)
- [Conventions](#conventions)

## Stack

- **Next.js 16** (App Router) et **React 19**
- **TypeScript**
- **Tailwind CSS v4** (design system dans `app/globals.css`)
- **jose** pour signer et vérifier les jetons de téléchargement (JWT HS256)
- **google-spreadsheet** + **google-auth-library** pour enregistrer les contacts
- **lucide-react** pour les icônes

Aucune base de données : le catalogue est dans le code et les fichiers des ouvrages
vivent sur le disque.

## Prérequis

- **Node.js ≥ 20.9** (version minimale exigée par Next.js 16)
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

Le site est disponible sur [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

À placer dans `.env.local` en développement, et dans les réglages du projet sur
Vercel en production. `.env.local` ne doit jamais être commité.

| Variable | Rôle |
| --- | --- |
| `DOWNLOAD_SECRET` | Clé secrète qui signe les jetons de téléchargement. Sans elle, toute demande d'accès répond « Service indisponible ». Générez-la avec `openssl rand -base64 32`. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Email du compte de service Google autorisé sur le classeur. |
| `GOOGLE_PRIVATE_KEY` | Clé privée du compte de service. Conservez les `\n` échappés : ils sont reconvertis en sauts de ligne au chargement. |
| `GOOGLE_SHEET_ID` | Identifiant du classeur Google Sheets (la partie entre `/d/` et `/edit` dans son URL). |

La feuille utilisée est la **première** du classeur. Elle doit avoir trois colonnes
dont les en-têtes sont exactement :

```
Date | Pseudo | Email
```

L'enregistrement est facultatif : si le pseudo et l'email ne sont pas fournis, ou si
Google Sheets échoue, l'accès aux fichiers reste possible.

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
  layout.tsx            Fonts, métadonnées et favicon
  page.tsx              Page unique : Hero → Portrait → Works → Contact
  actions.ts            Server Action de demande d'accès (Sheets + JWT)
  api/download/route.ts Route de téléchargement protégée par jeton
  globals.css           Design system, animations, thème Tailwind

components/site/        Sections et composants d'interface
  Header, Hero, Portrait, Works, Contact
  BookActions, AccessDialog, Dialog
  ScrollEffects, BackToTop, FadeImage
  PaperSheets, PaperSheet, CornerMark

lib/
  books.ts              Catalogue des ouvrages (source unique)
  bookFiles.ts          Inventaire réel des fichiers de private/<slug>/
  access.ts             Interrupteur général des téléchargements
  downloadSecret.ts     Lecture de DOWNLOAD_SECRET
  googleSheets.ts       Ajout d'une ligne dans le classeur

private/<slug>/         Fichiers non publics des ouvrages
  livre.pdf
  chapitre-1.mp3 …

public/                 Couvertures, décor et favicons
scripts/check-pnpm.mjs  Garde-fou « pnpm uniquement »
```

## Fonctionnement de l'accès aux livres

1. Le visiteur clique sur « Accéder au livre » : la fenêtre `AccessDialog` s'ouvre.
2. Il peut saisir un pseudo et un email (facultatifs) puis valider.
3. La Server Action `handleDownloadRequest` enregistre le contact dans Google Sheets
   s'il est renseigné, puis signe un **JWT valable une minute** contenant le pseudo,
   l'email et le `slug` de l'ouvrage.
4. `GET /api/download?token=…&list=true` renvoie la liste des fichiers disponibles
   pour cet ouvrage uniquement.
5. Chaque fichier se télécharge avec `GET /api/download?token=…&file=…`.
6. Côté serveur, le nom de fichier est réduit à son `basename` (protection contre la
   traversée de répertoire) et seules les extensions `pdf`, `mp3`, `m4a`, `ogg` et
   `wav` sont acceptées.

Le jeton expire vite : les téléchargements doivent être lancés depuis la fenêtre
ouverte. Il n'est jamais stocké côté navigateur.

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

### Fermer temporairement les téléchargements

Passez `DOWNLOADS_OPEN` à `false` dans `lib/access.ts`. Les boutons d'accès
disparaissent et le serveur refuse toute demande, même envoyée directement à l'API.
L'extrait reste consultable et devient l'action principale.

## Déploiement

Le site est déployé sur **Vercel**. Aucun nom de domaine personnalisé n'est requis :
l'URL `*.vercel.app` fournie par Vercel suffit.

1. Pousser le dépôt (avec `pnpm-lock.yaml` : c'est lui qui indique à Vercel d'utiliser
   pnpm).
2. Renseigner les variables d'environnement dans *Project Settings → Environment
   Variables*.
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
