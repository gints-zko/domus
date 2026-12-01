/* DOMUS • Мебельная студия — визуальный конструктор мебели v1.0.6.
   Живой SVG-чертёж, расчёт «от/до», три комплектации, заявка в Telegram-бот и воронку «Сделки».
   Подключается по требованию (кнопка «🧩 Конструктор мебели»). */
(function () {
  'use strict';
  var H = window.DOMUS; if (!H) return;
  var esc = H.esc;
  /* ---------- каталог изделий: группа, название, поля (a,b,c — длины стен, h — высота, d — глубина) ---------- */
  var T = {
    kstr: { n: 'Прямая', ico: '🍳', kit: 1, L: ['a'], a: 3000, h: 2400, d: 600 },
    kcor: { n: 'Угловая', ico: '🍳', kit: 1, L: ['a', 'b'], a: 2800, b: 2200, h: 2400, d: 600 },
    kU: { n: 'П-образная', ico: '🍳', kit: 1, L: ['a', 'b', 'c'], a: 2800, b: 2400, c: 2800, h: 2400, d: 600 },
    wswing: { n: 'Распашной', ico: '🚪', L: ['a'], a: 1800, h: 2400, d: 600 },
    wslide: { n: 'Купе', ico: '🚪', L: ['a'], a: 2000, h: 2400, d: 600 },
    wmezz: { n: 'С антресолью', ico: '🚪', L: ['a'], a: 2000, h: 2700, d: 600 },
    ward: { n: 'Гардеробная', ico: '👗', L: ['a'], a: 2200, h: 2400, d: 1200 },
    hall: { n: 'Прихожая', ico: '🧥', L: ['a'], a: 1500, h: 2300, d: 400 },
    tv: { n: 'ТВ-зона', ico: '📺', L: ['a'], a: 2400, h: 2200, d: 450 },
    tumba: { n: 'Тумба', ico: '🗄️', L: ['a'], a: 1200, h: 600, d: 400 },
    bath: { n: 'Ванная', ico: '🛁', L: ['a'], a: 1000, h: 2000, d: 500 },
    bed: { n: 'Спальня', ico: '🛏️', L: ['a'], a: 2200, h: 2400, d: 600 },
    kids: { n: 'Детская', ico: '🧸', L: ['a'], a: 2000, h: 2400, d: 550 },
    office: { n: 'Офис', ico: '💼', L: ['a'], a: 2000, h: 2200, d: 500 }
  };
  var GROUPS = [
    ['kit', '🍳 Кухни', ['kstr', 'kcor', 'kU']],
    ['wrd', '🚪 Шкафы', ['wswing', 'wslide', 'wmezz']],
    ['hall', '👗 Гардеробные и прихожие', ['ward', 'hall']],
    ['tv', '📺 Тумбы и ТВ-зоны', ['tv', 'tumba']]
  ];
  var EXTRA = [['bath', 'Ванная'], ['bed', 'Спальня'], ['kids', 'Детская'], ['office', 'Офис']];
  var FNAME = { a: 'Длина / ширина, мм', b: 'Вторая стена, мм', c: 'Третья стена, мм', h: 'Высота, мм', d: 'Глубина, мм' };
  var KITN = { basic: 'Базовый', opt: 'Оптимум', prem: 'Премиум' };
  var KITD = { basic: 'ЛДСП, стандартная фурнитура', opt: 'МДФ-плёнка, доводчики, LED по желанию', prem: 'МДФ-эмаль / шпон, Blum, премиум-фурнитура' };
  var PRESETS = [
    ['Сканди', '#f2efe9', '#d9d3c7', '#b89b72'], ['Лофт', '#4a4f55', '#2f3338', '#8a6f55'], ['Кашемир', '#c9b5a0', '#a89583', '#e7ddd0'],
    ['Минимализм', '#ffffff', '#e6e6e6', '#2b2b2b'], ['Олива и Камень', '#7d8467', '#5b6149', '#b8b4aa']
  ];
  var CPD = { rate: { kstr: 160000, kcor: 160000, kU: 160000, wswing: 190000, wslide: 230000, wmezz: 200000, ward: 210000, hall: 150000, tv: 120000, tumba: 90000, bath: 140000, bed: 130000, kids: 140000, office: 120000 }, kits: { basic: 1, opt: 1.25, prem: 1.6 }, opts: { led: 12000, soft: 15000, mezz: 35000, mirror: 25000 }, spread: [0.9, 1.15] };
  var CP = CPD;
  var S = null;   // состояние конструктора (только в памяти)
  function fresh() { return { blocks: {}, order: [], focus: '', view: 'face', col: { f: '#f2efe9', b: '#d9d3c7', t: '#b89b72' }, preset: 'Сканди', led: false, soft: false, mezz: false, mirror: false, kit: 'opt', photo: '', pocket: false, busy: false, consent: false }; }
  function $(s) { return document.querySelector('.ctor-lb ' + s); }
  function num(v, d) { v = +v; return isFinite(v) && v > 0 ? v : d; }
  function mm(n) { return Math.round(n); }
  /* ---------- расчёт ---------- */
  function lenM(k, b) { var t = T[k], s = 0; t.L.forEach(function (f) { s += num(b[f], t[f]); }); return s / 1000; }
  function blockPrice(k, b, kit) {
    var t = T[k], L = lenM(k, b), hf = t.kit ? 1 : num(b.h, t.h) / 2400, p = (CP.rate[k] || 0) * L * hf;
    if (S.led) p += (CP.opts.led || 0) * L; if (S.soft) p += (CP.opts.soft || 0) * L;
    if (S.mirror) p += (CP.opts.mirror || 0) * L; if (S.mezz) p += (CP.opts.mezz || 0) * L;
    return p * (CP.kits[kit] || 1);
  }
  function totalFor(kit) { var s = 0; S.order.forEach(function (k) { s += blockPrice(k, S.blocks[k], kit); }); return s; }
  function rng(kit) { var t = totalFor(kit), sp = CP.spread || [0.9, 1.15]; return [Math.round(t * sp[0] / 1000) * 1000, Math.round(t * sp[1] / 1000) * 1000]; }
  function money(n) { return H.money(n) + ' ₸'; }
  /* ---------- SVG-чертёж ---------- */
  function R(x, y, w, h, fill, st, ex) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" fill="' + fill + '" stroke="' + (st || 'rgba(0,0,0,.28)') + '" stroke-width="' + (ex && ex.sw || 1.1) + '"' + (ex && ex.rx ? ' rx="' + ex.rx + '"' : '') + '/>'; }
  function Ln(x1, y1, x2, y2, c, w, dash) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + (c || 'rgba(0,0,0,.35)') + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function Tx(x, y, t, sz, c, an) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (sz || 11) + '" fill="' + (c || '#555') + '" text-anchor="' + (an || 'middle') + '" font-family="Arial,Helvetica,sans-serif">' + esc(t) + '</text>'; }
  function Dim(x1, y, x2, label) { return Ln(x1, y, x2, y, '#6b6b6b', 1) + Ln(x1, y - 4, x1, y + 4, '#6b6b6b', 1) + Ln(x2, y - 4, x2, y + 4, '#6b6b6b', 1) + Tx((x1 + x2) / 2, y - 5, label, 11, '#444'); }
  function DimV(x, y1, y2, label) { return Ln(x, y1, x, y2, '#6b6b6b', 1) + Ln(x - 4, y1, x + 4, y1, '#6b6b6b', 1) + Ln(x - 4, y2, x + 4, y2, '#6b6b6b', 1) + '<text transform="translate(' + (x + 14) + ',' + ((y1 + y2) / 2) + ') rotate(-90)" font-size="11" fill="#444" text-anchor="middle" font-family="Arial,Helvetica,sans-serif">' + esc(label) + '</text>'; }
  function handleV(x, y, h) { return R(x, y, 2.4, h, 'rgba(40,40,40,.75)', 'none'); }
  function handleH(x, y, w) { return R(x, y, w, 2.4, 'rgba(40,40,40,.75)', 'none'); }
  var MIRROR = '<linearGradient id="mir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f4fb"/><stop offset=".45" stop-color="#b7d6e6"/><stop offset=".55" stop-color="#f7fcff"/><stop offset="1" stop-color="#a9c9db"/></linearGradient>';
  var GLOW = '<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>';
  /* кухонный отрезок: x,y0 — левый нижний угол в «пикселях», s — масштаб, L — длина мм */
  function kSeg(x, floor, L, s, c, o, view) {
    var w = L * s, out = '', lowH = 800 * s, plinth = 100 * s, topT = 40 * s, upY = floor - 2100 * s, upH = 700 * s, n, i, dw;
    out += R(x, floor - lowH - topT, w, lowH + topT, c.b);   // корпус нижних шкафов
    n = Math.max(1, Math.round(L / 500)); dw = w / n;
    if (view === 'face') {
      for (i = 0; i < n; i++) {
        var dr = i % 3 === 1 && L > 900;   // ящики
        if (dr) { for (var j = 0; j < 3; j++) { out += R(x + i * dw + 1, floor - lowH - topT + j * (lowH - plinth) / 3 + 2, dw - 2, (lowH - plinth) / 3 - 3, c.f); out += handleH(x + i * dw + dw * 0.3, floor - lowH - topT + j * (lowH - plinth) / 3 + 7, dw * 0.4); } }
        else { out += R(x + i * dw + 1, floor - lowH - topT + 2, dw - 2, lowH - plinth - 3, c.f); out += handleV(x + i * dw + (i % 2 ? 5 : dw - 8), floor - lowH - topT + 12, 20 * s * 2); }
        if (o.soft) out += '<circle cx="' + (x + i * dw + dw / 2).toFixed(1) + '" cy="' + (floor - plinth - 6).toFixed(1) + '" r="2.6" fill="#25837a"/>';
      }
    } else {
      out += R(x + 2, floor - lowH - topT + 3, w - 4, lowH - plinth - 5, 'rgba(255,255,255,.35)');
      out += Ln(x + 2, floor - lowH + lowH * 0.3, x + w - 2, floor - lowH + lowH * 0.3, 'rgba(0,0,0,.4)', 1.2) + Ln(x + 2, floor - lowH + lowH * 0.62, x + w - 2, floor - lowH + lowH * 0.62, 'rgba(0,0,0,.4)', 1.2);
      for (i = 1; i < n; i++) out += Ln(x + i * dw, floor - lowH - topT + 3, x + i * dw, floor - plinth - 2, 'rgba(0,0,0,.3)', 1);
    }
    out += R(x, floor - plinth, w, plinth, 'rgba(30,30,30,.82)', 'none');   // цоколь
    out += R(x - 2, floor - lowH - topT, w + 4, topT, c.t);   // столешница
    if (o.mirror) out += R(x, upY + upH, w, floor - lowH - topT - (upY + upH), 'url(#mir)');   // зеркальный фартук
    out += R(x, upY, w, upH, c.b);   // верхние шкафы
    n = Math.max(1, Math.round(L / 450)); dw = w / n;
    for (i = 0; i < n; i++) {
      if (view === 'face') { out += R(x + i * dw + 1, upY + 2, dw - 2, upH - 4, c.f); out += handleV(x + i * dw + (i % 2 ? 4 : dw - 7), upY + upH - 26, 20); if (o.soft) out += '<circle cx="' + (x + i * dw + dw / 2).toFixed(1) + '" cy="' + (upY + upH - 6).toFixed(1) + '" r="2.6" fill="#25837a"/>'; }
      else { out += R(x + i * dw + 2, upY + 3, dw - 4, upH - 6, 'rgba(255,255,255,.35)'); out += Ln(x + i * dw + 2, upY + upH * 0.5, x + (i + 1) * dw - 2, upY + upH * 0.5, 'rgba(0,0,0,.4)', 1.2); }
    }
    if (o.mezz) { out += R(x, upY - 300 * s, w, 300 * s, c.b); for (i = 0; i < n; i++) out += R(x + i * dw + 1, upY - 300 * s + 2, dw - 2, 300 * s - 3, view === 'face' ? c.f : 'rgba(255,255,255,.35)'); }
    if (o.led) out += R(x, upY + upH, w, 5, '#ffd76a', 'none') + R(x, upY + upH + 5, w, 70 * s, 'url(#glow)', 'none');
    return out;
  }
  /* шкаф / гардеробная / тумба / ТВ / ванная / спальня / детская / офис: отрезок шириной W и высотой Hh */
  function cab(k, x, floor, W, Hh, s, c, o, view) {
    var w = W * s, h = Hh * s, y = floor - h, out = '', i, n, dw;
    out += R(x, y, w, h, c.b, 'rgba(0,0,0,.4)', { sw: 1.6 });
    if (k === 'tv') {
      var low = 450 * s, tvw = Math.min(w * 0.5, 1300 * s), tvh = tvw * 0.56;
      out += R(x + 3, y + 3, w - 6, h - low - 6, 'rgba(255,255,255,.12)');
      if (o.led) out += R(x + w / 2 - tvw / 2 - 6, y + (h - low) / 2 - tvh / 2 - 6, tvw + 12, tvh + 12, 'rgba(255,225,140,.55)', 'none', { rx: 6 });
      out += R(x + w / 2 - tvw / 2, y + (h - low) / 2 - tvh / 2, tvw, tvh, '#15181c', 'rgba(0,0,0,.6)', { rx: 2 });
      var sw = (w - tvw) / 2 - 10; if (sw > 14) { [x + 5, x + w - 5 - sw].forEach(function (sx) { for (i = 0; i < 4; i++) out += R(sx, y + 10 + i * ((h - low - 20) / 4), sw, (h - low - 20) / 4 - 3, view === 'face' ? c.f : 'rgba(255,255,255,.3)'); }); }
      n = Math.max(2, Math.round(W / 600)); dw = w / n;
      for (i = 0; i < n; i++) { out += R(x + i * dw + 2, floor - low + 2, dw - 4, low - 4, view === 'face' ? c.f : 'rgba(255,255,255,.3)'); if (view === 'face') out += handleH(x + i * dw + dw * 0.3, floor - low + 8, dw * 0.4); }
      return out;
    }
    if (k === 'tumba') {
      n = Math.max(1, Math.round(W / 500)); dw = w / n;
      for (i = 0; i < n; i++) { out += R(x + i * dw + 2, y + 2, dw - 4, h - 4, view === 'face' ? c.f : 'rgba(255,255,255,.3)'); if (view === 'face') { out += Ln(x + i * dw + 2, y + h / 3, x + (i + 1) * dw - 2, y + h / 3, 'rgba(0,0,0,.3)', 1) + Ln(x + i * dw + 2, y + 2 * h / 3, x + (i + 1) * dw - 2, y + 2 * h / 3, 'rgba(0,0,0,.3)', 1) + handleH(x + i * dw + dw * 0.35, y + h / 6, dw * 0.3) + handleH(x + i * dw + dw * 0.35, y + h / 2, dw * 0.3) + handleH(x + i * dw + dw * 0.35, y + 5 * h / 6, dw * 0.3); } }
      out += R(x - 2, y - 5 * s * 2, w + 4, 5 * s * 2, c.t);
      return out;
    }
    var mz = (k === 'wmezz' || o.mezz) ? 400 * s : 0, bh = h - mz, by = y + mz;
    if (mz) { n = Math.max(2, Math.round(W / 600)); dw = w / n; out += Ln(x, by, x + w, by, 'rgba(0,0,0,.45)', 1.6); for (i = 0; i < n; i++) { out += R(x + i * dw + 1.5, y + 2, dw - 3, mz - 4, view === 'face' ? c.f : 'rgba(255,255,255,.3)'); if (view === 'face') out += handleH(x + i * dw + dw * 0.35, y + mz - 9, dw * 0.3); } }
    var slide = k === 'wslide', open = k === 'ward';
    n = slide ? (W > 2200 ? 3 : 2) : Math.max(2, Math.round(W / 450)); dw = w / n;
    if (view === 'face' && !open) {
      for (i = 0; i < n; i++) {
        var dx = slide ? x + i * (w - dw * 1.12) / Math.max(1, n - 1) : x + i * dw, ww = slide ? dw * 1.12 : dw, mir = o.mirror && i === (n > 2 ? 1 : n - 1);
        out += R(dx + 1, by + 2, ww - 2, bh - 4, mir ? 'url(#mir)' : c.f, slide ? 'rgba(0,0,0,.4)' : null);
        if (!mir) out += handleV(slide ? dx + (i % 2 ? 6 : ww - 9) : dx + (i % 2 ? 5 : ww - 8), by + bh * 0.45, 22 * 1.6);
        else out += Ln(dx + ww * 0.25, by + bh * 0.7, dx + ww * 0.55, by + bh * 0.3, 'rgba(255,255,255,.9)', 3);
        if (o.soft) out += '<circle cx="' + (dx + ww / 2).toFixed(1) + '" cy="' + (by + bh - 8).toFixed(1) + '" r="2.6" fill="#25837a"/>';
      }
      if (slide) { out += Ln(x, by + 4, x + w, by + 4, 'rgba(0,0,0,.45)', 1.4) + Ln(x, by + bh - 4, x + w, by + bh - 4, 'rgba(0,0,0,.45)', 1.4); }
    } else {
      n = open ? Math.max(2, Math.round(W / 700)) : n; dw = w / n;
      for (i = 0; i < n; i++) {
        var cx = x + i * dw; out += R(cx + 3, by + 3, dw - 6, bh - 6, 'rgba(255,255,255,.28)');
        if (i % 2 === 0) { out += Ln(cx + 8, by + bh * 0.16, cx + dw - 8, by + bh * 0.16, 'rgba(0,0,0,.55)', 2.2); for (var q = 0; q < 4; q++) { var hx = cx + 14 + q * ((dw - 28) / 3); out += '<path d="M' + hx.toFixed(1) + ' ' + (by + bh * 0.16).toFixed(1) + ' l-6 ' + (bh * 0.22).toFixed(1) + ' h12 z" fill="rgba(255,255,255,.55)" stroke="rgba(0,0,0,.3)" stroke-width=".8"/>'; } for (q = 1; q <= 2; q++) out += Ln(cx + 3, by + bh * (0.55 + q * 0.12), cx + dw - 3, by + bh * (0.55 + q * 0.12), 'rgba(0,0,0,.4)', 1.4); }
        else { for (q = 1; q <= 5; q++) out += Ln(cx + 3, by + bh * q / 6, cx + dw - 3, by + bh * q / 6, 'rgba(0,0,0,.4)', 1.4); out += R(cx + 5, by + bh - bh * 0.22, dw - 10, bh * 0.2, c.f); }
        if (i) out += Ln(cx, by + 3, cx, by + bh - 3, 'rgba(0,0,0,.4)', 1.6);
        if (o.led) out += R(cx + 3, by + 3, dw - 6, 4, '#ffd76a', 'none') + R(cx + 3, by + 7, dw - 6, 60 * s, 'url(#glow)', 'none');
      }
    }
    if (o.led && view === 'face') out += R(x, by + bh, w, 3, 'rgba(255,215,106,.9)', 'none');
    return out;
  }
  function drawSVG(k, b, o, view, forExport) {
    var t = T[k], c = S.col, VW = 640, VH = 380, mx = 46, my = 34, floor, s, out = '', W, Hh, segs = [], x;
    Hh = num(b.h, t.h);
    t.L.forEach(function (f) { segs.push([f, num(b[f], t[f])]); }); W = 0; segs.forEach(function (g) { W += g[1]; });
    var gap = segs.length > 1 ? 14 : 0, totalW = W + gap * (segs.length - 1) / 1;
    s = Math.min((VW - mx * 2) / (W + 60), (VH - my * 2 - 28) / Hh);
    floor = VH - my - 12; x = (VW - W * s - gap * (segs.length - 1)) / 2;
    out += '<defs>' + MIRROR + GLOW + '</defs>' + R(0, 0, VW, VH, '#f4f1ea', 'none') + R(0, floor, VW, VH - floor, '#cfc7b6', 'none') + Ln(0, floor, VW, floor, 'rgba(0,0,0,.4)', 1.4);
    var x0 = x;
    segs.forEach(function (g, i) {
      out += t.kit ? kSeg(x, floor, g[1], s, c, o, view) : cab(k, x, floor, g[1], Hh, s, c, o, view);
      if (segs.length > 1) out += Tx(x + g[1] * s / 2, floor + 14, 'стена ' + 'АБВ'.charAt(i) + ' · ' + mm(g[1]) + ' мм', 10, '#555');
      x += g[1] * s + gap;
      if (i < segs.length - 1) out += Tx(x - gap / 2, floor - 12, '⌐', 14, '#999');
    });
    out += Dim(x0, floor + 28, x0 + W * s + gap * (segs.length - 1), 'Всего ' + mm(totalW) + ' мм');
    out += DimV(x0 - 18, floor - Hh * s, floor, mm(Hh) + ' мм');
    out += Tx(VW - 8, 14, (t.ico + ' ' + t.n) + ' · глубина ' + mm(num(b.d, t.d)) + ' мм · ' + (view === 'face' ? 'фасад' : 'наполнение'), 11, '#555', 'end');
    var leg = (o.led ? '💡 LED ' : '') + (o.soft ? '● доводчики ' : '') + (o.mezz ? '⬆ антресоль ' : '') + (o.mirror ? '🪞 зеркало' : ''); if (leg) out += Tx(8, 14, leg, 11, '#555', 'start');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + VW + ' ' + VH + '" width="' + (forExport ? 1280 : '100%') + '" ' + (forExport ? 'height="760"' : '') + ' role="img" aria-label="Чертёж: ' + esc(t.n) + '">' + out + '</svg>';
  }
  /* ---------- интерфейс ---------- */
  function fieldsHTML(k) {
    var t = T[k], b = S.blocks[k], f = t.L.concat(['h', 'd']);
    return '<div class="ctor-blk" data-k="' + k + '"><div class="ctor-bh"><b>' + t.ico + ' ' + esc(blockTitle(k)) + '</b><button class="chip" data-c="focus" data-k="' + k + '">👁 На чертеже</button><button class="chip" data-c="rm" data-k="' + k + '" aria-label="Убрать блок">✕</button></div><div class="ctor-grid">' +
      f.map(function (x) { return '<label>' + FNAME[x] + '<input type="number" inputmode="numeric" min="300" max="9000" step="10" data-c="dim" data-k="' + k + '" data-f="' + x + '" value="' + mm(num(b[x], t[x])) + '"></label>'; }).join('') + '</div></div>';
  }
  function blockTitle(k) { var g = ''; GROUPS.forEach(function (x) { if (x[2].indexOf(k) >= 0) g = x[1].replace(/^\S+\s/, ''); }); EXTRA.forEach(function (x) { if (x[0] === k) g = x[1]; }); return (g ? g + ': ' : '') + T[k].n; }
  function build() {
    var el = document.createElement('div'); el.className = 'ctor-lb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Конструктор мебели');
    el.innerHTML = '<div class="ctor-top"><div class="ctor-hd"><button class="chip" data-c="close">← Назад</button><b>🧩 Конструктор мебели</b><button class="chip" data-c="close" aria-label="Закрыть">✕ Закрыть</button></div>' +
      '<div class="ctor-draw" id="ct-draw"></div><div class="ctor-tools"><div class="chips" id="ct-views"></div><div class="chips" id="ct-focus"></div></div></div>' +
      '<div class="ctor-body"><h3>🎨 Стиль и цвета</h3><div class="chips wrap" id="ct-pre"></div><div class="ctor-cols" id="ct-cols"></div><div class="chips wrap" id="ct-opts"></div>' +
      '<h3>1. Выберите мебель</h3><div id="ct-groups"></div><button class="btn" data-c="pocket" id="ct-pbtn">➕ Ещё мебель (Ванная, Спальня, Детская, Офис)</button><div id="ct-pocket" class="ctor-pocket"></div>' +
      '<h3>2. Размеры</h3><div id="ct-blocks"><p class="muted">Выберите изделие выше — здесь появятся размеры, а чертёж перерисуется сразу.</p></div>' +
      '<h3>3. Расчёт и комплектации</h3><div id="ct-price"></div>' +
      '<h3>4. Отправить заявку</h3><label>Ваше имя<input id="ct-name" maxlength="60" autocomplete="name"></label><label>Телефон (WhatsApp)<input id="ct-phone" type="tel" inputmode="tel" placeholder="+7 777 123 45 67" autocomplete="tel"></label>' +
      '<div class="adm-row"><label class="btn ctor-file">📸 Приложить фото стены или ниши<input id="ct-photo" type="file" accept="image/*" hidden></label></div><div id="ct-pv"></div>' +
      '<label class="ctor-cons"><input type="checkbox" id="ct-cons"><span>Я согласен(на) на обработку персональных данных (Политика ПД — во вкладке «☰ Ещё»)</span></label><div id="ct-msg"></div>' +
      '<button class="btn pri" data-c="send">📨 Отправить заявку с чертежом и расчётом</button><button class="btn" data-c="dl">🔗 Скачать картинку расчёта</button><button class="btn" data-c="close">Закрыть</button><p class="muted">Это ориентировочный расчёт. Точную стоимость назовёт мастер после бесплатного замера.</p></div>';
    document.body.appendChild(el); document.documentElement.classList.add('ctor-open');
    el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onChange);
    paintStatic(); redraw();
  }
  function paintStatic() {
    $('#ct-views').innerHTML = [['face', 'Фасад (снаружи)'], ['in', 'Наполнение']].map(function (v) { return '<button class="chip' + (S.view === v[0] ? ' on' : '') + '" data-c="view" data-v="' + v[0] + '">' + v[1] + '</button>'; }).join('');
    $('#ct-pre').innerHTML = PRESETS.map(function (p) { return '<button class="chip' + (S.preset === p[0] ? ' on' : '') + '" data-c="pre" data-n="' + esc(p[0]) + '"><i class="ctor-sw" style="background:' + p[1] + '"></i><i class="ctor-sw" style="background:' + p[2] + '"></i><i class="ctor-sw" style="background:' + p[3] + '"></i> ' + esc(p[0]) + '</button>'; }).join('');
    $('#ct-cols').innerHTML = [['f', 'Фасады'], ['b', 'Корпус'], ['t', 'Столешница']].map(function (x) { return '<label>' + x[1] + '<input type="color" data-c="col" data-f="' + x[0] + '" value="' + S.col[x[0]] + '"></label>'; }).join('');
    $('#ct-opts').innerHTML = [['led', '💡 LED-подсветка'], ['soft', '● Доводчики'], ['mezz', '⬆ Антресоль'], ['mirror', '🪞 Зеркало']].map(function (x) { return '<button class="chip' + (S[x[0]] ? ' on' : '') + '" data-c="opt" data-o="' + x[0] + '" aria-pressed="' + (S[x[0]] ? 'true' : 'false') + '">' + x[1] + '</button>'; }).join('');
    $('#ct-groups').innerHTML = GROUPS.map(function (g) { return '<div class="box ctor-g"><b>' + g[1] + '</b><div class="chips wrap">' + g[2].map(function (k) { return '<button class="chip' + (S.blocks[k] ? ' on' : '') + '" data-c="tog" data-k="' + k + '" aria-pressed="' + (S.blocks[k] ? 'true' : 'false') + '">' + esc(T[k].n) + '</button>'; }).join('') + '</div></div>'; }).join('');
    $('#ct-pocket').innerHTML = S.pocket ? EXTRA.map(function (x) { return '<label class="ctor-ck"><input type="checkbox" data-c="extra" data-k="' + x[0] + '"' + (S.blocks[x[0]] ? ' checked' : '') + '> ' + T[x[0]].ico + ' ' + x[1] + '</label>'; }).join('') : '';
    $('#ct-pbtn').textContent = (S.pocket ? '➖ Скрыть' : '➕ Ещё мебель') + ' (Ванная, Спальня, Детская, Офис)';
  }
  function redraw() {
    var k = S.focus && S.blocks[S.focus] ? S.focus : S.order[0], d = $('#ct-draw');
    if (!k) { d.innerHTML = '<div class="ctor-empty">🧩 Выберите изделие — здесь появится чертёж с размерами</div>'; }
    else d.innerHTML = drawSVG(k, S.blocks[k], S, S.view);
    $('#ct-focus').innerHTML = S.order.length > 1 ? S.order.map(function (x) { return '<button class="chip' + (x === k ? ' on' : '') + '" data-c="focus" data-k="' + x + '">' + T[x].ico + ' ' + esc(T[x].n) + '</button>'; }).join('') : '';
    paintPrice();
  }
  function paintBlocks() { $('#ct-blocks').innerHTML = S.order.length ? S.order.map(fieldsHTML).join('') : '<p class="muted">Выберите изделие выше — здесь появятся размеры, а чертёж перерисуется сразу.</p>'; }
  function paintPrice() {
    var el = $('#ct-price'); if (!el) return;
    if (!S.order.length) { el.innerHTML = '<p class="muted">Цена появится, как только вы выберете изделие.</p>'; return; }
    var r = rng(S.kit);
    el.innerHTML = '<div class="box ctor-sum"><span class="muted">Ориентировочно (комплектация «' + KITN[S.kit] + '»)</span><b>от ' + money(r[0]) + ' до ' + money(r[1]) + '</b></div><div class="ctor-kits">' +
      ['basic', 'opt', 'prem'].map(function (k) { var q = rng(k); return '<button class="ctor-kit' + (S.kit === k ? ' on' : '') + '" data-c="kit" data-k="' + k + '"><b>' + KITN[k] + '</b><span>' + esc(KITD[k]) + '</span><em>от ' + money(q[0]) + '<br>до ' + money(q[1]) + '</em></button>'; }).join('') + '</div>';
  }
  function setPreset(n) { PRESETS.forEach(function (p) { if (p[0] === n) { S.col = { f: p[1], b: p[2], t: p[3] }; S.preset = n; } }); }
  function addBlock(k) { if (S.blocks[k]) return; var t = T[k], b = {}; ['a', 'b', 'c', 'h', 'd'].forEach(function (f) { if (t[f]) b[f] = t[f]; }); S.blocks[k] = b; S.order.push(k); S.focus = k; }
  function rmBlock(k) { delete S.blocks[k]; S.order = S.order.filter(function (x) { return x !== k; }); if (S.focus === k) S.focus = S.order[0] || ''; }
  function onClick(e) {
    var t = e.target.closest('[data-c]'); if (!t) return; var c = t.getAttribute('data-c'), k = t.getAttribute('data-k');
    if (c === 'close') return close();
    if (c === 'view') { S.view = t.getAttribute('data-v'); paintStatic(); return redraw(); }
    if (c === 'pre') { setPreset(t.getAttribute('data-n')); paintStatic(); return redraw(); }
    if (c === 'opt') { var o = t.getAttribute('data-o'); S[o] = !S[o]; paintStatic(); return redraw(); }
    if (c === 'tog') { if (S.blocks[k]) rmBlock(k); else { if (k.charAt(0) === 'k') ['kstr', 'kcor', 'kU'].forEach(function (x) { rmBlock(x); }); if (k === 'wswing' || k === 'wslide' || k === 'wmezz') ['wswing', 'wslide', 'wmezz'].forEach(function (x) { rmBlock(x); }); addBlock(k); } paintStatic(); paintBlocks(); return redraw(); }
    if (c === 'pocket') { S.pocket = !S.pocket; return paintStatic(); }
    if (c === 'rm') { rmBlock(k); paintStatic(); paintBlocks(); return redraw(); }
    if (c === 'focus') { S.focus = k; $('#ct-draw').scrollIntoView({ block: 'nearest' }); return redraw(); }
    if (c === 'kit') { S.kit = k; return paintPrice(); }
    if (c === 'send') return send(t);
    if (c === 'dl') return download(t);
  }
  function onInput(e) {
    var t = e.target, c = t.getAttribute && t.getAttribute('data-c');
    if (c === 'dim') { var k = t.getAttribute('data-k'), f = t.getAttribute('data-f'), v = +t.value; if (v >= 300 && v <= 9000) { S.blocks[k][f] = v; S.focus = k; redraw(); } }
    else if (c === 'col') { S.col[t.getAttribute('data-f')] = t.value; S.preset = ''; var pr = $('#ct-pre'); if (pr) [].forEach.call(pr.children, function (b) { b.classList.remove('on'); }); redraw(); }
  }
  function onChange(e) {
    var t = e.target; if (t.id === 'ct-photo') return pickPhoto(t);
    if (t.getAttribute && t.getAttribute('data-c') === 'extra') { var k = t.getAttribute('data-k'); if (t.checked) addBlock(k); else rmBlock(k); paintBlocks(); redraw(); var bl = document.querySelector('.ctor-blk[data-k="' + k + '"]'); if (bl && t.checked) bl.scrollIntoView({ behavior: 'smooth', block: 'center' }); }   // блок параметров раскрывается сразу
  }
  /* ---------- фото стены (автосжатие) ---------- */
  function compress(src, maxSide, limit) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onerror = function () { rej({ code: 'bad_photo' }); };
      im.onload = function () {
        var sc = Math.min(1, maxSide / Math.max(im.width, im.height)), q = 0.72, d = '', w = Math.round(im.width * sc), h = Math.round(im.height * sc), cv = document.createElement('canvas'), i;
        for (i = 0; i < 14; i++) { cv.width = w; cv.height = h; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h); d = cv.toDataURL('image/jpeg', q); if (d.length <= limit) return res(d); if (q > 0.4) q -= 0.1; else { w = Math.round(w * 0.82); h = Math.round(h * 0.82); } }
        rej({ code: 'photo_big' });
      };
      im.src = src;
    });
  }
  function pickPhoto(inp) {
    var f = inp.files && inp.files[0]; if (!f) return; var fr = new FileReader(), pv = $('#ct-pv');
    pv.innerHTML = '<p class="muted">⏳ Сжимаю фото…</p>';
    fr.onload = function () { compress(fr.result, 900, 42000).then(function (d) { S.photo = d; pv.innerHTML = '<img class="cprev" src="' + d + '" alt="Фото стены или ниши"><button class="chip" data-c="nophoto">✕ Убрать фото</button>'; var b = pv.querySelector('[data-c=nophoto]'); b.onclick = function () { S.photo = ''; pv.innerHTML = ''; inp.value = ''; }; }, function (er) { pv.innerHTML = '<div class="err">' + esc(H.errText(er)) + '</div>'; inp.value = ''; }); };
    fr.onerror = function () { pv.innerHTML = '<div class="err">Не удалось прочитать файл.</div>'; }; fr.readAsDataURL(f);
  }
  /* ---------- текст расчёта, картинка, отправка ---------- */
  function summaryText() {
    var r = rng(S.kit), L = [];
    S.order.forEach(function (k) { var t = T[k], b = S.blocks[k], d = t.L.map(function (f) { return mm(num(b[f], t[f])); }).join(' × '); L.push(t.ico + ' ' + blockTitle(k) + ': ' + d + ' мм, высота ' + mm(num(b.h, t.h)) + ', глубина ' + mm(num(b.d, t.d))); });
    var op = [S.led && 'LED', S.soft && 'доводчики', S.mezz && 'антресоль', S.mirror && 'зеркало'].filter(Boolean).join(', ');
    L.push('Цвета: фасады ' + S.col.f + ', корпус ' + S.col.b + ', столешница ' + S.col.t + (S.preset ? ' (стиль «' + S.preset + '»)' : ''));
    if (op) L.push('Опции: ' + op); L.push('Комплектация: ' + KITN[S.kit] + ' · ориентир от ' + money(r[0]) + ' до ' + money(r[1]));
    return L.join('\n');
  }
  function svgImg(svg) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej({ code: 'bad_photo' }); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); }
  function logoImg() { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = 'assets/logo_domus_green_wide.png'; }); }
  function mainSVG() { var k = S.focus && S.blocks[S.focus] ? S.focus : S.order[0]; return drawSVG(k, S.blocks[k], S, S.view, true); }
  function wrap(cx, text, x, y, mw, lh) { var words = String(text).split(' '), line = '', i; for (i = 0; i < words.length; i++) { var tt = line ? line + ' ' + words[i] : words[i]; if (cx.measureText(tt).width > mw && line) { cx.fillText(line, x, y); y += lh; line = words[i]; } else line = tt; } cx.fillText(line, x, y); return y + lh; }
  function makeCard() {   // картинка расчёта с логотипом DOMUS
    return Promise.all([svgImg(mainSVG()), logoImg()]).then(function (a) {
      var cv = document.createElement('canvas'), W = 1280, cx, y = 150; cv.width = W; cv.height = 1500; cx = cv.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, 1500); cx.fillStyle = '#285146'; cx.fillRect(0, 0, W, 120);
      if (a[1]) { var lh = 84, lw = a[1].width * lh / a[1].height; cx.fillStyle = '#fff'; cx.fillRect(24, 18, lw + 24, lh); cx.drawImage(a[1], 36, 18, lw, lh); }
      cx.fillStyle = '#f6efd8'; cx.font = 'bold 34px Arial'; cx.textAlign = 'right'; cx.fillText('Расчёт мебели', W - 36, 62); cx.font = '22px Arial'; cx.fillText('DOMUS • Мебельная студия · Уральск', W - 36, 96); cx.textAlign = 'left';
      cx.drawImage(a[0], 0, y, W, 760); y += 790; cx.fillStyle = '#222'; cx.font = '26px Arial';
      summaryText().split('\n').forEach(function (l) { y = wrap(cx, l, 40, y, W - 80, 36); });
      y += 10; cx.font = 'bold 28px Arial'; cx.fillText('Сравнение комплектаций (ориентировочно)', 40, y); y += 44; cx.font = '26px Arial';
      ['basic', 'opt', 'prem'].forEach(function (k) { var q = rng(k); cx.fillStyle = k === S.kit ? '#285146' : '#222'; cx.fillText((k === S.kit ? '● ' : '○ ') + KITN[k] + ': от ' + money(q[0]) + ' до ' + money(q[1]), 40, y); y += 40; });
      cx.fillStyle = '#777'; cx.font = '21px Arial'; cx.fillText('Ориентировочный расчёт. Точную стоимость назовёт мастер после бесплатного замера.', 40, y + 20);
      var out = document.createElement('canvas'); out.width = W; out.height = Math.min(1500, y + 60); out.getContext('2d').drawImage(cv, 0, 0); return out;
    });
  }
  function download(b) {
    if (!S.order.length) { return msg('Сначала выберите изделие.'); }
    b.disabled = true; makeCard().then(function (cv) { cv.toBlob(function (bl) { b.disabled = false; if (!bl) return msg('Не удалось создать картинку.'); var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'domus_raschet.jpg'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); msg('', '✅ Картинка расчёта сохранена.'); }, 'image/jpeg', 0.9); }, function () { b.disabled = false; msg('Не удалось создать картинку.'); });
  }
  function msg(err, ok) { var m = $('#ct-msg'); if (m) m.innerHTML = err ? '<div class="err">' + esc(err) + '</div>' : (ok ? '<div class="ok">' + esc(ok) + '</div>' : ''); }
  function send(b) {
    if (S.busy) return; var nm = $('#ct-name').value.trim(), ph = $('#ct-phone').value.trim();
    if (!S.order.length) return msg('Сначала выберите изделие и размеры.'); if (nm.length < 2) return msg(H.ERR.bad_name || 'Введите имя.'); if (ph.replace(/\D/g, '').length < 10) return msg(H.ERR.bad_phone || 'Введите телефон.'); if (!$('#ct-cons').checked) return msg(H.ERR.need_consent || 'Нужно согласие на обработку персональных данных.');
    S.busy = true; b.disabled = true; b.textContent = '⏳ Отправляем…'; var r = rng(S.kit);
    svgImg(mainSVG()).then(function (im) {
      var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 760; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 1280, 760); cx.drawImage(im, 0, 0, 1280, 760);
      return compress(cv.toDataURL('image/png'), 800, 42000);
    }).then(function (drawing) {
      var items = S.order.map(function (k) { var o = { t: k }; ['a', 'b', 'c', 'h', 'd'].forEach(function (f) { if (S.blocks[k][f]) o[f] = mm(S.blocks[k][f]); }); return o; });
      return H.api('ctor_send', { name: nm, phone: ph, summary: summaryText(), data: { items: items, col: S.col, opts: { led: S.led, soft: S.soft, mezz: S.mezz, mirror: S.mirror }, kit: S.kit, from: r[0], to: r[1] }, photo: S.photo, drawing: drawing, consent: true });
    }).then(function (res) {
      S.busy = false; var body = document.querySelector('.ctor-body'); if (body) body.innerHTML = '<div class="ok"><h2>✅ Заявка ' + esc(res.id) + ' отправлена!</h2><p>Чертёж, размеры и расчёт ушли мастерам. Мы свяжемся с вами в WhatsApp и согласуем бесплатный замер.</p></div><button class="btn pri" data-c="close">Хорошо</button>';
      var top = $('.ctor-top'); if (top) top.style.display = 'none';
    }, function (er) { S.busy = false; b.disabled = false; b.textContent = '📨 Отправить заявку с чертежом и расчётом'; msg(H.errText(er)); });
  }
  function close() { var el = document.querySelector('.ctor-lb'); if (el) el.remove(); document.documentElement.classList.remove('ctor-open'); S = null; }
  function open() {
    if (document.querySelector('.ctor-lb')) return; S = fresh();
    H.api('ctor_cfg', {}).then(function (r) { if (r && r.cprices && r.cprices.rate) { CP = r.cprices; if (S) { paintPrice(); } } }, function () {});   // цены задаёт хозяйка в админке
    build();
  }
  window.DOMUSCTOR = { open: open };
})();
