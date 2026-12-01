/* DOMUS • Мебельная студия — кабинет сотрудника v1.0.6.
   Вход по личному паролю, обязательное соглашение о конфиденциальности, пул заказов 🔴→🟡→🟢,
   бухгалтерия для роли с правом на кассу, уведомления со звуком — только для авторизованной команды. */
(function () {
  'use strict';
  var H = window.DOMUS; if (!H) return;
  var esc = H.esc, ST = null, root = null, POLL = null, JOBS = null, MONEY = null, TAB = 'jobs', PER = 'month', SINCE = 0, AC = null;
  
  var DST = [['maybe', '🤔 Возможный заказ'], ['pre', '📝 Предзаказ (Замер/Проект)'], ['work', '🛠️ В работе (Аванс внесён)'], ['sold', '✅ Продано (Оплачено)']];
  var STX = { stf_auth: 'Сессия закончилась — войдите снова. Уведомления в Telegram продолжат приходить.', stf_bad: 'Пароль не подошёл.', need_nda: 'Сначала подтвердите соглашение о конфиденциальности.', no_access: 'Нет доступа к этому разделу.', job_taken: 'Этот заказ уже взял другой сотрудник.', no_job: 'Заказ не найден.', need_photo: 'Приложите фото этапа — без него этап не завершить.', too_many: 'Слишком много попыток. Подождите минуту.' };
  function etx(e) { return STX[e && e.code] || H.errText(e); }
  function $(s) { return root.querySelector(s); }
  function mny(n) { return H.money(n) + ' ₸'; }
  function dur(ms) { if (!(ms > 0)) return '—'; var m = Math.round(ms / 60000); if (m < 1) return 'меньше минуты'; var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); m = m % 60; return ((d ? d + ' д ' : '') + (h ? h + ' ч ' : '') + (m && !d ? m + ' мин' : '')).trim() || '—'; }
  function fmtRu(s) { var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(String(s)); return m ? m[3] + '.' + m[2] + '.' + m[1] + ' ' + m[4] : String(s); }
  function call(a, d) { return H.api(a, Object.assign({ t: ST && ST.t }, d || {})).catch(function (e) { if (e && e.code === 'stf_auth') { drop(); loginUI(STX.stf_auth); } throw e; }); }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:12px;z-index:120;max-width:90vw'; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2800); }
  function sload() { var v = H.ls('staff_sess'); if (v && v.t && v.exp > Date.now()) return v; if (v) H.ls('staff_sess', null); return null; }
  function drop() { ST = null; H.ls('staff_sess', null); stopPoll(); }
  function shell() {
    if (root) return; root = document.createElement('div'); root.className = 'stf-lb'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Кабинет сотрудника DOMUS');
    document.body.appendChild(root); document.documentElement.classList.add('ctor-open'); root.addEventListener('click', onClick); root.addEventListener('change', onChange);
  }
  function close() { stopPoll(); if (root) { root.remove(); root = null; } document.documentElement.classList.remove('ctor-open'); }
  function pw(id) { return '<div class="pwrow"><input id="' + id + '" type="password" autocomplete="off" placeholder="Личный пароль"></div>'; }
  /* ---------- вход ---------- */
  function loginUI(note) {
    shell();
    root.innerHTML = '<div class="stf-in"><div class="stf-hd"><button class="chip" data-s="close">← Назад</button><b>👷 Кабинет сотрудника DOMUS</b><button class="chip" data-s="close">✕ Закрыть</button></div><div class="box"><p class="muted">Введите личный пароль, который выдала хозяйка студии.</p>' + (note ? '<div class="err">' + esc(note) + '</div>' : '') + pw('sf-pw') +
      '<p class="muted">Срок авто-входа на этом устройстве задаёт хозяйка студии.</p><div id="sf-err"></div><button class="btn pri" data-s="login">Войти</button></div></div>';
    var i = $('#sf-pw'); if (i) i.addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });
  }
  function doLogin() {
    var p = $('#sf-pw').value, b = $('[data-s=login]'); if (!p) { $('#sf-err').innerHTML = '<div class="err">Введите пароль.</div>'; return; }
    b.disabled = true;
    H.api('staff_login', { pw: p }).then(function (r) {
      ST = { t: r.token, me: r.me, nda: r.nda }; if (r.trust === 'none') H.ls('staff_sess', null); else H.ls('staff_sess', { t: r.token, exp: r.expiresAt }); H.ls('is_admin_device', 1); H.ls('team', 1);   // с этого устройства статистика больше не считается
      if (r.needNda) ndaUI(); else enter();
    }, function (e) { b.disabled = false; $('#sf-err').innerHTML = '<div class="err">' + esc(etx(e)) + '</div>'; });
  }
  /* ---------- соглашение о конфиденциальности ---------- */
  function ndaUI() {
    root.innerHTML = '<div class="stf-in"><div class="box"><h2>🔒 Внутреннее соглашение о конфиденциальности студии DOMUS</h2><div class="stf-nda" tabindex="0">' + esc(ST.nda || '') + '</div>' +
      '<label class="ctor-cons"><input type="checkbox" id="nda-ok"><span>Я ознакомился и обязуюсь соблюдать конфиденциальность данных клиентов и студии DOMUS</span></label><button class="btn pri" id="nda-go" data-s="agree" disabled>Подтвердить и войти</button><button class="btn" data-s="logout">Выйти</button><div id="nda-err"></div></div></div>';
  }
  function agree(b) { b.disabled = true; call('staff_agree', { ok: true }).then(function () { enter(); }, function (e) { b.disabled = false; $('#nda-err').innerHTML = '<div class="err">' + esc(etx(e)) + '</div>'; }); }
  /* ---------- кабинет ---------- */
  function keep() { var v = sload(); if (v && ST && ST.me && ST.role) H.ls('staff_sess', { t: v.t, exp: v.exp, me: ST.me, role: ST.role }); }   // кэш кабинета для мгновенного открытия
  function enter() {
    call('staff_me').then(function (r) {
      ST.me = r.me; ST.role = r.role; if (r.needNda) { ST.nda = r.nda; return ndaUI(); }
      keep(); TAB = (ST.role.stages && ST.role.stages.length) || +ST.role.deals ? 'jobs' : (+ST.role.money ? 'money' : 'set'); draw(); startPoll();
    }, function (e) { loginUI(etx(e)); });
  }
  function resume() {   // v1.0.6: сначала localStorage — кабинет открывается сразу, сеть проверяет сессию уже в фоне
    var v = sload(); ST = { t: v.t, me: v.me, role: v.role };
    TAB = (ST.role.stages && ST.role.stages.length) || +ST.role.deals ? 'jobs' : (+ST.role.money ? 'money' : 'set'); draw(); startPoll();
    call('staff_me').then(function (r) { ST.me = r.me; ST.role = r.role; if (r.needNda) { ST.nda = r.nda; stopPoll(); return ndaUI(); } keep(); }, function (e) { if (!(e && e.code === 'stf_auth')) toast('Нет связи — кабинет открыт из сохранённого входа.'); });
  }
  function draw() {
    var r = ST.role, tabs = [];
    if ((r.stages && r.stages.length) || +r.deals) tabs.push(['jobs', '📋 Сделки']); if (+r.money) tabs.push(['money', '💰 Бухгалтерия и Касса']); tabs.push(['set', '🔔 Уведомления']);
    root.innerHTML = '<div class="stf-in"><div class="stf-hd"><div><b>👷 ' + esc(ST.me.name) + '</b><div class="muted">' + esc(ST.me.roleTitle) + ' · ✅ соглашение: ' + esc(fmtRu(ST.me.agreed || '')) + '</div></div><div><button class="chip" data-s="close">← Назад</button> <button class="chip" data-s="close">✕</button> <button class="chip" data-s="logout">🚪 Выйти</button></div></div>' +
      '<div class="chips">' + tabs.map(function (t) { return '<button class="chip' + (TAB === t[0] ? ' on' : '') + '" data-s="tab" data-p="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="sf-main"></div></div>';
    body();
  }
  function body() { if (TAB === 'jobs') jobsLoad(); else if (TAB === 'money') moneyLoad(); else setDraw(); }
  /* --- сделки: пул роли --- */
  function jobsLoad() {
    var m = $('#sf-main'); if (m && !JOBS) m.innerHTML = '<p class="muted">⏳ Загружаю…</p>';
    call('staff_jobs').then(function (r) { JOBS = r; jobsDraw(); }, function (e) { if (m) m.innerHTML = '<div class="err">' + esc(etx(e)) + '</div>'; });
  }
  function times(j, st) { var l = j.log[st] || {}; return (l.take ? '⏱ отклик ' + dur(l.take - l.pool) : '⏳ ждёт ' + dur(JOBS.now - l.pool)) + (l.done ? ' · выполнение ' + dur(l.done - l.take) : ''); }
  function plates(j) {
    return (j.ret && j.ret.stage === j.stage ? '<div class="plate warn">⚠️ Возврат / Переделка' + (j.ret.type === 'defect' ? '' : ' (изменение от заказчика)') + ': ' + esc(j.ret.comment) + '</div>' : '') +
      (j.ret && j.ret.type === 'change' && j.stage === 'design' ? '' : '') + (j.fixed && j.fixNote ? '<div class="plate ok">' + esc(j.fixNote) + '</div>' : '');
  }
  function payBox(j, st) {
    var p = j.pay || { total: 0, paid: 0, due: 0 };
    return '<div class="box pay-box"><div class="plate pay">' + (st === 'prepay' ? '💳 Ждёт предоплаты / задатка' : '💰 Ждёт окончательного расчёта') + (j.paid100 && st === 'final' ? ' · оплачено 100%' : '') + '</div>' +
      '<div class="muted">Сумма заказа: ' + mny(p.total) + ' · внесено: ' + mny(p.paid) + ' · остаток: ' + mny(p.due) + '</div>' +
      (p.total ? '' : '<label>Сумма заказа, ₸<input id="pt-' + esc(j.id) + '" inputmode="numeric" maxlength="12"></label>') +
      '<label>' + (st === 'prepay' ? 'Сумма аванса, ₸' : 'Остаток к оплате, ₸') + '<input id="pa-' + esc(j.id) + '" inputmode="numeric" maxlength="12" value="' + (st === 'final' && p.due ? p.due : '') + '"></label>' +
      '<div id="pe-' + esc(j.id) + '"></div>' +
      (st === 'prepay' ? '<button class="btn pri" data-s="pay" data-m="adv" data-id="' + esc(j.id) + '">✅ Предоплата получена — в Цех!</button><button class="btn" data-s="pay" data-m="full" data-id="' + esc(j.id) + '">💯 Оплачено 100%</button>' : '<button class="btn pri" data-s="pay" data-m="close" data-id="' + esc(j.id) + '">🎉 Оплачено и закрыто</button>') + '</div>';
  }
  function jcard(j, kind) {
    var st = kind !== 'done' ? j.stage : (Object.keys(j.log).filter(function (k) { return k.charAt(0) !== '_' && j.log[k] && j.log[k].by === ST.me.id; }).pop() || j.stage), moneyStage = (j.stage === 'prepay' || j.stage === 'final') && kind !== 'done';
    var fixMine = kind === 'mine' && j.ret && j.ret.type === 'defect' && j.ret.stage === j.stage;
    return '<div class="box stf-job"><b>' + (j.st === 'red' ? '🔴' : j.st === 'yellow' ? '🟡' : '🟢') + ' ' + esc(j.id) + ' · ' + esc(j.client || '—') + '</b>' + (j.phone ? ' · <a href="https://wa.me/' + esc(j.phone) + '" target="_blank" rel="noopener">+' + esc(j.phone) + '</a>' : '') + '<div class="muted pre">' + esc(String(j.summary || '').slice(0, 500)) + '</div>' + plates(j) + (j.stage === 'workshop' && j.st === 'red' ? '<div><b>🔴 Свободно / ждёт распила</b></div>' : '') + '<div class="muted">' + esc(JOBS.stages[st] || st) + ': ' + times(j, st) + '</div>' +
      (kind === 'free' && moneyStage && JOBS.role.money ? payBox(j, j.stage) : '') +
      (kind === 'free' && !moneyStage ? '<button class="btn pri" data-s="take" data-id="' + esc(j.id) + '">✋ Беру в работу</button>' : '') +
      (fixMine ? '<label>Что исправлено (по желанию)<input id="fx-' + esc(j.id) + '" maxlength="200"></label><button class="btn wa" data-s="fixed" data-id="' + esc(j.id) + '">✅ Исправлено — вернуть в работу</button>' : '') +
      (kind === 'mine' && !fixMine && !moneyStage ? '<label>Фото результата (листок замера / 3D-рендер / готовая мебель)<input type="file" accept="image/*" data-s="jphoto" data-id="' + esc(j.id) + '"></label><div id="jp-' + esc(j.id) + '"></div><button class="btn wa" data-s="done" data-id="' + esc(j.id) + '">✅ Этап выполнен — передать дальше</button>' : '') +
      (kind !== 'done' ? '<button class="btn ret" data-s="ret" data-id="' + esc(j.id) + '">↩️ Вернуть / Доработка</button>' : '') + '</div>';
  }
  function jobsDraw() {
    var m = $('#sf-main'); if (!m || TAB !== 'jobs') return; var r = JOBS;
    m.innerHTML = '<p class="muted">🔴 свободно · 🟡 в работе · 🟢 сдано. Свободный заказ может взять только один сотрудник должности — первый нажавший.</p><button class="chip" data-s="refresh">🔄 Обновить</button>' +
      '<h3>🔴 Свободные (' + r.free.length + ')</h3>' + (r.free.length ? r.free.map(function (j) { return jcard(j, 'free'); }).join('') : '<p class="muted">Свободных заказов нет.</p>') +
      '<h3>🟡 Мои в работе (' + r.mine.length + ')</h3>' + (r.mine.length ? r.mine.map(function (j) { return jcard(j, 'mine'); }).join('') : '<p class="muted">Вы пока ничего не взяли.</p>') +
      '<h3>🟢 Мои выполненные</h3>' + (r.done.length ? r.done.map(function (j) { return jcard(j, 'done'); }).join('') : '<p class="muted">Пока пусто.</p>');
  }
  var PH = {};
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = function () { rej({ code: 'bad_photo' }); };
      fr.onload = function () { var im = new Image(); im.onerror = function () { rej({ code: 'bad_photo' }); }; im.onload = function () { var sc = Math.min(1, 900 / Math.max(im.width, im.height)), w = Math.round(im.width * sc), h = Math.round(im.height * sc), q = 0.7, d = '', cv = document.createElement('canvas'), i; for (i = 0; i < 14; i++) { cv.width = w; cv.height = h; var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(im, 0, 0, w, h); d = cv.toDataURL('image/jpeg', q); if (d.length <= 42000) return res(d); if (q > 0.4) q -= 0.1; else { w = Math.round(w * 0.82); h = Math.round(h * 0.82); } } rej({ code: 'photo_big' }); }; im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function takeJob(b) { b.disabled = true; call('staff_take', { id: b.getAttribute('data-id') }).then(function () { JOBS = null; toast('🟡 Заказ закреплён за вами'); jobsLoad(); }, function (e) { b.disabled = false; toast(etx(e)); JOBS = null; jobsLoad(); }); }
  function doneJob(b) {
    var id = b.getAttribute('data-id'); if (!PH[id]) return toast(STX.need_photo); b.disabled = true;
    call('staff_done', { id: id, photo: PH[id] }).then(function () { delete PH[id]; JOBS = null; toast('✅ Этап сдан, заказ ушёл дальше'); jobsLoad(); }, function (e) { b.disabled = false; toast(etx(e)); });
  }
  function payJob(b) {
    var id = b.getAttribute('data-id'), m = b.getAttribute('data-m'), a = $('#pa-' + id), tt = $('#pt-' + id), er = $('#pe-' + id); b.disabled = true; if (er) er.innerHTML = '';
    call('staff_pay', { id: id, mode: m, amount: a ? a.value : '', total: tt ? tt.value : '' }).then(function () { JOBS = null; toast(m === 'close' ? '🎉 Заказ оплачен и закрыт' : '✅ Оплата внесена — заказ ушёл дальше'); jobsLoad(); }, function (e) { b.disabled = false; if (er) er.innerHTML = '<div class="err">' + esc(e && e.code === 'not_paid' ? 'Не хватает ' + mny(e.left) + ' до суммы заказа — внесите остаток.' : etx(e)) + '</div>'; });
  }
  function fixJob(b) { var id = b.getAttribute('data-id'), f = $('#fx-' + id); b.disabled = true; call('staff_fixed', { id: id, note: f ? f.value : '' }).then(function () { JOBS = null; toast('✅ Исправлено — заказ вернулся в работу'); jobsLoad(); }, function (e) { b.disabled = false; toast(etx(e)); }); }
  function retJob(b) {
    var id = b.getAttribute('data-id'), all = JOBS.free.concat(JOBS.mine), j = all.filter(function (x) { return x.id === id; })[0]; if (!j) return;
    H.retForm({ job: j, chain: JOBS.chain, stages: JOBS.stages, send: function (d) { return call('staff_return', Object.assign({ id: id }, d)).then(function () { JOBS = null; toast('↩️ Заказ возвращён на доработку'); jobsLoad(); }); } });
  }
  /* --- бухгалтерия и касса (только должность с правом) --- */
  function moneyLoad() { var m = $('#sf-main'); m.innerHTML = '<p class="muted">⏳ Загружаю…</p>'; call('staff_money').then(function (r) { MONEY = r; moneyDraw(); }, function (e) { m.innerHTML = '<div class="err">' + esc(etx(e)) + '</div>'; }); }
  function moneyDraw() {
    var r = MONEY, m = $('#sf-main'), sm = r.summary[PER] || r.summary.month; if (!m || TAB !== 'money') return;
    m.innerHTML = '<div class="chips">' + Object.keys(r.names).map(function (k) { return '<button class="chip' + (PER === k ? ' on' : '') + '" data-s="per" data-p="' + k + '">' + esc(r.names[k]) + '</button>'; }).join('') + '</div>' +
      '<div class="box"><b>' + mny(sm.revenue) + '</b> выручка · <b>' + mny(sm.advances) + '</b> авансы · <b>' + mny(sm.due) + '</b> ожидаемые доплаты · <b>' + mny(sm.expenses) + '</b> расходы<br><b>Чистая прибыль: ' + mny(sm.profit) + '</b></div>' +
      '<div class="box"><h3>➖ Расход студии</h3><input id="ex-t" maxlength="80" placeholder="Статья (аренда, материал…)"><input id="ex-a" type="number" inputmode="numeric" min="1" placeholder="Сумма, ₸"><button class="btn pri" data-s="expadd">Записать расход</button></div>' +
      '<h3>Сделки</h3>' + (r.deals.length ? r.deals.slice(0, 40).map(function (d) {
        return '<div class="box"><b>' + esc(d.client || ('+' + d.phone)) + '</b> · ' + esc(d.item || '—') + '<div class="muted">Сумма ' + mny(d.total) + ' · аванс ' + mny(d.paid) + ' · остаток <b>' + mny(Math.max(0, d.total - d.paid)) + '</b></div><div class="chips wrap">' + DST.map(function (x) { return '<button class="chip' + (d.status === x[0] ? ' on' : '') + '" data-s="dst" data-id="' + esc(d.id) + '" data-p="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>';
      }).join('') : '<p class="muted">Сделок пока нет.</p>') +
      '<h3>Расходы</h3>' + r.expenses.slice(0, 30).map(function (x) { return '<div class="box">' + esc(String(x.created).slice(0, 10)) + ' · ' + esc(x.item) + ' · <b>' + mny(x.total) + '</b> <button class="chip" data-s="exdel" data-id="' + esc(x.id) + '">🗑</button></div>'; }).join('');
  }
  function dealPayload(d, over) { return Object.assign({ id: d.id, kind: 'deal', status: d.status, client: d.client, phone: d.phone, item: d.item, total: d.total, paid: d.paid, cost: d.cost, measure: d.measure, install: d.install, note: d.note, src: d.src }, over || {}); }
  function setStatus(t) {
    var id = t.getAttribute('data-id'), st = t.getAttribute('data-p'), d = MONEY.deals.filter(function (x) { return x.id === id; })[0]; if (!d || d.status === st) return;
    if (st === 'sold' && d.total > d.paid && !confirm('Остаток ' + mny(d.total - d.paid) + ' не внесён. Закрыть как «Оплачено»?')) return;
    call('staff_dealSave', dealPayload(d, { status: st, paid: st === 'sold' && d.paid < d.total ? d.total : d.paid })).then(function () { moneyLoad(); }, function (e) { toast(etx(e)); });
  }
  /* --- обновления для команды и уведомления --- */
  function permTxt() { return !('Notification' in window) ? 'не поддерживается этим браузером' : Notification.permission === 'granted' ? 'включены' : Notification.permission === 'denied' ? 'запрещены в настройках браузера' : 'ещё не включены'; }
  function setDraw() {
    var m = $('#sf-main'); m.innerHTML = '<div class="box"><h3>🔔 Уведомления о заказах</h3><p class="muted">Только для команды. Звук и баннер с иконкой DOMUS приходят о новых заказах и смене этапов вашей должности. Посетителям сайта уведомления не показываются и не запрашиваются.</p><p>Статус на этом устройстве: <b>' + permTxt() + '</b></p><button class="btn pri" data-s="perm">🔔 Включить уведомления на этом устройстве</button><button class="btn" data-s="test">🔊 Проверить звук и баннер</button><button class="btn" data-s="tgtest">📨 Проверить Telegram</button>' +
      '<label class="ctor-cons"><input type="checkbox" id="q-on"' + (ST.me.quiet !== false ? ' checked' : '') + ' data-s="quiet"><span>🌙 Ночной тихий режим 22:00–08:00 (без звука и без дубля в Telegram)</span></label>' +
      '<p class="muted">Дубль в Telegram приходит, если хозяйка указала ваш Telegram ID — он работает и когда сессия входа закончилась. Баннер и звук в приложении работают, пока приложение открыто и вы вошли.</p></div>';
  }
  function beep() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.35, AC.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.6); o.connect(g); g.connect(AC.destination); o.start(); o.frequency.setValueAtTime(1175, AC.currentTime + 0.18); o.stop(AC.currentTime + 0.65); } catch (e) {} }
  function banner(txt, silent) {
    var b = document.createElement('div'); b.className = 'stf-ban'; b.setAttribute('role', 'alert'); b.innerHTML = '<img src="icons/icon-192.png" alt="DOMUS"><div><b>DOMUS</b><div>' + esc(txt) + '</div></div>'; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 7000); b.onclick = function () { b.remove(); };
    if (!silent) beep();
    try { if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') { if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (reg) { reg.showNotification('DOMUS', { body: txt, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'domus-job', silent: !!silent }); }); else new Notification('DOMUS', { body: txt, icon: 'icons/icon-192.png' }); } } catch (e) {}
  }
  function poll() {
    if (!ST) return;
    H.api('staff_poll', { t: ST.t, since: SINCE }).then(function (r) {
      var first = !SINCE; SINCE = r.now;
      if (first) return;
      r.events.forEach(function (ev) { banner(ev.txt, r.quiet); });
      if (r.events.length && TAB === 'jobs') { JOBS = null; jobsLoad(); }
    }, function (e) { if (e && e.code === 'stf_auth') { drop(); if (root) loginUI(STX.stf_auth); } });
  }
  function startPoll() { stopPoll(); SINCE = 0; poll(); POLL = setInterval(poll, 30000); }
  function stopPoll() { if (POLL) { clearInterval(POLL); POLL = null; } }
  function onChange(e) {
    var t = e.target, s = t.getAttribute && t.getAttribute('data-s');
    if (t.id === 'nda-ok') { $('#nda-go').disabled = !t.checked; return; }   // кнопка активна только после галочки
    if (s === 'jphoto') { var id = t.getAttribute('data-id'), f = t.files && t.files[0], pv = $('#jp-' + id); if (!f) return; shrink(f).then(function (d) { PH[id] = d; pv.innerHTML = '<img class="cprev" src="' + d + '" alt="Фото этапа">'; }, function (er) { pv.innerHTML = '<div class="err">' + esc(etx(er)) + '</div>'; }); }
    if (s === 'quiet') { call('staff_quiet', { on: t.checked }).then(function (r) { ST.me.quiet = r.quiet; toast(r.quiet ? '🌙 Тихий режим включён' : '🔔 Тихий режим выключен'); }, function (er) { toast(etx(er)); }); }
  }
  function onClick(e) {
    var t = e.target.closest('[data-s]'); if (!t || t.tagName === 'INPUT') return; var s = t.getAttribute('data-s');
    if (s === 'close') return close();
    if (s === 'login') return doLogin();
    if (s === 'agree') return agree(t);
    if (s === 'logout') { H.api('staff_logout', { t: ST && ST.t }).then(function () {}, function () {}); drop(); return loginUI(); }
    if (s === 'tab') { TAB = t.getAttribute('data-p'); return draw(); }
    if (s === 'refresh') { JOBS = null; return jobsLoad(); }
    if (s === 'take') return takeJob(t);
    if (s === 'done') return doneJob(t);
    if (s === 'pay') return payJob(t);
    if (s === 'fixed') return fixJob(t);
    if (s === 'ret') return retJob(t);
    if (s === 'per') { PER = t.getAttribute('data-p'); return moneyDraw(); }
    if (s === 'dst') return setStatus(t);
    if (s === 'expadd') { var tt = $('#ex-t').value, a = $('#ex-a').value; t.disabled = true; return call('staff_dealSave', { kind: 'expense', status: '', item: tt, total: a }).then(function () { moneyLoad(); toast('✅ Расход записан'); }, function (er) { t.disabled = false; toast(etx(er)); }); }
    if (s === 'exdel') { var xid = t.getAttribute('data-id'); return H.ask('Удалить запись о расходе ' + xid + '? Это нельзя отменить.', function () { call('staff_dealDel', { id: xid }).then(function () { moneyLoad(); }, function (er) { toast(etx(er)); }); }); }
    if (s === 'perm') { if (!('Notification' in window)) return toast('Браузер не поддерживает уведомления.'); return Notification.requestPermission().then(function (p) { if (p === 'granted') call('staff_push', { sub: { perm: 'granted' } }).then(function () {}, function () {}); setDraw(); beep(); }); }
    if (s === 'test') { banner('Проверка: так будет выглядеть новый заказ 🔴'); }
    if (s === 'tgtest') { t.disabled = true; return call('staff_tgTest').then(function (r) { t.disabled = false; toast(r.sent ? '✅ Сообщение пришло в Telegram' : '⚠️ ' + r.err); }, function (er) { t.disabled = false; toast(etx(er)); }); }
  }
  function open() {
    shell(); var v = sload();
    if (v && v.me && v.role) resume(); else if (v) { ST = { t: v.t }; enter(); } else loginUI();
  }
  window.DOMUSSTAFF = { open: open };
})();
