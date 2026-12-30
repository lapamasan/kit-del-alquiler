/* Kit del Alquiler — detector informativo de cláusulas en contratos de alquiler.
   Funciona solo con reglas en el navegador (sin IA ni servidores). No es una revisión jurídica. */
(function () {
  'use strict';
  const KA = window.KA;
  const MESES = KA.MESES;
  const NUM_PAL = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, veinticuatro: 24, treinta: 30, 'treinta y seis': 36 };
  const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const aNum = (s) => { if (s == null) return NaN; s = String(s).toLowerCase().trim(); if (NUM_PAL[s] != null) return NUM_PAL[s]; return KA.leerNumero(s); };

  /** Divide el texto en frases (aprox.) conservando el original para mostrar fragmentos. */
  function frases(texto) {
    return texto.replace(/\r/g, '').split(/(?<=[.;:])\s+|\n{2,}/).map((x) => x.trim()).filter((x) => x.length > 3);
  }
  const corto = (s, n = 220) => (s.length > n ? s.slice(0, n).trim() + '…' : s);

  KA.analizarContrato = function (texto) {
    const R = { campos: {}, alertas: [], fechas: [], dinero: [], faltan: [], preguntas: [], normativa: KA.REVISION_LEGAL };
    if (!texto || texto.trim().length < 40) return R;
    const F = frases(texto);
    const FN = F.map((f) => sinAcentos(f.toLowerCase()));
    const T = sinAcentos(texto.toLowerCase());
    const buscar = (re) => { for (let i = 0; i < FN.length; i++) if (re.test(FN[i])) return { i, f: F[i], fn: FN[i] }; return null; };
    const todas = (re) => FN.map((fn, i) => (re.test(fn) ? { i, f: F[i], fn } : null)).filter(Boolean);
    const alerta = (t, m, ley, frag, f) => R.alertas.push({ t, m, ley: ley || '', fragmento: frag ? corto(frag) : '', f });
    const IMPORTE = /(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:€|eur\b|euros)/;
    const MENS = /\b(\d+|una|un|dos|tres|cuatro|cinco|seis)\s*(mensualidad|mensualidades|meses)\b/;
    // Devuelve la primera frase que contiene el patrón Y un importe (o «N mensualidades»), mirando también la frase siguiente.
    const buscarCantidad = (re, renta) => {
      for (const x of todas(re)) {
        const sig = FN[x.i + 1] || '';
        for (const fn of [x.fn, sig]) {
          const m = fn.match(IMPORTE); if (m) return { v: aNum(m[1]), f: x.f };
          const mm = fn.match(MENS); if (mm && renta) return { v: aNum(mm[1]) * renta, f: x.f };
        }
      }
      return null;
    };

    // --- Fecha de firma ---
    const mf = T.match(new RegExp(`a\\s+(\\d{1,2})\\s+de\\s+(${MESES.join('|')})\\s+(?:de|del)\\s+(\\d{4})`));
    let firma = null;
    if (mf) firma = new Date(+mf[3], MESES.indexOf(mf[2]), +mf[1]);
    else { const md = T.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); if (md) firma = new Date(+md[3], +md[2] - 1, +md[1]); }
    if (firma && !isNaN(firma)) { R.campos.firma = KA.isoFecha(firma); R.fechas.push({ q: 'Fecha del contrato', v: KA.fechaTexto(firma) }); }
    else R.faltan.push('La fecha de firma del contrato');

    // --- Tipo de contrato ---
    if (/\b(temporada|temporal|vivienda temporal)\b/.test(T) && !/vivienda habitual y permanente/.test(T)) {
      R.campos.tipo = 'temporal';
      alerta('ojo', 'Parece un contrato <b>temporal o de temporada</b>. Desde el RDL 29/2026 tiene que existir una causa justificada y acreditable (estudios, trabajo temporal…) y, en general, no puede pasar de 12 meses. Si no hay causa real, se considera vivienda habitual.', 'arts. 2.3 y 9 bis LAU', (buscar(/temporada|temporal/) || {}).f, 'temporal');
    } else if (/(uso distinto|local de negocio|actividad (comercial|profesional|empresarial))/.test(T)) {
      R.campos.tipo = 'otro';
      alerta('ojo', 'Parece un contrato de <b>uso distinto de vivienda</b> (local, oficina…). Tiene reglas distintas: se rige sobre todo por lo pactado.', 'art. 3 LAU', '', 'usoDistinto');
    } else if (/habitacion/.test(T)) {
      R.campos.tipo = 'habitacion';
      alerta('info', 'Parece un alquiler de <b>habitación</b>. Desde el RDL 29/2026 se aplica la LAU de vivienda, y la suma de las rentas de todas las habitaciones no puede superar la renta del piso entero.', 'arts. 2.1 y 17.9 LAU', '', 'habitacion');
    } else R.campos.tipo = 'habitual';

    // --- Arrendador persona jurídica ---
    if (/\b(s\.?\s?l\.?u?\.?|s\.?\s?a\.?|sociedad (limitada|anonima)|cif)\b/.test(T.slice(0, 2500))) { R.campos.juridica = true; alerta('info', 'El casero parece una <b>empresa</b>: la duración mínima garantizada es de 7 años (no 5).', 'art. 9.1 LAU', '', 'empresa'); }

    // --- Renta ---
    const fr = buscarCantidad(/(renta|precio)[^.]{0,160}(mensual|al mes|cada mes|mensualmente)/) || buscarCantidad(/\brenta\b/);
    if (fr && fr.v > 0) { R.campos.renta = fr.v; R.dinero.push({ q: 'Renta mensual', v: KA.eur(R.campos.renta) }); }
    if (!R.campos.renta) R.faltan.push('La renta mensual (importe claro)');

    // --- Duración ---
    const fdur = buscar(/(duracion|plazo|vigencia)[^.]{0,120}(ano|anos|mes|meses)/);
    if (fdur) {
      const m = fdur.fn.match(/\b(\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b\s*(?:\(\s*\d+\s*\)\s*)?(ano|anos|mes|meses)\b/);
      if (m) { const n = aNum(m[1]); const meses = /ano/.test(m[2]) ? n * 12 : n; if (meses > 0 && meses < 600) { R.campos.duracionMeses = meses; R.fechas.push({ q: 'Duración pactada', v: meses % 12 === 0 ? `${meses / 12} año(s)` : `${meses} meses` }); } }
    }
    if (!R.campos.duracionMeses) R.faltan.push('La duración del contrato');
    else if (R.campos.tipo === 'habitual' && R.campos.duracionMeses < (R.campos.juridica ? 84 : 60)) alerta('info', `La duración pactada es menor de ${R.campos.juridica ? 7 : 5} años, pero el inquilino puede seguir año a año hasta llegar a ${R.campos.juridica ? 7 : 5} (prórroga obligatoria).`, 'art. 9.1 LAU', '', 'duracion');

    // --- Actualización de la renta ---
    const fact = buscar(/(actualiz|revis)[^.]{0,120}(renta|precio|alquiler)|(renta|precio)[^.]{0,120}(actualiz|revis)/)
      || buscar(/(se actualizara|sera actualizad|se revisara|sera revisad|actualizacion anual)[^.]{0,120}(\bipc\b|\birav\b|indice|%|por ciento|anual)/);
    if (/\birav\b|indice de referencia para la actualizacion/.test(T)) R.campos.clausula = 'irav';
    else if (/\bipc\b|indice (general )?(nacional )?de precios (al|de) consumo/.test(T) && fact) R.campos.clausula = 'ipc';
    else if (fact) {
      const mp = fact.fn.match(/(\d+(?:[.,]\d+)?)\s*(%|por ciento)/);
      if (mp) { R.campos.clausula = 'fijo'; R.campos.fijo = aNum(mp[1]); } else R.campos.clausula = 'generica';
    } else R.campos.clausula = 'ninguna';
    const txtCl = { irav: 'con el IRAV', ipc: 'con el IPC', fijo: `con un ${R.campos.fijo} % fijo`, generica: 'sin decir con qué índice (se aplica el IRAV)', ninguna: 'no aparece: sin cláusula, la renta no se puede subir' }[R.campos.clausula];
    R.dinero.push({ q: 'Actualización anual', v: txtCl });
    if (R.campos.clausula === 'ipc' || R.campos.clausula === 'fijo') alerta('info', 'La actualización nunca puede superar el IRAV, aunque el contrato diga IPC o un % fijo. Y para anualidades entre el 8/10/2026 y el 31/12/2027, sin nuevo pacto, el máximo es un 2 %.', 'art. 18.1 LAU y DF 6.ª RDL 29/2026', fact && fact.f, 'actualizacion');
    if (/(precio|renta) de mercado|revision a mercado/.test(T)) alerta('ojo', 'Hay una referencia a «precio de mercado» en la renta. Durante el contrato la renta solo se puede actualizar en los términos del art. 18 LAU, con el IRAV como límite.', 'art. 18 LAU', (buscar(/de mercado/) || {}).f, 'mercado');

    // --- Fianza y garantías ---
    const ffz = buscarCantidad(/fianza/, R.campos.renta);
    if (ffz) { R.campos.fianza = ffz.v; R.dinero.push({ q: 'Fianza', v: KA.eur(R.campos.fianza) }); }
    else if (!/fianza/.test(T)) R.faltan.push('La fianza (debe ser 1 mensualidad en vivienda)');
    const fgar = buscarCantidad(/(garantia adicional|\baval\b|deposito adicional|garantia complementaria)/, R.campos.renta);
    if (fgar) { R.campos.garantia = fgar.v; R.dinero.push({ q: 'Garantía adicional', v: KA.eur(R.campos.garantia) }); }
    if (R.campos.renta) {
      const chk = KA.comprobarCondiciones({ tipo: R.campos.tipo === 'habitacion' ? 'habitual' : R.campos.tipo, renta: R.campos.renta, fianza: R.campos.fianza, garantia: R.campos.garantia, duracionAnios: (R.campos.duracionMeses || 12) / 12, juridica: !!R.campos.juridica });
      chk.filter((c) => c.t !== 'ok').forEach((c) => alerta(c.t, c.m, c.ley, c.t === 'mal' ? (fgar || ffz || {}).f : '', c.f));
    }

    // --- Cláusulas que conviene revisar ---
    todas(/seguro (de )?(impago|rentas|de alquiler|de caucion)/).forEach((x) => { if (/arrendatari|inquilin/.test(x.fn) && /(contrat|suscrib|abon|pag|cuenta|cargo)/.test(x.fn)) alerta('mal', 'Obliga al inquilino a contratar o pagar un <b>seguro de impago</b>. Desde el RDL 29/2026 eso no se puede exigir.', 'art. 36.5 LAU', x.f, 'seguroImpago'); });
    todas(/(honorarios|comision|gastos de (gestion|formalizacion|agencia|intermediacion)|agencia inmobiliaria)/).forEach((x) => { if (/arrendatari|inquilin/.test(x.fn) && /(cargo|abon|pag|cuenta|asum)/.test(x.fn)) alerta('mal', 'Hace pagar al inquilino <b>gastos de agencia o de formalización</b>. No se pueden repercutir de ninguna forma.', 'art. 20.2 LAU', x.f, 'agencia'); });
    todas(/\bibi\b|impuesto (sobre|de) (los )?bienes inmuebles|tasa de basuras/).forEach((x) => { if (/arrendatari|inquilin/.test(x.fn) && /(cargo|abon|pag|cuenta|asum|repercut)/.test(x.fn)) alerta('mal', 'Pone a cargo del inquilino <b>impuestos de la vivienda</b> (IBI u otros). Desde el RDL 29/2026 no se pueden imponer al inquilino, salvo que él sea el obligado tributario.', 'art. 20.1 LAU', x.f, 'ibi'); });
    todas(/desist|abandon|resolver anticipadamente|antes de (la )?finaliza/).forEach((x) => { if (/(indemniz|penaliz|perder|perdera|abonar|pagar)/.test(x.fn)) alerta('mal', 'Prevé una <b>penalización por irse antes de tiempo</b>. Desde el RDL 29/2026, si el inquilino avisa con 30 días (10 en temporales) tras los primeros 6 meses (1 mes en temporales), no hay indemnización.', 'art. 11 LAU', x.f, 'desistimiento'); });
    todas(/(\d+|dos|tres|cuatro|cinco|seis)\s*(meses|mensualidades)[^.]{0,40}(por )?(adelantad|anticipad)/).forEach((x) => alerta('mal', 'Exige <b>varios meses por adelantado</b>. El casero no puede exigir el pago anticipado de más de una mensualidad.', 'art. 17.2 LAU', x.f, 'adelanto'));
    todas(/en (efectivo|metalico)/).forEach((x) => alerta('ojo', 'Habla de pago <b>en efectivo</b>. Por regla general el pago debe ser electrónico; en efectivo solo si una parte no tiene cuenta y lo pide.', 'art. 17.3 LAU', x.f, 'efectivo'));
    todas(/renuncia/).forEach((x) => { if (/(prorroga|tanteo|retracto|derecho|fianza|desistimiento)/.test(x.fn)) alerta('ojo', 'Hay una <b>renuncia a derechos</b> del inquilino. En vivienda, los pactos que empeoran lo que da la ley al inquilino son nulos, salvo excepciones (por ejemplo, la renuncia al tanteo y retracto en contratos de más de 5 años).', 'arts. 6 y 25.8 LAU', x.f, 'renuncia'); });
    todas(/empadron/).forEach((x) => { if (/(prohib|no podra|impedi|no se permit)/.test(x.fn)) alerta('mal', 'Prohíbe <b>empadronarse</b>. Empadronarse donde vives es una obligación legal; el casero no puede impedirlo.', 'art. 15 Ley 7/1985', x.f, 'empadronamiento'); });
    todas(/(mascota|animal(es)? de compania|perro|gato)/).forEach((x) => alerta('info', 'Hay una cláusula sobre <b>mascotas</b>. Es válido pactar que no se permiten; si quieres tener una, pide autorización por escrito.', '', x.f, 'mascotas'));
    todas(/subarrend|ceder el contrato|cesion del contrato/).forEach((x) => alerta('info', 'Subarrendar o ceder el contrato requiere el <b>consentimiento escrito</b> del casero.', 'art. 8 LAU', x.f, 'subarriendo'));
    const fcom = buscar(/(gastos de comunidad|gastos generales|cuota de comunidad)/);
    if (fcom && /(arrendatari|inquilin)/.test(fcom.fn) && !IMPORTE.test(fcom.fn)) alerta('ojo', 'Los <b>gastos de comunidad</b> van a cargo del inquilino, pero no se ve el importe anual. Para que el pacto valga, debe constar por escrito el importe anual.', 'art. 20.1 LAU', fcom.f, 'comunidad');
    if (!/(inventario|estado de conservacion|reportaje fotografico|fotografias)/.test(T)) R.faltan.push('Un inventario o fotos del estado de la vivienda (muy recomendable)');
    if (!/certificado (de )?eficiencia energetica|calificacion energetica/.test(T)) R.faltan.push('La mención al certificado de eficiencia energética (es obligatorio entregarlo)');
    if (!/\b(dni|nie|nif|pasaporte)\b/.test(T)) R.faltan.push('Los DNI/NIE de casero e inquilino');
    if (!/referencia catastral/.test(T)) R.faltan.push('La referencia catastral de la vivienda');

    // --- Preguntas antes de firmar ---
    R.preguntas = [
      '¿Me puedes enseñar la nota simple del Registro de la Propiedad? (para comprobar que eres el dueño)',
      '¿Quién paga la comunidad, el agua, la luz, el gas e internet, y cuánto al año?',
      '¿Hacemos un inventario con fotos el día de la entrega de llaves?',
      '¿Dónde depositarás la fianza y cómo y cuándo me la devolverás?',
      '¿Me entregas el certificado de eficiencia energética y las instrucciones de la caldera y los electrodomésticos?'
    ];
    if (!R.campos.clausula || R.campos.clausula === 'ninguna') R.preguntas.push('¿Se va a actualizar la renta cada año? ¿Con qué índice?');
    if (R.campos.tipo === 'temporal') R.preguntas.push('¿Cuál es la causa de la temporalidad y cómo se acredita?');
    R.alertas.sort((a, b) => ({ mal: 0, ojo: 1, info: 2 }[a.t] - { mal: 0, ojo: 1, info: 2 }[b.t]));
    return R;
  };

  /** Extrae el texto de un PDF con pdf.js (se carga solo cuando hace falta). El archivo no sale del navegador. */
  KA.textoDePDF = async function (archivo) {
    const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: await archivo.arrayBuffer() }).promise;
    let texto = '';
    for (let p = 1; p <= doc.numPages; p++) {
      const pag = await doc.getPage(p);
      const c = await pag.getTextContent();
      texto += c.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n\n';
    }
    return texto;
  };

  /** Pinta el informe del analizador en un contenedor. */
  KA.pintarInforme = function (cont, R) {
    const n = { mal: 0, ojo: 0 };
    R.alertas.forEach((a) => { if (n[a.t] != null) n[a.t]++; });
    const color = n.mal ? 'rojo' : n.ojo || R.faltan.length > 2 ? 'ambar' : 'verde';
    const titulo = { rojo: 'Hay cláusulas que pueden ser un problema', ambar: 'Hay cosas que conviene revisar', verde: 'No hemos detectado problemas' }[color];
    const icono = { rojo: '!', ambar: '?', verde: '✓' }[color];
    const etiqueta = { mal: '<span class="chip rojo">Posible problema</span>', ojo: '<span class="chip ambar">Revisar</span>', info: '<span class="chip gris">Para saber</span>' };
    cont.innerHTML = `
      <div class="semaforo ${color}"><span class="luz">${icono}</span><div>${titulo}<small>${n.mal} posibles problemas · ${n.ojo} cosas a revisar · ${R.faltan.length} datos que no aparecen</small></div></div>
      ${R.dinero.length || R.fechas.length ? `<h3>Lo que hemos entendido</h3><table><tbody>${R.fechas.concat(R.dinero).map((x) => `<tr><th style="width:40%">${KA.esc(x.q)}</th><td>${x.v}</td></tr>`).join('')}</tbody></table>` : ''}
      ${R.alertas.length ? `<h3>Cláusulas detectadas</h3><ul class="lista-check">${R.alertas.map((a) => `<li><span class="luz-mini ${a.t === 'info' ? 'ok' : a.t}"></span><div>${etiqueta[a.t]} ${a.m}${a.ley ? ` <span class="etiqueta-ley">${KA.esc(a.ley)}</span>` : ''}${a.fragmento ? `<div class="fuente" style="margin-top:4px">«${KA.esc(a.fragmento)}»</div>` : ''}${KA.explicacion(a.f)}</div></li>`).join('')}</ul>` : ''}
      ${R.faltan.length ? `<h3>Datos que no aparecen</h3><ul class="explica">${R.faltan.map((x) => `<li>${KA.esc(x)}</li>`).join('')}</ul>` : ''}
      <h3>Preguntas que conviene hacer</h3><ul class="explica">${R.preguntas.map((x) => `<li>${KA.esc(x)}</li>`).join('')}</ul>
      <p class="fuente">Detector informativo basado en reglas, con la normativa revisada el ${KA.esc(R.normativa)}. Puede equivocarse o no ver cláusulas redactadas de otra forma. No sustituye la revisión de un profesional. Diferencia entre una cláusula <b>ilegal o nula</b> y una simplemente <b>desfavorable</b>: esta segunda es válida si la aceptas.</p>
      ${cont.id ? `<div class="botones">${KA.botonImprimir('#' + cont.id, 'Revisión del contrato')}</div>` : ''}`;
  };
})();
