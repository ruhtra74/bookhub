// Clé de signature des tokens de téléchargement.
// Renvoie null si DOWNLOAD_SECRET est absent : une clé vide ferait planter jose
// avec une erreur peu lisible côté Next.js.
export function getDownloadSecret(): Uint8Array | null {
  const value = process.env.DOWNLOAD_SECRET;
  return value ? new TextEncoder().encode(value) : null;
}
