import { BlobReader, BlobWriter, TextReader, TextWriter, ZipReader, ZipWriter, configure, type FileEntry } from '@zip.js/zip.js';
import { dataUrlToBlob, db, imageData, toClient, type Media, type MediaFile, type Procedure, type Row } from './db';
import { imageThumb } from './media';
import { today } from './utils';

const FORMAT = 'cosmetic';
configure({ useWebWorkers: false });

export async function createBackup(): Promise<File> {
  const [clients, procedures, media] = await Promise.all([db.clients.toArray(), db.procedures.toArray(), db.media.toArray()]);
  // Фото и видео уже сжаты, поэтому складываем без сжатия.
  const zip = new ZipWriter(new BlobWriter('application/zip'), { level: 0 });
  await zip.add('data.json', new TextReader(JSON.stringify({ app: FORMAT, version: 2, clients, procedures, media })));
  for (const m of media) {
    const file = await db.files.get(m.id);
    if (file) await zip.add(`media/${m.id}`, new BlobReader(file.blob));
  }
  return new File([await zip.close()], `cosmo-${today()}.zip`, { type: 'application/zip' });
}

export async function saveFile(file: File) {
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

const pick = <K extends string>(row: Row, keys: K[]) =>
  Object.fromEntries(keys.map(k => [k, String(row[k] ?? '')])) as Record<K, string>;
const rows = (v: unknown): Row[] => {
  if (!Array.isArray(v)) throw new Error('это не файл копии');
  return v as Row[];
};
function parse(text: string): Row {
  let d: Row | null = null;
  try { d = JSON.parse(text); } catch { /* ниже общая ошибка */ }
  if (d?.app !== FORMAT) throw new Error('это не файл копии');
  return d;
}

async function save(d: Row, media: Media[], files: MediaFile[]) {
  const clients = rows(d.clients).map(toClient);
  const procedures: Procedure[] = rows(d.procedures).map(r => pick(r, ['id', 'clientId', 'title', 'date', 'details', 'care']));
  await db.transaction('rw', db.clients, db.procedures, db.media, db.files, async () => {
    await db.clients.bulkPut(clients);
    await db.procedures.bulkPut(procedures);
    await db.media.bulkPut(media);
    await db.files.bulkPut(files);
  });
  return clients.length;
}

/** Копии первой версии: один JSON, фото внутри в виде data URL. */
async function importJson(d: Row) {
  const media: Media[] = [];
  const files: MediaFile[] = [];
  for (const r of rows(d.photos)) {
    const data = imageData(r.data);
    if (!data) continue;
    const blob = dataUrlToBlob(data);
    media.push({ ...pick(r, ['id', 'clientId']), procedureId: '', type: blob.type, created: Number(r.created) || 0, thumb: await imageThumb(blob) });
    files.push({ id: String(r.id), blob });
  }
  return save(d, media, files);
}

async function importZip(file: File) {
  const zip = new ZipReader(new BlobReader(file));
  const entries = new Map((await zip.getEntries()).filter((e): e is FileEntry => !e.directory).map(e => [e.filename, e]));
  const index = entries.get('data.json');
  if (!index) throw new Error('это не файл копии');
  const d = parse(await index.getData(new TextWriter()));
  const media: Media[] = [];
  const files: MediaFile[] = [];
  for (const r of rows(d.media)) {
    const m: Media = { ...pick(r, ['id', 'clientId', 'procedureId', 'type']), created: Number(r.created) || 0, thumb: imageData(r.thumb) };
    const entry = entries.get(`media/${m.id}`);
    if (!entry || !/^(image|video)\//.test(m.type)) continue;
    media.push(m);
    files.push({ id: m.id, blob: await entry.getData(new BlobWriter(m.type)) });
  }
  await zip.close();
  return save(d, media, files);
}

export async function importBackup(file: File): Promise<number> {
  const isZip = (await file.slice(0, 2).text()) === 'PK';
  return isZip ? importZip(file) : importJson(parse(await file.text()));
}
