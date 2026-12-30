/* Calculadora de rentabilidad real del alquiler */
(function () {
  'use strict';
  const KA = window.KA;
  const f = document.getElementById('f-rent');
  const res = document.getElementById('res-rent');
  const n = (v, def = 0) => { const x = KA.leerNumero(v); return Number.isFinite(x) ? x : def; };

  function calcular() {
    const d = KA.leerForm(f);
    document.getElementById('c-comparacion').classList.toggle('oculto', d.primeraVez !== 'no');
    document.getElementById('preguntas-irpf').classList.toggle('oculto', d.regimen !== 'nuevo');
    const precio = n(d.precio), renta = n(d.renta);
    if (!(precio > 0) || !(renta > 0)) { res.innerHTML = '<p style="font-size:1.1rem">Escribe al menos el <b>precio de compra</b> y el <b>alquiler al mes</b>.</p>'; return; }
    const gastosCompra = d.gastosCompra === '' ? precio * 0.10 : n(d.gastosCompra);
    const inversion = precio + gastosCompra + n(d.reforma);
    const vacio = Math.min(12, Math.max(0, n(d.vacio)));
    const ingresos = renta * (12 - vacio);
    const fijos = n(d.comunidad) + n(d.ibi) + n(d.seguro) + n(d.seguroImpago);
    const variables = ingresos * (n(d.mantenimiento) + n(d.gestion)) / 100;
    const gastos = fijos + variables;
    const neto = ingresos - gastos;
    const bruta = (renta * 12) / precio * 100;
    const rNeta = neto / inversion * 100;
    const H = KA.hipoteca(n(d.prestamo), n(d.interes), n(d.anios, 25));
    const amort = (precio + gastosCompra) * (n(d.construccion, 50) / 100) * 0.03;
    const rendimiento = ingresos - gastos - H.intereses1 - amort;
    let red = { pct: 0, motivo: '' };
    if (d.regimen === 'nuevo') red = KA.reduccionIRPF({ granTenedor: d.granTenedor, primeraVez: d.primeraVez === 'si', comparacion: d.comparacion, mismoInquilino: d.mismoInquilino, bajoIndice: d.bajoIndice, tensionada: d.tensionada, joven: d.joven, rehabilitada: d.rehabilitada, social: d.social });
    const base = Math.max(0, rendimiento) * (1 - red.pct / 100);
    const irpf = d.regimen === 'nuevo' ? base * n(d.marginal, 30) / 100 : null;
    const flujo = neto - H.cuota * 12 - (irpf || 0);
    const propios = Math.max(1, inversion - n(d.prestamo));
    const coc = flujo / propios * 100;
    const color = rNeta >= 4 && flujo >= 0 ? 'verde' : rNeta >= 2.5 && flujo >= 0 ? 'ambar' : 'rojo';
    const frase = { verde: 'Buena rentabilidad', ambar: 'Rentabilidad justa', rojo: flujo < 0 ? 'Pierdes dinero cada mes' : 'Rentabilidad baja' }[color];
    res.innerHTML = `
      <div class="semaforo ${color}"><span class="luz">${color === 'verde' ? '✓' : '!'}</span><div>${frase}<small>Te quedan ${KA.eur(flujo / 12)} al mes${irpf != null ? ' después de impuestos' : ' (sin contar impuestos)'}.</small></div></div>
      <div class="kpis">
        <div class="kpi"><span>Rentabilidad bruta</span><b>${KA.pct(bruta, 1)}</b></div>
        <div class="kpi"><span>Rentabilidad neta</span><b>${KA.pct(rNeta, 1)}</b></div>
        <div class="kpi"><span>Sobre tu dinero</span><b>${KA.pct(coc, 1)}</b></div>
      </div>
      <table style="margin-top:14px"><tbody>
        <tr><td>Cobras al año (con ${KA.num(vacio)} mes(es) vacío)</td><td class="num">${KA.eur(ingresos)}</td></tr>
        <tr><td>Gastos del año</td><td class="num">− ${KA.eur(gastos)}</td></tr>
        ${H.cuota ? `<tr><td>Hipoteca (${KA.eur(H.cuota)} al mes)</td><td class="num">− ${KA.eur(H.cuota * 12)}</td></tr>` : ''}
        ${irpf != null ? `<tr><td>IRPF estimado</td><td class="num">− ${KA.eur(irpf)}</td></tr>` : ''}
        <tr><th>Te queda al año</th><th class="num">${KA.eur(flujo)}</th></tr>
      </tbody></table>
      <h3>Impuestos</h3>
      ${d.regimen === 'nuevo' ? `
        <p>Rendimiento neto para Hacienda: <b>${KA.eur(rendimiento)}</b> <span class="fuente">(ingresos − gastos − ${KA.eur(H.intereses1)} de intereses − ${KA.eur(amort)} de amortización)</span>.</p>
        <div class="aviso ${red.pct >= 50 ? 'info' : 'ojo'}"><b>Reducción del ${red.pct} %.</b> ${red.motivo}</div>
        ${red.pct < 100 && !d.granTenedor ? '<p class="ayuda">Si la renta estuviera por debajo del índice de referencia, la reducción podría llegar al 100 %.</p>' : ''}
        ${d.tensionada ? '<p class="ayuda">En zona tensionada, si el contrato incumple los límites de renta del art. 17.6 LAU no hay reducción.</p>' : ''}`
        : '<div class="aviso ojo">A los contratos firmados antes del 8/10/2026 se les puede seguir aplicando la reducción anterior (por ejemplo, el 60 % en contratos previos al 26/05/2023, o la de la Ley 12/2023). Pregunta a tu gestor cuál te toca.</div>'}
      <p class="fuente">Estimación orientativa, no es asesoramiento fiscal. Fuente: art. 23.2 LIRPF (redacción del RDL 29/2026).</p>
      <div class="botones">${KA.botonImprimir('#res-rent', 'Rentabilidad del alquiler')}</div>${KA.patrocinio('seguroImpago')}`;
  }

  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    const c = v.compra || {};
    const anio = new Date().getFullYear();
    const suma = (cats) => (v.movimientos || []).filter((m) => (m.fecha || '').startsWith(String(anio - 1)) && cats.includes(m.categoria)).reduce((s, m) => s + (+m.importe || 0), 0);
    const val = (x) => (x ? String(x).replace('.', ',') : '');
    KA.rellenarForm(f, { precio: val(c.precio), gastosCompra: val(c.gastos), reforma: val(c.reforma), renta: val(v.renta),
      comunidad: val(suma(['Comunidad'])), ibi: val(suma(['IBI', 'Tasa de basuras'])), seguro: val(suma(['Seguro'])),
      tensionada: v.tensionada === 'si', granTenedor: !!(v.casero && v.casero.granTenedor), joven: !!(v.inquilino && v.inquilino.joven),
      regimen: v.contrato && v.contrato.firma && v.contrato.firma < '2026-10-08' ? 'antiguo' : 'nuevo' });
    calcular();
  });
  f.addEventListener('input', calcular);
  f.addEventListener('change', calcular);
  calcular();
})();
