// Единственный вход в данные. Сама база наружу не отдаётся: экраны читают и пишут только через эти функции.
export { fullName, toClient } from './client';
export { dataUrlToBlob, imageData } from './dataUrl';
export {
  deleteClient,
  deleteMedia,
  deleteProcedure,
  saveClient,
  saveMedia,
  saveProcedure,
  saveTag,
} from './operations';
export { getClient, getClientCard, getGallery, getMedia, getProcedure, listClients } from './queries';
export { exportRecords, importRecords, readFile, type Snapshot } from './transfer';
export type { Client, Media, MediaFile, NewMedia, Procedure, Row, Tag, TagKey } from './types';
