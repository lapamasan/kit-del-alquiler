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
    const ok = (m, ley) => out.push({ t: 'ok', m, ley });
    const mal = (m, ley) => out.push({ t: 'mal', m, ley });
    const ojo = (m, ley) => out.push({ t: 'ojo', m, ley });
    const R = d.renta;
    if (R > 0 && Number.isFinite(d.fianza)) {
      const legal = d.tipo === 'otro' ? 2 * R : R;
      if (Math.abs(d.fianza - legal) < 0.01) ok(`Fianza de ${KA.eur(d.fianza)}: correcta (${d.tipo === 'otro' ? 'dos mensualidades' : 'una mensualidad'}).`, 'art. 36.1 LAU');
      else if (d.fianza > legal) mal(`La fianza legal es ${d.tipo === 'otro' ? 'de dos mensualidades' : 'de una mensualidad'} (${KA.eur(legal)}). Te piden ${KA.eur(d.fianza)}: lo que exceda solo puede ser «garantía adicional», con sus propios límites.`, 'art. 36.1 y 36.5 LAU');
      else ojo(`La fianza (${KA.eur(d.fianza)}) es menor de la obligatoria (${KA.eur(legal)}). La ley obliga a exigirla y prestarla en esa cuantía.`, 'art. 36.1 LAU');
    }
    if (R > 0 && Number.isFinite(d.garantia) && d.garantia > 0) {
      let max = null;
      if (d.tipo === 'temporal') max = R;
      else if (d.tipo === 'habitual' && (d.duracionAnios || 0) <= (d.juridica ? 7 : 5)) max = 2 * R;
      if (max != null) {
        if (d.garantia > max + 0.01) mal(`Garantía adicional de ${KA.eur(d.garantia)}: supera el máximo legal de ${KA.eur(max)} (${d.tipo === 'temporal' ? 'una mensualidad en temporales' : 'dos mensualidades'}).`, 'art. 36.5 LAU');
        else ok(`Garantía adicional de ${KA.eur(d.garantia)}: dentro del máximo (${KA.eur(max)}).`, 'art. 36.5 LAU');
      } else ojo('En contratos de más de 5 años (7 si el casero es empresa) la ley no fija un máximo para la garantía adicional.', 'art. 36.5 LAU');
    }
    if (d.seguroImpagoObligatorio) mal('No se puede obligar al inquilino a contratar un seguro de impago ni coberturas parecidas.', 'art. 36.5 LAU');
    if (d.honorariosAgencia) mal('Los gastos de agencia y de formalización del contrato no se pueden repercutir al inquilino de ninguna forma.', 'art. 20.2 LAU');
    if (d.ibiInquilino) mal('Los impuestos de la vivienda (como el IBI) no se pueden imponer al inquilino, salvo que él sea el obligado tributario.', 'art. 20.1 LAU');
    if (Number.isFinite(d.adelantoMeses) && d.adelantoMeses > 1) mal(`Te piden ${d.adelantoMeses} meses por adelantado: el casero no puede exigir el pago anticipado de más de una mensualidad.`, 'art. 17.2 LAU');
    if (d.efectivo) ojo('El pago debe hacerse por medios electrónicos. Solo se admite en metálico si una de las partes no tiene cuenta o medios electrónicos y lo pide.', 'art. 17.3 LAU');
    if (d.penalizacionDesistimiento) mal('Desde el RDL 29/2026, irse del piso (desistir) respetando los plazos no genera indemnización para el casero: esa cláusula no se puede aplicar.', 'art. 11.3 LAU');
    return out;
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
        cuerpo = `<div class="botones-grandes">${p.opciones.map((o) => `<button type="button" class="opcion-grande${resp[p.id] === o.v ? ' elegida' : ''}" data-v="${KA.esc(o.v)}"><span class="opcion-icono" aria-hidden="true">${o.icono || ''}</span><span>${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>`).join('')}</div>`;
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

  KA.imprimir = (html, titulo) => {
    let zona = document.getElementById('zona-impresion');
    if (!zona) { zona = document.createElement('div'); zona.id = 'zona-impresion'; zona.className = 'print-only'; document.body.appendChild(zona); }
    zona.innerHTML = html;
    const t = document.title; if (titulo) document.title = titulo;
    window.print();
    setTimeout(() => { document.title = t; }, 500);
  };

  /* ---------- Cabecera y pie comunes ---------- */
  const MENU = [
    ['caseros/', 'Propietarios'],
    ['inquilinos/', 'Inquilinos'],
    ['mi-alquiler/', 'Mi alquiler'],
    ['que-hacer/', '¿Un problema?'],
    ['guia/', 'Guía legal']
  ];
  const PIE = [
    ['Para inquilinos', [['inquilinos/', 'Todo para inquilinos'], ['antes-de-firmar/', 'Revisar un contrato'], ['coste-alquiler/', 'Cuánto cuesta alquilar'], ['fianza/', 'Fianza y garantías'], ['subida-alquiler/?rol=inquilino', '¿Me pueden subir?']]],
    ['Para propietarios', [['caseros/', 'Todo para propietarios'], ['mi-alquiler/', 'Mi alquiler'], ['recibo-alquiler/', 'Recibos'], ['rentabilidad-alquiler/', 'Rentabilidad'], ['generador-contrato/', 'Borrador de contrato']]],
    ['Información', [['guia/', 'Guía legal 2026'], ['indices/', 'IPC e IRAV hoy'], ['como-calculamos/', 'Cómo calculamos'], ['aviso-legal/', 'Aviso legal'], ['privacidad/', 'Privacidad']]]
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
    pie.outerHTML = `<footer class="pie no-print"><div class="contenedor">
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
  document.addEventListener('DOMContentLoaded', () => { pintarCabecera(); pintarPie(); KA.pintarIndicesVivos(); });
})();
