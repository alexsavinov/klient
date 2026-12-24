// Google Диск: папка для копий и загрузка файла в неё.
import { currentToken, dropToken } from './signIn';

const API = 'https://www.googleapis.com';
const FOLDER = 'Klient: резервные копии';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';

async function request(path: string, init: RequestInit = {}) {
  const url = path.startsWith('https:') ? path : API + path;
  const headers = { ...init.headers, authorization: `Bearer ${currentToken()}` };
  const response = await fetch(url, { ...init, headers }).catch(() => {
    throw new Error('пропала связь с Google Диском');
  });
  if (response.ok) return response;
  if (response.status === 401) dropToken();
  const text = await response.text();
  if (text.includes('storageQuotaExceeded')) throw new Error('на Google Диске закончилось место');
  throw new Error(`Google Диск ответил ошибкой ${response.status}`);
}

const post = (path: string, body: object, headers = {}) =>
  request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=UTF-8', ...headers },
    body: JSON.stringify(body),
  });

/** Есть ли связь с Google. Проверять до перехода на его страницу, иначе вместо приложения будет ошибка браузера. */
export const isReachable = () =>
  fetch(`${API}/generate_204`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(6000) }).then(
    () => true,
    () => false,
  );

export async function accountEmail(): Promise<string> {
  const { user } = await (await request('/drive/v3/about?fields=user(emailAddress)')).json();
  return user.emailAddress;
}

async function backupFolder(): Promise<string> {
  const q = `name = '${FOLDER}' and mimeType = '${FOLDER_TYPE}' and trashed = false`;
  const { files } = await (await request(`/drive/v3/files?fields=files(id)&q=${encodeURIComponent(q)}`)).json();
  if (files[0]) return files[0].id;
  return (await (await post('/drive/v3/files?fields=id', { name: FOLDER, mimeType: FOLDER_TYPE })).json()).id;
}

/** Загружает копию и сверяет, что на Диск она попала целиком. */
export async function upload(file: File) {
  const start = await post(
    '/upload/drive/v3/files?uploadType=resumable&fields=size',
    { name: file.name, parents: [await backupFolder()] },
    { 'x-upload-content-type': file.type, 'x-upload-content-length': String(file.size) },
  );
  const address = start.headers.get('location');
  if (!address?.startsWith(`${API}/`)) throw new Error('Google Диск не принял файл');
  const { size } = await (await request(address, { method: 'PUT', body: file })).json();
  if (Number(size) !== file.size) throw new Error('копия попала на Google Диск не целиком');
}
