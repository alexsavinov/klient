import { isIOS } from '@/shared/lib';

/** На iPhone открывает «Поделиться», чтобы выбрать место, в остальных браузерах просто скачивает файл. false, если человек передумал. */
export async function saveFile(file: File): Promise<boolean> {
  if (isIOS && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      // Пользователь сам закрыл окно. При любой другой ошибке пробуем скачать.
      if ((e as { name?: string }).name === 'AbortError') return false;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
  return true;
}
