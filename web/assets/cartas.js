/* Kit del Alquiler — modelos de cartas y comunicaciones (casero e inquilino), en tres tonos. */
(function () {
  'use strict';
  const KA = window.KA;
  const e = (s) => KA.esc(s || '');
  const hueco = (s, txt) => (s && String(s).trim() ? e(s) : `<span style="background:#fff3c4">[${txt}]</span>`);
  const f = (iso) => { const d = KA.parseFecha(iso); return d ? KA.fechaTexto(d) : ''; };

  // Campos que puede usar cualquier modelo
  KA.CAMPOS_CARTA = {
    remitente: { l: 'Tu nombre completo' },
    remitenteDni: { l: 'Tu DNI/NIE' },
    destinatario: { l: 'Nombre de la otra parte' },
    direccion: { l: 'Dirección de la vivienda alquilada' },
    fechaContrato: { l: 'Fecha del contrato', tipo: 'date' },
    lugar: { l: 'Lugar desde el que escribes (ciudad)' },
    renta: { l: 'Renta mensual actual (€)', tipo: 'num' },
    pct: { l: 'Porcentaje aplicado (%)', tipo: 'num' },
    indice: { l: 'Índice y mes usados (p. ej. «IRAV de noviembre de 2026»)' },
    nuevaRenta: { l: 'Nueva renta (€)', tipo: 'num' },
    mesDesde: { l: 'Mes desde el que se aplica (p. ej. «febrero de 2027»)' },
    fechaSalida: { l: 'Fecha en la que dejarás la vivienda', tipo: 'date' },
    fechaLlaves: { l: 'Fecha de entrega de llaves', tipo: 'date' },
    importe: { l: 'Importe (€)', tipo: 'num' },
    iban: { l: 'Cuenta (IBAN) para el ingreso' },
    detalle: { l: 'Detalle (descripción de la avería, obras, motivo…)', tipo: 'area' },
    meses: { l: 'Meses o periodos afectados' },
    plazo: { l: 'Plazo que das para responder (días)', tipo: 'num' }
  };

  const TONO = {
    amable: { saludo: (d) => `Hola${d ? ', ' + d : ''}:`, cierre: 'Muchas gracias de antemano. Un saludo cordial,', pide: 'Te agradecería que', },
    firme: { saludo: (d) => (d ? `Estimado/a ${d}:` : 'Buenos días:'), cierre: 'Quedo a la espera de tu respuesta. Atentamente,', pide: 'Te pido que', },
    formal: { saludo: (d) => `Muy señor/a mío/a${d ? ' (' + d + ')' : ''}:`, cierre: 'Sin otro particular, atentamente,', pide: 'Por medio de la presente le requiero para que', }
  };
  const usted = (t, tu, ud) => (t === 'formal' ? ud : tu);

  /* Cada modelo: id, quien ('casero'|'inquilino'|'ambos'), titulo, ley, campos[], cuerpo(d, tono) -> HTML de párrafos */
  KA.MODELOS = [
    {
      id: 'aviso-subida', quien: 'casero', titulo: 'Aviso de actualización anual de la renta', ley: 'Art. 18.2 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'fechaContrato', 'renta', 'pct', 'indice', 'nuevaRenta', 'mesDesde', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te escribo', 'Le comunico')}, como ${usted(t, 'sabes', 'sabe')}, en relación con el contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}.</p>
        <p>Al cumplirse una nueva anualidad, y conforme a la cláusula de actualización del contrato y al artículo 18 de la Ley de Arrendamientos Urbanos, la renta se actualiza en un <b>${hueco(d.pct && KA.pct(KA.leerNumero(d.pct)), '%')}</b>, tomando como referencia el ${hueco(d.indice, 'índice y mes')}.</p>
        <p>La renta mensual pasa de ${hueco(d.renta && KA.eur(KA.leerNumero(d.renta)), 'renta actual')} a <b>${hueco(d.nuevaRenta && KA.eur(KA.leerNumero(d.nuevaRenta)), 'nueva renta')}</b>, con efectos a partir de ${hueco(d.mesDesde, 'mes')}, mes siguiente a esta notificación.</p>
        <p>Si ${usted(t, 'lo deseas', 'lo desea')}, ${usted(t, 'te facilitaré', 'le facilitaré')} la certificación del Instituto Nacional de Estadística correspondiente al índice aplicado.</p>`
    },
    {
      id: 'corregir-subida', quien: 'inquilino', titulo: 'Pedir que se corrija una subida del alquiler', ley: 'Art. 18 LAU y DF 6.ª RDL 29/2026',
      campos: ['remitente', 'destinatario', 'direccion', 'fechaContrato', 'renta', 'pct', 'nuevaRenta', 'detalle', 'lugar'],
      cuerpo: (d, t) => `
        <p>He recibido ${usted(t, 'tu', 'su')} comunicación sobre la actualización de la renta de la vivienda situada en ${hueco(d.direccion, 'dirección')}, cuyo contrato firmamos el ${hueco(f(d.fechaContrato), 'fecha del contrato')}.</p>
        <p>Según mis cálculos, la actualización que corresponde aplicar es del <b>${hueco(d.pct && KA.pct(KA.leerNumero(d.pct)), '% correcto')}</b>, de modo que la renta quedaría en <b>${hueco(d.nuevaRenta && KA.eur(KA.leerNumero(d.nuevaRenta)), 'renta correcta')}</b> en lugar de la cantidad indicada. ${hueco(d.detalle, 'explica el motivo, p. ej.: la anualidad se cumple dentro del periodo en que, sin nuevo pacto, la subida no puede superar el 2 % (RDL 29/2026), o el contrato no prevé actualización')}.</p>
        <p>${TONO[t].pide} ${usted(t, 'revises', 'revise')} el cálculo y ${usted(t, 'me confirmes', 'me confirme')} la renta correcta. Seguiré pagando puntualmente la renta que corresponde mientras lo aclaramos.</p>`
    },
    {
      id: 'devolucion-fianza', quien: 'inquilino', titulo: 'Solicitar la devolución de la fianza', ley: 'Art. 36.4 LAU',
      campos: ['remitente', 'remitenteDni', 'destinatario', 'direccion', 'fechaLlaves', 'importe', 'iban', 'plazo', 'lugar'],
      cuerpo: (d, t) => `
        <p>El ${hueco(f(d.fechaLlaves), 'fecha de entrega de llaves')} entregué las llaves de la vivienda situada en ${hueco(d.direccion, 'dirección')}, poniendo fin al contrato de alquiler.</p>
        <p>${TONO[t].pide} ${usted(t, 'me devuelvas', 'me devuelva')} la fianza de <b>${hueco(d.importe && KA.eur(KA.leerNumero(d.importe)), 'importe')}</b> mediante transferencia a la cuenta ${hueco(d.iban, 'IBAN')}. Si ${usted(t, 'consideras', 'considera')} que hay que descontar alguna cantidad, ${usted(t, 'te pido', 'le ruego')} que me ${usted(t, 'detalles', 'detalle')} por escrito el concepto y ${usted(t, 'me envíes', 'me remita')} los justificantes.</p>
        <p>Recuerdo que, según el artículo 36.4 de la Ley de Arrendamientos Urbanos, el saldo de la fianza devenga el interés legal del dinero cuando ha transcurrido un mes desde la entrega de las llaves sin haberse devuelto.</p>
        ${d.plazo ? `<p>Quedo a la espera de la devolución en un plazo de ${e(d.plazo)} días.</p>` : ''}`
    },
    {
      id: 'gastos-agencia', quien: 'inquilino', titulo: 'Reclamar los gastos de agencia o de formalización', ley: 'Art. 20.2 LAU',
      campos: ['remitente', 'remitenteDni', 'destinatario', 'direccion', 'fechaContrato', 'importe', 'iban', 'plazo', 'lugar'],
      cuerpo: (d, t) => `
        <p>Con motivo de la firma del contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, el ${hueco(f(d.fechaContrato), 'fecha')}, se me cobraron ${hueco(d.importe && KA.eur(KA.leerNumero(d.importe)), 'importe')} en concepto de gestión inmobiliaria o formalización del contrato.</p>
        <p>El artículo 20.2 de la Ley de Arrendamientos Urbanos establece que los gastos de gestión inmobiliaria y de formalización del contrato no pueden repercutirse al arrendatario, ni directa ni indirectamente, bajo ningún concepto o denominación.</p>
        <p>${TONO[t].pide} ${usted(t, 'me devuelvas', 'me devuelva')} dicha cantidad mediante transferencia a la cuenta ${hueco(d.iban, 'IBAN')}${d.plazo ? ` en un plazo de ${e(d.plazo)} días` : ''}.</p>`
    },
    {
      id: 'averia', quien: 'inquilino', titulo: 'Aviso de avería o reparación necesaria', ley: 'Art. 21 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'detalle', 'plazo', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te informo', 'Le comunico')} de que en la vivienda situada en ${hueco(d.direccion, 'dirección')} se ha producido la siguiente avería o necesidad de reparación:</p>
        <p style="padding-left:16px;border-left:3px solid #ccc">${hueco(d.detalle, 'describe la avería, desde cuándo y cómo afecta')}</p>
        <p>Según el artículo 21 de la Ley de Arrendamientos Urbanos, el arrendador debe realizar las reparaciones necesarias para conservar la vivienda en condiciones de habitabilidad, salvo los daños causados por el inquilino y las pequeñas reparaciones por el desgaste del uso ordinario.</p>
        <p>${TONO[t].pide} ${usted(t, 'me indiques', 'me indique')} cuándo puede acudir un profesional${d.plazo ? `, a ser posible en los próximos ${e(d.plazo)} días` : ''}. Quedo a ${usted(t, 'tu', 'su')} disposición para facilitar el acceso.</p>`
    },
    {
      id: 'desistimiento', quien: 'inquilino', titulo: 'Comunicar que dejas el piso (desistimiento)', ley: 'Art. 11 LAU',
      campos: ['remitente', 'remitenteDni', 'destinatario', 'direccion', 'fechaContrato', 'fechaSalida', 'lugar'],
      cuerpo: (d, t) => `
        <p>Por medio de esta carta ${usted(t, 'te comunico', 'le comunico')} mi decisión de desistir del contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}.</p>
        <p>Dejaré la vivienda y entregaré las llaves el <b>${hueco(f(d.fechaSalida), 'fecha de salida')}</b>, respetando el preaviso mínimo de treinta días (diez en los contratos de vivienda temporal) que establece el artículo 11 de la Ley de Arrendamientos Urbanos. Según su apartado 3, este desistimiento no genera derecho a indemnización.</p>
        <p>${usted(t, 'Te propongo', 'Le propongo')} que ese día revisemos juntos el estado de la vivienda y firmemos el documento de finalización del arrendamiento (art. 36.7 LAU), para tramitar la devolución de la fianza.</p>`
    },
    {
      id: 'mascota-obras', quien: 'inquilino', titulo: 'Pedir autorización para una mascota u obras', ley: 'Art. 23 LAU (obras)',
      campos: ['remitente', 'destinatario', 'direccion', 'detalle', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te escribo', 'Me dirijo a usted')} como inquilino/a de la vivienda situada en ${hueco(d.direccion, 'dirección')} para solicitar ${usted(t, 'tu', 'su')} autorización por escrito para lo siguiente:</p>
        <p style="padding-left:16px;border-left:3px solid #ccc">${hueco(d.detalle, 'describe la mascota (especie, tamaño) o las obras que quieres hacer')}</p>
        <p>Me comprometo a asumir cualquier daño que se pudiera causar y, en el caso de obras, a realizarlas con profesionales y a dejar la vivienda en buen estado. ${TONO[t].pide} ${usted(t, 'me respondas', 'me responda')} por escrito.</p>`
    },
    {
      id: 'pedir-recibos', quien: 'inquilino', titulo: 'Pedir los recibos del alquiler', ley: 'Art. 17.4 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'meses', 'lugar'],
      cuerpo: (d, t) => `
        <p>Como inquilino/a de la vivienda situada en ${hueco(d.direccion, 'dirección')}, ${usted(t, 'te pido', 'le solicito')} los recibos correspondientes a ${hueco(d.meses, 'meses')}.</p>
        <p>El artículo 17.4 de la Ley de Arrendamientos Urbanos obliga al arrendador a entregar recibo del pago, detallando por separado cada concepto y la renta en vigor, salvo que se haya pactado un medio de pago que lo acredite. Si no se entrega, los gastos para dejar constancia del pago corren de su cuenta.</p>`
    },
    {
      id: 'no-renovar-inquilino', quien: 'inquilino', titulo: 'Comunicar que no renuevas el contrato', ley: 'Arts. 9.1 y 10.1 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'fechaContrato', 'fechaSalida', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te comunico', 'Le comunico')} que no deseo renovar el contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}, a su vencimiento o al de la prórroga en curso.</p>
        <p>Dejaré la vivienda el <b>${hueco(f(d.fechaSalida), 'fecha de fin')}</b>. Este aviso se hace con la antelación prevista en la ley (30 días durante la prórroga obligatoria; 2 meses al final de los 5 o 7 años).</p>`
    },
    {
      id: 'prorroga-extraordinaria', quien: 'inquilino', titulo: 'Solicitar la prórroga extraordinaria', ley: 'DF 5.ª RDL 29/2026 y art. 10 LAU',
      campos: ['remitente', 'remitenteDni', 'destinatario', 'direccion', 'fechaContrato', 'detalle', 'lugar'],
      cuerpo: (d, t) => `
        <p>En relación con el contrato de alquiler de la vivienda habitual situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}, y ante la próxima finalización de su periodo de prórroga, ${usted(t, 'te solicito', 'le solicito')} la prórroga extraordinaria del contrato por plazos anuales, manteniendo los términos y condiciones del contrato en vigor.</p>
        <p>${hueco(d.detalle, 'motivo, elige el tuyo: (a) estoy al corriente de pago del alquiler y lo he estado todos los meses durante los ocho meses anteriores, por lo que solicito la prórroga de hasta dos años de la disposición final quinta del Real Decreto-ley 29/2026; (b) la vivienda está en zona de mercado residencial tensionado (art. 10.3 LAU, hasta 3 años); o (c) acredito situación de vulnerabilidad con informe de servicios sociales, que adjunto (art. 10.2 LAU)')}.</p>
        <p>${usted(t, 'Te recuerdo', 'Le recuerdo')} que, salvo las excepciones previstas en la norma, la solicitud debe ser aceptada por el arrendador.</p>`
    },
    {
      id: 'requerimiento-pago', quien: 'casero', titulo: 'Requerimiento de pago de rentas pendientes', ley: 'Art. 27 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'meses', 'importe', 'iban', 'plazo', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te escribo', 'Me dirijo a usted')} en relación con el contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}.</p>
        <p>A fecha de hoy constan pendientes de pago las siguientes cantidades: ${hueco(d.meses, 'meses y conceptos')}, por un total de <b>${hueco(d.importe && KA.eur(KA.leerNumero(d.importe)), 'importe')}</b>.</p>
        <p>${TONO[t].pide} ${usted(t, 'abones', 'abone')} dicha cantidad en la cuenta ${hueco(d.iban, 'IBAN')}${d.plazo ? ` en el plazo de ${e(d.plazo)} días` : ''}. ${t === 'amable' ? 'Si estás pasando por alguna dificultad, cuéntamelo y buscamos una solución.' : 'En caso contrario, me reservo el ejercicio de las acciones que me correspondan conforme a la ley.'}</p>`
    },
    {
      id: 'aviso-reparacion-casero', quien: 'casero', titulo: 'Aviso de visita o reparación en la vivienda', ley: 'Art. 21 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'detalle', 'lugar'],
      cuerpo: (d, t) => `
        <p>${usted(t, 'Te informo', 'Le comunico')} de que es necesario realizar en la vivienda situada en ${hueco(d.direccion, 'dirección')} la siguiente actuación:</p>
        <p style="padding-left:16px;border-left:3px solid #ccc">${hueco(d.detalle, 'qué se va a hacer, quién lo hará y fechas o franjas propuestas')}</p>
        <p>Según el artículo 21 de la Ley de Arrendamientos Urbanos, el inquilino debe soportar las obras de conservación que no puedan esperar. ${TONO[t].pide} ${usted(t, 'me confirmes', 'me confirme')} qué día y hora ${usted(t, 'te viene', 'le viene')} mejor para facilitar el acceso.</p>`
    },
    {
      id: 'no-renovar-casero', quien: 'casero', titulo: 'Comunicar que no renuevas al final del plazo', ley: 'Art. 10.1 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'fechaContrato', 'fechaSalida', 'lugar'],
      cuerpo: (d, t) => `
        <p>En relación con el contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}, ${usted(t, 'te comunico', 'le comunico')} mi voluntad de no renovarlo a la finalización del periodo de prórroga obligatoria, el <b>${hueco(f(d.fechaSalida), 'fecha de fin')}</b>.</p>
        <p>Esta comunicación se realiza con al menos cuatro meses de antelación, como exige el artículo 10.1 de la Ley de Arrendamientos Urbanos. ${usted(t, 'Te propongo', 'Le propongo')} acordar el día de la entrega de llaves y la revisión de la vivienda para firmar el documento de finalización (art. 36.7 LAU).</p>
        <p style="font-size:.9em;color:#555">Ojo: el inquilino puede tener derecho a una prórroga extraordinaria: hasta 2 años si el contrato estaba vigente el 8/10/2026 y va al día con el pago (DF 5.ª RDL 29/2026), en zona tensionada (art. 10.3 LAU) o por vulnerabilidad si el casero es gran tenedor (art. 10.2 LAU).</p>`
    },
    {
      id: 'necesidad-vivienda', quien: 'casero', titulo: 'Recuperar la vivienda por necesidad', ley: 'Art. 9.3 LAU',
      campos: ['remitente', 'destinatario', 'direccion', 'fechaContrato', 'fechaSalida', 'detalle', 'lugar'],
      cuerpo: (d, t) => `
        <p>En relación con el contrato de alquiler de la vivienda situada en ${hueco(d.direccion, 'dirección')}, firmado el ${hueco(f(d.fechaContrato), 'fecha del contrato')}, en el que consta expresamente la posible necesidad del arrendador de ocupar la vivienda, ${usted(t, 'te comunico', 'le comunico')} que dicha necesidad se ha producido por la siguiente causa:</p>
        <p style="padding-left:16px;border-left:3px solid #ccc">${hueco(d.detalle, 'causa: vivienda permanente para mí, para un familiar en primer grado o para mi cónyuge tras sentencia de separación, divorcio o nulidad')}</p>
        <p>Conforme al artículo 9.3 de la Ley de Arrendamientos Urbanos, la vivienda deberá quedar libre el <b>${hueco(f(d.fechaSalida), 'fecha (mínimo 2 meses desde esta carta)')}</b>, salvo que lleguemos a otro acuerdo.</p>
        <p style="font-size:.9em;color:#555">Requisitos: casero persona física, que haya pasado el primer año y que la cláusula figure en el contrato desde su firma. Si en 3 meses no se ocupa, el inquilino puede volver o ser indemnizado.</p>`
    }
  ];

  KA.modelo = (id) => KA.MODELOS.find((m) => m.id === id);

  /** Datos de carta a partir de una vivienda guardada, según quién escribe. */
  KA.datosCartaDeVivienda = function (v, quien) {
    if (!v) return {};
    const casero = (v.casero && v.casero.nombre) || '';
    const inq = (v.inquilino && v.inquilino.nombre) || '';
    const esCasero = quien === 'casero';
    return {
      remitente: esCasero ? casero : inq,
      remitenteDni: esCasero ? (v.casero && v.casero.dni) || '' : (v.inquilino && v.inquilino.dni) || '',
      destinatario: esCasero ? inq : casero,
      direccion: v.direccion || '',
      fechaContrato: (v.contrato && v.contrato.firma) || '',
      renta: v.renta || '',
      importe: v.fianza || ''
    };
  };

  /** Editor completo: tono, campos, vista previa, imprimir y copiar. */
  KA.editorCarta = function (cont, id, datos, opciones) {
    const m = KA.modelo(id); if (!m || !cont) return;
    opciones = opciones || {};
    datos = Object.assign({}, KA.cargar('carta-datos', {}), datos || {});
    const campos = m.campos.map((c) => {
      const def = KA.CAMPOS_CARTA[c] || { l: c };
      const v = KA.esc(datos[c] || '');
      if (def.tipo === 'area') return `<div class="campo"><label>${def.l}<textarea name="${c}" rows="3">${v}</textarea></label></div>`;
      const tipo = def.tipo === 'date' ? 'date' : 'text';
      return `<div class="campo"><label>${def.l}<input type="${tipo}" name="${c}" value="${v}"${def.tipo === 'num' ? ' inputmode="decimal"' : ''}></label></div>`;
    }).join('');
    cont.innerHTML = `<div class="tarjeta">
      <h3 style="margin-top:0">${KA.esc(m.titulo)} <span class="etiqueta-ley">${KA.esc(m.ley)}</span></h3>
      <form class="form-carta">
        <div class="campo"><span class="etiqueta">Tono</span><div class="opciones">
          <label><input type="radio" name="tono" value="amable"> Amable</label>
          <label><input type="radio" name="tono" value="firme" checked> Firme</label>
          <label><input type="radio" name="tono" value="formal"> Formal</label></div></div>
        <details${opciones.abierto ? ' open' : ''}><summary>Datos de la carta</summary><div style="margin-top:12px">${campos}</div></details>
      </form>
      <div class="vista-carta" style="margin-top:14px"></div>
      <div class="botones">
        <button type="button" class="boton" data-acc="imprimir">Imprimir o guardar en PDF</button>
        <button type="button" class="boton secundario" data-acc="copiar">Copiar texto</button>
      </div>
      <p class="ayuda">Los huecos en amarillo son datos que faltan. Nada de lo que escribes sale de tu navegador.</p>
      ${KA.patrocinio(m.quien === 'inquilino' && (id === 'desistimiento' || id === 'no-renovar-inquilino') ? 'mudanza' : 'burofax')}
    </div>`;
    const form = cont.querySelector('form');
    const vista = cont.querySelector('.vista-carta');
    const pintar = () => {
      const d = KA.leerForm(form);
      vista.innerHTML = KA.generarCarta(id, d, d.tono);
      const guardables = {}; ['remitente', 'remitenteDni', 'lugar', 'iban'].forEach((k) => { if (d[k]) guardables[k] = d[k]; });
      KA.guardar('carta-datos', Object.assign(KA.cargar('carta-datos', {}), guardables));
    };
    form.addEventListener('input', pintar);
    form.addEventListener('change', pintar);
    cont.querySelector('[data-acc="imprimir"]').addEventListener('click', () => KA.imprimir(vista.innerHTML, m.titulo));
    cont.querySelector('[data-acc="copiar"]').addEventListener('click', (ev) => {
      const txt = vista.innerText;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { ev.target.textContent = 'Copiado ✓'; setTimeout(() => { ev.target.textContent = 'Copiar texto'; }, 1500); }).catch(() => alert('No se pudo copiar. Selecciona el texto y cópialo a mano.'));
    });
    pintar();
    if (opciones.scroll) cont.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /** Genera el HTML completo de la carta. */
  KA.generarCarta = function (id, d, tono) {
    const m = KA.modelo(id); if (!m) return '';
    tono = TONO[tono] ? tono : 'firme';
    const T = TONO[tono];
    const hoy = KA.fechaTexto(KA.hoy());
    return `<div class="carta">
      <p style="text-align:right">${hueco(d.lugar, 'ciudad')}, a ${hoy}</p>
      <p><b>De:</b> ${hueco(d.remitente, 'tu nombre')}${d.remitenteDni ? ', DNI/NIE ' + e(d.remitenteDni) : ''}<br><b>Para:</b> ${hueco(d.destinatario, 'destinatario')}</p>
      <p><b>Asunto:</b> ${e(m.titulo)}${d.direccion ? ' — ' + e(d.direccion) : ''}</p>
      <p>${T.saludo(e(d.destinatario))}</p>
      ${m.cuerpo(d, tono)}
      <p>${T.cierre}</p>
      <p style="margin-top:48px">Fdo.: ${hueco(d.remitente, 'tu nombre')}</p>
      <p style="font-size:11px;color:#777;margin-top:24px">Consejo: envía esta comunicación por un medio que deje constancia (burofax, correo electrónico con acuse o entrega en mano con firma de recibí). Modelo orientativo de Kit del Alquiler, normativa revisada el ${KA.REVISION_LEGAL} (${e(m.ley)}).</p>
    </div>`;
  };
})();
