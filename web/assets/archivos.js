/* Kit del Alquiler — fotos y documentos guardados en este navegador (IndexedDB). */
(function () {
  'use strict';
  const KA = window.KA;
  const DB = 'kitdelalquiler', STORE = 'archivos';
  let dbp = null;
  function abrir() {
    if (dbp) return dbp;
    dbp = new Promise((ok, ko) => {
      if (!('indexedDB' in window)) { ko(new Error('Este navegador no permite guardar archivos.')); return; }
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('vivienda', 'viviendaId'); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    return dbp;
  }
  const tx = async (modo, fn) => { const db = await abrir(); return new Promise((ok, ko) => { const t = db.transaction(STORE, modo); const s = t.objectStore(STORE); const res = fn(s); t.oncomplete = () => ok(res && res.result !== undefined ? res.result : res); t.onerror = () => ko(t.error); }); };
  KA.archivos = {
    guardar: (a) => tx('readwrite', (s) => s.put(a)),
    borrar: (id) => tx('readwrite', (s) => s.delete(id)),
    obtener: (id) => tx('readonly', (s) => s.get(id)),
    listar: (viviendaId) => tx('readonly', (s) => s.index('vivienda').getAll(viviendaId)),
    todos: () => tx('readonly', (s) => s.getAll()),
    borrarDeVivienda: async (viviendaId) => { const l = await KA.archivos.listar(viviendaId); for (const a of l) await KA.archivos.borrar(a.id); }
  };
  /** Reduce una foto a un tamaño razonable (máx. 1600 px, JPEG) para ahorrar espacio. */
  KA.comprimirImagen = (file, max = 1600, calidad = 0.8) => new Promise((ok) => {
    if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) { ok(file); return; }
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { URL.revokeObjectURL(img.src); ok(b || file); }, 'image/jpeg', calidad);
    };
    img.onerror = () => ok(file);
    img.src = URL.createObjectURL(file);
  });
  KA.blobADataURL = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  KA.dataURLABlob = async (u) => (await fetch(u)).blob();
})();
