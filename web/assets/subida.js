/* Calculadora de subida del alquiler: asistente paso a paso + modo con todos los datos */
(function () {
  'use strict';
  const KA = window.KA;
  const form = document.getElementById('form-subida');
  const res = document.getElementById('resultado');
  const asis = document.getElementById('asistente');
  const zonaCarta = document.getElementById('zona-carta');
  const $ = (id) => document.getElementById(id);
  let fechaTocada = false;
  let ultimo = null;
  let viviendaActual = null;

  const rol = () => (form.querySelector('input[name="rol"]:checked') || {}).value || 'casero';

  // Meses disponibles (opciones avanzadas) y tabla de índices
  KA.mesesDisponibles('irav').slice().reverse().forEach((ym) => {
    const o = document.createElement('option'); o.value = ym; o.textContent = KA.mesTexto(ym); $('mesManual').appendChild(o);
  });
  const tb = document.querySelector('#tabla-indices tbody');
  KA.mesesDisponibles('irav').slice(-12).reverse().forEach((ym) => {
    const ipc = KA.valor('ipc', ym);
    tb.insertAdjacentHTML('beforeend', `<tr><td>${KA.mesTexto(ym)}</td><td class="num">${KA.pct(KA.valor('irav', ym))}</td><td class="num">${ipc == null ? '—' : KA.pct(ipc, 1)}</td></tr>`);
  });

  function proximoAniversario(firma) {
    const desde = KA.sumarDias(KA.hoy(), -45);
    for (let i = 1; i < 60; i++) { const a = KA.sumarAnios(firma, i); if (a >= desde) return a; }
    return null;
  }

  function sincronizar() {
    $('campo-fijo').classList.toggle('oculto', $('clausula').value !== 'fijo');
    const pacto = (form.querySelector('input[name="pacto"]:checked') || {}).value === 'si';
    $('campo-pacto').classList.toggle('oculto', !pacto);
    document.querySelectorAll('.rol-inquilino').forEach((el) => el.classList.toggle('oculto', rol() !== 'inquilino'));
    const firma = KA.parseFecha($('firma').value);
    if (firma && !fechaTocada) { const a = proximoAniversario(firma); if (a) $('fechaAct').value = KA.isoFecha(a); }
  }

  function calcular() {
    sincronizar();
    const d = KA.leerForm(form);
    const p = {
      renta: KA.leerNumero(d.renta), fechaAct: KA.parseFecha(d.fechaAct), clausula: d.clausula,
      fijo: KA.leerNumero(d.fijo), porEncimaIndice: d.porEncima, pacto: d.pacto === 'si',
      pactoPct: KA.leerNumero(d.pactoPct), mesManual: d.mesManual || null
    };
    if (p.clausula === 'fijo' && !Number.isFinite(p.fijo)) return mostrar('<p>Falta el porcentaje fijo que dice tu contrato.</p>');
    if (p.pacto && !Number.isFinite(p.pactoPct)) return mostrar('<p>Falta la subida que habéis acordado.</p>');
    if (!(p.renta > 0) || !p.fechaAct) return mostrar('<p>Faltan la renta y la fecha del contrato.</p>');
    const r = KA.calcularSubida(p);
    ultimo = { p, r };
    if (!r.ok) return mostrar(`<div class="aviso mal">${r.error}</div>`);
    const inq = rol() === 'inquilino';
    let frase;
    if (r.pct === 0) frase = inq ? `<b>No te pueden subir el alquiler</b> en esta anualidad. Sigues pagando ${KA.eur(p.renta)} al mes.` : `<b>No puedes subir el alquiler</b> en esta anualidad. Se queda en ${KA.eur(p.renta)} al mes.`;
    else if (r.pct < 0) frase = `El alquiler <b>baja un ${KA.pct(-r.pct)}</b>: de ${KA.eur(p.renta)} a <b>${KA.eur(r.nuevaRenta)}</b> al mes.`;
    else frase = (inq ? 'Te pueden subir el alquiler como mucho un ' : 'Puedes subir el alquiler como mucho un ') + `<b>${KA.pct(r.pct)}</b>: de ${KA.eur(p.renta)} a <b>${KA.eur(r.nuevaRenta)}</b> al mes (${KA.eur(r.difMes)} más).`;

    let semaforo = '';
    const pedido = KA.leerNumero(d.pedido);
    if (inq && pedido > 0) {
      const exceso = KA.redondear(pedido - r.nuevaRenta, 2);
      semaforo = exceso > 0.009
        ? `<div class="semaforo rojo"><span class="luz">✕</span><div>Te piden ${KA.eur(exceso)} al mes de más (${KA.eur(exceso * 12)} al año).<small>Lo correcto serían ${KA.eur(r.nuevaRenta)}. Pide que lo corrijan con la carta de abajo y sigue pagando la renta que sí corresponde mientras lo aclaráis.</small></div></div>`
        : `<div class="semaforo verde"><span class="luz">✓</span><div>Lo que te piden (${KA.eur(pedido)}) es correcto.<small>Está dentro del máximo legal con los datos que has dado.</small></div></div>`;
    }
    const avisos = r.avisos.map((a) => `<div class="aviso ${a.t}">${a.m}</div>`).join('');
    const botones = inq
      ? `<button class="boton grande" type="button" data-carta="corregir-subida">✉️ Carta para pedir que lo corrijan</button>`
      : `<button class="boton grande" type="button" data-carta="aviso-subida">✉️ Crear la carta de aviso</button>
         <button class="boton secundario grande" type="button" id="btn-nota">🧾 Ponerlo en el próximo recibo</button>`;
    mostrar(`
      <p class="paso-n">Resultado</p>
      <p class="frase-resultado">${frase}</p>
      ${semaforo}${avisos}
      <div class="aviso info">📅 <b>Desde cuándo:</b> la nueva renta se cobra desde el mes siguiente a avisar por escrito.</div>
      <div class="botones">${botones}</div>
      <details style="margin-top:16px"><summary>¿Por qué? Ver la explicación detallada</summary>
        <div class="resumen">
          <div><b>${KA.pct(r.irav)}</b><span>IRAV de ${KA.mesTexto(r.mesRef)}</span></div>
          <div><b>${r.ipc == null ? '—' : KA.pct(r.ipc, 1)}</b><span>IPC de ${KA.mesTexto(r.mesRef)}</span></div>
          <div><b>${KA.eur(r.nuevaRenta)}</b><span>nueva renta mensual</span></div>
          <div><b>${r.difAnio >= 0 ? '+' : ''}${KA.eur(r.difAnio)}</b><span>diferencia al año</span></div>
        </div>
        <ul class="explica">${r.explicacion.map((x) => `<li>${x}</li>`).join('')}</ul>
        <p>${r.exigible}</p>
        <p class="fuente">Normativa revisada el ${KA.REVISION_LEGAL}: art. 18 LAU y DF 6.ª del <a href="${KA.LEY.boe.rdl}" target="_blank" rel="noopener">RDL 29/2026</a>. Índices del INE. Resultado orientativo, no es asesoramiento jurídico.</p>
      </details>
      <div class="botones"><button class="boton-texto" type="button" id="btn-cambiar">↺ Cambiar mis respuestas</button></div>`);
    res.querySelectorAll('[data-carta]').forEach((b) => b.addEventListener('click', () => abrirCarta(b.dataset.carta)));
    const bn = document.getElementById('btn-nota');
    if (bn) bn.addEventListener('click', () => {
      const nota = `Aviso de actualización de renta (art. 18.2 LAU): a partir del mes siguiente a este recibo la renta mensual se actualiza un ${KA.pct(r.pct)} (${r.regla === 'df6b' ? 'tope del 2 % del RDL 29/2026' : 'IRAV de ' + KA.mesTexto(r.mesRef) + ': ' + KA.pct(r.irav)}) y pasa de ${KA.eur(p.renta)} a ${KA.eur(r.nuevaRenta)}.`;
      KA.guardar('nota-recibo', nota);
      location.href = '../recibo-alquiler/' + (viviendaActual ? '?vivienda=' + encodeURIComponent(viviendaActual.id) : '');
    });
  }

  function mostrar(html) {
    res.innerHTML = html;
    const b = document.getElementById('btn-cambiar');
    if (b) b.addEventListener('click', () => { res.classList.add('oculto'); asis.classList.remove('oculto'); zonaCarta.innerHTML = ''; iniciarAsistente(); asis.scrollIntoView({ behavior: 'smooth' }); });
  }

  function verResultado() {
    asis.classList.add('oculto');
    res.classList.remove('oculto');
    calcular();
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function abrirCarta(id) {
    if (!ultimo) return;
    const { p, r } = ultimo;
    const sig = KA.sumarMeses(KA.hoy(), 1);
    const base = KA.datosCartaDeVivienda(viviendaActual, rol());
    const datos = Object.assign(base, {
      fechaContrato: $('firma').value || base.fechaContrato,
      renta: String(p.renta).replace('.', ','),
      pct: String(r.pct).replace('.', ','),
      nuevaRenta: String(r.nuevaRenta).replace('.', ','),
      indice: r.regla === 'df6b' ? `límite extraordinario del 2 % del RDL 29/2026 (IRAV de ${KA.mesTexto(r.mesRef)}: ${KA.pct(r.irav)})` : `IRAV de ${KA.mesTexto(r.mesRef)} (${KA.pct(r.irav)})`,
      mesDesde: `${KA.MESES[sig.getMonth()]} de ${sig.getFullYear()}`,
      detalle: r.explicacion.map((x) => x.replace(/<[^>]+>/g, '')).join(' ')
    });
    KA.editorCarta(zonaCarta, id, datos, { scroll: true });
  }

  /* ----- Asistente: una pregunta cada vez ----- */
  const PASOS = [
    { id: 'rol', pregunta: '¿Quién eres?', tipo: 'opciones', opciones: [
      { v: 'casero', t: 'Soy el casero', sub: 'Alquilo mi piso a otra persona', icono: '🏠' },
      { v: 'inquilino', t: 'Soy el inquilino', sub: 'Vivo de alquiler', icono: '🧳' }] },
    { id: 'renta', pregunta: '¿Cuánto se paga ahora de alquiler al mes?', ayuda: 'Solo la renta, sin gastos de comunidad ni luz.', tipo: 'numero', placeholder: 'Ej.: 850', validar: KA.validarNumero(1) },
    { id: 'firma', pregunta: '¿Qué día se firmó el contrato?', ayuda: 'Suele aparecer al principio o al final del contrato.', tipo: 'fecha', validar: KA.validarFecha },
    { id: 'clausula', pregunta: '¿Qué dice el contrato sobre subir el alquiler cada año?', ayuda: 'Busca palabras como «actualización», «IPC» o «IRAV».', tipo: 'opciones', opciones: [
      { v: 'ipc', t: 'Que sube con el IPC', icono: '📈' },
      { v: 'irav', t: 'Que sube con el IRAV', icono: '📊' },
      { v: 'generica', t: 'Que sube, pero no dice cuánto', icono: '❔' },
      { v: 'fijo', t: 'Que sube un % fijo', sub: 'Por ejemplo, un 3 % cada año', icono: '🔢' },
      { v: 'ninguna', t: 'No dice nada de subir', icono: '🚫' },
      { v: 'nose', t: 'No lo sé', icono: '🤷' }] },
    { id: 'fijo', si: (r) => r.clausula === 'fijo', pregunta: '¿Qué porcentaje fijo dice el contrato?', tipo: 'numero', placeholder: 'Ej.: 3', validar: KA.validarNumero(0) },
    { id: 'porEncima', si: (r) => r.clausula !== 'ninguna', pregunta: '¿El alquiler es más caro que el precio de referencia del Gobierno?', ayuda: 'Si no lo sabes, elige «No lo sé». Se puede mirar gratis en <a href="https://serpavi.mivau.gob.es/" target="_blank" rel="noopener">SERPAVI</a> con la dirección o la referencia catastral.', tipo: 'opciones', opciones: [
      { v: 'no', t: 'No, es igual o más barato', icono: '👍' },
      { v: 'si', t: 'Sí, es más caro', icono: '💶' },
      { v: 'nose', t: 'No lo sé', icono: '🤷' }] },
    { id: 'pacto', pregunta: '¿Habéis firmado este año un acuerdo para subir una cantidad distinta?', tipo: 'opciones', opciones: [
      { v: 'no', t: 'No', icono: '✋' },
      { v: 'si', t: 'Sí, hemos firmado un acuerdo', icono: '🤝' }] },
    { id: 'pactoPct', si: (r) => r.pacto === 'si', pregunta: '¿Qué subida habéis acordado (en %)?', tipo: 'numero', placeholder: 'Ej.: 2,5', validar: KA.validarNumero(0) },
    { id: 'pedido', si: (r) => r.rol === 'inquilino', opcional: true, pregunta: '¿Cuánto te piden pagar a partir de ahora?', ayuda: 'Escribe la nueva renta que te pide el casero y te decimos si es correcta. Si aún no te ha dicho nada, salta esta pregunta.', tipo: 'numero', placeholder: 'Ej.: 880' }
  ];

  function iniciarAsistente() {
    const previo = KA.leerForm(form);
    KA.asistente(asis, {
      pasos: PASOS,
      respuestas: { rol: previo.rol },
      alTerminar: (resp) => {
        fechaTocada = false;
        KA.rellenarForm(form, {
          rol: resp.rol, renta: resp.renta, firma: resp.firma, clausula: resp.clausula, fijo: resp.fijo || '',
          porEncima: resp.porEncima || 'no', pacto: resp.pacto || 'no', pactoPct: resp.pactoPct || '', pedido: resp.pedido || '', mesManual: ''
        });
        verResultado();
      }
    });
  }

  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    viviendaActual = v;
    const c = v.contrato || {};
    fechaTocada = false;
    KA.rellenarForm(form, {
      rol: v.rol || 'casero', renta: v.renta ? String(v.renta).replace('.', ',') : '', firma: c.firma || '',
      clausula: c.clausula || 'nose', fijo: c.fijo || '', porEncima: v.porEncimaIndice || 'nose'
    });
    verResultado();
  });

  $('fechaAct').addEventListener('input', () => { fechaTocada = true; });
  $('firma').addEventListener('input', () => { fechaTocada = false; });
  const enCambio = () => { if (res.classList.contains('oculto')) { asis.classList.add('oculto'); res.classList.remove('oculto'); } calcular(); };
  form.addEventListener('input', enCambio);
  form.addEventListener('change', enCambio);
  const q = new URLSearchParams(location.search);
  if (q.get('rol')) KA.rellenarForm(form, { rol: q.get('rol') });
  iniciarAsistente();
})();
