/* Kit del Alquiler — utilidades comunes, datos oficiales y motor de reglas legales.
   Todo se calcula en el navegador: ningún dato del usuario sale de su dispositivo. */
(function () {
  'use strict';

  const KA = (window.KA = window.KA || {});
  KA.REVISION_LEGAL = '28/12/2026';
  KA.RAIZ = (document.currentScript && document.currentScript.dataset.raiz) || '/';

  /* ---------- Formato ---------- */
  const fmtEUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
  const fmtNum = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
  KA.eur = (n) => fmtEUR.format(Number.isFinite(n) ? n : 0);
  KA.pct = (n, dec = 2) => (Number.isFinite(n) ? n : 0).toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + ' %';
  KA.num = (n) => fmtNum.format(n);
  KA.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  KA.mesTexto = (ym) => { const [y, m] = ym.split('-').map(Number); return `${KA.MESES[m - 1]} de ${y}`; };
  KA.fechaTexto = (d) => `${d.getDate()} de ${KA.MESES[d.getMonth()]} de ${d.getFullYear()}`;
  KA.fechaCorta = (d) => d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  KA.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  KA.redondear = (n, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;
  KA.leerNumero = (v) => { if (v == null) return NaN; const s = String(v).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return s === '' ? NaN : Number(s); };

  /* ---------- Fechas ---------- */
  KA.hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  KA.parseFecha = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); if (!y || !m || !d) return null; return new Date(y, m - 1, d); };
  KA.isoFecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  KA.sumarMeses = (d, n) => { const r = new Date(d.getFullYear(), d.getMonth() + n, 1); const ult = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(); r.setDate(Math.min(d.getDate(), ult)); return r; };
  KA.sumarAnios = (d, n) => KA.sumarMeses(d, 12 * n);
  KA.sumarDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  KA.diasEntre = (a, b) => Math.round((b - a) / 86400000);
  KA.ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  KA.ymSumar = (ym, n) => { const [y, m] = ym.split('-').map(Number); return KA.ym(new Date(y, m - 1 + n, 1)); };
  KA.diasDelMes = (anio, mes0) => new Date(anio, mes0 + 1, 0).getDate();
  /**
   * Parte proporcional de la renta de un mes (si se entra o se sale a mitad de mes).
   * desde / hasta: fechas de entrada y salida (o null). Solo cuentan si caen en ese mes.
   * metodo: 'real' (días que tiene el mes) o '30' (mes comercial de 30 días).
   */
  KA.prorrateo = function (renta, anio, mes0, desde, hasta, metodo) {
    const N = KA.diasDelMes(anio, mes0);
    const primero = new Date(anio, mes0, 1), ultimo = new Date(anio, mes0, N);
    if ((desde && desde > ultimo) || (hasta && hasta < primero)) return { dias: 0, diasMes: N, base: metodo === '30' ? 30 : N, cuenta: 0, completo: false, importe: 0, ini: 0, fin: 0 };
    const ini = desde && desde >= primero ? desde.getDate() : 1;
    const fin = hasta && hasta <= ultimo ? hasta.getDate() : N;
    const dias = Math.max(0, fin - ini + 1);
    let base = N, cuenta = dias;
    if (metodo === '30') { base = 30; const i30 = Math.min(ini, 30), f30 = fin === N ? 30 : Math.min(fin, 30); cuenta = Math.max(0, f30 - i30 + 1); }
    const completo = ini === 1 && fin === N;
    return { dias, diasMes: N, base, cuenta, completo, importe: completo ? renta : KA.redondear(renta * cuenta / base, 2), ini, fin };
  };

  /* ---------- Índices oficiales (INE) ---------- */
  const I = window.INDICES || { irav: {}, ipc: {} };
  KA.indices = I;
  KA.valor = (tipo, ym) => (I[tipo] && Object.prototype.hasOwnProperty.call(I[tipo], ym) ? I[tipo][ym] : null);
  KA.ultimo = (tipo) => { const k = Object.keys(I[tipo] || {}).sort(); const ym = k[k.length - 1]; return ym ? { ym, v: I[tipo][ym] } : null; };
  KA.mesesDisponibles = (tipo) => Object.keys(I[tipo] || {}).sort();
  // El INE publica cada dato hacia mediados del mes siguiente. Se toma el día 15 como fecha de publicación aproximada.
  KA.DIA_PUBLICACION = 15;
  KA.mesReferencia = (fecha) => { const atras = fecha.getDate() >= KA.DIA_PUBLICACION ? 1 : 2; return KA.ym(new Date(fecha.getFullYear(), fecha.getMonth() - atras, 1)); };

  /* ---------- Reglas legales ---------- */
  KA.LEY = {
    // RDL 29/2026, disposición final sexta
    ventanaInicio: new Date(2026, 9, 8),
    ventanaFin: new Date(2027, 11, 31),
    topeExtra: 2,
    interesLegal: 3.25, // interés legal del dinero 2026 (PGE prorrogados)
    boe: {
      lau: 'https://www.boe.es/buscar/act.php?id=BOE-A-1994-26003',
      rdl: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-20823',
      ley12: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-12203',
      irpf: 'https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764',
      serpavi: 'https://serpavi.mivau.gob.es/',
      tensionadas: 'https://www.mivau.gob.es/vivienda/alquila-bien-es-tu-derecho/zonas-de-mercado-residencial-tensionado',
      ineIrav: 'https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736177033&menu=ultiDatos&idp=1254735576581',
      ineIpc: 'https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736176802&menu=ultiDatos&idp=1254735976607'
    }
  };

  /**
   * Calcula la actualización anual máxima de la renta (vivienda, LAU).
   * p = { renta, fechaAct: Date, clausula: 'ipc'|'irav'|'generica'|'fijo'|'ninguna', fijo, porEncimaIndice: 'no'|'si'|'nose',
   *       pacto: bool, pactoPct, mesManual }
   */
  KA.calcularSubida = function (p) {
    const L = KA.LEY;
    const r = { ok: true, avisos: [], explicacion: [], escenarioAlt: null };
    if (!(p.renta > 0)) return { ok: false, error: 'Introduce la renta mensual actual.' };
    if (!p.fechaAct) return { ok: false, error: 'Indica la fecha en la que se cumple la anualidad del contrato.' };
    if (p.fechaAct < L.ventanaInicio) {
      return { ok: false, error: 'Esta calculadora aplica la normativa vigente desde el 8 de octubre de 2026 (RDL 29/2026). Para actualizaciones anteriores se aplicaban otras reglas.' };
    }
    // Mes del índice
    let mesRef = p.mesManual || KA.mesReferencia(p.fechaAct);
    let irav = KA.valor('irav', mesRef);
    let ipc = KA.valor('ipc', mesRef);
    r.estimacion = false;
    if (irav == null || (p.clausula === 'ipc' && ipc == null)) {
      const ui = KA.ultimo('irav');
      const up = KA.ultimo('ipc');
      r.estimacion = true;
      r.avisos.push({ t: 'ojo', m: `El índice de ${KA.mesTexto(mesRef)} todavía no está publicado. Calculo una <b>estimación</b> con el último dato disponible (${KA.mesTexto(ui.ym)}). Vuelve a calcularlo cuando el INE publique el dato definitivo.` });
      mesRef = ui.ym; irav = ui.v; ipc = KA.valor('ipc', ui.ym) != null ? KA.valor('ipc', ui.ym) : up.v;
    }
    r.mesRef = mesRef; r.irav = irav; r.ipc = ipc;
    const enVentana = p.fechaAct >= L.ventanaInicio && p.fechaAct <= L.ventanaFin;
    r.enVentana = enVentana;

    // 1) Resultado según el contrato (art. 18.1 LAU): nunca por encima del IRAV.
    let base = null; let baseTxt = '';
    switch (p.clausula) {
      case 'ipc': base = ipc; baseTxt = `tu contrato se actualiza con el IPC (${KA.pct(ipc, 1)} en ${KA.mesTexto(mesRef)})`; break;
      case 'irav': base = irav; baseTxt = `tu contrato se actualiza con el IRAV (${KA.pct(irav)} en ${KA.mesTexto(mesRef)})`; break;
      case 'generica': base = irav; baseTxt = `tu contrato prevé actualizar la renta pero no dice con qué índice, así que la ley manda usar el IRAV (${KA.pct(irav)})`; break;
      case 'fijo': base = p.fijo; baseTxt = `tu contrato fija una subida del ${KA.pct(p.fijo)}`; break;
      case 'nose':
        base = irav; baseTxt = `no sabemos qué dice tu contrato, así que calculo el máximo posible (el IRAV: ${KA.pct(irav)})`;
        r.avisos.push({ t: 'ojo', m: 'Busca en el contrato las palabras «actualización», «IPC» o «IRAV». <b>Si el contrato no dice nada de actualizar la renta, no se puede subir nada.</b>' });
        break;
      default: base = null;
    }
    const topeIrav = irav;
    let resultadoContrato = null;
    if (base != null && Number.isFinite(base)) {
      resultadoContrato = base > topeIrav ? topeIrav : base;
      r.explicacion.push(`Según el contrato: ${baseTxt}.`);
      if (base > topeIrav) r.explicacion.push(`Pero la ley no permite superar el IRAV en ninguna actualización (art. 18.1 LAU): se queda en <b>${KA.pct(topeIrav)}</b>.`);
    }

    // 2) Limitación extraordinaria del RDL 29/2026 (DF 6.ª)
    let final; let regla;
    const calcPacto = () => {
      const v = Math.min(p.pactoPct, topeIrav);
      r.explicacion.push(`Habéis pactado por escrito una subida del ${KA.pct(p.pactoPct)}.` + (p.pactoPct > topeIrav ? ` Aplico como máximo el IRAV (${KA.pct(topeIrav)}), porque el art. 18.1 LAU dice que la actualización «en todo caso» no puede superarlo.` : ''));
      return v;
    };
    if (enVentana) {
      if (p.porEncimaIndice === 'si') {
        final = 0; regla = 'df6a';
        r.explicacion.push('Tu renta está por encima del límite del sistema estatal de índices de precios de referencia, así que <b>no se puede aplicar ninguna subida</b>, aunque haya pacto (RDL 29/2026, DF 6.ª a).');
      } else if (p.pacto && Number.isFinite(p.pactoPct)) {
        final = calcPacto(); regla = 'pacto';
      } else if (resultadoContrato == null) {
        final = 0; regla = 'sinclausula';
        r.explicacion.push('Tu contrato no prevé la actualización de la renta: <b>no se puede subir</b> (art. 18.1 LAU: «En defecto de pacto expreso, no se aplicará actualización»).');
      } else {
        final = resultadoContrato > L.topeExtra ? L.topeExtra : resultadoContrato; regla = 'df6b';
        if (resultadoContrato > L.topeExtra) r.explicacion.push(`Como la anualidad se cumple entre el 8/10/2026 y el 31/12/2027 y no hay un nuevo pacto, la subida <b>no puede superar el 2 %</b> (RDL 29/2026, DF 6.ª b).`);
        else r.explicacion.push('El resultado queda por debajo del tope extraordinario del 2 % del RDL 29/2026, así que se aplica tal cual.');
      }
      if (p.porEncimaIndice === 'nose' && final > 0) {
        r.escenarioAlt = 0;
        r.avisos.push({ t: 'ojo', m: `Si la renta supera el límite del índice estatal de precios de referencia (<a href="${L.boe.serpavi}" target="_blank" rel="noopener">consúltalo en SERPAVI</a>), la subida sería del <b>0 %</b>.` });
      }
    } else {
      if (p.pacto && Number.isFinite(p.pactoPct)) { final = calcPacto(); regla = 'pacto'; }
      else if (resultadoContrato == null) { final = 0; regla = 'sinclausula'; r.explicacion.push('Tu contrato no prevé la actualización de la renta: no se puede subir (art. 18.1 LAU).'); }
      else { final = resultadoContrato; regla = 'lau'; r.explicacion.push('A partir del 1 de enero de 2028 deja de aplicarse el tope extraordinario del 2 % (salvo que se prorrogue). Rige el límite general del IRAV.'); }
    }
    r.regla = regla;
    r.pct = KA.redondear(final, 2);
    r.nuevaRenta = KA.redondear(p.renta * (1 + r.pct / 100), 2);
    r.difMes = KA.redondear(r.nuevaRenta - p.renta, 2);
    r.difAnio = KA.redondear(r.difMes * 12, 2);
    if (r.pct < 0) r.explicacion.push('El índice es negativo: la renta baja. La actualización puede pedirla tanto el casero como el inquilino.');
    // Exigibilidad (art. 18.2 LAU)
    r.exigible = 'La renta actualizada solo se puede cobrar a partir del mes siguiente a aquel en que se notifique por escrito, indicando el porcentaje aplicado. Vale como notificación una nota en el recibo del mes anterior (art. 18.2 LAU). Si el inquilino lo pide, hay que adjuntar el certificado del INE.';
    return r;
  };

  /* ---------- Duración, prórrogas y fechas clave de un contrato ---------- */
  /**
   * c = { firma: Date, duracionMeses, juridica: bool, temporal: bool, tensionada: 'si'|'no'|'nose', granTenedor: bool, clausulaNecesidad: bool, renta }
   * Devuelve una lista de hitos ordenados.
   */
  KA.hitosContrato = function (c) {
    const h = [];
    if (!c.firma) return h;
    const add = (fecha, titulo, texto, tipo) => h.push({ fecha, titulo, texto, tipo: tipo || 'normal' });
    add(c.firma, 'Inicio del contrato', 'Comienza a contar el plazo (o desde que te dieron las llaves, si fue después).');
    if (c.temporal) {
      const fin = KA.sumarMeses(c.firma, c.duracionMeses || 12);
      add(KA.sumarMeses(c.firma, 1), 'Desistimiento posible (temporal)', 'El inquilino ya puede irse avisando con 10 días de antelación, sin indemnización (art. 11.2 LAU).');
      add(fin, 'Fin del contrato temporal', 'Solo se puede prorrogar por acuerdo expreso y sin pasar de 12 meses en total, salvo que siga la causa de temporalidad. Si supera 12 meses sin justificación o se encadenan más de dos contratos temporales, pasa a ser vivienda habitual (art. 9 bis LAU).', 'clave');
      return h.sort((a, b) => a.fecha - b.fecha);
    }
    const minimoAnios = c.juridica ? 7 : 5;
    const finPactado = KA.sumarMeses(c.firma, c.duracionMeses || 12);
    const finMinimo = KA.sumarAnios(c.firma, minimoAnios);
    add(KA.sumarMeses(c.firma, 6), 'Desistimiento posible', 'El inquilino puede irse cuando quiera avisando con 30 días de antelación, sin indemnización (art. 11 LAU).');
    // Actualizaciones anuales
    for (let i = 1; i <= minimoAnios + 3; i++) {
      const f = KA.sumarAnios(c.firma, i);
      const enV = f >= KA.LEY.ventanaInicio && f <= KA.LEY.ventanaFin;
      add(f, `${i}.ª anualidad: actualización de la renta`, enV ? 'Cae en el periodo del RDL 29/2026: sin nuevo pacto, la subida máxima es del 2 % (0 % si la renta supera el índice de referencia).' : 'Se puede actualizar si el contrato lo prevé, con el IRAV como límite.', 'renta');
    }
    if (finPactado < finMinimo) {
      add(finPactado, 'Fin del plazo pactado', `El contrato se prorroga solo, año a año, hasta los ${minimoAnios} años. Solo el inquilino puede pararlo, avisando con 30 días de antelación (art. 9.1 LAU).`);
      if (c.clausulaNecesidad && !c.juridica) add(KA.sumarAnios(c.firma, 1), 'El casero podría recuperar la vivienda', 'Solo si el contrato recoge expresamente la necesidad de ocuparla para sí o familiares en primer grado, avisando con 2 meses de antelación (art. 9.3 LAU).');
    }
    const finObligatoria = finPactado > finMinimo ? finPactado : finMinimo;
    add(KA.sumarMeses(finObligatoria, -4), 'Último día para que el casero avise de que no renueva', 'Con al menos 4 meses de antelación. Si no avisa, el contrato sigue hasta 3 años más (art. 10.1 LAU).', 'clave');
    add(KA.sumarMeses(finObligatoria, -2), 'Último día para que el inquilino avise de que no renueva', 'Con al menos 2 meses de antelación (art. 10.1 LAU).', 'clave');
    add(finObligatoria, `Fin de la prórroga obligatoria (${minimoAnios} años)`, 'Si nadie avisó a tiempo, empieza la prórroga tácita: hasta 3 años más, por años (art. 10.1 LAU).', 'clave');
    const finTacita = KA.sumarAnios(finObligatoria, 3);
    add(finTacita, 'Fin de la prórroga tácita (3 años más)', 'El contrato termina. Ojo con las prórrogas extraordinarias del art. 10.2 y 10.3 LAU.', 'clave');
    if (c.tensionada === 'si' || c.tensionada === 'nose') {
      add(finTacita, 'Prórroga extraordinaria en zona tensionada', 'Si la vivienda está en zona tensionada, el inquilino puede pedir hasta 3 años más (por años) y el casero debe aceptarla, salvo excepciones (art. 10.3 LAU).' + (c.tensionada === 'nose' ? ' (Comprueba si tu municipio es zona tensionada.)' : ''), 'renta');
    }
    if (c.granTenedor) add(finTacita, 'Prórroga extraordinaria por vulnerabilidad', 'Si el inquilino acredita vulnerabilidad con informe de servicios sociales, un gran tenedor debe aceptar 1 año más (art. 10.2 LAU).');
    // Prórroga extraordinaria de la DF 5.ª del RDL 29/2026 (contratos vigentes el 8/10/2026)
    const entrada = KA.LEY.ventanaInicio, limiteDF5 = new Date(2028, 11, 31);
    if (c.firma <= entrada && finTacita > entrada) {
      const cuando = finObligatoria > entrada && finObligatoria < limiteDF5 ? finObligatoria : (finTacita <= limiteDF5 ? finTacita : null);
      if (cuando) add(cuando, 'Prórroga extraordinaria de hasta 2 años (RDL 29/2026)', 'Si el inquilino va al día con el pago (al menos los últimos 8 meses), puede pedir antes de esta fecha hasta 2 años más, por años, con las mismas condiciones. El casero debe aceptarla salvo que pactéis otras condiciones o un nuevo contrato, o que necesite la vivienda para él o su familia (avisando como dice el art. 9.3 LAU). No se suma a la de zona tensionada (DF 5.ª RDL 29/2026).', 'clave');
    }
    return h.sort((a, b) => a.fecha - b.fecha);
  };

  /* ---------- Comprobador de condiciones (fianza, garantías, gastos...) ---------- */
  /** d = { tipo:'habitual'|'temporal'|'otro', renta, fianza, garantia, duracionAnios, juridica, seguroImpagoObligatorio, honorariosAgencia, ibiInquilino, adelantoMeses, efectivo, penalizacionDesistimiento } */
  KA.comprobarCondiciones = function (d) {
    const out = [];
    const ok = (m, ley, f) => out.push({ t: 'ok', m, ley, f });
    const mal = (m, ley, f) => out.push({ t: 'mal', m, ley, f });
    const ojo = (m, ley, f) => out.push({ t: 'ojo', m, ley, f });
    if (d.tipo === 'vacacional') {
      ojo('El alquiler vacacional no se rige por la Ley de Arrendamientos Urbanos: el depósito, la limpieza y las condiciones dependen de lo que se pacte y de las normas de turismo de tu comunidad autónoma. Desde el 1/12/2026, las estancias de 30 noches o menos llevan IVA del 10 %.', 'art. 5.e LAU', 'vacacional');
      return out;
    }
    const R = d.renta;
    if (R > 0 && Number.isFinite(d.fianza)) {
      const legal = d.tipo === 'otro' ? 2 * R : R;
      if (Math.abs(d.fianza - legal) < 0.01) ok(`Fianza de ${KA.eur(d.fianza)}: correcta (${d.tipo === 'otro' ? 'dos mensualidades' : 'una mensualidad'}).`, 'art. 36.1 LAU', 'fianza');
      else if (d.fianza > legal) mal(`La fianza legal es ${d.tipo === 'otro' ? 'de dos mensualidades' : 'de una mensualidad'} (${KA.eur(legal)}). Te piden ${KA.eur(d.fianza)}: lo que exceda solo puede ser «garantía adicional», con sus propios límites.`, 'art. 36.1 y 36.5 LAU', 'fianzaExceso');
      else ojo(`La fianza (${KA.eur(d.fianza)}) es menor de la obligatoria (${KA.eur(legal)}). La ley obliga a exigirla y prestarla en esa cuantía.`, 'art. 36.1 LAU', 'fianza');
    }
    if (R > 0 && Number.isFinite(d.garantia) && d.garantia > 0) {
      let max = null;
      if (d.tipo === 'temporal') max = R;
      else if (d.tipo === 'habitual' && (d.duracionAnios || 0) <= (d.juridica ? 7 : 5)) max = 2 * R;
      if (max != null) {
        if (d.garantia > max + 0.01) mal(`Garantía adicional de ${KA.eur(d.garantia)}: supera el máximo legal de ${KA.eur(max)} (${d.tipo === 'temporal' ? 'una mensualidad en temporales' : 'dos mensualidades'}).`, 'art. 36.5 LAU', 'garantia');
        else ok(`Garantía adicional de ${KA.eur(d.garantia)}: dentro del máximo (${KA.eur(max)}).`, 'art. 36.5 LAU', 'garantia');
      } else ojo('En contratos de más de 5 años (7 si el casero es empresa) la ley no fija un máximo para la garantía adicional.', 'art. 36.5 LAU', 'garantiaSinMax');
    }
    if (d.seguroImpagoObligatorio) mal('No se puede obligar al inquilino a contratar un seguro de impago ni coberturas parecidas.', 'art. 36.5 LAU', 'seguroImpago');
    if (d.honorariosAgencia) mal('Los gastos de agencia y de formalización del contrato no se pueden repercutir al inquilino de ninguna forma.', 'art. 20.2 LAU', 'agencia');
    if (d.ibiInquilino) mal('Los impuestos de la vivienda (como el IBI) no se pueden imponer al inquilino, salvo que él sea el obligado tributario.', 'art. 20.1 LAU', 'ibi');
    if (Number.isFinite(d.adelantoMeses) && d.adelantoMeses > 1) mal(`Te piden ${d.adelantoMeses} meses por adelantado: el casero no puede exigir el pago anticipado de más de una mensualidad.`, 'art. 17.2 LAU', 'adelanto');
    if (d.efectivo) ojo('El pago debe hacerse por medios electrónicos. Solo se admite en metálico si una de las partes no tiene cuenta o medios electrónicos y lo pide.', 'art. 17.3 LAU', 'efectivo');
    if (d.penalizacionDesistimiento) mal('Desde el RDL 29/2026, irse del piso (desistir) respetando los plazos no genera indemnización para el casero: esa cláusula no se puede aplicar.', 'art. 11.3 LAU', 'desistimiento');
    return out;
  };

  /* ---------- Explicaciones sencillas («¿Qué quiere decir?») ----------
     Cada entrada: [explicación fácil, norma, artículo]. Las normas enlazan al texto consolidado del BOE. */
  const NORMAS = {
    LAU: ['la Ley de Arrendamientos Urbanos', 'BOE-A-1994-26003'],
    LBRL: ['la Ley de Bases del Régimen Local', 'BOE-A-1985-5392'],
    LIVA: ['la Ley del IVA', 'BOE-A-1992-28740']
  };
  KA.FACIL = {
    fianza: ['La fianza es el dinero que el inquilino entrega al firmar, para cubrir posibles daños o deudas al final. En una vivienda es exactamente un mes de alquiler (en un local, dos meses). No es para el casero: en la mayoría de comunidades autónomas tiene que depositarla en un organismo oficial, y al terminar el contrato debe devolverla si todo está bien.', 'LAU', '36'],
    fianzaExceso: ['La fianza de una vivienda es siempre un mes de alquiler, ni más ni menos. Si piden más dinero, lo que pasa de ese mes ya no es fianza: es una «garantía adicional», y esa tiene su propio tope (como mucho 2 meses en contratos de hasta 5 años, o de hasta 7 si el casero es una empresa).', 'LAU', '36'],
    garantia: ['Además de la fianza, el casero puede pedir otra garantía: un aval del banco o más dinero en depósito. En contratos de hasta 5 años (7 si el casero es una empresa) no puede pasar de 2 meses de alquiler, y en los de temporada, de 1 mes. Así, al entrar, como mucho te pueden pedir el primer mes, la fianza y 2 meses de garantía.', 'LAU', '36'],
    garantiaSinMax: ['Cuando el contrato dura más de 5 años (7 si el casero es una empresa), la ley no pone un límite a esa garantía extra: vale la que acuerden las dos partes. Aun así, se puede negociar.', 'LAU', '36'],
    seguroImpago: ['El seguro de impago protege al casero por si el inquilino deja de pagar. Es un seguro del casero: si lo quiere, lo contrata y lo paga él. No puede obligar al inquilino a contratarlo ni a pagarlo, ni a nada parecido.', 'LAU', '36'],
    agencia: ['Si el casero usa una inmobiliaria, la comisión de la agencia y los gastos de preparar el contrato los paga el casero. No se pueden cobrar al inquilino, tampoco con otro nombre («gastos de gestión», «de estudio»…).', 'LAU', '20'],
    ibi: ['El IBI es un impuesto que el dueño de una vivienda paga cada año al ayuntamiento. Como la casa es suya, el impuesto también: no se le puede pasar al inquilino. Solo sería distinto en el caso raro de que la ley obligue a pagarlo al propio inquilino.', 'LAU', '20'],
    adelanto: ['Al empezar el contrato, el casero solo puede pedir por adelantado el alquiler de un mes. No puede exigir que se paguen varios meses de golpe. La fianza y la garantía son aparte, y tienen sus propios límites.', 'LAU', '17'],
    efectivo: ['Lo normal es pagar el alquiler por transferencia, domiciliación u otro medio electrónico, porque así queda prueba de cada pago. En efectivo solo se puede pagar si una de las dos partes no tiene cuenta bancaria y lo pide. Si se paga en efectivo, hay que pedir siempre un recibo firmado.', 'LAU', '17'],
    desistimiento: ['Desistir es irse del piso antes de que acabe el contrato. El inquilino puede hacerlo cuando lleve 6 meses (1 mes en un contrato de temporada), avisando con 30 días de antelación (10 en temporada); mejor por escrito, para tener prueba. Si cumple esos plazos, no tiene que pagar ninguna penalización, diga lo que diga el contrato.', 'LAU', '11'],
    vacacional: ['El alquiler vacacional (o turístico) es el de pocos días o semanas para hacer turismo, el que se anuncia en plataformas como Airbnb o Booking. No se rige por la Ley de Arrendamientos Urbanos, sino por las normas de turismo de cada comunidad autónoma (licencia, registro autonómico, requisitos del piso), y no puede durar más de 31 días. Desde el 1 de diciembre de 2026, las estancias de 30 noches o menos llevan IVA del 10 %.', 'LAU', '5', 'vacacional'],
    iva: ['Alquilar una vivienda no lleva IVA. Pero desde el 1 de diciembre de 2026 sí lo llevan, al 10 %, dos casos de pisos amueblados: si cada estancia dura 30 noches o menos, o si el propietario da servicios de hotel (limpieza durante la estancia, cambio de sábanas, desayuno…). La excepción es alquilar parte de la casa donde vive el propio dueño. Quien cobra IVA tiene que darse de alta en Hacienda, hacer facturas y presentar el IVA cada trimestre.', 'LIVA', '20', 'vacacional'],
    compartido: ['Si un piso se alquila por habitaciones, cada persona tiene su propio contrato y su propia fianza. Desde 2026, la suma de lo que pagan todos a la vez no puede superar lo que costaría alquilar el piso entero.', 'LAU', '17'],
    prorrateo: ['Si entras a vivir (o te vas) a mitad de mes, lo justo es pagar solo los días de ese mes. La ley no dice cómo calcularlo: vale lo que pactéis, mejor por escrito. Lo más habitual es dividir la renta entre los días que tiene ese mes y multiplicar por los días que vives; algunos usan siempre un mes de 30 días.'],
    temporal: ['Un contrato de temporada es para estancias con un motivo concreto que te obliga a estar fuera de tu casa: estudios, un trabajo de unos meses, un tratamiento médico… Desde 2026 ese motivo tiene que ser real y poder demostrarse, y el contrato tiene que durar más de 31 días y, en general, no más de un año. Si en realidad es la casa donde se vive, cuenta como alquiler de vivienda normal, con todos sus derechos (5 años, límite de subidas…).', 'LAU', '9 bis'],
    temporalEncadenar: ['Con el mismo inquilino no se pueden firmar más de dos contratos de temporada seguidos. Si hace falta más tiempo, lo correcto es un contrato de vivienda normal.', 'LAU', '9 bis'],
    usoDistinto: ['Si lo que se alquila es un local, una oficina o un piso que no es para vivir, la ley protege menos: casi todo (duración, subidas, fianza…) depende de lo que se firme. Por eso conviene leer cada cláusula con calma.', 'LAU', '3'],
    habitacion: ['Si se alquila solo una habitación dentro de un piso, el inquilino tiene la protección de un alquiler de vivienda. Además, sumando todas las habitaciones, el casero no puede cobrar más de lo que costaría alquilar el piso entero.', 'LAU', '2'],
    empresa: ['Si el dueño del piso es una empresa (una S.L., una S.A.…), el inquilino puede quedarse al menos 7 años, en vez de 5, aunque el contrato diga menos tiempo.', 'LAU', '9'],
    duracion: ['Aunque el contrato diga un año, si es la vivienda donde se vive, el inquilino puede renovarlo cada año hasta llegar a 5 años (7 si el casero es una empresa). El casero no puede negarse, salvo en casos muy concretos. El inquilino, en cambio, puede irse al final de cada año avisando con 30 días.', 'LAU', '9'],
    necesidad: ['El casero puede recuperar la vivienda para vivir en ella él o un familiar cercano, pero solo si es una persona (no una empresa), si lo pone en el contrato, a partir del primer año y avisando con al menos dos meses.', 'LAU', '9'],
    actualizacion: ['Cada año, el casero solo puede subir el alquiler si el contrato lo dice, y nunca más que el IRAV, un índice que publica el INE cada mes. Además, para las subidas entre el 8 de octubre de 2026 y el 31 de diciembre de 2027, si no se firma un pacto nuevo, el tope es un 2 %.', 'LAU', '18', 'subida'],
    mercado: ['«Precio de mercado» quiere decir subir el alquiler a lo que se cobra ahora por pisos parecidos. Mientras dura el contrato eso no se puede hacer: la renta solo se actualiza una vez al año y con el límite del IRAV.', 'LAU', '18', 'subida'],
    tensionada: ['En las zonas declaradas tensionadas, la renta de un contrato nuevo tiene límites: en general no puede pasar de la del contrato anterior y, en algunos casos, tampoco del índice de referencia del Ministerio de Vivienda.', 'LAU', '17'],
    renuncia: ['La ley da al inquilino algunos derechos que no se pueden quitar aunque firme que renuncia a ellos, como quedarse hasta 5 años. Si el contrato dice que renuncia a algo así, esa parte no vale. Hay pocas excepciones: por ejemplo, en contratos de más de 5 años se puede renunciar a tener preferencia para comprar la vivienda si se vende.', 'LAU', '6'],
    empadronamiento: ['Empadronarse es apuntarse en el ayuntamiento como vecino del lugar donde se vive. Es obligatorio, y hace falta para el médico, el colegio o muchas ayudas. El casero no puede prohibirlo.', 'LBRL', '15'],
    mascotas: ['Que no se permitan mascotas es una norma válida si está en el contrato. Si quieres tener una, lo mejor es pedir permiso por escrito antes y guardar ese papel.'],
    subarriendo: ['Subarrendar es alquilar a otra persona una parte del piso; ceder es pasarle el contrato entero. Las dos cosas solo se pueden hacer si el casero da su permiso por escrito.', 'LAU', '8'],
    comunidad: ['Los gastos de comunidad (limpieza de la escalera, ascensor…) son del dueño, salvo que el contrato diga que los paga el inquilino. Para que ese pacto valga, el contrato tiene que poner cuánto suman al año. Si no lo pone, hay que pedirlo antes de firmar.', 'LAU', '20'],
    certificado: ['El certificado de eficiencia energética dice cuánta energía gasta la vivienda, con una letra de la A (gasta poco) a la G (gasta mucho). Es obligatorio tenerlo para anunciar y alquilar, y hay que dar una copia al inquilino.']
  };
  KA.explicacion = function (clave) {
    const f = KA.FACIL[clave];
    if (!f) return '';
    const [texto, norma, art, extra] = f;
    let fuente = '';
    if (norma && NORMAS[norma]) {
      const ancla = art ? '#a' + String(art).replace(' bis', '-2') : '';
      fuente = `<p class="fuente">Lo dice el artículo ${KA.esc(art)} de ${NORMAS[norma][0]}. <a href="https://www.boe.es/buscar/act.php?id=${NORMAS[norma][1]}${ancla}" target="_blank" rel="noopener">Leerlo en el BOE${KA.svg('externo', 14)}</a></p>`;
    }
    if (extra === 'vacacional') fuente += `<p class="fuente">Comprueba tu caso en <a href="${KA.RAIZ}alquiler-vacacional/">Vacacional, temporada e IVA</a>.</p>`;
    if (extra === 'subida') fuente +=`<p class="fuente">El IRAV de cada mes está en <a href="${KA.RAIZ}indices/">IPC e IRAV hoy</a>, y puedes calcular tu caso en <a href="${KA.RAIZ}subida-alquiler/">la calculadora de la subida</a>.</p>`;
    return `<details class="facil"><summary>¿Qué quiere decir?</summary><div class="facil-cuerpo"><p>${texto}</p>${fuente}</div></details>`;
  };

  /* ---------- Número a letras (para recibos) ---------- */
  const U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const E = ['diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'];
  const V = ['veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function menor100(n, apo) {
    if (n < 10) return n === 1 && apo ? 'un' : U[n];
    if (n < 20) return E[n - 10];
    if (n < 30) return n === 21 && apo ? 'veintiún' : V[n - 20];
    const d = Math.floor(n / 10), u = n % 10;
    return D[d] + (u ? ' y ' + (u === 1 && apo ? 'un' : U[u]) : '');
  }
  function menor1000(n, apo) {
    if (n === 100) return 'cien';
    const c = Math.floor(n / 100), r = n % 100;
    return [C[c], r ? menor100(r, apo) : ''].filter(Boolean).join(' ');
  }
  KA.enLetras = function (n, apo = true) {
    n = Math.floor(n);
    if (n === 0) return 'cero';
    const partes = [];
    const mill = Math.floor(n / 1e6), miles = Math.floor((n % 1e6) / 1000), resto = n % 1000;
    if (mill) partes.push(mill === 1 ? 'un millón' : menor1000(mill, true) + ' millones');
    if (miles) partes.push(miles === 1 ? 'mil' : menor1000(miles, true) + ' mil');
    if (resto) partes.push(menor1000(resto, apo));
    return partes.join(' ');
  };
  KA.eurosEnLetras = function (x) {
    const total = Math.round(x * 100);
    const e = Math.floor(total / 100), c = total % 100;
    let s = KA.enLetras(e) + (e === 1 ? ' euro' : ' euros');
    if (e >= 1e6 && e % 1e6 === 0) s = KA.enLetras(e) + ' de euros';
    if (c) s += ' con ' + KA.enLetras(c) + (c === 1 ? ' céntimo' : ' céntimos');
    return s;
  };

  /* ---------- Almacenamiento local (solo en este dispositivo) ---------- */
  KA.guardar = (k, v) => { try { localStorage.setItem('ka:' + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  KA.cargar = (k, def) => { try { const v = localStorage.getItem('ka:' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  /** Cuántos datos de la web hay guardados en este navegador. */
  KA.contarDatos = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith('ka:')).length; } catch (e) { return 0; } };
  /** Borra todo lo que la web ha guardado en este navegador: almacenamiento local y la base de datos de fotos y documentos. */
  KA.borrarTodosLosDatos = async function () {
    try { Object.keys(localStorage).filter((k) => k.startsWith('ka:')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* sin almacenamiento */ }
    await new Promise((ok) => {
      try { const r = indexedDB.deleteDatabase('kitdelalquiler'); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch (e) { ok(); }
    });
  };

  /* ---------- Formularios: leer y rellenar ---------- */
  KA.leerForm = (form) => {
    const o = {};
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (!el.name) return;
      if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else if (el.type === 'checkbox') o[el.name] = el.checked;
      else o[el.name] = el.value;
    });
    return o;
  };
  KA.rellenarForm = (form, o) => {
    if (!o) return;
    Object.keys(o).forEach((k) => {
      form.querySelectorAll(`[name="${k}"]`).forEach((el) => {
        if (el.type === 'radio') el.checked = el.value === o[k];
        else if (el.type === 'checkbox') el.checked = !!o[k];
        else el.value = o[k];
      });
    });
  };

  /* ---------- Expediente «Mi alquiler»: viviendas guardadas en este navegador ---------- */
  KA.viviendas = () => KA.cargar('viviendas', []);
  KA.guardarViviendas = (lista) => KA.guardar('viviendas', lista);
  KA.vivienda = (id) => KA.viviendas().find((v) => v.id === id) || null;
  KA.guardarVivienda = (v) => {
    const l = KA.viviendas();
    const i = l.findIndex((x) => x.id === v.id);
    v.actualizado = new Date().toISOString();
    if (i >= 0) l[i] = v; else l.push(v);
    KA.guardarViviendas(l);
    return v;
  };
  KA.nuevoId = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  KA.nombreVivienda = (v) => v.alias || v.direccion || 'Vivienda sin nombre';
  /* Varios inquilinos en una vivienda.
     v.compartido: 'conjunto' (un contrato firmado por todos) | 'habitaciones' (un contrato por habitación) | vacío (uno solo).
     v.inquilinos: [{ id, nombre, dni, email, telefono, habitacion, renta, parte, fianza, entrada, salida }] */
  KA.inquilinosDe = (v) => {
    if (v && Array.isArray(v.inquilinos) && v.inquilinos.length) return v.inquilinos;
    const i = (v && v.inquilino) || {};
    return [Object.assign({ id: 'p1' }, i, { renta: v ? v.renta : '', fianza: v ? v.fianza : '' })];
  };
  KA.esCompartida = (v) => !!(v && (v.compartido === 'conjunto' || v.compartido === 'habitaciones') && KA.inquilinosDe(v).length > 1);
  /** Lo que paga cada persona al mes: en habitaciones, su renta; en contrato conjunto, su parte del total. */
  KA.rentaPersona = (v, p) => {
    const l = KA.inquilinosDe(v);
    if (v.compartido === 'habitaciones') return +p.renta || 0;
    const total = +v.renta || 0;
    const conParte = l.filter((x) => +x.parte > 0);
    if (conParte.length === l.length) return KA.redondear(total * (+p.parte) / 100, 2);
    return KA.redondear(total / l.length, 2);
  };
  KA.nombrePersona = (p, i) => (p && p.nombre ? p.nombre : `Inquilino ${i + 1}`);
  /** Pinta un desplegable «Usar datos de…» si hay viviendas guardadas y llama a alElegir(vivienda). */
  KA.selectorVivienda = function (contenedor, alElegir) {
    if (!contenedor) return;
    const l = KA.viviendas();
    if (!l.length) {
      contenedor.innerHTML = `<div class="aviso info">¿Tienes varias viviendas o contratos? Créalos una vez en <a href="${KA.RAIZ}mi-alquiler/">Mi alquiler</a> y aquí se rellenarán solos.</div>`;
      return;
    }
    const opts = l.map((v) => `<option value="${KA.esc(v.id)}">${KA.esc(KA.nombreVivienda(v))}</option>`).join('');
    contenedor.innerHTML = `<div class="campo"><label for="sel-vivienda">Rellenar con los datos de</label>
      <select id="sel-vivienda"><option value="">— Elegir vivienda guardada —</option>${opts}</select></div>`;
    const sel = contenedor.querySelector('select');
    const pre = new URLSearchParams(location.search).get('vivienda') || KA.cargar('activa', '');
    if (pre && l.some((v) => v.id === pre)) { sel.value = pre; setTimeout(() => alElegir(KA.vivienda(pre)), 0); }
    sel.addEventListener('change', () => { if (sel.value) { KA.guardar('activa', sel.value); alElegir(KA.vivienda(sel.value)); } });
  };

  /* ---------- Calendario .ics ---------- */
  KA.descargarICS = function (eventos, nombre) {
    const f = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const limpiar = (s) => String(s).replace(/<[^>]+>/g, '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kit del Alquiler//ES', 'CALSCALE:GREGORIAN'];
    eventos.forEach((e, i) => {
      lineas.push('BEGIN:VEVENT', `UID:${ahora}-${i}@kitdelalquiler`, `DTSTAMP:${ahora}`, `DTSTART;VALUE=DATE:${f(e.fecha)}`, `DTEND;VALUE=DATE:${f(KA.sumarDias(e.fecha, 1))}`,
        `SUMMARY:${limpiar(e.titulo)}`, `DESCRIPTION:${limpiar(e.texto || '')}`,
        'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY', `DESCRIPTION:${limpiar(e.titulo)}`, 'END:VALARM', 'END:VEVENT');
    });
    lineas.push('END:VCALENDAR');
    KA.descargar(lineas.join('\r\n'), (nombre || 'calendario-alquiler') + '.ics', 'text/calendar');
  };
  KA.descargar = function (contenido, nombre, tipo) {
    const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  /* ---------- Asistente paso a paso: una pregunta cada vez, botones grandes ---------- */
  /**
   * cfg = { pasos: [{ id, pregunta, ayuda, tipo: 'opciones'|'numero'|'fecha'|'texto', opciones:[{v,t,sub,icono}],
   *          si(resp), defecto(resp), opcional, validar(valor, resp) -> mensaje|null, placeholder }],
   *         respuestas, alTerminar(resp) }
   */
  KA.asistente = function (cont, cfg) {
    const resp = Object.assign({}, cfg.respuestas || {});
    let idx = 0;
    const visibles = () => cfg.pasos.filter((p) => !p.si || p.si(resp));
    function pintar() {
      const vis = visibles();
      if (idx >= vis.length) { cfg.alTerminar(resp); return; }
      const p = vis[idx];
      const prog = Math.round((idx / vis.length) * 100);
      let cuerpo;
      if (p.tipo === 'opciones') {
        cuerpo = `<div class="botones-grandes">${p.opciones.map((o) => `<button type="button" class="opcion-grande${resp[p.id] === o.v ? ' elegida' : ''}" data-v="${KA.esc(o.v)}">${o.icono ? `<span class="opcion-icono" aria-hidden="true">${KA.svg(o.icono)}</span>` : ''}<span>${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>`).join('')}</div>`;
      } else {
        const val = resp[p.id] != null && resp[p.id] !== '' ? resp[p.id] : (p.defecto ? p.defecto(resp) || '' : '');
        const tipo = p.tipo === 'fecha' ? 'date' : 'text';
        cuerpo = `<input class="entrada-grande" type="${tipo}" ${p.tipo === 'numero' ? 'inputmode="decimal"' : ''} value="${KA.esc(val)}" placeholder="${KA.esc(p.placeholder || '')}" aria-label="${KA.esc(p.pregunta.replace(/<[^>]+>/g, ''))}">
          <div class="botones"><button type="button" class="boton grande" data-sig>Siguiente →</button>${p.opcional ? '<button type="button" class="boton-texto" data-saltar>Saltar esta pregunta</button>' : ''}</div>`;
      }
      cont.innerHTML = `<div class="asistente">
        <div class="progreso" role="progressbar" aria-valuenow="${prog}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(prog, 4)}%"></span></div>
        <p class="paso-n">Pregunta ${idx + 1} de ${vis.length}</p>
        <h2 class="pregunta" tabindex="-1">${p.pregunta}</h2>
        ${p.ayuda ? `<p class="ayuda-grande">${p.ayuda}</p>` : ''}
        ${cuerpo}
        <p class="error-paso" hidden></p>
        ${idx > 0 ? '<button type="button" class="boton-texto" data-atras>← Volver a la pregunta anterior</button>' : ''}
      </div>`;
      const err = cont.querySelector('.error-paso');
      const siguiente = (v) => {
        const msg = p.validar ? p.validar(v, resp) : null;
        if (msg) { err.textContent = msg; err.hidden = false; return; }
        resp[p.id] = v; idx++; pintar();
      };
      cont.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => siguiente(b.dataset.v)));
      const inp = cont.querySelector('.entrada-grande');
      if (inp) {
        const ir = () => {
          const v = inp.value.trim();
          if (!v && !p.opcional) { err.textContent = 'Escribe una respuesta para seguir.'; err.hidden = false; return; }
          siguiente(v);
        };
        cont.querySelector('[data-sig]').addEventListener('click', ir);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ir(); } });
        setTimeout(() => inp.focus(), 30);
      } else {
        const h = cont.querySelector('.pregunta'); if (h && cfg.enfocar !== false && idx > 0) h.focus();
      }
      const s = cont.querySelector('[data-saltar]'); if (s) s.addEventListener('click', () => { resp[p.id] = ''; idx++; pintar(); });
      const a = cont.querySelector('[data-atras]'); if (a) a.addEventListener('click', () => { idx = Math.max(0, idx - 1); pintar(); });
    }
    pintar();
    return {
      reiniciar() { idx = 0; pintar(); },
      respuestas: () => resp
    };
  };
  KA.validarNumero = (min) => (v) => { const n = KA.leerNumero(v); return !Number.isFinite(n) || n < (min || 0) ? 'Escribe un número válido (por ejemplo: 850).' : null; };
  KA.validarFecha = (v) => (KA.parseFecha(v) ? null : 'Elige una fecha en el calendario.');

  /* ---------- Imprimir o guardar en PDF ----------
     Al imprimir solo sale la «zona de impresión»: el resto de la página se oculta (clase «imprimiendo»). */
  let tituloOriginal = null;
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('imprimiendo');
    if (tituloOriginal != null) { document.title = tituloOriginal; tituloOriginal = null; }
  });
  KA.imprimir = (html, titulo) => {
    let zona = document.getElementById('zona-impresion');
    if (!zona) { zona = document.createElement('div'); zona.id = 'zona-impresion'; zona.className = 'print-only'; document.body.appendChild(zona); }
    zona.innerHTML = html;
    document.body.classList.add('imprimiendo');
    if (titulo) { if (tituloOriginal == null) tituloOriginal = document.title; document.title = titulo; }
    window.print();
  };
  /** Prepara una copia limpia de un trozo de la página (sin botones, con las explicaciones abiertas) y la imprime. */
  KA.imprimirElemento = function (el, titulo) {
    if (!el) return;
    const copia = el.cloneNode(true);
    // Los campos del formulario se cambian por su valor escrito (se emparejan por orden con los originales)
    const orig = el.querySelectorAll('input, select, textarea');
    copia.querySelectorAll('input, select, textarea').forEach((x, i) => {
      const o = orig[i] || x;
      if (o.type === 'hidden' || o.type === 'file') { x.remove(); return; }
      const s = document.createElement('span');
      if (o.type === 'checkbox' || o.type === 'radio') s.className = 'casilla' + (o.checked ? ' marcada' : '');
      else { s.className = 'valor-campo'; s.textContent = (o.tagName === 'SELECT' ? (o.selectedOptions[0] || {}).text : o.value) || ' '; }
      x.replaceWith(s);
    });
    copia.querySelectorAll('.no-print, button, .patrocinio, script, .selector-vivienda, [data-no-imprimir]').forEach((x) => x.remove());
    copia.querySelectorAll('details').forEach((d) => d.setAttribute('open', ''));
    copia.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    const hoyTxt = KA.fechaTexto(KA.hoy());
    KA.imprimir(`<div class="hoja"><div class="hoja-cab"><b>Kit del Alquiler</b><span>${KA.esc(titulo || '')}${titulo ? ' · ' : ''}${hoyTxt}</span></div>
      ${copia.innerHTML}
      <p class="hoja-pie">Información orientativa, generada el ${hoyTxt} con la normativa estatal revisada el ${KA.REVISION_LEGAL}. No es asesoramiento jurídico, fiscal ni financiero: revisa tu caso con un profesional. Kit del Alquiler · ${KA.esc(location.host + location.pathname)}</p></div>`, titulo);
  };
  /** Botón «Imprimir o guardar en PDF» para un contenedor (selector CSS, o 'main' para toda la página). */
  KA.botonImprimir = (destino, titulo, texto) => `<button type="button" class="boton secundario no-print" data-imprimir="${KA.esc(destino)}" data-titulo="${KA.esc(titulo || '')}">${KA.svg('impresora', 20)}${KA.esc(texto || 'Imprimir o guardar en PDF')}</button>`;
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-imprimir]');
    if (!b) return;
    ev.preventDefault();
    const sel = b.dataset.imprimir;
    KA.imprimirElemento(sel === 'main' ? document.querySelector('main') : document.querySelector(sel), b.dataset.titulo || document.title.split('|')[0].trim());
  });

  /* ---------- Iconos de línea (la web no usa emoticonos) ---------- */
  const ICO = {
    calculadora: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    contrato: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    cartera: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2M7 6V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1"/>',
    recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    carta: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    libro: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
    casa: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    subida: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    barras: '<path d="M3 21h18M6 17v-5M11 17V7M16 17v-8M21 17V4"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    escudo: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    llave: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16.5 6.5l3 3M14.5 8.5l2 2"/>',
    euro: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.6A4.3 4.3 0 1 0 15.5 15.4M7.5 10.8h6M7.5 13.2h5"/>',
    monedero: '<path d="M18 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6"/><path d="M16 13.5h.01"/>',
    puerta: '<path d="M4 21h16"/><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><path d="M14.5 12h.01"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    herramienta: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    alerta: '<path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>',
    personas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    balanza: '<path d="M12 3v18M8 21h8M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8L16 9.5"/>',
    candado: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    papelera: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    panel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    camara: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    salvavidas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
    mano: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L2.8 15a1.5 1.5 0 0 1 2.4-1.8L8 16"/>',
    adios: '<path d="M10 4H5v16h5"/><path d="m15 8 4 4-4 4M19 12H9"/>',
    rayo: '<path d="M13 3 5 13.5h6.5L11 21l8-10.5h-6.5z"/>',
    externo: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    impresora: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    maleta: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
    documento: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7M9 8h3"/>',
    marca: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 15 3-4 3 3 2-2 3 3"/><path d="M15 8h.01"/>',
    portapapeles: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
    reparto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4M12 12 5.6 18.4"/>'
  };
  KA.svg = (nombre, tam) => (ICO[nombre] ? `<svg class="ico" viewBox="0 0 24 24" width="${tam || 24}" height="${tam || 24}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICO[nombre]}</svg>` : '');
  KA.pintarIconos = (raiz) => (raiz || document).querySelectorAll('[data-ico]').forEach((el) => { if (!el.firstElementChild) el.innerHTML = KA.svg(el.dataset.ico, el.dataset.tam); });
  KA.pintarIconos();

  /* ---------- Enlaces patrocinados (se configuran en assets/patrocinios.js) ----------
     Si el enlace está vacío o no empieza por https://, no se muestra nada. */
  KA.patrocinio = function (clave) {
    const p = (window.KA_PATROCINIOS || {})[clave];
    const enlace = p && String(p.enlace || '').trim();
    if (!enlace || !/^https:\/\/[^\s"'<>]+$/i.test(enlace) || !p.titulo) return '';
    return `<aside class="patrocinio no-print" aria-label="Contenido patrocinado">
      <span class="patrocinio-ico">${KA.svg(p.icono) || KA.svg('carta')}</span>
      <div><p class="patrocinio-etq">Patrocinado${p.empresa ? ' · ' + KA.esc(p.empresa) : ''}</p>
      <p class="patrocinio-tit">${KA.esc(p.titulo)}</p>${p.texto ? `<p class="patrocinio-txt">${KA.esc(p.texto)}</p>` : ''}
      <a class="patrocinio-enlace" href="${KA.esc(enlace)}" target="_blank" rel="sponsored noopener">Ver el servicio${KA.svg('externo', 16)}</a></div>
    </aside>`;
  };
  KA.pintarPatrocinios = (raiz) => (raiz || document).querySelectorAll('[data-patrocinio]').forEach((el) => { el.innerHTML = KA.patrocinio(el.dataset.patrocinio); });

  /* ---------- Cabecera y pie comunes ---------- */
  const MENU = [
    ['caseros/', 'Propietarios'],
    ['inquilinos/', 'Inquilinos'],
    ['mi-alquiler/', 'Mi alquiler'],
    ['que-hacer/', '¿Un problema?'],
    ['guia/', 'Guía legal']
  ];
  const PIE = [
    ['Para inquilinos', [['inquilinos/', 'Todo para inquilinos'], ['antes-de-firmar/', 'Revisar un contrato'], ['coste-alquiler/', 'Cuánto cuesta alquilar'], ['fianza/', 'Fianza y garantías'], ['subida-alquiler/?rol=inquilino', '¿Me pueden subir?'], ['documentos-alquiler/', 'Qué documentos te piden'], ['piso-compartido/', 'Piso compartido']]],
    ['Para propietarios', [['caseros/', 'Todo para propietarios'], ['mi-alquiler/', 'Mi alquiler'], ['recibo-alquiler/', 'Recibos'], ['rentabilidad-alquiler/', 'Rentabilidad'], ['generador-contrato/', 'Borrador de contrato'], ['plantillas/', 'Plantillas para imprimir'], ['alquiler-vacacional/', 'Vacacional e IVA']]],
    ['Información', [['guia/', 'Guía legal 2026'], ['indices/', 'IPC e IRAV hoy'], ['como-calculamos/', 'Cómo calculamos'], ['aviso-legal/', 'Aviso legal'], ['condiciones/', 'Condiciones de uso'], ['privacidad/', 'Privacidad'], ['privacidad/#borrar', 'Borrar mis datos']]]
  ];
  function pintarCabecera() {
    const cab = document.getElementById('cabecera');
    if (!cab) return;
    const normal = (p) => p.replace(/index\.html$/, '');
    const actual = normal(location.pathname);
    const items = MENU.map(([href, txt]) => {
      const url = KA.RAIZ + href;
      let activo = false;
      try { activo = normal(new URL(url || './', location.href).pathname) === actual; } catch (e) { /* nada */ }
      return `<li><a href="${url || './'}"${activo ? ' aria-current="page"' : ''}>${txt}</a></li>`;
    }).join('');
    cab.outerHTML = `<header class="cabecera no-print"><div class="contenedor">
      <a class="logo" href="${KA.RAIZ}"><span class="logo-icono" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg></span>Kit del Alquiler</a>
      <button class="menu-boton" type="button" aria-expanded="false" aria-controls="menu-principal">Menú</button>
      <nav aria-label="Principal"><ul class="menu" id="menu-principal">${items}</ul></nav>
    </div></header>`;
    const b = document.querySelector('.menu-boton');
    b.addEventListener('click', () => { const m = document.getElementById('menu-principal'); m.classList.toggle('abierto'); b.setAttribute('aria-expanded', m.classList.contains('abierto')); });
  }
  function pintarPie() {
    const pie = document.getElementById('pie');
    if (!pie) return;
    const ui = KA.ultimo('irav');
    pie.outerHTML = `<div class="contenedor no-print"><aside class="nota-legal" aria-label="Aviso legal"><b>Información orientativa.</b> Kit del Alquiler ofrece información general sobre el alquiler en España (normativa estatal revisada el ${KA.REVISION_LEGAL}). No es un despacho de abogados ni presta asesoramiento jurídico, fiscal ni financiero. Antes de firmar, pagar o reclamar, revisa tu caso con un profesional. <a href="${KA.RAIZ}condiciones/">Condiciones de uso</a> · <a href="${KA.RAIZ}aviso-legal/">Aviso legal</a></aside></div>
    <footer class="pie no-print"><div class="contenedor">
      <div><b style="color:#fff">Kit del Alquiler</b><br>Herramientas gratuitas para propietarios e inquilinos en España.<br>
      Normativa revisada el ${KA.REVISION_LEGAL}. Índices del INE actualizados el ${KA.esc(I.actualizado || '—')}${ui ? ` (último IRAV: ${KA.mesTexto(ui.ym)})` : ''}.<br>
      <small>Información general, no es asesoramiento jurídico. Ante dudas, consulta con un profesional.</small></div>
      ${PIE.map(([t, l]) => `<div><b style="color:#fff">${t}</b><br>${l.map(([h, x]) => `<a href="${KA.RAIZ}${h}">${x}</a>`).join('<br>')}</div>`).join('')}
    </div></footer>`;
  }
  KA.pintarIndicesVivos = function () {
    document.querySelectorAll('[data-indice]').forEach((el) => {
      const u = KA.ultimo(el.dataset.indice);
      if (!u) return;
      if (el.dataset.formato === 'mes') el.textContent = KA.mesTexto(u.ym);
      else el.textContent = KA.pct(u.v, el.dataset.indice === 'ipc' ? 1 : 2);
    });
  };
  document.addEventListener('DOMContentLoaded', () => { pintarCabecera(); pintarPie(); KA.pintarIndicesVivos(); KA.pintarIconos(); KA.pintarPatrocinios(); });
})();
