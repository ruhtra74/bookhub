import { GoogleSpreadsheet, type GoogleSpreadsheetWorksheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

// Accès au classeur Google Sheets.
// Le document est recréé à chaque appel : les données restent la source de vérité
// (aucun cache mémoire, pour que les changements de l'admin soient vus aussitôt).

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

// Erreurs réseau ou de quota qui méritent une seconde tentative.
const TRANSIENT_CODES = new Set([
  'ETIMEDOUT',
  'ECONNRESET',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EPIPE',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_SOCKET',
]);
const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY &&
      process.env.GOOGLE_SHEET_ID,
  );
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as { status?: unknown; response?: { status?: unknown } };
  const status =
    typeof candidate.status === 'number' ? candidate.status : candidate.response?.status;
  return typeof status === 'number' ? status : null;
}

function codeOf(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isTransientSheetsError(error: unknown): boolean {
  if (TRANSIENT_CODES.has(codeOf(error) ?? '')) return true;

  const status = statusOf(error);
  if (status !== null && TRANSIENT_STATUS.has(status)) return true;

  return /ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|socket hang up|fetch failed|failed, reason|getaddrinfo|network|header row/i.test(
    messageOf(error),
  );
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Rejoue une lecture quand Google souffle (timeout, 5xx, quota).
 * À n'utiliser que pour des opérations idempotentes : une écriture rejouée
 * pourrait créer une ligne en double.
 */
export async function withSheetsRetry<T>(
  operation: () => Promise<T>,
  attempts = 3,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts - 1 || !isTransientSheetsError(error)) break;
      await sleep(300 * 2 ** attempt);
    }
  }

  throw lastError;
}

/**
 * Traduit une erreur Google Sheets en message court et actionnable.
 * Ne contient jamais de secret : uniquement la nature du problème.
 */
export function describeSheetsError(error: unknown): string {
  if (!isGoogleSheetsConfigured()) {
    return 'Les variables GOOGLE_* sont manquantes dans l’environnement.';
  }

  const message = messageOf(error);
  const status = statusOf(error);

  if (
    status === 401 ||
    /invalid_grant|invalid_client|invalid key|DECODER|private key/i.test(message)
  ) {
    return 'Le compte de service Google est refusé : vérifiez GOOGLE_SERVICE_ACCOUNT_EMAIL et GOOGLE_PRIVATE_KEY.';
  }

  if (status === 403) {
    return 'Le compte de service n’a pas les droits d’édition sur le classeur (ou le quota est dépassé).';
  }

  if (status === 404) {
    return 'Le classeur est introuvable : vérifiez GOOGLE_SHEET_ID et le partage du fichier.';
  }

  if (/header row/i.test(message)) {
    return 'La ligne d’en-tête d’un onglet est vide : rétablissez les colonnes attendues.';
  }

  if (isTransientSheetsError(error)) {
    return 'Google Sheets est momentanément injoignable. Réessayez dans quelques instants.';
  }

  return 'Google Sheets a renvoyé une erreur inattendue.';
}

function getSpreadsheet(): GoogleSpreadsheet {
  if (!isGoogleSheetsConfigured()) {
    throw new Error('Google Sheets non configuré : variables GOOGLE_* manquantes.');
  }

  const auth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: SCOPES,
  });

  return new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID as string, auth);
}

/**
 * Après la création d'un onglet, Google peut renvoyer une ligne d'en-tête vide
 * pendant quelques centaines de millisecondes. On patiente avant de lire.
 */
async function waitForHeaderRow(
  sheet: GoogleSpreadsheetWorksheet,
  title: string,
  attempts = 4,
): Promise<void> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      await sheet.loadHeaderRow();
      return;
    } catch (error) {
      if (attempt === attempts - 1) {
        throw new Error(
          `Onglet « ${title} » : la ligne d’en-tête est vide ou illisible.`,
          { cause: error },
        );
      }
      await sleep(250 * (attempt + 1));
    }
  }
}

/**
 * Renvoie un onglet par son titre, en le créant avec ses en-têtes s'il n'existe pas.
 * Évite toute manipulation manuelle du classeur au premier lancement.
 */
export async function getWorksheet(
  title: string,
  headers: string[],
): Promise<GoogleSpreadsheetWorksheet> {
  return withSheetsRetry(async () => {
    const doc = getSpreadsheet();
    await doc.loadInfo();

    const existing = doc.sheetsByTitle[title];
    if (existing) return existing;

    try {
      const created = await doc.addSheet({ title, headerValues: headers });
      await waitForHeaderRow(created, title);
      return created;
    } catch (error) {
      // Deux requêtes simultanées ont pu créer l'onglet entre-temps.
      await doc.loadInfo();
      const concurrent = doc.sheetsByTitle[title];
      if (!concurrent) throw error;
      await waitForHeaderRow(concurrent, title);
      return concurrent;
    }
  });
}

/** Vérifie que l'onglet possède bien toutes les colonnes attendues. */
export function assertHeaders(
  sheet: GoogleSpreadsheetWorksheet,
  title: string,
  headers: string[],
): void {
  let loaded: string[];
  try {
    loaded = sheet.headerValues;
  } catch {
    throw new Error(`Onglet « ${title} » : la ligne d’en-tête n’est pas chargée.`);
  }

  const missing = headers.filter(header => !loaded.includes(header));
  if (missing.length > 0) {
    throw new Error(
      `Onglet « ${title} » : colonnes manquantes (${missing.join(', ')}).`,
    );
  }
}

/** Ajout d'un contact à la première feuille du classeur (facultatif, best-effort). */
export const appendUserToSheet = async (pseudo: string, email: string) => {
  try {
    const doc = getSpreadsheet();
    await doc.loadInfo();

    const sheet = doc.sheetsByIndex[0];
    if (!sheet) throw new Error('Aucune feuille de contacts dans le classeur.');

    await sheet.addRow({
      Date: new Date().toISOString(),
      Pseudo: pseudo,
      Email: email,
    });

    return { success: true };
  } catch (error) {
    console.error('Erreur Google Sheets:', error);
    return { success: false, error };
  }
};
