export type TagKey = 'allergy' | 'debt' | 'delicate' | 'special';

export interface Tag {
  on: boolean;
  text: string;
}

export interface Client {
  id: string;
  name: string;
  surname: string;
  phone: string;
  birth: string;
  notes: string;
  avatar: string;
  instagram: string;
  facebook: string;
  tags: Record<TagKey, Tag>;
}

export interface Procedure {
  id: string;
  clientId: string;
  title: string;
  date: string;
  /** Нет у процедур, созданных до версии 0.8.0. */
  important?: string;
  details: string;
  care: string;
}

/** Описание фото или видео. Сам файл лежит отдельно в MediaFile, чтобы списки не загружали в память все видео. */
export interface Media {
  id: string;
  clientId: string;
  procedureId: string;
  type: string;
  created: number;
  thumb: string;
}

export interface MediaFile {
  id: string;
  blob: Blob;
}

/** Обработанный файл, который ещё не привязан к клиенту и не записан в базу. */
export interface NewMedia {
  media: Omit<Media, 'clientId' | 'procedureId'>;
  blob: Blob;
}

/** Запись неизвестной версии: из старой базы или из файла копии. */
export type Row = Record<string, unknown>;
