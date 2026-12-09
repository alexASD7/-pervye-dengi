/* Студия роликов — проба: сборка mp4 прямо в браузере. Видео и голос никуда не отправляются. */
(function () {
  "use strict";
  var W = 1080, H = 1920, FPS = 30, DUR = 20;
  var $ = function (id) { return document.getElementById(id); };
  var info = {}, voice = null, file = null, MuxLib = null;

  function log(k, v, ok) {
    info[k] = v;
    var li = document.createElement("li");
    li.className = ok === false ? "no" : ok === true ? "ok" : "";
    li.textContent = k + ": " + v;
    $("rep").appendChild(li);
  }

  function loadMuxer() {
    if (MuxLib) return Promise.resolve(MuxLib);
    var parts = [], n = 6, i;
    for (i = 1; i <= n; i++) parts.push(fetch("mux-" + i + ".js", { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("часть библиотеки не загрузилась");
      return r.text();
    }));
    return Promise.all(parts).then(function (t) {
      var url = URL.createObjectURL(new Blob([t.join("")], { type: "text/javascript" }));
      return import(url);
    }).then(function (m) { MuxLib = m; return m; });
  }

  async function pickVideoCodec() {
    var list = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640032"];
    for (var i = 0; i < list.length; i++) {
      try {
        var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: W, height: H, bitrate: 9e6, framerate: FPS });
        if (s.supported) return list[i];
      } catch (e) {}
    }
    return null;
  }

  async function pickAudio(rate) {
    if (!("AudioEncoder" in window)) return null;
    try {
      var s = await AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: rate, numberOfChannels: 1, bitrate: 128000 });
      return s.supported ? "mp4a.40.2" : null;
    } catch (e) { return null; }
  }

  async function check() {
    $("rep").innerHTML = "";
    var ua = navigator.userAgent;
    log("Браузер", /Telegram/i.test(ua) || window.TelegramWebviewProxy ? "встроенный Telegram" : (ua.match(/(CriOS|FxiOS|EdgA|YaBrowser|SamsungBrowser|Firefox|Chrome|Version)\/[\d.]+/) || ["?"])[0]);
    log("Устройство", (ua.match(/\(([^)]+)\)/) || ["", "?"])[1].slice(0, 60));
    var hasVE = "VideoEncoder" in window;
    log("Кодирование видео", hasVE ? "есть" : "нет", hasVE);
    if (!hasVE) return false;
    var vc = await pickVideoCodec();
    log("H.264 1080×1920", vc || "не поддерживается", !!vc);
    info.vc = vc;
    var ac = await pickAudio(48000);
    log("Звук AAC", ac ? "есть" : "нет", !!ac);
    log("Сохранить в галерею", navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"])], "t.mp4", { type: "video/mp4" })] }) ? "через «Поделиться»" : "скачиванием файла", null);
    log("Память", navigator.deviceMemory ? navigator.deviceMemory + " ГБ" : "не сообщает", null);
    return !!vc;
  }

  /* ---------- запись голоса ---------- */
  async function recordVoice() {
    var b = $("rec");
    try {
      var st = await navigator.mediaDevices.getUserMedia({ audio: true });
      var mr = new MediaRecorder(st), chunks = [];
      mr.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      mr.start();
      var left = 5;
      b.disabled = true; b.textContent = "Говори… 5";
      var t = setInterval(function () { left--; b.textContent = "Говори… " + left; if (left <= 0) { clearInterval(t); mr.stop(); } }, 1000);
      mr.onstop = async function () {
        st.getTracks().forEach(function (x) { x.stop(); });
        var buf = await new Blob(chunks).arrayBuffer();
        var ctx = new (window.AudioContext || window.webkitAudioContext)();
        voice = await ctx.decodeAudioData(buf);
        b.disabled = false; b.textContent = "Голос записан ✓ (перезаписать)";
      };
    } catch (e) {
      b.textContent = "Микрофон недоступен";
      log("Микрофон", e.name || "ошибка", false);
    }
  }

  /* ---------- сцена: ролик-образец 20 с ---------- */
  var WORDS = ["Ролик", "собран", "прямо", "в", "твоём", "телефоне.", "Без", "сервера,", "без", "монтажа,", "за", "минуту.", "Видео", "и", "голос", "никуда", "не", "уходят."];
  var CARDS = [
    { t: "Шаг 1", s: "Тема и крючок", c: "#7c5cff" },
    { t: "Шаг 2", s: "Снял 3 клипа", c: "#00b894" },
    { t: "Шаг 3", s: "Голос под суфлёр", c: "#ff7a45" },
    { t: "Шаг 4", s: "Сохранил в галерею", c: "#ffd23f" }
  ];
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function draw(g, t) {
    var hue = (t * 12) % 360;
    var gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, "hsl(" + hue + ",45%,14%)");
    gr.addColorStop(1, "hsl(" + ((hue + 60) % 360) + ",50%,8%)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 14; i++) {
      var px = (Math.sin(t * 0.7 + i * 1.7) * 0.5 + 0.5) * W, py = ((t * 60 + i * 157) % (H + 200)) - 100;
      g.fillStyle = "rgba(255,255,255," + (0.04 + (i % 3) * 0.02) + ")";
      g.beginPath(); g.arc(px, py, 30 + (i % 4) * 22, 0, 6.283); g.fill();
    }
    g.textAlign = "center"; g.fillStyle = "#fff";
    g.font = "700 64px system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
    var hk = ease(t / 0.6);
    g.globalAlpha = hk; g.fillText("Ролик за 4 шага", W / 2, 260 - (1 - hk) * 60); g.globalAlpha = 1;
    var ci = Math.min(CARDS.length - 1, Math.floor(t / 4.5)), lt = t - ci * 4.5, k = ease(lt / 0.5), out = ease((lt - 4.1) / 0.4);
    var cd = CARDS[ci], cx = 120 + (1 - k) * 900 - out * 900;
    g.save(); g.translate(cx, 520); g.rotate((1 - k) * 0.08);
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 40;
    g.fillStyle = "#14151c"; rr(g, 0, 0, 840, 520, 44); g.fill(); g.shadowBlur = 0;
    g.fillStyle = cd.c; rr(g, 50, 60, 180, 64, 32); g.fill();
    g.fillStyle = "#111"; g.font = "700 36px system-ui,sans-serif"; g.textAlign = "center"; g.fillText(cd.t, 140, 105);
    g.fillStyle = "#fff"; g.textAlign = "left"; g.font = "800 72px system-ui,sans-serif"; g.fillText(cd.s, 50, 260);
    var bar = ease((lt - 0.4) / 3.2);
    g.fillStyle = "rgba(255,255,255,.12)"; rr(g, 50, 380, 740, 26, 13); g.fill();
    g.fillStyle = cd.c; rr(g, 50, 380, Math.max(26, 740 * bar), 26, 13); g.fill();
    g.restore();
    var per = DUR / WORDS.length, wi = Math.min(WORDS.length - 1, Math.floor(t / per)), s0 = Math.floor(wi / 3) * 3;
    g.font = "800 84px system-ui,sans-serif"; g.textAlign = "center";
    var line = WORDS.slice(s0, s0 + 3), tw = 0, ws = [];
    for (i = 0; i < line.length; i++) { ws[i] = g.measureText(line[i] + " ").width; tw += ws[i]; }
    var x = W / 2 - tw / 2;
    for (i = 0; i < line.length; i++) {
      var on = s0 + i === wi, sc = on ? 1 + 0.08 * (1 - ease((t - wi * per) / 0.15)) : 1;
      g.save(); g.translate(x + ws[i] / 2, 1480); g.scale(sc, sc);
      if (on) { g.fillStyle = "#ffd23f"; rr(g, -ws[i] / 2 - 6, -78, ws[i] - 8, 104, 18); g.fill(); g.fillStyle = "#111"; } else { g.fillStyle = "#fff"; }
      g.fillText(line[i], -10, 0); g.restore(); x += ws[i];
    }
    g.fillStyle = "rgba(255,255,255,.55)"; g.font = "500 34px system-ui,sans-serif";
    g.fillText("pervye-dengi.com · проба студии", W / 2, 1700);
  }

  /* ---------- сборка ---------- */
  async function build() {
    var btn = $("go"); btn.disabled = true; $("res").hidden = true;
    var bar = $("bar"), pct = $("pct");
    try {
      if (!info.vc && !(await check())) throw new Error("Этот браузер не умеет кодировать видео. Открой ссылку в Chrome или Safari (iOS 26+).");
      pct.textContent = "Загружаю библиотеку…";
      var M = await loadMuxer();
      var rate = voice ? voice.sampleRate : 48000;
      var ac = voice ? await pickAudio(rate) : null;
      if (voice && !ac) log("Голос", "этот браузер не кодирует AAC — ролик без звука", false);
      var target = new M.ArrayBufferTarget();
      var opt = { target: target, video: { codec: "avc", width: W, height: H, frameRate: FPS }, fastStart: "in-memory", firstTimestampBehavior: "offset" };
      if (ac) opt.audio = { codec: "aac", numberOfChannels: 1, sampleRate: rate };
      var mux = new M.Muxer(opt), err = null;
      var ve = new VideoEncoder({ output: function (c, m) { mux.addVideoChunk(c, m); }, error: function (e) { err = e; } });
      ve.configure({ codec: info.vc, width: W, height: H, bitrate: 9e6, framerate: FPS, latencyMode: "quality" });
      var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      var g = cv.getContext("2d", { alpha: false });
      var total = DUR * FPS, t0 = performance.now();
      for (var f = 0; f < total; f++) {
        if (err) throw err;
        draw(g, f / FPS);
        var vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        ve.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
        while (ve.encodeQueueSize > 4) await new Promise(function (r) { setTimeout(r, 4); });
        if (f % 10 === 0) { var p = f / total; bar.style.width = (p * 100).toFixed(1) + "%"; pct.textContent = "Собираю… " + Math.round(p * 100) + "%"; await new Promise(function (r) { setTimeout(r, 0); }); }
      }
      await ve.flush(); ve.close();
      if (ac) {
        var ae = new AudioEncoder({ output: function (c, m) { mux.addAudioChunk(c, m); }, error: function (e) { err = e; } });
        ae.configure({ codec: ac, sampleRate: rate, numberOfChannels: 1, bitrate: 128000 });
        var data = voice.getChannelData(0), maxS = Math.min(data.length, rate * DUR), step = 4096;
        for (var o = 0; o < maxS; o += step) {
          var sl = data.subarray(o, Math.min(o + step, maxS));
          var ad = new AudioData({ format: "f32-planar", sampleRate: rate, numberOfFrames: sl.length, numberOfChannels: 1, timestamp: Math.round(o * 1e6 / rate), data: sl });
          ae.encode(ad); ad.close();
        }
        await ae.flush(); ae.close();
        if (err) throw err;
      }
      mux.finalize();
      var sec = (performance.now() - t0) / 1000;
      file = new File([target.buffer], "rolik-proba.mp4", { type: "video/mp4" });
      bar.style.width = "100%"; pct.textContent = "Готово";
      var vid = $("vid");
      vid.onloadedmetadata = function () { log("Файл открывается", vid.duration.toFixed(1) + " с, " + vid.videoWidth + "×" + vid.videoHeight, Math.abs(vid.duration - DUR) < 0.5); };
      vid.onerror = function () { log("Файл открывается", "нет — ошибка видео", false); };
      vid.src = URL.createObjectURL(file);
      $("res").hidden = false;
      $("sum").textContent = "Ролик 20 с собран за " + sec.toFixed(1) + " с (" + (sec / DUR).toFixed(2) + "× длины), " + (file.size / 1048576).toFixed(1) + " МБ" + (ac ? ", со звуком" : ", без звука");
      log("Сборка", sec.toFixed(1) + " с на 20 с ролика", sec <= DUR * 2);
      if (window.ym) ym(111682005, "reachGoal", "studiya-proba", { sec: Math.round(sec), audio: !!ac });
    } catch (e) {
      pct.textContent = "Ошибка: " + (e.message || e);
      log("Ошибка", String(e.message || e), false);
    }
    btn.disabled = false;
  }

  async function save() {
    if (!file) return;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Ролик" }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  }

  document.addEventListener("visibilitychange", function () { if (document.hidden && $("go").disabled) $("pct").textContent = "Не уходи со страницы — сборка встаёт на паузу"; });
  $("rec").addEventListener("click", recordVoice);
  $("go").addEventListener("click", build);
  $("save").addEventListener("click", save);
  check().then(function () { if (/[?&]auto=1/.test(location.search)) build(); });
})();
