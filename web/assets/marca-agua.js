/* Marca de agua y tapar datos en documentos (fotos o PDF). Todo se hace en el navegador: nada se sube. */
(function () {
  'use strict';
  const KA = window.KA;
  const form = document.getElementById('f-marca');
  const vista = document.getElementById('vista-marca');
  const entrada = document.getElementById('archivo');
  const bDesc = document.getElementById('descargar'), bImp = document.getElementById('imprimir-marca');
  const MAX = 1800; // lado máximo en píxeles de cada página
  let paginas = []; // { base: canvas con el documento original, rects: [[x,y,w,h]], lienzo: canvas visible }
  let nombreBase = 'documento';

  const textoMarca = () => {
    const t = (form.texto.value || '').trim() || 'Copia solo para el alquiler';
    return `${t} · ${KA.fechaCorta(KA.hoy())}`;
  };

  function dibujar(pg) {
    const c = pg.lienzo, ctx = c.getContext('2d');
    ctx.drawImage(pg.base, 0, 0);
    ctx.fillStyle = '#000';
    pg.rects.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
    if (pg.arrastre) { const [x, y, w, h] = pg.arrastre; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x, y, w, h); }
    // Marca de agua en mosaico, girada
    const W = c.width, H = c.height, tam = Math.max(14, Math.round(Math.min(W, H) * (+form.tam.value || 0.05)));
    const txt = textoMarca();
    ctx.save();
    ctx.globalAlpha = +form.opacidad.value || 0.3;
    ctx.fillStyle = `rgb(${form.color.value})`;
    ctx.font = `600 ${tam}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-Math.PI / 7);
    const ancho = ctx.measureText(txt).width + tam * 2.5, alto = tam * 4;
    const R = Math.hypot(W, H);
    for (let y = -R, fila = 0; y < R; y += alto, fila++) {
      for (let x = -R + (fila % 2 ? ancho / 2 : 0); x < R; x += ancho) ctx.fillText(txt, x, y);
    }
    ctx.restore();
  }
  const dibujarTodo = () => paginas.forEach(dibujar);

  function crearPagina(fuente, w, h) {
    const k = Math.min(1, MAX / Math.max(w, h));
    const base = document.createElement('canvas');
    base.width = Math.round(w * k); base.height = Math.round(h * k);
    const bctx = base.getContext('2d');
    bctx.fillStyle = '#fff'; bctx.fillRect(0, 0, base.width, base.height);
    bctx.drawImage(fuente, 0, 0, base.width, base.height);
    const lienzo = document.createElement('canvas');
    lienzo.width = base.width; lienzo.height = base.height;
    lienzo.style.cssText = 'width:100%;height:auto;display:block;border:1px solid var(--borde);border-radius:8px;margin-bottom:12px;touch-action:none;cursor:crosshair';
    lienzo.setAttribute('aria-label', 'Documento con marca de agua');
    const pg = { base, lienzo, rects: [] };
    enlazarTapado(pg);
    return pg;
  }

  function enlazarTapado(pg) {
    const c = pg.lienzo; let ini = null;
    const punto = (ev) => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; };
    c.addEventListener('pointerdown', (ev) => { if (!form.tapar.checked) return; ini = punto(ev); c.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    c.addEventListener('pointermove', (ev) => { if (!ini) return; const [x, y] = punto(ev); pg.arrastre = [Math.min(ini[0], x), Math.min(ini[1], y), Math.abs(x - ini[0]), Math.abs(y - ini[1])]; dibujar(pg); });
    const fin = () => { if (!ini) return; if (pg.arrastre && pg.arrastre[2] > 4 && pg.arrastre[3] > 4) { pg.rects.push(pg.arrastre); ultima.push(pg); } pg.arrastre = null; ini = null; dibujar(pg); };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  }
  const ultima = [];

  async function cargarImagen(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
      return [crearPagina(img, img.naturalWidth, img.naturalHeight)];
    } finally { URL.revokeObjectURL(url); }
  }
  async function cargarPDF(file) {
    const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const out = [];
    for (let i = 1; i <= Math.min(doc.numPages, 12); i++) {
      const page = await doc.getPage(i);
      const v1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(2.5, MAX / Math.max(v1.width, v1.height)) });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      out.push(crearPagina(c, c.width, c.height));
    }
    if (doc.numPages > 12) vista.insertAdjacentHTML('afterbegin', '<p class="aviso ojo">Solo se muestran las 12 primeras páginas.</p>');
    return out;
  }

  entrada.addEventListener('change', async () => {
    const file = entrada.files[0]; if (!file) return;
    document.getElementById('nombre-archivo').textContent = file.name;
    nombreBase = (file.name.replace(/\.[^.]+$/, '') || 'documento').replace(/[^\w-]+/g, '-').slice(0, 40);
    vista.innerHTML = '<p>Preparando el documento…</p>';
    try {
      paginas = file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? await cargarPDF(file) : await cargarImagen(file);
      if (!paginas.length) throw new Error('vacío');
      vista.innerHTML = `<p class="ayuda" style="margin-top:0">${form.tapar.checked ? 'Arrastra sobre los datos que quieras tapar.' : ''}</p>`;
      paginas.forEach((pg) => vista.appendChild(pg.lienzo));
      dibujarTodo();
      bDesc.disabled = false; bImp.disabled = false;
    } catch (err) {
      vista.innerHTML = '<div class="aviso ojo">No hemos podido abrir ese archivo. Prueba con una foto (JPG o PNG) o con otro PDF.</div>';
      bDesc.disabled = true; bImp.disabled = true;
    }
    entrada.value = '';
  });
  form.addEventListener('input', dibujarTodo);
  form.addEventListener('change', dibujarTodo);
  document.getElementById('deshacer').addEventListener('click', () => { const pg = ultima.pop(); if (pg) { pg.rects.pop(); dibujar(pg); } });

  const aBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
  bDesc.addEventListener('click', async () => {
    dibujarTodo();
    for (let i = 0; i < paginas.length; i++) {
      const blob = await aBlob(paginas[i].lienzo);
      KA.descargar(blob, `${nombreBase}-con-marca${paginas.length > 1 ? '-pagina-' + (i + 1) : ''}.jpg`);
      if (paginas.length > 1) await new Promise((r) => setTimeout(r, 350));
    }
  });
  bImp.addEventListener('click', () => {
    dibujarTodo();
    const imgs = paginas.map((pg, i) => `<img src="${pg.lienzo.toDataURL('image/jpeg', 0.88)}" alt="Página ${i + 1}" style="width:100%;height:auto;display:block;${i ? 'break-before:page;page-break-before:always;' : ''}">`).join('');
    KA.imprimir(imgs, 'Documento con marca de agua');
  });
})();
