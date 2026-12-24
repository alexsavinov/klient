import {
  BlobReader,
  BlobWriter,
  configure,
  type FileEntry,
  TextReader,
  TextWriter,
  ZipReader,
  ZipWriter,
} from '@zip.js/zip.js';
import { dataUrlToBlob, db, imageData, type Media, type MediaFile, type Procedure, type Row, toClient } from '@/data';
import { imageThumb } from '@/features/media';
import { today } from '@/shared/lib';

// Метка формата осталась от первой версии: по ней узнаём свои файлы, старые копии тоже.
const FORMAT = 'cosmetic';
configure({ useWebWorkers: false });

export async function createBackup(): Promise<File> {
  const [clients, procedures, media] = await Promise.all([
    db.clients.toArray(),
    db.procedures.toArray(),
    db.media.toArray(),
  ]);
  // Фото и видео уже сжаты, поэтому складываем без сжатия.
  const zip = new ZipWriter(new BlobWriter('application/zip'), { level: 0 });
  await zip.add('data.json', new TextReader(JSON.stringify({ app: FORMAT, version: 2, clients, procedures, media })));
  for (const { id } of media) {
    const file = await db.files.get(id);
    if (file) await zip.add(`media/${id}`, new BlobReader(file.blob));
  }
  return new File([await zip.close()], `cosmo-${today()}.zip`, { type: 'application/zip' });
}

/** Возвращает, сколько клиентов в копии. Записи с теми же id заменяются, остальные не трогаются. */
export async function importBackup(file: File): Promise<number> {
  const isZip = (await file.slice(0, 2).text()) === 'PK';
  return isZip ? importZip(file) : importJson(parse(await file.text()));
}

const notBackup = () => new Error('это не файл копии');

function parse(text: string): Row {
  let data: Row | null = null;
  try {
    data = JSON.parse(text);
  } catch {
    // Ниже общая ошибка.
  }
  if (data?.app !== FORMAT) throw notBackup();
  return data;
}

function rows(value: unknown): Row[] {
  if (!Array.isArray(value)) throw notBackup();
  return value;
}

const pick = <K extends string>(row: Row, keys: K[]) =>
  Object.fromEntries(keys.map(key => [key, String(row[key] ?? '')])) as Record<K, string>;

async function save(data: Row, media: Media[], files: MediaFile[]) {
  const clients = rows(data.clients).map(toClient);
  const procedures: Procedure[] = rows(data.procedures).map(row =>
    pick(row, ['id', 'clientId', 'title', 'date', 'details', 'care']),
  );
  await db.transaction('rw', db.clients, db.procedures, db.media, db.files, async () => {
    await db.clients.bulkPut(clients);
    await db.procedures.bulkPut(procedures);
    await db.media.bulkPut(media);
    await db.files.bulkPut(files);
  });
  return clients.length;
}

async function importZip(file: File) {
  const zip = new ZipReader(new BlobReader(file));
  try {
    const entries = new Map(
      (await zip.getEntries()).filter((e): e is FileEntry => !e.directory).map(e => [e.filename, e]),
    );
    const index = entries.get('data.json');
    if (!index) throw notBackup();
    const data = parse(await index.getData(new TextWriter()));
    const media: Media[] = [];
    const files: MediaFile[] = [];
    for (const row of rows(data.media)) {
      const item: Media = {
        ...pick(row, ['id', 'clientId', 'procedureId', 'type']),
        created: Number(row.created) || 0,
        thumb: imageData(row.thumb),
      };
      const entry = entries.get(`media/${item.id}`);
      if (!entry || !/^(image|video)\//.test(item.type)) continue;
      media.push(item);
      files.push({ id: item.id, blob: await entry.getData(new BlobWriter(item.type)) });
    }
    return await save(data, media, files);
  } finally {
    await zip.close();
  }
}

/** Копии первой версии: один JSON, фото внутри в виде data URL. */
async function importJson(data: Row) {
  const media: Media[] = [];
  const files: MediaFile[] = [];
  for (const row of rows(data.photos)) {
    const image = imageData(row.data);
    if (!image) continue;
    const blob = dataUrlToBlob(image);
    media.push({
      ...pick(row, ['id', 'clientId']),
      procedureId: '',
      type: blob.type,
      created: Number(row.created) || 0,
      thumb: await imageThumb(blob),
    });
    files.push({ id: String(row.id), blob });
  }
  return save(data, media, files);
}
