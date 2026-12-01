/* DOMUS • Мебельная студия — витрина-конструктор v1.0.6.
   Всё содержимое приходит из Google Таблицы через шлюз; в памяти телефона хранятся избранное, корзина, черновик заказа, тема и кэш каталога. */
(function () {
  'use strict';
  var VER = 'v1.0.6';
  var CFG = { gateway: '', booking: 'https://gints-zko.github.io/zko/', wa: '', apk: '' };
  var PROJECTS = [
    { icon: '📖', title: 'Картотека ЗКО', text: 'Главный справочник области', url: 'https://zko-spravochnik.github.io/cartoteka/' },
    { icon: '✂️', title: 'ЗКО Онлайн-записи', text: 'Запись к мастерам и специалистам', url: 'https://gints-zko.github.io/zko/' },
    { icon: '🎈', title: 'Миллион шаров • Уральск', text: 'Шары, арки и фотозоны', url: 'https://gints-zko.github.io/shar/' }
  ];
  var S = {
    shop: null, tab: 'home', sub: '', cat: '', sub2: '', view: 'grid', hdr: false, q: '', color: '', budget: 'all', fl: { price: '', colors: [], facade: [], hardware: [], style: [], shape: [] }, favs: [], cart: {}, addons: {}, singles: {}, err: '', rev: null, revErr: '', gal: null, galErr: '',
    form: { kind: 'pickup', gift: {} }, done: null, hl: '', promo: null, promoText: '', prize: null, game: { state: null, busy: 0, err: '' }, deep: ''
  };
  var PH = {}, PHP = {}, QUEUE = [], BUSY = 0, DEFERRED = null, TQ = [], TT = null, SEEN = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) { var x = localStorage.getItem('domus:' + k); return x ? JSON.parse(x) : null; } if (v === null) { localStorage.removeItem('domus:' + k); return null; } localStorage.setItem('domus:' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function money(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function price(p) { return p.price > 0 ? 'от ' + money(p.price) + ' ₸' : 'цена по запросу'; }
  function normPhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    return (d.length === 11 && d.charAt(0) === '7') ? d : '';
  }
  function localDay() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var ERR = {
    use_pay: 'Этот этап закрывается в бухгалтерии кнопкой оплаты.', owner_off: 'Включите «Я тоже выполняю этапы» в блоке «Мой авто-вход».', bad_stage: 'Для этой причины нельзя выбрать такой этап.', not_paid: 'Сумма оплаты меньше суммы заказа — внесите остаток.',
    stf_auth: 'Сессия сотрудника закончилась. Войдите снова.', stf_off: 'Доступ отключён. Обратитесь к хозяйке студии.', tg_is_admin: 'Этот Telegram ID принадлежит администратору бота.', stage_used: 'В этом этапе есть незавершённые заказы.', dup: 'Такой пункт уже есть.', stf_bad: 'Пароль не подошёл.', need_nda: 'Сначала подтвердите соглашение о конфиденциальности.', no_access: 'Нет доступа к этому разделу.', job_taken: 'Заказ уже взял другой сотрудник.', no_job: 'Заказ не найден.', need_photo: 'Приложите фото этапа.', bad_role: 'Выберите должность.', pw_short: 'Пароль — от 6 символов.', pw_dup: 'Такой пароль уже у другого сотрудника — придумайте другой.', role_used: 'Сначала переведите сотрудников с этой должности.', no_staff: 'Сотрудник не найден.',
    need_consent: 'Отметьте согласие на обработку персональных данных — без него отправить нельзя.', consent_required: 'Отметьте согласие на обработку персональных данных — без него отправить нельзя.',
    no_gateway: 'Витрина ещё не подключена к таблице: владельцу нужно нажать «ВСЁ В ОДНОМ» в пульте.',
    network: 'Нет связи с интернетом или сервером. Проверьте соединение и попробуйте ещё раз.',
    bad_reply: 'Сервер ответил не так, как ожидалось. Владельцу нужно проверить развёртывание скрипта (доступ «Все») и нажать «ВСЁ В ОДНОМ» в пульте.',
    sheet_error: 'Не удаётся открыть Google Таблицу магазина. Владельцу нужно проверить ссылку на таблицу и доступ к ней (пульт → «ВСЁ В ОДНОМ»).',
    server_error: 'Сервер временно не справился. Попробуйте через минуту или закажите в WhatsApp.',
    busy: 'Сейчас много запросов. Подождите минуту.', too_many: 'Слишком много обращений подряд. Подождите немного или напишите в WhatsApp.',
    bad_name: 'Укажите имя (не короче 2 букв).', bad_phone: 'Телефон указан неверно. Нужен номер вида +7 777 123 45 67.',
    need_address: 'Для доставки укажите адрес.', bad_date: 'Дата указана неверно.', bad_item: 'Одной из позиций уже нет в продаже. Обновите страницу и соберите корзину заново.',
    empty_cart: 'Корзина пуста.', bad_text: 'Напишите текст отзыва (не короче 3 знаков).', bad_rating: 'Поставьте оценку от 1 до 5 звёзд.',
    bad_photo: 'Фото не подошло (нужен JPEG, PNG или WebP).', photo_big: 'Фото слишком большое, выберите другое.', no_photo: 'Фото не найдено.', photo_unavailable: 'Фото сейчас недоступно.',
    bad_master: 'Неверный пароль.', promo_bad: 'Такого промокода нет или он уже не действует.', promo_empty: 'Введите промокод.', bad_gift_name: 'Укажите имя получателя подарка.', bad_gift_phone: 'Телефон получателя указан неверно.'
  };
  Object.assign(ERR, {
    bad_type: 'Укажите тип мебели.', bad_status: 'Неизвестный статус сделки.', bad_amount: 'Проверьте суммы: аванс не больше общей суммы, расход больше нуля.', no_deal: 'Сделка не найдена — обновите список.', bad_odds: 'Шансы: три числа от 0 до 100, сумма не больше 100.', bad_tries: 'Попыток — от 1 до 9.', bad_price_range: 'Цена: «от-до», например 150000-350000.', adm_bad: 'Пароль не подошёл.', adm_locked: 'Вход временно заблокирован.', adm_auth: 'Сессия закончилась — войдите снова.', adm_nopw: 'Пароль хозяйки ещё не записан в шлюз (пульт автора → «ОБНОВИТЬ ОБЛАЧНЫЙ ШЛЮЗ»).',
    not_empty: 'В плитке есть вложенные плитки или наборы — сначала перенесите или удалите их.', too_deep: 'Слишком много этажей.', too_short: 'Слишком коротко — минимум 2 знака.', no_stock: 'Позиция не найдена.', no_cat: 'Плитка не найдена.', no_product: 'Набор не найден.',
    no_photo_chat: 'Бот ещё не знает, куда слать фото: откройте бота и отправьте /start.', photo_tg: 'Телеграм не принял фото.', bad_qty: 'Введите число.',
    game_off: 'Игра сейчас выключена.', game_over: 'На сегодня попытки закончились — приходите завтра!', bad_cell: 'Эта карточка уже открыта.', bad_dev: 'Не удалось определить устройство. Обновите страницу.',
    prize_bad: 'Купон приза недействителен или уже использован — он убран из корзины.', duplicate_wait: 'Запрос уже обрабатывается — подождите несколько секунд.',
    no_photo_channel: 'Канал для фото не настроен: владельцу нужно указать «Канал фото» в пульте.', bad_channel: 'Номер канала указан неверно (нужен вид -100…).', game_noprize: 'Включите хотя бы один приз.'
  });
  function errText(e) { return ERR[e && e.code] || 'Что-то пошло не так. Попробуйте ещё раз или напишите в WhatsApp.'; }
  function api(action, data, keep) {
    if (!CFG.gateway) return Promise.reject({ code: 'no_gateway' });
    return fetch(CFG.gateway, { method: 'POST', keepalive: !!keep, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.text(); }, function () { throw { code: 'network' }; })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw { code: 'bad_reply' }; } if (!j || !j.ok) throw { code: (j && j.error) || 'server_error', wait: j && j.wait, left: j && j.left, kids: j && j.kids, sets: j && j.sets, detail: j && j.detail }; return j; });
  }
  /* ---------- тихая статистика ---------- */
  function track(k, p) { if (isAdminDev()) return; TQ.push(p ? { k: k, p: p } : { k: k }); clearTimeout(TT); TT = setTimeout(flush, 8000); }
  function flush() {
    if (isAdminDev()) { TQ.length = 0; return; }
    if (!TQ.length || !CFG.gateway) return;
    var ev = TQ.splice(0, 30); api('track', { events: ev, dev: devId() }, true).then(function () {}, function () {});
  }
  function seen(id) { if (SEEN[id]) return; SEEN[id] = 1; track('view', id); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  /* ---------- фото: ленивая загрузка с очередью ---------- */
  function loadPhoto(id) {
    if (PH[id]) return Promise.resolve(PH[id]);
    if (PHP[id]) return PHP[id];
    PHP[id] = pcGet(id).then(function (d) {
      if (d) { PH[id] = d; return d; }
      return new Promise(function (res, rej) { QUEUE.push({ id: id, res: res, rej: rej }); pump(); });
    });
    return PHP[id];
  }
  /* фото хранятся в кэше браузера (Cache Storage) по file_id: повторно со шлюза не скачиваются */
  function pcGet(id) { try { return caches.open('ph-v1').then(function (c) { return c.match('/__ph/' + encodeURIComponent(id)); }).then(function (r) { return r ? r.text() : null; }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  function pcPut(id, d) { try { caches.open('ph-v1').then(function (c) { return c.put('/__ph/' + encodeURIComponent(id), new Response(d)); }).catch(function () {}); } catch (e) {} }
  function pump() {
    while (BUSY < 3 && QUEUE.length) {
      (function (j) {
        BUSY++;
        api('photo', { id: j.id, t: S.admT || undefined }).then(function (r) { PH[j.id] = r.data; pcPut(j.id, r.data); j.res(r.data); }, function (e) { delete PHP[j.id]; j.rej(e); }).then(function () { BUSY--; pump(); });
      })(QUEUE.shift());
    }
  }
  var IO = null;
  function hydrate() {
    var els = document.querySelectorAll('[data-fid]:not([data-done])');
    if (!els.length) return;
    function go(el) { el.setAttribute('data-done', '1'); loadPhoto(el.getAttribute('data-fid')).then(function (d) { var im = document.createElement('img'); im.alt = ''; im.src = d; el.appendChild(im); }, function () {}); }
    if (!('IntersectionObserver' in window)) { els.forEach(go); return; }
    if (!IO) IO = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { IO.unobserve(x.target); go(x.target); } }); }, { rootMargin: '200px' });
    els.forEach(function (el) { IO.observe(el); });
  }
  /* ---------- данные ---------- */
  function setting(k) { return (S.shop && S.shop.settings && S.shop.settings[k]) || ''; }
  function waNum() { return normPhone(setting('whatsapp')) || CFG.wa; }
  function bookUrl() { return S.shop && S.shop.settings && S.shop.settings.booking_on === true ? (setting('booking_url') || CFG.booking || '') : ''; }
  function prod(id) { return ((S.shop && S.shop.products) || []).filter(function (p) { return p.id === id; })[0]; }
  function catOf(p) { return ((S.shop && S.shop.categories) || []).filter(function (c) { return c.id === p.category; })[0]; }
  function cartCount() { var n = 0, k; for (k in S.cart) n += S.cart[k]; for (k in S.singles) n += S.singles[k]; return n; }
  function save() { ls('favs', S.favs); ls('cart', S.cart); ls('addons', S.addons); ls('singles', S.singles); }
  function saveDraft() { var f = S.form; ls('draft', { name: f.name, phone: f.phone, address: f.address, kind: f.kind, wish: f.wish, rname: f.rname, rphone: f.rphone, gift: f.gift }); }
  function loadShop() {
    return api('shop').then(function (r) { S.shop = r; S.err = ''; ls('shop', r); }, function (e) {
      if (S.shop) { S.err = 'Показана сохранённая версия витрины: ' + errText(e); } else { S.shop = null; S.err = errText(e); }
    });
  }
  function budgetOk(p) {
    var b = S.budget; if (b === 'all') return true;
    if (!(p.price > 0)) return false;
    return b === 'lt5' ? p.price < 5000 : b === 'mid' ? (p.price >= 5000 && p.price < 10000) : p.price >= 10000;
  }
  function cats() { return (S.shop && S.shop.categories) || []; }
  function catById(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function subsOf(id) { return cats().filter(function (c) { return c.parent === id; }); }
  function topCats() { return cats().filter(function (c) { return !c.parent; }); }
  function descIds(id, d) { var out = [id]; if ((d || 0) < 8) subsOf(id).forEach(function (c) { out = out.concat(descIds(c.id, (d || 0) + 1)); }); return out; }
  function countIn(id) { var ids = descIds(id); return ((S.shop && S.shop.products) || []).filter(function (p) { return ids.indexOf(p.category) >= 0; }).length; }
  /* ---------- v1.0.1: выдвижной фильтр (6 мебельных параметров) ---------- */
  var FGROUPS = [['price', '💰 Цена'], ['colors', '🎨 Цвет / оттенок'], ['facade', '🪵 Материал фасадов'], ['hardware', '🔩 Фурнитура'], ['style', '🏠 Стиль интерьера'], ['shape', '📐 Конструкция / форма']];
  function fdata() { return (S.shop && S.shop.filters) || {}; }
  function priceLabel(r) { return r.min && r.max ? money(r.min) + ' – ' + money(r.max) + ' ₸' : r.max ? 'До ' + money(r.max) + ' ₸' : 'От ' + money(r.min) + ' ₸'; }
  function nFilt(f) { f = f || S.fl; var n = f.price !== '' ? 1 : 0; ['colors', 'facade', 'hardware', 'style', 'shape'].forEach(function (g) { n += (f[g] || []).length; }); return n; }
  function hasAny(have, want) { var h = (have || []).map(function (x) { return String(x).toLowerCase(); }); return want.some(function (w) { return h.indexOf(String(w).toLowerCase()) >= 0; }); }
  function filt(list) {
    var f = S.fl, pr = f.price !== '' ? (fdata().price || [])[+f.price] : null;
    return list.filter(function (p) {
      if (pr && !(p.price > 0 && p.price >= pr.min && (!pr.max || p.price < pr.max))) return false;
      if (f.colors.length && !hasAny(p.colors, f.colors)) return false;
      var ok = true; ['facade', 'hardware', 'style', 'shape'].forEach(function (g) { if (f[g].length && !hasAny(p[g], f[g])) ok = false; });
      return ok;
    });
  }
  function fbtnHTML() { var n = nFilt(); return '<button class="fbtn' + (n ? ' on' : '') + '" data-act="filter" aria-label="Фильтр">🎛 Фильтр' + (n ? '<b class="fbad">' + n + '</b>' : '') + '</button>'; }
  var FT = null;
  function openFilter() {
    if (document.querySelector('.fdr')) return;
    FT = JSON.parse(JSON.stringify(S.fl));
    var el = document.createElement('div'); el.className = 'fdr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="fdim" data-act="fclose"></div><div class="fpanel"><div class="fhead"><b>🎛 Фильтр</b><button class="x" data-act="fclose" aria-label="Закрыть">✕</button></div><div class="fbody" id="fbody"></div><div class="ffoot"><button class="btn" data-act="freset">Сбросить</button><button class="btn pri" data-act="fapply">Применить</button></div></div>';
    document.body.appendChild(el); drawFilter(); requestAnimationFrame(function () { el.classList.add('on'); });
  }
  function drawFilter() {
    var b = $('#fbody'); if (!b) return; var d = fdata(), h = '';
    FGROUPS.forEach(function (g) {
      var key = g[0], list = key === 'price' ? (d.price || []) : (d[key] || []); if (!list.length) return;
      h += '<div class="fgrp"><h3>' + g[1] + '</h3><div class="chips wrap">' + list.map(function (x, i) {
        var on = key === 'price' ? FT.price === String(i) : FT[key].indexOf(x) >= 0;
        return '<button class="chip' + (on ? ' on' : '') + '" data-act="fchip" data-g="' + key + '" data-id="' + (key === 'price' ? i : esc(x)) + '">' + esc(key === 'price' ? priceLabel(x) : x) + '</button>'; }).join('') + '</div></div>';
    });
    b.innerHTML = h || '<p class="muted">Параметры фильтра пока не заданы — студия добавит их в админке.</p>';
  }
  function closeFilter() { var e = document.querySelector('.fdr'); if (e) { e.classList.remove('on'); setTimeout(function () { e.remove(); }, 200); } }
  function searchList() {
    var q = S.q.trim().toLowerCase(), d = q.replace(/[\s₸тг.]/g, ''), num = /^\d{3,7}$/.test(d) ? +d : 0;
    var res = filt(((S.shop && S.shop.products) || []).filter(function (p) {
      var c = catOf(p), pa = c && c.parent ? catById(c.parent) : null;
      var hay = (p.title + ' ' + p.description + ' ' + (p.compound || '') + ' ' + (c ? c.title : '') + ' ' + (pa ? pa.title : '') + ' ' + p.colors.join(' ')).toLowerCase();
      if (hay.indexOf(q) >= 0) return true;
      return num > 0 && p.price > 0 && (p.price <= num * 1.15 || String(p.price).indexOf(d) >= 0);
    }));
    if (num) res.sort(function (a, b) { return Math.abs(a.price - num) - Math.abs(b.price - num); });
    return res;
  }
  function floorProducts() {
    var all = (S.shop && S.shop.products) || [];
    return filt(all.filter(function (p) { return S.sub2 ? p.category === S.sub2 : p.category === S.cat; }));
  }

  /* ---------- добавки ---------- */
  function ad(id) { return S.addons[id] || (S.addons[id] = {}); }
  function adPrice(k) { return +setting('addon_' + k) || 0; }
  function adList(id) {
    var a = S.addons[id] || {}, L = [];
    if (a.digit) L.push('Подсветка (LED): ' + (a.digitVal || 'уточнить'));
    if (a.text) L.push('Надпись/гравировка: ' + (a.textVal || 'уточнить'));
    if (a.card) L.push('Открытка с пожеланием');
    if (a.bag) L.push('Транспортировочный пакет');
    return L;
  }
  function adCost(id) { var a = S.addons[id] || {}; return (a.digit ? adPrice('digit') : 0) + (a.text ? adPrice('text') : 0) + (a.card ? adPrice('card') : 0) + (a.bag ? adPrice('bag') : 0); }
  function adHTML(id) {
    var a = S.addons[id] || {}, pr = function (k) { return adPrice(k) > 0 ? ' <small>(+' + money(adPrice(k)) + ' ₸)</small>' : ''; };
    return '<label class="chk"><input type="checkbox" data-ad="digit" data-id="' + esc(id) + '"' + (a.digit ? ' checked' : '') + '> Подсветка (LED)' + pr('digit') + '</label>' +
      (a.digit ? '<input class="adin" data-adv="digitVal" data-id="' + esc(id) + '" placeholder="Где нужна подсветка?" maxlength="30" value="' + esc(a.digitVal || '') + '">' : '') +
      '<label class="chk"><input type="checkbox" data-ad="text" data-id="' + esc(id) + '"' + (a.text ? ' checked' : '') + '> Индивидуальная надпись / гравировка' + pr('text') + '</label>' +
      (a.text ? '<input class="adin" data-adv="textVal" data-id="' + esc(id) + '" placeholder="Текст надписи" maxlength="60" value="' + esc(a.textVal || '') + '">' : '') +
      '<label class="chk adchk"><input type="checkbox" data-ad="card" data-id="' + esc(id) + '"' + (a.card ? ' checked' : '') + '> Подъём на этаж' + pr('card') + '</label>' +
      '<label class="chk"><input type="checkbox" data-ad="bag" data-id="' + esc(id) + '"' + (a.bag ? ' checked' : '') + '> Сборка и монтаж' + pr('bag') + '</label>';
  }
  /* ---------- ссылки WhatsApp ---------- */
  function waLink(text) { return 'https://wa.me/' + waNum() + '?text=' + encodeURIComponent(text); }
  /* ---------- отрисовка ---------- */
  function busyStrip() {
    var b = setting('busy'); if (!b) return '';
    var d = b === 'today' ? 'сегодня' : b === 'tomorrow' ? 'завтра' : 'сегодня и завтра';
    return '<div class="strip">⚠️ Высокая загруженность на ' + d + ': срочные заказы — только по согласованию. Напишите нам в WhatsApp.</div>';
  }
  var THEMES = [['emerald', '🌿', 'Изумрудная'], ['light', '☀️', 'Светлая чертёжная'], ['dark', '🌙', 'Тёмная ночная']];
  function curTheme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'dark' ? t : 'emerald'; }
  function logoSrc(t, wide) { return 'assets/logo_domus_' + (t === 'light' ? 'light' : t === 'dark' ? 'dark' : 'green') + (wide ? '_wide' : '') + '.png'; }
  function setTheme(t) { if (['emerald', 'light', 'dark'].indexOf(t) < 0) t = 'emerald'; document.documentElement.setAttribute('data-theme', t); ls('theme', t); var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.setAttribute('content', { emerald: '#285146', light: '#eeeeec', dark: '#161616' }[t]); document.querySelectorAll('img.themelogo').forEach(function (im) { im.src = logoSrc(t, true); }); document.querySelectorAll('.themesw button').forEach(function (b) { var on = b.getAttribute('data-id') === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
  function themeSwitch() { var c = curTheme(); return '<div class="themesw" role="group" aria-label="Тема оформления">' + THEMES.map(function (x) { return '<button data-act="theme" data-id="' + x[0] + '" class="' + (c === x[0] ? 'on' : '') + '" aria-pressed="' + (c === x[0] ? 'true' : 'false') + '" aria-label="' + x[2] + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function header() {
    var logo = setting('logo'), lid = logo ? logo.split('|')[0] : '', bu = bookUrl(), col = S.hdr;
    return busyStrip() + '<div class="hdr' + (col ? ' col' : '') + '"><div class="hrow"><div class="logo' + (col ? ' sm' : '') + '"><img class="themelogo" src="' + logoSrc(curTheme(), true) + '" alt="DOMUS • Мебельная студия"></div>' +
      '<div class="hname"><h1>' + esc(setting('shop_name') || 'DOMUS • Мебельная студия') + '</h1><small>' + esc(setting('city') || 'г. Уральск') + '</small></div>' +
      themeSwitch() + '<button class="ib hb' + (col ? '' : ' pulse') + '" data-act="hdr" aria-label="' + (col ? 'Развернуть шапку' : 'Свернуть шапку') + '">' + (col ? '▼' : '▲') + '</button></div>' +
      (col ? '' : '<p class="hgreet">' + esc(setting('greeting')) + '</p>' + (bu ? '<a class="book" href="' + esc(bu) + '" target="_blank" rel="noopener">📅 Забронировать дату в Онлайн-записях<i>VIP Premium</i></a>' : '')) + '</div>';
  }
  function priceBlock(p) {
    if (p.old_price > p.price && p.price > 0) return '<div class="price"><span class="old">' + money(p.old_price) + ' ₸</span> от ' + money(p.price) + ' ₸</div>';
    return '<div class="price">' + price(p) + '</div>';
  }
  function saleOf(p) { return p.old_price > p.price && p.price > 0 ? Math.round((1 - p.price / p.old_price) * 100) : 0; }
  function cardBig(p, full) {
    var c = catOf(p), ph = p.photos[0], fav = S.favs.indexOf(p.id) >= 0, bu = bookUrl(), sale = saleOf(p);
    return '<div class="card' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '"><div class="ph" data-act="zoom" data-id="' + esc(p.id) + '"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🪑') +
      (p.hit ? '<span class="hit">🔥 Хит продаж</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + (p.photos.length > 1 ? '<span class="cnt">📷 ' + p.photos.length + '</span>' : '') + '</div>' +
      '<div class="cb"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      (p.colors.length ? '<div class="dots">' + p.colors.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      (full ? descHTML(p) : (hasDesc(p) ? '<details data-seen="' + esc(p.id) + '"><summary>Размеры, материалы, срок</summary>' + descHTML(p) + '</details>' : '')) +
      '<details data-seen="' + esc(p.id) + '"><summary>➕ Дополнительные опции</summary><div class="adbox" data-adbox="' + esc(p.id) + '">' + adHTML(p.id) + '</div></details>' +
      '<button class="btn wa calcb" data-act="calc" data-id="' + esc(p.id) + '">📐 Заказать расчёт / замер</button>' +
      '<div class="row"><button class="btn pri" data-act="add" data-id="' + esc(p.id) + '">🛒 В корзину</button><button class="btn fav' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '">' + (fav ? '❤️ В избранном' : '🤍 В избранное') + '</button></div>' +
      (c && c.booking && bu ? '<a class="btn bk" href="' + esc(bu) + '" target="_blank" rel="noopener">📅 Забронировать дату в Онлайн-записях</a>' : '') + '</div></div>';
  }
  function gridHTML(list) {
    if (!list.length) return '<div class="empty">🪑 Ничего не найдено. Измените поиск или фильтр — или напишите нам в WhatsApp, подберём или изготовим мебель под ваши размеры!</div>';
    return '<div class="grid v-' + vm() + '">' + list.map(function (p) { return card(p); }).join('') + '</div>';
  }
  function topHTML() {
    var t = (S.shop.top || []).map(function (x, i) { return { p: prod(x.id), i: i }; }).filter(function (x) { return x.p; });
    if (!t.length) return '';
    return '<h2>🏆 ТОП-5 популярных наборов</h2><div class="topr">' + t.map(function (x) {
      var ph = x.p.photos[0];
      return '<button class="topc" data-act="top" data-id="' + esc(x.p.id) + '"><span class="gold">🏆 ТОП-' + (x.i + 1) + '</span><span class="tph"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🪑') + '</span><b>' + esc(x.p.title) + '</b><i>' + esc(price(x.p)) + '</i></button>';
    }).join('') + '</div>';
  }
  function tileHTML(c, act) {
    return '<button class="tile" data-act="' + act + '" data-id="' + esc(c.id) + '"><span class="tp"' + (c.cover ? ' data-fid="' + esc(c.cover) + '"' : '') + '>' + (c.cover ? '' : '<b>' + esc(c.emoji) + '</b>') + '</span><span class="tn"><i>' + esc(c.title) + '</i><em>' + countIn(c.id) + '</em></span></button>';
  }
  function chipsHTML() { return '<div class="frow">' + fbtnHTML() + (nFilt() ? '<button class="chip" data-act="freset2">✕ Сбросить фильтр</button>' : '') + '</div>'; }
  function resultsHTML() { var l = searchList(); return '<h2>🔎 Найдено: ' + l.length + '</h2>' + (l.length ? viewSwitch(true) : '') + gridHTML(l); }
  function floorBar(cur) {
    return '<div class="fbar"><button class="btn back" data-act="back">← Назад</button><h2>' + esc(cur.emoji + ' ' + cur.title) + '</h2></div>';
  }
  function viewFloor() {
    var c = catById(S.cat); if (!c) { S.cat = ''; S.sub2 = ''; return viewHome(); }
    var cur = S.sub2 ? (catById(S.sub2) || c) : c, subs = subsOf(cur.id), h = floorBar(cur);
    if (subs.length) {
      h += '<div class="tiles">' + subs.map(function (x) { return tileHTML(x, 'subcat'); }).join('') + '</div>';
      var own = floorProducts(); if (own.length) h += '<h2>Ещё в этой категории</h2>' + gridHTML(own);
      return h;
    }
    return h + viewSwitch() + chipsHTML() + gridHTML(floorProducts());
  }
  function reelsOn() {
    if (S.tab !== 'home' || !S.cat || S.view !== 'reels' || !S.shop) return false;
    if (subsOf(S.sub2 || S.cat).length) return false;
    return floorProducts().length > 0;
  }
  function slide(p) {
    var fav = S.favs.indexOf(p.id) >= 0, sale = saleOf(p), ph = p.photos;
    return '<section class="slide" data-slide="' + esc(p.id) + '"><div class="rph"><div class="rtrack">' + (ph.length ? ph.map(function (x, i) { return '<div class="rs" data-fid="' + esc(x.t) + '" data-full="' + esc(x.f) + '" data-act="zoom" data-id="' + esc(p.id) + '" data-i="' + i + '"></div>'; }).join('') : '<div class="rs">🪑</div>') + '</div>' +
      (p.hit ? '<span class="hit">🔥 Хит продаж</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + (ph.length > 1 ? '<span class="rcnt">1 / ' + ph.length + '</span>' : '') + '</div>' +
      '<div class="rinfo"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="rbtn"><button class="btn blue" data-act="zoom" data-id="' + esc(p.id) + '">🔍 Увеличить</button><button class="btn" data-act="comp" data-id="' + esc(p.id) + '">📋 Состав</button><button class="btn rb fav' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '">' + (fav ? '❤️' : '🤍') + '</button><button class="btn pri rb" data-act="add" data-id="' + esc(p.id) + '">🛒 В корзину</button></div>' +
      '<button class="btn wa calcb" data-act="calc" data-id="' + esc(p.id) + '">📐 Заказать расчёт / замер</button></div>' +
      '<div class="sheet"><button class="btn" data-act="comp" data-id="' + esc(p.id) + '">✕ Закрыть</button><h3>' + esc(p.title) + '</h3>' + (descHTML(p) || '<p class="pre">Подробности уточняйте при заказе расчёта.</p>') + (p.colors.length ? '<div class="dots">' + p.colors.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') + '<h3 style="margin-top:12px">➕ Дополнительные опции</h3><div class="adbox" data-adbox="' + esc(p.id) + '">' + adHTML(p.id) + '</div></div></section>';
  }
  function reelsHTML() {
    var cur = S.sub2 ? (catById(S.sub2) || catById(S.cat)) : catById(S.cat), list = floorProducts();
    return '<div class="reelsw"><div class="rbar"><button class="btn back" data-act="back">←</button><b>' + esc(cur.emoji + ' ' + cur.title) + '</b><span class="rn">' + list.length + '</span><button class="chip" data-act="vmode" data-id="grid">📋 Списком</button></div><div class="rscroll" id="rscroll">' + list.map(slide).join('') + '</div></div>';
  }
  function viewHome() {
    var sh = S.shop, h = '';
    if (!sh) return '<div class="err">' + esc(S.err) + '</div><button class="btn pri" data-act="retry">🔄 Повторить</button>';
    if (S.cat) return viewFloor();
    h += (S.err ? '<div class="err">' + esc(S.err) + '</div>' : '');
    h += '<button class="btn pri calcmain" data-act="ctor">🧩 Конструктор мебели (Собрать и посчитать)</button>';
    h += '<button class="btn pri calcmain" data-act="calc" data-id="">📐 Рассчитать стоимость по моему фото / эскизу</button>';
    h += topHTML();
    h += '<div class="search srow">' + fbtnHTML() + '<div class="sbox"><input id="q" type="search" placeholder="🔍 Поиск: название, состав, цена" value="' + esc(S.q) + '" autocomplete="off"><button class="clr' + (S.q ? '' : ' hid') + '" id="qclr" data-act="clearq" aria-label="Очистить поиск">✕</button></div></div>';
    h += '<div id="tilesbox" class="' + (S.q.trim() ? 'hid' : '') + '"><div class="tiles">' + topCats().map(function (c) { return tileHTML(c, 'cat'); }).join('') + '</div></div><div id="sres">' + (S.q.trim() ? resultsHTML() : '') + '</div>';
    return h;
  }
  function viewFav() {
    var l = S.favs.map(prod).filter(Boolean);
    return '<h2>❤️ Избранное</h2>' + (l.length ? gridHTML(l) : '<div class="empty">Здесь будут товары, которые вы отметили ❤️</div>');
  }
  function cartLines() { return Object.keys(S.cart).map(function (id) { return { p: prod(id), q: S.cart[id] }; }).filter(function (x) { return x.p; }); }
  function singleLines() { return ((S.shop && S.shop.singles) || []).map(function (x) { return { s: x, q: S.singles[x.id] || 0 }; }); }
  function cartTotal() {
    var t = 0; cartLines().forEach(function (x) { t += x.p.price * x.q + adCost(x.p.id); });
    singleLines().forEach(function (x) { t += x.s.price * x.q; }); return t;
  }
  function viewCart() {
    var L = cartLines(), SG = singleLines(), f = S.form, g = f.gift || {}, h = '';
    if (S.done) return '<div class="ok"><b>✅ Заказ ' + esc(S.done.id) + ' отправлен!</b><br>Мы свяжемся с вами по телефону, чтобы подтвердить детали. Сумма: ' + (S.done.total > 0 ? money(S.done.total) + ' ₸' : 'по запросу') + '</div><button class="btn pri" data-act="home">🪑 Вернуться к витрине</button>';
    h = '<h2>🛒 Корзина</h2>';
    if (SG.length) {
      h += '<div class="box"><h3>🔹 Быстрый прайс: позиции поштучно</h3>' + SG.map(function (x) {
        return '<div class="ci"><div class="t"><b>' + esc(x.s.title) + '</b>' + money(x.s.price) + ' ₸ за 1 шт.</div><div class="qty"><button data-act="sdec" data-id="' + esc(x.s.id) + '">−</button><b>' + x.q + '</b><button data-act="sinc" data-id="' + esc(x.s.id) + '">+</button></div></div>';
      }).join('') + '</div>';
    }
    var anySingle = SG.some(function (x) { return x.q > 0; });
    if (!L.length && !anySingle) return h + '<div class="empty">Корзина пуста. Добавьте понравившееся с витрины 🪑</div>' + (SG.length ? '<div class="muted">…или выберите позиции поштучно выше.</div>' : '');
    if (L.length) {
      h += '<div class="box">';
      L.forEach(function (x) {
        h += '<div class="ci wrap"><div class="t"><b>' + esc(x.p.title) + '</b>' + esc(price(x.p)) + (adList(x.p.id).length ? '<br><small>+ ' + esc(adList(x.p.id).join('; ')) + '</small>' : '') + '</div><div class="qty"><button data-act="dec" data-id="' + esc(x.p.id) + '">−</button><b>' + x.q + '</b><button data-act="inc" data-id="' + esc(x.p.id) + '">+</button></div><button class="btn" style="flex:0 0 40px;padding:8px" data-act="del" data-id="' + esc(x.p.id) + '">✕</button>' +
          '<details class="full"><summary>➕ Опции</summary><div class="adbox" data-adbox="' + esc(x.p.id) + '">' + adHTML(x.p.id) + '</div></details></div>';
      });
      h += '</div>';
    }
    var tot = cartTotal();
    var dsc = cartDisc();
    h += prizeBox() + '<div class="box"><h3>🎟 Промокод</h3>' + (S.promo ? '<div class="ok">Промокод <b>' + esc(S.promo.code) + '</b> применён: −' + (S.promo.mode === 'pct' ? S.promo.value + '%' : money(S.promo.value) + ' ₸') + ' <button class="btn" data-act="promox" style="padding:4px 10px">✕ Убрать</button></div>' : '<div class="row"><div><input id="f_promo" placeholder="Например, ВЕСНА10" value="' + esc(S.promoText || '') + '" autocapitalize="characters" autocomplete="off"></div><div style="flex:0 0 auto"><button class="btn" data-act="promo">Применить</button></div></div><div id="perr"></div>') + '</div>';
    h += '<div class="box"><p style="font-size:18px;margin:0">' + (dsc ? '<small>Сумма: ' + money(tot) + ' ₸ · скидка −' + money(dsc) + ' ₸</small><br>' : '') + '<b>Итого: ' + (tot > 0 ? money(tot - dsc) + ' ₸' : 'по запросу') + '</b></p></div>';
    h += '<div class="box"><h3>Как получить заказ</h3><div class="seg"><button data-act="kind" data-id="delivery" class="' + (f.kind === 'delivery' ? 'on' : '') + '">🚚 Доставка</button><button data-act="kind" data-id="pickup" class="' + (f.kind === 'pickup' ? 'on' : '') + '">🏪 Самовывоз</button></div>';
    h += '<label>Ваше имя</label><input id="f_name" value="' + esc(f.name || '') + '" autocomplete="name"><label>Телефон</label><input id="f_phone" type="tel" placeholder="+7 777 123 45 67" value="' + esc(f.phone || '') + '" autocomplete="tel">';
    if (f.kind === 'delivery') h += '<label>Адрес доставки</label><input id="f_address" value="' + esc(f.address || '') + '"><div class="row"><div><label>Дата</label><input id="f_date" type="date" value="' + esc(f.date || '') + '"></div><div><label>Время</label><input id="f_time" type="time" value="' + esc(f.time || '') + '"></div></div>';
    h += '<label class="chk" style="margin-top:12px"><input type="checkbox" data-act="gift"' + (g.on ? ' checked' : '') + '> 🎁 Это подарок (доставка другому человеку)</label>';
    if (g.on) h += '<label>Имя получателя</label><input id="g_name" value="' + esc(g.name || '') + '"><label>Телефон получателя</label><input id="g_phone" type="tel" value="' + esc(g.phone || '') + '"><label class="chk"><input type="checkbox" id="g_photo"' + (g.photo ? ' checked' : '') + '> 📸 Прислать мне фотоотчёт вручения в WhatsApp</label>';
    h += '<label>Пожелание</label><textarea id="f_wish" placeholder="Цвета, надпись, повод…">' + esc(f.wish || '') + '</textarea>';
    h += consBox('order') + '<div id="cerr"></div><button class="btn wa" style="width:100%;margin-top:12px" data-act="sendwa">🟢 Отправить заказ в WhatsApp</button><button class="btn pri" style="width:100%;margin-top:8px" data-act="sendsite">📨 Отправить заказ через сайт</button></div>';
    return h;
  }
  /* ----- вкладка «Ещё» ----- */
  var MORE = [['gallery', '📸', 'Наши проекты', 'Расчёт по фото / эскизу'], ['delivery', '🚚', 'Доставка и оплата', ''], ['reviews', '💬', 'Отзывы покупателей', ''], ['faq', '❓', 'Частые вопросы', 'FAQ'], ['care', '💡', 'Памятка по уходу за мебелью', ''], ['game', '🎁', 'Счастливые карточки', '3 попытки в день'], ['projects', '🌐', 'Другие проекты ГИНЦ ЗКО', ''], ['install', '📲', 'Установить приложение', ''], ['stats', '📊', 'Статистика магазина', 'посещаемость и заказы'], ['whatsnew', '✨', 'Что нового (' + VER + ')', '']];
  function backBtn() { return '<button class="btn back" data-act="more">← Назад в «Ещё»</button>'; }
  function shareApp() {
    var u = location.href.split('#')[0].split('?')[0].replace(/index\.html$/, ''), data = { title: 'DOMUS • Мебельная студия', text: 'Мебель на заказ в Уральске — каталог и расчёт по фото', url: u };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var done = function () { alert('Ссылка скопирована: ' + u + '\nОтправьте её друзьям в мессенджере.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { prompt('Скопируйте ссылку и отправьте друзьям:', u); }); else prompt('Скопируйте ссылку и отправьте друзьям:', u);
  }
  function viewMore() {
    var bu = bookUrl();
    return '<h2>☰ Ещё</h2><div class="verbar">Версия приложения: <b>' + VER + '</b></div><div class="more"><button class="mi" data-act="refreshapp"><b>🔄</b><span>Обновить приложение и каталог<small>свежие файлы и данные</small></span><i>›</i></button>' + MORE.filter(function (m) { return m[0] !== 'game' || gameOn(); }).map(function (m) { return '<button class="mi" data-act="sub" data-id="' + m[0] + '"><b>' + m[1] + '</b><span>' + m[2] + (m[3] ? '<small>' + m[3] + '</small>' : '') + '</span><i>›</i></button>'; }).join('') +
      '<button class="mi" data-act="ctor"><b>🧩</b><span>Конструктор мебели (Собрать и посчитать)<small>чертёж и цена прямо на экране</small></span><i>›</i></button><button class="mi" data-act="share"><b>📤</b><span>Поделиться приложением DOMUS<small>отправить ссылку друзьям</small></span><i>›</i></button><button class="mi" data-act="privacy"><b>🛡️</b><span>Политика конфиденциальности</span><i>›</i></button>' + (bu ? '<a class="mi" href="' + esc(bu) + '" target="_blank" rel="noopener"><b>📅</b><span>Забронировать дату в Онлайн-записях<small>профиль в «ЗКО Онлайн-записи» · VIP Premium</small></span><i>↗</i></a>' : '') +
      (setting('instagram') ? '<a class="mi" href="' + esc(setting('instagram')) + '" target="_blank" rel="noopener"><b>📷</b><span>Мы в Instagram</span><i>↗</i></a>' : '') + '</div>';
  }
  function viewGallery() {
    var h = backBtn() + '<h2>📸 Наши проекты</h2><p class="muted">Сложные проекты считаем по фото: нажмите «Хочу так же» — рассчитаем стоимость и согласуем замер.</p><button class="btn pri calcmain" data-act="calc" data-id="">📐 Рассчитать стоимость по моему фото / эскизу</button>';
    if (S.galErr) h += '<div class="err">' + esc(S.galErr) + '</div>';
    if (!S.gal) return h + (S.galErr ? '' : '<div class="empty">Загружаем фото…</div>');
    if (!S.gal.length) return h + '<div class="empty">Фото проектов скоро появятся 🪑</div>';
    return h + '<div class="grid">' + S.gal.map(function (g) {
      var t = 'Здравствуйте! Хочу так же' + (g.caption ? ': ' + g.caption : '') + '. Фото: ' + siteBase() + '#g=' + g.id;
      return '<div class="card' + (S.hl === g.id ? ' hl' : '') + '" data-gal="' + esc(g.id) + '"><div class="ph" data-act="gzoom" data-id="' + esc(g.id) + '" data-fid="' + esc(g.photo.t) + '"></div><div class="cb">' + (g.caption ? '<h3>' + esc(g.caption) + '</h3>' : '') +
        '<button class="btn wa calcb" data-act="calc" data-id="g:' + esc(g.id) + '" data-cap="' + esc(g.caption || '') + '">📐 Хочу так же — рассчитать стоимость</button></div></div>';
    }).join('') + '</div>';
  }
  function viewInstall() {
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var h = backBtn() + '<h2>📲 Установить приложение</h2>';
    if (standalone) return h + '<div class="ok">✅ Приложение уже установлено и открыто без строки браузера.</div>';
    if (ios) h += '<div class="box"><h3>iPhone / iPad</h3><ol class="steps"><li>Откройте этот сайт в <b>Safari</b>.</li><li>Нажмите кнопку <b>«Поделиться» ⬆️</b> внизу экрана.</li><li>Выберите <b>«На экран “Домой”»</b> ➡️ <b>«Добавить»</b>.</li></ol><p class="muted">Значок «DOMUS» появится на экране телефона, сайт откроется как приложение — без строки браузера.</p></div>';
    else {
      h += '<div class="box"><h3>Android</h3>';
      if (DEFERRED) h += '<button class="btn pri" data-act="install">📲 Установить приложение</button>';
      else h += '<ol class="steps"><li>Откройте сайт в <b>Chrome</b>.</li><li>Нажмите меню <b>⋮</b> справа вверху.</li><li>Выберите <b>«Установить приложение»</b> (или «Добавить на главный экран»).</li></ol>';
      if (CFG.apk) h += '<a class="btn bk" href="' + esc(CFG.apk) + '" download>⬇️ Скачать APK-файл (Android)</a>';
      h += '</div><div class="box"><h3>iPhone</h3><p class="muted">В Safari: «Поделиться» ⬆️ ➡️ «На экран “Домой”».</p></div>';
    }
    return h;
  }
  function viewSub() {
    switch (S.sub) {
      case 'gallery': return viewGallery();
      case 'delivery': return backBtn() + '<h2>🚚 Доставка и оплата</h2><div class="box pre">' + esc(setting('delivery')) + '</div><a class="btn wa" href="' + esc(waLink('Здравствуйте! Хочу уточнить условия доставки.')) + '" target="_blank" rel="noopener">🟢 Спросить в WhatsApp</a>';
      case 'faq': return backBtn() + '<h2>❓ Частые вопросы</h2><div class="box pre tail">' + esc(setting('faq')) + '</div>';
      case 'care': return backBtn() + '<h2>💡 Памятка по уходу за мебелью</h2><div class="box pre tail">' + esc(setting('care')) + '</div>';
      case 'projects': return backBtn() + '<h2>🌐 Другие проекты ГИНЦ ЗКО</h2>' + PROJECTS.filter(function (p) { return p.url !== siteBase(); }).map(function (p) { return '<a class="box proj" href="' + esc(p.url) + '" target="_blank" rel="noopener"><b>' + p.icon + '</b><span><strong>' + esc(p.title) + '</strong><br>' + esc(p.text) + '</span><i>↗</i></a>'; }).join('');
      case 'install': return viewInstall();
      case 'stats': return backBtn() + viewStats();
      case 'game': return backBtn() + viewGame();
      case 'whatsnew': return backBtn() + whatsNewHTML();
      case 'reviews': return backBtn() + viewReviews();
    }
    return viewMore();
  }
  var NEWS = ['🎛 Выдвижной фильтр: цена, цвет, материал фасадов, фурнитура, стиль, конструкция; чистая строка поиска с крестиком.',
    '📤 В «☰ Ещё» — кнопка «Поделиться приложением DOMUS».',
    '🪑 Новая витрина «DOMUS • Мебельная студия»: кухни, шкафы-купе, гардеробные, прихожие, детские, спальни и гостиные.',
    '📐 «Рассчитать стоимость по моему фото / эскизу»: пришлите фото или эскиз — мы посчитаем и согласуем замер.',
    '🌿☀️🌙 Три темы оформления: изумрудная, светлая чертёжная и тёмная ночная; логотип меняется сам, выбор запоминается.',
    '📏 В карточках — габариты, материалы и срок изготовления, цена «от … ₸».',
    '🛡️ «Политика конфиденциальности» — в «☰ Ещё» и внизу страницы; перед отправкой заявки нужно отметить согласие на обработку данных.',
    '▦ Переключатель вида каталога: сетка, список, крупные карточки и лента.',
    '📲 Приложение можно установить на экран телефона (iPhone и Android).'];
  var CHLOG = null;
  function loadChlog() { fetch('changelog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.versions) { CHLOG = j; if (S.tab === 'more' || S.tab === 'newsview') { try { render(); } catch (e) {} } } }, function () {}); }
  var STUB = 'Повысили стабильность и плавность работы каталога, ускорили загрузку разделов и исправили мелкие неточности интерфейса.';
  function pubOf(v) { return v && v.public && v.public.length ? v.public : [STUB]; }   // для посетителей: если новинок нет — стандартная фраза
  function pubList(v) { return '<h3>' + esc(v.v) + (v.date ? ' · ' + esc(v.date) : '') + '</h3><ul class="news">' + pubOf(v).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  function whatsNewHTML() {   // только список public: закрытый team посетителям не отдаётся
    if (CHLOG) return '<h2>✨ Что нового</h2><div class="box">' + CHLOG.versions.map(pubList).join('') + '</div>';
    return '<h2>✨ Что нового в ' + VER + '</h2><div class="box"><ul class="news">' + [STUB].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }
  function showNews() {
    var el = document.createElement('div'); el.className = 'lb news-lb';
    el.innerHTML = '<div class="nbox"><h2>✨ Что нового в ' + VER + '</h2><ul class="news">' + (CHLOG && CHLOG.versions[0] ? pubOf(CHLOG.versions[0]) : [STUB]).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><button class="btn pri" data-act="newsok">Понятно, спасибо!</button></div>';
    document.body.appendChild(el);
  }
  function refreshApp() {
    var go = function () { try { ['shop', 'gallery', 'cfg'].forEach(function (k) { localStorage.removeItem('domus:' + k); }); } catch (e) {} location.reload(); };
    var jobs = [];
    if (window.caches && caches.keys) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== 'ph-v1'; }).map(function (k) { return caches.delete(k); })); }));
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    Promise.all(jobs).then(go, go);
  }
  function viewReviews() {
    var r = S.rev, h = '<h2>💬 Отзывы покупателей</h2>';
    if (S.revErr) h += '<div class="err">' + esc(S.revErr) + '</div>';
    if (r) {
      h += '<div class="box"><b style="font-size:20px">' + (r.count ? '⭐ ' + r.avg + ' · ' + r.count + ' отзыв(ов)' : 'Пока нет отзывов — будьте первым!') + '</b>';
      r.reviews.forEach(function (x) { h += '<div class="rv"><b>' + esc(x.name) + '</b> · <span style="color:var(--gold)">' + '★'.repeat(x.rating) + '</span> <small style="color:var(--mut)">' + esc(x.date) + '</small><div class="pre">' + esc(x.text) + '</div>' + (x.hasPhoto ? '<div data-rphoto="' + esc(x.id) + '"><button class="btn" data-act="rphoto" data-id="' + esc(x.id) + '">📷 Показать фото</button></div>' : '') + '</div>'; });
      h += '</div>';
    } else if (!S.revErr) h += '<div class="empty">Загружаем отзывы…</div>';
    var rt = S.form.rating || 0;
    h += '<div class="box"><h3>Оставить отзыв</h3><div class="stars">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-act="star" data-id="' + i + '" class="' + (i <= rt ? 'on' : '') + '">★</button>'; }).join('') + '</div>' +
      '<label>Ваше имя</label><input id="r_name" value="' + esc(S.form.rname || '') + '"><label>Телефон (на сайте не показывается — его видит только хозяйка при проверке)</label><input id="r_phone" type="tel" placeholder="+7 777 123 45 67" value="' + esc(S.form.rphone || '') + '"><label>Отзыв</label><textarea id="r_text">' + esc(S.form.rtext || '') + '</textarea>' +
      '<label>Фото (по желанию)</label><input id="r_photo" type="file" accept="image/*"><div id="rmsg"></div>' + consBox('review') + '<button class="btn pri" style="width:100%;margin-top:10px" data-act="sendrev">⭐ Отправить отзыв</button><p class="muted">Отзыв появится на сайте после проверки.</p></div>';
    return h;
  }
  function navHTML() {
    var nav = [['home', '🪑', 'Каталог'], ['fav', '❤️', 'Избранное'], ['cart', '🛒', 'Корзина'], ['more', '☰', 'Ещё']];
    return nav.map(function (n) { return '<button data-act="tab" data-id="' + n[0] + '" class="' + (S.tab === n[0] ? 'on' : '') + '"><b>' + n[1] + '</b>' + n[2] + (n[0] === 'cart' && cartCount() ? '<em>' + cartCount() + '</em>' : '') + (n[0] === 'fav' && S.favs.length ? '<em>' + S.favs.length + '</em>' : '') + '</button>'; }).join('');
  }
  function updNav() { var n = $('.nav'); if (n) n.innerHTML = navHTML(); }
  var RIO = null;
  function reelsInit() {
    var sc = $('#rscroll'); if (!sc) return;
    if (RIO) RIO.disconnect();
    RIO = ('IntersectionObserver' in window) ? new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return; var el = x.target; seen(el.getAttribute('data-slide'));
        el.querySelectorAll('.rs[data-full]').forEach(function (r) { if (r.getAttribute('data-up')) return; r.setAttribute('data-up', '1'); loadPhoto(r.getAttribute('data-full')).then(function (d) { var im = r.querySelector('img'); if (im) im.src = d; }, function () {}); });
      });
    }, { root: sc, threshold: 0.6 }) : null;
    sc.querySelectorAll('.slide').forEach(function (el) { if (RIO) RIO.observe(el); });
  }
  function render() { render0(); gameWidget(); }
  function render0() {
    var reels = reelsOn(), v = '';
    document.body.classList.toggle('noscroll', reels);
    if (reels) { $('#app').innerHTML = reelsHTML() + '<nav class="nav">' + navHTML() + '</nav>'; hydrate(); reelsInit(); return; }
    v = S.tab === 'fav' ? viewFav() : S.tab === 'cart' ? viewCart() : S.tab === 'more' ? viewSub() : viewHome();
    $('#app').innerHTML = header() + '<main>' + v + '</main><nav class="nav">' + navHTML() + '</nav>';
    hydrate();
    var qi = $('#q');
    if (qi) qi.addEventListener('input', function () {
      S.q = qi.value; var has = !!S.q.trim(); $('#tilesbox').classList.toggle('hid', has); $('#qclr').classList.toggle('hid', !S.q); $('#sres').innerHTML = has ? resultsHTML() : ''; hydrate();
    });
  }
  function tab(t) {
    S.tab = t; S.sub = t === 'more' ? S.sub : ''; if (t !== 'cart') S.done = null; render(); window.scrollTo(0, 0);
  }
  function openSub(sub) {
    S.tab = 'more'; S.sub = sub; render(); window.scrollTo(0, 0);
    if (sub === 'reviews' && !S.rev) api('reviews').then(function (r) { S.rev = r; S.revErr = ''; if (S.sub === 'reviews') render(); }, function (e) { S.revErr = errText(e); if (S.sub === 'reviews') render(); });
    if (sub === 'gallery') loadGallery();
    if (sub === 'stats') loadStats();
    if (sub === 'game') loadGame();
  }
  function loadGallery() {
    var c = ls('gallery'); if (c && !S.gal) { S.gal = c; }
    api('gallery').then(function (r) { S.gal = r.items; S.galErr = ''; ls('gallery', r.items); }, function (e) { if (!S.gal) S.galErr = errText(e); }).then(function () {
      if (S.sub === 'gallery') { render(); if (S.hl) { var el = document.querySelector('[data-gal="' + S.hl + '"]'); if (el) el.scrollIntoView({ block: 'center' }); } }
    });
  }

  /* ===== v1.0.1: режимы витрины, описание и состав, ссылка на набор, приз, игра, открытая статистика ===== */
  function vm() { return S.view === 'list' ? 'list' : S.view === 'big' ? 'big' : 'grid'; }
  function viewSwitch(noReels) {
    var m = [['grid', '▦', 'Сетка'], ['list', '☰', 'Список'], ['big', '▭', 'Крупно']]; if (!noReels) m.push(['reels', '🎞', 'Лента']);
    return '<div class="vsw" role="group" aria-label="Вид списка">' + m.map(function (x) { return '<button class="chip' + (S.view === x[0] ? ' on' : '') + '" data-act="vmode" data-id="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div>';
  }
  function compLines(p) { return String(p.compound || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function specsHTML(p) {
    var r = [['📏 Габариты', p.size], ['🪵 Материалы', p.materials], ['⏱ Срок изготовления', p.term]].filter(function (x) { return x[1]; });
    return r.length ? '<ul class="specs">' + r.map(function (x) { return '<li><b>' + x[0] + ':</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ul>' : '';
  }
  function hasDesc(p) { return !!(p.description || compLines(p).length || p.size || p.materials || p.term); }
  function descHTML(p) {
    var c = compLines(p);
    return specsHTML(p) + (p.description ? '<p class="pre dsc"><b>Описание:</b> ' + esc(p.description) + '</p>' : '') + (c.length ? '<div class="cmp"><b>Комплектация:</b><ul>' + c.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '');
  }
  function phBlock(p) {
    var ph = p.photos[0], sale = saleOf(p);
    return '<div class="ph" data-act="zoom" data-id="' + esc(p.id) + '"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🪑') + (p.hit ? '<span class="hit">🔥 Хит</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + '</div>';
  }
  function cardGrid(p) {
    var fav = S.favs.indexOf(p.id) >= 0;
    return '<div class="card cg' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '">' + phBlock(p) + '<div class="cb"><h3 data-act="detail" data-id="' + esc(p.id) + '">' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="row"><button class="btn more" data-act="detail" data-id="' + esc(p.id) + '">Подробнее</button><button class="btn fav ico' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '" aria-label="В избранное">' + (fav ? '❤️' : '🤍') + '</button></div></div></div>';
  }
  function cardList(p) {
    return '<div class="card cl' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '">' + phBlock(p) + '<div class="cb"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="row"><button class="btn" data-act="detail" data-id="' + esc(p.id) + '">Подробнее</button><button class="btn pri ico" data-act="add" data-id="' + esc(p.id) + '" aria-label="В корзину">🛒</button></div></div></div>';
  }
  function card(p) { var m = vm(); return m === 'list' ? cardList(p) : m === 'big' ? cardBig(p, false) : cardGrid(p); }
  function openDetail(p) {
    if (!p) return; closeDetail(); seen(p.id);
    var el = document.createElement('div'); el.className = 'det';
    el.innerHTML = '<div class="dbox"><button class="x" data-act="dclose" aria-label="Закрыть">✕</button><button class="btn back" data-act="dclose">← Назад</button>' + cardBig(p, true) + '</div>';
    document.body.appendChild(el); hydrate();
  }
  function closeDetail() {
    var d = $('.det'); if (d) d.remove();
    try { if (/^#nabor-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.classList && e.target.classList.contains('det')) closeDetail(); });
  /* ссылка на набор: #nabor-<номер или id>; номер берётся из названия «Изделие №N» */
  function setKey(p) { var m = /^Изделие №(\d+)$/.exec(p.title); return m ? m[1] : p.id; }
  function findByKey(k) {
    var l = (S.shop && S.shop.products) || [];
    return l.filter(function (p) { return p.id === k; })[0] || (/^\d+$/.test(k) ? l.filter(function (p) { return p.title === 'Изделие №' + k; })[0] : null);
  }
  function siteBase() { return (window.location.origin + window.location.pathname).replace(/[^\/]*$/, '').replace(/\/?$/, '/'); }   // без вшитого логина и без index.html
  function setUrl(p) { return siteBase() + '#nabor-' + encodeURIComponent(setKey(p)); }
  function photoUrl(p) { var ph = p.photos[0]; return ph && CFG.gateway ? CFG.gateway + (CFG.gateway.indexOf('?') >= 0 ? '&' : '?') + 'a=foto&id=' + encodeURIComponent(ph.f || ph.t) : ''; }
  function tryDeep(fin) {
    if (!S.deep || !S.shop) return;
    var p = findByKey(S.deep); if (p) { S.deep = ''; openDetail(p); } else if (fin) S.deep = '';
  }
  function waText(p) {
    var t = 'Здравствуйте! Хочу заказать:\n' + p.title + ' — ' + price(p), L = adList(p.id), c = compLines(p), z = prizeOn();
    if (p.description) t += '\nОписание: ' + String(p.description).replace(/\s*\n+\s*/g, ' ');
    if (c.length) t += '\nСостав: ' + c.join(', ');
    if (L.length) t += '\nДобавки: ' + L.join('; ');
    if (z) t += '\nВыигранный приз: ' + z.text + ' (купон ' + z.code + ')';
    t += '\nСсылка на набор: ' + setUrl(p);
    var pu = photoUrl(p); if (pu) t += '\nФото товара: ' + pu;
    return t;
  }
  function waProduct(p) { return waLink(waText(p)); }
  /* ----- приз из игры: купон на 24 часа, скидки не суммируются (берётся большая) ----- */
  function prizeOn() { var z = S.prize; if (z && z.exp > Date.now()) return z; if (z) { S.prize = null; ls('prize', null); } return null; }
  function discCalc() {
    var t = cartTotal(), pr = 0, pz = 0; if (t <= 0) return { amt: 0, src: '' };
    if (S.promo) { pr = S.promo.mode === 'pct' ? Math.round(t * S.promo.value / 100) : S.promo.value; pr = Math.max(0, Math.min(pr, t)); }
    var z = prizeOn(); if (z && z.kind === 'pct') pz = Math.min(t, Math.round(t * z.value / 100));
    return pz > pr ? { amt: pz, src: 'prize' } : { amt: pr, src: pr ? 'promo' : '' };
  }
  function cartDisc() { return discCalc().amt; }
  function discSrc() { return discCalc().src; }
  function leftText(ms) { var m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ' ч ' + (m % 60) + ' мин'; }
  function prizeBox() {
    var z = prizeOn(); if (!z) return '';
    return '<div class="box prz"><h3>🎁 Ваш приз</h3><b>' + esc(z.text) + '</b><br><small>Купон ' + esc(z.code) + ' · действует ещё ' + leftText(z.exp - Date.now()) + '. ' +
      (z.kind === 'pct' ? (discSrc() === 'prize' ? 'Скидка применена к итогу.' : 'Выгоднее промокод — скидки не суммируются.') : 'Подарок добавим к заказу.') + '</small><br><button class="btn" data-act="prizex" style="padding:4px 10px;width:auto;display:inline-block">✕ Убрать</button></div>';
  }
  /* ----- анонимный номер устройства и признак «устройство админа» ----- */
  function devId() {
    var d = ls('dev'); if (typeof d === 'string' && /^dev_[a-z0-9]{8,32}$/.test(d)) return d;
    var cs = 'abcdefghijklmnopqrstuvwxyz0123456789', a = '', i, u;
    try { u = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(u); for (i = 0; i < 16; i++) a += cs.charAt(u[i] % 36); } catch (e) { a = ''; for (i = 0; i < 16; i++) a += cs.charAt(Math.floor(Math.random() * 36)); }
    d = 'dev_' + a; ls('dev', d); return d;
  }
  function isAdminDev() { return ls('is_admin_device') === 1 || ls('team') === 1; }   // «Команда DOMUS»: постоянная метка устройства
  /* ----- открытая статистика (без пароля) ----- */
  function viewStats() {
    var st = S.st || (S.st = { per: 'today', data: null, err: '' }), h = '<h2>📊 Статистика магазина</h2>';
    if (st.err) h += '<div class="err">' + esc(st.err) + '</div>';
    if (!st.data) return h + (st.err ? '<button class="btn pri" data-act="stload">🔄 Повторить</button>' : '<div class="empty">Загружаем цифры…</div>');
    var d = st.data.periods[st.per] || { visitors: 0, views: 0, wa: 0, orders: 0 }, names = st.data.names;
    h += '<div class="chips">' + Object.keys(names).map(function (k) { return '<button class="chip' + (st.per === k ? ' on' : '') + '" data-act="stper" data-id="' + k + '">' + esc(names[k]) + '</button>'; }).join('') + '</div>';
    h += '<div class="box stg"><div><b>' + d.visitors + '</b>👥 уникальных устройств</div><div><b>' + d.views + '</b>👁 просмотров</div><div><b>' + d.wa + '</b>🟢 клики WhatsApp</div><div><b>' + d.orders + '</b>🧾 заказов</div></div>';
    if (st.data.start) h += '<p class="muted">Отсчёт ведётся с ' + esc(st.data.start) + '.</p>';
    return h + '<button class="btn" data-act="stload">🔄 Обновить цифры</button>';
  }
  function loadStats() {
    var st = S.st || (S.st = { per: 'today', data: null, err: '' });
    api('stats').then(function (r) { st.data = r; st.err = ''; }, function (e) { st.err = errText(e); st.data = null; }).then(function () { if (S.sub === 'stats' && S.tab === 'more') render(); });
  }
  /* ----- мини-игра «Счастливые карточки 3×3» ----- */
  function gameOn() { return setting('game') === true; }
  function loadGame() {
    var g = S.game; g.err = '';
    api('game_state', { dev: devId() }).then(function (r) { g.state = r; g.err = ''; }, function (e) { g.state = null; g.err = errText(e); }).then(function () { if (S.sub === 'game' && S.tab === 'more') render(); });
  }
  function gameCells(st) {
    var picks = st.picks || [], hit = st.won ? picks[picks.length - 1] : -1, h = '', i, pi;
    for (i = 0; i < 9; i++) {
      pi = picks.indexOf(i);
      h += '<button class="gcell' + (pi < 0 ? '' : (i === hit ? ' flip hit' : ' flip miss')) + '" data-act="gpick" data-id="' + i + '"' + (pi >= 0 || st.won || !st.left ? ' disabled' : '') + ' aria-label="Карточка ' + (i + 1) + '"><span class="gin"><span class="gbk"><img src="icons/icon-192.png" alt=""><i>DOMUS • Мебельная студия</i></span><span class="gfc">' + (i === hit ? '🎁' : '😞') + '</span></span></button>';
    }
    return h;
  }
  function gameMeta() {
    var g = S.game, st = g.state, h = '';
    if (g.err) h += '<div class="err">' + esc(g.err) + '</div>';
    if (!st) return h;
    if (st.won) {
      var z = prizeOn(), applied = z && z.code === st.code, live = st.exp > Date.now();
      h += '<div class="gwin"><b>🎉 Поздравляем! Вы выиграли:</b><div class="gp">' + esc(st.prize.text) + '</div><small>Купон ' + esc(st.code) + ' · действует ещё <span id="gtm">' + leftText(st.exp - Date.now()) + '</span></small>' +
        (live ? (applied ? '<div class="ok">✅ Применён к заказу</div><button class="btn pri" data-act="gtocart">🛒 Перейти в корзину</button>' : '<button class="btn pri" data-act="gapply">✅ Применить к заказу</button>') : '<div class="err">Срок купона закончился.</div>') + '</div>';
    } else if (!st.left) h += '<div class="box">Попытки на сегодня закончились. Приходите завтра — будут новые 🪑</div>';
    else h += '<p class="muted">Выберите карточку: под одной из девяти спрятан приз. Попыток: ' + st.left + '.</p>';
    return h;
  }
  function viewGame() {
    var g = S.game, st = g.state, h = '<h2>🎁 Счастливые карточки</h2>';
    if (!gameOn()) return h + '<div class="empty">Игра сейчас выключена.</div>';
    if (!st) return h + (g.err ? '<div class="err">' + esc(g.err) + '</div><button class="btn pri" data-act="gretry">🔄 Повторить</button>' : '<div class="empty">Загружаем игру…</div>');
    return h + '<div class="box">' + consBox('game') + '<small class="muted">Согласие нужно, чтобы зафиксировать призовой код.</small></div><div class="gtop"><span class="gheart" id="gheart">❤️ ' + st.left + '</span></div><div class="ggrid" id="ggrid">' + gameCells(st) + '</div><div id="gmeta">' + gameMeta() + '</div>';
  }
  function gamePick(cell, el) {
    var g = S.game; if (g.busy || !g.state || g.state.won || !g.state.left) return;
    if (!CONS.game) { consHint('game', true); return; }
    g.busy = 1;
    api('game_pick', { dev: devId(), cell: cell, consent: true }).then(function (r) {
      g.busy = 0; g.state = r; g.err = '';
      if (el) { el.classList.add('flip', r.hit ? 'hit' : 'miss'); el.disabled = true; var f = el.querySelector('.gfc'); if (f) f.textContent = r.hit ? '🎁' : '😞'; }
      var hh = $('#gheart'); if (hh) hh.textContent = '❤️ ' + r.left;
      setTimeout(function () {
        var gg = $('#ggrid'); if (gg && (r.won || !r.left)) gg.querySelectorAll('.gcell').forEach(function (b) { b.disabled = true; });
        var m = $('#gmeta'); if (m) m.innerHTML = gameMeta(); if (r.hit) fireworks();
      }, 650);
    }, function (e) {
      g.busy = 0; g.err = errText(e); if (e && (e.code === 'game_over' || e.code === 'bad_cell')) return loadGame();
      var m = $('#gmeta'); if (m) m.innerHTML = gameMeta();
    });
  }
  function fireworks() {
    var cv = document.createElement('canvas'); cv.className = 'fxc'; cv.width = window.innerWidth; cv.height = window.innerHeight; document.body.appendChild(cv);
    var cx = cv.getContext('2d'), P = [], cols = ['#ff4d6d', '#ffd45e', '#4dd2ff', '#7bff8a', '#c77dff', '#ff9f1c'], t0 = Date.now();
    function burst(x, y) { for (var i = 0; i < 42; i++) { var a = Math.random() * 6.283, s = 2 + Math.random() * 5; P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.07, l: 70 + Math.random() * 30, c: cols[i % 6], r: 2 + Math.random() * 2.5, k: 0 }); } }
    function conf() { for (var i = 0; i < 6; i++) P.push({ x: Math.random() * cv.width, y: -10, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.02, l: 170, c: cols[Math.floor(Math.random() * 6)], r: 5, k: 1 }); }
    burst(cv.width * 0.5, cv.height * 0.35);
    (function loop() {
      var el = Date.now() - t0; if (el > 4800 || !cv.parentNode) { if (cv.parentNode) cv.remove(); return; }
      cx.clearRect(0, 0, cv.width, cv.height);
      if (el < 3600) { if (Math.random() < 0.08) burst(cv.width * (0.15 + Math.random() * 0.7), cv.height * (0.15 + Math.random() * 0.4)); if (Math.random() < 0.6) conf(); }
      P = P.filter(function (q) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.l--; if (q.l <= 0) return false; cx.globalAlpha = Math.min(1, q.l / 40); cx.fillStyle = q.c; if (q.k) cx.fillRect(q.x, q.y, q.r, q.r * 1.8); else { cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill(); } return true; });
      requestAnimationFrame(loop);
    })();
  }
  /* плавающая кнопка «Выиграй приз!»: перетаскивается пальцем, закрывается крестиком (до завтра) */
  function gameWidget() {
    var el = $('#gw'), show = gameOn() && ls('gwx') !== localDay() && !(S.tab === 'more' && S.sub === 'game');
    if (!show) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'gw'; el.className = 'gw';
    el.innerHTML = '<span class="gwb">🎁 Выиграй приз!</span><button class="gwx" data-gw="x" aria-label="Закрыть">×</button>';
    var pos = ls('gwpos'); if (pos && pos.x >= 0 && pos.y >= 0) { el.style.left = Math.min(pos.x, window.innerWidth - 150) + 'px'; el.style.top = Math.min(pos.y, window.innerHeight - 60) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; }
    document.body.appendChild(el);
    var sx = 0, sy = 0, ox = 0, oy = 0, mv = false, dn = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.target.getAttribute('data-gw') === 'x') return;
      dn = true; mv = false; sx = e.clientX; sy = e.clientY; var r = el.getBoundingClientRect(); ox = r.left; oy = r.top; try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!dn) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!mv && Math.abs(dx) + Math.abs(dy) < 6) return; mv = true;
      el.style.left = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ox + dx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, oy + dy)) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
    });
    el.addEventListener('pointerup', function () {
      if (!dn) return; dn = false;
      if (mv) { var r = el.getBoundingClientRect(); ls('gwpos', { x: Math.round(r.left), y: Math.round(r.top) }); } else openSub('game');
    });
    el.addEventListener('click', function (e) { if (e.target.getAttribute('data-gw') === 'x') { ls('gwx', localDay()); el.remove(); } });
  }
  setInterval(function () { var t = $('#gtm'); if (t && S.game.state && S.game.state.exp) t.textContent = leftText(S.game.state.exp - Date.now()); }, 30000);
  /* ----- кнопка «⬆️ Наверх»: появляется при длинной прокрутке ----- */
  function upInit() {   // v1.0.6: «↑ Наверх» работает и на странице, и внутри прокручиваемых панелей (админка, карточка, кабинет, конструктор)
    var b = document.createElement('button'); b.id = 'up'; b.className = 'upbtn'; b.type = 'button'; b.textContent = '↑'; b.title = 'Наверх'; b.setAttribute('aria-label', 'Наверх');
    var tgt = null, tk = false;
    b.addEventListener('click', function () {
      var rm = false; try { rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
      var o = { top: 0, behavior: rm ? 'auto' : 'smooth' };
      try { if (tgt && tgt.isConnected) tgt.scrollTo(o); else window.scrollTo(o); } catch (e2) { if (tgt) tgt.scrollTop = 0; else window.scrollTo(0, 0); }
    });
    document.body.appendChild(b);
    function chk() {
      tk = false; var el = tgt && tgt.isConnected ? tgt : null, top = el ? el.scrollTop : (window.pageYOffset || document.documentElement.scrollTop || 0), tall = el ? el.scrollHeight > el.clientHeight * 1.4 : document.documentElement.scrollHeight > window.innerHeight * 1.4;
      b.classList.toggle('show', top > 400 && tall && !reelsOn());
      b.style.bottom = el ? 'calc(20px + env(safe-area-inset-bottom))' : '';
    }
    document.addEventListener('scroll', function (e) {
      var t = e.target, isDoc = t === document || t === document.documentElement || t === document.body;
      if (isDoc) { if (document.getElementById('adm') || document.querySelector('.det,.ctor-lb,.adm-modal.on')) return; tgt = null; } else { if (!t.scrollHeight || t.scrollHeight <= t.clientHeight) return; tgt = t; }
      if (!tk) { tk = true; requestAnimationFrame(chk); }
    }, { passive: true, capture: true });
  }
  /* ---------- форма корзины ---------- */
  function readForm() {
    var g = function (id) { var e = $('#' + id); return e ? e.value : undefined; }, f = S.form;
    ['name', 'phone', 'address', 'date', 'time', 'wish'].forEach(function (k) { var v = g('f_' + k); if (v !== undefined) f[k] = v; });
    var pt = g('f_promo'); if (pt !== undefined) S.promoText = pt;
    f.gift = f.gift || {}; var gn = g('g_name'), gp = g('g_phone'); if (gn !== undefined) f.gift.name = gn; if (gp !== undefined) f.gift.phone = gp; if ($('#g_photo')) f.gift.photo = $('#g_photo').checked;
    ['name', 'phone', 'text'].forEach(function (k) { var v = g('r_' + k); if (v !== undefined) f['r' + k] = v; });
    saveDraft();
  }
  function itemsPayload() { return cartLines().map(function (x) { var a = S.addons[x.p.id] || {}; return { id: x.p.id, qty: x.q, addons: { digit: a.digit ? (a.digitVal || '*') : '', text: a.text ? (a.textVal || '*') : '', card: a.card ? 1 : 0, bag: a.bag ? 1 : 0 } }; }); }
  function singlesPayload() { return singleLines().filter(function (x) { return x.q > 0; }).map(function (x) { return { id: x.s.id, qty: x.q }; }); }
  function cartMsg() {
    var f = S.form, g = f.gift || {}, t = 'Здравствуйте! Хочу сделать заказ:\n';
    cartLines().forEach(function (x) {
      t += '• ' + x.p.title + ' × ' + x.q + (x.p.price > 0 ? ' = ' + money(x.p.price * x.q) + ' ₸' : ' (цена по запросу)') + '\n';
      adList(x.p.id).forEach(function (l) { t += '   + ' + l + '\n'; });
    });
    singleLines().forEach(function (x) { if (x.q > 0) t += '🔹 ' + x.s.title + ' × ' + x.q + ' = ' + money(x.s.price * x.q) + ' ₸\n'; });
    var tot = cartTotal();
    var dsc = cartDisc(), pz = prizeOn(), src = discSrc();
    if (dsc && src === 'promo') t += '\n🎟 Промокод ' + S.promo.code + ': −' + money(dsc) + ' ₸';
    if (pz) t += '\n🎁 Выигранный приз: ' + pz.text + ' (купон ' + pz.code + ')' + (dsc && src === 'prize' ? ': −' + money(dsc) + ' ₸' : '');
    t += '\nИтого: ' + (tot > 0 ? money(tot - dsc) + ' ₸' : 'по запросу') + '\n' + (f.kind === 'delivery' ? '🚚 Доставка: ' + (f.address || '') + (f.date ? '\n📅 ' + f.date + (f.time ? ' ' + f.time : '') : '') : '🏪 Самовывоз');
    t += '\n👤 ' + (f.name || '') + ', 📞 ' + (f.phone || '');
    if (g.on) t += '\n🎁 Подарок для: ' + (g.name || '') + ', ' + (g.phone || '') + (g.photo ? '\n📸 Прошу прислать фотоотчёт вручения' : '');
    if (f.wish) t += '\n💬 ' + f.wish;
    return t;
  }
  /* ---------- v1.0.1: согласие на обработку персональных данных и Политика ---------- */
  var CONS = { order: false, calc: false, game: false, review: false };   // только в памяти: при каждом открытии галочка СТРОГО пустая
  function consBox(k) {
    return '<label class="chk cons"><input type="checkbox" data-cons="' + k + '"' + (CONS[k] ? ' checked' : '') + '><span>Я согласен на обработку персональных данных согласно <a href="#" data-act="privacy">Политике конфиденциальности</a></span></label><div class="cons-hint" id="cons-' + k + '"></div>';
  }
  function consHint(k, on) { var h = $('#cons-' + k); if (h) h.innerHTML = on ? '<div class="err">' + esc(ERR.need_consent) + '</div>' : ''; }
  var POLICY = [
    ['1. Оператор', 'Оператор персональных данных — сервис «DOMUS • Мебельная студия» (экосистема «ГИНЦ ЗКО», автор проекта: v9o9v9a9n). Политика составлена в соответствии с Законом Республики Казахстан «О персональных данных и их защите» (в редакции, действующей в 2026 году). Редакция от ноября 2026 года.'],
    ['2. Какие данные мы собираем', 'Только то, что нужно для выполнения заказа: имя, номер телефона, адрес доставки по Уральску и Западно-Казахстанской области, состав заказа, фото или эскиз мебели, тип и примерные размеры (если вы присылаете заявку на расчёт) и призовой код из игры «Счастливые карточки». В отзыве — имя, телефон (на сайте не показывается), оценка, текст и по желанию фото.'],
    ['3. Чего мы НЕ собираем', 'Мы не запрашиваем и не храним ИИН, фотографии лиц, документы и данные банковских карт. Пожалуйста, не присылайте их ни через сайт, ни в WhatsApp.'],
    ['4. Зачем нужны данные', 'Чтобы принять и выполнить заказ, связаться с вами, доставить заказ, применить призовой код, опубликовать ваш отзыв после проверки и вести учёт заказов магазина.'],
    ['5. Кому передаются данные', 'Только исполнителю заказа — «DOMUS • Мебельная студия». При заказе с доставкой имя, телефон и адрес передаются в сервис такси или доставки исключительно для вручения посылки по указанному адресу. Продажа данных и передача их для рекламы третьим лицам не осуществляются.'],
    ['6. Согласие', 'Перед заказом, расчётом по фото, получением приза и отзывом вы сами отмечаете пустую галочку согласия — без неё форма не отправляется. Факт согласия («Согласие ПД: Да», точная дата и время UTC+5) записывается в Google Таблицу магазина. Согласие можно отозвать в любой момент, запросив удаление данных.'],
    ['7. Хранение и защита', 'Данные хранятся в закрытой Google Таблице магазина и в закрытом Telegram-боте владелицы; доступ имеют только владелица и автор сервиса. Пароли и ключи на сайт не попадают. Фото из заказов и отзывов хранятся в закрытом канале и не публикуются без проверки.'],
    ['8. Ваши права и удаление', 'Вы вправе узнать, какие ваши данные хранятся, потребовать их исправления или удаления. Данные удаляются по запросу не позднее чем через 15 рабочих дней. Для этого нажмите кнопку «Запросить удаление моих данных» внизу окна и укажите телефон, который вы оставляли в заказе или отзыве. Также можно написать нам в WhatsApp.'],
    ['9. Изменения', 'Новая редакция Политики публикуется в этом окне; дата редакции указана в разделе 1.']
  ];
  function showPolicy() {
    if (document.querySelector('.pp-lb')) return;
    var el = document.createElement('div'); el.className = 'lb news-lb pp-lb';
    el.innerHTML = '<div class="nbox pp"><button class="x ppx" data-act="ppclose" aria-label="Закрыть">✕</button><h2>🛡️ Политика конфиденциальности</h2><p class="muted">Сервис «DOMUS • Мебельная студия» · ГИНЦ ЗКО</p>' +
      POLICY.map(function (x) { return '<h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p>'; }).join('') +
      '<div class="ppdel"><button class="btn" data-act="ppdel">🗑️ Запросить удаление моих данных</button><div id="ppdelf" hidden><label>Ваш телефон</label><input id="pp_phone" type="tel" placeholder="+7 777 123 45 67" autocomplete="tel"><div id="ppmsg"></div><button class="btn pri" data-act="ppdelsend">📨 Отправить заявку на удаление</button></div></div>' +
      '<button class="btn" data-act="ppclose" style="margin-top:10px">Закрыть</button></div>';
    document.body.appendChild(el);
  }
  function sendDelReq(btn) {
    var ph = $('#pp_phone'), m = $('#ppmsg'); if (!ph || !m) return;
    if (!normPhone(ph.value)) { m.innerHTML = '<div class="err">' + esc(ERR.bad_phone) + '</div>'; return; }
    btn.disabled = true; m.innerHTML = '';
    api('delreq', { phone: ph.value }).then(function () {
      m.innerHTML = '<div class="ok">✅ Заявка принята. Данные будут удалены не позднее чем через 15 рабочих дней.</div>'; ph.value = '';
    }, function (e) { btn.disabled = false; m.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
  }
  function checkForm() {
    var f = S.form, g = f.gift || {}, m = '';
    if (!cartLines().length && !singlesPayload().length) m = ERR.empty_cart;
    else if ((f.name || '').trim().length < 2) m = ERR.bad_name;
    else if (!normPhone(f.phone)) m = ERR.bad_phone;
    else if (f.kind === 'delivery' && (f.address || '').trim().length < 5) m = ERR.need_address;
    else if (g.on && (g.name || '').trim().length < 2) m = ERR.bad_gift_name;
    else if (g.on && !normPhone(g.phone)) m = ERR.bad_gift_phone;
    else if (!CONS.order) m = ERR.need_consent;
    var e = $('#cerr'); if (e) e.innerHTML = m ? '<div class="err">' + esc(m) + '</div>' : '';
    return !m;
  }
  function sendSite(btn) {
    var f = S.form, g = f.gift || {}; btn.disabled = true; btn.textContent = 'Отправляем…';
    api('order', { name: f.name, phone: f.phone, kind: f.kind, address: f.address || '', date: f.date || '', time: f.time || '', wish: f.wish || '', items: itemsPayload(), singles: singlesPayload(), promo: S.promo ? S.promo.code : '', prize: prizeOn() ? prizeOn().code : '', consent: !!CONS.order, gift: { on: !!g.on, name: g.name || '', phone: g.phone || '', photo: !!g.photo } }).then(function (r) {
      CONS.order = false; S.done = { id: r.id, total: r.total }; S.prize = null; ls('prize', null); S.promo = null; S.promoText = ''; S.cart = {}; S.singles = {}; S.addons = {}; S.form = { kind: f.kind, name: f.name, phone: f.phone, address: f.address, gift: {} }; save(); saveDraft(); render();
    }, function (e) {
      if (e && e.code === 'prize_bad') { S.prize = null; ls('prize', null); }
      btn.disabled = false; btn.textContent = '📨 Отправить заказ через сайт';
      var c = $('#cerr'); if (c) c.innerHTML = '<div class="err">' + esc(errText(e)) + ' Можно отправить заказ в WhatsApp — кнопка выше.</div>';
    });
  }
  /* ---------- отзыв: сжатие фото ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej({ code: 'bad_photo' }); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { rej({ code: 'bad_photo' }); };
        im.onload = function () {
          var side = 720, q = 0.7, out = '';
          for (var i = 0; i < 8; i++) {
            var k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            out = c.toDataURL('image/jpeg', q);
            if (out.length <= 44000) return res(out);
            side = Math.round(side * 0.8); q = Math.max(0.4, q - 0.05);
          }
          rej({ code: 'photo_big' });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function sendReview(btn) {
    readForm();
    var f = S.form, msg = $('#rmsg'), fail = function (m) { msg.innerHTML = '<div class="err">' + esc(m) + '</div>'; btn.disabled = false; };
    if ((f.rname || '').trim().length < 2) return fail(ERR.bad_name);
    if (!normPhone(f.rphone)) return fail(ERR.bad_phone);
    if (!(f.rating >= 1)) return fail(ERR.bad_rating);
    if ((f.rtext || '').trim().length < 3) return fail(ERR.bad_text);
    if (!CONS.review) return fail(ERR.need_consent);
    btn.disabled = true;
    var file = $('#r_photo') && $('#r_photo').files[0];
    (file ? shrink(file) : Promise.resolve('')).then(function (photo) {
      return api('reviewSave', { name: f.rname, phone: f.rphone, rating: f.rating, text: f.rtext, photo: photo, consent: true });
    }).then(function () {
      CONS.review = false; S.form.rtext = ''; S.form.rating = 0; saveDraft(); render();
      $('#rmsg').innerHTML = '<div class="ok">✅ Спасибо! Отзыв отправлен и появится после проверки.</div>';
    }, function (e) { fail(errText(e)); });
  }
  /* ---------- просмотр фото на весь экран ---------- */
  function zoom(p, start) {
    if (!p || !p.photos.length) return;
    var i = start || 0, el = document.createElement('div'), sc = 1, tx = 0, ty = 0, im = null;
    el.className = 'lb';
    el.innerHTML = '<button class="x" aria-label="Закрыть">✕</button>' + (p.photos.length > 1 ? '<button class="p">‹</button><button class="n">›</button>' : '') + '<div class="c"></div>';
    document.body.appendChild(el);
    function apply() { if (im) im.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')'; }
    function clamp() { sc = Math.max(1, Math.min(3, sc)); if (!im) return; var mx = (sc - 1) * im.clientWidth / 2, my = (sc - 1) * im.clientHeight / 2; tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); if (sc === 1) { tx = 0; ty = 0; } }
    function show() {
      if (im) im.remove(); sc = 1; tx = 0; ty = 0;
      el.querySelector('.c').textContent = (i + 1) + ' / ' + p.photos.length + (p.title ? ' · ' + p.title : '') + ' · щипок — до 300%';
      var ph = p.photos[i], id = ph.f || ph.t, cur = PH[ph.t] || PH[id];
      im = document.createElement('img'); im.alt = ''; im.draggable = false; if (cur) im.src = cur; el.insertBefore(im, el.firstChild);
      var mine = im; loadPhoto(id).then(function (d) { if (el.parentNode && im === mine) im.src = d; }, function () {});
    }
    function go(d) { i = (i + d + p.photos.length) % p.photos.length; show(); }
    var d0 = 0, s0 = 1, lx = 0, ly = 0, sx = 0, sy = 0, moved = false, lastTap = 0;
    function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    el.addEventListener('touchstart', function (e) {
      if (e.target.tagName === 'BUTTON') return; moved = false;
      if (e.touches.length === 2) { d0 = dist(e.touches[0], e.touches[1]); s0 = sc; }
      else { lx = sx = e.touches[0].clientX; ly = sy = e.touches[0].clientY; }
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (e.target.tagName === 'BUTTON') return; e.preventDefault(); moved = true;
      if (e.touches.length === 2 && d0) { sc = s0 * dist(e.touches[0], e.touches[1]) / d0; clamp(); apply(); }
      else if (e.touches.length === 1 && sc > 1) { tx += e.touches[0].clientX - lx; ty += e.touches[0].clientY - ly; lx = e.touches[0].clientX; ly = e.touches[0].clientY; clamp(); apply(); }
    }, { passive: false });
    el.addEventListener('touchend', function (e) {
      if (e.touches.length) return; d0 = 0;
      var c = e.changedTouches[0], dx = c.clientX - sx, dy = c.clientY - sy;
      if (sc === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && p.photos.length > 1) return go(dx < 0 ? 1 : -1);
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && e.target.tagName === 'IMG') {   // двойное касание: 100% ↔ 250%
        var now = Date.now(); if (now - lastTap < 320) { sc = sc > 1 ? 1 : 2.5; clamp(); apply(); lastTap = 0; } else lastTap = now;
      }
    });
    el.addEventListener('wheel', function (e) { e.preventDefault(); sc *= Math.exp(-e.deltaY * 0.002); clamp(); apply(); }, { passive: false });
    el.addEventListener('click', function (e) {
      if (e.target.classList.contains('p')) go(-1); else if (e.target.classList.contains('n')) go(1);
      else if (e.target.classList.contains('x') || e.target === el) el.remove();
    });
    show();
  }
  /* счётчик «1 / 3» при горизонтальном свайпе ракурсов */
  document.addEventListener('scroll', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('rtrack')) return;
    var n = t.children.length, i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)), c = t.parentNode.querySelector('.rcnt'); if (c) c.textContent = (Math.min(n - 1, i) + 1) + ' / ' + n;
  }, true);
  /* ---------- события ---------- */
  function refreshAd(id) {
    var boxes = document.querySelectorAll('[data-adbox="' + id + '"]'), p = prod(id);
    boxes.forEach(function (b) { b.innerHTML = adHTML(id); });
    if (p) document.querySelectorAll('[data-card="' + id + '"] a[data-act=wa],[data-slide="' + id + '"] a[data-act=wa]').forEach(function (a) { a.setAttribute('href', waProduct(p)); });
  }
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-ad');
    var ck = t.getAttribute && t.getAttribute('data-cons'); if (ck) { CONS[ck] = !!t.checked; if (t.checked) consHint(ck, false); return; }
    if (k) { var id = t.getAttribute('data-id'), a = ad(id); a[k] = t.checked; save(); refreshAd(id); if (S.tab === 'cart') render(); return; }
    if (t.getAttribute && t.getAttribute('data-act') === 'gift') { readForm(); S.form.gift.on = t.checked; saveDraft(); render(); }
    if (t.id === 'g_photo') readForm();
  });
  document.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-adv');
    if (k) { var id = t.getAttribute('data-id'); ad(id)[k] = t.value; save(); var p = prod(id); if (p) document.querySelectorAll('[data-card="' + id + '"] a[data-act=wa],[data-slide="' + id + '"] a[data-act=wa]').forEach(function (a) { a.setAttribute('href', waProduct(p)); }); return; }
    if (/^(f_|g_|r_)/.test(t.id || '')) readForm();
  });
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.open && d.getAttribute && d.getAttribute('data-seen')) seen(d.getAttribute('data-seen')); }, true);
  window.addEventListener('appinstalled', function () { if (ls('inst_sent')) return; ls('inst_sent', 1); track('install'); flush(); });
  window.addEventListener('hashchange', function () { var m = /^#nabor-(.+)$/.exec(location.hash); if (m) { S.deep = decodeURIComponent(m[1]); tryDeep(true); } });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); DEFERRED = e; });
  document.addEventListener('click', function (e) {   // ссылки «Хочу так же» (расчёт по фото) не открываются без согласия
    var a = e.target.closest && e.target.closest('a[data-need]'); if (!a) return;
    var k = a.getAttribute('data-need'); if (!CONS[k]) { e.preventDefault(); e.stopPropagation(); consHint(k, true); }
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (act === 'gift') return;
    if (S.tab === 'cart' || S.sub === 'reviews') readForm();
    switch (act) {
      case 'tab': return tab(id);
      case 'home': S.done = null; return tab('home');
      case 'more': S.sub = ''; return render();
      case 'sub': return openSub(id);
      case 'refreshapp': t.textContent = 'Обновляем…'; return refreshApp();
      case 'stload': return loadStats();
      case 'stper': S.st.per = id; return render();
      case 'vmode': S.view = id; ls('vmode', id); render(); return window.scrollTo(0, 0);
      case 'detail': return openDetail(prod(id));
      case 'dclose': return closeDetail();
      case 'gpick': return gamePick(+id, t);
      case 'gretry': return loadGame();
      case 'gapply': var gs = S.game.state; if (gs && gs.won && gs.exp > Date.now()) { S.prize = { code: gs.code, text: gs.prize.text, kind: gs.prize.kind, value: gs.prize.value, exp: gs.exp }; ls('prize', S.prize); var gm = $('#gmeta'); if (gm) gm.innerHTML = gameMeta(); } return;
      case 'gtocart': return tab('cart');
      case 'prizex': S.prize = null; ls('prize', null); return render();
      case 'privacy': e.preventDefault(); return showPolicy();
      case 'ppclose': var pb = t.closest('.pp-lb'); if (pb) pb.remove(); return;
      case 'ppdel': var df = $('#ppdelf'); if (df) { df.hidden = !df.hidden; if (!df.hidden) { var pi = $('#pp_phone'); if (pi) pi.focus(); } } return;
      case 'ppdelsend': return sendDelReq(t);
      case 'newsok': var nb = t.closest('.news-lb'); if (nb) nb.remove(); return;
      case 'upd': if (S.waiting) { S.waiting.postMessage('SKIP_WAITING'); t.textContent = 'Обновляем…'; } else location.reload(); return;
      case 'retry': return loadShop().then(render);
      case 'theme': setTheme(id); return;
      case 'calc': return openCalc(id);
      case 'ctor': return openLazy('DOMUSCTOR', 'ctor.js');
      case 'staffin': return openLazy('DOMUSSTAFF', 'staff.js');
      case 'calcclose': var cb = t.closest('.calc-lb'); if (cb) cb.remove(); return;
      case 'calcsend': return sendCalc(t);
      case 'cat': S.cat = id; S.sub2 = ''; S.q = ''; render(); return window.scrollTo(0, 0);
      case 'subcat': S.sub2 = id; render(); return window.scrollTo(0, 0);
      case 'back': var bcu = S.sub2 && catById(S.sub2); if (bcu && bcu.parent && bcu.parent !== S.cat) S.sub2 = bcu.parent; else if (S.sub2) S.sub2 = ''; else S.cat = ''; render(); return window.scrollTo(0, 0);
      case 'hdr': S.hdr = !S.hdr; ls('hdr', S.hdr ? 1 : 0); return render();
      case 'clearq': S.q = ''; return render();
      case 'comp': var sl = t.closest('.slide'); if (sl) sl.classList.toggle('open'); return;
      case 'filter': return openFilter();
      case 'fclose': return closeFilter();
      case 'fchip': var fg = t.getAttribute('data-g'); if (fg === 'price') FT.price = FT.price === String(id) ? '' : String(id); else { var fi = FT[fg].indexOf(id); if (fi >= 0) FT[fg].splice(fi, 1); else FT[fg].push(id); } return drawFilter();
      case 'freset': FT = { price: '', colors: [], facade: [], hardware: [], style: [], shape: [] }; return drawFilter();
      case 'freset2': S.fl = { price: '', colors: [], facade: [], hardware: [], style: [], shape: [] }; return render();
      case 'fapply': S.fl = FT || S.fl; closeFilter(); render(); try { window.scrollTo(0, 0); } catch (e) {} return;
      case 'share': return shareApp();
      case 'top': var tp = prod(id), tc = tp && catOf(tp); S.q = ''; S.fl = { price: '', colors: [], facade: [], hardware: [], style: [], shape: [] }; S.hl = id; seen(id);
        if (tc) { var rt = tc, g = 0; while (rt.parent && catById(rt.parent) && g++ < 9) rt = catById(rt.parent); S.cat = rt.id; S.sub2 = rt.id !== tc.id ? tc.id : ''; } else { S.cat = ''; S.q = tp ? tp.title : ''; }
        render(); var sc2 = $('#rscroll'), sl2 = sc2 && sc2.querySelector('[data-slide="' + id + '"]'); if (sl2) sc2.scrollTop = sl2.offsetTop; else { var c = document.querySelector('[data-card="' + id + '"]'); if (c) c.scrollIntoView({ block: 'center' }); }
        setTimeout(function () { S.hl = ''; var cc = document.querySelector('[data-card="' + id + '"]'); if (cc) cc.classList.remove('hl'); }, 2500); return;
      case 'wa': track('wa', id); return;
      case 'add': S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); updNav(); var ot = t.textContent; t.textContent = '✅ Добавлено'; setTimeout(function () { t.textContent = ot; }, 1000); return;
      case 'fav': var k = S.favs.indexOf(id); if (k >= 0) S.favs.splice(k, 1); else { S.favs.push(id); track('fav', id); } save(); updNav();
        if (S.tab === 'fav') return render();
        document.querySelectorAll('[data-act=fav][data-id="' + id + '"]').forEach(function (b) { var on = S.favs.indexOf(id) >= 0; b.classList.toggle('on', on); b.textContent = (b.classList.contains('rb') || b.classList.contains('ico')) ? (on ? '❤️' : '🤍') : (on ? '❤️ В избранном' : '🤍 В избранное'); }); return;
      case 'zoom': seen(id); return zoom(prod(id), +t.getAttribute('data-i') || 0);
      case 'gzoom': var gi = (S.gal || []).filter(function (x) { return x.id === id; })[0]; return gi && zoom({ photos: [gi.photo], title: gi.caption });
      case 'inc': S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); return render();
      case 'dec': if ((S.cart[id] || 0) > 1) S.cart[id]--; else delete S.cart[id]; save(); return render();
      case 'del': delete S.cart[id]; save(); return render();
      case 'sinc': S.singles[id] = Math.min(500, (S.singles[id] || 0) + 1); save(); return render();
      case 'sdec': if ((S.singles[id] || 0) > 1) S.singles[id]--; else delete S.singles[id]; save(); return render();
      case 'promo':
        var pc = (S.promoText || '').trim(), pe = $('#perr');
        if (!pc) { if (pe) pe.innerHTML = '<div class="err">' + esc(ERR.promo_empty) + '</div>'; return; }
        t.disabled = true; t.textContent = 'Проверяем…';
        return api('promo', { code: pc }).then(function (r) { S.promo = { code: r.code, mode: r.mode, value: +r.value || 0 }; S.promoText = ''; render(); }, function (e) { t.disabled = false; t.textContent = 'Применить'; var pe2 = $('#perr'); if (pe2) pe2.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
      case 'promox': S.promo = null; return render();
      case 'kind': S.form.kind = id; saveDraft(); return render();
      case 'sendwa': if (!checkForm()) return; cartLines().forEach(function (x) { track('wa', x.p.id); }); window.open(waLink(cartMsg()), '_blank'); return;
      case 'sendsite': if (!checkForm()) return; return sendSite(t);
      case 'star': S.form.rating = +id; return render();
      case 'sendrev': return sendReview(t);
      case 'install': if (DEFERRED) { DEFERRED.prompt(); DEFERRED = null; } return;
      case 'rphoto': t.disabled = true; t.textContent = 'Загружаем…'; return api('reviewPhoto', { id: id }).then(function (r) { var h = document.querySelector('[data-rphoto="' + id + '"]'); if (h) h.innerHTML = '<img alt="" src="' + r.data + '">'; }, function (er) { t.disabled = false; t.textContent = '📷 Показать фото'; alert(errText(er)); });
    }
  });
  /* ---------- запуск: сначала кэш (мгновенно), потом свежие данные ---------- */
  function applyConfig(c) {
    if (!c) return;
    CFG.gateway = c['адресШлюза'] || CFG.gateway; CFG.booking = c['ссылкаЗаписи'] || CFG.booking; CFG.wa = normPhone(c['ватсапАдмина']) || CFG.wa; CFG.apk = c['apkUrl'] || CFG.apk;
  }
  function showUpd(w) {
    S.waiting = w; if ($('.upd')) return;
    var b = document.createElement('button'); b.className = 'upd'; b.setAttribute('data-act', 'upd'); b.textContent = '🆕 Доступно обновление — Нажмите, чтобы обновить'; document.body.appendChild(b);
  }
  function watchSW() {
    if (!('serviceWorker' in navigator) || location.protocol.indexOf('http') !== 0) return;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloaded || !S.waiting) return; reloaded = true; location.reload(); });
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpd(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpd(w); });
      });
      var chk = function () { try { reg.update().catch(function () {}); } catch (e) {} };
      setInterval(chk, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') chk(); });
    }).catch(function () {});
  }
  /* ---------- «📐 Рассчитать стоимость по моему фото / эскизу» (v1.0.1) ---------- */
  var CALC = { photo: '', busy: false };
  function openCalc(id) {
    if (document.querySelector('.calc-lb')) return;
    var p = id && id.indexOf('g:') !== 0 ? prod(id) : null, cap = '', tp = '';
    if (id && id.indexOf('g:') === 0) { var gb = document.querySelector('[data-id="' + id + '"][data-cap]'); cap = gb ? gb.getAttribute('data-cap') : ''; }
    var allc = (S.shop && S.shop.categories) || [];
    var cats = allc.filter(function (c) { return !c.parent; }).map(function (c) { return c.title; });
    if (!cats.length) cats = ['Кухня', 'Шкаф-купе', 'Гардеробная', 'Прихожая', 'Детская', 'Спальня', 'Гостиная'];
    if (p) { var c0 = allc.filter(function (c) { return c.id === p.category; })[0]; tp = c0 ? c0.title : ''; }
    CONS.calc = false; CALC.photo = ''; CALC.busy = false;
    var el = document.createElement('div'); el.className = 'lb news-lb calc-lb';
    el.innerHTML = '<div class="nbox pp"><button class="x ppx" data-act="calcclose" aria-label="Закрыть">✕</button><h2>📐 Рассчитать стоимость по моему фото / эскизу</h2>' +
      '<p class="muted">Пришлите фото или эскиз понравившейся мебели — мы рассчитаем стоимость и согласуем замер.</p>' +
      '<label>Ваше имя</label><input id="c_name" autocomplete="name" maxlength="60" value="' + esc(S.form.name || '') + '">' +
      '<label>Телефон / WhatsApp</label><input id="c_phone" type="tel" autocomplete="tel" placeholder="+7 777 123 45 67" value="' + esc(S.form.phone || '') + '">' +
      '<label>Тип мебели</label><input id="c_type" list="c_types" maxlength="60" placeholder="Кухня, шкаф-купе, гардеробная…" value="' + esc(tp || (p ? p.title : '')) + '"><datalist id="c_types">' + cats.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
      '<label>Примерные размеры</label><input id="c_size" maxlength="120" placeholder="например: ширина 2,4 м, высота 2,6 м" value="' + esc(p && p.size ? p.size : '') + '">' +
      '<label>Комментарий</label><textarea id="c_comment" maxlength="600" placeholder="Стиль, материалы, пожелания">' + esc(p ? 'Интересует: ' + p.title : (cap ? 'Хочу так же: ' + cap : '')) + '</textarea>' +
      '<label>Фото или эскиз (по желанию)</label><input id="c_photo" type="file" accept="image/*"><div id="c_prev"></div>' +
      consBox('calc') + '<div id="c_msg"></div>' +
      '<button class="btn pri" data-act="calcsend" style="width:100%;margin-top:10px">📨 Отправить на расчёт</button><button class="btn" data-act="calcclose" style="margin-top:8px">Закрыть</button></div>';
    document.body.appendChild(el);
    var fi = $('#c_photo', el);
    fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0], pv = $('#c_prev'); CALC.photo = ''; pv.innerHTML = '';
      if (!f) return; pv.innerHTML = '<div class="muted">Сжимаем фото…</div>';
      shrink(f).then(function (d) { CALC.photo = d; pv.innerHTML = '<img class="cprev" src="' + d + '" alt="Фото для расчёта">'; }, function (e) { pv.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; fi.value = ''; });
    });
  }
  function sendCalc(btn) {
    if (CALC.busy) return;
    var g = function (i) { var n = $('#' + i); return n ? n.value : ''; }, m = $('#c_msg'), msg = '';
    if (g('c_name').trim().length < 2) msg = ERR.bad_name; else if (!normPhone(g('c_phone'))) msg = ERR.bad_phone; else if (g('c_type').trim().length < 2) msg = ERR.bad_type; else if (!CONS.calc) msg = ERR.need_consent;
    if (msg) { m.innerHTML = '<div class="err">' + esc(msg) + '</div>'; return; }
    CALC.busy = true; btn.disabled = true; btn.textContent = 'Отправляем…'; m.innerHTML = '';
    api('calc', { name: g('c_name'), phone: g('c_phone'), type: g('c_type'), size: g('c_size'), comment: g('c_comment'), photo: CALC.photo, consent: !!CONS.calc }).then(function (r) {
      CONS.calc = false; S.form.name = g('c_name'); S.form.phone = g('c_phone'); saveDraft();
      var box = document.querySelector('.calc-lb .nbox'); if (box) box.innerHTML = '<h2>✅ Заявка ' + esc(r.id) + ' отправлена!</h2><p>Мы посчитаем стоимость и свяжемся с вами по телефону или в WhatsApp, чтобы согласовать замер.</p><button class="btn pri" data-act="calcclose">Хорошо</button>';
    }, function (e) { CALC.busy = false; btn.disabled = false; btn.textContent = '📨 Отправить на расчёт'; m.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
  }
  /* ---------- скрытый вход: удержание 2 сек на плашке версии во вкладке «Ещё»; видимой кнопки нет ---------- */
  var LP = null, LPX = 0, LPY = 0;
  function lpStop() { if (LP) { clearTimeout(LP); LP = null; } }
  function openLazy(g, file) {   // подключаем тяжёлые модули только когда они нужны
    if (window[g]) return window[g].open();
    var sc = document.createElement('script'); sc.src = file + '?v=' + VER; sc.onload = function () { if (window[g]) window[g].open(); }; document.head.appendChild(sc);
  }
  function hasSess(k) { var v = ls(k); return !!(v && v.t && (+v.expiresAt || +v.exp) > Date.now()); }
  function bootOv(txt) { var o = document.createElement('div'); o.className = 'boot-ov'; o.textContent = txt; document.body.appendChild(o); return o; }
  function openAdmin() {
    if (window.DOMUSADM) return window.DOMUSADM.open();
    var ov = hasSess('adm_sess') ? bootOv('⏳ Открываю админку…') : null;   // сессия есть — сразу показываем отклик, пока догружается модуль
    var sc = document.createElement('script'); sc.src = 'admin.js?v=' + VER;
    sc.onload = function () { if (window.DOMUSADM) window.DOMUSADM.open(); if (ov) ov.remove(); };
    sc.onerror = function () { if (ov) ov.remove(); };
    document.head.appendChild(sc);
  }
  function prefetchModules() {   // у владельца и сотрудников модули подгружаются заранее: вход по сохранённой сессии срабатывает мгновенно
    [['adm_sess', 'admin.js', 'DOMUSADM'], ['staff_sess', 'staff.js', 'DOMUSSTAFF']].forEach(function (m) { if (hasSess(m[0]) && !window[m[2]]) { var sc = document.createElement('script'); sc.src = m[1] + '?v=' + VER; document.head.appendChild(sc); } });
  }
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest || !e.target.closest('.verbar')) return;
    lpStop(); LPX = e.clientX; LPY = e.clientY; LP = setTimeout(function () { LP = null; openAdmin(); }, 2000);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { document.addEventListener(n, lpStop); });
  document.addEventListener('pointermove', function (e) { if (LP && (Math.abs(e.clientX - LPX) > 12 || Math.abs(e.clientY - LPY) > 12)) lpStop(); });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.verbar')) e.preventDefault(); });
  /* ---------- v1.0.3: единое окно подтверждения «Да, подтвердить / Отмена» для всех удалений, сбросов и блокировок ---------- */
  function ask(text, yes, o) {
    o = o || {}; var old = document.querySelector('.ask-lb:not(.ret-lb)'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'ask-lb'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="ask-box"><h3>' + esc(o.title || '⚠️ Подтвердите действие') + '</h3><div class="ask-t">' + esc(text) + '</div>' + (o.extra || '') + '<div class="ask-b"><button class="btn danger" data-ask="y">' + esc(o.yes || 'Да, подтвердить') + '</button><button class="btn" data-ask="n">Отмена</button></div></div>';
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-ask]'); if (e.target === el) return el.remove(); if (!b) return; if (b.getAttribute('data-ask') === 'y') { var f = el; el.remove(); yes(f); } else el.remove(); });
    document.body.appendChild(el); var nb = el.querySelector('[data-ask=n]'); if (nb) nb.focus();
  }
  /* ---------- v1.0.3: звук + баннер сверху + системное уведомление — только для авторизованной команды (посетителям не вызывается) ---------- */
  var AUDIO = null;
  function beep() { try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); var o = AUDIO.createOscillator(), g = AUDIO.createGain(), t = AUDIO.currentTime; o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.connect(g); g.connect(AUDIO.destination); o.start(); o.frequency.setValueAtTime(1175, t + 0.18); o.stop(t + 0.65); } catch (e) {} }
  function notify(txt, silent) {
    var b = document.createElement('div'); b.className = 'stf-ban'; b.setAttribute('role', 'alert'); b.innerHTML = '<img src="icons/icon-192.png" alt="DOMUS"><div><b>DOMUS</b><div>' + esc(txt) + '</div></div>'; document.body.appendChild(b); b.onclick = function () { b.remove(); }; setTimeout(function () { b.remove(); }, 7000);
    if (!silent) beep();
    try { if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') { if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (reg) { reg.showNotification('DOMUS', { body: txt, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'domus-job', silent: !!silent }); }); else new Notification('DOMUS', { body: txt, icon: 'icons/icon-192.png' }); } } catch (e) {}
  }
  /* ---------- v1.0.6: общее окно «↩️ Вернуть / Доработка» (кабинет сотрудника и админка хозяйки) ---------- */
  function shrinkSmall(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = function () { rej({ code: 'bad_photo' }); };
      fr.onload = function () { var im = new Image(); im.onerror = function () { rej({ code: 'bad_photo' }); }; im.onload = function () { var sc = Math.min(1, 900 / Math.max(im.width, im.height)), w = Math.round(im.width * sc), h = Math.round(im.height * sc), q = 0.7, d = '', cv = document.createElement('canvas'), i; for (i = 0; i < 14; i++) { cv.width = w; cv.height = h; var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(im, 0, 0, w, h); d = cv.toDataURL('image/jpeg', q); if (d.length <= 42000) return res(d); if (q > 0.4) q -= 0.1; else { w = Math.round(w * 0.82); h = Math.round(h * 0.82); } } rej({ code: 'photo_big' }); }; im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function retForm(o) {   // o.job, o.chain, o.stages (названия), o.send(data) -> Promise
    var old = document.querySelector('.ret-lb'); if (old) old.remove();
    var j = o.job, ch = o.chain || [], fi = j.stage === 'done' ? ch.length : ch.indexOf(j.stage), canChange = fi > ch.indexOf('design'), photo = '';
    var opts = ch.filter(function (k, i) { return i < fi && k !== 'prepay' && k !== 'final'; });
    var el = document.createElement('div'); el.className = 'ask-lb ret-lb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="ask-box ret-box"><h3>↩️ Вернуть / Доработка · ' + esc(j.id) + '</h3><div class="muted">' + esc(j.client || '') + '</div>' +
      '<label class="ret-r"><input type="radio" name="ret-w" value="change"' + (canChange ? ' checked' : ' disabled') + '><span>📝 Изменение от заказчика <i class="muted">(возврат в Дизайн; не ошибка сотрудника)</i></span></label>' +
      '<label class="ret-r"><input type="radio" name="ret-w" value="defect"' + (canChange ? '' : ' checked') + (opts.length ? '' : ' disabled') + '><span>⚠️ Ошибка / Брак этапа</span></label>' +
      '<div id="ret-st" style="display:' + (canChange ? 'none' : 'block') + '"><label>Виновный этап</label><select id="ret-sel">' + opts.map(function (k) { return '<option value="' + esc(k) + '">' + esc((o.stages || {})[k] || k) + '</option>'; }).join('') + '</select></div>' +
      '<label>Причина и комментарий (обязательно)</label><textarea id="ret-c" rows="3" maxlength="300" placeholder="Что нужно исправить"></textarea>' +
      '<label>Фото брака (по желанию)<input type="file" accept="image/*" id="ret-f"></label><div id="ret-pv"></div><div id="ret-e" class="err" style="display:none"></div>' +
      '<div class="ask-b"><button class="btn danger" id="ret-go">↩️ Вернуть заказ</button><button class="btn" id="ret-no">Отмена</button></div></div>';
    function q(x) { return el.querySelector(x); }
    function why() { var r = el.querySelector('input[name=ret-w]:checked'); return r ? r.value : 'change'; }
    el.addEventListener('change', function (e) {
      if (e.target.name === 'ret-w') q('#ret-st').style.display = why() === 'defect' ? 'block' : 'none';
      if (e.target.id === 'ret-f') { var f = e.target.files && e.target.files[0]; if (!f) { photo = ''; q('#ret-pv').innerHTML = ''; return; } shrinkSmall(f).then(function (d) { photo = d; q('#ret-pv').innerHTML = '<img class="cprev" src="' + d + '" alt="Фото брака">'; }, function (er) { q('#ret-pv').innerHTML = '<div class="err">' + esc(errText(er)) + '</div>'; }); }
    });
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.id === 'ret-no') return el.remove();
      if (e.target.id !== 'ret-go') return;
      var cm = q('#ret-c').value.trim(), er = q('#ret-e'); er.style.display = 'none';
      if (cm.length < 3) { er.textContent = 'Напишите причину возврата.'; er.style.display = 'block'; return; }
      var d = { reason: why(), stage: why() === 'defect' ? q('#ret-sel').value : 'design', comment: cm, photo: photo };
      ask('Вернуть заказ ' + j.id + ' на доработку: ' + (d.reason === 'defect' ? 'ошибка этапа «' + ((o.stages || {})[d.stage] || d.stage) + '»' : 'изменение от заказчика') + '?', function () {
        var b = q('#ret-go'); if (b) b.disabled = true;
        o.send(d).then(function () { el.remove(); }, function (x) { if (b) b.disabled = false; er.textContent = errText(x); er.style.display = 'block'; });
      }, { yes: 'Да, вернуть' });
    });
    document.body.appendChild(el);
  }
  window.DOMUS = { retForm: retForm, shrink: shrinkSmall, notify: notify, ask: ask, S: S, api: api, ls: ls, esc: esc, money: money, errText: errText, ERR: ERR, VER: VER, hydrate: hydrate, loadPhoto: loadPhoto, render: render, loadShop: loadShop, subsOf: subsOf };
  function boot() {
    upInit(); loadChlog(); setTimeout(prefetchModules, 600);
    if (/^#cab\b/.test(location.hash)) setTimeout(function () { openLazy('DOMUSSTAFF', 'staff.js'); }, 400);   // ссылка из Telegram-уведомления
    var th = ls('theme'); setTheme(th === 'light' || th === 'dark' ? th : 'emerald');
    var vv = ls('vmode'); S.view = ['grid', 'list', 'big', 'reels'].indexOf(vv) >= 0 ? vv : 'grid'; S.hdr = ls('hdr') === 1;
    var pz0 = ls('prize'); S.prize = pz0 && pz0.exp > Date.now() ? pz0 : null;
    S.favs = ls('favs') || []; S.cart = ls('cart') || {}; S.addons = ls('addons') || {}; S.singles = ls('singles') || {};
    var dr = ls('draft'); if (dr) { S.form = Object.assign({ kind: 'pickup' }, dr); S.form.gift = S.form.gift || {}; }
    applyConfig(ls('cfg'));
    var cached = ls('shop'); if (cached) S.shop = cached;
    if (/^#g=/.test(location.hash)) { S.hl = location.hash.slice(3); S.tab = 'more'; S.sub = 'gallery'; }
    var dm = /^#nabor-(.+)$/.exec(location.hash); if (dm) S.deep = decodeURIComponent(dm[1]);
    if (S.shop || S.hl) render(); else $('#app').innerHTML = '<div class="boot">🪑 Загружаем витрину…</div>';
    if (S.sub === 'gallery') { var cg = ls('gallery'); if (cg) S.gal = cg; }
    tryDeep();
    fetch('config.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (c) {
      if (c) { applyConfig(c); ls('cfg', c); }
      var day = localDay(); if (ls('visit') !== day && CFG.gateway) { ls('visit', day); track('visit'); }
      return loadShop();
    }).then(function () {
      S.favs = S.favs.filter(prod); if (S.shop) { for (var k in S.cart) if (!prod(k)) delete S.cart[k]; }
      var ae = document.activeElement; if (!(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
      if (S.sub === 'gallery') loadGallery();
      tryDeep(true);
      watchSW();
      var seenV = ls('seenVer'); if (seenV !== VER) { ls('seenVer', VER); if (seenV) showNews(); }
    });
  }
  boot();
})();
