/* Демо движка: два вида ролика, другой почерк, свой клип, голос с автонарезкой, сборка mp4. */
(function () {
  "use strict";
  var MS = window.MS, $ = function (id) { return document.getElementById(id); };
  var kod = "DEMO-1", st = MS.pocherk(kod), vid = "ekran", klip = null, zvuk = null, file = null, play = null;

  /* Нарисованный «экран бота» — пример скриншота, который оживает. */
  function ekranBota() {
    var c = document.createElement("canvas"); c.width = 780; c.height = 1690;
    var g = c.getContext("2d");
    g.fillStyle = "#0e1621"; g.fillRect(0, 0, 780, 1690);
    g.fillStyle = "#17212b"; g.fillRect(0, 0, 780, 150);
    g.fillStyle = "#fff"; g.font = "600 40px " + MS.F.t; g.fillText("Бот программы", 140, 90);
    g.fillStyle = "#5eb5f7"; g.beginPath(); g.arc(80, 78, 42, 0, 6.283); g.fill();
    var msgs = [["bot", "Привет! Вот твоя миссия на сегодня"], ["bot", "Тема: что за меня делает ИИ-агент"], ["ya", "Готово, ролик снял"], ["bot", "Отлично. Кодовое слово: СТАРТ-К7"], ["bot", "Твои ролики за неделю: 3"], ["ya", "Делаю четвёртый"]];
    var y = 220;
    msgs.forEach(function (m) {
      g.font = "400 36px " + MS.F.t;
      var w = g.measureText(m[1]).width + 60, x = m[0] === "ya" ? 780 - w - 30 : 30;
      g.fillStyle = m[0] === "ya" ? "#2b5278" : "#182533"; MS.rr(g, x, y, w, 96, 26); g.fill();
      g.fillStyle = "#fff"; g.fillText(m[1], x + 30, y + 60); y += 130;
    });
    return c;
  }
  var EKRAN = null;

  function stsenariy() {
    var s = [
      { dur: 2.6, tekst: "Ролик за десять минут. Без камеры.", kartochka: { tip: "zagolovok", tekst: "Ролик за 10 минут. Без камеры.", akcent: true } },
      { dur: 3.0, shag: 1, tekst: "Выбираешь тему и готовый крючок.", kartochka: { tip: "shag", n: 1, iz: 3, tekst: "Тема и крючок" } },
      { dur: 3.6, shag: 2, tekst: "Бот присылает сценарий на сегодня.", kartochka: { tip: "chat", imya: "Бот программы", soobsh: [{ kto: "ya", t: "Хочу ролик на сегодня" }, { kto: "bot", t: "Держи сценарий" }, { kto: "bot", t: "И три крючка на выбор" }] } },
      { dur: 3.4, tekst: "Скриншот своей работы оживает сам.", kartochka: { tip: "ekran", img: EKRAN, fokus: { x: 0.5, y: 0.47, w: 0.8, h: 0.07 }, zum: 1.5 } },
      { dur: 3.2, shag: 3, tekst: "Студия делает остальное сама.", kartochka: { tip: "spisok", zag: "Студия сделала сама", punkty: ["Субтитры по словам", "Смену кадра", "Кодовое слово"] } },
      { dur: 3.4, tekst: "Монтаж руками или студия? Пиши, что выберешь.", kartochka: { tip: "sravnenie", vopros: "Руками или студия?", a: { z: "Руками", t: "Два часа в редакторе и субтитры по слову" }, b: { z: "Студия", t: "Десять минут: тема, голос, готово" } } },
      { dur: 2.4, tekst: "Хочешь так же? Напиши слово.", kartochka: { tip: "finalnaya", slovo: "СТУДИЯ", prizyv: "Хочешь так же? Напиши в комментариях" } }
    ];
    return { vid: vid, zagolovok: "Как собрать ролик за 10 минут без камеры", shagi: 3, sceny: s };
  }
  var ROLIK = null;

  function razmetka() {
    ROLIK = stsenariy();
    if (zvuk) {
      var cuts = MS.scenyPoPauzam(zvuk, ROLIK.sceny.length);
      ROLIK.sceny.forEach(function (s, i) { s.dur = Math.max(1.2, cuts[i + 1] - cuts[i]); s.slova = MS.slovaVremya(s.tekst, 0.05, s.dur - 0.1); });
    } else ROLIK.sceny.forEach(function (s) { s.slova = MS.slovaVremya(s.tekst, 0.1, s.dur - 0.15); });
    var bad = MS.proverka(ROLIK);
    $("lint").innerHTML = bad.length ? bad.map(function (b) { return "<li>" + b + "</li>"; }).join("") : "<li class=ok>Проверка пройдена: длина " + MS.dlitelnost(ROLIK).toFixed(1) + " с</li>";
  }
  function src(i) { return vid === "split" ? klip : null; }

  /* Предпросмотр: тот же движок в половинном размере. */
  function prosmotr() {
    var cv = $("pv"), g = cv.getContext("2d"), t0 = performance.now();
    if (play) cancelAnimationFrame(play);
    if (klip && vid === "split") { klip.currentTime = klip._ot || 0; klip.play().catch(function () {}); }
    var last = -1;
    (function loop() {
      var t = ((performance.now() - t0) / 1000) % MS.dlitelnost(ROLIK);
      var sc = MS.scenaPo(ROLIK, t);
      if (klip && vid === "split" && sc.i !== last) { klip.currentTime = (klip._ot || 0) + sc.lt; last = sc.i; }
      g.setTransform(0.5, 0, 0, 0.5, 0, 0);
      MS.kadr(g, ROLIK, t, st, src);
      play = requestAnimationFrame(loop);
    })();
  }

  $("vidE").onclick = function () { vid = "ekran"; razmetka(); prosmotr(); };
  $("vidS").onclick = function () {
    if (!klip) { $("pick").click(); return; }
    vid = "split"; razmetka(); prosmotr();
  };
  $("pick").onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.loop = true; v.preload = "auto";
    v.src = URL.createObjectURL(f);
    v.onloadeddata = function () { klip = v; v._ot = 0; vid = "split"; razmetka(); prosmotr(); $("st").textContent = "Клип: " + v.videoWidth + "×" + v.videoHeight + ", " + v.duration.toFixed(1) + " с"; };
    v.onerror = function () { $("st").textContent = "Этот клип браузер не открыл. Попробуй другой."; };
  };
  $("avtor").onclick = function () { kod = "A-" + Math.floor(Math.random() * 1e6); st = MS.pocherk(kod); $("st").textContent = "Почерк: " + st.pal.name + ", субтитры «" + st.sub + "», фон «" + st.fon + "»"; razmetka(); prosmotr(); };

  /* Голос: читаешь весь текст подряд, студия сама режет на сцены по паузам. */
  var mr = null;
  $("rec").onclick = async function () {
    if (mr) { mr.stop(); return; }
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
      var ch = []; mr = new MediaRecorder(stream);
      mr.ondataavailable = function (e) { if (e.data.size) ch.push(e.data); };
      mr.onstop = async function () {
        stream.getTracks().forEach(function (x) { x.stop(); }); mr = null; $("rec").textContent = "Перезаписать голос";
        var ab = await new Blob(ch).arrayBuffer(), ctx = new (window.AudioContext || window.webkitAudioContext)();
        var buf = await ctx.decodeAudioData(ab);
        zvuk = MS.obrabotat(buf, { maxPauza: 0.28 });
        $("st").textContent = "Голос: было " + buf.duration.toFixed(1) + " с, после обрезки тишины " + zvuk.dlit.toFixed(1) + " с, пауз найдено " + zvuk.pauzy.length;
        razmetka(); prosmotr();
      };
      mr.start(); $("rec").textContent = "Остановить запись";
      $("sufler").hidden = false;
    } catch (e) { $("st").textContent = "Микрофон недоступен: " + (e.name || e); }
  };

  $("go").onclick = async function () {
    var b = this; b.disabled = true; $("res").hidden = true;
    if (play) cancelAnimationFrame(play);
    if (klip) klip.pause();
    var t0 = performance.now();
    try {
      file = await MS.sobrat({ rolik: ROLIK, st: st, src: src, zvuk: zvuk, imya: "rolik-studiya", onProgress: function (p) { $("bar").style.width = (p * 100).toFixed(0) + "%"; $("pct").textContent = "Собираю… " + Math.round(p * 100) + "%"; } });
      var sec = (performance.now() - t0) / 1000, v = $("vid");
      v.onloadedmetadata = function () { $("sum").textContent = "Готово за " + sec.toFixed(1) + " с: " + v.duration.toFixed(1) + " с видео, " + v.videoWidth + "×" + v.videoHeight + ", " + (file.size / 1048576).toFixed(1) + " МБ" + (zvuk ? ", с голосом" : ""); document.title = "OK " + v.duration.toFixed(1); };
      v.src = URL.createObjectURL(file); $("res").hidden = false; $("pct").textContent = "Готово";
      if (window.ym) ym(111682005, "reachGoal", "studiya-demo", { sec: Math.round(sec), vid: vid });
    } catch (e) { $("pct").textContent = "Ошибка: " + (e.message || e); document.title = "ERR " + (e.message || e); }
    b.disabled = false; prosmotr();
  };
  $("save").onclick = function () { if (file) MS.sohranit(file); };

  MS.shrifty().then(function () {
    EKRAN = ekranBota(); razmetka(); prosmotr();
    $("sufler").innerHTML = stsenariy().sceny.map(function (s) { return "<p>" + s.tekst + "</p>"; }).join("");
    if (/[?&]auto=1/.test(location.search)) $("go").click();
  });
})();
