import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getPasswordRecord, savePasswordRecord } from './settingsSheet';

// Authentification de l'administration.
// Le mot de passe est stocké hashé (scrypt) dans Google Sheets ; la session est
// un JWT signé déposé dans un cookie httpOnly.

const scryptAsync = promisify(scrypt);

const COOKIE_NAME = 'bookhub_admin';
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const SCRYPT_KEY_LENGTH = 64;

export interface AdminSession {
  /** Date de dernière modification du mot de passe, pour invalider les sessions. */
  pwdAt: string;
}

function getSessionSecret(): Uint8Array | null {
  const value = process.env.ADMIN_SESSION_SECRET || process.env.DOWNLOAD_SECRET;
  return value ? new TextEncoder().encode(value) : null;
}

export function isAdminAuthConfigured(): boolean {
  return getSessionSecret() !== null;
}

/** Hash scrypt au format `scrypt$<sel base64>$<hash base64>`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scryptAsync(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  return `scrypt$${salt.toString('base64')}$${derived.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltB64, hashB64] = stored.split('$');
  if (algorithm !== 'scrypt' || !saltB64 || !hashB64) return false;

  try {
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(hashB64, 'base64');
    if (expected.length === 0) return false;

    const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Comparaison à temps constant pour le mot de passe d'amorçage. */
function safeEqualText(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

/**
 * Vérifie un mot de passe admin.
 * - Si un hash existe dans la feuille, il fait foi.
 * - Sinon, `ADMIN_PASSWORD` sert d'amorçage : le hash est créé au premier login.
 * Échoue (throw) si Google Sheets est indisponible.
 */
export async function authenticateAdmin(password: string): Promise<AdminSession | null> {
  const record = await getPasswordRecord();

  if (record) {
    const valid = await verifyPassword(password, record.hash);
    return valid ? { pwdAt: record.updatedAt } : null;
  }

  const bootstrap = process.env.ADMIN_PASSWORD;
  if (!bootstrap || !safeEqualText(password, bootstrap)) return null;

  const updatedAt = new Date().toISOString();
  await savePasswordRecord(await hashPassword(password), updatedAt);
  return { pwdAt: updatedAt };
}

/** Remplace le mot de passe et renvoie la nouvelle date de modification. */
export async function updateAdminPassword(newPassword: string): Promise<string> {
  const updatedAt = new Date().toISOString();
  await savePasswordRecord(await hashPassword(newPassword), updatedAt);
  return updatedAt;
}

export async function createAdminSession(session: AdminSession): Promise<void> {
  const secret = getSessionSecret();
  if (!secret) throw new Error('ADMIN_SESSION_SECRET (ou DOWNLOAD_SECRET) manquant.');

  const token = await new SignJWT({ role: 'admin', pwdAt: session.pwdAt })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const secret = getSessionSecret();
  if (!secret) return null;

  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    if (payload.role !== 'admin' || typeof payload.pwdAt !== 'string') return null;
    return { pwdAt: payload.pwdAt };
  } catch {
    return null;
  }
}

/** La session reste valide tant que le mot de passe n'a pas changé. */
export async function isAdminSessionCurrent(session: AdminSession): Promise<boolean> {
  const record = await getPasswordRecord();
  if (!record) return true;
  return record.updatedAt === session.pwdAt;
}

/** Session vérifiée, à utiliser dans chaque action protégée. */
export async function requireAdmin(): Promise<AdminSession | null> {
  const session = await getAdminSession();
  if (!session) return null;

  try {
    return (await isAdminSessionCurrent(session)) ? session : null;
  } catch {
    return null;
  }
}

export async function destroyAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
