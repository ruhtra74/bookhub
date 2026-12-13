import { randomUUID } from 'node:crypto';
import { assertHeaders, getWorksheet, withSheetsRetry } from './googleSheets';

// Liste blanche des accès aux ouvrages.
// Chaque ligne de l'onglet « Acces » est une autorisation. Les lignes ne sont
// jamais supprimées : l'onglet sert de journal (expiration et révocation incluses).

export const ACCESS_SHEET_TITLE = 'Acces';
export const ACCESS_HEADERS = [
  'Id',
  'Pseudo',
  'Email',
  'CreeLe',
  'PremierTelechargement',
  'ExpireLe',
  'Revoque',
];

/** Durée d'accès après le premier téléchargement. */
export const ACCESS_DURATION_MS = 5 * 60 * 1000;

export type GrantStatus = 'active' | 'in-progress' | 'expired' | 'revoked';

export interface AccessGrant {
  id: string;
  pseudo: string;
  email: string;
  createdAt: string;
  firstDownloadAt: string | null;
  expiresAt: string | null;
  revoked: boolean;
}

export type GrantLookup =
  | { found: true; grant: AccessGrant; status: GrantStatus }
  | { found: false };

export type Authorization =
  | { ok: true; grant: AccessGrant }
  | { ok: false; reason: 'missing' | 'revoked' | 'expired' };

function read(row: { get: (key: string) => unknown }, key: string): string {
  const value = row.get(key);
  return value === null || value === undefined ? '' : String(value).trim();
}

function isRevoked(value: string): boolean {
  return ['true', 'vrai', 'oui', 'yes', '1'].includes(value.toLowerCase());
}

function toGrant(row: { get: (key: string) => unknown }): AccessGrant {
  return {
    id: read(row, 'Id'),
    pseudo: read(row, 'Pseudo'),
    email: read(row, 'Email'),
    createdAt: read(row, 'CreeLe'),
    firstDownloadAt: read(row, 'PremierTelechargement') || null,
    expiresAt: read(row, 'ExpireLe') || null,
    revoked: isRevoked(read(row, 'Revoque')),
  };
}

/** Normalise un identifiant pour la comparaison (casse, espaces, accents conservés). */
export function normalizeIdentifier(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function grantStatus(grant: AccessGrant, now = Date.now()): GrantStatus {
  if (grant.revoked) return 'revoked';

  if (grant.expiresAt) {
    const expiresAt = Date.parse(grant.expiresAt);
    // Date illisible : on refuse par prudence plutôt que d'accorder un accès illimité.
    if (Number.isNaN(expiresAt) || expiresAt <= now) return 'expired';
  }

  if (grant.firstDownloadAt) return 'in-progress';
  return 'active';
}

async function getAccessSheet() {
  const sheet = await getWorksheet(ACCESS_SHEET_TITLE, ACCESS_HEADERS);
  return sheet;
}

/** Recherche une autorisation correspondant au pseudo et/ou à l'email fournis. */
export async function findGrantFor(identifiers: {
  pseudo?: string;
  email?: string;
}): Promise<GrantLookup> {
  const pseudo = normalizeIdentifier(identifiers.pseudo ?? '');
  const email = normalizeIdentifier(identifiers.email ?? '');
  if (!pseudo && !email) return { found: false };

  const sheet = await getAccessSheet();
  const rows = await withSheetsRetry(() => sheet.getRows());
  assertHeaders(sheet, ACCESS_SHEET_TITLE, ACCESS_HEADERS);

  const matches = rows
    .map(toGrant)
    .filter(grant => {
      if (pseudo && normalizeIdentifier(grant.pseudo) === pseudo) return true;
      if (email && normalizeIdentifier(grant.email) === email) return true;
      return false;
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  if (matches.length === 0) return { found: false };

  // Une autorisation encore valable prime sur une autorisation expirée ou révoquée.
  const usable =
    matches.find(grant => {
      const status = grantStatus(grant);
      return status === 'active' || status === 'in-progress';
    }) ?? matches[0];

  return { found: true, grant: usable, status: grantStatus(usable) };
}

/** Crée une autorisation. Au moins un des deux identifiants est obligatoire. */
export async function createGrant(identifiers: {
  pseudo?: string;
  email?: string;
}): Promise<AccessGrant> {
  const pseudo = (identifiers.pseudo ?? '').trim();
  const email = (identifiers.email ?? '').trim();
  if (!pseudo && !email) {
    throw new Error('Renseignez au moins un pseudo ou un email.');
  }

  const sheet = await getAccessSheet();
  const grant: AccessGrant = {
    id: randomUUID(),
    pseudo,
    email,
    createdAt: new Date().toISOString(),
    firstDownloadAt: null,
    expiresAt: null,
    revoked: false,
  };

  await sheet.addRow(
    {
      Id: grant.id,
      Pseudo: grant.pseudo,
      Email: grant.email,
      CreeLe: grant.createdAt,
      PremierTelechargement: '',
      ExpireLe: '',
      Revoque: '',
    },
    { raw: true },
  );

  return grant;
}

/** Journal complet, du plus récent au plus ancien. */
export async function listGrants(): Promise<AccessGrant[]> {
  const sheet = await getAccessSheet();
  const rows = await withSheetsRetry(() => sheet.getRows());
  assertHeaders(sheet, ACCESS_SHEET_TITLE, ACCESS_HEADERS);

  return rows
    .map(toGrant)
    .filter(grant => grant.id !== '')
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

/** Révoque une autorisation sans supprimer la ligne (journal conservé). */
export async function revokeGrant(id: string): Promise<boolean> {
  const sheet = await getAccessSheet();
  const rows = await withSheetsRetry(() => sheet.getRows());
  assertHeaders(sheet, ACCESS_SHEET_TITLE, ACCESS_HEADERS);

  const row = rows.find(candidate => read(candidate, 'Id') === id);
  if (!row) return false;

  row.set('Revoque', 'TRUE');
  await row.save({ raw: true });
  return true;
}

/**
 * Redonne un accès à une personne dont l'autorisation a expiré.
 * Une nouvelle ligne est créée avec les mêmes identifiants ; l'ancienne reste
 * dans le journal. Retourne `null` si la ligne d'origine est introuvable.
 */
export async function renewGrant(id: string): Promise<AccessGrant | null> {
  const sheet = await getAccessSheet();
  const rows = await withSheetsRetry(() => sheet.getRows());
  assertHeaders(sheet, ACCESS_SHEET_TITLE, ACCESS_HEADERS);

  const row = rows.find(candidate => read(candidate, 'Id') === id);
  if (!row) return null;

  const grant = toGrant(row);
  if (
    grantStatus(grant) !== 'expired' ||
    (!grant.pseudo && !grant.email)
  ) {
    return null;
  }

  return createGrant({ pseudo: grant.pseudo, email: grant.email });
}

/**
 * Vérifie qu'une autorisation permet encore l'accès.
 * Avec `startTimer`, le premier téléchargement déclenche la fenêtre de 5 minutes.
 */
export async function authorizeGrant(
  id: string,
  { startTimer = false }: { startTimer?: boolean } = {},
): Promise<Authorization> {
  if (!id) return { ok: false, reason: 'missing' };

  const sheet = await getAccessSheet();
  const rows = await withSheetsRetry(() => sheet.getRows());
  assertHeaders(sheet, ACCESS_SHEET_TITLE, ACCESS_HEADERS);

  const row = rows.find(candidate => read(candidate, 'Id') === id);
  if (!row) return { ok: false, reason: 'missing' };

  const grant = toGrant(row);
  const status = grantStatus(grant);
  if (status === 'revoked') return { ok: false, reason: 'revoked' };
  if (status === 'expired') return { ok: false, reason: 'expired' };

  if (startTimer && !grant.firstDownloadAt) {
    const startedAt = new Date();
    row.set('PremierTelechargement', startedAt.toISOString());
    row.set('ExpireLe', new Date(startedAt.getTime() + ACCESS_DURATION_MS).toISOString());
    await row.save({ raw: true });
    return { ok: true, grant: toGrant(row) };
  }

  return { ok: true, grant };
}
