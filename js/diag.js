/* Panel de diagnóstico de video. Solo se carga con ?diag=1 (ver el <head> de index.html); no toca nada del sitio.
   Muestra qué hace este aparato con los videos y deja copiar el reporte. Se escribe en ES5 a propósito: debe correr aunque el aparato sea viejo. */
(function () {
  var d = document, nav = navigator, W = window;
  function q(s) { return d.querySelector(s); }
  function ver(sel, attr) { var e = q(sel), m = e && /[?&]v=(\d+)/.exec(e.getAttribute(attr) || ''); return m ? m[1] : '?'; }
  function mq(s) { try { return matchMedia(s).matches ? 1 : 0; } catch (e) { return '?'; } }
  var ua = nav.userAgent || '';
  var ios = (/OS (\d+)[_.](\d+)/.exec(ua) || []).slice(1, 3).join('.') || '?';
  var inapp = (/(Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|Snapchat|GSA\/|CriOS|FxiOS|EdgiOS|DuckDuckGo|TikTok|Twitter)/.exec(ua) || [])[1] || 'no (Safari)';
  var CLIP = 'assets/video/c40256.mp4', FX = 'grayscale(1) contrast(1.5) brightness(.75)';

  /* --- tres videos sueltos, aparte del sitio: A = autoplay simple, B = con filtro, C = como lo hace el sitio (src + play() desde JS, filtro, opacidad) --- */
  var tv = d.createElement('div');
  tv.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483646;display:flex;gap:6px;justify-content:center;padding:6px;background:rgba(0,0,0,.9);font:9px/1.2 ui-monospace,Menlo,monospace;color:#fff';
  var box = 'width:104px;height:58px;background:#333;display:block;object-fit:cover';
  tv.innerHTML =
    '<div><video id="dgA" autoplay muted loop playsinline preload="auto" src="' + CLIP + '" style="' + box + '"></video>A autoplay simple</div>' +
    '<div><video id="dgB" autoplay muted loop playsinline preload="auto" src="' + CLIP + '" style="' + box + ';filter:' + FX + '"></video>B con filtro</div>' +
    '<div><video id="dgC" muted loop playsinline preload="none" style="' + box + ';filter:' + FX + ';opacity:0;transition:opacity 1.6s"></video>C como el sitio</div>';

  var panel = d.createElement('div');
  panel.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;max-height:56vh;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(0,0,0,.9);color:#9f9;font:10px/1.35 ui-monospace,Menlo,monospace;padding:6px 8px;word-break:break-all';
  var bar = d.createElement('div');
  bar.style.cssText = 'display:flex;gap:6px;margin-bottom:5px';
  function btn(t, f) { var b = d.createElement('button'); b.textContent = t; b.style.cssText = 'font:700 11px/1 -apple-system,sans-serif;color:#000;background:#fff;border:0;border-radius:4px;padding:9px 12px'; b.onclick = f; bar.appendChild(b); return b; }
  var pre = d.createElement('pre');
  pre.style.cssText = 'margin:0;white-space:pre-wrap;font:inherit';
  var msgEl = d.createElement('span'); msgEl.style.cssText = 'align-self:center;color:#ff0';
  function msg(t) { msgEl.textContent = t; setTimeout(function () { msgEl.textContent = ''; }, 2500); }

  var cres = 'sin intentar';
  function startC() {
    var c = q('#dgC'); if (!c) return;
    c.muted = true; c.src = CLIP;
    var p = c.play();
    if (p && p.then) p.then(function () { cres = 'play() ok'; }, function (e) { cres = 'play() rechazado: ' + (e && e.name); });
    c.style.opacity = '.8';
  }
  function copy(t) {
    function fb() {
      var ta = d.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      d.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      try { d.execCommand('copy'); msg('copiado'); } catch (e) { msg('no se pudo copiar: selecciona el texto a mano'); }
      d.body.removeChild(ta);
    }
    if (nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(t).then(function () { msg('copiado'); }, fb); else fb();
  }
  btn('COPIAR REPORTE', function () { copy(report()); });
  btn('TOCAR VIDEOS', function () {   /* dentro de un toque: ¿arrancan los videos sueltos? */
    ['#dgA', '#dgB', '#dgC'].forEach(function (id) { var v = q(id); if (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } });
    msg('toque enviado');
  });
  var open = true;
  btn('OCULTAR', function (e) { open = !open; pre.style.display = open ? '' : 'none'; e.target.textContent = open ? 'OCULTAR' : 'MOSTRAR'; });
  bar.appendChild(msgEl);
  panel.appendChild(bar); panel.appendChild(pre);

  function st(v) {
    if (!v) return '-';
    return 'paused=' + (v.paused ? 1 : 0) + ' t=' + v.currentTime.toFixed(1) + ' rs=' + v.readyState + ' ns=' + v.networkState +
      (v.error ? ' ERR=' + v.error.code : '') + ' ' + v.videoWidth + 'x' + v.videoHeight;
  }
  function lum(v) {   /* brillo medio del cuadro (0-255): si el video corre pero esto da 0, se decodifica en negro */
    try {
      var c = lum.c || (lum.c = d.createElement('canvas')); c.width = c.height = 8;
      var x = c.getContext('2d'); x.drawImage(v, 0, 0, 8, 8);
      var a = x.getImageData(0, 0, 8, 8).data, s = 0, n = 0, i;
      for (i = 0; i < a.length; i += 4) { s += a[i] + a[i + 1] + a[i + 2]; n += 3; }
      return Math.round(s / n);
    } catch (e) { return 'x'; }
  }
  function report() {
    var L = [], t = new Date();
    L.push('DIAG video · build css=' + ver('link[href*="style.css"]', 'href') + ' main=' + ver('script[src*="main.js"]', 'src') + ' diag=' + ver('script[src*="diag.js"]', 'src') + ' · ' + t.toTimeString().slice(0, 8));
    L.push('iOS=' + ios + ' · app=' + inapp + ' · standalone=' + nav.standalone + ' · vis=' + d.visibilityState);
    L.push('UA: ' + ua);
    L.push('pantalla ' + innerWidth + 'x' + innerHeight + ' dpr' + W.devicePixelRatio + ' · reducir-movimiento=' + mq('(prefers-reduced-motion: reduce)') + ' coarse=' + mq('(pointer:coarse)') + ' hover=' + mq('(hover:hover)') + ' saveData=' + (nav.connection ? nav.connection.saveData : 'n/d'));
    var v0 = d.createElement('video');
    L.push('canPlayType: h264-main=' + (v0.canPlayType('video/mp4; codecs="avc1.4D401E"') || 'no') + ' h264-high=' + (v0.canPlayType('video/mp4; codecs="avc1.640014"') || 'no') + ' mp4=' + (v0.canPlayType('video/mp4') || 'no'));
    var er = W.__errs || [];
    L.push('errores JS: ' + (er.length ? er.length + '\n  ' + er.join('\n  ') : 'ninguno'));
    var vids = W.__vid, lk = W.__vlocked && W.__vlocked();
    var hint = q('#vhint');
    L.push('SITIO: bloqueo-detectado=' + lk + ' aviso-visible=' + (hint && hint.className.indexOf('on') > -1 ? 1 : 0) + ' · ' + (vids ? vids.length + ' conjuntos' : 'main.js NO expuso los videos (¿se rompió antes?)'));
    if (vids) vids.forEach(function (c) {
      var o = c.dbg();
      L.push('[' + o.set + '] activo=' + (o.act ? 1 : 0) + ' toma=' + o.i + ' atascado-ms=' + o.stuck);
      o.els.forEach(function (e, k) {
        if (e.src || e.on) L.push('   ' + (k ? 'B' : 'A') + ' ' + e.src + ' poster=' + e.poster + ' paused=' + (e.paused ? 1 : 0) + ' t=' + e.t + ' rs=' + e.rs + ' ns=' + e.ns + ' err=' + e.err + ' on=' + (e.on ? 1 : 0));
      });
    });
    var lg = W.__vlog || [];
    L.push('bitácora: ' + lg.slice(-14).map(function (r) { return r.join(' '); }).join(' | '));
    L.push('SUELTOS: A ' + st(q('#dgA')) + ' lum=' + (q('#dgA') ? lum(q('#dgA')) : '-'));
    L.push('         B ' + st(q('#dgB')));
    L.push('         C ' + st(q('#dgC')) + ' · ' + cres);
    return L.join('\n');
  }
  function draw() { pre.textContent = report(); }

  function boot() {
    d.body.appendChild(tv); d.body.appendChild(panel);
    startC(); draw(); setInterval(draw, 700);
  }
  if (d.body) boot(); else addEventListener('DOMContentLoaded', boot);
})();
