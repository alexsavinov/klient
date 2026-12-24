// Словарь приложения: сценарии говорят «открыть клиента», а где какая кнопка, знает только этот файл.
import { expect, type Page } from '@playwright/test';
import { countRecords, fillDatabase, type Given } from './database';
import type { PickedFile } from './files';
import type { Site } from './site';

export type Tag = 'Аллергия' | 'Долг по оплате' | 'Деликатный подход' | 'Особые заметки';

interface ClientFields {
  name?: string;
  surname?: string;
  phone?: string;
  facebook?: string;
  instagram?: string;
  birth?: string;
  notes?: string;
}
const CLIENT_LABELS: Record<keyof ClientFields, string> = {
  name: 'Имя',
  surname: 'Фамилия',
  phone: 'Номер телефона',
  facebook: 'Facebook: ник или ссылка',
  instagram: 'Instagram: ник или ссылка',
  birth: 'Дата рождения',
  notes: 'Заметки',
};

interface ProcedureFields {
  title?: string;
  important?: string;
  date?: string;
  details?: string;
  care?: string;
}
const PROCEDURE_LABELS: Record<keyof ProcedureFields, string> = {
  title: 'Название процедуры',
  important: 'Важная информация',
  date: 'Дата',
  details: 'Что сделано, препараты',
  care: 'Рекомендации по уходу',
};

export class App {
  /** Ошибки в коде страницы. В конце каждого сценария их не должно быть. */
  readonly errors: string[] = [];
  /** Все вопросы и сообщения приложения по порядку. */
  readonly dialogs: string[] = [];
  private refuse = false;

  constructor(
    readonly page: Page,
    readonly site: Site,
  ) {
    page.on('pageerror', e => this.errors.push(e.message));
    page.on('dialog', dialog => {
      this.dialogs.push(dialog.message());
      void (this.refuse ? dialog.dismiss() : dialog.accept());
      this.refuse = false;
    });
  }

  // Запуск и данные

  /** Открывает экран по адресу внутри приложения. */
  async open(path = '/') {
    await this.page.goto('about:blank');
    await this.page.goto(`${this.site.url}#${path}`);
  }

  /** Запускает приложение, в котором уже есть эти записи. */
  async openWith(given: Given, path = '/') {
    await this.open();
    await this.expectTitle('Список клиентов');
    await fillDatabase(this.page, given);
    await this.open(path);
  }

  records = () => countRecords(this.page);

  /** На следующий вопрос ответить «Отмена». На остальные ответ всегда «ОК». */
  refuseNext() {
    this.refuse = true;
  }

  /** Пользователь свернул приложение и вернулся в него. */
  returnToApp = () => this.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

  // Общее для всех экранов

  title = () => this.page.getByRole('heading', { level: 1 });
  subtitle = () => this.page.getByRole('main').getByRole('heading', { level: 2 }).first();
  expectTitle = (text: string) => expect(this.title()).toHaveText(text);
  /** Открыт просмотр, а не форма: заголовки у них бывают одинаковые. */
  expectView = () => expect(this.page.getByRole('link', { name: 'Изменить' })).toBeVisible();
  back = () => this.page.getByRole('link', { name: 'Назад' }).click();
  save = () => this.page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  button = (name: string) => this.page.getByRole('button', { name, exact: true });
  menu = () => this.page.getByRole('dialog', { name: 'Меню' });

  async goTo(item: 'Главная страница' | 'Резервная копия' | 'О нас') {
    await this.page.getByRole('button', { name: 'Меню' }).click();
    await this.menu().getByRole('link', { name: item }).click();
  }

  async pick(buttonName: string, ...files: PickedFile[]) {
    const [chooser] = await Promise.all([this.page.waitForEvent('filechooser'), this.button(buttonName).click()]);
    await chooser.setFiles(files);
  }

  // Клиенты

  clients = () => this.page.locator('.client-row');
  openClient = (name: string) => this.clients().filter({ hasText: name }).click();
  search = (query: string) => this.page.getByRole('searchbox').fill(query);
  addClient = () => this.page.getByRole('link', { name: 'Добавить клиента' }).click();
  editClient = () => this.page.getByRole('link', { name: 'Изменить' }).click();
  field = (label: string) => this.page.getByLabel(label, { exact: true });
  fillClient = (fields: ClientFields) => this.fill(fields, CLIENT_LABELS);

  // Метки
  tag = (name: Tag) => this.page.locator('.tag-tiles').getByRole('button', { name });
  popup = () => this.page.locator('dialog.popup');
  tagText = () => this.popup().getByRole('textbox');
  /** Нажатие мимо окна. */
  dismissPopup = () => this.page.mouse.click(5, 300);

  async setTag(name: Tag, text = '') {
    await this.tag(name).click();
    await this.tagText().fill(text);
    await this.button('Готово').click();
    await expect(this.popup()).toHaveCount(0);
  }

  // Процедуры

  procedures = () => this.page.locator('a[href*="#/proc/"].card');
  openProcedure = (title: string) => this.procedures().filter({ hasText: title }).click();
  addProcedure = () => this.page.getByRole('link', { name: 'Добавить процедуру' }).click();
  editProcedure = () => this.page.getByRole('link', { name: 'Изменить' }).click();
  fillProcedure = (fields: ProcedureFields) => this.fill(fields, PROCEDURE_LABELS);

  // Фото и видео

  thumbs = () => this.page.locator('.thumb');
  photo = () => this.page.locator('img.full');
  video = () => this.page.locator('video');

  async addMedia(...files: PickedFile[]) {
    await this.pick('Добавить фото или видео', ...files);
    await expect(this.button('Добавить фото или видео')).toBeEnabled();
  }

  // Резервная копия

  async downloadBackup(): Promise<PickedFile> {
    await this.button('Создать копию').click();
    const save = this.page.getByRole('button', { name: /^Сохранить файл/ });
    const [download] = await Promise.all([this.page.waitForEvent('download'), save.click()]);
    const chunks: Buffer[] = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
    return { name: download.suggestedFilename(), mimeType: 'application/zip', buffer: Buffer.concat(chunks) };
  }

  private async fill<T extends object>(fields: T, labels: Record<keyof T, string>) {
    for (const [key, value] of Object.entries(fields)) await this.field(labels[key as keyof T]).fill(value);
  }
}
