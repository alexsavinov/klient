import { useState } from 'react';
import type { NewMedia } from '@/data';
import { attempt } from '@/shared/lib';
import { PickFiles } from '@/shared/ui';
import { prepareMedia } from './prepareMedia';

interface AddMediaProps {
  onAdd: (item: NewMedia) => unknown;
  onBusy?: (busy: boolean) => void;
  asLink?: boolean;
}

export function AddMedia({ onAdd, onBusy, asLink }: AddMediaProps) {
  const [busy, setBusy] = useState(false);
  const changeBusy = (value: boolean) => {
    setBusy(value);
    onBusy?.(value);
  };
  // По одному: ошибка в одном файле не мешает добавить остальные.
  const add = async (files: File[]) => {
    changeBusy(true);
    for (const file of files) await attempt(async () => onAdd(await prepareMedia(file)));
    changeBusy(false);
  };
  return (
    <PickFiles
      label="Добавить фото или видео"
      accept="image/*,video/*"
      multiple
      busy={busy}
      asLink={asLink}
      onPick={add}
    />
  );
}
