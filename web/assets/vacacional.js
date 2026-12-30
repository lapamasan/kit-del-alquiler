/* Alquiler vacacional: asistente «¿lleva IVA?», calculadora y facturas */
(function () {
  'use strict';
  const KA = window.KA;
  const e = KA.esc;
  [['ic-1', 'maleta'], ['ic-2', 'euro'], ['ic-3', 'calculadora'], ['ic-4', 'recibo'], ['ic-5', 'contrato']].forEach(([id, ic]) => { const el = document.getElementById(id); if (el) el.innerHTML = KA.svg(ic); });
  document.getElementById('exp-tipos').innerHTML = KA.explicacion('vacacional') + KA.explicacion('temporal') + KA.explicacion('iva');
  document.getElementById('imp-dif').innerHTML = KA.botonImprimir('#diferencias', 'Vacacional, temporada y habitual: diferencias');
  document.getElementById('imp-obl').innerHTML = KA.botonImprimir('#obligaciones', 'Obligaciones del alquiler vacacional');

  /* ---------- ¿Lleva IVA? ---------- */
  const asis = document.getElementById('asis-iva'), res = document.getElementById('res-iva');
  const PASOS = [
    { id: 'zona', pregunta: '¿Dónde está la vivienda?', tipo: 'opciones', opciones: [
      { v: 'comun', t: 'Península o Baleares' }, { v: 'foral', t: 'País Vasco o Navarra' }, { v: 'canarias', t: 'Canarias' }, { v: 'ceuta', t: 'Ceuta o Melilla' }] },
    { id: 'amueblada', si: (r) => r.zona === 'comun' || r.zona === 'foral', pregunta: '¿La alquilas amueblada?', tipo: 'opciones', opciones: [{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No, vacía' }] },
    { id: 'servicios', si: (r) => (r.zona === 'comun' || r.zona === 'foral') && r.amueblada === 'si', pregunta: '¿Das servicios de hotel durante la estancia?', ayuda: 'Por ejemplo: limpieza mientras están, cambio de sábanas y toallas, desayuno o recepción. Limpiar al entrar o al salir no cuenta.', tipo: 'opciones', opciones: [{ v: 'no', t: 'No' }, { v: 'si', t: 'Sí' }] },
    { id: 'noches', si: (r) => (r.zona === 'comun' || r.zona === 'foral') && r.amueblada === 'si' && r.servicios === 'no', pregunta: '¿Cuánto dura cada estancia?', ayuda: 'Cuenta las noches de cada huésped o reserva.', tipo: 'opciones', opciones: [{ v: 'corta', t: '30 noches o menos' }, { v: 'larga', t: 'Más de 30 noches' }] },
    { id: 'vives', si: (r) => r.noches === 'corta' && r.servicios === 'no', pregunta: '¿Es la casa donde vives tú?', ayuda: 'Por ejemplo, si alquilas una habitación de tu propia casa.', tipo: 'opciones', opciones: [{ v: 'no', t: 'No, yo vivo en otro sitio' }, { v: 'si', t: 'Sí, vivo ahí' }] }
  ];
  function veredicto(r) {
    if (r.zona === 'canarias') return { c: 'ambar', t: 'En Canarias no hay IVA: hay IGIC', m: 'El IGIC tiene sus propias reglas y tipos. Consulta tu caso con la Agencia Tributaria Canaria.' };
    if (r.zona === 'ceuta') return { c: 'ambar', t: 'En Ceuta y Melilla no hay IVA: hay IPSI', m: 'El IPSI tiene sus propias reglas y tipos. Consulta tu caso en la ciudad autónoma.' };
    const foral = r.zona === 'foral' ? ' En el País Vasco y Navarra el IVA se presenta en la hacienda foral, con los mismos tipos.' : '';
    if (r.amueblada === 'no') return { c: 'verde', t: 'No lleva IVA', m: 'Alquilar una vivienda vacía está exento de IVA.' + foral };
    if (r.servicios === 'si') return { c: 'rojo', t: 'Sí lleva IVA del 10 %', m: 'Das servicios propios de un hotel, así que lleva IVA dure lo que dure la estancia.' + foral, iva: true };
    if (r.noches === 'larga') return { c: 'verde', t: 'No lleva IVA', m: 'Las estancias de más de 30 noches sin servicios de hotel están exentas. Si es por estudios o trabajo, es un alquiler de temporada y se rige por la Ley de Arrendamientos Urbanos. Recuerda que un alquiler turístico no puede pasar de 31 días.' + foral };
    if (r.vives === 'si') return { c: 'verde', t: 'No lleva IVA', m: 'Las estancias cortas en la casa donde vive el propio dueño están exentas, siempre que no des servicios de hotel.' + foral };
    return { c: 'rojo', t: 'Sí lleva IVA del 10 %', m: 'Cada estancia dura 30 noches o menos en un piso amueblado. Desde el 1 de diciembre de 2026 lleva IVA del 10 %.' + foral, iva: true };
  }
  function iniciar() {
    res.classList.add('oculto'); asis.classList.remove('oculto');
    KA.asistente(asis, { pasos: PASOS, enfocar: false, alTerminar: (r) => {
      const v = veredicto(r);
      asis.classList.add('oculto'); res.classList.remove('oculto');
      res.innerHTML = `<div class="semaforo ${v.c}"><span class="luz">${v.c === 'verde' ? KA.svg('check', 22) : '!'}</span><div>${v.t}<small>${v.m}</small></div></div>
        ${v.iva ? `<div class="aviso info">Lo que tienes que hacer: darte de alta en Hacienda (modelo 036 o 037), hacer una factura por estancia y presentar el IVA cada trimestre (modelo 303) y el resumen anual (modelo 390). <a href="#obligaciones">Ver todo</a> · <a href="#calculadora">Calcular el precio con IVA</a></div>` : ''}
        ${KA.explicacion('iva')}
        <div class="botones">${KA.botonImprimir('#res-iva', '¿Mi alquiler lleva IVA?')}<button type="button" class="boton-texto" id="otra-iva">Volver a empezar</button></div>
        <p class="fuente">Art. 20.Uno.23.º e') y 91.Uno.2.2.º de la Ley del IVA. Orientativo: consulta tu caso con la Agencia Tributaria o un gestor.</p>`;
      document.getElementById('otra-iva').addEventListener('click', iniciar);
    } });
  }
  iniciar();

  /* ---------- Calculadora ---------- */
  const fc = document.getElementById('f-calc'), rc = document.getElementById('res-calc');
  function calcular() {
    const d = KA.leerForm(fc);
    const noche = KA.leerNumero(d.noche), n = Math.max(1, Math.round(KA.leerNumero(d.noches) || 1)), extra = KA.leerNumero(d.extra) || 0, t = +d.tipo / 100;
    if (!(noche > 0)) { rc.innerHTML = '<p>Escribe el precio por noche.</p>'; return; }
    const bruto = noche * n + extra;
    const base = d.modo === 'base' ? bruto : bruto / (1 + t);
    const cuota = KA.redondear(base * t, 2), baseR = KA.redondear(base, 2), total = KA.redondear(baseR + cuota, 2);
    rc.innerHTML = `<h3 style="margin-top:0">${d.modo === 'base' ? 'Lo que debes cobrar' : 'Lo que es para ti'}</h3>
      <table><tbody>
        <tr><th>Base (sin IVA)</th><td class="num">${KA.eur(baseR)}</td></tr>
        <tr><th>IVA (${KA.pct(+d.tipo)})</th><td class="num">${KA.eur(cuota)}</td></tr>
        <tr class="total"><th>Total que paga el huésped</th><td class="num">${KA.eur(total)}</td></tr>
      </tbody></table>
      <div class="aviso info">${d.modo === 'base' ? `Si quieres quedarte con ${KA.eur(baseR)}, anuncia ${KA.eur(total)} (${KA.eur(KA.redondear(total / n, 2))} por noche con todo).` : `De los ${KA.eur(total)} que cobras, ${KA.eur(cuota)} son IVA y hay que ingresarlos en Hacienda.`}</div>
      <p class="fuente">Si anuncias en una plataforma, su comisión no cambia el IVA que tú cobras al huésped.</p>
      <div class="botones">${KA.botonImprimir('#res-calc', 'Precio con IVA')}</div>`;
  }
  fc.addEventListener('input', calcular); fc.addEventListener('change', calcular);

  /* ---------- Factura ---------- */
  const ff = document.getElementById('f-factura'), vf = document.getElementById('vista-factura');
  const guardado = KA.cargar('factura-datos', null);
  if (guardado) KA.rellenarForm(ff, guardado);
  if (!ff.fecha.value) ff.fecha.value = KA.isoFecha ? KA.isoFecha(KA.hoy()) : new Date().toISOString().slice(0, 10);
  const blanco = (v) => (v && String(v).trim() ? e(v) : '<span class="en-blanco"></span>');
  function facturaHTML() {
    const d = KA.leerForm(ff);
    const ent = KA.parseFecha(d.entrada), sal = KA.parseFecha(d.salida);
    const noches = ent && sal ? Math.max(0, KA.diasEntre(ent, sal)) : 0;
    const noche = KA.leerNumero(d.noche) || 0, extra = KA.leerNumero(d.extra) || 0, t = +d.tipo;
    const lineas = [];
    if (noche > 0) lineas.push([`Alojamiento${d.vivienda ? ' en ' + e(d.vivienda) : ''}${ent && sal ? `, del ${KA.fechaCorta(ent)} al ${KA.fechaCorta(sal)}` : ''}`, noches || 1, noche]);
    if (extra > 0) lineas.push(['Limpieza y otros servicios de la estancia', 1, extra]);
    const base = KA.redondear(lineas.reduce((s, l) => s + l[1] * l[2], 0), 2), cuota = KA.redondear(base * t / 100, 2), total = KA.redondear(base + cuota, 2);
    const fecha = KA.parseFecha(d.fecha);
    return `<div class="hoja">
      <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start">
        <div><h1 style="margin:0">Factura</h1><p style="margin:4px 0">Nº <b>${e((d.serie || '').trim())}${d.serie ? '-' : ''}${e(d.numero || '')}</b></p><p style="margin:4px 0">Fecha: ${fecha ? KA.fechaCorta(fecha) : '<span class="en-blanco corto"></span>'}</p></div>
        <div style="text-align:right"><b>${blanco(d.emisor)}</b><br>NIF: ${blanco(d.emisorNif)}<br>${blanco(d.emisorDom)}</div>
      </div>
      <div class="tarjeta" style="margin:16px 0;padding:10px 14px"><b>Cliente:</b> ${blanco(d.cliente)}<br>NIF, NIE o pasaporte: ${blanco(d.clienteNif)}${d.clienteDom ? '<br>' + e(d.clienteDom) : ''}</div>
      <table><thead><tr><th>Concepto</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Importe</th></tr></thead><tbody>
        ${lineas.length ? lineas.map((l) => `<tr><td>${l[0]}</td><td class="num">${l[1]}${l[0].startsWith('Alojamiento') ? (l[1] === 1 ? ' noche' : ' noches') : ''}</td><td class="num">${KA.eur(l[2])}</td><td class="num">${KA.eur(KA.redondear(l[1] * l[2], 2))}</td></tr>`).join('') : '<tr><td colspan="4">Escribe el precio por noche.</td></tr>'}
        <tr><th colspan="3">Base imponible</th><td class="num">${KA.eur(base)}</td></tr>
        <tr><th colspan="3">${t ? `IVA (${t} %)` : 'IVA'}</th><td class="num">${t ? KA.eur(cuota) : 'Exento'}</td></tr>
        <tr class="total"><th colspan="3">Total</th><td class="num">${KA.eur(total)}</td></tr>
      </tbody></table>
      ${t ? '' : '<p style="font-size:10pt">Operación exenta de IVA según el artículo 20.Uno.23.º de la Ley 37/1992, del Impuesto sobre el Valor Añadido.</p>'}
      ${ent && sal ? `<p style="font-size:10pt">Fecha de la operación: del ${KA.fechaCorta(ent)} al ${KA.fechaCorta(sal)}.</p>` : ''}
    </div>`;
  }
  const pintarFactura = () => { KA.guardar('factura-datos', KA.leerForm(ff)); vf.innerHTML = `<div class="carta" style="overflow:auto">${facturaHTML()}</div>`; };
  ff.addEventListener('input', pintarFactura); ff.addEventListener('change', pintarFactura);
  document.getElementById('imp-factura').addEventListener('click', () => {
    const d = KA.leerForm(ff);
    KA.imprimir(facturaHTML(), `Factura ${(d.serie ? d.serie + '-' : '') + (d.numero || '')}`);
  });
  document.getElementById('siguiente-factura').addEventListener('click', () => {
    const n = parseInt(ff.numero.value, 10);
    ff.numero.value = Number.isFinite(n) ? n + 1 : 1;
    ['cliente', 'clienteNif', 'clienteDom', 'entrada', 'salida'].forEach((k) => { ff[k].value = ''; });
    pintarFactura();
    ff.cliente.focus();
  });
  pintarFactura();
})();
