import { db } from './db';
import { today } from './utils';

const FORMAT = 'cosmetic';

export async function exportData() {
  const [clients, procedures, photos] = await Promise.all([db.clients.toArray(), db.procedures.toArray(), db.photos.toArray()]);
  const file = new File([JSON.stringify({ app: FORMAT, version: 1, clients, procedures, photos })], `cosmo-${today()}.json`, { type: 'application/json' });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return;
    }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}

type Row = Record<string, unknown>;
const pick = <K extends string>(row: Row, keys: K[]) =>
  Object.fromEntries(keys.map(k => [k, String(row[k] ?? '')])) as Record<K, string>;

export async function importData(text: string): Promise<number> {
  let d: { app?: unknown; clients?: unknown; procedures?: unknown; photos?: unknown } | null = null;
  try { d = JSON.parse(text); } catch { /* ниже общая ошибка */ }
  if (d?.app !== FORMAT || !Array.isArray(d.clients) || !Array.isArray(d.procedures) || !Array.isArray(d.photos)) {
    throw new Error('это не файл копии');
  }
  const clients = (d.clients as Row[]).map(r => pick(r, ['id', 'name', 'phone', 'birth', 'medical', 'notes']));
  const procedures = (d.procedures as Row[]).map(r => pick(r, ['id', 'clientId', 'title', 'date', 'details', 'care']));
  const photos = (d.photos as Row[])
    .filter(r => String(r.data).startsWith('data:image/'))
    .map(r => ({ ...pick(r, ['id', 'clientId', 'data']), created: Number(r.created) || 0 }));
  await db.transaction('rw', db.clients, db.procedures, db.photos, async () => {
    await db.clients.bulkPut(clients);
    await db.procedures.bulkPut(procedures);
    await db.photos.bulkPut(photos);
  });
  return clients.length;
}
