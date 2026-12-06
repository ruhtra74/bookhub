'use server'

import { appendUserToSheet } from '@/lib/googleSheets';
import { getBook } from '@/lib/books';
import { getDownloadSecret } from '@/lib/downloadSecret';
import { DOWNLOADS_OPEN } from '@/lib/access';
import { SignJWT } from 'jose';

export type DownloadRequestResult =
  | { success: true; token: string }
  | { success: false; error: string };

export async function handleDownloadRequest(formData: FormData): Promise<DownloadRequestResult> {
  const pseudo = (formData.get('pseudo') as string | null)?.trim() ?? '';
  const email = (formData.get('email') as string | null)?.trim() ?? '';
  const book = getBook(formData.get('book') as string | null);

  if (!DOWNLOADS_OPEN) {
    return { success: false, error: 'Les téléchargements ne sont pas ouverts pour le moment.' };
  }

  if (!book) {
    return { success: false, error: 'Ouvrage inconnu.' };
  }

  const secret = getDownloadSecret();
  if (!secret) {
    console.error('DOWNLOAD_SECRET manquant : ajoutez-le dans .env.local ou sur Vercel.');
    return { success: false, error: 'Service indisponible pour le moment.' };
  }

  // Les infos sont facultatives : on les enregistre seulement si elles sont fournies,
  // et un échec d'enregistrement ne bloque pas l'accès au livre.
  if (pseudo && email) {
    await appendUserToSheet(pseudo, email);
  }

  // Le token donne accès aux fichiers d'un seul ouvrage.
  const token = await new SignJWT({
    email: email || 'anonyme',
    pseudo: pseudo || 'anonyme',
    book: book.slug,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1m')
    .setIssuedAt()
    .sign(secret);

  return { success: true, token };
}
