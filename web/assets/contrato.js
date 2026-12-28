/* Generador de borrador de contrato de arrendamiento (LAU tras el RDL 29/2026) */
(function () {
  'use strict';
  const KA = window.KA;
  const f = document.getElementById('f-contrato');
  const vista = document.getElementById('vista');
  const avisos = document.getElementById('avisos-contrato');
  const e = KA.esc;
  const hueco = (v, t) => (v && String(v).trim() ? e(v) : `<mark>[${t}]</mark>`);
  const n = (v) => KA.leerNumero(v);

  function contrato(d) {
    const temporal = d.tipo === 'temporal', hab = d.tipo === 'habitacion';
    const renta = n(d.renta), fianza = Number.isFinite(n(d.fianza)) ? n(d.fianza) : renta, garantia = n(d.garantia) || 0;
    const meses = Math.max(1, Math.round(n(d.duracion) || 12));
    const ini = KA.parseFecha(d.inicio);
    const fin = ini ? KA.sumarDias(KA.sumarMeses(ini, meses), -1) : null;
    const minimo = d.juridica ? 7 : 5;
    const eurTxt = (x) => (Number.isFinite(x) && x > 0 ? `${KA.eur(x)} (${KA.eurosEnLetras(x)})` : '<mark>[importe]</mark>');
    const objeto = hab ? `la habitación ${hueco(d.habitacion, 'identificación de la habitación')} de la vivienda situada en ${hueco(d.direccion, 'dirección')}, con derecho al uso compartido de las zonas comunes (cocina, baño, salón)` : `la vivienda situada en ${hueco(d.direccion, 'dirección')}`;
    const c = [];
    let k = 0;
    const cl = (tit, txt) => c.push(`<h4 style="margin:16px 0 4px;color:#111">${['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA', 'UNDÉCIMA', 'DUODÉCIMA', 'DECIMOTERCERA', 'DECIMOCUARTA', 'DECIMOQUINTA', 'DECIMOSEXTA', 'DECIMOSÉPTIMA'][k++]}. ${tit}</h4>${txt}`);
    cl('Objeto', `<p>El arrendador alquila al arrendatario ${objeto}${d.catastro ? `, con referencia catastral ${e(d.catastro)}` : ''}${d.anejos && d.anejos.trim() && !/^nada$/i.test(d.anejos.trim()) ? `, junto con ${e(d.anejos)}` : ''}${d.amueblada ? ', amueblada con el mobiliario y los enseres que se relacionan en el inventario anexo' : ''}.</p>
      <p>${temporal ? `El arrendamiento es de <b>vivienda temporal</b> y se celebra por la siguiente causa, que el arrendatario acredita documentalmente: ${hueco(d.causa, 'causa de la temporalidad')}. Si la causa no existiera o desapareciera sin que el arrendatario deje la vivienda, el contrato se regirá por las normas de la vivienda habitual (art. 9 bis LAU).` : `El arrendatario destinará ${hab ? 'la habitación' : 'la vivienda'} a satisfacer su necesidad permanente de vivienda (art. 2 LAU).`}</p>
      ${temporal && d.registro ? `<p>Número de registro único de arrendamiento: ${e(d.registro)}.</p>` : ''}
      <p>El arrendador entrega en este acto el certificado de eficiencia energética${d.energia ? ` (calificación ${e(d.energia.toUpperCase())})` : ''}.</p>`);
    if (temporal) cl('Duración', `<p>El contrato empieza el ${ini ? KA.fechaTexto(ini) : '<mark>[fecha de inicio]</mark>'} y dura <b>${meses} meses</b>${fin ? `, hasta el ${KA.fechaTexto(fin)}` : ''}. Al terminar, el arrendatario dejará la vivienda libre, salvo que las partes firmen un nuevo contrato.</p>
      <p>El arrendatario puede desistir del contrato una vez pasado el primer mes, avisando por escrito con al menos 10 días de antelación, sin pagar indemnización (art. 11 LAU).</p>`);
    else cl('Duración y prórrogas', `<p>El contrato empieza el ${ini ? KA.fechaTexto(ini) : '<mark>[fecha de inicio]</mark>'} y dura <b>${meses % 12 === 0 ? meses / 12 + ' año(s)' : meses + ' meses'}</b>${fin ? `, hasta el ${KA.fechaTexto(fin)}` : ''}.</p>
      <p>Al terminar, si el arrendatario no avisa con al menos 30 días de que no quiere seguir, se prorrogará de forma obligatoria por años hasta un total de <b>${minimo} años</b> (art. 9.1 LAU). Después, si ninguna parte avisa (el arrendador con 4 meses y el arrendatario con 2 meses de antelación), se prorrogará por años hasta 3 años más (art. 10.1 LAU). Se aplican, además, las prórrogas extraordinarias previstas en el art. 10.2 y 10.3 LAU cuando procedan.</p>
      <p>El arrendatario puede desistir del contrato una vez pasados los primeros 6 meses, avisando por escrito con al menos 30 días de antelación, sin pagar indemnización (art. 11 LAU).</p>
      ${d.necesidad && !d.juridica ? '<p><b>Necesidad del arrendador.</b> Pasado el primer año, el arrendador podrá recuperar la vivienda, sin que proceda la prórroga obligatoria, si la necesita como vivienda permanente para sí o para sus familiares en primer grado de consanguinidad o por adopción, o para su cónyuge en caso de separación, divorcio o nulidad, comunicándolo al arrendatario con al menos dos meses de antelación y en los términos del art. 9.3 LAU.</p>' : ''}`);
    cl('Renta y forma de pago', `<p>La renta es de <b>${eurTxt(renta)} al mes</b>${d.suministros === 'incluidos' ? ', que incluye los suministros de luz, agua, gas e internet' : ''}. Se pagará por meses adelantados antes del día ${e(d.dia || '7')} de cada mes, mediante transferencia a la cuenta ${hueco(d.iban, 'IBAN del arrendador')}, salvo que alguna de las partes no disponga de cuenta y solicite el pago en efectivo (art. 17.3 LAU).</p>
      <p>No se puede exigir el pago anticipado de más de una mensualidad (art. 17.2 LAU). El arrendador entregará un recibo de cada pago con los conceptos detallados por separado (art. 17.4 LAU).</p>`);
    cl('Actualización de la renta', d.actualizacion === 'irav' ? `<p>La renta se actualizará cada año, en la fecha en que se cumpla cada año de contrato, aplicando la variación anual del <b>Índice de Referencia para la Actualización de los contratos de Arrendamiento de Vivienda (IRAV)</b> publicado por el INE, con el límite máximo que la ley establezca en cada momento (art. 18 LAU). La nueva renta será exigible desde el mes siguiente a que el arrendador lo notifique por escrito, indicando el porcentaje aplicado.</p>` : '<p>Las partes acuerdan que la renta <b>no se actualizará</b> durante la vigencia del contrato y sus prórrogas.</p>');
    cl('Gastos e impuestos', `<p>Los tributos que recaen sobre la vivienda, como el IBI, son a cargo del arrendador (art. 20.1 LAU). Los gastos de gestión inmobiliaria y de formalización del contrato son a cargo del arrendador (art. 20.2 LAU).</p>
      <p>${d.comunidad === 'inquilino' ? `Los gastos generales de comunidad son a cargo del arrendatario, por un importe anual en la fecha de este contrato de <b>${eurTxt(n(d.comunidadImporte))}</b>. Durante los primeros ${minimo} años, su incremento anual no podrá superar el doble de lo que se haya actualizado la renta (art. 20.3 LAU).` : 'Los gastos generales de comunidad son a cargo del arrendador.'}</p>
      <p>${d.suministros === 'incluidos' ? 'Los suministros están incluidos en la renta.' : 'Los suministros que se midan por contador (luz, agua, gas, internet) son a cargo del arrendatario según su consumo.'}</p>`);
    cl('Fianza y garantías', `<p>El arrendatario entrega en este acto <b>${eurTxt(fianza)}</b> en concepto de fianza legal, equivalente a una mensualidad de renta (art. 36.1 LAU), que el arrendador depositará en el organismo que corresponda de la comunidad autónoma. ${garantia > 0 ? `Además entrega una garantía adicional de ${eurTxt(garantia)} (art. 36.5 LAU).` : ''}</p>
      <p>La fianza${garantia > 0 ? ' y la garantía' : ''} se devolverá al acabar el contrato, descontando, en su caso, las cantidades que se deban y estén justificadas. Si pasa un mes desde la entrega de llaves sin devolverse, el saldo generará el interés legal del dinero (art. 36.4 LAU). No se exige al arrendatario seguro de impago ni otra cobertura similar.</p>`);
    cl('Estado de la vivienda e inventario', `<p>El arrendatario recibe ${hab ? 'la habitación' : 'la vivienda'} en el estado que consta en el acta de entrada e inventario anexos, con fotografías firmadas por ambas partes, y se compromete a devolverla en el mismo estado, salvo el desgaste normal por el uso.</p>
      <p>Al terminar el contrato, las partes firmarán un documento de finalización que recoja el estado de la vivienda. Si no se firma o no recoge desperfectos, se presumirá que se devolvió en buen estado (art. 36.7 LAU).</p>`);
    cl('Conservación y reparaciones', `<p>El arrendador hará, sin subir la renta, las reparaciones necesarias para conservar la vivienda en condiciones de habitabilidad, salvo los daños causados por el arrendatario (art. 21 LAU). El arrendatario avisará cuanto antes de las averías y permitirá el acceso para repararlas. Las pequeñas reparaciones por el desgaste del uso diario son a cargo del arrendatario (art. 21.4 LAU).</p>
      <p>El arrendatario no podrá hacer obras que modifiquen la configuración de la vivienda sin consentimiento escrito del arrendador (art. 23 LAU), salvo las obras de adaptación por discapacidad en los términos del art. 24 LAU.</p>`);
    cl('Cesión y subarriendo', '<p>El arrendatario no podrá ceder el contrato ni subarrendar la vivienda, total o parcialmente, sin el consentimiento escrito del arrendador (art. 8 LAU).</p>');
    cl('Mascotas', { si: '<p>Se permite tener animales de compañía, siempre que no causen daños ni molestias a los vecinos.</p>', permiso: '<p>Para tener animales de compañía el arrendatario pedirá permiso por escrito al arrendador, que no lo negará sin motivo razonable.</p>', no: '<p>No se permite tener animales de compañía en la vivienda.</p>' }[d.mascotas || 'permiso']);
    cl('Empadronamiento', '<p>El arrendatario podrá empadronarse en la vivienda.</p>');
    cl('Notificaciones', `<p>Las partes se comunicarán por escrito. Sirven el correo electrónico (arrendador: ${hueco(d.caseroEmail, 'email del arrendador')}; arrendatario: ${hueco(d.inquilinoEmail, 'email del arrendatario')}) o cualquier medio que deje constancia de su recepción.</p>`);
    cl('Ley aplicable', '<p>Este contrato se rige por lo pactado, por la Ley 29/1994 de Arrendamientos Urbanos y, en lo que no prevea, por el Código Civil. Para cualquier conflicto son competentes los juzgados del lugar donde está la vivienda.</p>');
    return `<p style="text-align:center"><b style="font-size:1.15rem;color:#111">CONTRATO DE ARRENDAMIENTO DE ${temporal ? 'VIVIENDA TEMPORAL' : hab ? 'HABITACIÓN PARA VIVIENDA HABITUAL' : 'VIVIENDA'}</b></p>
      <p>En ${hueco(d.lugar, 'ciudad')}, a ${KA.fechaTexto(KA.hoy())}.</p>
      <p><b>REUNIDOS</b></p>
      <p>De una parte, como <b>ARRENDADOR</b>, ${hueco(d.caseroNombre, 'nombre del arrendador')}, con ${d.juridica ? 'NIF' : 'DNI'} ${hueco(d.caseroDni, 'DNI/NIF')} y domicilio en ${hueco(d.caseroDomicilio, 'domicilio')}.</p>
      <p>De otra parte, como <b>ARRENDATARIO</b>, ${hueco(d.inquilinoNombre, 'nombre del arrendatario')}, con DNI/NIE ${hueco(d.inquilinoDni, 'DNI/NIE')}.</p>
      <p>Las partes se reconocen capacidad para firmar este contrato y acuerdan las siguientes</p>
      <p><b>CLÁUSULAS</b></p>${c.join('')}
      <p style="margin-top:18px">Y en prueba de conformidad firman dos copias en el lugar y fecha indicados.</p>
      <div style="display:flex;justify-content:space-between;margin-top:56px;gap:20px"><div style="border-top:1px solid #333;padding-top:4px;flex:1">El arrendador</div><div style="border-top:1px solid #333;padding-top:4px;flex:1">El arrendatario</div></div>
      <p style="margin-top:24px;font-size:12px"><b>Anexos:</b> 1. Acta de entrada e inventario con fotografías. 2. Certificado de eficiencia energética. 3. Copia de los DNI. ${temporal ? '4. Documento que acredita la causa de la temporalidad.' : ''}</p>
      <p style="margin-top:18px;font-size:11px;color:#777">Borrador orientativo generado con Kit del Alquiler (normativa estatal revisada el ${KA.REVISION_LEGAL}). No es asesoramiento jurídico: revísalo y adáptalo a tu caso, y a las normas de tu comunidad autónoma, con un profesional antes de firmar.</p>`;
  }

  function comprobar(d) {
    const l = [];
    const renta = n(d.renta), fianza = n(d.fianza), garantia = n(d.garantia) || 0, meses = n(d.duracion) || 12;
    const mal = (m, f) => l.push(['mal', m, f]), ojo = (m, f) => l.push(['ojo', m, f]), ok = (m, f) => l.push(['ok', m, f]);
    if (d.tipo === 'temporal') {
      if (!d.causa) mal('Falta la causa de la temporalidad. Sin ella, el contrato se considera de vivienda habitual.', 'temporal');
      if (meses > 12) mal('Un contrato temporal no debería durar más de 12 meses.', 'temporal');
      ok('Contrato temporal: recuerda que no se pueden encadenar más de 2 contratos temporales con el mismo inquilino.', 'temporalEncadenar');
    }
    if (renta > 0 && Number.isFinite(fianza) && Math.abs(fianza - renta) > 0.01) mal(`La fianza debe ser una mensualidad (${KA.eur(renta)}).`, 'fianza');
    if (renta > 0 && garantia > (d.tipo === 'temporal' ? 1 : 2) * renta + 0.01) mal(`La garantía adicional supera el máximo (${d.tipo === 'temporal' ? 'una mensualidad' : 'dos mensualidades'}).`, 'garantia');
    if (d.comunidad === 'inquilino' && !(n(d.comunidadImporte) > 0)) mal('Si la comunidad la paga el inquilino, hay que poner el importe anual.', 'comunidad');
    if (d.necesidad && d.juridica) ojo('La recuperación por necesidad solo la puede usar un casero que sea persona física.', 'necesidad');
    if (!d.energia) ojo('Falta la letra del certificado energético: es obligatorio para alquilar.', 'certificado');
    ok('No incluye seguro de impago obligatorio, ni honorarios de agencia, ni IBI a cargo del inquilino.');
    ok('Si la vivienda está en zona tensionada, revisa los límites de renta del art. 17.6 y 17.7 LAU.', 'tensionada');
    const color = l.some((x) => x[0] === 'mal') ? 'rojo' : l.some((x) => x[0] === 'ojo') ? 'ambar' : 'verde';
    return `<div class="semaforo ${color}"><span class="luz">${color === 'verde' ? '✓' : '!'}</span><div>${{ verde: 'Todo cumple la ley', ambar: 'Revisa estos puntos', rojo: 'Hay cosas que corregir' }[color]}</div></div>
      <ul class="lista-check">${l.map(([t, m, f]) => `<li><span class="luz-mini ${t}"></span><div>${m}${KA.explicacion(f)}</div></li>`).join('')}</ul>`;
  }

  function pintar() {
    const d = KA.leerForm(f);
    document.querySelectorAll('.solo-temporal').forEach((x) => x.classList.toggle('oculto', d.tipo !== 'temporal'));
    document.querySelectorAll('.solo-habitacion').forEach((x) => x.classList.toggle('oculto', d.tipo !== 'habitacion'));
    document.querySelectorAll('.solo-habitual').forEach((x) => x.classList.toggle('oculto', d.tipo === 'temporal'));
    document.querySelectorAll('.solo-comunidad').forEach((x) => x.classList.toggle('oculto', d.comunidad !== 'inquilino'));
    vista.innerHTML = contrato(d);
    avisos.innerHTML = comprobar(d);
    KA.guardar('contrato-borrador', d);
  }
  f.addEventListener('input', pintar);
  f.addEventListener('change', (ev) => {
    if (ev.target.name === 'tipo') { const dur = f.querySelector('[name="duracion"]'); if (ev.target.value === 'temporal' && +dur.value > 11) dur.value = '6'; if (ev.target.value !== 'temporal' && +dur.value < 12) dur.value = '12'; }
    pintar();
  });
  document.getElementById('imprimir').addEventListener('click', () => KA.imprimir(`<div class="carta">${vista.innerHTML}</div>`, 'Contrato de arrendamiento'));
  document.getElementById('copiar').addEventListener('click', async (ev) => { try { await navigator.clipboard.writeText(vista.innerText); ev.target.textContent = '✓ Copiado'; } catch (err) { ev.target.textContent = 'No se pudo copiar'; } });
  KA.rellenarForm(f, KA.cargar('contrato-borrador', null));
  KA.selectorVivienda(document.getElementById('selector-vivienda'), (v) => {
    if (!v) return;
    const c = v.casero || {}, i = v.inquilino || {}, val = (x) => (x ? String(x).replace('.', ',') : '');
    KA.rellenarForm(f, { tipo: v.tipo === 'otro' ? 'habitual' : v.tipo, direccion: v.direccion || '', catastro: v.catastro || '', caseroNombre: c.nombre || '', caseroDni: c.dni || '', caseroEmail: c.email || '', juridica: !!c.juridica, inquilinoNombre: i.nombre || '', inquilinoDni: i.dni || '', inquilinoEmail: i.email || '', renta: val(v.renta), fianza: val(v.fianza), garantia: val(v.garantia) || '0', inicio: (v.contrato && v.contrato.firma) || '', duracion: (v.contrato && v.contrato.duracionMeses) || 12, dia: v.diaPago || 7 });
    pintar();
  });
  pintar();
})();
