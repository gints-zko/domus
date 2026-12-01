/* DOMUS • Мебельная студия — «Режим администратора» v1.0.6 (модуль admin.js).
   Визуальный редактор витрины по этажам, наборы, фото в чат бота, черновик и публикация, «Книга учёта»,
   левая шторка «☰ Меню админа», безопасная очистка черновиков, «Управление каталогом».
   Сессия 12 часов хранится в localStorage (переживает перезапуск iPhone-приложения). Пароль хозяйки здесь НЕ хранится: он проверяется только на сервере (шлюз). Вход открывается долгим удержанием на плашке версии. */
(function () {
  'use strict';
  var H = window.DOMUS; if (!H) return;
  var esc = H.esc, S = H.S, root = null, A = null, LOCAL = {}, TT = null;
  function $(s, r) { return (r || root).querySelector(s); }
  var SESS_MS = 30 * 86400000;   // по умолчанию 30 дней
  function sload() { var v = H.ls('adm_sess'), e = v && (+v.expiresAt || +v.exp); if (v && v.t && v.authenticated !== false && v.role !== 'staff' && e > Date.now()) return { t: v.t, exp: e }; if (v) H.ls('adm_sess', null); return null; }   // первая строчка входа: проверка localStorage без сети
  function ssave(t, exp) { var e = +exp > Date.now() ? +exp : Date.now() + SESS_MS; H.ls('adm_sess', { role: 'owner', authenticated: true, t: t, token: t, exp: e, expiresAt: e }); H.ls('is_admin_device', 1); H.ls('team', 1); }   // с этого устройства статистика больше не считается
  function rnd() {
    var cs = 'abcdefghijklmnopqrstuvwxyz0123456789', a = '', i, u;
    try { u = new Uint8Array(12); window.crypto.getRandomValues(u); for (i = 0; i < 12; i++) a += cs.charAt(u[i] % 36); } catch (e) { a = ''; for (i = 0; i < 12; i++) a += cs.charAt(Math.floor(Math.random() * 36)); }
    return a;
  }
  function pwField(id, ph) { return '<div class="pwrow"><input id="' + id + '" type="password" autocomplete="off" autocapitalize="off" placeholder="' + esc(ph || 'Пароль') + '"><button type="button" class="eye" data-a="eye" data-for="' + id + '" aria-label="Показать пароль">👁️</button></div>'; }
  function lock(b, txt) { if (b) { b.disabled = true; b.setAttribute('data-t', b.textContent); b.textContent = txt || '⏳ Сохраняем...'; } }
  function unlock(b) { if (b && b.isConnected) { b.disabled = false; if (b.getAttribute('data-t')) b.textContent = b.getAttribute('data-t'); } }
  function call(action, data) {
    return H.api(action, Object.assign({ t: A && A.t }, data || {})).catch(function (e) {
      if (e && e.code === 'adm_auth') { drop(); toast('Сессия закончилась — войдите снова.'); setTimeout(open, 400); }
      throw e;
    });
  }
  function msg(e) {
    if (e && e.code === 'adm_bad') return 'Пароль не подошёл. Осталось попыток: ' + (e.left !== undefined ? e.left : '—') + '.';
    if (e && e.code === 'adm_locked') return 'Вход заблокирован на ' + (e.wait || 15) + ' мин. после неверных паролей. Подождите или попросите автора сбросить блокировку.';
    if (e && e.code === 'not_empty') return 'В плитке есть вложенные плитки (' + (e.kids || 0) + ') или наборы (' + (e.sets || 0) + ') — сначала перенесите или удалите их.';
    if (e && e.code === 'photo_tg') return 'Телеграм не принял фото' + (e.detail ? ': ' + e.detail : '') + '.';
    return H.errText(e);
  }
  function toast(t, ms) {
    if (!root) return; var el = $('.adm-toast'); el.textContent = t; el.className = 'adm-toast on'; clearTimeout(TT); TT = setTimeout(function () { el.className = 'adm-toast'; }, ms || 3200);
  }
  function drop() { if (typeof OPOLL !== 'undefined' && OPOLL) { clearInterval(OPOLL); OPOLL = null; } S.admT = ''; DRW = false; H.ls('adm_sess', null); A = null; if (root) { root.remove(); root = null; document.body.style.overflow = ''; } }

  function hide() { if (typeof OPOLL !== 'undefined' && OPOLL) { clearInterval(OPOLL); OPOLL = null; } DRW = false; A = null; if (root) { root.remove(); root = null; document.body.style.overflow = ''; } }   // «✕ Закрыть»: только сворачиваем панель, сессия в localStorage остаётся

  /* ---------- оболочка ---------- */
  function shell() {
    if (root) return;
    root = document.createElement('div'); root.id = 'adm';
    root.innerHTML = '<div class="adm-in"><div class="adm-top"></div><div class="adm-back"></div><div class="adm-ban"></div><div class="adm-main"></div></div><div class="adm-dim" data-a="drclose"></div><aside class="adm-drawer" aria-label="Меню админа"></aside><div class="adm-modal"></div><div class="adm-toast"></div>';
    document.body.appendChild(root); document.body.style.overflow = 'hidden';
    swipeInit(); root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange);
  }
  function modal(html) { var m = $('.adm-modal'); m.innerHTML = '<div class="adm-sheet"><button class="chip adm-mback" data-a="mclose">← Назад</button>' + html + '</div>'; m.className = 'adm-modal on'; m.scrollTop = 0; H.hydrate(); }
  function closeModal() { var m = $('.adm-modal'); m.className = 'adm-modal'; m.innerHTML = ''; }

  /* ---------- вход ---------- */
  function open() {
    shell();
    var sv = sload(), tk = sv && sv.t;
    if (tk) {   // v1.0.6: сессия есть и срок не вышел — открываем админку сразу, без окна пароля и без ожидания сети
      A = { t: tk, path: [], view: 'floors', q: '', flt: 'all', hide: false, stock: null }; S.admT = tk;
      $('.adm-main').innerHTML = '<p class="muted" style="padding:24px;text-align:center">⏳ Открываю админку…</p>'; startOwnerPoll();
      return refresh().catch(resumeFail);
    }
    loginUI();
  }
  function resumeFail(e) {   // окно пароля — только если сервер сказал, что сессия сброшена; при сбое сети сессию не трогаем
    if (e && e.code === 'adm_auth') return;   // call() уже сбросил сессию и откроет окно пароля
    $('.adm-main').innerHTML = '<div class="box"><p>Нет связи с сервером. Ваш вход сохранён — проверьте интернет.</p><button class="btn pri" data-a="retry">🔄 Повторить</button><button class="btn" data-a="relogin">🔑 Войти по паролю</button></div>';
  }
  function loginUI() {
    shell(); $('.adm-top').innerHTML = ''; $('.adm-back').innerHTML = ''; $('.adm-drawer').innerHTML = ''; setDrawer(false); $('.adm-ban').innerHTML = ''; $('.adm-main').innerHTML = '';
    modal('<h2>🔐 Вход в Пульт управления</h2><p class="muted">Введите Мастер-пароль (или личный пароль хозяйки).</p>' + pwField('adm-pw') + '<div id="adm-err" class="adm-err"></div><button class="btn pri" data-a="login">Войти</button><button class="btn" data-a="staffgo">👷 Я сотрудник — вход в кабинет</button><button class="btn" data-a="exit">Закрыть</button>');
    var i = $('#adm-pw'); if (i) { i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); }); }
  }
  function doLogin() {
    var pw = $('#adm-pw').value, er = $('#adm-err'), b = $('[data-a=login]');
    if (!pw) { er.textContent = 'Введите пароль.'; return; }
    b.disabled = true; er.textContent = '';
    H.api('adm_login', { pw: pw }).then(function (r) {
      S.admT = r.token; if (r.trust === 'none') { H.ls('adm_sess', null); H.ls('is_admin_device', 1); H.ls('team', 1); } else ssave(r.token, r.expiresAt); A = { t: r.token, path: [], view: 'floors', q: '', flt: 'all', hide: false, stock: null };
      closeModal(); startOwnerPoll(); return refresh();
    }).catch(function (e) { b.disabled = false; er.textContent = msg(e); var i = $('#adm-pw'); if (i) { i.value = ''; } });
  }
  function refresh() {
    return call('adm_state').then(function (r) {
      A.shop = r.shop; A.dirty = r.dirty; A.deficit = r.deficit || []; A.nextSet = r.next_set; A.nextPhoto = r.next_photo; A.stockN = r.stock_n; A.blanks = r.blanks || 0; A.pubAt = r.pub_at;
      if (!A.shown) { A.shown = true; A.hide = false; }
      draw();
    });
  }

  /* ---------- данные ---------- */
  function cats() { return A.shop.categories; }
  function cat(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function kids(id) { return cats().filter(function (c) { return (c.parent || '') === (id || ''); }); }
  function setsIn(id) { return A.shop.products.filter(function (p) { return p.category === id; }); }
  function cur() { return A.path.length ? A.path[A.path.length - 1] : ''; }
  function deepCount(id) { var n = setsIn(id).length; kids(id).forEach(function (c) { n += deepCount(c.id); }); return n; }
  function photoBox(fid, emoji, cls) { return '<span class="' + (cls || 'tp') + '"' + (fid ? ' data-fid="' + esc(fid) + '"' : '') + '>' + (fid ? '' : '<b>' + esc(emoji || '🪑') + '</b>') + '</span>'; }

  /* ---------- отрисовка ---------- */
  function draw() {
    if (!root || !A || !A.shop) return;
    if (A.view !== A.cv) { A.pv = A.cv; A.cv = A.view; }   // запоминаем предыдущий экран для «← Назад»
    var dirty = A.dirty > 0;
    $('.adm-top').innerHTML = '<div class="adm-bar1"><button class="chip adm-menu" data-a="drawer" aria-label="Открыть меню админа">☰ Меню админа' + (dirty ? '<i class="adm-dot" title="Есть неопубликованные правки"></i>' : '') + '</button><b class="adm-title">🛠️ Админка</b><button class="chip" data-a="exit">✕ Закрыть</button></div>';
    $('.adm-back').innerHTML = A.view !== 'floors' ? '<div class="adm-crumbs"><button class="chip" data-a="aback">← Назад</button><button class="chip" data-a="floors">🏠 К витрине</button></div>' : '';
    drawDrawer();
    drawBanner();
    if (A.view === 'ablanks') drawBlanks(); else if (A.view === 'stock') drawStock(); else if (A.view === 'astats') drawAStats(); else if (A.view === 'agame') drawAGame(); else if (A.view === 'afilters') drawFilters(); else if (A.view === 'atexts') drawTexts(); else if (A.view === 'adeals') drawDeals(); else if (A.view === 'ajobs') drawJobs(); else if (A.view === 'astaff') drawStaff(); else if (A.view === 'acprice') drawCPrice(); else if (A.view === 'anotif') drawNotif(); else if (A.view === 'anews') drawANews(); else if (A.view === 'catalog') drawCatalog(); else drawFloors();
    H.hydrate();
  }

  /* ---------- левая шторка «☰ Меню админа» ---------- */
  var DRW = false;
  function setDrawer(on) { DRW = !!on; if (!root) return; root.classList.toggle('adm-dr-on', DRW); var d = $('.adm-drawer'); if (d) d.setAttribute('aria-hidden', DRW ? 'false' : 'true'); }
  function drawDrawer() {
    var dirty = A.dirty > 0, v = A.view;
    function it(k, ico) { return '<button class="btn adm-dr-it' + (v === k ? ' on' : '') + '" data-a="' + k + '">' + ico + '</button>'; }
    $('.adm-drawer').innerHTML = '<div class="adm-dr-h"><b>☰ Меню админа</b><button class="chip" data-a="drclose" aria-label="Закрыть меню">✕</button></div>' +
      '<div class="adm-dr-st' + (dirty ? ' dirty' : '') + '">' + (dirty ? '⏳ Есть неопубликованные правки (' + A.dirty + ')' : '✅ Всё опубликовано') + '</div>' +
      '<button class="btn pri' + (dirty ? '' : ' soft') + '" data-a="publish">🚀 Опубликовать изменения</button>' +
      '<div class="adm-dr-sec">Рабочие разделы</div>' +
      it('ablanks', '🖼️ Склад фото / Заготовки' + (A.blanks ? '<span class="adm-cnt">' + A.blanks + '</span>' : '')) + it('stock', '📒 Книга учёта') + it('astats', '📊 Статистика') + it('agame', '🎁 Настройка игры') + it('catalog', '🗂️ Управление каталогом') + it('anews', '🛠️ Обновления админки') + it('ajobs', '📋 Сделки (Воронка заказов)') + it('adeals', '💰 Бухгалтерия и Касса') + it('astaff', '👥 Сотрудники и должности') + it('acprice', '🧩 Цены конструктора') + it('anotif', '🔔 Уведомления') + it('afilters', '🎛 Фильтры витрины') + it('atexts', '📝 Тексты витрины и памятки') +
      '<div class="adm-dr-bot"><button class="btn" data-a="draftmenu">🧹 Очистить черновики</button><button class="btn" data-a="logout">🚪 Выйти</button></div>';
    root.classList.toggle('adm-dr-on', DRW);
  }
  function swipeInit() {   // свайп от левого края вправо — открыть; влево — закрыть
    var x0 = 0, y0 = 0, on = false, mode = '';
    root.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; on = false; if (e.touches.length !== 1 || !A || !A.shop) return;
      var m = $('.adm-modal'); if (m && m.classList.contains('on')) return;
      if (!DRW && t.clientX <= 28) { on = true; mode = 'open'; } else if (DRW) { on = true; mode = 'close'; } else return;
      x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!on) return; var t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) { on = false; return; }
      if (mode === 'open' && dx > 55 && dx > Math.abs(dy)) { on = false; setDrawer(true); }
      else if (mode === 'close' && dx < -55 && -dx > Math.abs(dy)) { on = false; setDrawer(false); }
    }, { passive: true });
    root.addEventListener('touchend', function () { on = false; }, { passive: true });
    root.addEventListener('touchcancel', function () { on = false; }, { passive: true });
  }
  function drawBanner() {
    var el = $('.adm-ban'), d = A.deficit || [];
    if (!d.length || A.hide) { el.className = 'adm-ban'; el.innerHTML = ''; return; }
    var sets = {}; d.forEach(function (x) { x.sets.forEach(function (s) { sets[s.id] = s.title; }); });
    el.innerHTML = '<b>⚠️ Не хватает позиций на складе (0 шт):</b><div>' + d.slice(0, 12).map(function (x) { return '• ' + esc(x.title); }).join('<br>') + (d.length > 12 ? '<br>… и ещё ' + (d.length - 12) : '') + '</div>' +
      '<b>🙈 Из-за этого скрыты наборы:</b><div>' + Object.keys(sets).slice(0, 15).map(function (k) { return esc(sets[k]); }).join(', ') + '</div>' +
      '<div class="adm-row"><button class="btn pri" data-a="tostock">📒 Перейти в Книгу учёта</button><button class="btn" data-a="hideban">✖️ Скрыть это сообщение</button></div>';
    el.className = 'adm-ban on';
  }
  function drawFloors() {
    var id = cur(), c = id && cat(id), h = '';
    h += '<div class="adm-crumbs">' + (A.path.length ? '<button class="chip" data-a="aback">← Назад</button>' : '') + '<button class="chip" data-a="goto" data-i="-1">🏠 1-й этаж</button>' + A.path.map(function (p, i) { var x = cat(p); return '<button class="chip" data-a="goto" data-i="' + i + '">' + (i + 2) + '-й: ' + esc(x ? x.title : '?') + '</button>'; }).join('') + '</div>';
    h += '<h2>' + (c ? esc(c.emoji + ' ' + c.title) : '🪑 Суперплитки (1-й этаж)') + '</h2><p class="muted">Нажмите на плитку: измените фото и название, затем войдёте на этаж ниже.</p>';
    var ks = kids(id);
    h += '<div class="tiles adm-tiles">' + ks.map(function (k) {
      return '<button class="tile adm-tile' + (k.hidden ? ' off' : '') + '" data-a="tile" data-id="' + esc(k.id) + '">' + photoBox(k.cover, k.emoji) + '<span class="tn"><i>' + esc(k.title) + '</i><em>' + deepCount(k.id) + '</em></span>' + (k.hidden ? '<span class="adm-mark">Скрыта</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (ks.length > 1) h += '<p class="adm-note">↕️ Чтобы поменять порядок, удерживайте плитку полсекунды и перетащите на нужное место.</p>';
    h += '<button class="btn pri" data-a="newtile">' + (id ? '➕ Создать подкатегорию' : '➕ Создать суперплитку') + '</button>';
    if (id) {
      var ps = setsIn(id);
      h += '<h2>Наборы здесь (' + ps.length + ')</h2><div class="adm-grid">' + ps.map(setCard).join('') + '</div><button class="btn pri" data-a="newset">➕ Создать набор</button>';
    }
    $('.adm-main').innerHTML = h; dragInit();
  }
  function setCard(p) {
    var ph = p.photos[0], off = p.hidden || (p.auto && p.auto.length), mark = p.hidden ? 'Скрыт' : (p.auto && p.auto.length ? 'Скрыт: нет на складе' : '');
    return '<div class="adm-card' + (off ? ' off' : '') + '" data-id="' + esc(p.id) + '"><button class="adm-ph" data-a="set" data-id="' + esc(p.id) + '">' + photoBox(ph && ph.t, '🪑', 'adm-pic') + (mark ? '<span class="adm-mark">' + esc(mark) + '</span>' : '') + '</button>' +
      '<div class="adm-ci"><b>' + esc(p.title) + '</b><span>' + (p.price > 0 ? H.money(p.price) + ' ₸' : 'цена по запросу') + (p.discount ? ' <i>−' + p.discount + '%</i>' : '') + '</span>' +
      (p.auto && p.auto.length ? '<small class="red">Нет на складе: ' + esc(p.auto.join(', ')) + '</small>' : '') +
      '<div class="adm-row"><button class="chip" data-a="set" data-id="' + esc(p.id) + '">✏️ Править</button><button class="chip" data-a="settoggle" data-id="' + esc(p.id) + '">' + (p.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта') + '</button></div></div></div>';
  }

  /* ---------- фото: сжатие и отправка в чат бота ---------- */
  function compress(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var q = 0.85, d = c.toDataURL('image/jpeg', q); while (d.length > 1400000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
        res(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ code: 'bad_photo' }); };
      img.src = url;
    });
  }
  function uploadFile(file, label) {
    var idHint = A.nextPhoto; A.nextPhoto++;
    toast('⏳ Фото №' + idHint + ': сжимаю и загружаю…', 8000);
    return compress(file).then(function (d) { return call('adm_photoUp', { data: d, label: label || '' }).then(function (r) { LOCAL[r.t] = d; LOCAL[r.f] = d; if (+r.pid >= A.nextPhoto) A.nextPhoto = +r.pid + 1; toast('✅ Фото №' + r.pid + ' загружено', 1800); return { t: r.t, f: r.f, pid: r.pid }; }); });
  }
  function thumb(x, cls) { var d = LOCAL[x.t]; return d ? '<img class="' + (cls || '') + '" src="' + d + '" alt="">' : '<span class="adm-th"' + ' data-fid="' + esc(x.t) + '"></span>'; }

  /* ---------- редактор плитки ---------- */
  function tileEditor(id, isNew) {
    var k = id ? cat(id) : null, parent = isNew ? cur() : (k && k.parent) || '';
    A.ed = { kind: 'tile', nid: rnd(), id: id || '', parent: parent, cover: k ? (k.coverRaw || '') : '', hidden: k ? !!k.hidden : false, isNew: !!isNew };
    var e = A.ed, sib = kids(parent), idx = sib.map(function (x) { return x.id; }).indexOf(e.id);
    modal('<h2>' + (isNew ? (parent ? '➕ Новая подкатегория' : '➕ Новая суперплитка') : '✏️ Плитка') + '</h2>' +
      '<div class="adm-tp" id="adm-tpv">' + tilePrev() + '</div><label class="btn" for="adm-file">📷 ' + (e.cover ? 'Заменить фото' : 'Добавить фото') + '</label><input id="adm-file" type="file" accept="image/*" hidden>' +
      (e.cover ? '<button class="btn" data-a="tphx">🗑 Убрать фото</button>' : '') +
      '<label>Название</label><input id="ed-title" maxlength="50" value="' + esc(k ? k.title : '') + '" placeholder="Например: Угловые кухни">' +
      '<label>Эмодзи (если нет фото)</label><input id="ed-emoji" maxlength="4" value="' + esc(k ? k.emoji : '🪑') + '">' +
      (isNew ? '' : '<div class="adm-row"><button class="chip" data-a="tvis">' + (e.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта') + '</button>' + '<button class="chip" data-a="tmove" data-d="-1"' + (idx > 0 ? '' : ' disabled') + '>⬅️ Раньше</button><button class="chip" data-a="tmove" data-d="1"' + (idx >= 0 && idx < sib.length - 1 ? '' : ' disabled') + '>➡️ Позже</button></div>') +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="tsave">💾 ' + (isNew ? 'Создать и войти' : 'Сохранить и войти на этаж') + '</button>' +
      (isNew ? '' : '<button class="btn" data-a="tenter">Войти без изменений</button><button class="btn danger" data-a="tdel">🗑 Удалить плитку</button>') + '<button class="btn" data-a="mclose">Отмена</button>');
  }
  function tilePrev() { var c = A.ed.cover, f = c.split('|')[0], t = ($('#ed-emoji') || {}).value || '🪑'; return f ? (LOCAL[f] ? '<img src="' + LOCAL[f] + '" alt="">' : '<span data-fid="' + esc(f) + '"></span>') : '<b>' + esc(t) + '</b>'; }
  function tileSave(enter) {
    var e = A.ed, er = $('#ed-err'), title = $('#ed-title').value.trim();
    if (title.length < 2) { er.textContent = 'Введите название (минимум 2 знака).'; return; }
    er.textContent = ''; var sb = $('[data-a=tsave]'); if (e.busy) return; e.busy = 1; lock(sb);
    call('adm_catSave', { nid: e.nid, id: e.id || undefined, parent: e.parent, title: title, emoji: $('#ed-emoji').value.trim(), cover: e.cover, hidden: e.hidden }).then(function (r) {
      closeModal(); return refresh().then(function () { A.path = pathTo(r.id); draw(); toast('Сохранено в черновик'); window.scrollTo(0, 0); });
    }).catch(function (x) { e.busy = 0; unlock(sb); er.textContent = msg(x); });
  }
  function pathTo(id) { var p = [], c = cat(id), g = 0; while (c && g++ < 12) { p.unshift(c.id); c = c.parent ? cat(c.parent) : null; } return p; }

  /* ---------- редактор набора ---------- */
  function ensureStock() { return A.stock ? Promise.resolve() : call('adm_stock').then(function (r) { A.stock = r.items; }); }
  function setEditor(id, isNew, pre) {
    var p = id ? A.shop.products.filter(function (x) { return x.id === id; })[0] : null;
    A.ed = { kind: 'set', nid: rnd(), id: id || '', category: p ? p.category : cur(), photos: p ? p.photos.map(function (x) { return { t: x.t, f: x.f, pid: x.pid || '' }; }) : [], colors: p ? p.colors.slice() : [], facade: p ? (p.facade || []).slice() : [], hardware: p ? (p.hardware || []).slice() : [], style: p ? (p.style || []).slice() : [], shape: p ? (p.shape || []).slice() : [], parts: p ? p.parts.slice() : [], hidden: p ? !!p.hidden : false, hit: p ? !!p.hit : false, p: p, up: 0 };
    if (pre) { A.ed.photos = pre.photos; A.ed.blankIds = pre.ids; A.ed.pcap = pre.cap || ''; A.ed.category = ''; }
    ensureStock().then(function () { setForm(); }, function (e) { toast(msg(e)); });
  }
  function qtyOf(id) { var r = (A.stock || []).filter(function (x) { return x[0] === id; })[0]; return r ? r : null; }
  function setForm() {
    var e = A.ed, p = e.p;
    modal('<h2>' + (p ? '✏️ ' + esc(p.title) : '➕ Новое изделие') + '</h2>' + (p ? '' : '<p class="muted">Название присвоится само: «Изделие №' + A.nextSet + '». Номера идут только вперёд.</p>') +
      (p ? '' : '<label>Название изделия</label><input id="ed-ptitle" maxlength="80" placeholder="Изделие №' + A.nextSet + '" value="' + esc(e.pcap || '') + '"><label>Раздел / подраздел</label><select id="ed-catsel">' + catOpts(e.category) + '</select>') + '<label>Фото (с телефона)</label><div id="ed-photos"></div><label class="btn" for="adm-file">📷 Добавить фото</label><input id="adm-file" type="file" accept="image/*" multiple hidden>' +
      '<label>Описание</label><textarea id="ed-desc" placeholder="Коротко: что за изделие, стиль, особенности">' + esc(p ? p.description : '') + '</textarea>' +
      '<label>Габариты / размеры</label><input id="ed-size" maxlength="120" placeholder="например: 2400 × 600 × 2100 мм" value="' + esc(p ? p.size || '' : '') + '"><label>Материалы</label><input id="ed-mat" maxlength="200" placeholder="ЛДСП, МДФ-эмаль, фурнитура Blum" value="' + esc(p ? p.materials || '' : '') + '"><label>Срок изготовления</label><input id="ed-term" maxlength="60" placeholder="например: 14–21 день" value="' + esc(p ? p.term || '' : '') + '"><label>Состав / комплектация (каждая позиция с новой строки)</label><textarea id="ed-comp" placeholder="Корпус — ЛДСП 16 мм\nФасады — МДФ-эмаль\nДоставка и монтаж">' + esc(p ? p.compound || '' : '') + '</textarea>' +
      '<div class="adm-two"><div><label>Цена, ₸</label><input id="ed-base" type="number" inputmode="numeric" min="0" value="' + (p ? p.base : '') + '"></div><div><label>Скидка, %</label><input id="ed-disc" type="number" inputmode="numeric" min="0" max="90" value="' + (p ? p.discount : 0) + '"></div></div><div id="ed-final" class="muted"></div>' +
      '<label>Цвет / фильтры</label><div id="ed-colors" class="chips wrap"></div><div class="adm-row"><input id="ed-newcol" placeholder="Новый цвет" maxlength="30"><button class="chip" data-a="addcol">＋</button></div>' + tagsHTML() +
      '<label>🔗 Штучные позиции из Книги учёта</label><div id="ed-parts" class="chips wrap"></div><input id="ed-pq" type="search" placeholder="Поиск позиции по первым буквам" autocomplete="off"><div id="ed-pres"></div>' +
      '<div class="adm-row"><button class="chip" data-a="svis" id="ed-vis"></button><button class="chip" data-a="shit" id="ed-hit"></button></div>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="ssave" id="ed-save">💾 Сохранить</button>' + '<button class="btn" data-a="mclose">Закрыть</button>');
    setPhotosDraw(); setColorsDraw(); tagsDraw(); setPartsDraw(); setVisDraw(); setFinalDraw();
  }
  function setPhotosDraw() {
    var e = A.ed, el = $('#ed-photos'); if (!el) return;
    el.innerHTML = e.photos.length ? '<div class="adm-pg">' + e.photos.map(function (x, i) { return '<div class="adm-pt">' + thumb(x, 'adm-img') + '<small>' + (x.pid ? 'Фото №' + esc(x.pid) : 'Фото') + (i === 0 ? ' · главное' : '') + '</small><div class="adm-row">' + (i > 0 ? '<button class="chip" data-a="pmv" data-i="' + i + '">⬅️</button>' : '') + '<button class="chip" data-a="pdel" data-i="' + i + '">✕</button></div></div>'; }).join('') + '</div>' : '<p class="muted">Фото пока нет. Нажмите «Добавить фото»: номер присвоится сам.</p>';
    if (e.up) el.innerHTML += '<p class="muted">⏳ Загружается фото: ' + e.up + '…</p>';
    H.hydrate();
  }
  function setColorsDraw() {
    var e = A.ed, el = $('#ed-colors'); if (!el) return; var all = (A.shop.colors || []).slice(); e.colors.forEach(function (c) { if (all.indexOf(c) < 0) all.push(c); });
    el.innerHTML = all.map(function (c) { return '<button class="chip' + (e.colors.indexOf(c) >= 0 ? ' on' : '') + '" data-a="col" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
  }
  function setPartsDraw() {
    var e = A.ed, el = $('#ed-parts'); if (!el) return;
    el.innerHTML = e.parts.length ? e.parts.map(function (id) { var r = qtyOf(id); return '<button class="chip on' + (r && r[2] === 0 ? ' zero' : '') + '" data-a="pxdel" data-id="' + esc(id) + '">' + esc(r ? r[1] : id) + ' · ' + (r ? r[2] : '?') + ' шт ✕</button>'; }).join('') : '<span class="muted">Ничего не привязано — набор не зависит от склада.</span>';
  }
  function setVisDraw() { var e = A.ed; $('#ed-vis').textContent = e.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта'; $('#ed-vis').classList.toggle('on', e.hidden); $('#ed-hit').textContent = e.hit ? '🔥 Хит продаж: да' : '🔥 Хит продаж: нет'; }
  function setFinalDraw() {
    var b = +($('#ed-base') || {}).value || 0, d = Math.max(0, Math.min(90, +($('#ed-disc') || {}).value || 0)), el = $('#ed-final'); if (!el) return;
    el.textContent = b ? (d ? 'Итоговая цена: ' + H.money(Math.round(b * (100 - d) / 100)) + ' ₸ (вместо ' + H.money(b) + ' ₸)' : 'Итоговая цена: ' + H.money(b) + ' ₸') : 'Цена не указана — на сайте будет «цена по запросу».';
  }
  function partsSearch() {
    var q = norm($('#ed-pq').value), el = $('#ed-pres'); if (!q) { el.innerHTML = ''; return; }
    var res = findStock(q).filter(function (r) { return A.ed.parts.indexOf(r[0]) < 0; }).slice(0, 8);
    el.innerHTML = res.length ? res.map(function (r) { return '<button class="adm-pr" data-a="padd" data-id="' + esc(r[0]) + '"><span>' + esc(r[1]) + '</span><b class="' + (r[2] === 0 ? 'red' : '') + '">' + r[2] + ' шт</b></button>'; }).join('') : '<p class="muted">Не найдено в Книге учёта.</p>';
  }
  function catOpts(sel) {
    var all = cats(), by = {}; all.forEach(function (c) { by[c.id] = c; });
    function lab(c) { var a = [c.emoji + ' ' + c.title], q = c, n = 0; while (q.parent && by[q.parent] && n++ < 8) { q = by[q.parent]; a.unshift(q.title); } return a.join(' › '); }
    return '<option value="">— выберите раздел —</option>' + all.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(lab(c)) + '</option>'; }).join('');
  }
  function setPayload(over) {
    var e = A.ed, f = { id: e.id || undefined, category: ($('#ed-catsel') && $('#ed-catsel').value) || e.category, title: $('#ed-ptitle') ? $('#ed-ptitle').value.trim() : undefined, base: +$('#ed-base').value || 0, discount: +$('#ed-disc').value || 0, nid: e.nid, description: $('#ed-desc').value, compound: $('#ed-comp').value, size: $('#ed-size').value, materials: $('#ed-mat').value, term: $('#ed-term').value, colors: e.colors, facade: e.facade, hardware: e.hardware, style: e.style, shape: e.shape, parts: e.parts, photos: e.photos, hidden: e.hidden, hit: e.hit };
    return Object.assign(f, over || {});
  }
  function setSave() {
    var e = A.ed, er = $('#ed-err');
    if (e.up) { er.textContent = 'Дождитесь окончания загрузки фото.'; return; }
    if (!e.p && !(($('#ed-catsel') || {}).value || e.category)) { er.textContent = 'Выберите раздел или подраздел.'; return; }
    var b = $('#ed-save'); if (e.busy) return; e.busy = 1; lock(b); er.textContent = '';
    call('adm_prodSave', setPayload()).then(function (r) {
      if (e.blankIds && e.blankIds.length) return call('adm_blankDel', { ids: e.blankIds }).then(function (x) { A.blanks = x.count; A.bl = (A.bl || []).filter(function (y) { return e.blankIds.indexOf(y.id) < 0; }); return r; }, function () { return r; });
      return r;
    }).then(function (r) {
      return refresh().then(function () {
        modal('<h2>✅ Сохранено</h2><p>«' + esc(r.title) + '» записан в черновик.' + (e.hidden ? ' Набор скрыт с сайта.' : '') + '</p><p class="muted">Чтобы покупатели увидели изменения, нажмите «✅ Опубликовать изменения».</p>' +
          '<button class="btn pri" data-a="newset">➕ Создать ещё один набор</button><button class="btn" data-a="mclose">Закрыть</button>');
      });
    }).catch(function (x) { e.busy = 0; unlock(b); er.textContent = msg(x); });
  }

  /* ---------- Книга учёта ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').trim(); }
  function findStock(q, flt) {
    var out = (A.stock || []).filter(function (r) {
      if (flt === 'low' && !(r[2] >= 1 && r[2] <= 2)) return false;
      if (flt === 'zero' && r[2] !== 0) return false;
      if (!q) return true;
      var t = norm(r[1]); if (t.indexOf(q) === 0) return true;
      return t.split(/[\s,.\-/()]+/).some(function (w) { return w.indexOf(q) === 0; });
    });
    if (q && !out.length) out = (A.stock || []).filter(function (r) { return norm(r[1]).indexOf(q) >= 0 && (!flt || flt === 'all' || (flt === 'low' ? (r[2] >= 1 && r[2] <= 2) : r[2] === 0)); });
    return out.sort(function (a, b) { return norm(a[1]) < norm(b[1]) ? -1 : 1; });
  }
  function drawStock() {
    var h = '<h2>📒 Книга учёта</h2><p class="muted">Штучные позиции и комплектующие. Склад видите только вы. Если позиция закончилась (0), наборы с ней скрываются сами; после «+1» они возвращаются.</p>' +
      '<input id="st-q" type="search" placeholder="🔍 Поиск по первым буквам" autocomplete="off" value="' + esc(A.q) + '"><div class="chips" id="st-chips"></div><div id="st-list"></div>' +
      '<div class="adm-row"><button class="btn pri" data-a="stnew">➕ Добавить позицию</button><button class="btn" data-a="stimp">📥 Загрузить список</button></div>';
    $('.adm-main').innerHTML = h;
    if (!A.stock) { $('#st-list').innerHTML = '<p class="muted">⏳ Загружаю…</p>'; ensureStock().then(function () { if (A && A.view === 'stock') stockList(); }, function (e) { toast(msg(e)); }); return; }
    stockList();
  }
  function stockList() {
    var q = norm(A.q), all = A.stock, z = 0, lo = 0; all.forEach(function (r) { if (r[2] === 0) z++; else if (r[2] <= 2) lo++; });
    var ch = $('#st-chips'); if (!ch) return;
    ch.innerHTML = [['all', 'Все (' + all.length + ')'], ['low', 'Мало (1–2 шт) · ' + lo], ['zero', 'Закончились (0 шт) · ' + z]].map(function (f) { return '<button class="chip' + (A.flt === f[0] ? ' on' : '') + '" data-a="flt" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('');
    var list = findStock(q, A.flt), shown = list.slice(0, 150);
    $('#st-list').innerHTML = (shown.length ? shown.map(function (r) {
      return '<div class="adm-st' + (r[2] === 0 ? ' zero' : r[2] <= 2 ? ' low' : '') + '" data-id="' + esc(r[0]) + '"><button class="adm-sn" data-a="stedit" data-id="' + esc(r[0]) + '">' + esc(r[1]) + '</button><button class="adm-b" data-a="adj" data-d="-1" data-id="' + esc(r[0]) + '">−1</button><button class="adm-q" data-a="stqty" data-id="' + esc(r[0]) + '">' + r[2] + '</button><button class="adm-b" data-a="adj" data-d="1" data-id="' + esc(r[0]) + '">+1</button></div>';
    }).join('') : '<p class="muted">Ничего не найдено.</p>') + (list.length > 150 ? '<p class="muted">Показано 150 из ' + list.length + ' — уточните поиск.</p>' : '');
  }
  function stockAdj(id, d) {
    var r = qtyOf(id); if (!r) return; var prev = r[2]; r[2] = Math.max(0, prev + d); stockList();
    call('adm_stockAdj', { id: id, d: d }).then(function (a) {
      r[2] = a.qty; A.deficit = a.deficit; if (A.view === 'stock') stockList(); drawBanner(); stockNote(r, prev, a);
      if (a.changed) refresh();
    }).catch(function (e) { r[2] = prev; stockList(); toast(msg(e)); });
  }
  function stockNote(r, prev, a) {
    var names = a.sets.map(function (s) { return s.title; }).join(', ');
    if (r[2] === 0 && prev > 0 && a.sets.length) toast('⚠️ «' + r[1] + '» закончился. Скрыты наборы: ' + names, 5000);
    else if (prev === 0 && r[2] > 0 && a.sets.length) toast('👁️ Позиция снова есть. Наборы вернутся на витрину, если не хватает нечего другого: ' + names, 5000);
  }
  function ask(title, fields, onOk, extra) {
    modal('<h2>' + title + '</h2>' + fields.map(function (f) { return (f.label ? '<label>' + f.label + '</label>' : '') + (f.area ? '<textarea id="' + f.id + '" placeholder="' + esc(f.ph || '') + '" style="min-height:160px">' + esc(f.v || '') + '</textarea>' : '<input id="' + f.id + '" ' + (f.num ? 'type="number" inputmode="numeric" min="0"' : '') + ' value="' + esc(f.v === undefined ? '' : f.v) + '" placeholder="' + esc(f.ph || '') + '">'); }).join('') +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="askok">Сохранить</button>' + (extra || '') + '<button class="btn" data-a="mclose">Отмена</button>');
    A.askOk = onOk;
  }

    /* ---------- сортировка плиток: долгое нажатие ~0,5 сек, затем перетаскивание ---------- */
  var DR = null, NOCLICK = 0;
  function dragInit() {
    var box = $('.adm-tiles'); if (!box || box.children.length < 2) return;
    var tm = null, sx = 0, sy = 0, auto = null;
    function mark(over) { box.querySelectorAll('.dropt').forEach(function (x) { x.classList.remove('dropt'); }); if (over) over.classList.add('dropt'); }
    function pick(x, y) {
      var u = document.elementFromPoint(x, y), t2 = u && u.closest && u.closest('.adm-tile');
      DR.over = t2 && t2 !== DR.el && box.contains(t2) ? t2 : null; mark(DR.over);
    }
    function move(e) {
      if (DR) { DR.x = e.clientX; DR.y = e.clientY; }
      if (!DR) { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clearTimeout(tm); return; }
      pick(e.clientX, e.clientY);
    }
    function fin() {
      clearTimeout(tm); clearInterval(auto); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', fin); document.removeEventListener('pointercancel', fin);
      if (!DR) return; var d = DR; DR = null; NOCLICK = Date.now(); d.el.classList.remove('dragging'); box.classList.remove('sorting'); mark(null);
      if (!d.over) return;
      var kids2 = Array.prototype.slice.call(box.children), a = kids2.indexOf(d.el), b = kids2.indexOf(d.over);
      box.insertBefore(d.el, b > a ? d.over.nextSibling : d.over);
      var ids = Array.prototype.slice.call(box.children).map(function (x) { return x.getAttribute('data-id'); });
      call('adm_catOrder', { ids: ids }).then(function () { toast('Порядок сохранён в черновик', 1800); return refresh(); }).catch(function (x) { toast(msg(x)); refresh(); });
    }
    box.addEventListener('pointerdown', function (e) {
      var tl = e.target.closest('.adm-tile'); if (!tl) return; sx = e.clientX; sy = e.clientY; clearTimeout(tm);
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
      tm = setTimeout(function () {
        DR = { el: tl, over: null, x: sx, y: sy }; tl.classList.add('dragging'); box.classList.add('sorting');
        auto = setInterval(function () {   // у края экрана страница сама прокручивается
          if (!DR || !root) return; var h = window.innerHeight, dy = DR.y > h - 80 ? 14 : DR.y < 80 ? -14 : 0;
          if (dy) { root.scrollTop += dy; pick(DR.x, DR.y); }
        }, 30);
        try { tl.releasePointerCapture(e.pointerId); } catch (x) {} try { if (navigator.vibrate) navigator.vibrate(20); } catch (x2) {}
      }, 500);
    });
    box.addEventListener('touchmove', function (e) { if (DR) e.preventDefault(); }, { passive: false });
    box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) { if (Date.now() - NOCLICK < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- «🛠️ Обновления админки» — техническое для хозяйки (посетителям не показывается) ---------- */
  var ADM_NEWS = [
    ['v1.0.1', ['🎛 Выдвижной фильтр на витрине: цена, цвет, материал фасадов, фурнитура, стиль, конструкция. Списки правятся в «🎛 Фильтры витрины», а теги изделия — в карточке изделия.',
      '📝 «Тексты витрины и памятки»: частые вопросы (добавить / изменить / удалить), доставка и оплата, уход за мебелью; переключатель карточки «Забронировать дату в Онлайн-записях» (по умолчанию выключен).',
      '💰 «Сделки и Бухгалтерия»: воронка из 4 статусов, аванс и остаток, расходы, сводка за день / неделю / месяц / всё время, расчёт в WhatsApp; кнопка «➕ В сделки» в Телеграме и «📥 Заявки → в сделки».',
      '☀️ Утреннее напоминание в Телеграм о замерах и установках на сегодня.',
      '🎁 Игра: шансы на 100 игр (пресеты 1 / 3 / 5 и 3 / 6 / 9 или свои цифры), призы и число попыток.',
      '📊 «Команда DOMUS»: устройства с вводом пароля больше никогда не попадают в статистику; кнопка сброса тестовых визитов.']],
    ['v1.0.0', ['🪑 «DOMUS • Мебельная студия»: каталог мебели на заказ, супер-плашки разделов, карточки с габаритами, материалами и сроком изготовления.',
      '📐 Форма «Рассчитать стоимость по моему фото / эскизу»: заявки попадают в лист «Расчёты» и в Телеграм-бот; фото уходит только в закрытый канал.',
      '🌿☀️🌙 Три темы оформления с автоматической сменой логотипа.',
      '🖥 Вход в Пульт: удержание 2 секунды на номере версии в «☰ Ещё» → Мастер-пароль (подходит и личный пароль хозяйки).',
      '☑️ Пустая галочка согласия на обработку персональных данных в корзине, расчёте по фото, призе и отзыве; в листах — столбец «согласие_пд».']]
  ];
  function drawANews() {
    fetch('changelog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { if (A.view !== 'anews') return; $('.adm-main').innerHTML = '<h2>🛠️ Обновления для хозяйки и команды</h2><p class="muted">Закрытый список (team): посетителям не показывается.</p>' + j.versions.map(function (v) { return '<div class="box"><h3>' + esc(v.v) + (v.date ? ' · ' + esc(v.date) : '') + '</h3><ul class="news">' + (v.team || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join(''); }, function () {});
    $('.adm-main').innerHTML = '<h2>🛠️ Обновления админки</h2>' + ADM_NEWS.map(function (v) { return '<div class="box"><h3>' + esc(v[0]) + '</h3><ul class="news">' + v[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('');
  }
  /* ---------- админская статистика ---------- */
  function drawAStats() {
    $('.adm-main').innerHTML = '<h2>📊 Статистика для хозяйки</h2><div id="as-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_stats').then(function (r) { A.st = r; A.stPer = A.stPer || 'today'; stBody(); }).catch(function (x) { var el = $('#as-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function stBody() {
    var r = A.st, el = $('#as-body'); if (!r || !el) return; var d = r.periods[A.stPer] || r.periods.today;
    el.innerHTML = '<div class="chips">' + Object.keys(r.names).map(function (k) { return '<button class="chip' + (A.stPer === k ? ' on' : '') + '" data-a="asper" data-p="' + k + '">' + esc(r.names[k]) + '</button>'; }).join('') + '</div>' +
      '<div class="box stg"><div><b>' + d.visitors + '</b>👥 уникальных устройств</div><div><b>' + d.views + '</b>👁 просмотров</div><div><b>' + d.wa + '</b>🟢 клики WhatsApp</div><div><b>' + d.orders + '</b>🧾 заказов</div></div>' +
      '<div class="box"><b>Сумма заказов: ' + H.money(d.sum) + ' ₸</b><br><span class="muted">❤️ В избранное добавлено: ' + d.favs + '</span><br><span class="muted">📲 Установок приложения на телефон: ' + d.installs + '</span></div>' +
      '<div class="box"><h3>🏆 ТОП-5 наборов</h3>' + (d.top.length ? d.top.map(function (t, i) { return '<div class="adm-st"><span class="adm-sn">' + (i + 1) + '. ' + esc(t.title) + '</span><b>' + t.score + ' б. · кликов: ' + t.clicks + '</b></div>'; }).join('') : '<span class="muted">Пока нет данных.</span>') + '</div>' +
      '<p class="muted">' + (r.start ? 'Отсчёт ведётся с ' + esc(r.start) + '.' : 'Отсчёт ведётся с самого начала.') + ' Устройства «Команды DOMUS» (где хоть раз вводили пароль хозяйки или Мастер-пароль) в статистику не попадают никогда.</p>' +
      '<button class="btn" data-a="asreset2">🧪 Сбросить тестовые визиты в 0</button><button class="btn danger" data-a="asreset">🔄 Начать новый период отсчёта</button>';
  }
  /* ---------- настройка игры ---------- */
  var TIERN = { 1: 'Лёгкий приз', 2: 'Средний приз', 3: 'Джекпот' };
  function drawAGame() {
    $('.adm-main').innerHTML = '<h2>🎁 Настройка игры «Счастливые карточки»</h2><div id="ag-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_game').then(function (r) {
      var el = $('#ag-body'); if (!el) return;
      el.innerHTML = '<label class="chk"><input type="checkbox" id="ag-on"' + (r.on ? ' checked' : '') + '> 🎮 Игра включена (плавающая кнопка и пункт в «Ещё»)</label><p class="muted">Купон действует 24 часа.</p>' +
        '<div class="box"><h3>🎯 Шансы выигрыша на 100 игр</h3><div class="chips">' + ODDP.map(function (x) { return '<button class="chip" data-a="agpre" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="adm-two"><div><label>Джекпот</label><input id="ag-j" type="number" min="0" max="100" value="' + r.odds[0] + '"></div><div><label>Средний</label><input id="ag-m" type="number" min="0" max="100" value="' + r.odds[1] + '"></div></div><label>Лёгкий</label><input id="ag-l" type="number" min="0" max="100" value="' + r.odds[2] + '"><div class="muted" id="ag-sum"></div><label>Попыток в день (1–9)</label><input id="ag-tr" type="number" min="1" max="9" value="' + r.tries + '"></div>' +
        r.prizes.map(function (z) { return '<div class="box"><label class="chk"><input type="checkbox" data-pz="' + esc(z.id) + '"' + (z.on ? ' checked' : '') + '> ' + TIERN[z.tier] + '</label><input data-pt="' + esc(z.id) + '" maxlength="60" value="' + esc(z.text) + '"></div>'; }).join('') +
        '<div id="ag-err" class="adm-err"></div><button class="btn pri" data-a="agsave">💾 Сохранить настройки игры</button>';
      agOddSum();
    }).catch(function (x) { var el = $('#ag-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function gameSave(b) {
    var er = $('#ag-err'), pr = [];
    root.querySelectorAll('[data-pz]').forEach(function (c) { var id = c.getAttribute('data-pz'), t = root.querySelector('[data-pt="' + id + '"]'); pr.push({ id: id, on: c.checked, text: t ? t.value : '' }); });
    lock(b); er.textContent = '';
    call('adm_gameSave', { on: $('#ag-on').checked, prizes: pr, odds: [$('#ag-j').value, $('#ag-m').value, $('#ag-l').value], tries: $('#ag-tr').value }).then(function (r) {
      unlock(b); if (S.shop && S.shop.settings) S.shop.settings.game = !!r.on; H.render(); toast(r.on ? '✅ Игра включена' : '⏸ Игра выключена');
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }
  /* ---------- «🧹 Очистить черновики»: только неопубликованное, с предпросмотром и паролем хозяйки ---------- */
  function plural(n, a, b, c) { var m = n % 100, k = n % 10; return (m > 10 && m < 15) ? c : k === 1 ? a : (k > 1 && k < 5) ? b : c; }
  function cntText(r) {
    var a = []; if (r.sets) a.push(r.sets + ' ' + plural(r.sets, 'набор', 'набора', 'наборов')); if (r.photos) a.push(r.photos + ' фото');
    return a.join(' и ');
  }
  var DC_NAME = { last: '🗑️ Удалить последнее загруженное', today: '📅 Удалить черновики за сегодня', yesterday: '📆 Удалить черновики за вчера' };
  function draftMenu() {
    modal('<h2>🧹 Очистить черновики</h2><p class="muted">Удаляются <b>только ещё не опубликованные</b> наборы и фото. Опубликованный каталог не затрагивается никогда. Сначала вы увидите, сколько будет удалено.</p>' +
      '<button class="btn" data-a="dcmode" data-m="last">' + DC_NAME.last + '</button><button class="btn" data-a="dcmode" data-m="today">' + DC_NAME.today + '</button><button class="btn" data-a="dcmode" data-m="yesterday">' + DC_NAME.yesterday + '</button>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn" data-a="mclose">Отмена</button>');
  }
  function draftPreview(mode, b) {
    lock(b, '⏳ Считаем...');
    call('adm_draftPreview', { mode: mode }).then(function (r) {
      A.dc = { mode: mode };
      if (r.empty || (!r.sets && !r.photos)) {
        modal('<h2>' + DC_NAME[mode] + '</h2><p>Неопубликованных наборов и фото для этого варианта нет — удалять нечего. Опубликованные товары не затронуты.</p><button class="btn" data-a="draftmenu">⬅️ Назад</button><button class="btn" data-a="mclose">Закрыть</button>');
        return;
      }
      modal('<h2>' + DC_NAME[mode] + '</h2><p><b>Будет удалено неопубликованных: ' + esc(cntText(r)) + '.</b> Опубликованные товары не затронутся.</p>' +
        (r.names && r.names.length ? '<p class="muted">' + r.names.map(esc).join(', ') + '</p>' : '') +
        '<label>Пароль хозяйки для подтверждения</label>' + pwField('dc-pw') + '<div id="ed-err" class="adm-err"></div><button class="btn danger" data-a="dcok" data-m="' + esc(mode) + '">🧹 Да, удалить</button><button class="btn" data-a="draftmenu">⬅️ Назад</button>');
    }).catch(function (x) { unlock(b); var er = $('#ed-err'); if (er) er.textContent = msg(x); });
  }
  function draftGo(b) {
    var pw = $('#dc-pw').value, er = $('#ed-err'), mode = b.getAttribute('data-m'); if (!pw) { er.textContent = 'Введите пароль.'; return; }
    lock(b, '⏳ Удаляем...'); er.textContent = '';
    call('adm_draftClean', { mode: mode, pw: pw }).then(function (r) {
      closeModal(); return refresh().then(function () { toast(r.deleted ? '🧹 Удалено неопубликованных: ' + cntText(r) : 'Удалять было нечего', 4500); });
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }

  /* ---------- «🗂️ Управление каталогом»: поштучное удаление опубликованных наборов ---------- */
  function setLabel(x) { var auto = 'Изделие №' + x.no; return x.no ? (x.title === auto ? auto : auto + ' («' + x.title + '»)') : '«' + x.title + '»'; }
  function drawCatalog() {
    $('.adm-main').innerHTML = '<h2>🗂️ Управление каталогом</h2><p class="muted">Здесь только уже опубликованные наборы. Кнопка «🗑️» удаляет набор окончательно — по одному, с паролем хозяйки. Склад и статистика не затрагиваются. Чтобы лишь временно убрать набор у покупателей, используйте «🙈 Скрыть с сайта».</p>' +
      '<input id="cg-q" type="search" placeholder="Поиск: «№1» или название" autocomplete="off"><div id="cg-list"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_catalog').then(function (r) { A.cg = r.items; if (A.view === 'catalog') catList(); }).catch(function (x) { var el = $('#cg-list'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function catList() {
    var el = $('#cg-list'); if (!el || !A.cg) return;
    var q = (($('#cg-q') || {}).value || '').trim().toLowerCase(), num = /^№?\s*(\d+)$/.exec(q), qs = q.replace(/^№\s*/, '');
    var ls = A.cg.filter(function (x) { if (!q) return true; if (num) return x.no === +num[1]; return (x.title + ' ' + x.cat + ' №' + x.no).toLowerCase().indexOf(qs) >= 0; });
    el.innerHTML = ls.length ? ls.map(function (x) {
      return '<div class="adm-card cg-row" data-id="' + esc(x.id) + '"><span class="cg-ph">' + photoBox(x.t, '🪑', 'adm-pic') + '</span><div class="adm-ci"><b>' + esc(x.title) + '</b><span>' + (x.price > 0 ? H.money(x.price) + ' ₸' : 'цена по запросу') + (x.hidden ? ' · <i>скрыт</i>' : '') + '</span><small class="muted">' + esc(x.cat || '—') + '</small></div>' +
        '<button class="chip danger cg-del" data-a="cgdel" data-id="' + esc(x.id) + '" aria-label="Удалить ' + esc(x.title) + '">🗑️</button></div>';
    }).join('') : '<p class="muted">' + (A.cg.length ? 'Ничего не найдено.' : 'Опубликованных наборов пока нет.') + '</p>';
    H.hydrate();
  }
  function catDelAsk(id) {
    var x = (A.cg || []).filter(function (r) { return r.id === id; })[0]; if (!x) return;
    modal('<h2>🗑️ Удаление набора</h2><p>Удалить <b>' + esc(setLabel(x)) + '</b> из опубликованного каталога навсегда?</p><p class="muted">Набор исчезнет с витрины и из рабочего списка «Товары». Склад и статистика не затрагиваются.</p>' +
      '<label>Пароль хозяйки для подтверждения</label>' + pwField('cg-pw') + '<div id="ed-err" class="adm-err"></div><button class="btn danger" data-a="cgok" data-id="' + esc(id) + '">🗑️ Да, удалить навсегда</button><button class="btn" data-a="mclose">Отмена</button>');
  }
  function catDelGo(b) {
    var id = b.getAttribute('data-id'), pw = $('#cg-pw').value, er = $('#ed-err'); if (!pw) { er.textContent = 'Введите пароль.'; return; }
    lock(b, '⏳ Удаляем...'); er.textContent = '';
    call('adm_catalogDel', { id: id, pw: pw }).then(function (r) {
      A.cg = (A.cg || []).filter(function (x) { return x.id !== id; }); closeModal(); catList();
      return refresh().then(function () { return H.loadShop(); }).then(function () { H.render(); toast('🗑️ Удалено: ' + r.title); });
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }

  /* ---------- события ---------- */
  function onInput(e) {
    var t = e.target;
    if (t.id === 'dl-total' || t.id === 'dl-paid') { var du = $('#dl-due'); if (du) du.textContent = mny(Math.max(0, (+$('#dl-total').value || 0) - (+$('#dl-paid').value || 0))); }
    else if (t.id === 'ag-j' || t.id === 'ag-m' || t.id === 'ag-l') agOddSum();
    else if (t.id === 'st-q') { A.q = t.value; stockList(); }
    else if (t.id === 'cg-q') catList();
    else if (t.id === 'ed-pq') partsSearch();
    else if (t.id === 'ed-base' || t.id === 'ed-disc') setFinalDraw();
    else if (t.id === 'ed-emoji' && A.ed && A.ed.kind === 'tile' && !A.ed.cover) { var v = $('#adm-tpv'); if (v) v.innerHTML = tilePrev(); }
  }
  function onChange(e) {
    var t = e.target;
    if (t.getAttribute && t.getAttribute('data-a') === 'owphoto') { var oid = t.getAttribute('data-id'), of = t.files && t.files[0], pv = $('#owp-' + oid); if (!of) return; H.shrink(of).then(function (d) { OWPH[oid] = d; if (pv) pv.innerHTML = '<img class="cprev" src="' + d + '" alt="Фото этапа">'; }, function (er) { if (pv) pv.innerHTML = '<div class="err">' + esc(msg(er)) + '</div>'; }); return; }
    if (t.id !== 'adm-file' || !t.files || !t.files.length || !A.ed) return;
    var files = Array.prototype.slice.call(t.files); t.value = '';
    if (A.ed.kind === 'tile') {
      uploadFile(files[0], ($('#ed-title').value || '').trim() || 'плитка').then(function (x) { A.ed.cover = x.t + '|' + x.f + '|' + x.pid; var v = $('#adm-tpv'); if (v) v.innerHTML = tilePrev(); }).catch(function (er) { toast(msg(er)); });
      return;
    }
    var ed = A.ed; files = files.slice(0, Math.max(0, 8 - ed.photos.length));
    ed.up += files.length; setPhotosDraw();
    files.reduce(function (pr, f) { return pr.then(function () { return uploadFile(f, ed.p ? ed.p.title : 'Изделие №' + A.nextSet).then(function (x) { ed.photos.push(x); }).catch(function (er) { toast(msg(er), 5000); }).then(function () { ed.up--; if (A.ed === ed) setPhotosDraw(); }); }); }, Promise.resolve());
  }
  /* v1.0.3: единое правило — удаление, сброс и блокировка только через окно «Да, подтвердить / Отмена» */
  var CONF = {
    bdel: function () { return { text: 'Удалить этот снимок со склада заготовок? Вернуть его будет нельзя.' }; },
    bseldel: function () { var n = Object.keys(A.bsel || {}).length; return { text: 'Удалить выбранные снимки (' + n + ') со склада заготовок? Вернуть их будет нельзя.' }; },
    tdel: function () { return { text: 'Удалить плитку «' + ($('#ed-title') ? $('#ed-title').value : '') + '»? Изменение попадёт в черновик и станет видно покупателям после публикации.' }; },
    stdel: function () { return { text: 'Удалить позицию из Книги учёта? Она отвяжется от наборов.' }; },
    asreset: function () { return { text: 'Начать новый период отсчёта? Цифры станут нулевыми, а вся история в таблице сохранится.' }; },
    asreset2: function () { return { text: 'Сбросить тестовые визиты в 0? Цифры статистики станут нулевыми, история в таблице сохранится.' }; },
    dldel: function (t) { return { text: 'Удалить запись ' + t.getAttribute('data-id') + '? Это нельзя отменить.' }; },
    pdel: function () { return { text: 'Убрать это фото из карточки?' }; },
    pxdel: function () { return { text: 'Убрать позицию из набора?' }; },
    faqdel: function () { return { text: 'Удалить этот вопрос из списка частых вопросов?' }; },
    sfdel: function (t) { return { text: 'Удалить сотрудника «' + staffName(t.getAttribute('data-id')) + '» навсегда? Его вход закроется сразу, все его устройства будут разлогинены.' }; },
    sfresetall: function () { return { text: 'Сбросить все устройства команды? Всем сотрудникам придётся войти заново.' }; },
    sfreset: function (t) { return { text: 'Сбросить все устройства сотрудника «' + staffName(t.getAttribute('data-id')) + '»? Ему придётся войти заново.' }; },
    sfpin: function (t) { return { text: 'Сменить ПИН-код сотрудника «' + staffName(t.getAttribute('data-id')) + '» и забыть его устройства? Старый ПИН перестанет работать сразу, все активные сессии будут разлогинены. Новый ПИН появится на экране один раз.' }; },
    sffire: function (t) { return { text: 'Отключить доступ сотрудника «' + staffName(t.getAttribute('data-id')) + '» (уволен)? Вход в кабинет будет заблокирован, устройства разлогинены, а Telegram-бот перестанет отправлять ему сообщения и будет игнорировать его команды.' }; },
    sfunfire: function (t) { return { text: 'Вернуть доступ сотруднику «' + staffName(t.getAttribute('data-id')) + '»? Новый ПИН-код нужно будет задать отдельно.' }; },
    rldel: function (t) { return { text: 'Удалить должность «' + roleName(t.getAttribute('data-id')) + '»? Сотрудников с такой должностью быть не должно.' }; },
    stgdel: function (t) { return { text: 'Удалить свой этап сделки «' + stageName(t.getAttribute('data-id')) + '»? Он пропадёт из цепочки, должностей и фильтра воронки.' }; }
  };
  function staffName(id) { var s = A && A.sf && A.sf.staff.filter(function (x) { return x.id === id; })[0]; return s ? s.name : id; }
  function roleName(k) { var r = A && A.sf && A.sf.roles.filter(function (x) { return x.key === k; })[0]; return r ? r.title : k; }
  function stageName(k) { var r = A && A.sf && A.sf.stages && A.sf.stages.filter(function (x) { return x.key === k; })[0]; return r ? r.title : k; }
  function onClick(e) {
    var t = e.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-a');
    if (CONF[a] && !t.__ok) { var q = CONF[a](t); H.ask(q.text, function () { t.__ok = 1; try { onClick({ target: t }); } finally { t.__ok = 0; } }, q); return; }
    var id = t.getAttribute('data-id'), ed = A && A.ed;
    if (EXT[a]) return EXT[a](t, id);
    switch (a) {
      case 'login': return doLogin();
      case 'exit': return hide();
      case 'mclose': A && (A.ed = null); return closeModal();
      case 'logout': setDrawer(false); call('adm_logout').catch(function () {}).then(function () { toast('Вы вышли.'); drop(); }); return;
      case 'floors': A.view = 'floors'; return draw();
      case 'stock': setDrawer(false); A.view = 'stock'; return draw();
      case 'tostock': setDrawer(false); A.view = 'stock'; A.flt = 'zero'; A.q = ''; return draw();
      case 'hideban': A.hide = true; return drawBanner();
      case 'goto': var i = +t.getAttribute('data-i'); A.path = i < 0 ? [] : A.path.slice(0, i + 1); return drawFloors();
      case 'tile': return tileEditor(id, false);
      case 'newtile': return tileEditor('', true);
      case 'tenter': A.path.push(ed.id); A.ed = null; closeModal(); drawFloors(); return window.scrollTo(0, 0);
      case 'tphx': ed.cover = ''; return tileEditor2();
      case 'tvis': ed.hidden = !ed.hidden; t.textContent = ed.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта'; return;
      case 'tmove': call('adm_catMove', { id: ed.id, dir: +t.getAttribute('data-d') }).then(function () { return refresh(); }).then(function () { tileEditor(ed.id, false); }).catch(function (x) { toast(msg(x)); }); return;
      case 'tsave': return tileSave();
      case 'tdel': 
        call('adm_catDel', { id: ed.id }).then(function () { closeModal(); return refresh(); }).then(function () { A.path = A.path.filter(function (x) { return x !== ed.id; }); draw(); toast('Плитка удалена (в черновике)'); }).catch(function (x) { $('#ed-err').textContent = msg(x); }); return;
      case 'newset': A.ed = null; return setEditor('', true);
      case 'set': return setEditor(id, false);
      case 'settoggle': var p = A.shop.products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
        call('adm_prodSave', { id: p.id, category: p.category, base: p.base, discount: p.discount, description: p.description, compound: p.compound || '', size: p.size || '', materials: p.materials || '', term: p.term || '', colors: p.colors, parts: p.parts, photos: p.photos, hit: p.hit, hidden: !p.hidden }).then(function () { return refresh(); }).then(function () { toast(p.hidden ? '👁️ Набор показан на сайте (в черновике)' : '🙈 Набор скрыт с сайта (в черновике)'); }).catch(function (x) { toast(msg(x)); }); return;
      case 'pmv': var k = +t.getAttribute('data-i'), ph = ed.photos; ph.splice(k - 1, 0, ph.splice(k, 1)[0]); return setPhotosDraw();
      case 'pdel': ed.photos.splice(+t.getAttribute('data-i'), 1); return setPhotosDraw();
      case 'col': var c = t.getAttribute('data-c'), ix = ed.colors.indexOf(c); if (ix >= 0) ed.colors.splice(ix, 1); else ed.colors.push(c); return setColorsDraw();
      case 'addcol': var nc = $('#ed-newcol').value.trim(); if (!nc) return; if (ed.colors.indexOf(nc) < 0) ed.colors.push(nc);
        if ((A.shop.colors || []).indexOf(nc) < 0) { A.shop.colors = (A.shop.colors || []).concat([nc]); call('adm_colors', { list: A.shop.colors }).catch(function () {}); }
        $('#ed-newcol').value = ''; return setColorsDraw();
      case 'padd': if (ed.parts.indexOf(id) < 0) ed.parts.push(id); $('#ed-pq').value = ''; $('#ed-pres').innerHTML = ''; return setPartsDraw();
      case 'pxdel': ed.parts = ed.parts.filter(function (x) { return x !== id; }); return setPartsDraw();
      case 'svis': ed.hidden = !ed.hidden; return setVisDraw();
      case 'shit': ed.hit = !ed.hit; return setVisDraw();
      case 'ssave': return setSave();
      case 'publish':
        if (!confirm('Опубликовать изменения? Покупатели сразу увидят новую витрину.')) return; t.disabled = true;
        call('adm_publish').then(function () { toast('✅ Опубликовано — покупатели видят новую витрину'); return refresh(); }).then(function () { return H.loadShop().then(function () { H.render(); }); }).catch(function (x) { toast(msg(x)); }).then(function () { t.disabled = false; }); return;
      case 'flt': A.flt = t.getAttribute('data-f'); return stockList();
      case 'adj': return stockAdj(id, +t.getAttribute('data-d'));
      case 'stqty': var r1 = qtyOf(id); return ask('Остаток: ' + esc(r1[1]), [{ id: 'ed-n', num: 1, v: r1[2], label: 'Сколько штук на складе' }], function () {
        var n = parseInt($('#ed-n').value, 10); if (isNaN(n) || n < 0) { $('#ed-err').textContent = 'Введите число от 0.'; return; }
        var prev = r1[2]; call('adm_stockAdj', { id: id, qty: n }).then(function (x) { r1[2] = x.qty; A.deficit = x.deficit; closeModal(); stockList(); drawBanner(); stockNote(r1, prev, x); if (x.changed) refresh(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      });
      case 'stedit': var r2 = qtyOf(id); return ask('Позиция', [{ id: 'ed-t', v: r2[1], label: 'Название' }], function () {
        call('adm_stockSave', { id: id, title: $('#ed-t').value }).then(function () { r2[1] = $('#ed-t').value.trim(); closeModal(); stockList(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      }, '<button class="btn danger" data-a="stdel" data-id="' + esc(id) + '">🗑 Удалить позицию</button>');
      case 'stdel': 
        call('adm_stockDel', { id: id }).then(function (x) { A.stock = A.stock.filter(function (r) { return r[0] !== id; }); A.deficit = x.deficit; closeModal(); stockList(); drawBanner(); refresh(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'stnew': A.snid = rnd(); return ask('Новая позиция', [{ id: 'ed-t', label: 'Название', ph: 'Например: Шар-сердце красный 45 см' }, { id: 'ed-n', num: 1, label: 'Сколько штук', v: 0 }], function () {
        call('adm_stockSave', { nid: A.snid, title: $('#ed-t').value, qty: $('#ed-n').value }).then(function (x) { A.stock.push([x.id, $('#ed-t').value.trim(), Math.max(0, parseInt($('#ed-n').value, 10) || 0)]); A.deficit = x.deficit; closeModal(); stockList(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      });
      case 'stimp': return ask('Загрузить список', [{ id: 'ed-l', area: 1, label: 'Каждая позиция с новой строки: «Название; количество»', ph: 'Шар-сердце красный; 12\nЗвезда золото; 5' }], function () {
        call('adm_stockImport', { text: $('#ed-l').value }).then(function (x) { A.stock = null; return ensureStock().then(function () { closeModal(); stockList(); toast('Добавлено: ' + x.added + (x.skipped ? ', пропущено (дубли/пустые): ' + x.skipped : '')); refresh(); }); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      });
      case 'askok': if (!A.askOk) return; lock(t); A.askOk();
        [700, 2500, 7000].forEach(function (ms) { setTimeout(function () { if (!root || !t.isConnected) return; var er = $('#ed-err'); if (er && er.textContent) unlock(t); }, ms); }); return;
      case 'eye': var pi = $('#' + t.getAttribute('data-for')); if (pi) { var sh = pi.type === 'password'; pi.type = sh ? 'text' : 'password'; t.textContent = sh ? '🙈' : '👁️'; t.setAttribute('aria-label', sh ? 'Скрыть пароль' : 'Показать пароль'); } return;
      case 'astats': setDrawer(false); A.view = 'astats'; return draw();
      case 'agame': setDrawer(false); A.view = 'agame'; return draw();
      case 'anews': setDrawer(false); A.view = 'anews'; return draw();
      case 'asper': A.stPer = t.getAttribute('data-p'); return stBody();
      case 'asreset':  lock(t);
        call('adm_statsReset').then(function () { toast('🔄 Новый период начат'); drawAStats(); }).catch(function (x) { unlock(t); toast(msg(x)); }); return;
      case 'agsave': return gameSave(t);
      case 'drawer': return setDrawer(true);
      case 'drclose': return setDrawer(false);
      case 'catalog': setDrawer(false); A.view = 'catalog'; return draw();
      case 'cgdel': return catDelAsk(id);
      case 'cgok': return catDelGo(t);
      case 'draftmenu': setDrawer(false); return draftMenu();
      case 'dcmode': return draftPreview(t.getAttribute('data-m'), t);
      case 'dcok': return draftGo(t);
    }
  }
  function tileEditor2() { var e = A.ed, ti = $('#ed-title').value, em = $('#ed-emoji').value; tileEditor(e.id, e.isNew); $('#ed-title').value = ti; $('#ed-emoji').value = em; A.ed.cover = ''; $('#adm-tpv').innerHTML = tilePrev(); }

  /* ======================  v1.0.1: фильтры, тексты, сделки и бухгалтерия, игра  ====================== */
  var EXT = {};
  var FGR = [['price', '💰 Цена (диапазоны)', 'по одному на строку: «до 150000», «150000-350000», «от 700000»'], ['colors', '🎨 Цвет / оттенок', 'по одному на строку'], ['facade', '🪵 Материал фасадов', 'по одному на строку'], ['hardware', '🔩 Фурнитура', 'по одному на строку'], ['style', '🏠 Стиль интерьера', 'по одному на строку'], ['shape', '📐 Конструкция / форма', 'по одному на строку']];
  function rangeToText(r) { return r.min && r.max ? r.min + '-' + r.max : r.max ? 'до ' + r.max : 'от ' + r.min; }
  function textToRange(l) {
    l = String(l).replace(/\s/g, '').toLowerCase(); var m;
    if ((m = /^до(\d+)$/.exec(l))) return '-' + m[1];
    if ((m = /^от(\d+)$/.exec(l))) return m[1] + '-';
    if ((m = /^(\d+)[-–—](\d+)$/.exec(l))) return m[1] + '-' + m[2];
    return null;
  }
  function drawFilters() {
    var f = (A.shop && A.shop.filters) || {}, h = '<h2>🎛 Фильтры витрины</h2><p class="muted">Списки выдвижного фильтра на главной. Пустой список на витрине скрывается сам. После сохранения изменения видны сразу.</p>';
    FGR.forEach(function (g) {
      var v = g[0] === 'price' ? (f.price || []).map(rangeToText) : (f[g[0]] || []);
      h += '<div class="box"><label>' + g[1] + '</label><textarea id="fl-' + g[0] + '" style="min-height:96px" placeholder="' + esc(g[2]) + '">' + esc(v.join('\n')) + '</textarea></div>';
    });
    $('.adm-main').innerHTML = h + '<div id="fl-err" class="adm-err"></div><button class="btn pri" data-a="flsave">💾 Сохранить списки фильтра</button>';
  }
  EXT.flsave = function (b) {
    var er = $('#fl-err'), out = {}, bad = false; er.textContent = '';
    FGR.forEach(function (g) {
      var ls = ($('#fl-' + g[0]).value || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (g[0] === 'price') ls = ls.map(function (x) { var r = textToRange(x); if (r === null) bad = true; return r; });
      out[g[0]] = ls;
    });
    if (bad) { er.textContent = 'Цена: формат «до 150000», «150000-350000» или «от 700000».'; return; }
    lock(b); call('adm_filtSave', out).then(function (r) { unlock(b); A.shop.filters = r.filters; A.shop.colors = r.filters.colors; toast('✅ Списки фильтра сохранены'); }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  };
  /* --- тексты --- */
  function faqParse(t) {
    return String(t || '').split(/\n\s*\n/).map(function (b) { var l = b.trim().split('\n'); if (!l[0]) return null; return { q: l[0].replace(/^[❓\s]+/, ''), a: l.slice(1).join('\n').trim() }; }).filter(Boolean);
  }
  function faqText(arr) { return arr.filter(function (x) { return x.q.trim(); }).map(function (x) { return '❓ ' + x.q.trim() + '\n' + x.a.trim(); }).join('\n\n'); }
  function faqSync() { if (!A.tx) return; root.querySelectorAll('[data-fq]').forEach(function (e) { A.tx.faqArr[+e.getAttribute('data-fq')].q = e.value; }); root.querySelectorAll('[data-fa]').forEach(function (e) { A.tx.faqArr[+e.getAttribute('data-fa')].a = e.value; }); }
  function faqDraw() {
    var el = $('#tx-faq'); if (!el) return;
    el.innerHTML = A.tx.faqArr.map(function (x, i) { return '<div class="box"><input data-fq="' + i + '" maxlength="140" placeholder="Вопрос" value="' + esc(x.q) + '"><textarea data-fa="' + i + '" placeholder="Ответ">' + esc(x.a) + '</textarea><button class="chip" data-a="faqdel" data-i="' + i + '">🗑 Удалить вопрос</button></div>'; }).join('') || '<p class="muted">Вопросов пока нет.</p>';
  }
  function drawTexts() {
    $('.adm-main').innerHTML = '<h2>📝 Тексты витрины и памятки</h2><div id="tx-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_texts').then(function (r) {
      A.tx = { faqArr: faqParse(r.faq) }; var el = $('#tx-body'); if (!el) return;
      el.innerHTML = '<h3>❓ Частые вопросы (FAQ)</h3><div id="tx-faq"></div><button class="chip" data-a="faqadd">➕ Добавить вопрос</button>' +
        '<h3>🚚 Доставка и оплата</h3><textarea id="tx-del" style="min-height:160px">' + esc(r.delivery) + '</textarea>' +
        '<h3>💡 Памятка по уходу за мебелью</h3><textarea id="tx-care" style="min-height:160px">' + esc(r.care) + '</textarea>' +
        '<h3>⚙️ Показ на витрине</h3><label class="chk"><input type="checkbox" id="tx-book"' + (r.booking_on ? ' checked' : '') + '> 📅 Показывать карточку «Забронировать дату в Онлайн-записях» (на главной и в «☰ Ещё»; по умолчанию выключено)</label>' +
        '<label class="chk"><input type="checkbox" id="tx-morn"' + (r.morning_on ? ' checked' : '') + '> ☀️ Утреннее напоминание в Телеграм о замерах и установках на сегодня</label>' +
        '<div id="tx-err" class="adm-err"></div><button class="btn pri" data-a="txsave">💾 Сохранить тексты</button>';
      faqDraw();
    }).catch(function (x) { var el = $('#tx-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  EXT.faqadd = function () { faqSync(); A.tx.faqArr.push({ q: '', a: '' }); faqDraw(); };
  EXT.faqdel = function (t) { faqSync(); A.tx.faqArr.splice(+t.getAttribute('data-i'), 1); faqDraw(); };
  EXT.txsave = function (b) {
    faqSync(); var er = $('#tx-err'); er.textContent = ''; lock(b);
    call('adm_textsSave', { faq: faqText(A.tx.faqArr), delivery: $('#tx-del').value, care: $('#tx-care').value, booking_on: $('#tx-book').checked, morning_on: $('#tx-morn').checked }).then(function (r) {
      unlock(b); if (S.shop && S.shop.settings) { S.shop.settings.faq = r.faq; S.shop.settings.delivery = r.delivery; S.shop.settings.care = r.care; S.shop.settings.booking_on = !!r.booking_on; } toast('✅ Тексты сохранены');
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  };
  /* --- сделки и бухгалтерия --- */
  var DST = [['maybe', '🤔 Возможный заказ'], ['pre', '📝 Предзаказ (Замер/Проект)'], ['work', '🛠️ В работе (Аванс внесён)'], ['sold', '✅ Продано (Оплачено)']];
  var DSN = {}; DST.forEach(function (x) { DSN[x[0]] = x[1]; });
  function mny(n) { return H.money(n) + ' ₸'; }
  function drawDeals() {
    $('.adm-main').innerHTML = '<h2>💰 Бухгалтерия и Касса</h2><div id="dl-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_deals').then(function (r) { A.dl = r; A.dlPer = A.dlPer || 'month'; A.dlSt = A.dlSt || 'all'; dlBody(); }).catch(function (x) { var el = $('#dl-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function dlBody() {
    var r = A.dl, el = $('#dl-body'); if (!r || !el) return; var sm = r.summary[A.dlPer] || r.summary.month;
    var cnt = { all: r.deals.length }; DST.forEach(function (x) { cnt[x[0]] = r.deals.filter(function (d) { return d.status === x[0]; }).length; });
    var list = r.deals.filter(function (d) { return A.dlSt === 'all' || d.status === A.dlSt; });
    el.innerHTML = '<div class="chips">' + Object.keys(r.names).map(function (k) { return '<button class="chip' + (A.dlPer === k ? ' on' : '') + '" data-a="dlper" data-p="' + k + '">' + esc(r.names[k]) + '</button>'; }).join('') + '</div>' +
      '<div class="box stg"><div><b>' + mny(sm.revenue) + '</b>💵 выручка (продано)</div><div><b>' + mny(sm.advances) + '</b>🛠 авансы в работе</div><div><b>' + mny(sm.due) + '</b>⏳ ожидаемые доплаты</div><div><b>' + mny(sm.expenses) + '</b>➖ общие расходы</div></div>' +
      '<div class="box"><b>Чистая прибыль: ' + mny(sm.profit) + '</b><br><span class="muted">Выручка − себестоимость проданного (' + mny(sm.soldCost) + ') − общие расходы. Продано сделок: ' + sm.sold + '.</span></div>' +
      '<div class="adm-row"><button class="btn pri" data-a="dlnew">➕ Сделка</button><button class="btn" data-a="dlexp">➖ Расход студии</button><button class="btn" data-a="dlinbox">📥 Заявки → в сделки</button></div>' +
      '<div class="chips">' + [['all', 'Все']].concat(DST).map(function (x) { return '<button class="chip' + (A.dlSt === x[0] ? ' on' : '') + '" data-a="dlst" data-p="' + x[0] + '">' + esc(x[1]) + ' · ' + cnt[x[0]] + '</button>'; }).join('') + '</div>' +
      (list.length ? list.map(dealCard).join('') : '<p class="muted">В этом разделе сделок пока нет.</p>') +
      '<h3>➖ Расходы студии</h3>' + (r.expenses.length ? r.expenses.slice(0, 40).map(function (x) { return '<div class="box adm-st"><span class="adm-sn">' + esc(String(x.created).slice(0, 10)) + ' · ' + esc(x.item) + '</span><b>' + mny(x.total) + '</b> <button class="chip" data-a="dldel" data-id="' + esc(x.id) + '" aria-label="Удалить расход">🗑</button></div>'; }).join('') : '<p class="muted">Расходов пока нет.</p>');
  }
  function dealCard(d) {
    var due = Math.max(0, d.total - d.paid);
    return '<div class="box deal"><b>' + esc(d.client || ('+' + d.phone)) + '</b>' + (d.phone ? ' · <span class="muted">+' + esc(d.phone) + '</span>' : '') + '<div>' + esc(d.item || '—') + '</div>' +
      '<div class="muted">Сумма: <b>' + mny(d.total) + '</b> · аванс: ' + mny(d.paid) + ' · остаток: <b>' + mny(due) + '</b>' + (d.cost ? ' · расход: ' + mny(d.cost) : '') + '</div>' +
      (d.measure || d.install ? '<div class="muted">' + (d.measure ? '📐 замер: ' + esc(d.measure) : '') + (d.measure && d.install ? ' · ' : '') + (d.install ? '🛠 установка: ' + esc(d.install) : '') + '</div>' : '') +
      '<div class="chips wrap">' + DST.map(function (x) { return '<button class="chip' + (d.status === x[0] ? ' on' : '') + '" data-a="dlstat" data-id="' + esc(d.id) + '" data-p="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="adm-row"><button class="chip" data-a="dledit" data-id="' + esc(d.id) + '">✏️ Изменить</button><button class="chip" data-a="dlwa" data-id="' + esc(d.id) + '">📲 Отправить расчёт в WhatsApp</button><button class="chip" data-a="dldel" data-id="' + esc(d.id) + '">🗑</button></div></div>';
  }
  function dealById(id) { return (A.dl.deals || []).filter(function (d) { return d.id === id; })[0]; }
  EXT.dlper = function (t) { A.dlPer = t.getAttribute('data-p'); dlBody(); };
  EXT.dlst = function (t) { A.dlSt = t.getAttribute('data-p'); dlBody(); };
  function dlPayload(d, over) { return Object.assign({ id: d.id, kind: 'deal', status: d.status, client: d.client, phone: d.phone, item: d.item, total: d.total, paid: d.paid, cost: d.cost, measure: d.measure, install: d.install, note: d.note, src: d.src }, over || {}); }
  function dlStore(r) { var i = -1; A.dl.deals.forEach(function (x, k) { if (x.id === r.deal.id) i = k; }); if (i >= 0) A.dl.deals[i] = r.deal; else A.dl.deals.unshift(r.deal); A.dl.summary = r.summary; }
  EXT.dlstat = function (t) {
    var d = dealById(t.getAttribute('data-id')), st = t.getAttribute('data-p'); if (!d || d.status === st) return;
    if (st === 'sold' && d.total > d.paid && !confirm('Сделка закрывается как «Оплачено», но остаток ' + mny(d.total - d.paid) + ' ещё не внесён. Продолжить? (Выручка засчитается по полной сумме.)')) return;
    call('adm_dealSave', dlPayload(d, { status: st, paid: st === 'sold' && d.paid < d.total ? d.total : d.paid })).then(function (r) { dlStore(r); dlBody(); toast('Статус: ' + DSN[st]); }).catch(function (x) { toast(msg(x)); });
  };
  function dealForm(d) {
    d = d || { status: 'maybe', client: '', phone: '', item: '', total: 0, paid: 0, cost: 0, measure: '', install: '', note: '' };
    modal('<h2>' + (d.id ? '✏️ Сделка ' + esc(d.id) : '➕ Новая сделка') + '</h2><label>Статус воронки</label><select id="dl-st">' + DST.map(function (x) { return '<option value="' + x[0] + '"' + (d.status === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>' +
      '<label>Клиент</label><input id="dl-client" maxlength="60" value="' + esc(d.client) + '"><label>Телефон</label><input id="dl-phone" type="tel" placeholder="+7 777 123 45 67" value="' + esc(d.phone ? '+' + d.phone : '') + '">' +
      '<label>Изделие / описание</label><textarea id="dl-item" maxlength="200">' + esc(d.item) + '</textarea>' +
      '<div class="adm-two"><div><label>Общая сумма, ₸</label><input id="dl-total" type="number" inputmode="numeric" min="0" value="' + (d.total || '') + '"></div><div><label>Внесено аванса, ₸</label><input id="dl-paid" type="number" inputmode="numeric" min="0" value="' + (d.paid || '') + '"></div></div>' +
      '<div class="box"><b>Остаток к доплате: <span id="dl-due">' + mny(Math.max(0, d.total - d.paid)) + '</span></b></div>' +
      '<label>Себестоимость / расходы по заказу, ₸</label><input id="dl-cost" type="number" inputmode="numeric" min="0" value="' + (d.cost || '') + '">' +
      '<div class="adm-two"><div><label>Дата и время замера</label><input id="dl-measure" type="datetime-local" value="' + esc(String(d.measure || '').replace(' ', 'T')) + '"></div><div><label>Дата установки</label><input id="dl-install" type="date" value="' + esc(d.install || '') + '"></div></div>' +
      '<label>Заметка</label><textarea id="dl-note" maxlength="400">' + esc(d.note || '') + '</textarea>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="dlsave" data-id="' + esc(d.id || '') + '">💾 Сохранить</button><button class="btn" data-a="mclose">Закрыть</button>');
  }
  EXT.dlnew = function () { dealForm(null); };
  EXT.dledit = function (t) { var d = dealById(t.getAttribute('data-id')); if (d) dealForm(d); };
  EXT.dlsave = function (b) {
    var id = b.getAttribute('data-id'), old = id ? dealById(id) : null, er = $('#ed-err'); er.textContent = ''; lock(b);
    call('adm_dealSave', { id: id || undefined, kind: 'deal', status: $('#dl-st').value, client: $('#dl-client').value, phone: $('#dl-phone').value, item: $('#dl-item').value, total: $('#dl-total').value, paid: $('#dl-paid').value, cost: $('#dl-cost').value, measure: $('#dl-measure').value, install: $('#dl-install').value, note: $('#dl-note').value, src: old ? old.src : '' })
      .then(function (r) { dlStore(r); closeModal(); dlBody(); toast('✅ Сделка сохранена'); }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  };
  EXT.dldel = function (t) {
    var id = t.getAttribute('data-id'); 
    call('adm_dealDel', { id: id }).then(function (r) { A.dl.deals = A.dl.deals.filter(function (x) { return x.id !== id; }); A.dl.expenses = A.dl.expenses.filter(function (x) { return x.id !== id; }); A.dl.summary = r.summary; dlBody(); toast('Удалено'); }).catch(function (x) { toast(msg(x)); });
  };
  EXT.dlexp = function () {
    modal('<h2>➖ Расход студии</h2><p class="muted">Общие траты: аренда, реклама, образцы, бензин и т. п.</p><div class="chips wrap">' + ['Аренда', 'Реклама', 'Образцы', 'Бензин'].map(function (x) { return '<button class="chip" data-a="dlexpq" data-p="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
      '<label>На что потрачено</label><input id="ex-t" maxlength="80"><label>Сумма, ₸</label><input id="ex-n" type="number" inputmode="numeric" min="1"><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="dlexpsave">💾 Записать расход</button><button class="btn" data-a="mclose">Закрыть</button>');
  };
  EXT.dlexpq = function (t) { $('#ex-t').value = t.getAttribute('data-p'); };
  EXT.dlexpsave = function (b) {
    var er = $('#ed-err'); er.textContent = ''; lock(b);
    call('adm_dealSave', { kind: 'expense', item: $('#ex-t').value, total: $('#ex-n').value }).then(function (r) { A.dl.expenses.unshift(r.deal); A.dl.summary = r.summary; closeModal(); dlBody(); toast('✅ Расход записан'); }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  };
  EXT.dlinbox = function () {
    modal('<h2>📥 Заявки → в сделки</h2><div id="ib-body"><p class="muted">⏳ Загружаю…</p></div><button class="btn" data-a="mclose">Закрыть</button>');
    call('adm_inbox').then(function (r) {
      var el = $('#ib-body'); if (!el) return; A.ib = r.items;
      el.innerHTML = r.items.length ? r.items.map(function (x, i) { return '<div class="box"><b>' + (x.kind === 'o' ? '🧾 Заказ ' : '📐 Расчёт ') + esc(x.id) + '</b> · ' + esc(x.client) + (x.phone ? ' · +' + esc(x.phone) : '') + '<div class="muted">' + esc(x.item || '') + '</div><button class="chip" data-a="dlinadd" data-i="' + i + '">➕ В сделки</button></div>'; }).join('') : '<p class="muted">Новых заявок, которых ещё нет в сделках, нет.</p>';
    }).catch(function (x) { var el = $('#ib-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  };
  EXT.dlinadd = function (t) {
    var x = A.ib[+t.getAttribute('data-i')]; lock(t);
    call('adm_inboxAdd', { kind: x.kind, id: x.id }).then(function () { t.textContent = '✅ Добавлено'; return call('adm_deals').then(function (r) { A.dl = r; dlBody(); }); }).catch(function (e) { unlock(t); toast(msg(e)); });
  };
  EXT.dlwa = function (t) {
    var d = dealById(t.getAttribute('data-id')); if (!d) return; var due = Math.max(0, d.total - d.paid);
    var txt = '🪑 *DOMUS • Мебельная студия*\n📋 Расчёт по заказу' + (d.client ? ' — ' + d.client : '') + '\n\n' + (d.item ? '🔹 Изделие: ' + d.item + '\n' : '') + '💰 Общая сумма: *' + mny(d.total) + '*\n✅ Внесён аванс: ' + mny(d.paid) + '\n📌 Остаток к доплате: *' + mny(due) + '*' +
      (d.measure ? '\n📐 Замер: ' + d.measure : '') + (d.install ? '\n🛠 Установка: ' + d.install : '') + '\n\nСпасибо, что выбрали DOMUS! Если есть вопросы — просто ответьте на это сообщение.';
    window.open('https://wa.me/' + (d.phone || '') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  };
  EXT.asreset2 = function (t) {
     lock(t);
    call('adm_statsReset').then(function () { toast('🧪 Тестовые визиты сброшены в 0'); drawAStats(); }).catch(function (x) { unlock(t); toast(msg(x)); });
  };
  /* --- теги изделия в карточке товара (4 мебельных параметра) --- */
  var TGR = [['facade', '🪵 Материал фасадов'], ['hardware', '🔩 Фурнитура'], ['style', '🏠 Стиль интерьера'], ['shape', '📐 Конструкция / форма']];
  function tagsHTML() { return TGR.map(function (g) { return (((A.shop.filters || {})[g[0]] || []).length ? '<label>' + g[1] + '</label><div class="chips wrap" id="ed-tg-' + g[0] + '"></div>' : ''); }).join(''); }
  function tagsDraw() {
    var e = A.ed; TGR.forEach(function (g) { var el = $('#ed-tg-' + g[0]); if (!el) return; var all = ((A.shop.filters || {})[g[0]] || []).slice(); (e[g[0]] || []).forEach(function (c) { if (all.indexOf(c) < 0) all.push(c); });
      el.innerHTML = all.map(function (c) { return '<button class="chip' + (e[g[0]].indexOf(c) >= 0 ? ' on' : '') + '" data-a="tg" data-g="' + g[0] + '" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join(''); });
  }
  EXT.tg = function (t) { var g = t.getAttribute('data-g'), c = t.getAttribute('data-c'), l = A.ed[g], i = l.indexOf(c); if (i >= 0) l.splice(i, 1); else l.push(c); tagsDraw(); };
  /* --- игра: шансы на 100 игр, попытки --- */
  var ODDP = [['1,3,5', '1 / 3 / 5'], ['3,6,9', '3 / 6 / 9']];
  EXT.agpre = function (t) { var v = t.getAttribute('data-p').split(','); $('#ag-j').value = v[0]; $('#ag-m').value = v[1]; $('#ag-l').value = v[2]; agOddSum(); };
  function agOddSum() { var s = (+$('#ag-j').value || 0) + (+$('#ag-m').value || 0) + (+$('#ag-l').value || 0), el = $('#ag-sum'); if (el) el.textContent = 'Всего призов на 100 игр: ' + s + (s > 100 ? ' — не больше 100!' : '') + '. Без приза: ' + Math.max(0, 100 - s) + '.'; }
  EXT.afilters = function () { setDrawer(false); A.view = 'afilters'; draw(); };
  EXT.atexts = function () { setDrawer(false); A.view = 'atexts'; draw(); };
  EXT.staffgo = function () { closeModal(); if (root) { root.remove(); root = null; } var sc = window.DOMUSSTAFF; if (sc) return sc.open(); var s = document.createElement('script'); s.src = 'staff.js?v=' + H.VER; s.onload = function () { if (window.DOMUSSTAFF) window.DOMUSSTAFF.open(); }; document.head.appendChild(s); };
  EXT.adeals = function () { setDrawer(false); A.view = 'adeals'; draw(); };

  /* =================== v1.0.2: Сделки (воронка), Сотрудники и роли, Цены конструктора =================== */
  var LIGHTS = { red: '🔴 Свободно / ждёт', yellow: '🟡 В работе', green: '🟢 Сдано' };
  function dur(ms) {
    if (!(ms > 0)) return '—'; var m = Math.round(ms / 60000); if (m < 1) return 'меньше минуты';
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); m = m % 60;
    return (d ? d + ' д ' : '') + (h ? h + ' ч ' : '') + (m && !d ? m + ' мин' : '').replace(/ $/, '');
  }
  function jobTimes(j) {
    var st = A.jb ? A.jb.stages : {}, out = '';
    (A.jb.chain || ['measure', 'design', 'install']).forEach(function (k) {
      var l = j.log[k]; if (!l) return;
      out += '<div class="muted">' + esc(st[k] || k) + ': ' + (l.take ? '⏱ отклик 🔴→🟡 ' + dur(l.take - l.pool) : '⏳ ждёт с ' + dur((A.jb ? A.jb.now : Date.now()) - l.pool)) + (l.done ? ' · выполнение 🟡→🟢 ' + dur(l.done - l.take) : '') + (l.byName ? ' · ' + esc(l.byName) : '') + '</div>';
    });
    return out + (j.totalMs ? '<div><b>Общее время заказа: ' + dur(j.totalMs) + '</b></div>' : '');
  }
  function jobPlates(j) {
    return (j.ret && j.ret.stage === j.stage ? '<div class="plate warn">⚠️ Возврат / Переделка' + (j.ret.type === 'defect' ? '' : ' (изменение от заказчика)') + ': ' + esc(j.ret.comment) + '</div>' : '') + (j.fixed && j.fixNote ? '<div class="plate ok">' + esc(j.fixNote) + '</div>' : '');
  }
  function jobCard(j) {
    var stn = (A.jb.stages || {})[j.stage] || j.stage, ow = A.jb.ownerWorks, okSt = ['workshop', 'install', 'prepay', 'final', 'done'].indexOf(j.stage) < 0, fixMine = j.owner === 'owner' && j.ret && j.ret.type === 'defect' && j.ret.stage === j.stage, p = j.pay;
    return '<div class="box deal"><b>' + (j.st === 'red' ? '🔴' : j.st === 'yellow' ? '🟡' : '🟢') + ' ' + esc(j.id) + ' · ' + esc(j.client || '—') + '</b>' + (j.phone ? ' · <a href="https://wa.me/' + esc(j.phone) + '" target="_blank" rel="noopener">+' + esc(j.phone) + '</a>' : '') +
      '<div>' + esc(stn) + ' — ' + esc(j.stage === 'workshop' && j.st === 'red' ? '🔴 Свободно / ждёт распила' : (j.stage === 'prepay' && j.st === 'red' ? '🔴 Ждёт предоплаты / задатка' : j.stage === 'final' && j.st === 'red' ? '🔴 Ждёт окончательного расчёта' : (LIGHTS[j.st] || ''))) + (j.ownerName ? ' · ' + esc(j.ownerName) : '') + '</div>' + jobPlates(j) + '<div class="muted pre">' + esc(String(j.summary || '').slice(0, 240)) + '</div>' +
      (p && (p.total || p.paid) && j.stage !== 'done' ? '<div class="muted">💰 Сумма ' + mny(p.total) + ' · внесено ' + mny(p.paid) + ' · остаток ' + mny(p.due) + (j.paid100 ? ' · оплачено 100%' : '') + '</div>' : '') + jobTimes(j) +
      '<div class="adm-row">' + (A.jb.chain || ['measure', 'design', 'install']).filter(function (k) { return j.log[k] && j.log[k].done && j.log[k].by !== 'auto' && k !== 'prepay' && k !== 'final'; }).map(function (k) { return '<button class="chip" data-a="jbfile" data-id="' + esc(j.id) + '" data-p="' + k + '">📷 ' + esc((A.jb.stages[k] || k).replace(/^\S+\s/, '')) + '</button>'; }).join('') + '</div>' +
      (ow && j.st === 'red' && okSt ? '<button class="btn pri" data-a="owtake" data-id="' + esc(j.id) + '">✋ Взять в работу самой</button>' : '') +
      (ow && fixMine ? '<label>Что исправлено (по желанию)<input id="owfx-' + esc(j.id) + '" maxlength="200"></label><button class="btn wa" data-a="owfixed" data-id="' + esc(j.id) + '">✅ Исправлено — вернуть в работу</button>' : '') +
      (ow && j.owner === 'owner' && j.st === 'yellow' && !fixMine ? '<label>Фото объекта / результата<input type="file" accept="image/*" data-a="owphoto" data-id="' + esc(j.id) + '"></label><div id="owp-' + esc(j.id) + '"></div><label>Размеры<input id="owd-' + esc(j.id) + '" maxlength="200" placeholder="например: 2400 × 600 × 2200"></label><label>Заметки<input id="own-' + esc(j.id) + '" maxlength="200"></label><button class="btn wa" data-a="owdone" data-id="' + esc(j.id) + '">✅ Выполнено: Хозяйка</button>' : '') +
      (j.stage !== 'done' || j.st === 'green' ? '<button class="btn ret" data-a="owret" data-id="' + esc(j.id) + '">↩️ Вернуть / Доработка</button>' : '') + '</div>';
  }
  function drawJobs() {
    $('.adm-main').innerHTML = '<h2>📋 Сделки (Воронка заказов)</h2><p class="muted">Замер → Дизайн → 💳 Предоплата → 🏭 Цех → Сборка/Монтаж → 💰 Расчёт → Сдано. 🔴 свободно · 🟡 в работе · 🟢 сдано. Суммы и касса — в разделе «💰 Бухгалтерия и Касса».</p><div class="adm-row"><button class="btn pri" data-a="jbnew">➕ Заявка на замер</button></div><div id="jb-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_jobs').then(function (r) { A.jb = r; jobsBody(); }).catch(function (x) { var el = $('#jb-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function jobsBody() {
    var el = $('#jb-body'); if (!el || !A.jb) return; var f = A.jbF || 'all', all = A.jb.jobs, c = { red: 0, yellow: 0, green: 0 }; all.forEach(function (j) { c[j.st]++; });
    var fs = A.jbS || 'all', list = all.filter(function (j) { return (f === 'all' || j.st === f) && (fs === 'all' || j.stage === fs); });
    el.innerHTML = '<div class="chips">' + [['all', 'Все · ' + all.length], ['red', '🔴 ' + c.red], ['yellow', '🟡 ' + c.yellow], ['green', '🟢 ' + c.green]].map(function (x) { return '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-a="jbf" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="chips wrap">' + [['all', 'Все этапы']].concat((A.jb.chain || []).map(function (k) { return [k, A.jb.stages[k] || k]; })).map(function (x) { return '<button class="chip' + (fs === x[0] ? ' on' : '') + '" data-a="jbs" data-p="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' + (list.length ? list.map(jobCard).join('') : '<p class="muted">Заказов пока нет.</p>');
  }
  EXT.ajobs = function () { setDrawer(false); A.view = 'ajobs'; draw(); };
  EXT.jbs = function (t) { A.jbS = t.getAttribute('data-p'); jobsBody(); };
  EXT.jbf = function (t) { A.jbF = t.getAttribute('data-p'); jobsBody(); };
  EXT.jbnew = function () {
    modal('<h2>➕ Заявка на выездной замер</h2><label>Клиент</label><input id="jn-c" maxlength="60"><label>Телефон</label><input id="jn-p" type="tel" placeholder="+7 777 123 45 67"><label>Что нужно (адрес, изделие)</label><textarea id="jn-s" maxlength="400"></textarea><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="jbnewsave">💾 Создать</button><button class="btn" data-a="mclose">Закрыть</button>');
  };
  EXT.jbnewsave = function (b) {
    lock(b); call('adm_jobNew', { client: $('#jn-c').value, phone: $('#jn-p').value, summary: $('#jn-s').value }).then(function () { closeModal(); toast('✅ Заявка попала в пул замерщиков 🔴'); drawJobs(); }).catch(function (x) { unlock(b); $('#ed-err').textContent = msg(x); });
  };
  EXT.jbfile = function (t) {
    call('staff_jobFile', { id: t.getAttribute('data-id'), stage: t.getAttribute('data-p') }).then(function (r) { modal(r.pic ? '<img src="' + esc(r.pic) + '" alt="Фото этапа" style="max-width:100%;border-radius:12px"><button class="btn" data-a="mclose" style="margin-top:8px">Закрыть</button>' : '<p>Фото не найдено.</p><button class="btn" data-a="mclose">Закрыть</button>'); }).catch(function (x) { toast(msg(x)); });
  };
  /* --- сотрудники и роли --- */
  function drawStaff() {
    $('.adm-main').innerHTML = '<h2>👥 Сотрудники и должности</h2><div id="sf-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_staff').then(function (r) { A.sf = r; staffBody(); }).catch(function (x) { var el = $('#sf-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  var BASE_ROLES = ['buh', 'measure', 'design', 'workshop', 'install'];
  var TRUST = [['none','Без запоминания'],['12h','12 часов'],['week','Неделя (7 дней)'],['month','Месяц (30 дней)']];
  function trustName(k) { var r = TRUST.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : k; }
  function trustSel(id, v) { return '<select id="' + id + '">' + TRUST.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; }
  function stageTitle(k) { var s = A.sf.stages.filter(function (x) { return x.key === k; })[0]; return s ? s.title : k; }
  function staffBody() {
    var r = A.sf, el = $('#sf-body'); if (!el || !r) return;
    var oop = A.acc && A.acc['owner'];
    el.innerHTML = '<div class="acc' + (oop ? ' open' : '') + '" data-acc="owner"><button class="acc-h" data-a="acc" data-id="owner" aria-expanded="' + (oop ? 'true' : 'false') + '"><span class="acc-l"><b>👑 Мой авто-вход (Хозяйка) • ' + esc(trustName(r.ownerTrust)) + '</b></span><span class="acc-r"><span class="acc-ar">' + (oop ? '▲' : '▼') + '</span></span></button><div class="acc-b"><div class="acc-in"><label>Разрешённый срок авто-входа на устройстве</label>' + trustSel('ot-sel', r.ownerTrust) + '<button class="btn" data-a="otsave">💾 Сохранить мой срок</button><p class="muted">После правильного пароля устройство запоминается на выбранный срок (по умолчанию 30 дней). «✕ Закрыть» только сворачивает админку, выйти полностью — «🚪 Выйти» в меню. При «Без запоминания» пароль спрашивается при каждом открытии.</p>' +
      '<label class="ctor-cons"><input type="checkbox" id="ow-on"' + (r.ownerWorks ? ' checked' : '') + ' data-a="owon"><span>📐 Я тоже выполняю этапы (Замер / Дизайн / Контроль)</span></label><p class="muted">Включено — в «📋 Сделки» у заявок появится «Взять в работу самой»; этап закрывается от имени «Хозяйка» и не попадает в отчёты сотрудников.</p></div></div></div>' +
      '<div class="adm-row"><button class="btn pri" data-a="sfnew">➕ Добавить сотрудника</button><button class="btn" data-a="sfresetall">🔒 Сбросить все устройства команды</button></div>' +
      (r.staff.length ? r.staff.map(function (s) {
        var c = s.cnt || { r: 0, y: 0, g: 0 }, id = 's:' + s.id, op = A.acc && A.acc[id];
        return '<div class="acc' + (op ? ' open' : '') + '" data-acc="' + esc(id) + '"><button class="acc-h" data-a="acc" data-id="' + esc(id) + '" aria-expanded="' + (op ? 'true' : 'false') + '"><span class="acc-l"><b>' + esc(s.name) + '</b><span class="muted">' + esc(s.roleTitle) + (s.fired ? ' · ⛔ уволен' : '') + ' · ' + (s.agreed ? '✅ соглашение' : '⏳ без соглашения') + '</span></span><span class="acc-r"><span class="cn r" title="Свободных заказов этапа"><i></i>' + c.r + '</span><span class="cn y" title="Сейчас в работе"><i></i>' + c.y + '</span><span class="cn g" title="Сдано за месяц"><i></i>' + c.g + '</span><span class="acc-ar">' + (op ? '▲' : '▼') + '</span></span></button>' +
          '<div class="acc-b"><div class="acc-in"><div class="muted">' + (s.phone ? 'WhatsApp / Telegram: +' + esc(s.phone) : 'телефон не указан') + (s.tg ? ' · TG ID ' + esc(s.tg) : '') + ' · авто-вход: ' + esc(trustName(s.trust)) + '</div>' +
          '<div>' + (s.agreed ? '✅ Соглашение подписано: ' + esc(fmtRu(s.agreed)) : '⏳ Соглашение ещё не подписано') + (s.hasPin ? '' : ' · ПИН не задан') + (s.fired ? ' · <b>⛔ доступ отключён</b>' : (s.active ? '' : ' · <i>отключён</i>')) + '</div>' +
          '<div class="adm-row"><button class="chip" data-a="sfcard" data-id="' + esc(s.id) + '">📊 Отчёт</button><button class="chip" data-a="sfedit" data-id="' + esc(s.id) + '">✏️ Изменить</button><button class="chip" data-a="sftg" data-id="' + esc(s.id) + '">📨 Проверить Telegram</button></div>' +
          '<div class="adm-row">' + (s.fired ? '<button class="chip" data-a="sfunfire" data-id="' + esc(s.id) + '">↩️ Вернуть доступ</button>' : '<button class="chip" data-a="sfpin" data-id="' + esc(s.id) + '">🔄 Сменить ПИН-код и забыть устройства</button><button class="chip" data-a="sfreset" data-id="' + esc(s.id) + '">🔒 Сбросить устройства</button><button class="chip" data-a="sffire" data-id="' + esc(s.id) + '">⛔ Отключить доступ (уволен)</button>') + '<button class="chip" data-a="sfdel" data-id="' + esc(s.id) + '">🗑 Удалить</button></div></div></div></div>';
      }).join('') : '<p class="muted">Сотрудников пока нет.</p>') +
      '<h3>🎭 Должности и права</h3><p class="muted">Управление ценами, настройками сайта и паролями команды — только у Хозяйки, ни одной должности оно не выдаётся.</p>' +
      r.roles.map(function (x) {
        var custom = BASE_ROLES.indexOf(x.key) < 0, id = 'r:' + x.key, op = A.acc && A.acc[id];
        return '<div class="acc' + (op ? ' open' : '') + '" data-acc="' + esc(id) + '"><button class="acc-h" data-a="acc" data-id="' + esc(id) + '" aria-expanded="' + (op ? 'true' : 'false') + '"><span class="acc-l"><b>' + esc(x.title) + '</b><span class="muted">' + (+x.money ? '💰 касса' : '') + (+x.money && x.stages.length ? ' · ' : '') + (x.stages.length ? '📋 этапов: ' + x.stages.length : (+x.money ? '' : 'без прав')) + '</span></span><span class="acc-r"><span class="acc-ar">' + (op ? '▲' : '▼') + '</span></span></button><div class="acc-b"><div class="acc-in"><div class="muted">' + (+x.money ? '💰 Бухгалтерия и Касса' : '') + (+x.money && x.stages.length ? ' · ' : '') + (x.stages.length ? '📋 Этапы: ' + x.stages.map(function (k) { return esc(stageTitle(k)); }).join(', ') : (+x.money ? '' : 'без прав')) + '</div><div class="adm-row"><button class="chip" data-a="rledit" data-id="' + esc(x.key) + '">✏️ Изменить</button>' + (custom ? '<button class="chip" data-a="rldel" data-id="' + esc(x.key) + '">🗑️ Удалить должность</button>' : '') + '</div></div></div></div>';
      }).join('') + '<button class="btn" data-a="rlnew">➕ Новая должность</button>' +
      '<h3>🔗 Этапы сделок</h3><p class="muted">Цепочка: ' + r.stages.map(function (x) { return esc(x.title); }).join(' → ') + ' → 🏁 Сдано. У каждого этапа свой светофор 🔴→🟡→🟢 и хронометраж.</p>' +
      r.stages.filter(function (x) { return x.custom; }).map(function (x) { return '<div class="box">' + esc(x.title) + ' <button class="chip" data-a="stgdel" data-id="' + esc(x.key) + '">🗑 Удалить этап</button></div>'; }).join('') +
      '<div class="box"><b>➕ Добавить свой этап сделки</b><input id="stg-t" maxlength="30" placeholder="Например: Снабжение, Доставка, Контроль качества"><label>Поставить после этапа</label><select id="stg-a">' + r.stages.map(function (x, i) { return '<option value="' + esc(x.key) + '"' + (i === r.stages.length - 1 ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select><div id="stg-err" class="adm-err"></div><button class="btn pri" data-a="stgsave">💾 Сохранить этап</button></div>' +
      '<h3>🔒 Соглашение о конфиденциальности для команды</h3><p class="muted">Показывается сотруднику при первом входе (отдельно от клиентской Политики ПД).</p><textarea id="nda-t" rows="10" maxlength="4000">' + esc(r.nda) + '</textarea><div class="adm-row"><button class="btn pri" data-a="ndasave">💾 Сохранить текст</button><button class="btn" data-a="ndadef">↩️ Стандартный текст</button></div>';
  }
  function fmtRu(s) { var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(String(s)); return m ? m[3] + '.' + m[2] + '.' + m[1] + ' ' + m[4] : String(s); }
  EXT.astaff = function () { setDrawer(false); A.view = 'astaff'; draw(); };
  function sfForm(s) {
    s = s || { name: '', phone: '', tg: '', role: A.sf.roles[1].key, active: true, trust: '12h' };
    modal('<h2>' + (s.id ? '✏️ ' + esc(s.name) : '➕ Новый сотрудник') + '</h2><label>Имя</label><input id="sf-n" maxlength="60" value="' + esc(s.name) + '"><label>Телефон (WhatsApp / Telegram)</label><input id="sf-p" type="tel" placeholder="+7 777 123 45 67" value="' + esc(s.phone ? '+' + s.phone : '') + '">' +
      '<label>Telegram ID (число, по желанию — адресные уведомления)</label><input id="sf-t" inputmode="numeric" maxlength="20" value="' + esc(s.tg || '') + '"><label>Должность</label><select id="sf-r">' + A.sf.roles.map(function (x) { return '<option value="' + esc(x.key) + '"' + (s.role === x.key ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select>' +
      '<label>Разрешённый срок авто-входа на устройстве</label>' + trustSel('sf-tr', s.trust || '12h') +
      '<label>' + (s.id ? 'Новый ПИН-код / пароль (оставьте пустым, чтобы не менять)' : 'Личный ПИН-код / пароль (от 6 символов)') + '</label>' + pwField('sf-w', 'ПИН-код сотрудника') + '<label><input type="checkbox" id="sf-a"' + (s.active !== false && !s.fired ? ' checked' : '') + (s.fired ? ' disabled' : '') + '> Доступ включён</label><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="sfsave" data-id="' + esc(s.id || '') + '" data-tr="' + esc(s.trust || '12h') + '">💾 Сохранить</button><button class="btn" data-a="mclose">Закрыть</button>');
  }
    EXT.retry = function () { $('.adm-main').innerHTML = '<p class="muted" style="padding:24px;text-align:center">⏳ Подключаюсь…</p>'; refresh().catch(resumeFail); };
  EXT.relogin = function () { H.ls('adm_sess', null); S.admT = ''; loginUI(); };
  EXT.acc = function (t) { var id = t.getAttribute('data-id'), box = t.closest('.acc'); A.acc = A.acc || {}; A.acc[id] = !A.acc[id]; box.classList.toggle('open', !!A.acc[id]); t.setAttribute('aria-expanded', A.acc[id] ? 'true' : 'false'); var ar = t.querySelector('.acc-ar'); if (ar) ar.textContent = A.acc[id] ? '▲' : '▼'; };
  /* ---------- 🖼️ Склад фото / Заготовки (фото из Telegram-канала без подписи) ---------- */
  function drawBlanks() {
    var el = $('.adm-main'), L = A.bl, n = Object.keys(A.bsel || {}).length;
    if (!L) { el.innerHTML = '<h2>🖼️ Склад фото / Заготовки</h2><p class="muted">⏳ Загружаю…</p>'; call('adm_blanks').then(function (r) { A.bl = r.items; A.blanks = r.count; A.bsel = A.bsel || {}; if (A.view === 'ablanks') draw(); }).catch(function (x) { el.innerHTML = '<h2>🖼️ Склад фото / Заготовки</h2><div class="adm-err">' + esc(msg(x)) + '</div>'; }); return; }
    el.innerHTML = '<h2>🖼️ Склад фото / Заготовки</h2><p class="muted">Сюда попадают фото из Telegram-канала без подписи. На витрину они не выходят. Отметьте снимки одного изделия и нажмите «✨ Собрать в одно изделие». Подпись «Название | Цена | Раздел» создаёт изделие сразу.</p>' +
      (L.length ? '<div class="stk-g">' + L.map(function (x) { return '<div class="stk-i' + (A.bsel[x.id] ? ' on' : '') + '"><label><input type="checkbox" data-a="bsel" data-id="' + esc(x.id) + '"' + (A.bsel[x.id] ? ' checked' : '') + ' aria-label="Выбрать снимок"></label><button class="x" data-a="bdel" data-id="' + esc(x.id) + '" aria-label="Удалить снимок">🗑</button><div class="ph">' + thumb(x, '') + '</div><small>' + esc(fmtD(x.date)) + (x.cap ? ' · ' + esc(x.cap.slice(0, 24)) : '') + '</small></div>'; }).join('') + '</div>' : '<div class="box">Склад пуст. Пришлите фото в канал — они появятся здесь.</div>') +
      (n ? '<div class="stk-bar"><button class="btn pri" data-a="bmake">✨ Собрать в одно изделие (' + n + ')</button><button class="btn danger" data-a="bseldel">🗑 Удалить выбранные</button></div>' : '');
    H.hydrate();
  }
  function fmtD(s) { var m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d:\d\d)/.exec(String(s || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] + ' ' + m[4] : String(s || ''); }
  EXT.ablanks = function () { setDrawer(false); A.view = 'ablanks'; A.bl = null; A.bsel = {}; draw(); };
  EXT.bsel = function (t) { var id = t.getAttribute('data-id'); if (t.checked) A.bsel[id] = 1; else delete A.bsel[id]; var y = window.scrollY; drawBlanks(); };
  EXT.bdel = function (t) { var id = t.getAttribute('data-id'); call('adm_blankDel', { ids: [id] }).then(function (r) { A.bl = A.bl.filter(function (x) { return x.id !== id; }); delete A.bsel[id]; A.blanks = r.count; drawBlanks(); drawDrawer(); }).catch(function (x) { toast(msg(x)); }); };
  EXT.bseldel = function () { var ids = Object.keys(A.bsel); call('adm_blankDel', { ids: ids }).then(function (r) { A.bl = A.bl.filter(function (x) { return !A.bsel[x.id]; }); A.bsel = {}; A.blanks = r.count; drawBlanks(); drawDrawer(); toast('Удалено: ' + r.deleted); }).catch(function (x) { toast(msg(x)); }); };
  EXT.bmake = function () {
    var ids = Object.keys(A.bsel), ph = A.bl.filter(function (x) { return A.bsel[x.id]; }).slice(0, 8), cap = (ph.filter(function (x) { return x.cap; })[0] || {}).cap || '';
    if (!ph.length) return; if (ids.length > 8) toast('В одно изделие войдут первые 8 снимков.');
    setEditor('', true, { photos: ph.map(function (x) { return { t: x.t, f: x.f, pid: '' }; }), ids: ph.map(function (x) { return x.id; }), cap: cap.split('|')[0].trim() });
  };
  EXT.aback = function () { if (A.view === 'floors') { if (A.path.length) { A.path.pop(); return drawFloors(); } return; } var pv = A.pv && A.pv !== A.view ? A.pv : 'floors'; A.view = pv; A.cv = pv; draw(); };
  EXT.otsave = function (b) {
    lock(b); call('adm_ownerTrust', { trust: $('#ot-sel').value }).then(function (r) {
      unlock(b); A.sf.ownerTrust = r.ownerTrust;
      if (r.ownerTrust === 'none') H.ls('adm_sess', null); else ssave(S.admT || A.t, r.expiresAt);   // токен и expiresAt сразу пишем в localStorage
      toast('✅ Срок авто-входа сохранён: ' + trustName(r.ownerTrust));
    }).catch(function (x) { unlock(b); toast(msg(x)); });
  };
  EXT.stgsave = function (b) { lock(b); call('adm_stageSave', { title: $('#stg-t').value, after: $('#stg-a').value }).then(function (r) { unlock(b); A.sf.stages = r.stages; staffBody(); toast('✅ Этап добавлен в цепочку'); }).catch(function (x) { unlock(b); $('#stg-err').textContent = x && x.code === 'dup' ? 'Такой этап уже есть.' : msg(x); }); };
  EXT.stgdel = function (t) { call('adm_stageDel', { id: undefined, key: t.getAttribute('data-id') }).then(function (r) { A.sf.stages = r.stages; A.sf.roles = r.roles; staffBody(); toast('Этап удалён'); }).catch(function (x) { toast(x && x.code === 'stage_used' ? 'В этом этапе есть незавершённые заказы — сначала завершите их.' : msg(x)); }); };
  EXT.sfpin = function (t) {
    call('adm_staffPin', { id: t.getAttribute('data-id') }).then(function (r) { A.sf.staff = r.staff; staffBody(); modal('<h2>🔄 Новый ПИН-код</h2><p>Старый ПИН и все устройства сотрудника сброшены. Новый ПИН показан один раз — передайте его сотруднику лично:</p><p style="font-size:30px;font-weight:700;letter-spacing:4px;text-align:center">' + esc(r.pin) + '</p><button class="btn pri" data-a="mclose">Готово</button>'); }).catch(function (x) { toast(msg(x)); });
  };
  EXT.sffire = function (t) { call('adm_staffFire', { id: t.getAttribute('data-id') }).then(function (r) { A.sf.staff = r.staff; staffBody(); toast('⛔ Доступ отключён, устройства разлогинены, Telegram заблокирован'); }).catch(function (x) { toast(x && x.code === 'tg_is_admin' ? 'Этот Telegram ID принадлежит администратору бота.' : msg(x)); }); };
  EXT.sfunfire = function (t) { call('adm_staffFire', { id: t.getAttribute('data-id'), on: false }).then(function (r) { A.sf.staff = r.staff; staffBody(); toast('Доступ возвращён. Задайте новый ПИН-код (✏️ Изменить).'); }).catch(function (x) { toast(msg(x)); }); };
  EXT.sftg = function (t) { toast('⏳ Отправляю проверочное сообщение…'); call('adm_staffTgTest', { id: t.getAttribute('data-id') }).then(function (r) { toast(r.sent ? '✅ Сообщение доставлено в Telegram сотрудника' : '⚠️ ' + r.err); }).catch(function (x) { toast(msg(x)); }); };
  /* --- карточка сотрудника с личным отчётом выработки --- */
  var PER_N = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['all', 'Общая']];
  var OWPH = {};
  EXT.owon = function (t) { call('adm_ownerWorks', { on: t.checked }).then(function (r) { A.sf.ownerWorks = r.ownerWorks; toast(r.ownerWorks ? '📐 Теперь вы тоже выполняете этапы' : 'Вы больше не выполняете этапы'); }).catch(function (x) { t.checked = !t.checked; toast(msg(x)); }); };
  EXT.owtake = function (t) { lock(t); call('adm_jobTake', { id: t.getAttribute('data-id') }).then(function () { toast('🟡 Заказ взят вами'); drawJobs(); }).catch(function (x) { unlock(t); toast(msg(x)); drawJobs(); }); };
  EXT.owdone = function (t) {
    var id = t.getAttribute('data-id'); if (!OWPH[id]) return toast('Приложите фото этапа.'); lock(t);
    call('adm_jobDone', { id: id, photo: OWPH[id], dims: ($('#owd-' + id) || {}).value || '', note: ($('#own-' + id) || {}).value || '' }).then(function () { delete OWPH[id]; toast('✅ Этап выполнен: Хозяйка'); drawJobs(); }).catch(function (x) { unlock(t); toast(msg(x)); });
  };
  EXT.owfixed = function (t) { var id = t.getAttribute('data-id'); lock(t); call('adm_jobFixed', { id: id, note: ($('#owfx-' + id) || {}).value || '' }).then(function () { toast('✅ Исправлено — заказ вернулся в работу'); drawJobs(); }).catch(function (x) { unlock(t); toast(msg(x)); }); };
  EXT.owret = function (t) {
    var id = t.getAttribute('data-id'), j = A.jb.jobs.filter(function (x) { return x.id === id; })[0]; if (!j) return;
    H.retForm({ job: j, chain: A.jb.chain, stages: A.jb.stages, send: function (d) { return call('adm_jobReturn', Object.assign({ id: id }, d)).then(function () { toast('↩️ Заказ возвращён на доработку'); drawJobs(); }); } });
  };
  EXT.sfcard = function (t) { A.rpId = t.getAttribute('data-id'); A.rpPer = 'month'; rpLoad(); };
  EXT.rpper = function (t) { A.rpPer = t.getAttribute('data-p'); rpLoad(); };
  function rpLoad() {
    call('adm_staffReport', { id: A.rpId, per: A.rpPer }).then(function (r) {
      var s = r.staff;
      modal('<h2>👤 ' + esc(s.name) + '</h2><div class="muted">' + esc(s.roleTitle) + (s.fired ? ' · ⛔ уволен' : '') + ' · ' + (s.agreed ? '✅ Соглашение подписано: ' + esc(fmtRu(s.agreed)) : '⏳ соглашение не подписано') + '</div><h3>📊 Личный отчёт о проделанной работе</h3>' +
        '<div class="chips">' + PER_N.map(function (x) { return '<button class="chip' + (r.per === x[0] ? ' on' : '') + '" data-a="rpper" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ctor-grid"><div class="box"><div class="muted">🟢 Сдано</div><b style="font-size:30px">' + r.closed + '</b></div><div class="box"><div class="muted">🟡 В работе сейчас</div><b style="font-size:30px">' + r.working + '</b></div><div class="box"><div class="muted">⏱ Средний отклик 🔴→🟡</div><b style="font-size:22px">' + dur(r.avgResp) + '</b></div><div class="box"><div class="muted">⏱ Среднее выполнение 🟡→🟢</div><b style="font-size:22px">' + dur(r.avgExec) + '</b></div><div class="box"><div class="muted">⚠️ Возвратов / переделок</div><b style="font-size:30px">' + (r.returns || 0) + '</b></div></div>' +
        '<h3>Выполненные заказы</h3>' + (r.list.length ? r.list.map(function (x) { return '<div class="box"><a href="#" data-a="rpjob" data-id="' + esc(x.job) + '"><b>' + esc(x.job) + ' · ' + esc(x.client || '—') + '</b></a><div class="muted">' + esc(x.date) + ' · ' + esc(x.stageTitle) + ' · ⏱ ' + dur(x.execMs) + '</div></div>'; }).join('') : '<p class="muted">За этот период выполненных заказов нет.</p>') + '<button class="btn" data-a="mclose">Закрыть</button>');
    }).catch(function (x) { toast(msg(x)); });
  }
  EXT.rpjob = function (t) {
    var id = t.getAttribute('data-id'); call('adm_jobs').then(function (r) { A.jb = r; var j = r.jobs.filter(function (x) { return x.id === id; })[0]; if (!j) return toast('Заказ не найден среди последних 80.'); modal(jobCard(j) + '<button class="btn" data-a="mclose">Закрыть</button>'); }).catch(function (x) { toast(msg(x)); });
  };
  EXT.sfnew = function () { sfForm(null); };
  EXT.sfedit = function (t) { var id = t.getAttribute('data-id'); sfForm(A.sf.staff.filter(function (x) { return x.id === id; })[0]); };
  EXT.sfsave = function (b) {
    var id = b.getAttribute('data-id'), tr = $('#sf-tr').value; lock(b);
    call('adm_staffSave', { id: id || undefined, name: $('#sf-n').value, phone: $('#sf-p').value, tg: $('#sf-t').value, role: $('#sf-r').value, pw: $('#sf-w').value, trust: tr, trustChanged: tr !== b.getAttribute('data-tr'), active: $('#sf-a').checked }).then(function (r) { A.sf.staff = r.staff; closeModal(); staffBody(); toast('✅ Сохранено'); }).catch(function (x) { unlock(b); $('#ed-err').textContent = msg(x); });
  };
  EXT.sfdel = function (t) { var id = t.getAttribute('data-id');  call('adm_staffDel', { id: id }).then(function (r) { A.sf.staff = r.staff; staffBody(); toast('Удалён'); }).catch(function (x) { toast(msg(x)); }); };
  EXT.sfreset = function (t) { call('adm_staffReset', { id: t.getAttribute('data-id') }).then(function (r) { toast('🔒 Сессий сброшено: ' + r.n); }).catch(function (x) { toast(msg(x)); }); };
  EXT.sfresetall = function () {  call('adm_staffReset', {}).then(function (r) { toast('🔒 Сессий сброшено: ' + r.n); }).catch(function (x) { toast(msg(x)); }); };
  EXT.ndasave = function (b) { lock(b); call('adm_ndaSave', { text: $('#nda-t').value }).then(function (r) { unlock(b); A.sf.nda = r.nda; toast('✅ Текст соглашения сохранён'); }).catch(function (x) { unlock(b); toast(msg(x)); }); };
  EXT.ndadef = function () { $('#nda-t').value = A.sf.ndaDef; };
  function rlForm(x) {
    x = x || { title: '', money: 0, stages: [] }; var base = x.key && BASE_ROLES.indexOf(x.key) >= 0;
    modal('<h2>' + (x.key ? '✏️ Должность «' + esc(x.title) + '»' : '➕ Новая должность') + '</h2><label>Название</label><input id="rl-t" maxlength="40" value="' + esc(x.title) + '"' + (base ? ' disabled' : '') + '><label><input type="checkbox" id="rl-m"' + (+x.money ? ' checked' : '') + '> 💰 Доступ к «Бухгалтерии и Кассе»</label><label>📋 Этапы сделок, с которыми работает должность (можно несколько или все)</label>' +
      '<div class="adm-row"><button class="chip" data-a="rlall">Отметить все</button><button class="chip" data-a="rlnone">Снять все</button></div>' +
      A.sf.stages.map(function (s) { return '<label class="ctor-ck"><input type="checkbox" class="rl-st" value="' + esc(s.key) + '"' + (x.stages.indexOf(s.key) >= 0 ? ' checked' : '') + '> ' + esc(s.title) + '</label>'; }).join('') +
      '<p class="muted">Цены, настройки сайта и пароли команды должности выдать нельзя — это только у Хозяйки.</p><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="rlsave" data-id="' + esc(x.key || '') + '">💾 Сохранить</button>' + (x.key && !base ? '<button class="btn danger" data-a="rldel" data-id="' + esc(x.key) + '">🗑️ Удалить должность</button>' : '') + '<button class="btn" data-a="mclose">Закрыть</button>');
  }
  EXT.rlnew = function () { rlForm(null); };
  EXT.rledit = function (t) { var k = t.getAttribute('data-id'); rlForm(A.sf.roles.filter(function (x) { return x.key === k; })[0]); };
  EXT.rlsave = function (b) { var st = [].map.call(root.querySelectorAll('.rl-st:checked'), function (i) { return i.value; }), tt = $('#rl-t'); lock(b); call('adm_roleSave', { key: b.getAttribute('data-id') || undefined, title: tt ? tt.value : '', money: $('#rl-m').checked, stages: st }).then(function (r) { A.sf.roles = r.roles; closeModal(); staffBody(); toast('✅ Должность сохранена'); }).catch(function (x) { unlock(b); $('#ed-err').textContent = msg(x); }); };
  EXT.rlall = function () { [].forEach.call(root.querySelectorAll('.rl-st'), function (i) { i.checked = true; }); };
  EXT.rlnone = function () { [].forEach.call(root.querySelectorAll('.rl-st'), function (i) { i.checked = false; }); };
  EXT.rldel = function (t) { call('adm_roleDel', { key: t.getAttribute('data-id') }).then(function (r) { A.sf.roles = r.roles; closeModal(); staffBody(); toast('Должность удалена'); }).catch(function (x) { toast(x && x.code === 'role_used' ? 'Сначала переведите сотрудников с этой должности.' : msg(x)); }); };
  /* --- цены конструктора --- */
  var CT_NAMES = { kstr: 'Кухня прямая', kcor: 'Кухня угловая', kU: 'Кухня П-образная', wswing: 'Шкаф распашной', wslide: 'Шкаф-купе', wmezz: 'Шкаф с антресолью', ward: 'Гардеробная', hall: 'Прихожая', tv: 'ТВ-зона', tumba: 'Тумба', bath: 'Ванная', bed: 'Спальня', kids: 'Детская', office: 'Офис' };
  var CT_OPT = { led: 'LED-подсветка (за пог. м)', soft: 'Доводчики (за пог. м)', mezz: 'Антресоль (за пог. м)', mirror: 'Зеркало (за пог. м)' };
  var CT_KIT = { basic: 'Базовый', opt: 'Оптимум', prem: 'Премиум' };
  function drawCPrice() {
    $('.adm-main').innerHTML = '<h2>🧩 Цены конструктора</h2><div id="cp-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_staff').then(function (r) { A.sf = r; cpBody(); }).catch(function (x) { var el = $('#cp-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function cpBody() {
    var c = A.sf.cprices, el = $('#cp-body'); if (!el) return;
    function inp(g, k, v, st) { return '<div><label>' + esc(g === 'rate' ? CT_NAMES[k] + ', ₸ за пог. м' : g === 'opts' ? CT_OPT[k] + ', ₸' : 'Комплектация «' + CT_KIT[k] + '», множитель') + '</label><input data-cp="' + g + '.' + k + '" type="number" inputmode="decimal" min="0" step="' + (st || 1) + '" value="' + esc(v) + '"></div>'; }
    el.innerHTML = '<p class="muted">Ориентировочная цена в конструкторе = ставка × длина × высота-коэффициент + опции, затем множитель комплектации. Вилка «от/до» считается автоматически.</p><h3>Ставки по изделиям</h3><div class="adm-two">' + Object.keys(CT_NAMES).map(function (k) { return inp('rate', k, c.rate[k]); }).join('') + '</div><h3>Опции</h3><div class="adm-two">' + Object.keys(CT_OPT).map(function (k) { return inp('opts', k, c.opts[k]); }).join('') + '</div><h3>Комплектации</h3><div class="adm-two">' + Object.keys(CT_KIT).map(function (k) { return inp('kits', k, c.kits[k], 0.05); }).join('') + '</div><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="cpsave">💾 Сохранить цены</button><button class="btn" data-a="cpdef">↩️ Стандартные цены</button>';
  }
  EXT.acprice = function () { setDrawer(false); A.view = 'acprice'; draw(); };
  EXT.cpdef = function () { A.sf.cprices = JSON.parse(JSON.stringify(A.sf.cpriceDef)); cpBody(); };
  EXT.cpsave = function (b) {
    var cp = { rate: {}, kits: {}, opts: {} }; [].forEach.call(root.querySelectorAll('[data-cp]'), function (i) { var p = i.getAttribute('data-cp').split('.'); cp[p[0]][p[1]] = i.value; });
    lock(b); call('adm_cpriceSave', { cp: cp }).then(function (r) { unlock(b); A.sf.cprices = r.cprices; toast('✅ Цены сохранены'); }).catch(function (x) { unlock(b); $('#ed-err').textContent = msg(x); });
  };


  /* --- уведомления в кабинете хозяйки: баннер + звук + разрешение браузера; работает только после входа --- */
  var OPOLL = null, OSINCE = 0;
  function ownerPoll() {
    if (!A || !A.t) return;
    call('adm_poll', { since: OSINCE }).then(function (r) { var first = !OSINCE; OSINCE = r.now; if (first) return; r.events.forEach(function (e) { H.notify(e.txt, false); }); }).catch(function () {});
  }
  function startOwnerPoll() { if (OPOLL) clearInterval(OPOLL); OSINCE = 0; ownerPoll(); OPOLL = setInterval(ownerPoll, 30000); }
  function drawNotif() {
    var perm = !('Notification' in window) ? 'не поддерживается этим браузером' : Notification.permission === 'granted' ? 'включены' : Notification.permission === 'denied' ? 'запрещены в настройках браузера' : 'ещё не включены';
    $('.adm-main').innerHTML = '<h2>🔔 Уведомления</h2><div class="box"><p>Пока кабинет открыт, о новых заказах и сданных этапах сверху экрана появляется баннер с иконкой DOMUS и звуком. Посетителям сайта уведомления не показываются и не запрашиваются.</p><p>Разрешение браузера: <b>' + perm + '</b></p><button class="btn pri" data-a="ntperm">🔔 Разрешить уведомления на этом устройстве</button><button class="btn" data-a="nttest">🔊 Проверить звук и баннер</button></div>' +
      '<div class="box"><b>📨 Telegram</b><p class="muted">Сотрудникам уведомления приходят и в Telegram — на заблокированный телефон. Проверить доставку конкретному сотруднику можно кнопкой «📨 Проверить Telegram» в его карточке. Сотрудник должен хотя бы раз открыть бота и нажать «Старт»; уволенным бот ничего не отправляет.</p></div>';
  }
  EXT.anotif = function () { setDrawer(false); A.view = 'anotif'; draw(); };
  EXT.ntperm = function () { if (!('Notification' in window)) return toast('Браузер не поддерживает уведомления.'); Notification.requestPermission().then(function () { drawNotif(); H.notify('Уведомления включены. Так выглядит новый заказ 🔴', false); }); };
  EXT.nttest = function () { H.notify('Проверка: так выглядит новый заказ 🔴', false); };

  window.DOMUSADM = { open: open };
})();
