import { BlobReader, BlobWriter, configure, TextReader, ZipWriter } from '@zip.js/zip.js';
import { dataUrlToBlob, exportRecords, readFile } from '@/data';
import { today } from '@/shared/lib';
import { FORMAT, planPaths, README, VERSION } from './format';

configure({ useWebWorkers: false });

export async function createBackup(): Promise<File> {
  const records = await exportRecords();
  const paths = planPaths(records);
  // Фото и видео уже сжаты, поэтому складываем без сжатия.
  const zip = new ZipWriter(new BlobWriter('application/zip'), { level: 0 });
  /** Картинку из записи кладёт файлом и возвращает путь к нему. */
  const addImage = async (image: string, path: (type: string) => string) => {
    if (!image) return '';
    const blob = dataUrlToBlob(image);
    const name = path(blob.type);
    await zip.add(name, new BlobReader(blob));
    return name;
  };

  const clients = [];
  for (const client of records.clients) {
    clients.push({ ...client, avatar: await addImage(client.avatar, type => paths.avatar(client.id, type)) });
  }
  const media = [];
  for (const item of records.media) {
    const thumb = await addImage(item.thumb, type => paths.preview(item.id, type));
    const file = paths.media.get(item.id) ?? '';
    const blob = await readFile(item.id);
    if (blob) await zip.add(file, new BlobReader(blob));
    media.push({ ...item, thumb, file });
  }
  const data = { app: FORMAT, version: VERSION, clients, procedures: records.procedures, media };
  // Со знаком в начале Windows не перепутает кодировку.
  await zip.add(README.name, new TextReader(`\uFEFF${README.text}`));
  await zip.add('data.json', new TextReader(JSON.stringify(data, null, 2)));
  // Время в имени, чтобы не спутать копии, сделанные в один день.
  const time = new Date().toTimeString().slice(0, 5).replace(':', '-');
  return new File([await zip.close()], `klient-${today()}-${time}.zip`, { type: 'application/zip' });
}
