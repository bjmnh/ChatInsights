import type { CaseFile } from './merge.ts';

/** A saved case file may arrive as JSON text. Keep the stored fields, including ledger and decisions. */
export function readStoredCaseFile(value: unknown): CaseFile | null {
  if (!value) return null;
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object') return null;
  return parsed as CaseFile;
}
