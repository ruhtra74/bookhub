import { readdirSync } from 'fs';
import path from 'path';
import type { Book } from './books';

export interface BookFiles {
  hasPdf: boolean;
  audioCount: number;
}

/**
 * Ce qui est réellement en ligne pour un ouvrage, d'après private/<slug>/.
 * Pour ajouter un chapitre : déposer chapitre-N.mp3 dans le dossier ;
 * le PDF complet : déposer livre.pdf. Le site s'adapte au prochain déploiement.
 */
export function getBookFiles(slug: string): BookFiles {
  try {
    const files = readdirSync(path.join(process.cwd(), 'private', slug));
    return {
      hasPdf: files.some(f => /\.pdf$/i.test(f)),
      audioCount: files.filter(f => /\.(mp3|m4a|ogg|wav)$/i.test(f)).length,
    };
  } catch {
    return { hasPdf: false, audioCount: 0 };
  }
}

function roman(n: number): string {
  const table: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [value, symbol] of table) {
    while (n >= value) {
      out += symbol;
      n -= value;
    }
  }
  return out;
}

/** Ligne « formats » sous le numéro de l'ouvrage. */
export function formatsLabel(book: Book, { hasPdf, audioCount }: BookFiles): string {
  const parts: string[] = [];
  if (hasPdf) parts.push('Livre PDF');

  if (audioCount > 0) {
    if (hasPdf) parts.push(`${audioCount} chapitre${audioCount > 1 ? 's' : ''} audio`);
    else if (audioCount === 1) parts.push('Chapitre I en audio');
    else parts.push(`Chapitres I à ${roman(audioCount)} en audio`);
  }

  if (book.status === 'en-cours' && parts.length > 0) parts.push('La suite à venir');
  return parts.length > 0 ? parts.join(' · ') : 'Bientôt en ligne';
}

/** Libellé du bouton principal. */
export function accessLabel(book: Book, { hasPdf, audioCount }: BookFiles): string {
  if (book.status !== 'en-cours' || hasPdf) return 'Accéder au livre';
  if (audioCount === 1) return 'Écouter le chapitre I';
  if (audioCount > 1) return 'Écouter les chapitres';
  return 'Accéder au livre';
}
