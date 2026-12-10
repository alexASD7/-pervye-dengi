/* Студия роликов — сборка кадра: фон, живое видео, карточка, субтитры по словам, заголовок-интрига, переходы. */
(function (G) {
  "use strict";
  var MS = G.MS, W = MS.W, H = MS.H;

  function fon(g, t, st, y0, h) {
    var p = st.pal, gr = g.createLinearGradient(0, y0, W, y0 + h);
    gr.addColorStop(0, p.bg1); gr.addColorStop(1, p.bg2);
    g.fillStyle = gr; g.fillRect(0, y0, W, h);
    g.save(); g.beginPath(); g.rect(0, y0, W, h); g.clip();
    g.globalAlpha = p.bg1 === "#f4f1ea" ? 0.08 : 0.07; g.strokeStyle = p.acc; g.fillStyle = p.acc; g.lineWidth = 3;
    var i;
    if (st.fon === "krugi") {
      for (i = 0; i < 9; i++) { g.beginPath(); g.arc((Math.sin(t * 0.3 + i * 2.1) * 0.5 + 0.5) * W, y0 + ((t * 40 + i * 230) % (h + 300)) - 150, 50 + (i % 4) * 40, 0, 6.283); g.fill(); }
    } else if (st.fon === "setka") {
      var s = 120, o = (t * 30) % s;
      for (i = -1; i < W / s + 1; i++) { g.beginPath(); g.moveTo(i * s + o, y0); g.lineTo(i * s + o, y0 + h); g.stroke(); }
      for (i = -1; i < h / s + 1; i++) { g.beginPath(); g.moveTo(0, y0 + i * s + o); g.lineTo(W, y0 + i * s + o); g.stroke(); }
    } else if (st.fon === "volna") {
      for (i = 0; i < 7; i++) { g.beginPath(); for (var x = 0; x <= W; x += 30) { var y = y0 + h * (i + 0.5) / 7 + Math.sin(x / 140 + t * 1.2 + i) * 40; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    } else {
      g.translate(W / 2, y0 + h * 0.35); g.rotate(t * 0.08);
      for (i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -90); g.lineTo(1400, 90); g.closePath(); if (i % 2) g.fill(); }
    }
    g.restore();
  }

  /* Видео «обложкой»: заполняет область без полос, с едва заметным дрейфом. ay — где по высоте держать кадр (0.3 — лицо в вертикальной съёмке). */
  function video(g, src, x, y, w, h, lt, ay) {
    if (!src) { g.fillStyle = "#000"; g.fillRect(x, y, w, h); return; }
    var sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
    if (!sw || !sh) { g.fillStyle = "#000"; g.fillRect(x, y, w, h); return; }
    var s = Math.max(w / sw, h / sh) * (1.04 + 0.02 * Math.sin(lt * 0.5)), dw = sw * s, dh = sh * s;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(src, x + (w - dw) / 2, y + (h - dh) * (ay == null ? 0.5 : ay), dw, dh);
    g.restore();
  }

  /* Субтитры: группа до 3 слов, активное слово выделено по стилю автора. */
  function subtitry(g, words, lt, st, y, maxW, svetlo) {
    if (!words || !words.length) return;
    var wi = -1;
    for (var i = 0; i < words.length; i++) if (lt >= words[i].t0) wi = i;
    if (wi < 0) return;
    var s0 = Math.floor(wi / 3) * 3, grp = words.slice(s0, s0 + 3), size = 82;
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    var ws, tw;
    do { g.font = "600 " + size + "px " + MS.F.t; ws = grp.map(function (x) { return g.measureText(x.w).width; }); tw = ws.reduce(function (a, b) { return a + b; }, 0) + (grp.length - 1) * 24; size -= 4; } while (tw > maxW && size > 48);
    var x = (W - tw) / 2, p = st.pal;
    grp.forEach(function (it, j) {
      var on = s0 + j === wi, k = on ? MS.out3((lt - it.t0) / 0.12) : 0, sc = on ? 1 + 0.07 * (1 - k) : 1;
      g.save(); g.translate(x + ws[j] / 2, y); g.scale(sc, sc);
      if (on && st.sub === "plashka") { g.fillStyle = p.acc; MS.rr(g, -ws[j] / 2 - 14, -size * 0.95, ws[j] + 28, size * 1.3, 18); g.fill(); }
      g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.55)";
      var col = on ? (st.sub === "plashka" ? p.ink : p.acc) : (svetlo ? p.text : "#fff");
      if (!(on && st.sub === "plashka") && !svetlo) g.strokeText(it.w, -ws[j] / 2, 0);
      g.fillStyle = col; g.fillText(it.w, -ws[j] / 2, 0);
      if (on && st.sub === "podcherk") { g.fillStyle = p.acc; MS.rr(g, -ws[j] / 2, 18, ws[j] * k, 12, 6); g.fill(); }
      g.restore(); x += ws[j] + 24;
    });
  }

  function zagolovok(g, text, st, onDark) {
    if (!text) return;
    var f = MS.fit(g, text, "600 {s}px " + MS.F.z, 62, 42, W - 2 * MS.ZONA.left, 2);
    var lh = f.size * 1.18, h = f.lines.length * lh + 50, y = MS.ZONA.top;
    g.save();
    g.fillStyle = onDark ? "rgba(0,0,0,.45)" : st.pal.card;
    MS.rr(g, MS.ZONA.left - 20, y, W - 2 * MS.ZONA.left + 40, h, 28); g.fill();
    g.fillStyle = onDark ? "#fff" : st.pal.text; g.textAlign = "center"; g.textBaseline = "alphabetic";
    f.lines.forEach(function (l, i) { g.fillText(l, W / 2, y + 22 + f.size + i * lh); });
    g.restore();
    return y + h;
  }

  function perehod(g, kind, k) {
    var e = 1 - MS.out3(k);
    if (kind === "sdvig") g.translate(e * W * 0.6, 0);
    else if (kind === "zoom") { var s = 1 + 0.18 * e; g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2); g.globalAlpha = 1 - e * 0.8; }
    else if (kind === "ryvok") g.translate(0, e * H * 0.35);
    else if (kind === "shtora") { g.beginPath(); g.rect(0, 0, W * (1 - e), H); g.clip(); }
  }

  /* Главная функция: нарисовать кадр ролика на момент t. src(i) — источник живого видео/картинки сцены i. */
  MS.kadr = function (g, rolik, t, st, src) {
    var f = MS.scenaPo(rolik, t), s = f.s, lt = f.lt, vid = rolik.vid || "ekran";
    g.save();
    if (vid === "split") {
      fon(g, t, st, 0, H / 2);
      video(g, src(f.i), 0, H / 2, W, H / 2, lt, 0.3);
    } else if (s.fonVideo) {
      video(g, src(f.i), 0, 0, W, H, lt);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 0, W, H);
    } else fon(g, t, st, 0, H);

    var bottomTitle = zagolovok(g, rolik.zagolovok, st, vid === "split" ? false : !!s.fonVideo) || MS.ZONA.top;
    var box = vid === "split" ? { x: 30, y: bottomTitle + 20, w: W - 60, h: H / 2 - bottomTitle - 40 } : { x: 40, y: bottomTitle + 30, w: W - 80, h: 1330 - bottomTitle - 60 };

    if (s.kartochka) {
      g.save();
      if (lt < 0.35 && f.i > 0) perehod(g, st.per[f.i % 2], lt / 0.35);
      var fn = MS.KART[s.kartochka.tip];
      if (fn) fn(g, s.kartochka, lt, s.dur, st, box);
      g.restore();
    }
    var subY = vid === "split" ? 1470 : 1440;
    subtitry(g, s.slova, lt, st, subY, MS.ZONA.right - MS.ZONA.left, vid !== "split" && !s.fonVideo && MS.svetlaya(st.pal));
    if (rolik.shagi && s.shag) {
      g.font = "600 40px " + MS.F.t; g.textAlign = "right"; g.textBaseline = "middle";
      var txt = s.shag + " / " + rolik.shagi, w = g.measureText(txt).width + 48, x = MS.ZONA.right + 40;
      g.fillStyle = st.pal.acc; MS.rr(g, x - w, bottomTitle + 14, w, 64, 32); g.fill();
      g.fillStyle = st.pal.ink; g.fillText(txt, x - 24, bottomTitle + 47);
    }
    g.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
