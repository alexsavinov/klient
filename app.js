'use strict';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const fmt = d => d ? d.split('-').reverse().join('.') : '';
const go = hash => { location.hash = hash; };

// --- База (IndexedDB, только на устройстве) ---
const STORES = ['clients', 'procedures', 'photos'];
const dbReady = new Promise((resolve, reject) => {
  const r = indexedDB.open('cosmetic', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('clients', { keyPath: 'id' });
    for (const s of ['procedures', 'photos']) r.result.createObjectStore(s, { keyPath: 'id' }).createIndex('clientId', 'clientId');
  };
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function tx(stores, mode, fn) {
  const db = await dbReady;
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const req = fn(t);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = t.onabort = () => reject(t.error);
  });
}
const all = s => tx(s, 'readonly', t => t.objectStore(s).getAll());
const get = (s, id) => tx(s, 'readonly', t => t.objectStore(s).get(id));
const byClient = (s, id) => tx(s, 'readonly', t => t.objectStore(s).index('clientId').getAll(id));
const put = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).put(v));
const del = (s, id) => tx(s, 'readwrite', t => t.objectStore(s).delete(id));
const delClient = id => tx(STORES, 'readwrite', t => {
  t.objectStore('clients').delete(id);
  for (const s of ['procedures', 'photos']) {
    t.objectStore(s).index('clientId').openKeyCursor(id).onsuccess = e => {
      const c = e.target.result;
      if (c) { t.objectStore(s).delete(c.primaryKey); c.continue(); }
    };
  }
});

// --- Экраны ---
const field = (name, label, value, attrs = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const area = (name, label, value) => `<label>${label}<textarea name="${name}">${esc(value)}</textarea></label>`;
const back = (href, text) => `<a class="link" href="${href}">‹ ${text}</a>`;
const on = (sel, ev, fn) => app.querySelector(sel)?.addEventListener(ev, e => Promise.resolve(fn(e)).catch(fail));
const fail = err => { console.error(err); alert('Ошибка: ' + (err?.message || err)); };
const onSave = fn => on('form', 'submit', e => {
  e.preventDefault();
  const data = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]));
  return fn(data);
});

function installView() {
  app.innerHTML = `<img class="logo" src="icon-180.png" alt="">
    <h1 class="center">Cosmo</h1>
    <p class="center muted">Картотека клиентов. Установите на iPhone бесплатно, без App Store</p>
    <ol class="steps card">
      <li>Откройте эту страницу в <b>Safari</b>, если она открылась внутри Telegram, Instagram или другого приложения.</li>
      <li>Нажмите <b>«Поделиться»</b> (квадрат со стрелкой вверх). Если кнопки не видно, сначала нажмите <b>«···»</b>.</li>
      <li>Выберите <b>«На экран „Домой“»</b> и нажмите <b>«Добавить»</b>.</li>
      <li>Запускайте Cosmo с экрана «Домой».</li>
    </ol>
    <button class="btn alt" id="peek">Просто посмотреть в браузере</button>
    <p class="muted center">Записи, сделанные в браузере, не перейдут в установленное приложение.</p>`;
  on('#peek', 'click', () => { sessionStorage.peek = '1'; return render(); });
}

async function listView() {
  const clients = (await all('clients')).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  app.innerHTML = `<header><h1>Клиенты</h1><a class="link" href="#/settings">Копия</a></header>
    ${clients.length ? '<input type="search" id="q" placeholder="Имя или телефон" aria-label="Поиск">' : ''}
    <a class="btn" href="#/edit/new">Добавить клиента</a><div id="list" class="list"></div>`;
  const draw = (q = '') => {
    const digits = q.replace(/\D/g, '');
    const found = clients.filter(c => c.name.toLowerCase().includes(q.toLowerCase()) || (digits && c.phone.replace(/\D/g, '').includes(digits)));
    app.querySelector('#list').innerHTML = '<br>' + (found.map(c => `<a class="card" href="#/client/${esc(c.id)}"><b>${esc(c.name)}</b>
      ${c.phone ? `<p class="muted">${esc(c.phone)}</p>` : ''}</a>`).join('') || `<p class="empty">${clients.length ? 'Никого не нашли' : 'Пока нет ни одного клиента'}</p>`);
  };
  draw();
  on('#q', 'input', e => draw(e.target.value.trim()));
}

async function clientView(id) {
  const [c, procs, photos] = await Promise.all([get('clients', id), byClient('procedures', id), byClient('photos', id)]);
  if (!c) return go('#/');
  procs.sort((a, b) => b.date.localeCompare(a.date));
  photos.sort((a, b) => b.created - a.created);
  const info = (label, v) => v ? `<div class="card"><span class="muted">${label}</span><p>${esc(v)}</p></div>` : '';
  app.innerHTML = `<header>${back('#/', 'Клиенты')}<a class="link" href="#/edit/${esc(id)}">Изменить</a></header>
    <h1>${esc(c.name)}</h1>
    <p class="muted">${[c.phone && `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>`, c.birth && 'Дата рождения: ' + esc(fmt(c.birth))].filter(Boolean).join('<br>')}</p>
    ${c.medical ? `<div class="card warn"><b>Аллергии и противопоказания</b><p>${esc(c.medical)}</p></div>` : ''}
    ${info('Заметки', c.notes)}
    <h2>Процедуры</h2>
    ${procs.map(p => `<a class="card" href="#/proc/${esc(id)}/${esc(p.id)}"><span class="muted">${esc(fmt(p.date))}</span><br><b>${esc(p.title)}</b>
      ${p.details ? `<p>${esc(p.details)}</p>` : ''}${p.care ? `<p class="muted">Уход: ${esc(p.care)}</p>` : ''}</a>`).join('')}
    <a class="btn alt" href="#/proc/${esc(id)}/new">Добавить процедуру</a>
    <h2>Фото</h2>
    <div class="photos">${photos.map(p => `<a href="#/photo/${esc(p.id)}"><img src="${esc(p.data)}" alt="Фото от ${new Date(p.created).toLocaleDateString('ru')}"></a>`).join('')}</div>
    <input type="file" id="file" accept="image/*" multiple hidden>
    <button class="btn alt" id="add">Добавить фото</button>`;
  on('#add', 'click', () => app.querySelector('#file').click());
  on('#file', 'change', async e => {
    for (const f of [...e.target.files]) await put('photos', { id: crypto.randomUUID(), clientId: id, created: Date.now(), data: await shrink(f) });
    return render();
  });
}

async function editView(id) {
  const c = id === 'new' ? {} : await get('clients', id);
  if (!c) return go('#/');
  const home = c.id ? `#/client/${c.id}` : '#/';
  app.innerHTML = `<header>${back(esc(home), 'Отмена')}</header><h1>${c.id ? 'Изменить' : 'Новый клиент'}</h1><br>
    <form>${field('name', 'Имя и фамилия', c.name, 'required autocomplete="off"')}
    ${field('phone', 'Телефон', c.phone, 'type="tel" autocomplete="off"')}
    ${field('birth', 'Дата рождения', c.birth, 'type="date"')}
    ${area('medical', 'Аллергии и противопоказания', c.medical)}
    ${area('notes', 'Заметки', c.notes)}
    <button class="btn">Сохранить</button></form>
    ${c.id ? '<button class="btn danger" id="del">Удалить клиента</button>' : ''}`;
  onSave(async d => {
    if (!d.name) return alert('Введите имя');
    const next = { ...c, ...d, id: c.id || crypto.randomUUID() };
    await put('clients', next);
    go(`#/client/${next.id}`);
  });
  on('#del', 'click', async () => {
    if (!confirm('Удалить клиента со всеми процедурами и фото?')) return;
    await delClient(c.id);
    go('#/');
  });
}

async function procView(clientId, id) {
  const p = id === 'new' ? { date: today() } : await get('procedures', id);
  if (!p) return go(`#/client/${clientId}`);
  const home = `#/client/${clientId}`;
  app.innerHTML = `<header>${back(esc(home), 'Отмена')}</header><h1>Процедура</h1><br>
    <form>${field('title', 'Название', p.title, 'required autocomplete="off"')}
    ${field('date', 'Дата', p.date, 'type="date" required')}
    ${area('details', 'Что сделано, препараты', p.details)}
    ${area('care', 'Рекомендации по уходу', p.care)}
    <button class="btn">Сохранить</button></form>
    ${p.id ? '<button class="btn danger" id="del">Удалить процедуру</button>' : ''}`;
  onSave(async d => {
    if (!d.title) return alert('Введите название');
    await put('procedures', { ...p, ...d, clientId, id: p.id || crypto.randomUUID() });
    go(home);
  });
  on('#del', 'click', async () => {
    if (!confirm('Удалить процедуру?')) return;
    await del('procedures', p.id);
    go(home);
  });
}

async function photoView(id) {
  const p = await get('photos', id);
  if (!p) return go('#/');
  const home = `#/client/${p.clientId}`;
  app.innerHTML = `<header>${back(esc(home), 'Назад')}<span class="muted">${new Date(p.created).toLocaleDateString('ru')}</span></header>
    <img class="full" src="${esc(p.data)}" alt="Фото клиента"><button class="btn danger" id="del">Удалить фото</button>`;
  on('#del', 'click', async () => {
    if (!confirm('Удалить фото?')) return;
    await del('photos', id);
    go(home);
  });
}

function settingsView() {
  app.innerHTML = `<header>${back('#/', 'Клиенты')}</header><h1>Резервная копия</h1>
    <p>Данные хранятся только на этом устройстве. Если удалить приложение, они пропадут, поэтому время от времени сохраняйте копию.</p>
    <div class="card warn">Файл копии не зашифрован: в нём все данные и фото клиентов.</div>
    <button class="btn" id="save">Сохранить копию</button>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <button class="btn alt" id="load">Восстановить из копии</button>`;
  on('#save', 'click', exportData);
  on('#load', 'click', () => app.querySelector('#file').click());
  on('#file', 'change', async e => {
    const count = await importData(await e.target.files[0].text());
    alert(`Готово. Клиентов в копии: ${count}`);
    go('#/');
  });
}

// --- Фото и копии ---
async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * k);
    cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
async function exportData() {
  const [clients, procedures, photos] = await Promise.all(STORES.map(all));
  const file = new File([JSON.stringify({ app: 'cosmetic', version: 1, clients, procedures, photos })], `cosmo-${today()}.json`, { type: 'application/json' });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
async function importData(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('это не файл копии'); }
  if (d?.app !== 'cosmetic' || !STORES.every(s => Array.isArray(d[s]))) throw new Error('это не файл копии');
  const str = (o, keys) => Object.fromEntries(keys.map(k => [k, String(o[k] ?? '')]));
  const rows = {
    clients: d.clients.map(c => str(c, ['id', 'name', 'phone', 'birth', 'medical', 'notes'])),
    procedures: d.procedures.map(p => str(p, ['id', 'clientId', 'title', 'date', 'details', 'care'])),
    photos: d.photos.filter(p => String(p.data).startsWith('data:image/')).map(p => ({ ...str(p, ['id', 'clientId', 'data']), created: Number(p.created) || 0 })),
  };
  await tx(STORES, 'readwrite', t => { for (const s of STORES) for (const r of rows[s]) t.objectStore(s).put(r); });
  return rows.clients.length;
}

// --- Запуск ---
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
async function render() {
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !standalone && !sessionStorage.peek) return installView();
  const [, view, a, b] = location.hash.split('/');
  try {
    await ({ client: clientView, edit: editView, proc: procView, photo: photoView, settings: settingsView }[view] || listView)(a, b);
  } catch (e) { fail(e); }
}
addEventListener('hashchange', () => { scrollTo(0, 0); render(); });
render();
navigator.serviceWorker?.register('sw.js').catch(console.error);
if (standalone) navigator.storage?.persist?.();
