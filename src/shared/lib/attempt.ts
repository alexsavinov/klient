function errorText(e: unknown): string {
  const { name, inner, message } = e as { name?: string; inner?: { name?: string }; message?: string };
  if (name === 'QuotaExceededError' || inner?.name === 'QuotaExceededError') return 'на телефоне не хватает места';
  return message || String(e);
}

/** Выполняет действие, а ошибку показывает пользователю вместо того, чтобы молча потерять. */
export async function attempt(fn: () => unknown) {
  try {
    await fn();
  } catch (e) {
    console.error(e);
    alert(`Ошибка: ${errorText(e)}`);
  }
}
