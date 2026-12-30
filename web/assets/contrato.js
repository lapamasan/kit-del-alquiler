/* Generador de borrador de contrato de arrendamiento (LAU tras el RDL 29/2026).
   Redacción revisada con el texto consolidado de la LAU en el BOE (BOE-A-1994-26003). */
(function () {
  'use strict';
  const KA = window.KA;
  const f = document.getElementById('f-contrato');
  const vista = document.getElementById('vista');
  const avisos = document.getElementById('avisos-contrato');
  const e = KA.esc;
  const hueco = (v, t) => (v && String(v).trim() ? e(v) : `<mark>[${t}]</mark>`);
  const n = (v) => KA.leerNumero(v);
  const ORD = ['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA', 'UNDÉCIMA', 'DUODÉCIMA', 'DECIMOTERCERA', 'DECIMOCUARTA', 'DECIMOQUINTA', 'DECIMOSEXTA', 'DECIMOSÉPTIMA', 'DECIMOCTAVA', 'DECIMONOVENA', 'VIGÉSIMA', 'VIGESIMOPRIMERA', 'VIGESIMOSEGUNDA', 'VIGESIMOTERCERA', 'VIGESIMOCUARTA'];
  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  /** Lista de inquilinos escritos en el formulario (el primero y los «Inquilino 2…6» que tengan nombre o DNI). */
  const inquilinos = (d) => {
    const l = [{ nombre: d.inquilinoNombre, dni: d.inquilinoDni }];
    for (let i = 2; i <= 6; i++) if ((d['inquilinoNombre' + i] || '').trim() || (d['inquilinoDni' + i] || '').trim()) l.push({ nombre: d['inquilinoNombre' + i], dni: d['inquilinoDni' + i] });
    return l;
  };

  const eurTxtG = (x) => (Number.isFinite(x) && x > 0 ? `${KA.eur(x)} (${KA.eurosEnLetras(x)})` : '<mark>[importe]</mark>');
  const letrasG = (x) => `${KA.enLetras(x)} (${x})`;
  const firmaCaja = (t) => `<div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">${t}</div>`;
  const textoArrendador = (d) => (d.juridica
    ? `<b>${hueco(d.caseroNombre, 'razón social del arrendador')}</b>, con NIF ${hueco(d.caseroDni, 'NIF')} y domicilio social en ${hueco(d.caseroDomicilio, 'domicilio social')}, representada en este acto por D./D.ª ${hueco(d.caseroRepresentante, 'nombre y cargo del representante')}, con facultades suficientes para otorgar este contrato`
    : `D./D.ª <b>${hueco(d.caseroNombre, 'nombre del arrendador')}</b>, mayor de edad, con DNI/NIE ${hueco(d.caseroDni, 'DNI/NIE')} y domicilio en ${hueco(d.caseroDomicilio, 'domicilio')}, que interviene en su propio nombre y derecho`);

  /* ---------- Alquiler vacacional (vivienda de uso turístico, art. 5.e LAU) ---------- */
  function datosVac(d) {
    const ent = KA.parseFecha(d.llegada), sal = KA.parseFecha(d.salidaVac);
    const noches = ent && sal ? Math.max(0, KA.diasEntre(ent, sal)) : 0;
    const pn = n(d.precioNoche) || 0, limp = n(d.limpiezaVac) || 0, tasa = n(d.tasaVac) || 0;
    const tipoIva = d.ivaVac === '10' ? 10 : d.ivaVac === '0' ? 0 : (d.serviciosHotel || noches === 0 || noches <= 30 ? 10 : 0);
    const base = KA.redondear(pn * noches + limp, 2), cuota = KA.redondear(base * tipoIva / 100, 2), total = KA.redondear(base + cuota + tasa, 2);
    const senal = Math.min(n(d.senal) || 0, total || Infinity);
    return { ent, sal, noches, pn, limp, tasa, tipoIva, base, cuota, total, senal, resto: Math.max(0, KA.redondear(total - senal, 2)),
      deposito: n(d.depositoVac) || 0, devol: Math.max(1, parseInt(d.devolucionDias, 10) || 7), cancel: Math.max(0, parseInt(d.cancelDias, 10) || 0), max: parseInt(d.maxHuespedes, 10) || 0 };
  }
  function contratoVacacional(d) {
    const v = datosVac(d), inqs = inquilinos(d), varios = inqs.length > 1;
    const c = [];
    const cl = (tit, txt) => c.push(`<h4 style="margin:16px 0 4px;color:#111">${ORD[c.length]}. ${tit}</h4>${txt}`);
    const fLleg = v.ent ? KA.fechaTexto(v.ent) : '<mark>[día de llegada]</mark>';
    const fSal = v.sal ? KA.fechaTexto(v.sal) : '<mark>[día de salida]</mark>';
    const nochesTxt = v.noches ? `${letrasG(v.noches)} ${v.noches === 1 ? 'noche' : 'noches'}` : '<mark>[número de noches]</mark>';
    const anejos = d.anejos && d.anejos.trim() && !/^nada$/i.test(d.anejos.trim()) ? e(d.anejos.trim()) : '';
    const huesped = varios
      ? `<p>De otra parte, como <b>ARRENDATARIOS</b>, las siguientes personas, mayores de edad, que intervienen en su propio nombre y derecho y de forma conjunta y solidaria:</p><ol>${inqs.map((x, i) => `<li>D./D.ª <b>${hueco(x.nombre, 'nombre del huésped ' + (i + 1))}</b>, con documento de identidad o pasaporte n.º ${hueco(x.dni, 'documento')}${i === 0 && d.inquilinoDomicilio ? ` y domicilio en ${e(d.inquilinoDomicilio)}` : ''}.</li>`).join('')}</ol><p>En adelante, todas ellas conjuntamente, «el huésped».</p>`
      : `<p>De otra parte, como <b>ARRENDATARIO</b>, D./D.ª <b>${hueco(d.inquilinoNombre, 'nombre del huésped')}</b>, mayor de edad, con documento de identidad o pasaporte n.º ${hueco(d.inquilinoDni, 'documento')} y domicilio en ${hueco(d.inquilinoDomicilio, 'domicilio del huésped')}, que interviene en su propio nombre y derecho. En adelante, «el huésped».</p>`;
    const ivaTxt = v.tipoIva ? `que incluye el Impuesto sobre el Valor Añadido al tipo del 10 % (arts. 20.Uno.23.º e') y 91.Uno.2.2.º de la Ley 37/1992, del IVA)` : 'operación exenta del Impuesto sobre el Valor Añadido (art. 20.Uno.23.º de la Ley 37/1992, del IVA)';
    const filas = [];
    if (v.pn > 0) filas.push([`Alojamiento: ${v.noches || '<mark>[n]</mark>'} noche(s) × ${KA.eur(v.pn)}`, KA.redondear(v.pn * v.noches, 2)]);
    if (v.limp > 0) filas.push(['Limpieza final', v.limp]);
    const tabla = `<table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:.95em"><tbody>
      ${filas.map(([t, x]) => `<tr><td style="padding:3px 0">${t}</td><td style="text-align:right">${KA.eur(x)}</td></tr>`).join('')}
      <tr><td style="padding:3px 0">Base imponible</td><td style="text-align:right">${KA.eur(v.base)}</td></tr>
      <tr><td style="padding:3px 0">IVA ${v.tipoIva ? '(10 %)' : '(exento)'}</td><td style="text-align:right">${KA.eur(v.cuota)}</td></tr>
      ${v.tasa > 0 ? `<tr><td style="padding:3px 0">Tasa o impuesto turístico</td><td style="text-align:right">${KA.eur(v.tasa)}</td></tr>` : ''}
      <tr><td style="padding:3px 0;border-top:1px solid #999"><b>Total de la estancia</b></td><td style="text-align:right;border-top:1px solid #999"><b>${KA.eur(v.total)}</b></td></tr></tbody></table>`;

    const ex = [];
    ex.push(`Que el arrendador es propietario, o titular de un derecho que le faculta para cederla, de la vivienda situada en <b>${hueco(d.direccion, 'dirección completa')}</b>${d.catastro ? `, con referencia catastral ${e(d.catastro)}` : ''}${n(d.superficie) > 0 ? `, de ${KA.num(n(d.superficie))} m² útiles aproximadamente` : ''}${anejos ? `, con ${anejos}` : ''}, amueblada y equipada en condiciones de uso inmediato (en adelante, «la vivienda»).`);
    ex.push(`Que la vivienda está inscrita como vivienda de uso turístico en el registro de la comunidad autónoma con el número <b>${hueco(d.registroTuristico, 'número de licencia o registro turístico')}</b>, y que el arrendador declara cumplir los requisitos exigidos para ejercer esta actividad, incluida, cuando proceda, la aprobación de la comunidad de propietarios (arts. 7.3 y 17.12 de la Ley de Propiedad Horizontal).`);
    ex.push('Que el huésped desea ocupar la vivienda de forma temporal con fines vacacionales o turísticos, sin que constituya su vivienda habitual ni permanente.');
    ex.push('Que esta cesión de uso está excluida de la Ley de Arrendamientos Urbanos por su art. 5.e) y se rige por la normativa turística de la comunidad autónoma, por lo pactado en este contrato y, supletoriamente, por el Código Civil. Y que, habiendo llegado a un acuerdo, las partes otorgan el presente contrato, que se regirá por las siguientes');

    cl('Objeto', `<p>El arrendador cede al huésped, que acepta, el uso temporal de la totalidad de la vivienda descrita, con el mobiliario, el menaje y el equipamiento que constan en el inventario que se une como anexo, para su uso exclusivamente vacacional o turístico durante la estancia pactada.</p>
      <p>El huésped no podrá destinar la vivienda a residencia habitual, ni a otra actividad distinta, ni celebrar en ella fiestas o eventos.</p>`);
    cl('Duración de la estancia', `<p>La estancia será de <b>${nochesTxt}</b>: el huésped podrá ocupar la vivienda desde el <b>${fLleg}, a partir de las ${hueco(d.horaLlegada, 'hora')}</b>, y deberá dejarla libre el <b>${fSal}, no más tarde de las ${hueco(d.horaSalida, 'hora')}</b>.</p>
      <p>La estancia termina en esa fecha sin necesidad de aviso. Solo podrá ampliarse por acuerdo escrito de las partes y, en ningún caso, superará los treinta y un días (art. 5.e LAU).</p>
      <p>Si el huésped no deja la vivienda a la hora pactada sin acuerdo con el arrendador, pagará el precio de una noche adicional por cada día o fracción de retraso, y responderá además de los perjuicios que cause.</p>`);
    cl('Ocupación', `<p>La vivienda podrá ser ocupada como máximo por <b>${v.max ? letrasG(v.max) : '<mark>[número]</mark>'} ${v.max === 1 ? 'persona' : 'personas'}</b>, incluidos los menores. No podrán pernoctar en ella otras personas distintas de las comunicadas al arrendador.</p>`);
    cl('Precio y forma de pago', `<p>El precio total de la estancia es de <b>${eurTxtG(v.total)}</b>, ${ivaTxt}, con el siguiente desglose:</p>${tabla}
      <p>${v.senal > 0 ? `El huésped pagó al reservar ${eurTxtG(v.senal)} a cuenta del precio. El resto, ${eurTxtG(v.resto)}, se pagará` : 'El precio se pagará'} antes de la llegada mediante transferencia bancaria a la cuenta ${hueco(d.iban, 'IBAN del arrendador')}, o por el medio que acuerden las partes y que deje constancia del pago.</p>
      <p>El arrendador entregará al huésped ${v.tipoIva ? 'la factura correspondiente' : 'el recibo o la factura correspondiente'}.</p>`);
    cl('Cancelación', `<p>Si el huésped cancela la reserva al menos <b>${v.cancel ? letrasG(v.cancel) : '<mark>[número]</mark>'} días</b> antes de la fecha de llegada, el arrendador le devolverá todo lo pagado en un plazo máximo de catorce días.</p>
      <p>Si cancela más tarde o no se presenta, el arrendador podrá quedarse con lo pagado al reservar${v.senal > 0 ? ` (${KA.eur(v.senal)})` : ''} como indemnización pactada, y devolverá el resto.</p>
      <p>Si es el arrendador quien cancela o no puede entregar la vivienda en las condiciones pactadas, devolverá todo lo pagado, sin perjuicio de la indemnización de los daños y perjuicios que procedan.</p>`);
    cl('Depósito de garantía', v.deposito > 0
      ? `<p>El huésped entrega ${eurTxtG(v.deposito)} como depósito para responder de los daños que cause en la vivienda, de los objetos que falten y de los gastos extraordinarios que ocasione el incumplimiento de este contrato. Este depósito no forma parte del precio.</p>
        <p>El arrendador lo devolverá en un plazo máximo de <b>${letrasG(v.devol)} días</b> desde la salida, y solo podrá descontar las cantidades justificadas, explicándolas por escrito. No podrá descontar el desgaste por el uso normal.</p>`
      : '<p>No se exige depósito de garantía.</p>');
    cl('Entrega, estado de la vivienda y llaves', `<p>El arrendador entregará ${d.llaves ? `<b>${e(d.llaves)}</b> juegos de llaves` : 'las llaves'} o el medio de acceso a la vivienda a la llegada del huésped. La vivienda se entrega limpia, en buen estado y con el equipamiento del inventario. El huésped comunicará al arrendador, dentro de las veinticuatro horas siguientes a su llegada, cualquier desperfecto o falta que observe.</p>
      <p>Al salir, el huésped dejará la vivienda en el mismo estado en que la recibió, salvo el desgaste por el uso normal, y devolverá las llaves en la forma acordada.</p>`);
    cl('Servicios incluidos', `<p>El precio incluye los suministros de electricidad, agua, gas o calefacción e internet, que el huésped usará de forma razonable, así como la ropa de cama y las toallas${v.limp > 0 ? '. La limpieza final se cobra como se indica en el desglose del precio' : ' y la limpieza final'}.${d.serviciosHotel ? ' Incluye además la limpieza periódica de la vivienda durante la estancia y el cambio de ropa de cama y toallas, en los días y horas que acuerden las partes.' : ''}</p>`);
    cl('Normas de uso y convivencia', `<p>El huésped y sus acompañantes respetarán el descanso de los vecinos, en especial en el horario de descanso que fijen la normativa municipal y la comunidad de propietarios, y cumplirán las normas de la comunidad. No está permitido celebrar fiestas o eventos, ni fumar en el interior de la vivienda.</p>
      ${{ si: '<p>Se admiten animales de compañía, siempre que no causen molestias ni daños, de los que responderá el huésped.</p>', permiso: '<p>Solo se admiten animales de compañía con autorización previa y por escrito del arrendador.</p>', no: '<p>No se admiten animales de compañía, salvo los perros de asistencia, que se admitirán en todo caso.</p>' }[d.mascotas || 'permiso']}
      ${(d.normasVac || '').trim() ? `<p>Además, el huésped cumplirá estas normas de la casa: ${e(d.normasVac.trim())}</p>` : ''}
      <p>El incumplimiento grave de estas normas, como alojar a más personas de las permitidas, causar molestias graves a los vecinos o realizar actividades ilícitas, permitirá al arrendador resolver el contrato conforme al art. 1124 del Código Civil, con la indemnización de los daños y perjuicios que procedan.</p>`);
    cl('Acceso a la vivienda', `<p>Durante la estancia, el arrendador no entrará en la vivienda sin el consentimiento del huésped${d.serviciosHotel ? ', salvo para prestar los servicios de limpieza en el horario acordado,' : ''} salvo en caso de urgencia, como una avería grave o un riesgo para las personas o la vivienda, y avisará antes siempre que sea posible.</p>`);
    cl('Averías e incidencias', `<p>El huésped comunicará al arrendador cualquier avería o incidencia lo antes posible, y el arrendador la reparará con la mayor rapidez. Si, por una causa que no sea imputable al huésped, la vivienda dejara de poder usarse y no se solucionara en un plazo razonable, el huésped podrá dar por terminado el contrato y recuperar la parte del precio que corresponda a las noches no disfrutadas, sin perjuicio de los demás derechos que le reconozca la ley.</p>`);
    cl('Responsabilidad por daños', `<p>El huésped responderá de los daños que causen en la vivienda, en su equipamiento o en los elementos comunes del edificio él mismo, sus acompañantes o las personas que lo visiten, salvo el desgaste por el uso normal.</p>`);
    cl('Cesión y subarriendo', '<p>El huésped no podrá ceder este contrato ni subarrendar la vivienda, en todo o en parte.</p>');
    cl('Registro de viajeros', `<p>El huésped facilitará al arrendador, antes de su llegada o en el momento de ella, los datos y el documento de identidad de todas las personas que se alojen, que el arrendador está obligado a registrar y comunicar al Ministerio del Interior conforme al Real Decreto 933/2021, de 26 de octubre.</p>`);
    cl('Protección de datos', `<p>El arrendador tratará los datos personales del huésped y de sus acompañantes únicamente para gestionar la reserva y la estancia, emitir la factura o el recibo y cumplir sus obligaciones legales, como el registro de viajeros y las obligaciones tributarias (art. 6.1.b y 6.1.c del Reglamento General de Protección de Datos). Los conservará solo durante el tiempo que exija la ley y no los comunicará a terceros salvo obligación legal. El huésped podrá ejercer sus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad en el domicilio o el correo electrónico del arrendador.</p>`);
    cl('Hojas de reclamaciones e información', '<p>El arrendador pondrá a disposición del huésped las hojas de reclamaciones y la información que exija la normativa turística de la comunidad autónoma.</p>');
    cl('Notificaciones', `<p>Las comunicaciones entre las partes se harán por escrito, por cualquier medio que deje constancia, a estas direcciones:</p>
      <p>Arrendador: ${hueco(d.caseroDomicilio, 'domicilio del arrendador')}; correo electrónico: ${hueco(d.caseroEmail, 'email del arrendador')}.<br>Huésped: ${d.inquilinoDomicilio ? e(d.inquilinoDomicilio) + '; ' : ''}correo electrónico: ${hueco(d.inquilinoEmail, 'email del huésped')}.</p>`);
    cl('Legislación aplicable y jurisdicción', `<p>Este contrato se rige por lo pactado en él, por la normativa turística de la comunidad autónoma en la que se encuentra la vivienda y, supletoriamente, por el Código Civil (arts. 1542 y siguientes). Cuando el huésped actúe como consumidor, se aplicará además la normativa de protección de los consumidores y usuarios.</p>
      <p>Para cualquier controversia serán competentes los juzgados y tribunales que correspondan conforme a la ley.</p>`);

    const ejemplares = varios ? inqs.length + 1 : 2;
    const anexos = ['Inventario del mobiliario, el menaje y el equipamiento de la vivienda.', 'Normas de la casa e instrucciones de uso, si las hay.'];
    if (v.senal > 0) anexos.push('Justificante del pago realizado al reservar.');
    return `<p style="text-align:center"><b style="font-size:1.15rem;color:#111">CONTRATO DE CESIÓN TEMPORAL DE USO DE VIVIENDA DE USO TURÍSTICO</b></p>
      <p style="text-align:right">En ${hueco(d.lugar, 'ciudad')}, a ${KA.fechaTexto(KA.hoy())}.</p>
      <p style="text-align:center"><b>REUNIDOS</b></p>
      <p>De una parte, como <b>ARRENDADOR</b>, ${textoArrendador(d)}. En adelante, «el arrendador».</p>
      ${huesped}
      <p>Las partes se reconocen mutuamente la capacidad legal necesaria para otorgar el presente contrato y, a tal efecto,</p>
      <p style="text-align:center"><b>EXPONEN</b></p>
      ${ex.map((t, i) => `<p><b>${ROM[i]}.</b> ${t}</p>`).join('')}
      <p style="text-align:center"><b>CLÁUSULAS</b></p>${c.join('')}
      <p style="margin-top:18px">Y, en prueba de conformidad, las partes firman el presente contrato por ${ejemplares === 2 ? 'duplicado' : letrasG(ejemplares) + ' ejemplares'}, en el lugar y la fecha indicados en el encabezamiento.</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;margin-top:56px;gap:48px 20px">${firmaCaja('El arrendador' + (d.caseroNombre ? ': ' + e(d.caseroNombre) : ''))}${(varios ? inqs : [{ nombre: d.inquilinoNombre }]).map((x, i) => firmaCaja((varios ? `Huésped ${i + 1}` : 'El huésped') + (x.nombre ? ': ' + e(x.nombre) : ''))).join('')}</div>
      <p style="margin-top:24px;font-size:12px"><b>ANEXOS</b></p><ol style="font-size:12px">${anexos.map((a) => `<li>${a}</li>`).join('')}</ol>
      <p style="margin-top:12px;font-size:12px">Importes: total de la estancia ${eurTxtG(v.total)}${v.senal > 0 ? `; pagado al reservar ${eurTxtG(v.senal)}; pendiente ${eurTxtG(v.resto)}` : ''}${v.deposito > 0 ? `; depósito de garantía ${eurTxtG(v.deposito)}` : ''}.</p>
      <p style="margin-top:18px;font-size:11px;color:#777">Borrador orientativo generado con Kit del Alquiler (normativa estatal revisada el ${KA.REVISION_LEGAL}). No es asesoramiento jurídico: cada comunidad autónoma tiene su propia normativa turística. Revísalo y adáptalo a tu caso con un profesional antes de firmar.</p>`;
  }
  function comprobarVacacional(d) {
    const v = datosVac(d), l = [];
    const mal = (m, f) => l.push(['mal', m, f]), ojo = (m, f) => l.push(['ojo', m, f]), ok = (m, f) => l.push(['ok', m, f]);
    if (!(d.registroTuristico || '').trim()) mal('Falta el número de licencia o registro turístico. Sin él no se puede alquilar a turistas, y tiene que salir también en los anuncios.', 'vacacional');
    if (!v.ent || !v.sal) ojo('Pon el día de llegada y el de salida.');
    else if (v.noches === 0) mal('El día de salida tiene que ser posterior al de llegada.');
    if (v.noches > 31) mal(`Son ${v.noches} noches: una estancia turística no puede pasar de 31 días (art. 5.e LAU). Si es por estudios o trabajo, usa el contrato «De temporada».`, 'temporal');
    if (!(v.pn > 0)) ojo('Escribe el precio por noche.');
    if (v.tipoIva) ok(`Lleva IVA del 10 %${v.cuota > 0 ? ` (${KA.eur(v.cuota)})` : ''}. El contrato ya lo suma. Tendrás que hacer factura y presentar el IVA cada trimestre.`, 'iva');
    else if (v.noches > 0 && v.noches <= 30) ojo('Has elegido «sin IVA» para una estancia de 30 noches o menos. Solo es correcto si es la casa donde vives y no das servicios de hotel.', 'iva');
    else ok('Sin IVA: más de 30 noches y sin servicios de hotel.', 'iva');
    if (!v.max) ojo('Pon el número máximo de huéspedes: lo fija tu licencia y sirve para el registro de viajeros.');
    if (v.deposito > 0) ok('El depósito no es la fianza de un alquiler de vivienda: es lo que pactéis, y hay que devolverlo explicando lo que se descuente.');
    ok('Registro de viajeros: tienes que comunicar los datos de los huéspedes a la Policía o a la Guardia Civil.');
    ok('En un edificio, para empezar a alquilar a turistas hace falta la aprobación de la comunidad de propietarios (desde el 3/4/2025).');
    const color = l.some((x) => x[0] === 'mal') ? 'rojo' : l.some((x) => x[0] === 'ojo') ? 'ambar' : 'verde';
    return `<div class="semaforo ${color}"><span class="luz">${color === 'verde' ? '✓' : '!'}</span><div>${{ verde: 'Todo en orden', ambar: 'Revisa estos puntos', rojo: 'Hay cosas que corregir' }[color]}${v.total > 0 ? `<small>Total de la estancia: ${KA.eur(v.total)}${v.noches ? ` por ${v.noches} ${v.noches === 1 ? 'noche' : 'noches'}` : ''}.</small>` : ''}</div></div>
      <ul class="lista-check">${l.map(([t, m, f]) => `<li><span class="luz-mini ${t}"></span><div>${m}${f ? KA.explicacion(f) : ''}</div></li>`).join('')}</ul>`;
  }

  function contrato(d) {
    if (d.tipo === 'vacacional') return contratoVacacional(d);
    const inqs = inquilinos(d), varios = inqs.length > 1;
    const temporal = d.tipo === 'temporal', hab = d.tipo === 'habitacion';
    const renta = n(d.renta), fianza = Number.isFinite(n(d.fianza)) ? n(d.fianza) : renta, garantia = n(d.garantia) || 0;
    const meses = Math.max(1, Math.round(n(d.duracion) || 12));
    const ini = KA.parseFecha(d.inicio);
    const fin = ini ? KA.sumarDias(KA.sumarMeses(ini, meses), -1) : null;
    const minimo = d.juridica ? 7 : 5;
    const dia = Math.min(Math.max(parseInt(d.dia, 10) || 7, 1), 28);
    const eurTxt = (x) => (Number.isFinite(x) && x > 0 ? `${KA.eur(x)} (${KA.eurosEnLetras(x)})` : '<mark>[importe]</mark>');
    const letras = (x) => `${KA.enLetras(x)} (${x})`;
    const durTxt = meses % 12 === 0 ? (meses === 12 ? 'un (1) año' : `${letras(meses / 12)} años`) : `${letras(meses)} ${meses === 1 ? 'mes' : 'meses'}`;
    const fIni = ini ? KA.fechaTexto(ini) : '<mark>[fecha de inicio]</mark>';
    const fFin = fin ? KA.fechaTexto(fin) : '<mark>[fecha de fin]</mark>';
    const cosa = hab ? 'la habitación' : 'la vivienda';
    const prorr = ini && ini.getDate() > 1 && renta > 0 ? KA.prorrateo(renta, ini.getFullYear(), ini.getMonth(), ini, null, 'real') : null;
    const primerPago = prorr ? prorr.importe : renta;
    const anejos = d.anejos && d.anejos.trim() && !/^nada$/i.test(d.anejos.trim()) ? e(d.anejos.trim()) : '';
    const c = [];
    const cl = (tit, txt) => c.push(`<h4 style="margin:16px 0 4px;color:#111">${ORD[c.length]}. ${tit}</h4>${txt}`);

    /* ---------- Comparecientes ---------- */
    const arrendador = d.juridica
      ? `<b>${hueco(d.caseroNombre, 'razón social del arrendador')}</b>, con NIF ${hueco(d.caseroDni, 'NIF')} y domicilio social en ${hueco(d.caseroDomicilio, 'domicilio social')}, representada en este acto por D./D.ª ${hueco(d.caseroRepresentante, 'nombre y cargo del representante')}, con facultades suficientes para otorgar este contrato`
      : `D./D.ª <b>${hueco(d.caseroNombre, 'nombre del arrendador')}</b>, mayor de edad, con DNI/NIE ${hueco(d.caseroDni, 'DNI/NIE')} y domicilio en ${hueco(d.caseroDomicilio, 'domicilio')}, que interviene en su propio nombre y derecho`;
    const arrendatario = varios
      ? `<p>De otra parte, como <b>PARTE ARRENDATARIA</b>, las siguientes personas, mayores de edad, que intervienen en su propio nombre y derecho${d.solidaria ? ' y de forma conjunta y solidaria' : ''}:</p><ol>${inqs.map((x, i) => `<li>D./D.ª <b>${hueco(x.nombre, 'nombre del arrendatario ' + (i + 1))}</b>, con DNI/NIE ${hueco(x.dni, 'DNI/NIE')}.</li>`).join('')}</ol><p>En adelante, todas ellas conjuntamente, «el arrendatario».</p>`
      : `<p>De otra parte, como <b>ARRENDATARIO</b>, D./D.ª <b>${hueco(d.inquilinoNombre, 'nombre del arrendatario')}</b>, mayor de edad, con DNI/NIE ${hueco(d.inquilinoDni, 'DNI/NIE')}, que interviene en su propio nombre y derecho. En adelante, «el arrendatario».</p>`;

    /* ---------- Exponen ---------- */
    const ex = [];
    ex.push(`Que el arrendador es propietario, o titular de un derecho que le faculta para arrendarla, de la vivienda situada en <b>${hueco(d.direccion, 'dirección completa')}</b>${d.catastro ? `, con referencia catastral ${e(d.catastro)}` : ''}${n(d.superficie) > 0 ? `, de ${KA.num(n(d.superficie))} m² útiles aproximadamente` : ''}${anejos ? `, a la que corresponde como anejo ${anejos}` : ''} (en adelante, «la vivienda»).`);
    ex.push(`Que la vivienda reúne las condiciones de habitabilidad necesarias y cuenta con certificado de eficiencia energética${d.energia ? ` con calificación <b>${e(d.energia.toUpperCase())}</b>` : ''}, del que se entrega copia al arrendatario.`);
    if (temporal) ex.push(`Que el arrendatario necesita ocupar la vivienda de forma temporal, fuera de su domicilio habitual, por la siguiente causa: <b>${hueco(d.causa, 'causa de la temporalidad')}</b>, que acredita con la documentación que se une como anexo.`);
    else if (hab) ex.push(`Que el arrendatario está interesado en arrendar la habitación <b>${hueco(d.habitacion, 'identificación de la habitación')}</b> de la vivienda, para destinarla a satisfacer su necesidad permanente de vivienda.`);
    else ex.push('Que el arrendatario está interesado en arrendar la vivienda para destinarla a satisfacer su necesidad permanente de vivienda.');
    if (d.tensionada) ex.push(`Que la vivienda se encuentra en una zona de mercado residencial tensionado declarada conforme a la Ley 12/2023, de 24 de mayo, por el derecho a la vivienda${n(d.rentaAnterior) > 0 ? `, y que la última renta del contrato de arrendamiento de vivienda vigente en los últimos cinco años en la misma vivienda fue de ${eurTxt(n(d.rentaAnterior))} al mes, a efectos del art. 17.6 LAU` : ''}. El arrendador declara que <b>${d.granTenedor ? 'sí' : 'no'}</b> tiene la condición de gran tenedor de vivienda.`);
    ex.push('Que, habiendo llegado a un acuerdo, las partes otorgan el presente contrato de arrendamiento, que se regirá por las siguientes');

    /* ---------- Cláusulas ---------- */
    cl('Objeto y destino', `<p>El arrendador arrienda al arrendatario, que acepta, ${hab ? `la habitación ${hueco(d.habitacion, 'identificación de la habitación')} de la vivienda descrita, con derecho al uso compartido de la cocina, el baño o baños, el salón y demás zonas comunes` : 'la vivienda descrita en el expositivo I'}${anejos && !hab ? `, junto con su anejo (${anejos})` : ''}${d.amueblada ? ', amueblada con el mobiliario, los electrodomésticos y los enseres que se relacionan en el inventario que se une como anexo' : ''}.</p>
      <p>El arrendatario destinará ${cosa} exclusivamente a ${temporal ? 'vivienda durante el tiempo en que subsista la causa de temporalidad expuesta' : 'su vivienda habitual y permanente'}, y no podrá dedicarla a otro uso ni ejercer en ella actividades profesionales, comerciales o industriales sin el consentimiento escrito del arrendador.</p>
      ${temporal ? '<p>Las partes conocen que, si la duración del arrendamiento excediera de doce meses sin justificación en la causa de temporalidad, o si se novaran o sucedieran más de dos contratos de vivienda temporal de forma consecutiva entre las mismas partes y sobre la misma vivienda, el primero se entendería celebrado como arrendamiento de vivienda habitual, con su plazo mínimo y su régimen de prórrogas (art. 9 bis.2 LAU).</p>' : ''}`);

    if (temporal) {
      cl('Duración', `<p>El contrato tendrá una duración de <b>${durTxt}</b>, desde el ${fIni} hasta el ${fFin}, ambos incluidos, en atención a la causa que lo motiva (art. 9 bis.1 LAU).</p>
        <p>Llegada la fecha de finalización, el contrato quedará extinguido sin necesidad de requerimiento y el arrendatario dejará ${cosa} libre y a disposición del arrendador. Si siguiera existiendo el motivo de la temporalidad, podrá prorrogarse mediante acuerdo expreso y por escrito de las partes, sin superar como regla general los doce meses en conjunto, salvo que la causa subsista posteriormente.</p>
        <p><b>Desistimiento.</b> El arrendatario podrá desistir del contrato una vez transcurrido al menos un mes desde su formalización, comunicándolo al arrendador con una antelación mínima de diez días, sin que ello genere derecho de indemnización a favor del arrendador (art. 11.2 y 11.3 LAU).</p>`);
    } else {
      cl('Duración y prórrogas', `<p>El contrato tendrá una duración de <b>${durTxt}</b>, desde el ${fIni} hasta el ${fFin}, ambos incluidos. El plazo se cuenta desde la fecha del contrato o desde la puesta de ${cosa} a disposición del arrendatario, si fuera posterior (art. 9.1 LAU).</p>
        ${meses < minimo * 12 ? `<p><b>Prórroga obligatoria.</b> Llegado el día del vencimiento, el contrato se prorrogará obligatoriamente por plazos anuales hasta que alcance una duración mínima de ${letras(minimo)} años, salvo que el arrendatario manifieste al arrendador, con al menos treinta días de antelación a la fecha de terminación del contrato o de cualquiera de las prórrogas, su voluntad de no renovarlo (art. 9.1 LAU).</p>` : `<p>La duración pactada iguala o supera el plazo mínimo legal de ${letras(minimo)} años, por lo que no procede la prórroga obligatoria del art. 9.1 LAU.</p>`}
        <p><b>Prórroga tácita.</b> Si, transcurridos como mínimo ${letras(minimo)} años, ninguna de las partes hubiese notificado a la otra su voluntad de no renovarlo, al menos con cuatro meses de antelación en el caso del arrendador y al menos con dos meses en el del arrendatario, el contrato se prorrogará obligatoriamente por plazos anuales hasta un máximo de tres años más, salvo que el arrendatario manifieste con un mes de antelación a la terminación de cualquiera de las anualidades su voluntad de no renovarlo (art. 10.1 LAU). Serán de aplicación, cuando concurran sus requisitos, las prórrogas extraordinarias previstas en la ley.</p>
        <p><b>Desistimiento.</b> El arrendatario podrá desistir del contrato una vez transcurridos al menos seis meses, comunicándolo al arrendador con una antelación mínima de treinta días, sin que ello genere derecho de indemnización a favor del arrendador (art. 11.1 y 11.3 LAU).</p>
        ${d.necesidad && !d.juridica ? `<p><b>Necesidad del arrendador.</b> Se hace constar de forma expresa, a los efectos del art. 9.3 LAU, que el arrendador podrá necesitar ocupar la vivienda antes del transcurso de cinco años para destinarla a vivienda permanente para sí o para sus familiares en primer grado de consanguinidad o por adopción, o para su cónyuge en los supuestos de sentencia firme de separación, divorcio o nulidad matrimonial. En tal caso, una vez transcurrido el primer año de contrato, no procederá la prórroga obligatoria, siempre que el arrendador comunique al arrendatario, al menos con dos meses de antelación a la fecha en que la vivienda se vaya a necesitar, la causa concreta, y con las demás garantías del art. 9.3 LAU.</p>` : ''}`);
    }

    cl('Renta y forma de pago', `<p>La renta se fija en <b>${eurTxt(renta)} al mes</b>${renta > 0 ? `, ${eurTxt(KA.redondear(renta * 12, 2))} al año` : ''}${d.suministros === 'incluidos' ? ', cantidad que incluye los suministros de electricidad, agua, gas e internet' : ''}.</p>
      <p>El arrendatario pagará la renta por meses anticipados, dentro de los <b>${letras(dia)} primeros días</b> de cada mes, mediante transferencia bancaria a la cuenta ${hueco(d.iban, 'IBAN del arrendador')}, de la que es titular el arrendador. Solo excepcionalmente, si alguna de las partes careciera de cuenta bancaria o de acceso a medios electrónicos de pago y así lo solicitara, podrá pagarse en metálico en la vivienda (art. 17.3 LAU). En ningún caso podrá exigirse el pago anticipado de más de una mensualidad (art. 17.2 LAU).</p>
      ${prorr ? `<p><b>Primer mes.</b> Como el contrato no empieza el día 1, la renta del primer periodo (del ${ini.getDate()} al ${prorr.fin} de ${KA.MESES[ini.getMonth()]}, ${prorr.dias} días) será la parte proporcional de la renta mensual calculada sobre los ${prorr.diasMes} días de ese mes, es decir, <b>${eurTxt(prorr.importe)}</b>. A partir del mes siguiente se pagará la renta completa.</p>` : ''}
      <p>El justificante de la transferencia servirá como recibo. A petición del arrendatario, el arrendador le entregará recibo de cada pago en el que consten por separado los distintos conceptos y, específicamente, la renta en vigor (art. 17.4 LAU).</p>
      <p>Las cantidades no pagadas a su vencimiento devengarán el interés legal del dinero. La falta de pago de la renta o de las cantidades cuyo pago haya asumido el arrendatario es causa de resolución del contrato (art. 27.2.a LAU).</p>`);

    if (varios) cl('Pluralidad de arrendatarios', `${d.solidaria ? '<p>Los arrendatarios responden <b>de forma solidaria</b> del pago de la renta, de las cantidades asimiladas y del resto de obligaciones de este contrato, de modo que el arrendador podrá exigir el cumplimiento íntegro a cualquiera de ellos (arts. 1137 y 1144 del Código Civil). El reparto de la renta entre los arrendatarios es un pacto interno entre ellos que no afecta al arrendador.</p>' : '<p>Cada arrendatario responde de la parte de la renta y de las demás obligaciones que le corresponda, que será a partes iguales salvo que se indique otro reparto por escrito firmado por todas las partes.</p>'}
      <p>Si alguno de los arrendatarios deja la vivienda, el contrato continuará con los demás, que lo comunicarán por escrito al arrendador. La incorporación de una nueva persona en su lugar requerirá el consentimiento escrito del arrendador y la firma de un anexo a este contrato.</p>
      <p>La fianza es única para todo el contrato y se devolverá al finalizar este en la forma que los arrendatarios indiquen por escrito o, en su defecto, a partes iguales.</p>`);

    cl('Actualización de la renta', d.actualizacion === 'irav'
      ? `<p>La renta se actualizará cada año, en la fecha en que se cumpla cada año de vigencia del contrato, aplicando la variación anual del <b>Índice de Referencia para la Actualización de los contratos de Arrendamiento de Vivienda (IRAV)</b> publicado por el Instituto Nacional de Estadística, con el límite máximo que establezca la normativa vigente en cada momento (art. 18 LAU).</p>
        <p>La renta actualizada será exigible a partir del mes siguiente a aquel en que el arrendador lo notifique por escrito al arrendatario, expresando el porcentaje aplicado y acompañando, si el arrendatario lo pide, la certificación del INE (art. 18.2 LAU).</p>`
      : '<p>Las partes acuerdan expresamente que la renta <b>no se actualizará</b> durante la vigencia del contrato ni de sus prórrogas.</p>');

    cl('Gastos, tributos y suministros', `<p>El Impuesto sobre Bienes Inmuebles y los demás tributos que recaigan sobre la propiedad serán a cargo del arrendador. Los gastos de gestión inmobiliaria y de formalización del contrato serán a cargo del arrendador (art. 20.1 LAU).</p>
      <p>${d.comunidad === 'inquilino' ? `Los gastos generales de comunidad de propietarios serán a cargo del arrendatario. Su importe anual en la fecha de este contrato es de <b>${eurTxt(n(d.comunidadImporte))}</b>. Durante los primeros ${letras(minimo)} años, la suma que el arrendatario haya de abonar por este concepto no podrá incrementarse anualmente en más del doble del porcentaje en que se actualice la renta (art. 20.1 y 20.2 LAU).` : 'Los gastos generales de comunidad de propietarios serán a cargo del arrendador.'}</p>
      <p>${d.suministros === 'incluidos' ? 'Los suministros de electricidad, agua, gas e internet están incluidos en la renta. El arrendatario hará de ellos un uso razonable y propio de una vivienda.' : 'Los suministros y servicios que se midan por contador (electricidad, agua, gas, internet) serán a cargo del arrendatario según su consumo (art. 20.3 LAU). El arrendatario podrá poner a su nombre los contratos de suministro, y los gastos de alta o cambio de titularidad serán a su cargo.'}</p>`);

    cl('Fianza y garantías', `<p>El arrendatario entrega en este acto <b>${eurTxt(fianza)}</b> en concepto de fianza legal en metálico, equivalente a una mensualidad de renta (art. 36.1 LAU), que el arrendador depositará en el organismo competente de la comunidad autónoma cuando su normativa lo exija.${garantia > 0 ? ` Además, entrega ${eurTxt(garantia)} como garantía adicional del cumplimiento de sus obligaciones (art. 36.5 LAU).` : ''} El arrendador declara haber recibido ${garantia > 0 ? 'ambas cantidades' : 'esta cantidad'}, sirviendo este contrato como justificante.</p>
      <p>Durante los primeros ${letras(minimo)} años la fianza no se actualizará; en cada prórroga posterior podrá ajustarse a una mensualidad de la renta vigente (art. 36.2 LAU). No podrá destinarse a pagar la última mensualidad de renta, salvo acuerdo escrito de ambas partes.</p>
      <p>Al finalizar el contrato, el arrendador devolverá la fianza${garantia > 0 ? ' y la garantía' : ''}, pudiendo descontar únicamente las cantidades que el arrendatario le adeude por rentas, suministros o daños que excedan del desgaste normal por el uso, debidamente justificadas. El saldo que deba restituirse devengará el interés legal si transcurre un mes desde la entrega de las llaves sin haberse devuelto (art. 36.4 LAU).</p>
      <p>No se exige al arrendatario la contratación de un seguro de impago de renta ni de otras coberturas análogas (art. 36.5 LAU).</p>`);

    cl('Entrega, estado e inventario', `<p>El arrendador entrega en este acto ${d.llaves ? `<b>${e(d.llaves)}</b> juegos de llaves` : 'las llaves'} de ${cosa}${hab ? ' y de la vivienda' : ''}. El arrendatario recibe ${cosa} en el estado de conservación que consta en el acta de entrada${d.amueblada ? ' e inventario' : ''}, con fotografías fechadas y firmadas por ambas partes, que se une como anexo, y declara que es adecuado para el uso pactado.</p>
      <p>Al terminar el contrato, el arrendatario devolverá ${cosa} en el mismo estado en que la recibió, salvo el deterioro producido por el mero paso del tiempo o por el uso ordinario. Las partes firmarán entonces un documento de finalización en el que conste el estado de la vivienda; si no se firma, o si no recoge desperfectos, se presumirá que se devolvió en buen estado, salvo prueba en contrario (art. 36.7 LAU).</p>`);

    cl('Conservación, reparaciones y obras', `<p>El arrendador realizará, sin derecho a elevar la renta, todas las reparaciones necesarias para conservar ${cosa} en las condiciones de habitabilidad para servir al uso convenido, salvo cuando el deterioro sea imputable al arrendatario (art. 21.1 LAU). El arrendatario comunicará al arrendador, en el plazo más breve posible, la necesidad de las reparaciones, y le facilitará el acceso para comprobarlas y realizarlas. Podrá realizar por sí mismo las reparaciones urgentes para evitar un daño inminente o una incomodidad grave y exigir de inmediato su importe al arrendador (art. 21.3 LAU).</p>
      <p>Las pequeñas reparaciones que exija el desgaste por el uso ordinario serán a cargo del arrendatario (art. 21.4 LAU).</p>
      <p>El arrendatario no podrá realizar, sin el consentimiento del arrendador expresado por escrito, obras que modifiquen la configuración de ${cosa} o de sus accesorios, o que afecten a su estabilidad o seguridad (art. 23 LAU), sin perjuicio de su derecho a realizar obras de adaptación por discapacidad o por edad superior a setenta años en los términos del art. 24 LAU.</p>`);

    cl(hab ? 'Uso, convivencia y zonas comunes' : 'Uso de la vivienda y convivencia', `<p>El arrendatario usará ${cosa} con la diligencia debida, respetará los estatutos y normas de la comunidad de propietarios y no realizará en ella actividades molestas, insalubres, nocivas, peligrosas o ilícitas (art. 27.2.e LAU). Responderá de los daños que causen las personas que convivan con él o lo visiten.</p>
      ${hab ? '<p>El arrendatario compartirá con los demás ocupantes la cocina, los baños, el salón y las demás zonas comunes, colaborará en su limpieza y orden, y respetará las normas de convivencia que, en su caso, se unan como anexo y el descanso de los demás. No podrá ceder ni compartir su habitación con terceras personas.</p>' : ''}`);

    cl('Acceso a la vivienda', `<p>El arrendador respetará la inviolabilidad del domicilio del arrendatario y no podrá entrar en ${cosa} sin su consentimiento. El arrendatario permitirá el acceso, con un aviso previo de al menos cuarenta y ocho horas y en un horario acordado, para comprobar el estado de la vivienda y realizar las reparaciones y obras necesarias y, durante los dos últimos meses de vigencia del contrato, para enseñarla a posibles compradores o arrendatarios. En caso de urgencia, el acceso podrá producirse sin aviso previo.</p>`);

    cl('Cesión y subarriendo', `<p>El arrendatario no podrá ceder el contrato sin el consentimiento escrito del arrendador. ${hab ? 'No se permite el subarriendo de la habitación.' : 'La vivienda solo podrá subarrendarse de forma parcial y previo consentimiento escrito del arrendador; el precio del subarriendo no podrá exceder, en ningún caso, del que corresponda al arrendamiento.'} La cesión o el subarriendo no consentidos son causa de resolución del contrato (arts. 8 y 27.2.c LAU).</p>`);

    cl('Animales de compañía', { si: '<p>Se permite la tenencia de animales de compañía, siempre que no causen molestias a los vecinos ni daños en la vivienda, de los que responderá el arrendatario.</p>', permiso: '<p>Para tener animales de compañía, el arrendatario pedirá autorización por escrito al arrendador, que no la denegará sin causa razonable. El arrendatario responderá de los daños y molestias que causen.</p>', no: '<p>Las partes acuerdan que no se permite la tenencia de animales de compañía en la vivienda, salvo los perros de asistencia, que se permitirán en todo caso.</p>' }[d.mascotas || 'permiso']);

    cl('Venta de la vivienda', `<p>Si el arrendador vende la vivienda, el comprador quedará subrogado en los derechos y obligaciones del arrendador en los términos del art. 14 LAU. El arrendatario tendrá derechos de tanteo y retracto para adquirir la vivienda en las condiciones del art. 25 LAU, y el arrendador le notificará de forma fehaciente la decisión de vender, el precio y las demás condiciones esenciales de la venta.</p>`);

    cl('Seguros', `<p>El arrendador mantendrá asegurado el continente de la vivienda. El arrendatario podrá contratar, si lo desea, un seguro de su contenido y de responsabilidad civil. Ninguno de estos seguros es condición para firmar este contrato.</p>`);

    cl('Empadronamiento', `<p>El arrendatario tiene derecho a empadronarse en la vivienda (art. 15 de la Ley 7/1985, reguladora de las Bases del Régimen Local), y el arrendador le facilitará la documentación que el ayuntamiento le pida para ello.</p>`);

    cl('Resolución del contrato', `<p>El incumplimiento de las obligaciones de este contrato dará derecho a la parte que haya cumplido las suyas a exigir su cumplimiento o a resolver el contrato (art. 27.1 LAU). En particular, el arrendador podrá resolverlo por la falta de pago de la renta o de las cantidades asimiladas, por la falta de pago de la fianza o de su actualización, por el subarriendo o la cesión no consentidos, por los daños causados dolosamente o las obras no consentidas, por la realización de actividades molestas, insalubres, nocivas, peligrosas o ilícitas${temporal ? '' : ', o cuando la vivienda deje de estar destinada de forma primordial a satisfacer la necesidad permanente de vivienda del arrendatario'} (art. 27.2 LAU). El arrendatario podrá resolverlo por la falta de las reparaciones a que se refiere el art. 21 LAU y por la perturbación de hecho o de derecho que el arrendador realice en el uso de la vivienda (art. 27.3 LAU).</p>`);

    cl('Notificaciones', `<p>Las comunicaciones entre las partes se harán por escrito, por cualquier medio que deje constancia de su envío, recepción y contenido, a los siguientes domicilios y direcciones:</p>
      <p>Arrendador: ${hueco(d.caseroDomicilio, 'domicilio del arrendador')}; correo electrónico: ${hueco(d.caseroEmail, 'email del arrendador')}.<br>Arrendatario: la vivienda arrendada; correo electrónico: ${hueco(d.inquilinoEmail, 'email del arrendatario')}.</p>
      <p>Cualquier cambio de domicilio o de dirección de correo electrónico se comunicará a la otra parte por escrito.</p>`);

    cl('Protección de datos', `<p>Cada parte tratará los datos personales de la otra únicamente para formalizar y gestionar este contrato y cumplir las obligaciones legales que de él se derivan (art. 6.1.b y 6.1.c del Reglamento General de Protección de Datos), los conservará durante el tiempo necesario para ello y para atender posibles responsabilidades, y no los comunicará a terceros salvo obligación legal, como el depósito de la fianza o las obligaciones tributarias. Cada parte podrá ejercer ante la otra sus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad en los domicilios indicados.</p>`);

    cl('Legislación aplicable y jurisdicción', `<p>Este contrato se rige por la voluntad de las partes, en el marco de lo dispuesto para el arrendamiento de vivienda en la Ley 29/1994, de 24 de noviembre, de Arrendamientos Urbanos, y, supletoriamente, por el Código Civil (art. 4.2 LAU), sin perjuicio de la normativa de la comunidad autónoma que resulte aplicable. Son nulas y se tendrán por no puestas las cláusulas que modifiquen en perjuicio del arrendatario lo dispuesto en la ley (art. 6 LAU).</p>
      <p>Para cualquier controversia que pueda surgir serán competentes los juzgados y tribunales del lugar en que se encuentra la vivienda (art. 52.1.7.º de la Ley de Enjuiciamiento Civil).</p>`);

    const ejemplares = varios ? inqs.length + 1 : 2;
    const anexos = ['Acta de entrada' + (d.amueblada ? ' e inventario' : '') + ' con fotografías, firmada por ambas partes.', 'Copia del certificado de eficiencia energética.', 'Copia de los documentos de identidad de las partes.'];
    if (temporal) anexos.push('Documentación que acredita la causa de la temporalidad.');
    if (hab) anexos.push('Normas de convivencia de la vivienda, si las hay.');
    anexos.push('Justificante del depósito de la fianza, cuando se realice.');
    return `<p style="text-align:center"><b style="font-size:1.15rem;color:#111">CONTRATO DE ARRENDAMIENTO DE ${temporal ? 'VIVIENDA TEMPORAL' : hab ? 'HABITACIÓN PARA USO DE VIVIENDA' : 'VIVIENDA HABITUAL'}</b></p>
      <p style="text-align:right">En ${hueco(d.lugar, 'ciudad')}, a ${KA.fechaTexto(KA.hoy())}.</p>
      <p style="text-align:center"><b>REUNIDOS</b></p>
      <p>De una parte, como <b>ARRENDADOR</b>, ${arrendador}. En adelante, «el arrendador».</p>
      ${arrendatario}
      <p>Las partes se reconocen mutuamente la capacidad legal necesaria para otorgar el presente contrato y, a tal efecto,</p>
      <p style="text-align:center"><b>EXPONEN</b></p>
      ${ex.map((t, i) => `<p><b>${ROM[i]}.</b> ${t}</p>`).join('')}
      <p style="text-align:center"><b>CLÁUSULAS</b></p>${c.join('')}
      <p style="margin-top:18px">Y, en prueba de conformidad, las partes firman el presente contrato por ${ejemplares === 2 ? 'duplicado' : letras(ejemplares) + ' ejemplares'} y a un solo efecto, rubricando cada una de sus hojas, en el lugar y la fecha indicados en el encabezamiento.</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;margin-top:56px;gap:48px 20px"><div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">El arrendador${d.caseroNombre ? ': ' + e(d.caseroNombre) : ''}</div>${varios ? inqs.map((x, i) => `<div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">Arrendatario ${i + 1}${x.nombre ? ': ' + e(x.nombre) : ''}</div>`).join('') : `<div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">El arrendatario${d.inquilinoNombre ? ': ' + e(d.inquilinoNombre) : ''}</div>`}</div>
      <p style="margin-top:24px;font-size:12px"><b>ANEXOS</b></p><ol style="font-size:12px">${anexos.map((a) => `<li>${a}</li>`).join('')}</ol>
      <p style="margin-top:12px;font-size:12px">Importes entregados a la firma: fianza ${eurTxt(fianza)}${garantia > 0 ? `; garantía adicional ${eurTxt(garantia)}` : ''}; renta del primer ${prorr ? 'periodo' : 'mes'} ${eurTxt(primerPago)}.</p>
      <p style="margin-top:18px;font-size:11px;color:#777">Borrador orientativo generado con Kit del Alquiler (normativa estatal revisada el ${KA.REVISION_LEGAL}). No es asesoramiento jurídico: revísalo y adáptalo a tu caso, y a las normas de tu comunidad autónoma, con un profesional antes de firmar.</p>`;
  }

  function comprobar(d) {
    const l = [];
    const renta = n(d.renta), fianza = n(d.fianza), garantia = n(d.garantia) || 0, meses = n(d.duracion) || 12;
    const mal = (m, f) => l.push(['mal', m, f]), ojo = (m, f) => l.push(['ojo', m, f]), ok = (m, f) => l.push(['ok', m, f]);
    if (d.tipo === 'temporal') {
      if (!d.causa) mal('Falta la causa de la temporalidad. Sin ella, el contrato se considera de vivienda habitual.', 'temporal');
      if (meses > 12) mal('Un contrato temporal no debería durar más de 12 meses.', 'temporal');
      if (meses < 2) mal('Un contrato temporal tiene que durar más de 31 días. Si es menos, probablemente es un alquiler vacacional.', 'temporal');
      ok('Contrato temporal: recuerda que no se pueden encadenar más de 2 contratos temporales con el mismo inquilino.', 'temporalEncadenar');
    }
    if (d.tipo === 'habitacion') ok('Habitaciones: la suma de lo que pagan todas las habitaciones a la vez no puede superar la renta del piso entero.', 'compartido');
    if (inquilinos(d).length > 1) ok(`Contrato con ${inquilinos(d).length} inquilinos${d.solidaria ? ' que responden todos del pago completo' : ''}.`, 'compartido');
    if (renta > 0 && Number.isFinite(fianza) && Math.abs(fianza - renta) > 0.01) mal(`La fianza debe ser una mensualidad (${KA.eur(renta)}).`, 'fianza');
    if (renta > 0 && garantia > (d.tipo === 'temporal' ? 1 : 2) * renta + 0.01) mal(`La garantía adicional supera el máximo (${d.tipo === 'temporal' ? 'una mensualidad' : 'dos mensualidades'}).`, 'garantia');
    if (d.comunidad === 'inquilino' && !(n(d.comunidadImporte) > 0)) mal('Si la comunidad la paga el inquilino, hay que poner el importe anual.', 'comunidad');
    if (d.necesidad && d.juridica) ojo('La recuperación por necesidad solo la puede usar un casero que sea persona física.', 'necesidad');
    if (d.juridica && !(d.caseroRepresentante || '').trim()) ojo('Si el casero es una empresa, pon quién firma en su nombre y su cargo.');
    if (!d.energia) ojo('Falta la letra del certificado energético: es obligatorio para alquilar.', 'certificado');
    const ini = KA.parseFecha(d.inicio);
    if (ini && ini.getDate() > 1 && renta > 0) ok(`Como empieza el día ${ini.getDate()}, el contrato pone la renta proporcional del primer mes.`, 'prorrateo');
    ok('No incluye seguro de impago obligatorio, ni honorarios de agencia, ni IBI a cargo del inquilino.');
    if (d.tensionada && n(d.rentaAnterior) > 0 && renta > n(d.rentaAnterior) + 0.01) ojo(`La renta (${KA.eur(renta)}) es mayor que la del contrato anterior (${KA.eur(n(d.rentaAnterior))}). En zona tensionada solo se puede si sale de aplicar la actualización anual del contrato anterior o si hay una de las excepciones de la ley (hasta un 10 % más).`, 'tensionada');
    if (d.tensionada) ok('Zona tensionada: la renta inicial no puede superar la del contrato anterior (con su actualización), salvo las excepciones del art. 17.6 LAU.', 'tensionada');
    else ok('Si la vivienda está en zona tensionada, márcalo en «Otras cosas»: hay límites a la renta.', 'tensionada');
    const color = l.some((x) => x[0] === 'mal') ? 'rojo' : l.some((x) => x[0] === 'ojo') ? 'ambar' : 'verde';
    return `<div class="semaforo ${color}"><span class="luz">${color === 'verde' ? '✓' : '!'}</span><div>${{ verde: 'Todo cumple la ley', ambar: 'Revisa estos puntos', rojo: 'Hay cosas que corregir' }[color]}</div></div>
      <ul class="lista-check">${l.map(([t, m, f]) => `<li><span class="luz-mini ${t}"></span><div>${m}${KA.explicacion(f)}</div></li>`).join('')}</ul>`;
  }

  function pintar() {
    const d = KA.leerForm(f);
    const vac = d.tipo === 'vacacional';
    document.querySelectorAll('.solo-temporal').forEach((x) => x.classList.toggle('oculto', d.tipo !== 'temporal'));
    document.querySelectorAll('.solo-habitacion').forEach((x) => x.classList.toggle('oculto', d.tipo !== 'habitacion'));
    document.querySelectorAll('.solo-habitual').forEach((x) => x.classList.toggle('oculto', d.tipo === 'temporal' || vac));
    document.querySelectorAll('.no-vacacional').forEach((x) => x.classList.toggle('oculto', vac));
    // En el vacacional, «inquilino» pasa a ser «huésped»
    document.querySelectorAll('[data-vac]').forEach((x) => { if (x.dataset.normal == null) x.dataset.normal = x.textContent; x.textContent = vac ? x.dataset.vac : x.dataset.normal; });
    document.querySelectorAll('.solo-comunidad').forEach((x) => x.classList.toggle('oculto', d.comunidad !== 'inquilino'));
    document.querySelectorAll('.solo-vacacional').forEach((x) => x.classList.toggle('oculto', d.tipo !== 'vacacional'));
    document.querySelectorAll('.solo-juridica').forEach((x) => x.classList.toggle('oculto', !d.juridica));
    document.querySelectorAll('.solo-tensionada').forEach((x) => x.classList.toggle('oculto', !d.tensionada));
    // Los inquilinos 2…6 se ven si tienen datos o si se ha pulsado «Añadir otro inquilino»
    let visibles = 1;
    document.querySelectorAll('.inq-n').forEach((fila) => { const i = +fila.dataset.n; if ((d['inquilinoNombre' + i] || '').trim() || (d['inquilinoDni' + i] || '').trim() || i <= extra) visibles = Math.max(visibles, i); });
    document.querySelectorAll('.inq-n').forEach((fila) => fila.classList.toggle('oculto', +fila.dataset.n > visibles));
    document.getElementById('mas-inquilino').classList.toggle('oculto', visibles >= 6);
    document.querySelectorAll('.solo-varios').forEach((x) => x.classList.toggle('oculto', inquilinos(d).length < 2 || vac));
    vista.innerHTML = contrato(d);
    avisos.innerHTML = vac ? comprobarVacacional(d) : comprobar(d);
    KA.guardar('contrato-borrador', d);
  }
  let extra = 1;
  document.getElementById('mas-inquilino').addEventListener('click', () => {
    const d = KA.leerForm(f);
    extra = Math.max(extra, inquilinos(d).length) + 1;
    pintar();
    const campo = f.querySelector(`[name="inquilinoNombre${Math.min(extra, 6)}"]`); if (campo) campo.focus();
  });
  f.addEventListener('input', pintar);
  f.addEventListener('change', (ev) => {
    if (ev.target.name === 'tipo') { const dur = f.querySelector('[name="duracion"]'); if (ev.target.value === 'temporal' && +dur.value > 11) dur.value = '6'; if (ev.target.value !== 'temporal' && +dur.value < 12) dur.value = '12'; }
    pintar();
  });
  document.getElementById('imprimir').addEventListener('click', () => KA.imprimir(`<div class="carta">${vista.innerHTML}</div>`, KA.leerForm(f).tipo === 'vacacional' ? 'Contrato de alquiler vacacional' : 'Contrato de arrendamiento'));
  document.getElementById('copiar').addEventListener('click', async (ev) => { try { await navigator.clipboard.writeText(vista.innerText); ev.target.textContent = 'Copiado'; } catch (err) { ev.target.textContent = 'No se pudo copiar'; } });
  KA.rellenarForm(f, KA.cargar('contrato-borrador', null));
  const tipoUrl = new URLSearchParams(location.search).get('tipo');
  if (['habitual', 'temporal', 'habitacion', 'vacacional'].includes(tipoUrl)) KA.rellenarForm(f, { tipo: tipoUrl });
  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    const c = v.casero || {}, l = KA.inquilinosDe(v), i = l[0] || {}, val = (x) => (x ? String(x).replace('.', ',') : '');
    const datos = { tipo: v.tipo === 'otro' ? 'habitual' : v.tipo, direccion: v.direccion || '', catastro: v.catastro || '', caseroNombre: c.nombre || '', caseroDni: c.dni || '', caseroEmail: c.email || '', juridica: !!c.juridica, inquilinoNombre: i.nombre || '', inquilinoDni: i.dni || '', inquilinoEmail: i.email || '', renta: val(v.renta), fianza: val(v.fianza), garantia: val(v.garantia) || '0', inicio: (v.contrato && v.contrato.firma) || '', duracion: (v.contrato && v.contrato.duracionMeses) || 12, dia: v.diaPago || 7, tensionada: v.tensionada === 'si' || v.tensionada === true };
    for (let j = 2; j <= 6; j++) { const p = v.compartido === 'conjunto' ? l[j - 1] : null; datos['inquilinoNombre' + j] = p ? p.nombre || '' : ''; datos['inquilinoDni' + j] = p ? p.dni || '' : ''; }
    KA.rellenarForm(f, datos);
    pintar();
  });
  pintar();
})();
