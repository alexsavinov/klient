// Google понарошку: страница входа и Диск. Настоящий из тестов не вызывается.
import type { BrowserContext, Route } from '@playwright/test';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*, authorization, content-type, x-upload-content-type, x-upload-content-length',
  'access-control-allow-methods': '*, PUT',
  'access-control-expose-headers': 'location',
};
const json = (route: Route, body: object, headers = {}) =>
  route.fulfill({ status: 200, headers: { ...CORS, ...headers }, json: body });

export class FakeGoogle {
  /** С какими параметрами приложение приходило на страницу входа. */
  readonly signIns: Record<string, string>[] = [];
  /** Что лежит на Диске. */
  readonly files: { name: string; size: number }[] = [];
  /** Что отвечает страница входа вместо доступа, например access_denied. */
  refusal = '';
  quotaExceeded = false;
  private folder = false;
  private uploading = { name: '', size: 0 };

  async start(context: BrowserContext) {
    await context.route('https://accounts.google.com/**', route => this.signIn(route));
    await context.route('https://www.googleapis.com/**', route => this.drive(route));
  }

  private signIn(route: Route) {
    const params = Object.fromEntries(new URL(route.request().url()).searchParams);
    this.signIns.push(params);
    const reply = new URLSearchParams({
      state: params.state ?? '',
      ...(this.refusal
        ? { error: this.refusal }
        : { access_token: 'token', expires_in: '3599', scope: params.scope ?? '' }),
    });
    const target = JSON.stringify(`${params.redirect_uri}#${reply}`);
    return route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${target})</script>` });
  }

  private drive(route: Route) {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (pathname === '/generate_204') return route.fulfill({ status: 204, headers: CORS });
    if (request.headers().authorization !== 'Bearer token') return route.fulfill({ status: 401, headers: CORS });
    if (pathname === '/drive/v3/about') return json(route, { user: { emailAddress: 'anna@example.com' } });
    if (pathname === '/drive/v3/files' && request.method() === 'GET')
      return json(route, { files: this.folder ? [{ id: 'folder' }] : [] });
    if (pathname === '/drive/v3/files') {
      this.folder = true;
      return json(route, { id: 'folder' });
    }
    if (searchParams.get('uploadType') === 'resumable') {
      if (this.quotaExceeded) return route.fulfill({ status: 403, headers: CORS, body: 'storageQuotaExceeded' });
      const size = Number(request.headers()['x-upload-content-length']);
      this.uploading = { name: request.postDataJSON().name, size };
      return json(route, {}, { location: 'https://www.googleapis.com/session' });
    }
    this.files.push(this.uploading);
    // WebKit не показывает тесту содержимое файла, поэтому там верим заявленному размеру.
    return json(route, { size: String(request.postDataBuffer()?.length ?? this.uploading.size) });
  }
}
