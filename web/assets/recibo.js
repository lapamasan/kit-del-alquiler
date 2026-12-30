/* Generador de recibos de alquiler (con días sueltos y varios inquilinos) */
(function () {
  'use strict';
  const KA = window.KA;
  const form = document.getElementById('form-recibo');
  const vista = document.getElementById('vista');
  const zonaPersonas = document.getElementById('zona-personas');
  const filaInquilino = document.getElementById('fila-inquilino');
  let viviendaActual = null;

  const hoy = KA.hoy();
  form.desde.value = KA.ym(hoy);
  const guardados = KA.cargar('recibo-datos', null);
  if (guardados) KA.rellenarForm(form, guardados);
  const nota = KA.cargar('nota-recibo', '');
  if (nota) { form.nota.value = nota; KA.guardar('nota-recibo', ''); form.querySelector('details:not(#det-dias)').open = true; }
  if (form.entrada.value || form.salida.value) document.getElementById('det-dias').open = true;

  function conceptos(d) {
    const l = [{ c: 'Renta mensual', i: KA.leerNumero(d.renta) }];
    [1, 2, 3].forEach((n) => { const i = KA.leerNumero(d['i' + n]); if (d['c' + n] && Number.isFinite(i)) l.push({ c: d['c' + n], i }); });
    return l.filter((x) => Number.isFinite(x.i));
  }

  /** Quién paga: una persona del formulario, o varias si la vivienda guardada tiene varios inquilinos. */
  function pagadores(d) {
    const base = { nombre: d.inqNombre, dni: d.inqDni, factor: 1, entrada: d.entrada, salida: d.salida };
    const v = viviendaActual;
    if (!v || !KA.esCompartida(v) || !d.para || d.para === 'uno') return [base];
    const l = KA.inquilinosDe(v);
    const total = KA.leerNumero(d.renta) || 0;
    const persona = (p, i) => ({ nombre: KA.nombrePersona(p, i), dni: p.dni || '', factor: total > 0 ? KA.rentaPersona(v, p) / total : 1 / l.length, reparteGastos: true, etiqueta: v.compartido === 'habitaciones' ? 'Renta mensual de la habitación' : 'Renta mensual (su parte)', entrada: p.entrada || '', salida: p.salida || '', habitacion: v.compartido === 'habitaciones' ? p.habitacion || '' : '' });
    if (d.para === 'cada') return l.map(persona);
    if (d.para === 'todos') return [{ nombre: l.map((p, i) => KA.nombrePersona(p, i)).join(', '), dni: l.map((p) => p.dni).filter(Boolean).join(', '), factor: 1, entrada: d.entrada, salida: d.salida, varios: true }];
    const i = +String(d.para).slice(1);
    return l[i] ? [persona(l[i], i)] : [base];
  }

  function recibosHTML(d) {
    const lista0 = conceptos(d);
    const n = parseInt(d.cuantos, 10) || 1;
    const [y, m] = (d.desde || KA.ym(hoy)).split('-').map(Number);
    const dia = Math.min(Math.max(parseInt(d.diaPago, 10) || 1, 1), 28);
    const met = d.metodo === '30' ? '30' : 'real';
    const h = (v, t) => (v && String(v).trim() ? KA.esc(v) : `<span style="color:#b26b00">[${t}]</span>`);
    let out = ''; let num = 0;
    const quienes = pagadores(d);
    for (let k = 0; k < n; k++) {
      const fm = new Date(y, m - 1 + k, 1);
      const fechaPago = new Date(fm.getFullYear(), fm.getMonth(), dia);
      const mesTxt = `${KA.MESES[fm.getMonth()]} de ${fm.getFullYear()}`;
      const dias = (q) => KA.prorrateo(1, fm.getFullYear(), fm.getMonth(), KA.parseFecha(q.entrada), KA.parseFecha(q.salida), met);
      const grupo = viviendaActual && KA.esCompartida(viviendaActual) ? KA.inquilinosDe(viviendaActual) : quienes;
      const activos = grupo.filter((q) => dias(q).dias > 0).length || 1;
      quienes.forEach((q) => {
        const pr = dias(q);
        if (pr.dias === 0) return;
        const f = pr.completo ? 1 : pr.cuenta / pr.base;
        // La renta se reparte según lo que paga cada uno; los demás gastos, a partes iguales entre quienes viven ese mes
        const lista = lista0.map((x, j) => ({ c: j === 0 && !pr.completo ? `Renta del ${pr.ini} al ${pr.fin} de ${KA.MESES[fm.getMonth()]} (${pr.dias} días)` : (j === 0 && q.etiqueta ? q.etiqueta : x.c), i: KA.redondear(x.i * (j > 0 && q.reparteGastos ? 1 / activos : q.factor) * f, 2) }));
        const total = KA.redondear(lista.reduce((s, x) => s + x.i, 0), 2);
        num++;
        out += `<article class="recibo">
        <div class="recibo-cab"><h3>RECIBO DE ALQUILER</h3><span>Nº ${KA.esc(d.prefijo || '')}${String(num).padStart(2, '0')}</span></div>
        <p>He recibido de <b>${h(q.nombre, 'nombre del inquilino')}</b>${q.dni ? ', con DNI/NIE ' + KA.esc(q.dni) : ''}, la cantidad de <b>${KA.eur(total)}</b> (${KA.eurosEnLetras(total)}) en concepto de alquiler del mes de <b>${mesTxt}</b> de ${q.habitacion ? 'la habitación ' + KA.esc(q.habitacion) + ' de ' : ''}la vivienda situada en ${h(d.direccion, 'dirección de la vivienda')}.</p>
        <table><thead><tr><th>Concepto</th><th class="num">Importe</th></tr></thead><tbody>
          ${lista.map((x) => `<tr><td>${KA.esc(x.c)}</td><td class="num">${KA.eur(x.i)}</td></tr>`).join('')}
          <tr class="total"><td>Total</td><td class="num">${KA.eur(total)}</td></tr></tbody></table>
        ${!pr.completo ? `<p style="font-size:12px">Importe proporcional a los días: ${pr.cuenta} de ${pr.base}${met === '30' ? ' (mes de 30 días)' : ''}.</p>` : ''}
        <p style="font-size:12.5px">Forma de pago: ${KA.esc(d.formaPago || '')}. Fecha de pago: ${KA.fechaCorta(fechaPago)}.${d.exento ? ' Arrendamiento de vivienda exento de IVA (art. 20.Uno.23.º Ley 37/1992).' : ''}</p>
        ${d.nota && k === 0 ? `<div class="nota">${KA.esc(d.nota)}</div>` : ''}
        <div class="firma"><div>En ${h(d.lugar, 'ciudad')}, a ${KA.fechaTexto(fechaPago)}</div>
          <div><div class="linea-firma">Firma del arrendador: ${h(d.caseroNombre, 'nombre del casero')}${d.caseroDni ? ' — ' + KA.esc(d.caseroDni) : ''}</div></div></div>
      </article>`;
      });
    }
    return out || '<div class="tarjeta"><p>Con esas fechas de entrada y salida no hay ningún mes que cobrar en los recibos elegidos.</p></div>';
  }

  function pintar() {
    const d = KA.leerForm(form);
    if (d.recordar) { const c = Object.assign({}, d); delete c.nota; delete c.desde; delete c.para; KA.guardar('recibo-datos', c); }
    filaInquilino.classList.toggle('oculto', !!(viviendaActual && KA.esCompartida(viviendaActual) && d.para && d.para !== 'uno'));
    if (!(KA.leerNumero(d.renta) > 0)) { vista.innerHTML = '<div class="tarjeta"><p>Escribe la renta mensual para ver el recibo.</p></div>'; return; }
    vista.innerHTML = recibosHTML(d);
  }

  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    viviendaActual = v;
    const g = (v.gastos || []).filter((x) => x.concepto);
    const i0 = KA.inquilinosDe(v)[0] || {};
    const datos = {
      caseroNombre: (v.casero && v.casero.nombre) || '', caseroDni: (v.casero && v.casero.dni) || '',
      inqNombre: i0.nombre || '', inqDni: i0.dni || '', entrada: KA.esCompartida(v) ? '' : (i0.entrada || ''), salida: KA.esCompartida(v) ? '' : (i0.salida || ''),
      direccion: v.direccion || '', renta: v.renta ? String(v.renta).replace('.', ',') : '', formaPago: v.formaPago || 'Transferencia bancaria'
    };
    [0, 1, 2].forEach((i) => { datos['c' + (i + 1)] = g[i] ? g[i].concepto : ''; datos['i' + (i + 1)] = g[i] ? String(g[i].importe).replace('.', ',') : ''; });
    if (KA.esCompartida(v)) {
      const l = KA.inquilinosDe(v);
      zonaPersonas.innerHTML = `<div class="campo"><label>¿Para quién es el recibo?<select name="para">
        <option value="cada">Un recibo para cada persona, con lo que paga</option>
        ${v.compartido === 'conjunto' ? '<option value="todos">Un solo recibo para todos</option>' : ''}
        ${l.map((p, i) => `<option value="p${i}">Solo para ${KA.esc(KA.nombrePersona(p, i))}</option>`).join('')}
        <option value="uno">Otra persona (escribo sus datos)</option></select></label>
        <div class="ayuda">Esta vivienda tiene ${l.length} inquilinos. Se usan sus fechas de entrada y salida de «Mi alquiler».</div></div>`;
    } else zonaPersonas.innerHTML = '';
    KA.rellenarForm(form, datos);
    pintar();
    const zm = document.getElementById('zona-marcar');
    zm.innerHTML = KA.esCompartida(v) ? '' : '<button type="button" class="boton secundario" id="btn-marcar">Marcar estos meses como cobrados en Mi alquiler</button>';
    const bm = document.getElementById('btn-marcar');
    if (bm) bm.addEventListener('click', () => {
      const d = KA.leerForm(form);
      const vv = KA.vivienda(viviendaActual.id); if (!vv) return;
      vv.pagos = vv.pagos || {};
      const total = conceptos(d).reduce((s, x) => s + x.i, 0);
      for (let k = 0; k < (parseInt(d.cuantos, 10) || 1); k++) {
        const ym = KA.ymSumar(d.desde, k);
        vv.pagos[ym] = Object.assign({}, vv.pagos[ym], { estado: 'pagado', importe: total, recibo: true });
      }
      KA.guardarVivienda(vv);
      bm.textContent = 'Guardado en Mi alquiler';
    });
  });

  form.addEventListener('input', pintar);
  form.addEventListener('change', pintar);
  document.getElementById('btn-imprimir').addEventListener('click', () => {
    pintar();
    if (!(KA.leerNumero(form.renta.value) > 0)) { alert('Escribe primero la renta mensual.'); return; }
    KA.imprimir(vista.innerHTML, 'Recibos de alquiler');
  });
  pintar();
})();
