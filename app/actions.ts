'use server'

import { appendUserToSheet, describeSheetsError } from '@/lib/googleSheets';
import { VISITOR_MESSAGES } from '@/lib/messages';
import { findGrantFor } from '@/lib/accessSheet';
import { getBook } from '@/lib/books';
import { getDownloadSecret } from '@/lib/downloadSecret';
import { DOWNLOADS_OPEN } from '@/lib/access';
import { SignJWT } from 'jose';

export type DownloadRequestResult =
  | { success: true; token: string }
  | { success: false; error: string };

const MAX_IDENTIFIER_LENGTH = 160;

export async function handleDownloadRequest(formData: FormData): Promise<DownloadRequestResult> {
  const pseudo = String(formData.get('pseudo') ?? '').trim().slice(0, MAX_IDENTIFIER_LENGTH);
  const email = String(formData.get('email') ?? '').trim().slice(0, MAX_IDENTIFIER_LENGTH);
  const book = getBook(formData.get('book') as string | null);

  if (!DOWNLOADS_OPEN) {
    return { success: false, error: VISITOR_MESSAGES.downloadsClosed };
  }

  if (!book) {
    return { success: false, error: VISITOR_MESSAGES.unknownBook };
  }

  if (!pseudo && !email) {
    return { success: false, error: VISITOR_MESSAGES.identifiersRequired };
  }

  const secret = getDownloadSecret();
  if (!secret) {
    console.error('DOWNLOAD_SECRET manquant : ajoutez-le dans .env.local ou sur Vercel.');
    return { success: false, error: VISITOR_MESSAGES.unavailable };
  }

  // L'accès dépend entièrement de la liste blanche : en cas d'erreur Google Sheets,
  // on refuse (échec fermé) au lieu d'accorder un accès par défaut.
  let lookup;
  try {
    lookup = await findGrantFor({ pseudo, email });
  } catch (error) {
    console.error('Recherche d’autorisation impossible :', describeSheetsError(error), error);
    return { success: false, error: VISITOR_MESSAGES.unavailable };
  }

  if (!lookup.found) {
    return { success: false, error: VISITOR_MESSAGES.unknownAccess };
  }

  if (lookup.status === 'revoked') {
    return { success: false, error: VISITOR_MESSAGES.revoked };
  }

  if (lookup.status === 'expired') {
    return { success: false, error: VISITOR_MESSAGES.expired };
  }

  // Les coordonnées complètes restent facultatives : on ne les enregistre que
  // si les deux champs sont fournis, et un échec n'empêche pas le téléchargement.
  if (pseudo && email) {
    await appendUserToSheet(pseudo, email);
  }

  // Le jeton identifie l'autorisation : l'API revérifie ensuite son état à chaque
  // requête, ce qui rend une révocation ou une expiration immédiatement effective.
  const token = await new SignJWT({
    grantId: lookup.grant.id,
    book: book.slug,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .setIssuedAt()
    .sign(secret);

  return { success: true, token };
}
