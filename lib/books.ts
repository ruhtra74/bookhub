// Catalogue des ouvrages. Source unique pour la page, l'action serveur et l'API.
// Les fichiers téléchargeables de chaque livre vivent dans private/<slug>/.
// Les extraits sont PROVISOIRES : à remplacer par de vrais passages.

import type { StaticImageData } from 'next/image';
// Import statique : Next.js connaît les dimensions et génère une miniature floue
// affichée pendant le chargement.
import coverDerriere from '@/public/derriere-le-mur.jpg';
import coverDesole from '@/public/desole-ou-presque.jpeg';

export type BookStatus = 'publie' | 'en-cours';

export interface Book {
  slug: string;
  title: string;
  /** Titre court pour les métadonnées et la fenêtre d'accès */
  shortTitle: string;
  status: BookStatus;
  genre: string;
  year: string;
  /** Ligne de métadonnées affichée sous le numéro */
  meta: string;
  /** Ce que contient l'accès (PDF, audio…) */
  formats: string;
  cover: StaticImageData;
  coverAlt: string;
  synopsis: string[];
  quote: string;
  excerpt: {
    label: string;
    paragraphs: string[];
  };
}

export const BOOKS: Book[] = [
  {
    slug: 'desole-ou-presque',
    title: 'Désolé… ou presque.',
    shortTitle: 'Désolé… ou presque',
    status: 'publie',
    genre: 'Roman',
    year: '2026',
    meta: 'Roman · Édition 2026 · Paris',
    formats: 'Livre PDF · 6 chapitres audio',
    cover: coverDesole,
    coverAlt: 'Couverture de « Désolé… ou presque » : un jeune homme sourit, une larme sur la joue, dans une rue de Paris au crépuscule.',
    synopsis: [
      "Dans les rues de Paris, un jeune homme doté d'une sensibilité rare voit les échecs des autres comme les siens, et s'en sent presque coupable.",
      "Au fil des pages se dessine un voyage intérieur, entre regrets, rencontres inattendues et la découverte, difficile mais libératrice, de sa propre vulnérabilité.",
    ],
    quote: 'Parfois, les mots les plus difficiles à prononcer sont ceux dont on a le plus besoin.',
    excerpt: {
      label: 'Extrait · Chapitre I',
      paragraphs: [
        "Le café de la rue des Martyrs ouvrait à sept heures, et j'y étais à sept heures moins cinq, comme chaque matin, à attendre que le serveur relève le rideau de fer avec ce bruit de tonnerre qu'on finit par ne plus entendre.",
        "Ce jour-là, il avait oublié de sourire. J'ai passé la matinée à me demander ce que je lui avais fait.",
      ],
    },
  },
  {
    slug: 'derriere-le-mur',
    title: 'Derrière le mur',
    shortTitle: 'Derrière le mur',
    status: 'en-cours',
    genre: 'Roman · Fantastique',
    year: 'À paraître',
    meta: 'Roman fantastique · Yaoundé',
    formats: 'Chapitre I en audio',
    cover: coverDerriere,
    coverAlt: "Couverture de « Derrière le mur » : une jeune femme, lampe torche à la main, entre avec un camarade dans une pièce abandonnée.",
    synopsis: [
      "À Yaoundé, Lyla, une jeune étudiante issue d'une famille aisée, voit sa vie basculer lorsque Damien, un camarade doté d'une sensibilité particulière à l'invisible, perd connaissance dans sa maison.",
      "Derrière la richesse et le bonheur apparent de sa famille se cache un secret ancien, lié à un mur qui semble abriter bien plus que de simples souvenirs. Entre mystères, phénomènes inexpliqués et vérités enfouies, Lyla découvre que certaines fortunes ont un prix… et que certains secrets auraient mieux fait de rester enterrés.",
    ],
    quote: 'Car derrière le mur, quelque chose attend.',
    excerpt: {
      label: 'Extrait · Chapitre I',
      paragraphs: [
        "La maison de Bastos ne dormait jamais tout à fait. Même à trois heures du matin, quand le groupe électrogène s'était tu, quelque chose continuait de bourdonner dans les murs du couloir.",
        "Damien s'était arrêté devant le grand mur blanc du salon, la main tendue, sans le toucher. « Il est chaud », avait-il dit. Puis il était tombé.",
      ],
    },
  },
];

export function getBook(slug: string | null | undefined): Book | undefined {
  return BOOKS.find(b => b.slug === slug);
}
