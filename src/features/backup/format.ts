// Устройство копии: data.json с записями, папка на каждого клиента с его фото и видео и пояснение для человека.
import { fullName, type Snapshot } from '@/data';
import { localDate } from '@/shared/lib';

/** Метка осталась от первой версии: по ней узнаём свои файлы, старые копии тоже. */
export const FORMAT = 'cosmetic';
/** 1: один JSON. 2: файлы media/<id>, картинки строками в JSON. 3: все картинки отдельными файлами с именами. */
export const VERSION = 3;

export const README = {
  name: 'Что здесь лежит.txt',
  text: `Резервная копия приложения Klient

Клиенты — папка на каждого клиента: аватар, фото и видео. В имени файла дата и название процедуры.
data.json — карты клиентов, метки и процедуры.
Служебное — маленькие превью для приложения.

Чтобы вернуть данные, откройте в приложении «Резервная копия» → «Восстановить из копии» и выберите архив целиком.
Файлы внутри не переименовывайте: приложение находит их по именам.
`,
};

const EXTENSIONS: Record<string, string> = { jpeg: 'jpg', quicktime: 'mov' };
const extension = (type: string) => {
  const kind = type.split('/')[1] ?? '';
  return EXTENSIONS[kind] ?? (kind.replace(/^x-|\W/g, '') || 'bin');
};
export const imageType = (path: string) => `image/${path.split('.').at(-1)?.replace(/^jpg$/, 'jpeg')}`;

/** Имя, которое примут и iPhone, и Windows. */
const safe = (name: string) =>
  [...name.normalize('NFC').replace(/[\p{Cc}\\/:*?"<>|]/gu, ' ')]
    .slice(0, 60)
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '') || 'Без имени';

/** Раздаёт имена так, чтобы они не повторялись. Регистр не различает, как и большинство дисков. */
function uniqueNames() {
  const taken = new Set<string>();
  return (name: string, ending = '') => {
    for (let i = 1; ; i++) {
      const path = `${name}${i > 1 ? ` ${i}` : ''}${ending}`;
      if (taken.has(path.toLowerCase())) continue;
      taken.add(path.toLowerCase());
      return path;
    }
  };
}

/** Где в копии лежат аватарки, превью, фото и видео: «Анна Тестова/2026-12-24 Ботокс.jpg». */
export function planPaths({ clients, procedures, media }: Snapshot) {
  const unique = uniqueNames();
  const folders = new Map(clients.map(c => [c.id, unique(`Клиенты/${safe(fullName(c))}`)]));
  const titles = new Map(procedures.map(p => [p.id, `${p.date} ${p.title}`]));
  return {
    avatar: (clientId: string, type: string) => unique(`${folders.get(clientId)}/Аватар`, `.${extension(type)}`),
    media: new Map(
      media.map(m => {
        const name = safe(titles.get(m.procedureId) ?? localDate(m.created));
        return [m.id, unique(`${folders.get(m.clientId) ?? 'Клиенты/Без имени'}/${name}`, `.${extension(m.type)}`)];
      }),
    ),
    preview: (mediaId: string, type: string) => `Служебное/превью/${mediaId}.${extension(type)}`,
  };
}
