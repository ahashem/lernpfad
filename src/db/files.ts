/* ---------- reading files ---------- */

export type FileErrorCode = 'json' | 'size' | 'format' | 'newer' | 'limits' | 'broken';
export class FileError extends Error {
  constructor(readonly code: FileErrorCode) {
    super(code);
  }
}

export async function readJson(file: Blob, maxBytes: number): Promise<unknown> {
  if (file.size > maxBytes) throw new FileError('size');
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new FileError('json');
  }
}
/** Checks the envelope, so a file from a newer version gets a clear message. */
export function envelope(raw: unknown, format: string, version: number): Record<string, unknown> {
  const o = raw as Record<string, unknown> | null;
  if (typeof o !== 'object' || o === null || o.format !== format || typeof o.version !== 'number')
    throw new FileError('format');
  if (o.version > version) throw new FileError('newer');
  return o;
}

/* ---------- writing files ---------- */

/** Why something was not saved: it could not be restored later. */
export class SaveError extends Error {
  constructor(readonly code: 'subjects' | 'books' | 'freeDays' | 'backup') {
    super(code);
  }
}

/** The text of a saved file. Size limits apply to exactly this. */
export const fileText = (content: unknown): string => JSON.stringify(content, null, 1);
