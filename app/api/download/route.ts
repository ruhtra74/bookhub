import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { readFile, readdir } from 'fs/promises';
import path from 'path';
import { getBook } from '@/lib/books';
import { getDownloadSecret } from '@/lib/downloadSecret';
import { DOWNLOADS_OPEN } from '@/lib/access';
import { authorizeGrant, type Authorization } from '@/lib/accessSheet';
import { describeSheetsError } from '@/lib/googleSheets';
import { VISITOR_MESSAGES } from '@/lib/messages';

const PRIVATE_DIR = path.join(process.cwd(), 'private');

interface TokenAccess {
  grantId: string;
  bookSlug: string;
}

/** Renvoie l'autorisation et l'ouvrage autorisés par le token, ou null. */
async function verifyToken(token: string | null): Promise<TokenAccess | null> {
  const secret = getDownloadSecret();
  if (!token || !secret) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const grantId = typeof payload.grantId === 'string' ? payload.grantId : null;
    const book = getBook(typeof payload.book === 'string' ? payload.book : null);
    if (!grantId || !book) return null;
    return { grantId, bookSlug: book.slug };
  } catch {
    return null;
  }
}

function refusal(authorization: Extract<Authorization, { ok: false }>): NextResponse {
  switch (authorization.reason) {
    case 'revoked':
      return NextResponse.json({ error: VISITOR_MESSAGES.revoked }, { status: 403 });
    case 'expired':
      return NextResponse.json({ error: VISITOR_MESSAGES.expired }, { status: 403 });
    default:
      return NextResponse.json({ error: VISITOR_MESSAGES.accessMissing }, { status: 403 });
  }
}

// GET /api/download?token=xxx&list=true          → fichiers disponibles pour l'ouvrage du token
// GET /api/download?token=xxx&file=chapitre-1.mp3 → téléchargement d'un fichier de cet ouvrage
export async function GET(req: NextRequest) {
  if (!DOWNLOADS_OPEN) {
    return NextResponse.json({ error: VISITOR_MESSAGES.downloadsClosed }, { status: 403 });
  }

  const token = req.nextUrl.searchParams.get('token');
  const isList = req.nextUrl.searchParams.get('list') === 'true';
  const fileName = req.nextUrl.searchParams.get('file');

  const access = await verifyToken(token);
  if (!access) {
    return NextResponse.json({ error: VISITOR_MESSAGES.sessionExpired }, { status: 403 });
  }

  // L'autorisation est revérifiée côté serveur : une révocation ou une expiration
  // prend effet immédiatement, même si le token est encore valide.
  let authorization: Authorization;
  try {
    authorization = await authorizeGrant(access.grantId, { startTimer: !isList });
  } catch (error) {
    console.error('Vérification d’autorisation impossible :', describeSheetsError(error), error);
    return NextResponse.json({ error: VISITOR_MESSAGES.unavailable }, { status: 503 });
  }

  if (!authorization.ok) return refusal(authorization);

  const bookDir = path.join(PRIVATE_DIR, access.bookSlug);

  // ── Mode liste ─────────────────────────────────────────────────────────────
  if (isList) {
    try {
      const allFiles = await readdir(bookDir);

      const pdf = allFiles.find(f => f.toLowerCase().endsWith('.pdf')) ?? null;
      const audioFiles = allFiles
        .filter(f => /\.(mp3|m4a|ogg|wav)$/i.test(f))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

      return NextResponse.json({ pdf, audioFiles });
    } catch {
      // Dossier absent : l'ouvrage n'a simplement pas encore de fichiers.
      return NextResponse.json({ pdf: null, audioFiles: [] });
    }
  }

  // ── Mode téléchargement ────────────────────────────────────────────────────
  if (!fileName) {
    return NextResponse.json({ error: VISITOR_MESSAGES.downloadFailed }, { status: 400 });
  }

  // Sécurité : empêche la traversée de répertoire
  const safeName = path.basename(fileName);
  if (!/\.(pdf|mp3|m4a|ogg|wav)$/i.test(safeName)) {
    return NextResponse.json({ error: VISITOR_MESSAGES.downloadFailed }, { status: 400 });
  }

  try {
    const fileBuffer = await readFile(path.join(bookDir, safeName));

    const ext = safeName.split('.').pop()?.toLowerCase();
    const contentType =
      ext === 'pdf' ? 'application/pdf' :
      ext === 'm4a' ? 'audio/mp4' :
      ext === 'ogg' ? 'audio/ogg' :
      ext === 'wav' ? 'audio/wav' :
      'audio/mpeg';

    const headers: Record<string, string> = {
      'Content-Type': contentType,
      // Préfixé par l'ouvrage : « chapitre-1.mp3 » existe pour chaque livre
      'Content-Disposition': `attachment; filename="${access.bookSlug}-${safeName}"`,
      'Cache-Control': 'no-store',
    };

    return new NextResponse(fileBuffer, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: VISITOR_MESSAGES.fileUnavailable }, { status: 404 });
  }
}
