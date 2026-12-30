/* Calculadora de rentabilidad real del alquiler */
(function () {
  'use strict';
  const KA = window.KA;
  const f = document.getElementById('f-rent');
  const res = document.getElementById('res-rent');
  const n = (v, def = 0) => { const x = KA.leerNumero(v); return Number.isFinite(x) ? x : def; };
  const selT = document.getElementById('sel-territorio'), selM = document.getElementById('sel-marginal');
  selT.innerHTML = KA.opcionesTerritorio('Resto de España / no lo sé');
  selT.value = KA.cargar('ccaa', '');
  const familia = (t) => (KA.esForal(t) ? t : 'comun');
  const AYUDA_M = {
    comun: 'Aproximado, sumando la parte estatal y la autonómica media.',
    paisVasco: 'Escala general foral de 2026. Solo se usa en temporada o turístico: la vivienda habitual tributa en la base del ahorro.',
    navarra: 'Escala general de Navarra de 2026. Aproximado.'
  };
  let famActual = null;
  function opcionesMarginal(fam) {
    if (fam === famActual) return;
    const antes = parseFloat(selM.value);
    const lista = KA.MARGINALES[fam];
    const def = { comun: 30, paisVasco: 28, navarra: 28 }[fam];
    selM.innerHTML = lista.map(([v, t]) => `<option value="${v}">${KA.num(v)} % (${t})</option>`).join('');
    selM.value = String(lista.some(([v]) => v === antes) ? antes : def);
    document.getElementById('ayuda-marginal').textContent = AYUDA_M[fam];
    famActual = fam;
  }

  function bloqueImpuestos(d, x) {
    const { ingresos, gastos, H, amort, rendimiento } = x;
    const fam = familia(d.territorio);
    const fuente = '<p class="fuente">Estimación orientativa, no es asesoramiento fiscal.';
    if (fam === 'paisVasco') {
      const bon = KA.BONIF_PV[d.tipoPV] || 30;
      const rend = Math.max(0, ingresos * (1 - bon / 100) - H.intereses1);
      const temporada = d.tipoPV === 'temporada';
      const irpf = temporada ? rend * n(d.marginal, 28) / 100 : KA.cuotaEscala(rend, KA.ESCALA_AHORRO_PV);
      return { irpf, html: `
        <p>Rendimiento para Hacienda Foral: <b>${KA.eur(rend)}</b> <span class="fuente">(${KA.eur(ingresos)} − ${bon} % de bonificación − ${KA.eur(H.intereses1)} de intereses)</span>.</p>
        <div class="aviso info"><b>País Vasco:</b> ${temporada ? 'el alquiler de temporada o turístico tributa en la base general, a tu tipo marginal.' : 'el alquiler de vivienda habitual tributa en la base del ahorro, del 19 % al 28 % (escala de 2026). Lo calculo como si no tuvieras otros ahorros que declarar.'} No se restan el IBI, la comunidad ni la amortización: solo los intereses.</div>
        <p class="ayuda">En Bizkaia también se puede restar el seguro de impago, hasta 300 € al año. Si la vivienda es de temporada o turística, se aplica solo la bonificación del 20 %.</p>
        ${fuente} Normas Forales del IRPF de Álava, Bizkaia y Gipuzkoa (reforma de 2025).</p>` };
    }
    if (fam === 'navarra') {
      const red = KA.REDUC_NAVARRA[d.reducNA] || 0;
      const base = Math.max(0, rendimiento) * (1 - red / 100);
      const irpf = base * n(d.marginal, 28) / 100;
      return { irpf, html: `
        <p>Rendimiento neto para Hacienda Foral: <b>${KA.eur(rendimiento)}</b> <span class="fuente">(ingresos − gastos − ${KA.eur(H.intereses1)} de intereses − ${KA.eur(amort)} de amortización)</span>.</p>
        <div class="aviso ${red ? 'info' : 'ojo'}"><b>Reducción del ${red} %.</b> ${red ? 'Solo si el contrato está inscrito en el Registro de Contratos de Arrendamiento de Vivienda de Navarra a 31 de diciembre.' : 'En Navarra, el alquiler normal fuera de zona tensionada y sin Nasuvinsa no tiene reducción.'}</div>
        ${fuente} Ley Foral del IRPF de Navarra. Las reducciones estatales del art. 23.2 no se aplican en Navarra.</p>` };
    }
    // Régimen común
    if (d.regimen !== 'nuevo') return { irpf: null, html: '<div class="aviso ojo">A los contratos firmados antes del 8/10/2026 se les puede seguir aplicando la reducción anterior (por ejemplo, el 60 % en contratos previos al 26/05/2023, o la de la Ley 12/2023). Pregunta a tu gestor cuál te toca.</div>' + fuente + '</p>' };
    const red = KA.reduccionIRPF({ granTenedor: d.granTenedor, primeraVez: d.primeraVez === 'si', comparacion: d.comparacion, mismoInquilino: d.mismoInquilino, bajoIndice: d.bajoIndice, tensionada: d.tensionada, joven: d.joven, rehabilitada: d.rehabilitada, social: d.social });
    const base = Math.max(0, rendimiento) * (1 - red.pct / 100);
    return { irpf: base * n(d.marginal, 30) / 100, html: `
      <p>Rendimiento neto para Hacienda: <b>${KA.eur(rendimiento)}</b> <span class="fuente">(ingresos − gastos − ${KA.eur(H.intereses1)} de intereses − ${KA.eur(amort)} de amortización)</span>.</p>
      <div class="aviso ${red.pct >= 50 ? 'info' : 'ojo'}"><b>Reducción del ${red.pct} %.</b> ${red.motivo}</div>
      ${red.pct < 100 && !d.granTenedor ? '<p class="ayuda">Si la renta estuviera por debajo del índice de referencia, la reducción podría llegar al 100 %.</p>' : ''}
      ${d.tensionada ? '<p class="ayuda">En zona tensionada, si el contrato incumple los límites de renta del art. 17.6 LAU no hay reducción.</p>' : ''}
      ${fuente} Art. 23.2 LIRPF (redacción del RDL 29/2026).</p>` };
  }

  function deduccionesComunidad(t) {
    const L = KA.DED_PROPIETARIO[t];
    if (!t || KA.esForal(t) || t === 'ceutaMelilla') return '';
    if (!L) return `<p class="ayuda">${KA.nombreTerritorio(t)} no tiene deducciones autonómicas para el propietario que alquila (${KA.RENTA_DATOS}).</p>`;
    return `<h3>Deducciones de ${KA.nombreTerritorio(t)} para el propietario</h3>
      <ul class="explica">${L.map((x) => `<li><b>${x.t}:</b> ${x.d} <a href="${x.url}" target="_blank" rel="noopener">Condiciones</a></li>`).join('')}</ul>
      <p class="fuente">Se restan de la cuota, aparte del cálculo de arriba. Datos de la ${KA.RENTA_DATOS}: para la de 2026 pueden cambiar.</p>`;
  }

  function calcular() {
    const d = KA.leerForm(f);
    const fam = familia(d.territorio);
    opcionesMarginal(fam);
    const d2 = KA.leerForm(f); d.marginal = d2.marginal;
    document.querySelectorAll('.solo-pv').forEach((x) => x.classList.toggle('oculto', fam !== 'paisVasco'));
    document.querySelectorAll('.solo-na').forEach((x) => x.classList.toggle('oculto', fam !== 'navarra'));
    document.querySelectorAll('.solo-comun').forEach((x) => x.classList.toggle('oculto', fam !== 'comun'));
    document.querySelectorAll('.no-pv').forEach((x) => x.classList.toggle('oculto', fam === 'paisVasco'));
    document.getElementById('campo-marginal').classList.toggle('oculto', fam === 'paisVasco' && d.tipoPV !== 'temporada');
    document.getElementById('c-comparacion').classList.toggle('oculto', d.primeraVez !== 'no');
    document.getElementById('preguntas-irpf').classList.toggle('oculto', fam !== 'comun' || d.regimen !== 'nuevo');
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
    const imp = bloqueImpuestos(d, { ingresos, gastos, H, amort, rendimiento });
    const irpf = imp.irpf;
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
      <h3>Impuestos${d.territorio ? ` (${KA.nombreTerritorio(d.territorio)})` : ''}</h3>
      ${imp.html}
      ${deduccionesComunidad(d.territorio)}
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
  selT.addEventListener('change', () => KA.guardar('ccaa', selT.value));
  f.addEventListener('input', calcular);
  f.addEventListener('change', calcular);
  calcular();
})();
