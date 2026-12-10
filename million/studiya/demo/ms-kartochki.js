/* Студия роликов — карточки. Каждая рисуется в рамке box и живёт всё время сцены: вход, движение, никакой статики. */
(function (G) {
  "use strict";
  var MS = G.MS, K = MS.KART = {};

  function plashka(g, x, y, text, st, color) {
    g.font = "600 40px " + MS.F.t;
    var w = g.measureText(text).width + 44;
    g.fillStyle = color || st.pal.acc; MS.rr(g, x, y, w, 68, 34); g.fill();
    g.fillStyle = st.pal.ink; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(text, x + 22, y + 35);
    return w;
  }
  function kartaFon(g, x, y, w, h, st, a) {
    g.save(); g.globalAlpha *= a;
    g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 50; g.shadowOffsetY = 18;
    g.fillStyle = st.pal.card; MS.rr(g, x, y, w, h, st.rad); g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = st.pal.line; g.lineWidth = 2; MS.rr(g, x, y, w, h, st.rad); g.stroke();
    g.restore();
  }
  /* Вход: поднимается и проявляется с лёгким перелётом; дальше еле заметно «дышит». */
  function vhod(g, box, lt, st) {
    var k = MS.back(lt / 0.5), fl = Math.sin(lt * 1.6) * 6;
    g.translate(box.x + box.w / 2, box.y + box.h / 2 + (1 - k) * 140 + fl);
    g.rotate((1 - k) * 0.06 * st.naklon);
    var s = 0.92 + 0.08 * k; g.scale(s, s);
    g.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
    g.globalAlpha = MS.cl(lt / 0.25);
  }

  K.shag = function (g, d, lt, dur, st, box) {
    g.save(); vhod(g, box, lt, st);
    var w = box.w - 60, h = 500, x = box.x + 40, y = box.y + (box.h - h) / 2;
    kartaFon(g, x, y, w, h, st, 1);
    plashka(g, x + 50, y + 50, "Шаг " + d.n + (d.iz ? " из " + d.iz : ""), st);
    g.fillStyle = st.pal.text; g.textAlign = "left"; g.textBaseline = "alphabetic";
    var f = MS.fit(g, d.tekst, "600 {s}px " + MS.F.z, 100, 60, w - 100, 2);
    f.lines.forEach(function (l, i) { g.fillText(l, x + 50, y + 130 + f.size + i * (f.size * 1.15)); });
    var p = MS.inout((lt - 0.3) / Math.max(0.5, dur - 0.6));
    g.fillStyle = st.pal.line; MS.rr(g, x + 50, y + h - 80, w - 100, 22, 11); g.fill();
    g.fillStyle = st.pal.acc; MS.rr(g, x + 50, y + h - 80, Math.max(22, (w - 100) * p), 22, 11); g.fill();
    g.restore();
  };

  K.chislo = function (g, d, lt, dur, st, box) {
    g.save(); vhod(g, box, lt, st);
    var v = d.ot + (d.do - d.ot) * MS.out3((lt - 0.2) / Math.min(1.6, dur * 0.6));
    var s = (d.prefix || "") + Math.round(v).toLocaleString("ru-RU") + (d.suffix || "");
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    var f = MS.fit(g, s, "600 {s}px " + MS.F.z, 230, 120, box.w - 120, 1);
    g.fillStyle = st.pal.acc; g.fillText(s, cx, cy + 40);
    g.fillStyle = st.pal.text;
    var p = MS.fit(g, d.podpis || "", "400 {s}px " + MS.F.t, 64, 44, box.w - 120, 2);
    p.lines.forEach(function (l, i) { g.fillText(l, cx, cy + 140 + i * p.size * 1.2); });
    g.restore();
  };

  K.chat = function (g, d, lt, dur, st, box) {
    var msgs = d.soobsh || [], per = Math.max(0.7, (dur - 0.6) / Math.max(1, msgs.length));
    var x = box.x + 30, w = box.w - 60;
    var shown = Math.min(msgs.length, 1 + Math.floor(lt / per));
    var items = [];
    for (var i = 0; i < msgs.length; i++) {
      g.font = "400 54px " + MS.F.t;
      var lines = MS.wrap(g, msgs[i].t, w * 0.8 - 70);
      items.push({ m: msgs[i], lines: lines, h: lines.length * 68 + 52, k: MS.back((lt - i * per) / 0.35) });
    }
    /* Место под все сообщения считается заранее: чат стоит по центру и не прыгает; если не влезает — плавно уезжает вверх. */
    var sum = function (n) { return items.slice(0, n).reduce(function (a, it) { return a + it.h + 22; }, 50); };
    var y = Math.max(box.y + 40, box.y + (box.h - sum(items.length) - 90) / 2 + 40);
    var over = y + sum(shown) + 90 - (box.y + box.h);
    if (over > 0) y -= over;
    g.save(); g.globalAlpha = MS.cl(lt / 0.25);
    g.fillStyle = st.pal.mute; g.font = "600 40px " + MS.F.t; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText(d.imya || "Бот", x, y); y += 50;
    g.font = "400 54px " + MS.F.t;
    items.slice(0, shown).forEach(function (it) {
      var bw = Math.min(w * 0.8, Math.max.apply(null, it.lines.map(function (l) { return g.measureText(l).width; })) + 70);
      var me = it.m.kto === "ya", bx = me ? x + w - bw : x;
      g.save(); g.globalAlpha *= MS.cl(it.k * 1.5);
      g.translate(0, (1 - it.k) * 40);
      g.fillStyle = me ? st.pal.acc : st.pal.card; MS.rr(g, bx, y, bw, it.h, 34); g.fill();
      if (!me) { g.strokeStyle = st.pal.line; g.lineWidth = 2; MS.rr(g, bx, y, bw, it.h, 34); g.stroke(); }
      g.fillStyle = me ? st.pal.ink : st.pal.text; g.font = "400 54px " + MS.F.t;
      it.lines.forEach(function (l, j) { g.fillText(l, bx + 35, y + 74 + j * 68); });
      g.restore(); y += it.h + 22;
    });
    if (shown < msgs.length && (lt % per) > per * 0.45) {
      var tx = msgs[shown].kto === "ya" ? x + w - 150 : x;
      g.fillStyle = st.pal.card; MS.rr(g, tx, y, 150, 70, 35); g.fill();
      for (var j = 0; j < 3; j++) { g.fillStyle = st.pal.mute; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(lt * 5 + j)); g.beginPath(); g.arc(tx + 45 + j * 30, y + 35, 9, 0, 6.283); g.fill(); }
    }
    g.restore();
  };

  K.spisok = function (g, d, lt, dur, st, box) {
    g.save(); vhod(g, box, lt, st);
    var it = d.punkty || [], per = Math.max(0.5, (dur - 0.6) / Math.max(1, it.length));
    var x = box.x + 40, w = box.w - 80, rowH = 132, h = it.length * rowH + (d.zag ? 150 : 60), y = box.y + (box.h - h) / 2;
    kartaFon(g, x, y, w, h, st, 1);
    var yy = y + 50;
    if (d.zag) { g.fillStyle = st.pal.text; g.font = "600 66px " + MS.F.z; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(d.zag, x + 50, yy + 56); yy += 110; }
    it.forEach(function (p, i) {
      var k = MS.back((lt - 0.3 - i * per) / 0.3), on = k > 0.01;
      g.strokeStyle = on ? st.pal.acc : st.pal.line; g.lineWidth = 5;
      MS.rr(g, x + 50, yy + 14, 60, 60, 16); g.stroke();
      if (on) { g.save(); g.translate(x + 80, yy + 44); g.scale(k, k); g.fillStyle = st.pal.acc; MS.rr(g, -30, -30, 60, 60, 16); g.fill(); g.strokeStyle = st.pal.ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-3, 12); g.lineTo(16, -12); g.stroke(); g.restore(); }
      g.globalAlpha = on ? 1 : 0.45; g.fillStyle = st.pal.text; g.font = "400 56px " + MS.F.t; g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText(p, x + 140, yy + 46); g.globalAlpha = 1;
      yy += rowH;
    });
    g.restore();
  };

  K.sravnenie = function (g, d, lt, dur, st, box) {
    var cols = [d.a, d.b], gap = 30, cw = (box.w - 40 - gap) / 2, ch = Math.min(box.h - 220, 640);
    var y = box.y + (box.h - ch) / 2 + 40;
    g.save();
    g.fillStyle = st.pal.text; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.globalAlpha = MS.cl(lt / 0.3);
    var f = MS.fit(g, d.vopros || "Кто победил?", "600 {s}px " + MS.F.z, 80, 50, box.w - 80, 1);
    g.fillText(f.lines[0], box.x + box.w / 2, y - 60);
    cols.forEach(function (c, i) {
      var k = MS.back((lt - 0.2 - i * 0.35) / 0.45), x = box.x + 20 + i * (cw + gap);
      g.save(); g.globalAlpha = MS.cl(k); g.translate(0, (1 - k) * 80);
      kartaFon(g, x, y, cw, ch, st, 1);
      plashka(g, x + 30, y + 30, c.z, st, i ? st.pal.acc2 : st.pal.acc);
      g.fillStyle = st.pal.text; g.textAlign = "left";
      var ff = MS.fit(g, c.t, "400 {s}px " + MS.F.t, 54, 36, cw - 60, 6);
      ff.lines.forEach(function (l, j) { g.fillText(l, x + 30, y + 140 + ff.size + j * ff.size * 1.25); });
      g.restore();
    });
    var pulse = 1 + 0.06 * Math.sin(lt * 6);
    g.save(); g.translate(box.x + box.w / 2, y + 64); g.scale(pulse, pulse);
    g.fillStyle = st.pal.acc; g.beginPath(); g.arc(0, 0, 58, 0, 6.283); g.fill();
    g.fillStyle = st.pal.ink; g.font = "600 44px " + MS.F.z; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("VS", 0, 2);
    g.restore(); g.restore();
  };

  /* Скриншот оживает: телефон, прокрутка к нужному месту, касание пальцем, подсветка. */
  K.ekran = function (g, d, lt, dur, st, box) {
    var img = d.img; if (!img) return;
    var pw = Math.min(box.w - 160, (box.h - 80) * 0.5), ph = pw * 2.05, px = box.x + (box.w - pw) / 2, py = box.y + (box.h - ph) / 2;
    g.save(); vhod(g, box, lt, st);
    g.fillStyle = "#05060a"; MS.rr(g, px - 18, py - 18, pw + 36, ph + 36, 70); g.fill();
    g.save(); MS.rr(g, px, py, pw, ph, 54); g.clip();
    var iw = img.width || img.videoWidth, ih = img.height || img.videoHeight, sc = pw / iw, dh = ih * sc;
    var fo = d.fokus || { x: 0.5, y: 0.5, w: 0.8, h: 0.15 };
    var zoomK = MS.inout((lt - dur * 0.45) / 0.6), zoom = 1 + zoomK * ((d.zum || 1.6) - 1);
    var scrollK = MS.inout((lt - 0.2) / Math.max(0.6, dur * 0.4));
    var targetY = Math.max(0, Math.min(dh - ph, fo.y * dh - ph / 2));
    var oy = -targetY * scrollK;
    var fx = px + fo.x * pw, fy = py + oy + fo.y * dh;
    g.translate(fx, fy); g.scale(zoom, zoom); g.translate(-fx, -fy);
    g.drawImage(img, px, py + oy, pw, dh);
    var hk = MS.out3((lt - dur * 0.35) / 0.4);
    if (hk > 0) {
      var hx = px + (fo.x - fo.w / 2) * pw, hy = py + oy + (fo.y - fo.h / 2) * dh;
      g.strokeStyle = st.pal.acc; g.lineWidth = 7 / zoom; g.globalAlpha = hk;
      MS.rr(g, hx, hy, fo.w * pw, fo.h * dh, 18); g.stroke(); g.globalAlpha = 1;
    }
    g.restore();
    var tk = (lt - dur * 0.3) / 0.5;
    if (tk > -0.6 && tk < 1.6) {
      var fxx = fx + (1 - MS.out3(tk + 0.6)) * 260, fyy = fy + 60 + (1 - MS.out3(tk + 0.6)) * 340;
      if (tk > 0 && tk < 1) { g.strokeStyle = st.pal.acc; g.lineWidth = 6; g.globalAlpha = 1 - tk; g.beginPath(); g.arc(fx, fy, 30 + tk * 90, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = "rgba(255,255,255,.92)"; g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3;
      g.beginPath(); g.arc(fxx, fyy, 34 - (tk > 0 && tk < 0.3 ? 6 : 0), 0, 6.283); g.fill(); g.stroke();
    }
    g.restore();
  };

  K.zagolovok = function (g, d, lt, dur, st, box) {
    g.save(); vhod(g, box, lt, st);
    g.fillStyle = st.pal.text; g.textAlign = "center"; g.textBaseline = "alphabetic";
    var f = MS.fit(g, d.tekst, "600 {s}px " + MS.F.z, 110, 60, box.w - 120, 4);
    var y = box.y + box.h / 2 - (f.lines.length - 1) * f.size * 0.6;
    f.lines.forEach(function (l, i) {
      var k = MS.out3((lt - 0.1 - i * 0.12) / 0.4);
      g.globalAlpha = k; g.fillText(l, box.x + box.w / 2, y + i * f.size * 1.2 + (1 - k) * 30);
    });
    if (d.akcent) { var w = MS.inout((lt - 0.5) / 0.5) * (box.w * 0.4); g.globalAlpha = 1; g.fillStyle = st.pal.acc; MS.rr(g, box.x + (box.w - w) / 2, y + f.lines.length * f.size * 1.2 - 10, w, 14, 7); g.fill(); }
    g.restore();
  };

  K.finalnaya = function (g, d, lt, dur, st, box) {
    g.save(); vhod(g, box, lt, st);
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    g.fillStyle = st.pal.text; g.textAlign = "center"; g.textBaseline = "alphabetic";
    var f = MS.fit(g, d.prizyv || "Напиши в комментариях", "400 {s}px " + MS.F.t, 64, 42, box.w - 100, 2);
    f.lines.forEach(function (l, i) { g.fillText(l, cx, cy - 150 - (f.lines.length - 1 - i) * f.size * 1.2); });
    var s = 1 + 0.05 * Math.sin(lt * 7);
    g.translate(cx, cy + 40); g.scale(s, s);
    g.font = "600 140px " + MS.F.z; var w = Math.min(box.w - 40, g.measureText(d.slovo).width + 130);
    g.fillStyle = st.pal.acc; MS.rr(g, -w / 2, -125, w, 190, 44); g.fill();
    g.fillStyle = st.pal.ink; g.fillText(d.slovo, 0, 22);
    g.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
