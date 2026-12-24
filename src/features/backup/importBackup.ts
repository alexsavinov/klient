import {
  BlobReader,
  BlobWriter,
  configure,
  Data64URIWriter,
  type FileEntry,
  TextWriter,
  ZipReader,
} from '@zip.js/zip.js';
import {
  dataUrlToBlob,
  imageData,
  importRecords,
  type Media,
  type MediaFile,
  type Procedure,
  type Row,
  toClient,
} from '@/data';
import { imageThumb } from '@/features/media';
import { FORMAT, imageType, VERSION } from './format';

configure({ useWebWorkers: false });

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
  if (Number(data.version) > VERSION)
    throw new Error('копия сделана в более новой версии, сначала обновите приложение');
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
    pick(row, ['id', 'clientId', 'title', 'date', 'important', 'details', 'care']),
  );
  await importRecords({ clients, procedures, media }, files);
  return clients.length;
}

async function importZip(file: File) {
  const zip = new ZipReader(new BlobReader(file));
  try {
    const list = await zip.getEntries().catch(() => {
      throw notBackup();
    });
    // Mac при переупаковке записывает «й» и «ё» двумя знаками, поэтому имена приводим к одному виду.
    const entries = new Map(
      list.filter((e): e is FileEntry => !e.directory).map(e => [e.filename.normalize('NFC'), e]),
    );
    const find = (path: unknown) => entries.get(String(path ?? '').normalize('NFC'));
    /** Во второй версии картинка лежит прямо в записи, в третьей там путь к файлу. */
    const image = async (value: unknown) =>
      imageData(value) || ((await find(value)?.getData(new Data64URIWriter(imageType(String(value))))) ?? '');

    const index = find('data.json');
    if (!index) throw notBackup();
    const data = parse(await index.getData(new TextWriter()));
    const media: Media[] = [];
    const files: MediaFile[] = [];
    for (const row of rows(data.media)) {
      const item: Media = {
        ...pick(row, ['id', 'clientId', 'procedureId', 'type']),
        created: Number(row.created) || 0,
        thumb: await image(row.thumb),
      };
      const entry = find(row.file ?? `media/${item.id}`);
      if (!entry || !/^(image|video)\//.test(item.type)) continue;
      media.push(item);
      files.push({ id: item.id, blob: await entry.getData(new BlobWriter(item.type)) });
    }
    const clients = [];
    for (const row of rows(data.clients)) clients.push({ ...row, avatar: await image(row.avatar) });
    return await save({ ...data, clients }, media, files);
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
