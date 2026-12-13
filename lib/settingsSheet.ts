import { assertHeaders, getWorksheet, withSheetsRetry } from './googleSheets';

// Réglages persistants de l'administration (mot de passe hashé, dates de mise à jour).
// Stockés dans l'onglet « Config » sous forme de paires clé/valeur.

export const CONFIG_SHEET_TITLE = 'Config';
export const CONFIG_HEADERS = ['Cle', 'Valeur'];

const PASSWORD_HASH_KEY = 'adminPasswordHash';
const PASSWORD_UPDATED_AT_KEY = 'passwordUpdatedAt';

export interface PasswordRecord {
  hash: string;
  updatedAt: string;
}

type ConfigRow = { get: (key: string) => unknown; set: (key: string, value: string) => void; save: (options?: { raw?: boolean }) => Promise<unknown> };

async function readConfigRows(): Promise<{
  sheet: Awaited<ReturnType<typeof getWorksheet>>;
  rows: ConfigRow[];
}> {
  const sheet = await getWorksheet(CONFIG_SHEET_TITLE, CONFIG_HEADERS);
  const rows = (await withSheetsRetry(() => sheet.getRows())) as unknown as ConfigRow[];
  assertHeaders(sheet, CONFIG_SHEET_TITLE, CONFIG_HEADERS);
  return { sheet, rows };
}

function readValue(row: ConfigRow, key: string): string {
  const value = row.get(key);
  return value === null || value === undefined ? '' : String(value).trim();
}

function findValue(rows: ConfigRow[], key: string): string {
  const row = rows.find(candidate => readValue(candidate, 'Cle') === key);
  return row ? readValue(row, 'Valeur') : '';
}

/** Hash du mot de passe admin et date de dernière modification, ou null si absent. */
export async function getPasswordRecord(): Promise<PasswordRecord | null> {
  const { rows } = await readConfigRows();
  const hash = findValue(rows, PASSWORD_HASH_KEY);
  if (!hash) return null;
  return { hash, updatedAt: findValue(rows, PASSWORD_UPDATED_AT_KEY) };
}

/** Enregistre un nouveau hash et sa date de modification (création ou mise à jour). */
export async function savePasswordRecord(hash: string, updatedAt: string): Promise<void> {
  const { sheet, rows } = await readConfigRows();

  const entries: [string, string][] = [
    [PASSWORD_HASH_KEY, hash],
    [PASSWORD_UPDATED_AT_KEY, updatedAt],
  ];

  for (const [key, value] of entries) {
    const row = rows.find(candidate => readValue(candidate, 'Cle') === key);
    if (row) {
      row.set('Valeur', value);
      await row.save({ raw: true });
    } else {
      await sheet.addRow({ Cle: key, Valeur: value }, { raw: true });
    }
  }
}
