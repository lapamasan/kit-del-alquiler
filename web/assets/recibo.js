/* Generador de recibos de alquiler */
(function () {
  'use strict';
  const KA = window.KA;
  const form = document.getElementById('form-recibo');
  const vista = document.getElementById('vista');
  let viviendaActual = null;

  const hoy = KA.hoy();
  form.desde.value = KA.ym(hoy);
  const guardados = KA.cargar('recibo-datos', null);
  if (guardados) KA.rellenarForm(form, guardados);
  const nota = KA.cargar('nota-recibo', '');
  if (nota) { form.nota.value = nota; KA.guardar('nota-recibo', ''); form.querySelector('details').open = true; }

  function conceptos(d) {
    const l = [{ c: 'Renta mensual', i: KA.leerNumero(d.renta) }];
    [1, 2, 3].forEach((n) => { const i = KA.leerNumero(d['i' + n]); if (d['c' + n] && Number.isFinite(i)) l.push({ c: d['c' + n], i }); });
    return l.filter((x) => Number.isFinite(x.i));
  }

  function recibosHTML(d) {
    const lista = conceptos(d);
    const total = lista.reduce((s, x) => s + x.i, 0);
    const n = parseInt(d.cuantos, 10) || 1;
    const [y, m] = (d.desde || KA.ym(hoy)).split('-').map(Number);
    const dia = Math.min(Math.max(parseInt(d.diaPago, 10) || 1, 1), 28);
    const h = (v, t) => (v && v.trim() ? KA.esc(v) : `<span style="color:#b26b00">[${t}]</span>`);
    let out = '';
    for (let k = 0; k < n; k++) {
      const fm = new Date(y, m - 1 + k, 1);
      const fechaPago = new Date(fm.getFullYear(), fm.getMonth(), dia);
      const mesTxt = `${KA.MESES[fm.getMonth()]} de ${fm.getFullYear()}`;
      const num = `${KA.esc(d.prefijo || '')}${String(k + 1).padStart(2, '0')}`;
      out += `<article class="recibo">
        <div class="recibo-cab"><h3>RECIBO DE ALQUILER</h3><span>Nº ${num}</span></div>
        <p>He recibido de <b>${h(d.inqNombre, 'nombre del inquilino')}</b>${d.inqDni ? ', con DNI/NIE ' + KA.esc(d.inqDni) : ''}, la cantidad de <b>${KA.eur(total)}</b> (${KA.eurosEnLetras(total)}) en concepto de alquiler del mes de <b>${mesTxt}</b> de la vivienda situada en ${h(d.direccion, 'dirección de la vivienda')}.</p>
        <table><thead><tr><th>Concepto</th><th class="num">Importe</th></tr></thead><tbody>
          ${lista.map((x) => `<tr><td>${KA.esc(x.c)}</td><td class="num">${KA.eur(x.i)}</td></tr>`).join('')}
          <tr class="total"><td>Total</td><td class="num">${KA.eur(total)}</td></tr></tbody></table>
        <p style="font-size:12.5px">Forma de pago: ${KA.esc(d.formaPago || '')}. Fecha de pago: ${KA.fechaCorta(fechaPago)}.${d.exento ? ' Arrendamiento de vivienda exento de IVA (art. 20.Uno.23.º Ley 37/1992).' : ''}</p>
        ${d.nota && k === 0 ? `<div class="nota">${KA.esc(d.nota)}</div>` : ''}
        <div class="firma"><div>En ${h(d.lugar, 'ciudad')}, a ${KA.fechaTexto(fechaPago)}</div>
          <div><div class="linea-firma">Firma del arrendador: ${h(d.caseroNombre, 'nombre del casero')}${d.caseroDni ? ' — ' + KA.esc(d.caseroDni) : ''}</div></div></div>
      </article>`;
    }
    return out;
  }

  function pintar() {
    const d = KA.leerForm(form);
    if (d.recordar) { const c = Object.assign({}, d); delete c.nota; delete c.desde; KA.guardar('recibo-datos', c); }
    if (!(KA.leerNumero(d.renta) > 0)) { vista.innerHTML = '<div class="tarjeta"><p>Escribe la renta mensual para ver el recibo.</p></div>'; return; }
    vista.innerHTML = recibosHTML(d);
  }

  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    viviendaActual = v;
    const g = (v.gastos || []).filter((x) => x.concepto);
    const datos = {
      caseroNombre: (v.casero && v.casero.nombre) || '', caseroDni: (v.casero && v.casero.dni) || '',
      inqNombre: (v.inquilino && v.inquilino.nombre) || '', inqDni: (v.inquilino && v.inquilino.dni) || '',
      direccion: v.direccion || '', renta: v.renta ? String(v.renta).replace('.', ',') : '', formaPago: v.formaPago || 'Transferencia bancaria'
    };
    [0, 1, 2].forEach((i) => { datos['c' + (i + 1)] = g[i] ? g[i].concepto : ''; datos['i' + (i + 1)] = g[i] ? String(g[i].importe).replace('.', ',') : ''; });
    KA.rellenarForm(form, datos);
    pintar();
    const zm = document.getElementById('zona-marcar');
    zm.innerHTML = '<button type="button" class="boton secundario" id="btn-marcar">✓ Marcar estos meses como cobrados en Mi alquiler</button>';
    document.getElementById('btn-marcar').addEventListener('click', () => {
      const d = KA.leerForm(form);
      const vv = KA.vivienda(viviendaActual.id); if (!vv) return;
      vv.pagos = vv.pagos || {};
      const total = conceptos(d).reduce((s, x) => s + x.i, 0);
      for (let k = 0; k < (parseInt(d.cuantos, 10) || 1); k++) {
        const ym = KA.ymSumar(d.desde, k);
        vv.pagos[ym] = Object.assign({}, vv.pagos[ym], { estado: 'pagado', importe: total, recibo: true });
      }
      KA.guardarVivienda(vv);
      document.getElementById('btn-marcar').textContent = 'Guardado en Mi alquiler ✓';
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
