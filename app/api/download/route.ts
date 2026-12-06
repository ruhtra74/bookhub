import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { readFile, readdir } from 'fs/promises';
import path from 'path';
import { getBook } from '@/lib/books';
import { getDownloadSecret } from '@/lib/downloadSecret';
import { DOWNLOADS_OPEN } from '@/lib/access';

const PRIVATE_DIR = path.join(process.cwd(), 'private');

/** Renvoie le slug de l'ouvrage autorisé par le token, ou null. */
async function verifyToken(token: string | null): Promise<string | null> {
  const secret = getDownloadSecret();
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const book = getBook(typeof payload.book === 'string' ? payload.book : null);
    return book ? book.slug : null;
  } catch {
    return null;
  }
}

// GET /api/download?token=xxx&list=true          → fichiers disponibles pour l'ouvrage du token
// GET /api/download?token=xxx&file=chapitre-1.mp3 → téléchargement d'un fichier de cet ouvrage
export async function GET(req: NextRequest) {
  if (!DOWNLOADS_OPEN) {
    return NextResponse.json({ error: 'Les téléchargements ne sont pas ouverts pour le moment.' }, { status: 403 });
  }

  const token = req.nextUrl.searchParams.get('token');
  const isList = req.nextUrl.searchParams.get('list') === 'true';
  const fileName = req.nextUrl.searchParams.get('file');

  const bookSlug = await verifyToken(token);
  if (!bookSlug) {
    return NextResponse.json({ error: 'Token invalide ou expiré.' }, { status: 403 });
  }

  const bookDir = path.join(PRIVATE_DIR, bookSlug);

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
    return NextResponse.json({ error: 'Paramètre "file" manquant.' }, { status: 400 });
  }

  // Sécurité : empêche la traversée de répertoire
  const safeName = path.basename(fileName);
  if (!/\.(pdf|mp3|m4a|ogg|wav)$/i.test(safeName)) {
    return NextResponse.json({ error: 'Type de fichier non autorisé.' }, { status: 400 });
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

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        // Préfixé par l'ouvrage : « chapitre-1.mp3 » existe pour chaque livre
        'Content-Disposition': `attachment; filename="${bookSlug}-${safeName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Fichier introuvable.' }, { status: 404 });
  }
}
