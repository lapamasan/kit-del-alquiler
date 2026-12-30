/* Fianza: comprobador de condiciones y devolución con intereses */
(function () {
  'use strict';
  const KA = window.KA;
  const asis = document.getElementById('asis-fianza');
  const res = document.getElementById('res-fianza');
  const fdev = document.getElementById('f-dev');
  const resDev = document.getElementById('res-dev');
  const zonaCarta = document.getElementById('zona-carta');
  let vivienda = null;
  const SI_NO = [{ v: 'no', t: 'No' }, { v: 'si', t: 'Sí' }];

  const PASOS = [
    { id: 'tipo', pregunta: '¿Qué tipo de alquiler es?', tipo: 'opciones', opciones: [
      { v: 'habitual', t: 'Vivienda para vivir' }, { v: 'temporal', t: 'De temporada', sub: 'Más de un mes: estudios, trabajo temporal…' }, { v: 'vacacional', t: 'Vacacional', sub: 'Pocos días o semanas, para turismo' }, { v: 'otro', t: 'Local u oficina' }] },
    { id: 'renta', pregunta: '¿Cuánto es el alquiler al mes?', tipo: 'numero', placeholder: 'Ej.: 900', validar: KA.validarNumero(1) },
    { id: 'fianza', pregunta: '¿Cuánto te piden de fianza?', ayuda: 'Solo la fianza. Si además te piden aval o depósito, te lo preguntamos ahora.', tipo: 'numero', placeholder: 'Ej.: 900', validar: KA.validarNumero(0) },
    { id: 'garantia', pregunta: '¿Te piden algo más como garantía?', ayuda: 'Un aval bancario, un depósito extra, «otra fianza»… Escribe el total en euros, o 0 si no.', tipo: 'numero', placeholder: '0', validar: KA.validarNumero(0) },
    { id: 'duracion', si: (r) => r.tipo === 'habitual', pregunta: '¿Cuánto dura el contrato?', tipo: 'opciones', opciones: [
      { v: '1', t: 'Hasta 5 años' }, { v: '6', t: 'Entre 5 y 7 años' }, { v: '8', t: 'Más de 7 años' }] },
    { id: 'juridica', si: (r) => r.tipo === 'habitual' && r.duracion === '6', pregunta: '¿El casero es una empresa?', tipo: 'opciones', opciones: [{ v: 'no', t: 'No, es una persona' }, { v: 'si', t: 'Sí, es una empresa' }] },
    { id: 'adelanto', pregunta: '¿Cuántos meses de alquiler te piden pagar por adelantado?', ayuda: 'Sin contar la fianza.', tipo: 'opciones', opciones: [
      { v: '0', t: 'Ninguno' }, { v: '1', t: '1 mes' }, { v: '2', t: '2 meses' }, { v: '3', t: '3 o más' }] },
    { id: 'agencia', pregunta: '¿Te cobran honorarios de agencia o «gastos de contrato»?', tipo: 'opciones', opciones: SI_NO },
    { id: 'seguro', pregunta: '¿Te obligan a contratar un seguro de impago?', tipo: 'opciones', opciones: SI_NO },
    { id: 'ibi', pregunta: '¿Quieren que pagues el IBI u otros impuestos del piso?', tipo: 'opciones', opciones: SI_NO },
    { id: 'efectivo', pregunta: '¿Te piden pagar en efectivo?', tipo: 'opciones', opciones: SI_NO }
  ];

  function iniciar(pre) {
    res.classList.add('oculto'); asis.classList.remove('oculto');
    KA.asistente(asis, {
      pasos: PASOS, respuestas: pre || {}, enfocar: false,
      alTerminar: (r) => {
        const d = { tipo: r.tipo, renta: KA.leerNumero(r.renta), fianza: KA.leerNumero(r.fianza), garantia: KA.leerNumero(r.garantia), duracionAnios: r.tipo === 'habitual' ? +r.duracion : 1, juridica: r.juridica === 'si',
          seguroImpagoObligatorio: r.seguro === 'si', honorariosAgencia: r.agencia === 'si', ibiInquilino: r.ibi === 'si', adelantoMeses: +r.adelanto, efectivo: r.efectivo === 'si' };
        if (d.tipo === 'habitual' && r.duracion === '6' && !d.juridica) d.duracionAnios = 8; // persona física con >5 años: sin máximo
        const l = KA.comprobarCondiciones(d);
        const mal = l.filter((x) => x.t === 'mal').length, ojo = l.filter((x) => x.t === 'ojo').length;
        const color = mal ? 'rojo' : ojo ? 'ambar' : 'verde';
        const tit = { rojo: `Hay ${mal} cosa(s) que no son legales`, ambar: 'Casi todo bien, pero revisa esto', verde: 'Todo lo que te piden es legal' }[color];
        const entrar = d.fianza + (d.garantia || 0) + d.renta * Math.max(1, d.adelantoMeses || 1);
        asis.classList.add('oculto'); res.classList.remove('oculto');
        res.innerHTML = `
          <div class="semaforo ${color}"><span class="luz">${color === 'verde' ? '✓' : '!'}</span><div>${tit}</div></div>
          <ul class="lista-check">${l.map((x) => `<li><span class="luz-mini ${x.t}"></span><div>${x.m} <span class="etiqueta-ley">${KA.esc(x.ley)}</span>${KA.explicacion(x.f)}</div></li>`).join('')}</ul>
          <div class="aviso info">Para entrar te piden en total unos <b>${KA.eur(entrar)}</b> (fianza, garantías y ${d.adelantoMeses > 1 ? d.adelantoMeses + ' meses de renta' : 'el primer mes'}).</div>
          ${d.honorariosAgencia ? '<div class="botones"><button class="boton" type="button" data-carta="gastos-agencia">Carta para reclamar los gastos de agencia</button></div>' : ''}
          <p class="ayuda">Si algo no es legal, puedes decirlo antes de firmar. Si ya has pagado, puedes reclamarlo por escrito y, si no te hacen caso, acudir a consumo de tu comunidad autónoma.</p>
          <div class="botones">${KA.botonImprimir('#res-fianza', 'Comprobación de la fianza y las condiciones')}<button class="boton-texto" type="button" id="otra">Volver a empezar</button></div>`;
        document.getElementById('otra').addEventListener('click', () => iniciar());
        res.querySelectorAll('[data-carta]').forEach((b) => b.addEventListener('click', () => KA.editorCarta(zonaCarta, b.dataset.carta, KA.datosCartaDeVivienda(vivienda, 'inquilino'), { scroll: true, abierto: true })));
      }
    });
  }

  function calcularDevolucion() {
    const d = KA.leerForm(fdev);
    document.getElementById('c-fdev').classList.toggle('oculto', d.devuelta !== 'si');
    const fianza = KA.leerNumero(d.fianza); const llaves = KA.parseFecha(d.llaves);
    if (!(fianza > 0) || !llaves) { resDev.innerHTML = '<p>Escribe la fianza y el día en que entregaste las llaves.</p>'; return; }
    const desc = KA.leerNumero(d.descuento) || 0;
    const saldo = Math.max(0, fianza - desc);
    const limite = KA.sumarMeses(llaves, 1);
    const fin = d.devuelta === 'si' && KA.parseFecha(d.fechaDev) ? KA.parseFecha(d.fechaDev) : KA.hoy();
    const dias = Math.max(0, KA.diasEntre(limite, fin));
    const interes = KA.redondear(saldo * (KA.LEY.interesLegal / 100) * (dias / 365), 2);
    let html;
    if (d.devuelta === 'si' && dias === 0) html = `<div class="semaforo verde"><span class="luz">✓</span><div>Te la devolvieron dentro del plazo de un mes.<small>No corresponden intereses.</small></div></div>`;
    else if (dias === 0) html = `<div class="semaforo ambar"><span class="luz">${KA.svg('reloj')}</span><div>Aún está dentro del plazo.<small>Tiene hasta el <b>${KA.fechaTexto(limite)}</b> para devolverte ${KA.eur(saldo)} sin intereses.</small></div></div>`;
    else html = `<div class="semaforo rojo"><span class="luz">!</span><div>${d.devuelta === 'si' ? 'Te la devolvieron tarde' : 'Ya ha pasado el plazo'}: ${dias} días de retraso.<small>El plazo acabó el ${KA.fechaTexto(limite)}.</small></div></div>
      <div class="resumen"><div><b>${KA.eur(saldo)}</b><span>fianza a devolver</span></div><div><b>${KA.eur(interes)}</b><span>intereses (${KA.pct(KA.LEY.interesLegal)} anual)</span></div></div>`;
    if (desc > 0) html += `<div class="aviso ojo">Te descuentan ${KA.eur(desc)}. Pide por escrito el detalle y los justificantes. El desgaste por el uso normal no se puede cobrar.</div>`;
    html += `<div class="botones"><button class="boton" type="button" id="carta-fianza">Carta para reclamar la fianza</button>${KA.botonImprimir('#res-dev', 'Devolución de la fianza')}</div>
      <p class="fuente">Interés legal del dinero de 2026: ${KA.pct(KA.LEY.interesLegal)} (art. 36.4 LAU). Cálculo orientativo por días.</p>`;
    resDev.innerHTML = html;
    document.getElementById('carta-fianza').addEventListener('click', () => {
      const base = KA.datosCartaDeVivienda(vivienda, 'inquilino');
      KA.editorCarta(zonaCarta, 'devolucion-fianza', Object.assign(base, { fechaLlaves: d.llaves, importe: String(KA.redondear(saldo + interes, 2)).replace('.', ','), plazo: '10' }), { scroll: true, abierto: true });
    });
  }

  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    vivienda = v; if (!v) return;
    iniciar({ tipo: ['otro', 'temporal', 'vacacional'].includes(v.tipo) ? v.tipo : 'habitual', renta: v.renta ? String(v.renta).replace('.', ',') : '', fianza: v.fianza ? String(v.fianza).replace('.', ',') : '', garantia: v.garantia ? String(v.garantia).replace('.', ',') : '0' });
    if (v.fianza) fdev.fianza.value = String(v.fianza).replace('.', ',');
    if (v.salida && v.salida.fechaLlaves) fdev.llaves.value = v.salida.fechaLlaves;
    calcularDevolucion();
  });
  fdev.addEventListener('input', calcularDevolucion);
  fdev.addEventListener('change', calcularDevolucion);
  iniciar();
  calcularDevolucion();
})();
