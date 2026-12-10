/* Студия роликов — сборка mp4 на устройстве: кадры → H.264, голос → AAC, упаковка mp4-muxer. */
(function (G) {
  "use strict";
  var MS = G.MS, W = MS.W, H = MS.H, FPS = MS.FPS, Mux = null;

  MS.muxer = function (base) {
    if (Mux) return Promise.resolve(Mux);
    base = base || "";
    var parts = [];
    for (var i = 1; i <= 6; i++) parts.push(fetch(base + "mux-" + i + ".js", { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error("часть библиотеки не загрузилась"); return r.text(); }));
    return Promise.all(parts).then(function (t) {
      return import(URL.createObjectURL(new Blob([t.join("")], { type: "text/javascript" })));
    }).then(function (m) { Mux = m; return m; });
  };

  MS.vozmozhnosti = async function () {
    var r = { video: null, audio: null, share: false };
    if (!("VideoEncoder" in G)) return r;
    var vl = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640032"];
    for (var i = 0; i < vl.length && !r.video; i++) {
      try { if ((await VideoEncoder.isConfigSupported({ codec: vl[i], width: W, height: H, bitrate: 9e6, framerate: FPS })).supported) r.video = vl[i]; } catch (e) {}
    }
    if ("AudioEncoder" in G) {
      try { if ((await AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 1, bitrate: 128000 })).supported) r.audio = "mp4a.40.2"; } catch (e) {}
    }
    try { r.share = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"])], "t.mp4", { type: "video/mp4" })] })); } catch (e) {}
    return r;
  };

  /* Перемотать живое видео сцены к нужному моменту и дождаться кадра. */
  function k(v, t) {
    return new Promise(function (res) {
      if (!v || !v.duration) return res();
      var target = Math.min(v.duration - 0.04, (v._ot || 0) + t);
      if (Math.abs(v.currentTime - target) < 0.5 / FPS) return res();
      var done = false, fin = function () { if (!done) { done = true; v.removeEventListener("seeked", fin); res(); } };
      v.addEventListener("seeked", fin);
      setTimeout(fin, 700);
      v.currentTime = target;
    });
  }

  /*
   * MS.sobrat({rolik, st, src(i), zvuk:{data, rate}, onProgress(p), vozm}) → File
   * src(i) возвращает <video>, картинку или null для сцены i.
   */
  MS.sobrat = async function (o) {
    var vz = o.vozm || await MS.vozmozhnosti();
    if (!vz.video) throw new Error("Этот браузер не умеет собирать видео. Открой студию в Chrome или Safari (iOS 26+).");
    var M = await MS.muxer(o.base);
    var rate = o.zvuk ? o.zvuk.rate : 48000, ac = o.zvuk && vz.audio ? vz.audio : null;
    if (ac) {
      try { ac = (await AudioEncoder.isConfigSupported({ codec: ac, sampleRate: rate, numberOfChannels: 1, bitrate: 128000 })).supported ? ac : null; } catch (e) { ac = null; }
    }
    var target = new M.ArrayBufferTarget();
    var opt = { target: target, video: { codec: "avc", width: W, height: H, frameRate: FPS }, fastStart: "in-memory", firstTimestampBehavior: "offset" };
    if (ac) opt.audio = { codec: "aac", numberOfChannels: 1, sampleRate: rate };
    var mux = new M.Muxer(opt), err = null;
    var ve = new VideoEncoder({ output: function (c, m) { mux.addVideoChunk(c, m); }, error: function (e) { err = e; } });
    ve.configure({ codec: vz.video, width: W, height: H, bitrate: 9e6, framerate: FPS, latencyMode: "quality" });
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var g = cv.getContext("2d", { alpha: false });
    var dur = MS.dlitelnost(o.rolik), total = Math.round(dur * FPS);
    for (var f = 0; f < total; f++) {
      if (err) throw err;
      if (o.stop && o.stop()) throw new Error("Сборка остановлена");
      var t = f / FPS, sc = MS.scenaPo(o.rolik, t), s = o.src(sc.i);
      if (s && s.tagName === "VIDEO") await k(s, sc.lt);
      MS.kadr(g, o.rolik, t, o.st, o.src);
      var vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
      while (ve.encodeQueueSize > 4) await new Promise(function (r) { setTimeout(r, 4); });
      if (f % 6 === 0) { if (o.onProgress) o.onProgress(f / total); await new Promise(function (r) { setTimeout(r, 0); }); }
    }
    await ve.flush(); ve.close();
    if (ac) {
      var ae = new AudioEncoder({ output: function (c, m) { mux.addAudioChunk(c, m); }, error: function (e) { err = e; } });
      ae.configure({ codec: ac, sampleRate: rate, numberOfChannels: 1, bitrate: 128000 });
      var d = o.zvuk.data, maxS = Math.min(d.length, Math.round(rate * dur)), step = 4096;
      for (var p = 0; p < maxS; p += step) {
        var sl = d.subarray(p, Math.min(p + step, maxS));
        var ad = new AudioData({ format: "f32-planar", sampleRate: rate, numberOfFrames: sl.length, numberOfChannels: 1, timestamp: Math.round(p * 1e6 / rate), data: sl });
        ae.encode(ad); ad.close();
      }
      await ae.flush(); ae.close();
      if (err) throw err;
    }
    mux.finalize();
    if (o.onProgress) o.onProgress(1);
    return new File([target.buffer], (o.imya || "rolik") + ".mp4", { type: "video/mp4" });
  };

  /* Сохранить: на телефоне — меню «Поделиться → Сохранить видео», иначе файлом. */
  MS.sohranit = async function (file) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "share"; } catch (e) { if (e.name === "AbortError") return "otmena"; }
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    return "file";
  };
})(typeof window !== "undefined" ? window : globalThis);
