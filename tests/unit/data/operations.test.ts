import { describe, expect, it } from 'vitest';
import {
  deleteClient,
  deleteMedia,
  deleteProcedure,
  exportRecords,
  getClientCard,
  getProcedure,
  readFile,
  saveClient,
  saveMedia,
  saveProcedure,
  saveTag,
} from '@/data';
import { aClient, aNewMedia, aProcedure, tags } from '../../support/builders';

/** Клиент с одной процедурой, фото в ней и ещё одним фото отдельно. */
async function clientWithHistory(name = 'Анна') {
  const client = aClient({ name });
  const procedure = aProcedure(client.id);
  const attached = aNewMedia('в процедуре');
  const loose = aNewMedia('отдельно');
  await saveClient(client);
  await saveProcedure(procedure, [attached], []);
  await saveMedia([loose], client.id);
  return { client, procedure, attached: attached.media.id, loose: loose.media.id };
}

describe('saveClient', () => {
  it('повторное сохранение заменяет запись, а не создаёт вторую', async () => {
    const client = aClient();
    await saveClient(client);
    await saveClient({ ...client, name: 'Мария' });
    const { clients } = await exportRecords();
    expect(clients.map(c => c.name)).toEqual(['Мария']);
  });
});

describe('saveTag', () => {
  it('меняет только одну метку, остальная карта не тронута', async () => {
    const client = aClient({ notes: 'Заметка', tags: tags({ debt: '500' }) });
    await saveClient(client);
    await saveTag(client.id, 'allergy', { on: true, text: 'Мёд' });
    const { clients } = await exportRecords();
    expect(clients).toEqual([{ ...client, tags: tags({ debt: '500', allergy: 'Мёд' }) }]);
  });
});

describe('deleteClient', () => {
  it('удаляет клиента со всей историей и файлами, а чужое не трогает', async () => {
    const anna = await clientWithHistory('Анна');
    const maria = await clientWithHistory('Мария');

    await deleteClient(anna.client.id);

    const { clients, procedures, media } = await exportRecords();
    expect(clients).toEqual([maria.client]);
    expect(procedures).toEqual([maria.procedure]);
    expect(media.map(m => m.id).sort()).toEqual([maria.attached, maria.loose].sort());
    expect(await readFile(anna.attached)).toBeNull();
    expect(await readFile(anna.loose)).toBeNull();
    expect(await readFile(maria.attached)).not.toBeNull();
  });
});

describe('saveProcedure', () => {
  it('за один раз добавляет новые вложения и удаляет убранные вместе с файлами', async () => {
    const { client, procedure, attached, loose } = await clientWithHistory();
    const added = aNewMedia('новое');

    await saveProcedure({ ...procedure, title: 'Чистка' }, [added], [attached]);

    const saved = await getProcedure(procedure.id);
    expect(saved?.procedure.title).toBe('Чистка');
    expect(saved?.media.map(m => m.id)).toEqual([added.media.id]);
    expect(await (await readFile(added.media.id))?.text()).toBe('новое');
    expect(await readFile(attached)).toBeNull();
    const card = await getClientCard(client.id);
    expect(card?.media.map(m => m.id)).toContain(loose);
  });

  it('если вложение записать не удалось, не меняется вообще ничего', async () => {
    const { procedure, attached, loose } = await clientWithHistory();
    const before = await exportRecords();
    const conflicting = aNewMedia('копия', { id: loose });

    await expect(saveProcedure({ ...procedure, title: 'Чистка' }, [conflicting], [attached])).rejects.toThrow();

    expect(await exportRecords()).toEqual(before);
    expect(await (await readFile(attached))?.text()).toBe('в процедуре');
  });
});

describe('deleteProcedure', () => {
  it('фото и видео остаются в галерее клиента', async () => {
    const { client, procedure, attached, loose } = await clientWithHistory();

    await deleteProcedure(procedure.id);

    const card = await getClientCard(client.id);
    expect(card?.procedures).toEqual([]);
    expect(card?.media.map(m => m.id).sort()).toEqual([attached, loose].sort());
    expect(card?.media.every(m => m.procedureId === '')).toBe(true);
    expect(await readFile(attached)).not.toBeNull();
  });
});

describe('deleteMedia', () => {
  it('удаляет и описание, и сам файл', async () => {
    const { attached, loose } = await clientWithHistory();
    await deleteMedia([attached]);
    const { media } = await exportRecords();
    expect(media.map(m => m.id)).toEqual([loose]);
    expect(await readFile(attached)).toBeNull();
  });
});
