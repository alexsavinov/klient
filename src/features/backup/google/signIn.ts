// Вход в Google переходом на его страницу и обратно. Первый раз человек нажимает «Разрешить»,
// потом Google возвращает доступ сам, без вопросов. Свой сервер для этого не нужен.

const CLIENT_ID = '1088329144934-amk9nj6vit8i8plg5btcvuinlbec2jn9.apps.googleusercontent.com';
/** Доступ только к файлам, которые создало само приложение. */
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

const PENDING = 'google.pending';
const ACCOUNT = 'google.account';

/** Подключённый аккаунт или null. Почта нужна, чтобы Google не спрашивал, какой из аккаунтов взять. */
export const getAccount = () => localStorage.getItem(ACCOUNT);
export const setAccount = (email: string) => localStorage.setItem(ACCOUNT, email);
export const forgetAccount = () => localStorage.removeItem(ACCOUNT);

let access: { token: string; until: number } | null = null;
/** Доступ живёт около часа и хранится только в памяти. */
export const currentToken = () => (access && access.until > Date.now() ? access.token : null);
export const dropToken = () => {
  access = null;
};

/** Уводит на страницу Google. Вернёмся на тот же экран приложения. */
export function signIn() {
  const email = getAccount();
  const state = crypto.randomUUID();
  localStorage.setItem(PENDING, JSON.stringify({ state, path: location.hash.slice(1) || '/' }));
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: new URL('./', location.href).href,
    response_type: 'token',
    scope: SCOPE,
    state,
    ...(email ? { prompt: 'none', login_hint: email } : { prompt: 'select_account' }),
  });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

export type SignInResult = 'ok' | 'refused' | 'expired';
let result: SignInResult | null = null;

/** Чем закончился вход. Отдаёт ответ один раз. */
export function takeSignInResult() {
  const value = result;
  result = null;
  return value;
}

/** Разбирает ответ Google в адресе страницы. Вызвать до запуска маршрутов: ответ стоит на месте адреса экрана. */
export function readSignInReply() {
  const reply = new URLSearchParams(location.hash.slice(1));
  if (!reply.has('state')) return;
  const pending = JSON.parse(localStorage.getItem(PENDING) ?? '{}') as { state?: string; path?: string };
  localStorage.removeItem(PENDING);
  // Чужой ответ, которого мы не просили, не принимаем.
  const ours = pending.state !== undefined && pending.state === reply.get('state');
  history.replaceState(null, '', `#${(ours && pending.path) || '/'}`);
  if (!ours) return;
  const token = reply.get('access_token');
  if (token && reply.get('scope')?.split(' ').includes(SCOPE)) {
    access = { token, until: Date.now() + (Number(reply.get('expires_in')) - 60) * 1000 };
    result = 'ok';
  } else {
    result = getAccount() === null ? 'refused' : 'expired';
  }
}
