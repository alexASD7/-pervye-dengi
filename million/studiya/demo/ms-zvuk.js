/* Студия роликов — звук: обрезка тишины, сжатие длинных пауз, ровная громкость без хрипа. Всё на устройстве. */
(function (G) {
  "use strict";
  var MS = G.MS;

  /* Громкость окнами по 20 мс (RMS). */
  function okna(d, rate) {
    var n = Math.floor(rate * 0.02), out = [];
    for (var i = 0; i + n <= d.length; i += n) { var s = 0; for (var j = i; j < i + n; j++) s += d[j] * d[j]; out.push(Math.sqrt(s / n)); }
    return { rms: out, n: n };
  }

  /* Порог тишины: от шума фона (10-й процентиль) и от речи (90-й). */
  function porog(rms) {
    var a = rms.slice().sort(function (x, y) { return x - y; });
    var lo = a[Math.floor(a.length * 0.1)] || 0, hi = a[Math.floor(a.length * 0.9)] || 0;
    return Math.max(0.006, lo + (hi - lo) * 0.18);
  }

  /*
   * MS.obrabotat(AudioBuffer, {maxPauza}) →
   *   { data: Float32Array (моно), rate, map: f(старое время) → новое время, pauzy: [время середин пауз в новом звуке] }
   * Тишина в начале и в конце убирается, паузы длиннее maxPauza укорачиваются до неё.
   */
  MS.obrabotat = function (buf, opt) {
    opt = opt || {};
    var rate = buf.sampleRate, ch = buf.numberOfChannels, len = buf.length, mono = new Float32Array(len), c, i;
    for (c = 0; c < ch; c++) { var d = buf.getChannelData(c); for (i = 0; i < len; i++) mono[i] += d[i] / ch; }
    var o = okna(mono, rate), thr = porog(o.rms), n = o.n, maxP = Math.round((opt.maxPauza || 0.28) / 0.02);
    var voiced = o.rms.map(function (v) { return v > thr; });
    /* Сгладить: короткие провалы внутри слов не считать паузой. */
    for (i = 1; i < voiced.length - 1; i++) if (!voiced[i] && voiced[i - 1] && voiced[i + 1]) voiced[i] = true;
    var first = voiced.indexOf(true), last = voiced.lastIndexOf(true);
    if (first < 0) return { data: mono, rate: rate, map: function (t) { return t; }, pauzy: [], pusto: true };
    first = Math.max(0, first - 4); last = Math.min(voiced.length - 1, last + 6);
    /* Собрать куски: речь целиком, паузы — не длиннее maxP окон. */
    var keep = [], runSil = 0;
    for (i = first; i <= last; i++) {
      if (voiced[i]) runSil = 0; else runSil++;
      keep.push(voiced[i] || runSil <= maxP);
    }
    var outLen = keep.filter(Boolean).length * n, out = new Float32Array(outLen), pos = 0, oldT = [], newT = [], pauzy = [], inP = 0;
    for (i = 0; i < keep.length; i++) {
      var w = first + i;
      oldT.push(w * 0.02); newT.push(pos / rate);
      if (!keep[i]) { inP++; continue; }
      if (!voiced[w]) { inP++; if (inP === 3) pauzy.push(pos / rate); } else inP = 0;
      out.set(mono.subarray(w * n, w * n + n), pos); pos += n;
    }
    /* Мягкие стыки: 5 мс затухания вокруг вырезов не нужны — вырезаем только тишину. */
    normalizovat(out);
    var map = function (t) {
      if (t <= oldT[0]) return 0;
      for (var k = 1; k < oldT.length; k++) if (oldT[k] >= t) return newT[k - 1] + Math.min(t - oldT[k - 1], newT[k] - newT[k - 1]);
      return pos / rate;
    };
    return { data: out, rate: rate, map: map, pauzy: pauzy, dlit: pos / rate };
  };

  /* Ровная громкость: подтянуть тихий голос, срезать пики мягко (без хрипа). */
  function normalizovat(d) {
    var s = 0, i, cnt = 0;
    for (i = 0; i < d.length; i += 4) { s += d[i] * d[i]; cnt++; }
    var rms = Math.sqrt(s / Math.max(1, cnt)) || 1e-4;
    var gain = Math.min(6, 0.13 / rms); /* цель около −18 дБ */
    for (i = 0; i < d.length; i++) {
      var x = d[i] * gain;
      d[i] = x > 0.7 ? 0.7 + 0.28 * Math.tanh((x - 0.7) / 0.28) : x < -0.7 ? -0.7 - 0.28 * Math.tanh((-x - 0.7) / 0.28) : x;
    }
  }
  MS.normalizovat = normalizovat;

  /* Если касаний не было — разрезать голос на сцены по паузам, примерно по количеству фраз. */
  MS.scenyPoPauzam = function (z, nFraz) {
    var cuts = z.pauzy.slice();
    if (nFraz <= 1 || !cuts.length) return [0, z.dlit];
    var want = nFraz - 1, step = z.dlit / nFraz, chosen = [];
    for (var k = 1; k <= want; k++) {
      var target = step * k, best = null;
      cuts.forEach(function (c) { if (chosen.indexOf(c) < 0 && (best === null || Math.abs(c - target) < Math.abs(best - target))) best = c; });
      chosen.push(best === null ? target : best);
    }
    chosen.sort(function (a, b) { return a - b; });
    return [0].concat(chosen, [z.dlit]);
  };
})(typeof window !== "undefined" ? window : globalThis);
