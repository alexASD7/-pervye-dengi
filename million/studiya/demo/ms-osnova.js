/* Студия роликов — основа: случайность с номером, почерк автора, тайминг слов, утилиты рисования. */
(function (G) {
  "use strict";
  var MS = G.MS = G.MS || {};
  MS.W = 1080; MS.H = 1920; MS.FPS = 30;

  /* Безопасные зоны: верх — метка площадки, низ — подпись и кнопки, справа — лайк/коммент/отправить. */
  MS.ZONA = { top: 150, bottom: 1560, left: 70, right: 930 };

  /* Случайность с номером: тот же номер — тот же ролик. */
  MS.hash = function (s) {
    var h = 2166136261 >>> 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  };
  MS.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  MS.pick = function (r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; };

  /* Палитры: только читаемые сочетания (тёмный фон — светлый текст, акцент контрастный). */
  MS.PALITRY = [
    { name: "ночь-янтарь", bg1: "#0d1020", bg2: "#1a1f3a", card: "#151a2e", line: "#2a3150", text: "#ffffff", mute: "#a9b0cc", acc: "#ffc53d", acc2: "#ff7a45", ink: "#141414" },
    { name: "графит-лайм", bg1: "#101211", bg2: "#1d2420", card: "#181d1a", line: "#2c3530", text: "#f4f7f2", mute: "#a4b0a8", acc: "#c6f135", acc2: "#3ddc97", ink: "#111" },
    { name: "чернила-коралл", bg1: "#120f17", bg2: "#2a1726", card: "#1c1520", line: "#3a2a38", text: "#fff6f2", mute: "#c3aab6", acc: "#ff6b5b", acc2: "#ffd166", ink: "#140c0c" },
    { name: "лес-золото", bg1: "#0b1712", bg2: "#14302a", card: "#10221c", line: "#24443a", text: "#f3fff8", mute: "#9fc2b3", acc: "#f2c14e", acc2: "#7bdcb5", ink: "#13110a" },
    { name: "полночь-фиолет", bg1: "#0f0d1f", bg2: "#221a45", card: "#181433", line: "#332b5e", text: "#ffffff", mute: "#b4abde", acc: "#a78bfa", acc2: "#5eead4", ink: "#0f0d1f" },
    { name: "бумага-синий", bg1: "#f4f1ea", bg2: "#e6e0d3", card: "#ffffff", line: "#d8d0c0", text: "#141821", mute: "#5d6473", acc: "#2f5bea", acc2: "#ff7a45", ink: "#ffffff" }
  ];
  MS.SUBSTIL = ["plashka", "cvet", "podcherk"];
  MS.PEREHOD = ["sdvig", "zoom", "ryvok", "shtora"];

  /* Почерк автора: постоянен для одного кода, отличается у разных. Перемешивание меняет только порядок и мелочи. */
  /* Светлый ли фон палитры: на светлом субтитры тёмные и без обводки. */
  MS.svetlaya = function (p) {
    var c = parseInt(p.bg1.slice(1), 16);
    return (0.299 * (c >> 16) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255)) > 150;
  };
  MS.pocherk = function (kod) {
    var r = MS.rng(MS.hash("pocherk:" + kod));
    var pal = MS.pick(r, MS.PALITRY);
    return {
      pal: pal,
      sub: MS.pick(r, MS.SUBSTIL),
      per: [MS.pick(r, MS.PEREHOD), MS.pick(r, MS.PEREHOD)],
      rad: 28 + Math.floor(r() * 4) * 8,
      fon: MS.pick(r, ["krugi", "setka", "volna", "luchi"]),
      naklon: r() < 0.5 ? 1 : -1
    };
  };

  /* Шрифты сайта: Raleway для заголовков, Onest для текста, JetBrains Mono для экранов. */
  MS.F = { z: "Raleway, system-ui, sans-serif", t: "Onest, system-ui, sans-serif", m: "'JetBrains Mono', ui-monospace, monospace" };
  MS.shrifty = function (base) {
    base = base || "/million/kabinet/assets/f/";
    if (!G.FontFace || !G.document) return Promise.resolve();
    var list = [["Raleway", "r600", "600"], ["Onest", "o400", "400"], ["Onest", "o600", "600"], ["JetBrains Mono", "m400", "400"]];
    return Promise.all(list.map(function (f) {
      var ff = new FontFace(f[0], "url(" + base + f[1] + ".woff2)", { weight: f[2] });
      return ff.load().then(function (x) { document.fonts.add(x); }, function () {});
    }));
  };

  /* Плавности */
  MS.cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  MS.out3 = function (x) { x = MS.cl(x); return 1 - Math.pow(1 - x, 3); };
  MS.inout = function (x) { x = MS.cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  MS.back = function (x) { x = MS.cl(x); var c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  /* Рисование */
  MS.rr = function (g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  /* Перенос текста по ширине; возвращает строки. */
  MS.wrap = function (g, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  };
  /* Подбор размера шрифта, чтобы текст влез в maxLines строк. */
  MS.fit = function (g, text, font, size, minSize, maxW, maxLines) {
    var s = size, lines;
    do { g.font = font.replace("{s}", s); lines = MS.wrap(g, text, maxW); s -= 4; } while (lines.length > maxLines && s >= minSize);
    return { lines: lines, size: s + 4 };
  };

  /* Слоги: по гласным. Нужны, чтобы разложить слова внутри фразы по времени голоса. */
  MS.slogi = function (w) { var m = String(w).toLowerCase().match(/[аеёиоуыэюяaeiouy]/g); return Math.max(1, m ? m.length : 1); };
  /* Разложить слова фразы по отрезку [t0, t1] пропорционально слогам (+ пауза после запятой и точки). */
  MS.slovaVremya = function (text, t0, t1) {
    var words = String(text).trim().split(/\s+/).filter(Boolean), wt = [], sum = 0, i;
    for (i = 0; i < words.length; i++) { var v = MS.slogi(words[i]) + (/[,.!?:—]$/.test(words[i]) ? 0.6 : 0) + 0.4; wt.push(v); sum += v; }
    var out = [], t = t0, span = Math.max(0.2, t1 - t0);
    for (i = 0; i < words.length; i++) { var d = span * wt[i] / sum; out.push({ w: words[i], t0: t, t1: t + d }); t += d; }
    return out;
  };

  /* Проверка правилами (линтер): то, что можно проверить без «умных» догадок. */
  MS.STOP = /(заработа(ешь|ете|ть)\s*\d|доход\s*(от|до)?\s*\d|\d[\d\s]*(₽|руб|тыс|\$|k\b)|гарант|пассивн\w* доход|без вложений.*\d|миллион за|разбогат)/i;
  MS.proverka = function (rolik) {
    var bad = [];
    (rolik.sceny || []).forEach(function (s, i) {
      var n = String(s.tekst || "").split(/\s+/).filter(Boolean).length;
      if (s.dur > 4.2 && !s.dolgo) bad.push("Сцена " + (i + 1) + ": кадр дольше 4 с — зритель пролистнёт. Раздели на две.");
      if (s.kartochka && s.kartochka.slova > 10) bad.push("Сцена " + (i + 1) + ": на карточке больше 10 слов.");
      if (MS.STOP.test(s.tekst || "") || MS.STOP.test(JSON.stringify(s.kartochka || {}))) bad.push("Сцена " + (i + 1) + ": похоже на обещание дохода — так писать нельзя по закону о рекламе.");
      if (n > 22) bad.push("Сцена " + (i + 1) + ": слишком длинная фраза для одной сцены.");
    });
    if (rolik.zagolovok && MS.STOP.test(rolik.zagolovok)) bad.push("Заголовок: похоже на обещание дохода.");
    var dl = MS.dlitelnost(rolik);
    if (dl > 45.5) bad.push("Ролик длиннее 45 с — сократи.");
    if (dl > 30.5 && !rolik.shagi) bad.push("Ролик длиннее 30 с без шагов — досматривают хуже.");
    return bad;
  };
  MS.dlitelnost = function (rolik) { return (rolik.sceny || []).reduce(function (a, s) { return a + s.dur; }, 0); };

  /* Найти сцену и локальное время по общему времени. */
  MS.scenaPo = function (rolik, t) {
    var acc = 0, sc = rolik.sceny;
    for (var i = 0; i < sc.length; i++) { if (t < acc + sc[i].dur || i === sc.length - 1) return { i: i, s: sc[i], lt: t - acc, start: acc }; acc += sc[i].dur; }
  };
})(typeof window !== "undefined" ? window : globalThis);
