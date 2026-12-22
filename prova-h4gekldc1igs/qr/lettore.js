// Lettura del QR del circolo dentro la pagina (22/12/2026). Usa jsQR 1.4.0 (Apache 2.0, LICENSE.txt), caricata
// solo quando serve. Le immagini della fotocamera restano sul telefono: non si salvano e non si inviano.
// Risposta: il testo del QR, '' se annullato, 'errore:permesso' o 'errore:fotocamera'.
function burracoLeggiQr() {
  return new Promise(function (risposta) {
    var flusso = null, finito = false, orologio = 0;
    var velo = document.createElement('div');
    velo.setAttribute('role', 'dialog');
    velo.setAttribute('aria-label', 'Inquadra il QR del circolo');
    velo.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0F2547;color:#fff;overflow:hidden;' +
      'font:600 18px/1.35 Figtree,system-ui,sans-serif;text-align:center';
    velo.innerHTML =
      '<video playsinline muted autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>' +
      '<div style="position:absolute;left:50%;top:50%;width:min(70vw,300px);aspect-ratio:1;transform:translate(-50%,-50%);' +
      'border:4px solid #FFB638;border-radius:20px;box-shadow:0 0 0 200vmax rgba(15,37,71,.62)"></div>' +
      '<p aria-live="polite" style="position:absolute;left:20px;right:20px;top:calc(28px + env(safe-area-inset-top));margin:0">' +
      'Inquadra il QR del circolo</p>' +
      '<button type="button" style="position:absolute;left:20px;right:20px;bottom:calc(24px + env(safe-area-inset-bottom));' +
      'max-width:480px;margin:0 auto;min-height:52px;border:0;border-radius:12px;background:#fff;color:#0F3D78;font:inherit">Annulla</button>';
    var video = velo.querySelector('video'), scritta = velo.querySelector('p'), annulla = velo.querySelector('button');
    function chiudi(esito) {
      if (finito) return;
      finito = true;
      clearTimeout(orologio);
      if (flusso) flusso.getTracks().forEach(function (t) { t.stop(); });
      window.removeEventListener('popstate', indietro);
      document.removeEventListener('visibilitychange', nascosta);
      velo.remove();
      risposta(esito);
    }
    function indietro() { chiudi(''); }
    function nascosta() { if (document.hidden) chiudi(''); }
    annulla.onclick = indietro;
    window.addEventListener('popstate', indietro);
    document.addEventListener('visibilitychange', nascosta);
    document.body.appendChild(velo);
    annulla.focus();

    var tela = document.createElement('canvas'), penna = tela.getContext('2d', { willReadFrequently: true });
    function guarda() {
      if (finito) return;
      if (video.videoWidth) {
        // il quadrato centrale dell'immagine, ridotto: basta e non affatica i telefoni vecchi
        var lato = Math.min(video.videoWidth, video.videoHeight), px = Math.min(lato, 640);
        tela.width = tela.height = px;
        penna.drawImage(video, (video.videoWidth - lato) / 2, (video.videoHeight - lato) / 2, lato, lato, 0, 0, px, px);
        var r = window.jsQR(penna.getImageData(0, 0, px, px).data, px, px, { inversionAttempts: 'dontInvert' });
        if (r && r.data) {
          if (/[?&](server|c)=[^&]/.test(r.data)) { chiudi(r.data); return; }
          scritta.textContent = 'Questo QR non è di un circolo. Inquadra quello sul foglio di gioco o in sala.';
        }
      }
      orologio = setTimeout(guarda, 150);
    }
    function libreria() {
      if (window.jsQR) return Promise.resolve();
      return new Promise(function (ok, no) {
        var s = document.createElement('script');
        s.src = 'qr/jsQR.js'; s.onload = ok; s.onerror = no;
        document.head.appendChild(s);
      });
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { chiudi('errore:fotocamera'); return; }
    var pronta = libreria();
    pronta.catch(function () {});
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } })
      .then(function (f) {
        flusso = f;
        if (finito) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
        video.srcObject = f;
        video.play().catch(function () {});
        return pronta.then(guarda);
      })
      .catch(function (e) { chiudi(e && e.name === 'NotAllowedError' ? 'errore:permesso' : 'errore:fotocamera'); });
  });
}
