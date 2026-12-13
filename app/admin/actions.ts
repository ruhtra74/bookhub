'use server'

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  authenticateAdmin,
  createAdminSession,
  destroyAdminSession,
  isAdminAuthConfigured,
  requireAdmin,
  updateAdminPassword,
  verifyPassword,
} from '@/lib/adminAuth';
import { createGrant, renewGrant, revokeGrant } from '@/lib/accessSheet';
import { describeSheetsError } from '@/lib/googleSheets';
import { ADMIN_MESSAGES } from '@/lib/messages';
import { getPasswordRecord } from '@/lib/settingsSheet';

export interface AdminFormState {
  error?: string;
  success?: string;
}

const MAX_IDENTIFIER_LENGTH = 160;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 200;

function readField(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function loginAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const password = String(formData.get('password') ?? '');

  if (!password) return { error: ADMIN_MESSAGES.passwordRequired };
  if (!isAdminAuthConfigured()) {
    console.error('Session admin non configurée : ADMIN_SESSION_SECRET et DOWNLOAD_SECRET sont absents.');
    return { error: ADMIN_MESSAGES.unavailable };
  }

  let session;
  try {
    session = await authenticateAdmin(password);
  } catch (error) {
    console.error('Connexion admin impossible :', describeSheetsError(error), error);
    return { error: ADMIN_MESSAGES.unavailable };
  }

  if (!session) return { error: ADMIN_MESSAGES.wrongPassword };

  try {
    await createAdminSession(session);
  } catch (error) {
    console.error('Création de session admin impossible :', error);
    return { error: ADMIN_MESSAGES.unavailable };
  }

  redirect('/admin');
}

export async function logoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect('/admin');
}

export async function createGrantAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const session = await requireAdmin();
  if (!session) redirect('/admin');

  const pseudo = readField(formData, 'pseudo').slice(0, MAX_IDENTIFIER_LENGTH);
  const email = readField(formData, 'email').slice(0, MAX_IDENTIFIER_LENGTH);

  if (!pseudo && !email) {
    return { error: ADMIN_MESSAGES.identifiersRequired };
  }
  if (email && !isEmail(email)) {
    return { error: ADMIN_MESSAGES.emailInvalid };
  }

  try {
    await createGrant({ pseudo, email });
  } catch (error) {
    console.error('Création d’autorisation impossible :', describeSheetsError(error), error);
    return { error: ADMIN_MESSAGES.grantFailed };
  }

  revalidatePath('/admin');
  return { success: `Accès créé pour ${pseudo || email}.` };
}

export async function revokeGrantAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) redirect('/admin');

  const id = readField(formData, 'id');
  if (!id) return;

  try {
    await revokeGrant(id);
  } catch (error) {
    // L'action ne renvoie pas d'état : le détail reste dans les journaux.
    console.error('Révocation impossible :', describeSheetsError(error), error);
    return;
  }

  revalidatePath('/admin');
}

export async function renewGrantAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const session = await requireAdmin();
  if (!session) redirect('/admin');

  const id = readField(formData, 'id');
  if (!id) return { error: ADMIN_MESSAGES.grantRenewalFailed };

  let renewed;
  try {
    renewed = await renewGrant(id);
  } catch (error) {
    console.error('Renouvellement d’accès impossible :', describeSheetsError(error), error);
    return { error: ADMIN_MESSAGES.dataUnavailable };
  }

  if (!renewed) {
    console.warn('Renouvellement d’accès impossible : autorisation absente ou non expirée.', { id });
    return { error: ADMIN_MESSAGES.grantNotExpired };
  }

  revalidatePath('/admin');
  return {
    success: `Accès renouvelé pour ${renewed.pseudo || renewed.email}. Il commencera au premier téléchargement.`,
  };
}

export async function changePasswordAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const session = await requireAdmin();
  if (!session) redirect('/admin');

  const current = String(formData.get('current') ?? '');
  const next = String(formData.get('next') ?? '');
  const confirmation = String(formData.get('confirmation') ?? '');

  if (!current) return { error: ADMIN_MESSAGES.passwordRequired };
  if (next.length < MIN_PASSWORD_LENGTH) {
    return { error: ADMIN_MESSAGES.passwordTooShort };
  }
  if (next.length > MAX_PASSWORD_LENGTH) {
    return { error: ADMIN_MESSAGES.passwordTooLong };
  }
  if (next !== confirmation) {
    return { error: ADMIN_MESSAGES.passwordMismatch };
  }

  let validCurrent = false;
  try {
    const record = await getPasswordRecord();
    if (record) {
      validCurrent = await verifyPassword(current, record.hash);
    } else {
      validCurrent = (await authenticateAdmin(current)) !== null;
    }
  } catch (error) {
    console.error('Vérification du mot de passe impossible :', describeSheetsError(error), error);
    return { error: ADMIN_MESSAGES.dataUnavailable };
  }

  if (!validCurrent) return { error: ADMIN_MESSAGES.currentPasswordWrong };

  try {
    const updatedAt = await updateAdminPassword(next);
    // La session courante est réémise avec la nouvelle date pour ne pas être
    // invalidée par son propre changement de mot de passe.
    await createAdminSession({ pwdAt: updatedAt });
  } catch (error) {
    console.error('Changement de mot de passe impossible :', describeSheetsError(error), error);
    return { error: ADMIN_MESSAGES.passwordUpdateFailed };
  }

  revalidatePath('/admin');
  return { success: 'Mot de passe mis à jour. Les autres sessions ont été déconnectées.' };
}
