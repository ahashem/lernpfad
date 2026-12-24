import { useWords } from '../../app/context.ts';
import { useState } from 'react';
import { attempt } from '../../app/feedback.ts';
import { FileError } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** File input with the message for a file that cannot be used. */
export function FilePick<T>({
  read,
  onRead,
  label = t.restore.choose,
}: {
  label?: string;
  read: (file: File) => Promise<T>;
  onRead: (value: T) => void;
}) {
  const [error, setError] = useState('');
  const errors = useWords(t.fileError);
  const pick = async (file: File | undefined) => {
    setError('');
    if (!file) return;
    try {
      onRead(await read(file));
    } catch (e) {
      setError(errors[e instanceof FileError ? e.code : 'broken']);
    }
  };
  return (
    <>
      <label className={shared.field}>
        {label}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            void attempt(pick(e.target.files?.[0]));
            e.target.value = '';
          }}
        />
      </label>
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
