import { Paperclip } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';

interface PickFilesProps {
  label: string;
  accept: string;
  multiple?: boolean;
  busy?: boolean;
  /** Строкой со скрепкой вместо большой кнопки. */
  asLink?: boolean;
  onPick: (files: File[]) => void;
}

export function PickFiles({ label, accept, multiple, busy, asLink, onPick }: PickFilesProps) {
  const input = useRef<HTMLInputElement>(null);
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    // Иначе повторный выбор того же файла не сработает.
    e.target.value = '';
    if (files.length) onPick(files);
  };
  return (
    <>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={change} />
      <button
        type="button"
        className={asLink ? 'attach' : 'btn alt'}
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {asLink && <Paperclip size={20} />}
        {busy ? 'Подождите…' : label}
      </button>
    </>
  );
}
