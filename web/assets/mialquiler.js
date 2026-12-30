/* Kit del Alquiler — «Mi alquiler»: expediente de cada vivienda (casero o inquilino). */
(function () {
  'use strict';
  const KA = window.KA;
  const app = document.getElementById('app');
  const e = KA.esc;
  const hoy = KA.hoy();
  const MES_ACT = KA.ym(hoy);
  const NUMERICOS = ['renta', 'fianza', 'garantia', 'diaPago', 'rentaPisoEntero','contrato.duracionMeses', 'contrato.fijo', 'compra.precio', 'compra.gastos', 'compra.reforma', 'compra.cuotaHipoteca', 'compra.valorConstruccion'];
  const CATEGORIAS = ['IBI', 'Comunidad', 'Seguro', 'Reparación y conservación', 'Intereses de la hipoteca', 'Suministros', 'Gestoría y abogados', 'Tasa de basuras', 'Mobiliario', 'Otros'];

  /* ---------- utilidades ---------- */
  const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const set = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach((k) => { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };
  const aplanar = (o, pre = '', out = {}) => { Object.keys(o || {}).forEach((k) => { const v = o[k]; const p = pre ? pre + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) aplanar(v, p, out); else if (!Array.isArray(v)) out[p] = v; }); return out; };
  const numTxt = (n) => (n == null || n === '' || !Number.isFinite(+n) ? '' : String(n).replace('.', ','));
  const esCasero = (v) => v.rol !== 'inquilino';
  const rentaTotal = (v) => (+v.renta || 0) + (v.gastos || []).reduce((s, g) => s + (+g.importe || 0), 0);
  const ir = (h) => { location.hash = h; };
  const uid = () => Math.random().toString(36).slice(2, 10);

  /* ---------- varios inquilinos en una vivienda ---------- */
  const personas = (v) => KA.inquilinosDe(v);
  const compartida = (v) => KA.esCompartida(v);
  const gastosMes = (v) => (v.gastos || []).reduce((s, g) => s + (+g.importe || 0), 0);
  const diasEn = (p, ym) => { const [y, m] = ym.split('-').map(Number); return KA.prorrateo(1, y, m - 1, KA.parseFecha(p.entrada), KA.parseFecha(p.salida), 'real'); };
  const activoEn = (p, ym) => diasEn(p, ym).dias > 0;
  const pagoPersona = (v, ym, p) => ((v.pagos && v.pagos[ym] && v.pagos[ym].personas) || {})[p.id] || {};
  /** Lo que se espera que pague una persona en un mes: su renta más su parte de los gastos, y solo sus días si entra o sale ese mes. */
  function esperado(v, p, ym) {
    const pr = diasEn(p, ym);
    if (!pr.dias) return 0;
    const activos = personas(v).filter((q) => activoEn(q, ym)).length || 1;
    const base = KA.rentaPersona(v, p) + gastosMes(v) / activos;
    return KA.redondear(base * (pr.completo ? 1 : pr.cuenta / pr.base), 2);
  }
  /** Calcula el estado del mes (y lo cobrado) a partir de lo que ha pagado cada persona. */
  function resumirMes(v, ym) {
    const P = v.pagos[ym]; if (!P || !P.personas) return;
    const act = personas(v).filter((p) => activoEn(p, ym));
    const est = act.map((p) => (P.personas[p.id] || {}).estado || '');
    P.importe = KA.redondear(act.reduce((s, p) => { const x = P.personas[p.id] || {}; return s + (x.estado === 'pagado' || x.estado === 'parcial' ? (+x.importe || 0) : 0); }, 0), 2);
    if (!act.length || est.every((s) => !s)) P.estado = '';
    else if (est.every((s) => s === 'pagado')) P.estado = 'pagado';
    else if (est.some((s) => s === 'atrasado')) P.estado = 'atrasado';
    else if (est.some((s) => s === 'pagado' || s === 'parcial')) P.estado = 'parcial';
    else P.estado = 'pendiente';
  }

  function hitos(v) {
    const c = v.contrato || {};
    const firma = KA.parseFecha(c.firma);
    const l = firma ? KA.hitosContrato({ firma, duracionMeses: +c.duracionMeses || 12, juridica: !!(v.casero && v.casero.juridica), temporal: v.tipo === 'temporal', tensionada: v.tensionada || 'nose', granTenedor: !!(v.casero && v.casero.granTenedor), clausulaNecesidad: !!c.clausulaNecesidad }) : [];
    if (c.clausula === 'ninguna') l.forEach((h) => { if (h.tipo === 'renta' && /actualización/.test(h.titulo)) h.texto = 'El contrato no prevé actualizar la renta: no se puede subir.'; });
    const extra = (f, t, x) => { const d = KA.parseFecha(f); if (d) l.push({ fecha: d, titulo: t, texto: x, tipo: 'clave' }); };
    const seg = v.seguro || {};
    extra(seg.vence, 'Vence el seguro' + (seg.compania ? ' (' + seg.compania + ')' : ''), 'Revisa la renovación y el precio.');
    extra(v.caldera && v.caldera.proxima, 'Revisión de la caldera o calentador', 'Las revisiones periódicas son obligatorias según el tipo de instalación.');
    extra(v.certificado && v.certificado.vence, 'Caduca el certificado energético', 'Dura 10 años (5 si la letra es G). Hace falta para anunciar y alquilar.');
    return l.sort((a, b) => a.fecha - b.fecha);
  }

  function mesesPagos(v) {
    const firma = KA.parseFecha(v.contrato && v.contrato.firma);
    let ini = firma ? KA.ym(firma) : KA.ymSumar(MES_ACT, -5);
    const tope = KA.ymSumar(MES_ACT, -23);
    if (ini < tope) ini = tope;
    const out = []; let ym = ini;
    while (ym <= MES_ACT) { out.push(ym); ym = KA.ymSumar(ym, 1); }
    return out.reverse();
  }

  /* ---------- semáforo de riesgo y «qué hacer ahora» ---------- */
  function riesgo(v) {
    const it = []; const cas = esCasero(v);
    const L = (t, tab) => ({ txt: t, href: `#v=${v.id}&t=${tab}` });
    const firma = KA.parseFecha(v.contrato && v.contrato.firma);
    if (firma) {
      const pasados = mesesPagos(v).filter((m) => m < MES_ACT && m >= KA.ym(firma));
      const st = (m) => (v.pagos && v.pagos[m] && v.pagos[m].estado) || 'sin';
      const desde = v.creado ? KA.ym(new Date(v.creado)) : '0000-00';
      const malos = pasados.filter((m) => st(m) === 'atrasado' || st(m) === 'parcial');
      // Solo se avisa de meses sin marcar desde que la vivienda se añadió a la app (o marcados como pendientes a mano)
      const sin = pasados.filter((m) => st(m) === 'pendiente' || (st(m) === 'sin' && m >= desde));
      if (malos.length) it.push({ n: 'rojo', txt: cas ? `Impago: ${malos.length} mes(es) atrasado(s) o cobrado(s) a medias.` : `Tienes ${malos.length} mes(es) sin pagar del todo.`, acc: L('Ver pagos', 'pagos'), guia: 'impago' });
      if (sin.length) it.push({ n: 'ambar', txt: `${sin.length} mes(es) anteriores sin marcar como ${cas ? 'cobrados' : 'pagados'}.`, acc: L('Marcar pagos', 'pagos') });
      if (st(MES_ACT) !== 'pagado' && hoy.getDate() > (+v.diaPago || 7) + 3) it.push({ n: 'ambar', txt: `Este mes aún no consta como ${cas ? 'cobrado' : 'pagado'}.`, acc: L('Marcar el pago', 'pagos') });
    } else it.push({ n: 'ambar', txt: 'Falta la fecha del contrato.', acc: L('Completar datos', 'datos') });
    const cl = v.contrato && v.contrato.clausula;
    if (!cl || cl === 'nose') it.push({ n: 'ambar', txt: 'No está claro qué dice el contrato sobre subir la renta.', acc: L('Analizar el contrato', 'datos') });
    if (!(+v.fianza > 0)) it.push({ n: cas ? 'rojo' : 'ambar', txt: 'La fianza no está documentada.', acc: L('Añadir la fianza', 'datos') });
    else if (cas && !(v.fianzaDepositada && v.fianzaDepositada.si) && v.tipo !== 'otro') it.push({ n: 'ambar', txt: 'No consta que hayas depositado la fianza en el organismo de tu comunidad autónoma (obligatorio en la mayoría).', acc: L('Marcarlo', 'datos') });
    if (compartida(v)) {
      personas(v).forEach((p, i) => {
        const s = KA.parseFecha(p.salida); if (!s) return;
        const d = KA.diasEntre(hoy, s);
        if (d >= 0 && d <= 45) it.push({ n: 'ambar', txt: `${e(KA.nombrePersona(p, i))} se va el ${KA.fechaCorta(s)}: firmad el acta de salida${v.compartido === 'habitaciones' ? ' de su habitación y devuélvele su fianza en un mes' : ' y un anexo al contrato'}.`, acc: L('Ver los inquilinos', 'datos') });
      });
      const suma = personas(v).reduce((s, p) => s + (+p.renta || 0), 0);
      if (v.compartido === 'habitaciones' && +v.rentaPisoEntero > 0 && suma > +v.rentaPisoEntero + 0.01) it.push({ n: 'rojo', txt: `Las habitaciones suman ${KA.eur(suma)} al mes, más que la renta del piso entero (${KA.eur(+v.rentaPisoEntero)}). La ley no lo permite (art. 17.9 LAU).`, acc: L('Revisar las rentas', 'datos') });
    }
    const rep = (v.reparaciones || []).filter((r) => r.estado !== 'hecha');
    if (rep.some((r) => r.urgente)) it.push({ n: 'rojo', txt: 'Hay una reparación urgente pendiente.', acc: L('Ver reparaciones', 'docs'), guia: 'averia' });
    else if (rep.length) it.push({ n: 'ambar', txt: `${rep.length} reparación(es) pendiente(s).`, acc: L('Ver reparaciones', 'docs'), guia: 'averia' });
    if (!((v.inventario && v.inventario.estancias || []).length) && !(v.actas || []).some((a) => a.tipo === 'entrada')) it.push({ n: 'ambar', txt: 'Falta el inventario o acta de entrada con fotos. Es tu mejor prueba para la fianza.', acc: L('Hacer el inventario', 'inventario') });
    (v.comunicaciones || []).filter((c) => c.pendiente).forEach((c) => it.push({ n: 'ambar', txt: `Comunicación pendiente: ${c.resumen}`, acc: L('Ver comunicaciones', 'docs') }));
    hitos(v).forEach((h) => {
      const d = KA.diasEntre(hoy, h.fecha);
      if (h.tipo !== 'normal' && d >= 0 && d <= 45) it.push({ n: 'ambar', txt: `${d === 0 ? 'Hoy' : 'En ' + d + ' días'}: ${h.titulo}.`, acc: L('Ver fechas', 'fechas'), guia: h.tipo === 'renta' ? 'subida' : 'fin' });
      if (h.tipo === 'clave' && d < 0 && d > -60 && /Vence|Caduca|Revisión/.test(h.titulo)) it.push({ n: 'ambar', txt: `${h.titulo}: fue el ${KA.fechaCorta(h.fecha)}.`, acc: L('Actualizar la fecha', 'datos') });
    });
    const color = it.some((x) => x.n === 'rojo') ? 'rojo' : it.length ? 'ambar' : 'verde';
    it.sort((a, b) => (a.n === 'rojo' ? 0 : 1) - (b.n === 'rojo' ? 0 : 1));
    return { color, items: it };
  }
  const chipColor = { verde: '<span class="chip verde">● Todo en orden</span>', ambar: '<span class="chip ambar">● Revisar</span>', rojo: '<span class="chip rojo">● Atención</span>' };

  /* ---------- PANEL ---------- */
  function vistaPanel() {
    const l = KA.viviendas();
    if (!l.length) {
      app.innerHTML = `
        <h1>Mi alquiler</h1>
        <div class="tarjeta" style="text-align:center;padding:36px 22px">
          <div class="icono-grande">${KA.svg('casa', 48)}</div>
          <h2 style="margin-top:8px">Guarda aquí todo sobre tu alquiler</h2>
          <p class="estrecho" style="margin:0 auto 18px">Pagos, recibos, fechas importantes, fotos del piso, documentos y avisos. Tanto si eres el <b>casero</b> como si eres el <b>inquilino</b>. Gratis y sin registrarte.</p>
          <a class="boton grande" href="#nueva">Añadir mi vivienda</a>
          <div class="botones" style="justify-content:center"><label class="boton-texto" style="cursor:pointer">o restaurar una copia de seguridad<input type="file" accept=".json,application/json" id="imp" hidden></label></div>
        </div>
        <div class="rejilla" style="margin-top:20px">
          <div class="tarjeta"><div class="icono">${KA.svg('panel')}</div><h3>Semáforo</h3><p>Te dice en un vistazo si todo está en orden y qué hacer ahora.</p></div>
          <div class="tarjeta"><div class="icono">${KA.svg('calendario')}</div><h3>Fechas y avisos</h3><p>Subidas, prórrogas, preavisos, seguro, caldera… y añádelos a tu calendario.</p></div>
          <div class="tarjeta"><div class="icono">${KA.svg('euro')}</div><h3>Pagos y gastos</h3><p>Marca cada mes, crea recibos y descarga los gastos para la gestoría.</p></div>
          <div class="tarjeta"><div class="icono">${KA.svg('camara')}</div><h3>Inventario y actas</h3><p>Fotos y estado del piso al entrar y al salir: la mejor prueba para la fianza.</p></div>
        </div>`;
      enlazarImportar();
      return;
    }
    const cas = l.filter(esCasero), inq = l.filter((v) => !esCasero(v));
    const pagadoMes = (v) => v.pagos && v.pagos[MES_ACT] && v.pagos[MES_ACT].estado === 'pagado';
    const ingresos = cas.reduce((s, v) => s + rentaTotal(v), 0);
    const cobrado = cas.filter(pagadoMes).reduce((s, v) => s + (+(v.pagos[MES_ACT].importe) || rentaTotal(v)), 0);
    const pendiente = cas.filter((v) => !pagadoMes(v)).reduce((s, v) => s + rentaTotal(v), 0);
    const avisos = [];
    l.forEach((v) => riesgo(v).items.forEach((x) => avisos.push(Object.assign({ v }, x))));
    const kpis = [];
    if (cas.length) kpis.push(['Ingresos al mes', KA.eur(ingresos), '#1d2522'], [`Cobrado en ${KA.MESES[hoy.getMonth()]}`, KA.eur(cobrado), '#1e8e3e'], ['Pendiente de cobro', KA.eur(pendiente), pendiente > 0 ? '#c25e00' : '#1d2522']);
    const rent = cas.map((v) => rentabilidad(v)).filter((x) => x != null);
    if (rent.length) kpis.push(['Rentabilidad neta media', KA.pct(rent.reduce((a, b) => a + b, 0) / rent.length, 1), '#1d2522']);
    if (inq.length) kpis.push(['Pagas de alquiler al mes', KA.eur(inq.reduce((s, v) => s + rentaTotal(v), 0)), '#1d2522']);
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin-bottom:0">Mi alquiler</h1><a class="boton" href="#nueva">Añadir vivienda</a></div>
      <p class="fuente">${l.length} vivienda(s) guardada(s) en este dispositivo.</p>
      <div class="kpis">${kpis.map((k) => `<div class="kpi"><span>${k[0]}</span><b style="color:${k[2]}">${k[1]}</b></div>`).join('')}</div>
      <h2>Próximos avisos</h2>
      ${avisos.length ? `<ul class="lista-check tarjeta" style="padding:6px 18px">${avisos.slice(0, 8).map((a) => `<li><span class="luz-mini ${a.n === 'rojo' ? 'mal' : 'ojo'}"></span><div><b>${e(KA.nombreVivienda(a.v))}:</b> ${a.txt} <a href="${a.acc.href}">${a.acc.txt} →</a></div></li>`).join('')}</ul>` : '<div class="semaforo verde"><span class="luz">✓</span><div>No hay nada pendiente. ¡Todo en orden!</div></div>'}
      <h2>Mis viviendas</h2>
      <div class="rejilla">${l.map((v) => {
        const r = riesgo(v); const pm = pagadoMes(v);
        return `<a class="tarjeta" href="#v=${e(v.id)}">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><h3 style="margin:0">${e(KA.nombreVivienda(v))}</h3>${chipColor[r.color]}</div>
          <p class="fuente" style="margin:4px 0 10px">${esCasero(v) ? 'Soy el casero' : 'Soy el inquilino'}${compartida(v) ? ' · ' + personas(v).length + ' inquilinos' : ''}${v.direccion ? ' · ' + e(v.direccion) : ''}</p>
          <b style="font-size:1.3rem">${KA.eur(rentaTotal(v))}</b> <span class="fuente">al mes</span><br>
          <span class="chip ${pm ? 'verde' : 'ambar'}" style="margin-top:8px">${pm ? (esCasero(v) ? 'Cobrado' : 'Pagado') : 'Pendiente'} ${KA.MESES[hoy.getMonth()]}</span>
        </a>`;
      }).join('')}</div>
      <h2>Copia de seguridad y calendario</h2>
      <div class="botones">
        <button class="boton secundario" type="button" id="exp">Descargar copia de seguridad</button>
        <label class="boton secundario" style="cursor:pointer">Restaurar una copia<input type="file" accept=".json,application/json" id="imp" hidden></label>
        <button class="boton secundario" type="button" id="ics-todo">Añadir todas las fechas a mi calendario</button>
      </div>
      <p class="ayuda">La copia incluye fotos y documentos. Guárdala en tu nube o en un pendrive. Puedes abrirla en otro móvil u ordenador con «Restaurar».</p>`;
    document.getElementById('exp').addEventListener('click', exportar);
    document.getElementById('ics-todo').addEventListener('click', () => {
      const ev = [];
      l.forEach((v) => hitos(v).filter((h) => h.fecha >= hoy).forEach((h) => ev.push({ fecha: h.fecha, titulo: `${KA.nombreVivienda(v)}: ${h.titulo}`, texto: h.texto })));
      if (!ev.length) { alert('No hay fechas futuras todavía. Completa la fecha del contrato de tus viviendas.'); return; }
      KA.descargarICS(ev, 'mi-alquiler-fechas');
    });
    enlazarImportar();
  }

  function rentabilidad(v) {
    const c = v.compra || {};
    const inv = (+c.precio || 0) + (+c.gastos || 0) + (+c.reforma || 0);
    if (!inv) return null;
    const ingresos = (+v.renta || 0) * 12;
    const gastos = gastosAnio(v, hoy.getFullYear() - 1).total || gastosAnio(v, hoy.getFullYear()).total;
    return ((ingresos - gastos) / inv) * 100;
  }
  function gastosAnio(v, anio) {
    const l = (v.movimientos || []).filter((m) => (m.fecha || '').startsWith(String(anio)));
    const porCat = {}; l.forEach((m) => { porCat[m.categoria] = (porCat[m.categoria] || 0) + (+m.importe || 0); });
    return { lista: l, porCat, total: l.reduce((s, m) => s + (+m.importe || 0), 0) };
  }

  /* ---------- ALTA (asistente) ---------- */
  function vistaNueva() {
    app.innerHTML = `<p><a href="#">← Volver</a></p><h1>Añadir una vivienda</h1><section class="tarjeta" id="asis"></section>`;
    KA.asistente(document.getElementById('asis'), {
      pasos: [
        { id: 'rol', pregunta: '¿Quién eres en este alquiler?', tipo: 'opciones', opciones: [{ v: 'casero', t: 'Soy el casero', sub: 'Alquilo mi vivienda' }, { v: 'inquilino', t: 'Soy el inquilino', sub: 'Vivo de alquiler' }] },
        { id: 'alias', pregunta: '¿Cómo quieres llamar a esta vivienda?', ayuda: 'Un nombre corto para reconocerla. Por ejemplo: «Piso de la calle Mayor».', tipo: 'texto', placeholder: 'Piso de la calle Mayor' },
        { id: 'tipo', pregunta: '¿Qué tipo de alquiler es?', tipo: 'opciones', opciones: [
          { v: 'habitual', t: 'Vivienda para vivir', sub: 'El caso normal' },
          { v: 'temporal', t: 'De temporada', sub: 'Por estudios, trabajo temporal…' },
          { v: 'habitacion', t: 'Una habitación' },
          { v: 'otro', t: 'Local, oficina u otro uso' }] },
        { id: 'personas', si: (r) => r.rol === 'casero' && r.tipo !== 'otro', pregunta: '¿Cuántos inquilinos viven en la vivienda?', ayuda: 'Por ejemplo, en un piso de estudiantes viven varios.', tipo: 'opciones', opciones: [
          { v: 'uno', t: 'Uno', sub: 'O una familia o pareja' },
          { v: 'conjunto', t: 'Varios, con un solo contrato', sub: 'Todos firman el mismo' },
          { v: 'habitaciones', t: 'Varios, un contrato por habitación', sub: 'Cada uno firma el suyo' }] },
        { id: 'cuantos', si: (r) => r.personas === 'conjunto' || r.personas === 'habitaciones', pregunta: '¿Cuántas personas viven en el piso?', tipo: 'numero', placeholder: 'Ej.: 5', validar: (x) => { const k = KA.leerNumero(x); return Number.isFinite(k) && k >= 2 && k <= 12 ? null : 'Escribe un número entre 2 y 12.'; } },
        { id: 'renta', pregunta: '¿Cuánto es el alquiler al mes?', ayuda: 'Solo la renta, sin comunidad ni suministros. Si alquilas por habitaciones, la suma de todas: luego puedes poner la de cada una.', tipo: 'numero', placeholder: 'Ej.: 850', validar: KA.validarNumero(1) },
        { id: 'firma', pregunta: '¿Qué día se firmó el contrato?', tipo: 'fecha', validar: KA.validarFecha },
        { id: 'duracion', pregunta: '¿Cuánto dura el contrato?', ayuda: 'Lo que pone el contrato, aunque luego se pueda prorrogar.', tipo: 'opciones', opciones: [
          { v: '6', t: '6 meses' }, { v: '12', t: '1 año' }, { v: '36', t: '3 años' }, { v: '60', t: '5 años' }, { v: '84', t: '7 años' }, { v: 'otra', t: 'Otra duración' }] },
        { id: 'duracionMeses', si: (r) => r.duracion === 'otra', pregunta: '¿Cuántos meses dura?', tipo: 'numero', placeholder: 'Ej.: 24', validar: KA.validarNumero(1) },
        { id: 'clausula', pregunta: '¿Qué dice el contrato sobre subir el alquiler cada año?', ayuda: 'Busca «actualización», «IPC» o «IRAV». Si no lo sabes, luego puedes pegar el texto del contrato y lo miramos.', tipo: 'opciones', opciones: [
          { v: 'ipc', t: 'Que sube con el IPC' }, { v: 'irav', t: 'Que sube con el IRAV' }, { v: 'generica', t: 'Que sube, pero no dice cuánto' },
          { v: 'fijo', t: 'Un % fijo cada año' }, { v: 'ninguna', t: 'No dice nada de subir' }, { v: 'nose', t: 'No lo sé' }] },
        { id: 'fijo', si: (r) => r.clausula === 'fijo', pregunta: '¿Qué porcentaje fijo?', tipo: 'numero', placeholder: 'Ej.: 3', validar: KA.validarNumero(0) },
        { id: 'fianza', pregunta: '¿Cuánto se dejó de fianza?', ayuda: 'En vivienda la ley dice una mensualidad. Escribe lo que se pagó realmente.', tipo: 'numero', defecto: (r) => r.renta, validar: KA.validarNumero(0) },
        { id: 'juridica', pregunta: '¿El casero es una empresa?', ayuda: 'Por ejemplo, una sociedad (S.L., S.A.) o un fondo. Cambia la duración mínima del contrato.', tipo: 'opciones', opciones: [{ v: 'no', t: 'No, es una persona' }, { v: 'si', t: 'Sí, es una empresa' }] },
        { id: 'tensionada', pregunta: '¿La vivienda está en una zona tensionada?', ayuda: 'Son zonas con alquileres muy caros declaradas oficialmente (sobre todo en Cataluña, País Vasco, Navarra y algunos municipios de Asturias y Galicia).', tipo: 'opciones', opciones: [{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }, { v: 'nose', t: 'No lo sé' }] },
        { id: 'otroNombre', si: (r) => !(r.personas === 'conjunto' || r.personas === 'habitaciones'), opcional: true, pregunta: '', tipo: 'texto', placeholder: 'Nombre y apellidos' }
      ].map((p) => (p.id === 'otroNombre' ? Object.assign(p, { pregunta: '¿Cómo se llama la otra persona? (opcional)', ayuda: 'El inquilino si eres el casero, o el casero si eres el inquilino. Sirve para rellenar recibos y cartas.' }) : p)),
      alTerminar: (r) => {
        const v = {
          id: KA.nuevoId(), rol: r.rol, alias: r.alias, tipo: r.tipo, tensionada: r.tensionada, renta: KA.leerNumero(r.renta), fianza: KA.leerNumero(r.fianza),
          casero: { juridica: r.juridica === 'si' }, inquilino: {},
          contrato: { firma: r.firma, duracionMeses: r.duracion === 'otra' ? KA.leerNumero(r.duracionMeses) : +r.duracion, clausula: r.clausula, fijo: KA.leerNumero(r.fijo) || '' },
          diaPago: 7, pagos: {}, movimientos: [], comunicaciones: [], reparaciones: [], inventario: { estancias: [], contadores: {} }, actas: [], creado: new Date().toISOString()
        };
        if (r.otroNombre) { if (r.rol === 'casero') v.inquilino.nombre = r.otroNombre; else v.casero.nombre = r.otroNombre; }
        if (r.personas === 'conjunto' || r.personas === 'habitaciones') {
          const N = Math.min(12, Math.max(2, Math.round(KA.leerNumero(r.cuantos) || 2)));
          const hab = r.personas === 'habitaciones';
          v.compartido = r.personas;
          v.inquilinos = Array.from({ length: N }, (_, i) => ({ id: 'p' + uid(), nombre: '', dni: '', habitacion: hab ? 'Habitación ' + (i + 1) : '', renta: hab ? KA.redondear(v.renta / N, 2) : '', fianza: hab && Number.isFinite(v.fianza) ? KA.redondear(v.fianza / N, 2) : '', entrada: '', salida: '' }));
        }
        KA.guardarVivienda(v);
        KA.guardar('activa', v.id);
        ir(`v=${v.id}&t=resumen&nueva=1`);
      }
    });
  }

  /* ---------- FICHA DE VIVIENDA ---------- */
  const PESTANAS = [['resumen', 'Resumen'], ['fechas', 'Fechas'], ['pagos', 'Pagos'], ['gastos', 'Gastos'], ['inventario', 'Inventario'], ['docs', 'Documentos'], ['datos', 'Datos']];
  function vistaVivienda(v, tab) {
    const r = riesgo(v);
    app.innerHTML = `
      <p><a href="#">← Todas mis viviendas</a></p>
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center">
        <div><h1 style="margin-bottom:0">${e(KA.nombreVivienda(v))}</h1><p class="fuente" style="margin:4px 0">${esCasero(v) ? 'Soy el casero' : 'Soy el inquilino'}${v.direccion ? ' · ' + e(v.direccion) : ''}</p></div>
        ${chipColor[r.color]}
      </div>
      <div class="pestanas" role="tablist">${PESTANAS.map(([id, t]) => `<button role="tab" type="button" data-tab="${id}" aria-selected="${id === tab}">${t}</button>`).join('')}</div>
      <div id="contenido"></div>`;
    app.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => ir(`v=${v.id}&t=${b.dataset.tab}`)));
    const c = document.getElementById('contenido');
    ({ resumen: tabResumen, fechas: tabFechas, pagos: tabPagos, gastos: tabGastos, inventario: tabInventario, docs: tabDocs, datos: tabDatos }[tab] || tabResumen)(v, c, r);
  }

  function tabResumen(v, c, r) {
    const nueva = /nueva=1/.test(location.hash);
    const hs = hitos(v).filter((h) => h.fecha >= hoy);
    const proxAct = hs.find((h) => h.tipo === 'renta');
    const finOb = hs.find((h) => /Fin de la prórroga obligatoria|Fin del contrato temporal/.test(h.titulo));
    const titulo = { verde: 'Todo en orden', ambar: 'Hay cosas que revisar', rojo: 'Necesita atención' }[r.color];
    const raiz = KA.RAIZ; const qv = `?vivienda=${encodeURIComponent(v.id)}`;
    const acciones = [
      ['subida', 'Calcular la subida', `${raiz}subida-alquiler/${qv}`],
      ['recibo', esCasero(v) ? 'Crear recibos' : 'Ver recibos', `${raiz}recibo-alquiler/${qv}`],
      ['carta', 'Escribir una carta', `${raiz}modelos-cartas/${qv}`],
      ['cartera', 'Fianza y garantías', `${raiz}fianza/${qv}`]
    ];
    if (esCasero(v)) acciones.push(['barras', 'Rentabilidad', `${raiz}rentabilidad-alquiler/${qv}`]);
    acciones.push(['salvavidas', '¿Tienes un problema?', `${raiz}que-hacer/`]);
    c.innerHTML = `
      ${nueva ? '<div class="aviso info"><b>Vivienda guardada.</b> ' + (compartida(v) ? 'Escribe el nombre de cada inquilino' + (v.compartido === 'habitaciones' ? ', su habitación y lo que paga' : '') + ' en la pestaña' : 'Para sacarle todo el partido, completa los datos o pega el texto del contrato en la pestaña') + ' <a href="#v=' + e(v.id) + '&t=datos">Datos</a>.</div>' : ''}
      <div class="semaforo ${r.color}"><span class="luz">${{ verde: '✓', ambar: '!', rojo: '!' }[r.color]}</span><div>${titulo}<small>${r.items.length ? r.items.length + ' cosa(s) que mirar' : 'No hay nada pendiente.'}</small></div></div>
      ${r.items.length ? `<h2>Qué hacer ahora</h2><ul class="lista-check tarjeta" style="padding:6px 18px">${r.items.map((x) => `<li><span class="luz-mini ${x.n === 'rojo' ? 'mal' : 'ojo'}"></span><div>${x.txt}<br><a href="${x.acc.href}">${x.acc.txt} →</a>${x.guia ? ` · <a href="${raiz}que-hacer/#${x.guia}">Guía paso a paso</a>` : ''}</div></li>`).join('')}</ul>` : ''}
      ${compartida(v) ? (() => {
        const l = personas(v); const est = { pagado: 'Cobrado', pendiente: 'Pendiente', parcial: 'A medias', atrasado: 'Atrasado' };
        return `<h2>Inquilinos (${l.length})</h2><div class="tabla-scroll"><table><thead><tr><th>Nombre</th><th>${v.compartido === 'habitaciones' ? 'Habitación' : 'Parte'}</th><th class="num">Al mes</th><th>Fechas</th><th>${KA.MESES[hoy.getMonth()]}</th></tr></thead><tbody>
          ${l.map((p, i) => { const x = pagoPersona(v, MES_ACT, p); const ent = KA.parseFecha(p.entrada), sal = KA.parseFecha(p.salida); return `<tr><td>${e(KA.nombrePersona(p, i))}</td><td>${v.compartido === 'habitaciones' ? e(p.habitacion || '—') : (+p.parte > 0 ? KA.num(+p.parte) + ' %' : 'a partes iguales')}</td><td class="num">${KA.eur(KA.rentaPersona(v, p) + gastosMes(v) / l.length)}</td><td>${ent ? 'Entra ' + KA.fechaCorta(ent) : ''}${ent && sal ? '<br>' : ''}${sal ? 'Sale ' + KA.fechaCorta(sal) : ''}${!ent && !sal ? '—' : ''}</td><td>${activoEn(p, MES_ACT) ? (est[x.estado] || 'Sin marcar') : 'No vive este mes'}</td></tr>`; }).join('')}</tbody></table></div>
          <p class="fuente">${v.compartido === 'habitaciones' ? 'Un contrato por habitación.' : 'Un solo contrato para todos.'} <a href="#v=${e(v.id)}&t=datos">Cambiar los inquilinos</a> · <a href="${KA.RAIZ}piso-compartido/">Cómo funciona un piso compartido</a></p>`;
      })() : ''}
      <h2>Lo más importante</h2>
      <div class="kpis">
        <div class="kpi"><span>${esCasero(v) ? 'Cobras' : 'Pagas'} al mes</span><b>${KA.eur(rentaTotal(v))}</b></div>
        <div class="kpi"><span>Fianza</span><b>${+v.fianza > 0 ? KA.eur(+v.fianza) : '—'}</b></div>
        <div class="kpi"><span>Próxima actualización</span><b style="font-size:1.1rem">${proxAct ? KA.fechaCorta(proxAct.fecha) : '—'}</b></div>
        <div class="kpi"><span>${v.tipo === 'temporal' ? 'Fin del contrato' : 'Fin de la duración mínima'}</span><b style="font-size:1.1rem">${finOb ? KA.fechaCorta(finOb.fecha) : '—'}</b></div>
      </div>
      <h2>Herramientas para esta vivienda</h2>
      <div class="botones-grandes">${acciones.map((a) => `<a class="opcion-grande" style="text-decoration:none" href="${a[2]}"><span class="opcion-icono">${KA.svg(a[0])}</span><span>${a[1]}</span></a>`).join('')}</div>`;
  }

  function tabFechas(v, c) {
    const hs = hitos(v);
    if (!hs.length) { c.innerHTML = `<div class="aviso ojo">Añade la fecha del contrato en <a href="#v=${e(v.id)}&t=datos">Datos</a> para ver todas las fechas importantes.</div>`; return; }
    const prox = hs.find((h) => h.fecha >= hoy);
    c.innerHTML = `
      <div class="botones" style="margin-bottom:16px"><button class="boton" type="button" id="ics">Añadir las próximas fechas a mi calendario</button>${KA.botonImprimir('#imp-fechas', 'Fechas importantes de ' + KA.nombreVivienda(v))}</div>
      <p class="ayuda">Descarga un archivo que se abre con el calendario del móvil o del ordenador (Google, Apple, Outlook). Te avisará una semana antes de cada fecha.</p>
      <div id="imp-fechas"><h2 class="print-only">Fechas importantes · ${e(KA.nombreVivienda(v))}</h2><ol class="linea tarjeta" style="padding-top:16px">${hs.map((h) => `<li class="${h.fecha < hoy ? 'pasado' : h === prox ? 'proximo' : ''}"><span class="fecha">${KA.fechaTexto(h.fecha)}</span>${h === prox ? ' <span class="chip ambar">Lo próximo</span>' : ''}<br><b>${e(h.titulo)}</b><br><span class="fuente">${h.texto}</span></li>`).join('')}</ol>
      <p class="fuente">Fechas calculadas con la LAU vigente (revisión ${KA.REVISION_LEGAL}). Para contratos firmados antes del 6/03/2019 las duraciones mínimas eran distintas (3 años).</p></div>`;
    document.getElementById('ics').addEventListener('click', () => {
      const ev = hs.filter((h) => h.fecha >= hoy).map((h) => ({ fecha: h.fecha, titulo: `${KA.nombreVivienda(v)}: ${h.titulo}`, texto: h.texto }));
      KA.descargarICS(ev, 'fechas-' + (v.alias || 'alquiler').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    });
  }

  function tabPagosCompartido(v, c) {
    const meses = mesesPagos(v);
    const l = personas(v);
    const ESTADOS = [['pagado', 'Cobrado'], ['pendiente', 'Pendiente'], ['parcial', 'A medias'], ['atrasado', 'Atrasado']];
    const anio = String(hoy.getFullYear());
    let cobradoAnio = 0, debe = 0; const debePor = {};
    meses.forEach((m) => l.forEach((p) => {
      if (!activoEn(p, m)) return;
      const x = pagoPersona(v, m, p), esp = esperado(v, p, m);
      const pag = x.estado === 'pagado' || x.estado === 'parcial' ? (+x.importe || 0) : 0;
      if (m.startsWith(anio)) cobradoAnio += pag;
      if (m < MES_ACT && x.estado !== 'pagado') { const d = Math.max(0, esp - pag); debe += d; debePor[p.id] = (debePor[p.id] || 0) + d; }
    }));
    c.innerHTML = `
      <div class="kpis"><div class="kpi"><span>Cobrado en ${anio}</span><b>${KA.eur(cobradoAnio)}</b></div>
        <div class="kpi"><span>Meses anteriores sin cobrar</span><b style="color:${debe > 0 ? 'var(--rojo)' : 'inherit'}">${KA.eur(debe)}</b></div></div>
      ${debe > 0 ? `<p class="fuente">Lo que falta por persona: ${l.map((p, i) => (debePor[p.id] > 0 ? `${e(KA.nombrePersona(p, i))}: ${KA.eur(debePor[p.id])}` : '')).filter(Boolean).join(' · ')}</p>` : ''}
      <div class="botones"><button class="boton secundario" type="button" id="todos-pagados">Marcar todos los meses anteriores como cobrados</button>${KA.botonImprimir('#tabla-pagos', 'Pagos de ' + KA.nombreVivienda(v))}</div>
      <p class="ayuda" style="margin-top:8px">Cada inquilino tiene su fila. Si alguien entra o se va a mitad de mes, el importe que aparece es el de sus días. Se guarda solo.</p>
      <div class="tabla-scroll" id="tabla-pagos"><table><thead><tr><th>Mes</th><th>Inquilino</th><th>Estado</th><th class="num">Importe</th></tr></thead><tbody>
      ${meses.map((m) => { const act = l.filter((p) => activoEn(p, m)); return act.map((p, j) => { const x = pagoPersona(v, m, p); const color = { pagado: 'verde', pendiente: 'gris', parcial: 'ambar', atrasado: 'rojo' }[x.estado || 'pendiente']; const i = l.indexOf(p); return `<tr>
        ${j === 0 ? `<td rowspan="${act.length}"><b>${KA.mesTexto(m)}</b>${m === MES_ACT ? '<br><span class="chip gris">este mes</span>' : ''}</td>` : ''}
        <td>${e(KA.nombrePersona(p, i))}${p.habitacion ? `<br><span class="fuente">${e(p.habitacion)}</span>` : ''}${diasEn(p, m).completo ? '' : `<br><span class="fuente">${diasEn(p, m).dias} días</span>`}</td>
        <td><select data-mes="${m}" data-p="${e(p.id)}" data-campo="estado" aria-label="Estado de ${e(KA.nombrePersona(p, i))} en ${KA.mesTexto(m)}"><option value="">—</option>${ESTADOS.map(([k, t]) => `<option value="${k}"${x.estado === k ? ' selected' : ''}>${t}</option>`).join('')}</select> <span class="chip ${color}">●</span></td>
        <td class="num"><input type="text" inputmode="decimal" style="max-width:110px;text-align:right" data-mes="${m}" data-p="${e(p.id)}" data-campo="importe" value="${numTxt(x.importe != null ? x.importe : esperado(v, p, m))}" aria-label="Importe"></td></tr>`; }).join(''); }).join('')}
      </tbody></table></div>
      <p class="ayuda">${v.compartido === 'conjunto' ? 'Con un solo contrato, si el contrato dice que son solidarios, puedes reclamar lo que falte a cualquiera de ellos.' : 'Con un contrato por habitación, cada inquilino responde solo de lo suyo.'} Si alguien no paga: habla primero, deja constancia por escrito y consulta la <a href="${KA.RAIZ}que-hacer/#impago">guía de impago</a>.</p>`;
    const guardarCambio = (vv, m, pid, campo, valor) => {
      vv.pagos = vv.pagos || {}; vv.pagos[m] = vv.pagos[m] || {}; vv.pagos[m].personas = vv.pagos[m].personas || {};
      const x = vv.pagos[m].personas[pid] = vv.pagos[m].personas[pid] || {};
      x[campo] = valor;
      const p = personas(vv).find((q) => q.id === pid);
      if (campo === 'estado' && valor === 'pagado' && x.importe == null && p) x.importe = esperado(vv, p, m);
      if (campo === 'estado' && valor) x.fecha = KA.isoFecha(hoy);
      resumirMes(vv, m);
    };
    document.getElementById('todos-pagados').addEventListener('click', () => {
      const vv = KA.vivienda(v.id);
      meses.filter((m) => m < MES_ACT).forEach((m) => personas(vv).forEach((p) => { if (activoEn(p, m) && !pagoPersona(vv, m, p).estado) guardarCambio(vv, m, p.id, 'estado', 'pagado'); }));
      KA.guardarVivienda(vv); vistaVivienda(vv, 'pagos');
    });
    c.querySelectorAll('[data-mes]').forEach((el) => el.addEventListener('change', () => {
      const vv = KA.vivienda(v.id);
      guardarCambio(vv, el.dataset.mes, el.dataset.p, el.dataset.campo, el.dataset.campo === 'importe' ? KA.leerNumero(el.value) : el.value);
      KA.guardarVivienda(vv); vistaVivienda(vv, 'pagos');
    }));
  }

  function tabPagos(v, c) {
    if (compartida(v)) return tabPagosCompartido(v, c);
    const meses = mesesPagos(v);
    const tot = rentaTotal(v);
    const cas = esCasero(v);
    const ESTADOS = [['pagado', cas ? 'Cobrado' : 'Pagado'], ['pendiente', 'Pendiente'], ['parcial', cas ? 'Cobrado a medias' : 'Pagado a medias'], ['atrasado', 'Atrasado']];
    const st = (m) => (v.pagos && v.pagos[m]) || {};
    const anio = String(hoy.getFullYear());
    const cobradoAnio = meses.filter((m) => m.startsWith(anio) && st(m).estado === 'pagado').reduce((s, m) => s + (+st(m).importe || tot), 0);
    const debe = meses.filter((m) => m < MES_ACT && st(m).estado !== 'pagado').reduce((s, m) => s + Math.max(0, tot - (+st(m).importe || 0) * (st(m).estado === 'parcial' ? 1 : 0)), 0);
    c.innerHTML = `
      <div class="kpis"><div class="kpi"><span>${cas ? 'Cobrado' : 'Pagado'} en ${anio}</span><b>${KA.eur(cobradoAnio)}</b></div>
        <div class="kpi"><span>Meses anteriores sin ${cas ? 'cobrar' : 'pagar'}</span><b style="color:${debe > 0 ? 'var(--rojo)' : 'inherit'}">${KA.eur(debe)}</b></div></div>
      <div class="botones"><button class="boton secundario" type="button" id="todos-pagados">Marcar todos los meses anteriores como ${cas ? 'cobrados' : 'pagados'}</button>${KA.botonImprimir('#tabla-pagos', 'Pagos de ' + KA.nombreVivienda(v))}</div>
      <p class="ayuda" style="margin-top:8px">Toca el estado de cada mes. Se guarda solo.</p>
      <div class="tabla-scroll" id="tabla-pagos"><table><thead><tr><th>Mes</th><th>Estado</th><th class="num">Importe</th><th></th></tr></thead><tbody>
      ${meses.map((m) => { const p = st(m); const color = { pagado: 'verde', pendiente: 'gris', parcial: 'ambar', atrasado: 'rojo' }[p.estado || 'pendiente']; return `<tr>
        <td><b>${KA.mesTexto(m)}</b>${m === MES_ACT ? ' <span class="chip gris">este mes</span>' : ''}</td>
        <td><select data-mes="${m}" data-campo="estado" aria-label="Estado de ${KA.mesTexto(m)}"><option value="">—</option>${ESTADOS.map(([k, t]) => `<option value="${k}"${p.estado === k ? ' selected' : ''}>${t}</option>`).join('')}</select> <span class="chip ${color}">●</span></td>
        <td class="num"><input type="text" inputmode="decimal" style="max-width:120px;text-align:right" data-mes="${m}" data-campo="importe" value="${numTxt(p.importe != null ? p.importe : tot)}"></td>
        <td>${cas ? `<a href="${KA.RAIZ}recibo-alquiler/?vivienda=${encodeURIComponent(v.id)}">Recibo</a>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>
      ${cas ? '<p class="ayuda">Si un inquilino no paga: habla primero, deja constancia por escrito y consulta la <a href="' + KA.RAIZ + 'que-hacer/#impago">guía de impago</a>.</p>' : '<p class="ayuda">Guarda siempre el justificante de cada transferencia. Si no te dan recibo, puedes pedirlo (art. 17.4 LAU).</p>'}`;
    document.getElementById('todos-pagados').addEventListener('click', () => {
      const vv = KA.vivienda(v.id); vv.pagos = vv.pagos || {};
      meses.filter((m) => m < MES_ACT).forEach((m) => { if (!vv.pagos[m] || !vv.pagos[m].estado) vv.pagos[m] = { estado: 'pagado', importe: tot }; });
      KA.guardarVivienda(vv); vistaVivienda(vv, 'pagos');
    });
    c.querySelectorAll('[data-mes]').forEach((el) => el.addEventListener('change', () => {
      const vv = KA.vivienda(v.id); vv.pagos = vv.pagos || {};
      const m = el.dataset.mes; vv.pagos[m] = vv.pagos[m] || {};
      vv.pagos[m][el.dataset.campo] = el.dataset.campo === 'importe' ? KA.leerNumero(el.value) : el.value;
      if (el.dataset.campo === 'estado' && el.value === 'pagado' && vv.pagos[m].importe == null) vv.pagos[m].importe = tot;
      if (el.dataset.campo === 'estado' && el.value) vv.pagos[m].fecha = KA.isoFecha(hoy);
      KA.guardarVivienda(vv); vistaVivienda(vv, 'pagos');
    }));
  }

  function tabGastos(v, c) {
    const anios = Array.from(new Set([hoy.getFullYear(), hoy.getFullYear() - 1].concat((v.movimientos || []).map((m) => +(m.fecha || '').slice(0, 4)).filter(Boolean)))).sort((a, b) => b - a);
    const anioSel = +(KA.cargar('anio-gastos', hoy.getFullYear()));
    const g = gastosAnio(v, anioSel);
    const ingresos = Object.keys(v.pagos || {}).filter((m) => m.startsWith(String(anioSel)) && v.pagos[m].estado === 'pagado').reduce((s, m) => s + (+v.pagos[m].importe || 0), 0);
    const cas = esCasero(v);
    c.innerHTML = `
      <div class="campo" style="max-width:200px"><label>Año<select id="anio">${anios.map((a) => `<option${a === anioSel ? ' selected' : ''}>${a}</option>`).join('')}</select></label></div>
      <div id="imp-gastos"><h2 class="print-only">Ingresos y gastos de ${anioSel} · ${e(KA.nombreVivienda(v))}</h2>
      <div class="kpis">
        ${cas ? `<div class="kpi"><span>Ingresos cobrados</span><b>${KA.eur(ingresos)}</b></div>` : ''}
        <div class="kpi"><span>Gastos apuntados</span><b>${KA.eur(g.total)}</b></div>
        ${cas ? `<div class="kpi"><span>Diferencia</span><b>${KA.eur(ingresos - g.total)}</b></div>` : ''}
      </div>
      <details class="tarjeta no-print" ${g.lista.length ? '' : 'open'}><summary>Apuntar un gasto</summary>
      <form id="f-gasto" style="margin-top:12px"><div class="fila">
        <div class="campo"><label>Fecha<input type="date" name="fecha" value="${KA.isoFecha(hoy)}" required></label></div>
        <div class="campo"><label>Tipo<select name="categoria">${CATEGORIAS.map((x) => `<option>${x}</option>`).join('')}</select></label></div></div>
        <div class="fila"><div class="campo"><label>Concepto<input type="text" name="concepto" placeholder="Ej.: Fontanero baño"></label></div>
        <div class="campo"><label>Importe (€)<input type="text" name="importe" inputmode="decimal" required></label></div></div>
        <button class="boton" type="submit">Apuntar</button></form></details>
      ${g.lista.length ? `<div class="tabla-scroll"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Concepto</th><th class="num">Importe</th><th></th></tr></thead><tbody>
        ${g.lista.sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).map((m) => `<tr><td>${KA.fechaCorta(KA.parseFecha(m.fecha))}</td><td>${e(m.categoria)}</td><td>${e(m.concepto)}</td><td class="num">${KA.eur(+m.importe)}</td><td><button class="boton-texto" data-borrar="${e(m.id)}" aria-label="Borrar">${KA.svg('papelera', 20)}</button></td></tr>`).join('')}
        </tbody></table></div>
        <h3>Resumen por tipo</h3><table><tbody>${Object.keys(g.porCat).map((k) => `<tr><td>${e(k)}</td><td class="num">${KA.eur(g.porCat[k])}</td></tr>`).join('')}</tbody></table>` : '<p class="fuente">Todavía no hay gastos apuntados este año.</p>'}
      </div>
      <div class="botones"><button class="boton secundario" type="button" id="csv">Descargar para la gestoría (Excel/CSV)</button>${KA.botonImprimir('#imp-gastos', 'Ingresos y gastos ' + anioSel)}</div>
      ${cas ? '<p class="ayuda">En la declaración de la renta, los gastos de la vivienda alquilada (IBI, comunidad, seguro, reparaciones, intereses…) se pueden deducir de los ingresos, y también la amortización (en general, el 3 % anual del valor de construcción). Las reducciones por alquiler de vivienda cambiaron con el RDL 29/2026: mira la <a href="' + KA.RAIZ + 'caseros/#irpf">calculadora de reducción del IRPF</a>.</p>' : ''}`;
    document.getElementById('anio').addEventListener('change', (ev) => { KA.guardar('anio-gastos', +ev.target.value); vistaVivienda(KA.vivienda(v.id), 'gastos'); });
    document.getElementById('f-gasto').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = KA.leerForm(ev.target); const imp = KA.leerNumero(d.importe);
      if (!Number.isFinite(imp)) { alert('Escribe un importe válido.'); return; }
      const vv = KA.vivienda(v.id); vv.movimientos = vv.movimientos || [];
      vv.movimientos.push({ id: uid(), fecha: d.fecha, categoria: d.categoria, concepto: d.concepto, importe: imp });
      KA.guardarVivienda(vv); KA.guardar('anio-gastos', +d.fecha.slice(0, 4)); vistaVivienda(vv, 'gastos');
    });
    c.querySelectorAll('[data-borrar]').forEach((b) => b.addEventListener('click', () => {
      if (!confirm('¿Borrar este gasto?')) return;
      const vv = KA.vivienda(v.id); vv.movimientos = (vv.movimientos || []).filter((m) => m.id !== b.dataset.borrar); KA.guardarVivienda(vv); vistaVivienda(vv, 'gastos');
    }));
    document.getElementById('csv').addEventListener('click', () => {
      const filas = [['Vivienda', 'Fecha', 'Tipo', 'Concepto', 'Importe']];
      Object.keys(v.pagos || {}).filter((m) => m.startsWith(String(anioSel)) && v.pagos[m].estado === 'pagado').sort().forEach((m) => filas.push([KA.nombreVivienda(v), m + '-01', 'INGRESO alquiler', 'Renta ' + KA.mesTexto(m), String(v.pagos[m].importe).replace('.', ',')]));
      g.lista.forEach((m) => filas.push([KA.nombreVivienda(v), m.fecha, m.categoria, m.concepto, String(m.importe).replace('.', ',')]));
      const csv = '\ufeff' + filas.map((f) => f.map((x) => `"${String(x == null ? '' : x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      KA.descargar(csv, `alquiler-${anioSel}-${(v.alias || 'vivienda').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, 'text/csv');
    });
  }

  async function tabInventario(v, c) {
    v.inventario = v.inventario || { estancias: [], contadores: {} };
    const inv = v.inventario;
    if (!inv.estancias.length) inv.estancias = ['Entrada y pasillo', 'Salón', 'Cocina', 'Baño', 'Dormitorio 1'].map((n) => ({ nombre: n, estado: '', notas: '' }));
    const ESTADOS = [['bien', 'Bien'], ['regular', 'Con desgaste'], ['mal', 'Dañado']];
    c.innerHTML = `
      <p class="estrecho">Apunta cómo está cada parte de la vivienda y haz fotos. Al <b>entrar</b> y al <b>salir</b>, imprime el acta y firmadla los dos: es la mejor prueba para devolver (o descontar) la fianza.</p>
      <form id="f-inv" class="tarjeta">
        <h3 style="margin-top:0">Estado por estancias</h3>
        <div id="estancias">${inv.estancias.map((s, i) => `<div class="fila" style="grid-template-columns:1.2fr 1fr 2fr auto;align-items:end;margin-bottom:8px">
          <input type="text" name="nombre-${i}" value="${e(s.nombre)}" aria-label="Estancia">
          <select name="estado-${i}" aria-label="Estado"><option value="">Estado…</option>${ESTADOS.map(([k, t]) => `<option value="${k}"${s.estado === k ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <input type="text" name="notas-${i}" value="${e(s.notas)}" placeholder="Notas: arañazo en la puerta…" aria-label="Notas">
          <button type="button" class="boton-texto" data-quitar="${i}" aria-label="Quitar">✕</button></div>`).join('')}</div>
        <button type="button" class="boton-texto" id="mas-estancia">Añadir estancia</button>
        <h3>Contadores y llaves</h3>
        <div class="fila"><div class="campo"><label>Luz (kWh)<input type="text" name="luz" value="${e(inv.contadores.luz || '')}"></label></div><div class="campo"><label>Agua (m³)<input type="text" name="agua" value="${e(inv.contadores.agua || '')}"></label></div></div>
        <div class="fila"><div class="campo"><label>Gas (m³)<input type="text" name="gas" value="${e(inv.contadores.gas || '')}"></label></div><div class="campo"><label>Nº de llaves y mandos<input type="text" name="llaves" value="${e(inv.llaves || '')}" placeholder="Ej.: 2 llaves portal, 2 piso, 1 mando garaje"></label></div></div>
        <div class="campo"><label>Muebles y electrodomésticos incluidos<textarea name="muebles" rows="3">${e(inv.muebles || '')}</textarea></label></div>
        <button class="boton" type="submit">Guardar inventario</button> <span id="ok-inv" class="fuente"></span>
      </form>
      <h3>Fotos</h3>
      <div class="tarjeta"><label class="boton secundario" style="cursor:pointer">Añadir fotos<input type="file" accept="image/*" multiple id="fotos" hidden></label>
        <span class="ayuda">Se guardan en este dispositivo, reducidas para ocupar poco.</span>
        <div id="galeria" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-top:14px"></div></div>
      <h3>Actas para imprimir y firmar</h3>
      <details class="tarjeta"><summary>Datos para el acta de salida (al terminar el contrato)</summary>
        <form id="f-salida" style="margin-top:12px">
          <div class="fila"><div class="campo"><label>Fecha de entrega de llaves<input type="date" name="fechaLlaves" value="${e((v.salida && v.salida.fechaLlaves) || '')}"></label></div>
          <div class="campo"><label>Cantidad a descontar de la fianza (€)<input type="text" name="descuento" inputmode="decimal" value="${e((v.salida && v.salida.descuento) || '')}"></label></div></div>
          <div class="campo"><label>Desperfectos encontrados (o «ninguno»)<textarea name="desperfectos" rows="3">${e((v.salida && v.salida.desperfectos) || '')}</textarea></label></div>
        </form></details>
      <div class="botones"><button class="boton" type="button" data-acta="entrada">Acta de entrada</button><button class="boton" type="button" data-acta="salida">Acta de salida (documento de finalización)</button></div>
      <p class="ayuda">Desde el RDL 29/2026, al terminar el contrato hay que firmar un documento de finalización con el estado de la vivienda. Si no se firma o no recoge desperfectos, se presume que se devolvió en buen estado (art. 36.7 LAU).</p>`;
    const form = document.getElementById('f-inv');
    const leerInv = () => {
      const d = KA.leerForm(form); const est = [];
      Object.keys(d).filter((k) => k.startsWith('nombre-')).forEach((k) => { const i = k.split('-')[1]; if (d[k].trim()) est.push({ nombre: d[k], estado: d['estado-' + i], notas: d['notas-' + i] }); });
      return { estancias: est, contadores: { luz: d.luz, agua: d.agua, gas: d.gas }, llaves: d.llaves, muebles: d.muebles };
    };
    const guardarInv = () => { const vv = KA.vivienda(v.id); vv.inventario = leerInv(); const ds = KA.leerForm(document.getElementById('f-salida')); vv.salida = ds; KA.guardarVivienda(vv); return vv; };
    form.addEventListener('submit', (ev) => { ev.preventDefault(); guardarInv(); document.getElementById('ok-inv').textContent = 'Guardado ✓'; });
    document.getElementById('f-salida').addEventListener('change', guardarInv);
    document.getElementById('mas-estancia').addEventListener('click', () => { const vv = guardarInv(); vv.inventario.estancias.push({ nombre: 'Nueva estancia', estado: '', notas: '' }); KA.guardarVivienda(vv); vistaVivienda(vv, 'inventario'); });
    c.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', () => { const vv = guardarInv(); vv.inventario.estancias.splice(+b.dataset.quitar, 1); KA.guardarVivienda(vv); vistaVivienda(vv, 'inventario'); }));
    // Fotos
    const gal = document.getElementById('galeria');
    const pintarFotos = async () => {
      let fotos = [];
      try { fotos = (await KA.archivos.listar(v.id)).filter((a) => a.categoria === 'foto'); } catch (err) { gal.innerHTML = `<p class="aviso ojo">${e(err.message)}</p>`; return; }
      gal.innerHTML = fotos.length ? fotos.map((f) => `<figure style="margin:0"><img src="${URL.createObjectURL(f.blob)}" alt="${e(f.nombre)}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px"><figcaption class="fuente">${KA.fechaCorta(new Date(f.fecha))} <button class="boton-texto" data-borrar-foto="${e(f.id)}" aria-label="Borrar foto">${KA.svg('papelera', 20)}</button></figcaption></figure>`).join('') : '<p class="fuente">Aún no hay fotos.</p>';
      gal.querySelectorAll('[data-borrar-foto]').forEach((b) => b.addEventListener('click', async () => { if (confirm('¿Borrar esta foto?')) { await KA.archivos.borrar(b.dataset.borrarFoto); pintarFotos(); } }));
      return fotos;
    };
    document.getElementById('fotos').addEventListener('change', async (ev) => {
      for (const f of ev.target.files) { const blob = await KA.comprimirImagen(f); await KA.archivos.guardar({ id: 'f' + uid(), viviendaId: v.id, categoria: 'foto', nombre: f.name, tipo: blob.type || f.type, fecha: new Date().toISOString(), blob }); }
      ev.target.value = ''; pintarFotos();
    });
    await pintarFotos();
    c.querySelectorAll('[data-acta]').forEach((b) => b.addEventListener('click', async () => {
      const vv = guardarInv();
      const tipo = b.dataset.acta;
      let fotos = []; try { fotos = (await KA.archivos.listar(v.id)).filter((a) => a.categoria === 'foto'); } catch (err) { /* sin fotos */ }
      const urls = await Promise.all(fotos.slice(0, 24).map((f) => KA.blobADataURL(f.blob)));
      vv.actas = vv.actas || []; vv.actas.push({ tipo, fecha: KA.isoFecha(hoy) }); KA.guardarVivienda(vv);
      KA.imprimir(actaHTML(vv, tipo, urls), tipo === 'entrada' ? 'Acta de entrada' : 'Documento de finalización del arrendamiento');
    }));
  }

  function actaHTML(v, tipo, fotos) {
    const inv = v.inventario || { estancias: [], contadores: {} };
    const s = v.salida || {};
    const est = { bien: 'Bien', regular: 'Con desgaste', mal: 'Dañado' };
    const h = (x, t) => (x ? e(x) : `<span style="color:#999">${t}</span>`);
    const fianza = +v.fianza || 0; const desc = KA.leerNumero(s.descuento) || 0;
    return `<div class="carta">
      <h2 style="margin-top:0;color:#111">${tipo === 'entrada' ? 'ACTA DE ENTRADA E INVENTARIO' : 'DOCUMENTO DE FINALIZACIÓN DEL ARRENDAMIENTO'}</h2>
      ${tipo === 'salida' ? '<p style="font-size:12px">Artículo 36.7 de la Ley de Arrendamientos Urbanos.</p>' : ''}
      <p><b>Vivienda:</b> ${h(v.direccion, '[dirección]')}${v.catastro ? ' — Ref. catastral ' + e(v.catastro) : ''}<br>
      <b>Arrendador:</b> ${h(v.casero && v.casero.nombre, '[nombre]')} ${v.casero && v.casero.dni ? '(' + e(v.casero.dni) + ')' : ''}<br>
      ${compartida(v) ? `<b>Arrendatarios:</b> ${personas(v).map((p, i) => `${e(KA.nombrePersona(p, i))}${p.dni ? ' (' + e(p.dni) + ')' : ''}${p.habitacion && v.compartido === 'habitaciones' ? ', ' + e(p.habitacion) : ''}`).join('; ')}<br>` : `<b>Arrendatario:</b> ${h(v.inquilino && v.inquilino.nombre, '[nombre]')} ${v.inquilino && v.inquilino.dni ? '(' + e(v.inquilino.dni) + ')' : ''}<br>`}
      <b>Contrato de fecha:</b> ${v.contrato && v.contrato.firma ? KA.fechaTexto(KA.parseFecha(v.contrato.firma)) : '[fecha]'}<br>
      <b>${tipo === 'entrada' ? 'Fecha de entrega de la vivienda' : 'Fecha de entrega de llaves'}:</b> ${tipo === 'salida' && s.fechaLlaves ? KA.fechaTexto(KA.parseFecha(s.fechaLlaves)) : KA.fechaTexto(hoy)}</p>
      <h3 style="color:#111">Estado de la vivienda</h3>
      <table><thead><tr><th>Estancia</th><th>Estado</th><th>Observaciones</th></tr></thead><tbody>${inv.estancias.map((x) => `<tr><td>${e(x.nombre)}</td><td>${est[x.estado] || ''}</td><td>${e(x.notas)}</td></tr>`).join('')}</tbody></table>
      <p><b>Contadores:</b> luz ${h(inv.contadores.luz, '—')} kWh · agua ${h(inv.contadores.agua, '—')} m³ · gas ${h(inv.contadores.gas, '—')} m³<br><b>Llaves y mandos:</b> ${h(inv.llaves, '—')}</p>
      ${inv.muebles ? `<p><b>Mobiliario y electrodomésticos:</b> ${e(inv.muebles)}</p>` : ''}
      ${tipo === 'salida' ? `<p><b>Desperfectos:</b> ${h(s.desperfectos, 'ninguno')}</p>
        <p><b>Fianza:</b> ${KA.eur(fianza)} · <b>A descontar:</b> ${KA.eur(desc)} · <b>A devolver:</b> ${KA.eur(Math.max(0, fianza - desc))}. Si no se devuelve en un mes desde la entrega de llaves, el saldo devenga el interés legal del dinero (art. 36.4 LAU).</p>` : ''}
      ${fotos.length ? `<h3 style="color:#111">Fotografías (${fotos.length})</h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${fotos.map((u) => `<img src="${u}" style="width:100%;aspect-ratio:4/3;object-fit:cover">`).join('')}</div>` : ''}
      <p style="margin-top:16px">Ambas partes declaran que la vivienda se ${tipo === 'entrada' ? 'entrega' : 'devuelve'} en el estado descrito.</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;margin-top:56px;gap:48px 20px"><div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">Arrendador</div>${compartida(v) ? personas(v).map((p, i) => `<div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">${e(KA.nombrePersona(p, i))}</div>`).join('') : '<div style="border-top:1px solid #333;padding-top:4px;flex:1 1 40%">Arrendatario</div>'}</div>
    </div>`;
  }

  async function tabDocs(v, c) {
    const TIPOS_C = ['Carta', 'Correo electrónico', 'Burofax', 'WhatsApp o SMS', 'Llamada', 'En persona'];
    c.innerHTML = `
      <h3 style="margin-top:0">Documentos</h3>
      <div class="tarjeta"><div class="fila">
        <div class="campo"><label>Tipo<select id="cat-doc"><option>Contrato</option><option>Seguro</option><option>Certificado energético</option><option>Depósito de la fianza</option><option>Justificante de pago</option><option>Factura</option><option>Otro</option></select></label></div>
        <div class="campo"><span class="etiqueta">Archivo</span><label class="boton secundario" style="cursor:pointer">Elegir archivo<input type="file" id="doc" hidden></label></div></div>
        <div id="lista-docs"></div></div>
      <h3>Comunicaciones</h3>
      <form id="f-com" class="tarjeta"><div class="fila">
        <div class="campo"><label>Fecha<input type="date" name="fecha" value="${KA.isoFecha(hoy)}"></label></div>
        <div class="campo"><label>Medio<select name="tipo">${TIPOS_C.map((t) => `<option>${t}</option>`).join('')}</select></label></div></div>
        <div class="campo"><label>¿Qué se dijo o pidió?<input type="text" name="resumen" required placeholder="Ej.: Aviso de subida del 2 % desde febrero"></label></div>
        <label><input type="checkbox" name="pendiente"> Está pendiente de respuesta</label>
        <div class="botones"><button class="boton" type="submit">Apuntar</button><a class="boton secundario" href="${KA.RAIZ}modelos-cartas/?vivienda=${encodeURIComponent(v.id)}">Escribir una carta</a></div></form>
      ${lista(v.comunicaciones, (x) => `${KA.fechaCorta(KA.parseFecha(x.fecha))} · ${e(x.tipo)} — ${e(x.resumen)} ${x.pendiente ? '<span class="chip ambar">pendiente</span>' : ''}`, 'comunicaciones', (x) => (x.pendiente ? 'Marcar respondida' : ''))}
      <h3>Reparaciones</h3>
      <form id="f-rep" class="tarjeta"><div class="fila">
        <div class="campo"><label>Fecha<input type="date" name="fecha" value="${KA.isoFecha(hoy)}"></label></div>
        <div class="campo"><label>Coste (€, opcional)<input type="text" name="coste" inputmode="decimal"></label></div></div>
        <div class="campo"><label>¿Qué pasa?<input type="text" name="descripcion" required placeholder="Ej.: Gotera en el baño"></label></div>
        <label><input type="checkbox" name="urgente"> Es urgente</label>
        <div class="botones"><button class="boton" type="submit">Apuntar</button></div></form>
      ${lista(v.reparaciones, (x) => `${KA.fechaCorta(KA.parseFecha(x.fecha))} — ${e(x.descripcion)} ${x.urgente && x.estado !== 'hecha' ? '<span class="chip rojo">urgente</span>' : ''} ${x.estado === 'hecha' ? '<span class="chip verde">hecha</span>' : '<span class="chip ambar">pendiente</span>'}${x.coste ? ' · ' + KA.eur(+x.coste) : ''}`, 'reparaciones', (x) => (x.estado !== 'hecha' ? 'Marcar hecha' : ''))}
      <h3>Notas</h3>
      <textarea id="notas" rows="4" placeholder="Cualquier cosa que quieras recordar">${e(v.notas || '')}</textarea>`;
    function lista(arr, fila, clave, txtBoton) {
      arr = arr || [];
      if (!arr.length) return '<p class="fuente">Nada apuntado todavía.</p>';
      return `<ul class="lista-check">${arr.slice().reverse().map((x) => `<li><div style="flex:1">${fila(x)}</div><div>${txtBoton(x) ? `<button class="boton-texto" data-hecho="${clave}:${e(x.id)}">${txtBoton(x)}</button>` : ''}<button class="boton-texto" data-quitar-item="${clave}:${e(x.id)}" aria-label="Borrar">${KA.svg('papelera', 20)}</button></div></li>`).join('')}</ul>`;
    }
    const recargar = () => vistaVivienda(KA.vivienda(v.id), 'docs');
    document.getElementById('f-com').addEventListener('submit', (ev) => { ev.preventDefault(); const d = KA.leerForm(ev.target); const vv = KA.vivienda(v.id); (vv.comunicaciones = vv.comunicaciones || []).push({ id: uid(), fecha: d.fecha, tipo: d.tipo, resumen: d.resumen, pendiente: d.pendiente }); KA.guardarVivienda(vv); recargar(); });
    document.getElementById('f-rep').addEventListener('submit', (ev) => { ev.preventDefault(); const d = KA.leerForm(ev.target); const vv = KA.vivienda(v.id); (vv.reparaciones = vv.reparaciones || []).push({ id: uid(), fecha: d.fecha, descripcion: d.descripcion, urgente: d.urgente, coste: KA.leerNumero(d.coste) || '', estado: 'abierta' }); KA.guardarVivienda(vv); recargar(); });
    c.querySelectorAll('[data-hecho]').forEach((b) => b.addEventListener('click', () => { const [k, id] = b.dataset.hecho.split(':'); const vv = KA.vivienda(v.id); const x = (vv[k] || []).find((i) => i.id === id); if (x) { if (k === 'comunicaciones') x.pendiente = false; else x.estado = 'hecha'; } KA.guardarVivienda(vv); recargar(); }));
    c.querySelectorAll('[data-quitar-item]').forEach((b) => b.addEventListener('click', () => { if (!confirm('¿Borrar?')) return; const [k, id] = b.dataset.quitarItem.split(':'); const vv = KA.vivienda(v.id); vv[k] = (vv[k] || []).filter((i) => i.id !== id); KA.guardarVivienda(vv); recargar(); }));
    document.getElementById('notas').addEventListener('change', (ev) => { const vv = KA.vivienda(v.id); vv.notas = ev.target.value; KA.guardarVivienda(vv); });
    const ld = document.getElementById('lista-docs');
    const pintarDocs = async () => {
      let docs = [];
      try { docs = (await KA.archivos.listar(v.id)).filter((a) => a.categoria !== 'foto'); } catch (err) { ld.innerHTML = `<p class="aviso ojo">${e(err.message)}</p>`; return; }
      ld.innerHTML = docs.length ? `<ul class="lista-check">${docs.map((d) => `<li><div style="flex:1"><b>${e(d.categoria)}</b> — ${e(d.nombre)} <span class="fuente">(${KA.fechaCorta(new Date(d.fecha))})</span></div><div><button class="boton-texto" data-abrir="${e(d.id)}">Abrir</button><button class="boton-texto" data-borrar-doc="${e(d.id)}" aria-label="Borrar">${KA.svg('papelera', 20)}</button></div></li>`).join('')}</ul>` : '<p class="fuente">Guarda aquí el contrato, el seguro, el certificado energético, el justificante del depósito de la fianza…</p>';
      ld.querySelectorAll('[data-abrir]').forEach((b) => b.addEventListener('click', async () => { const a = await KA.archivos.obtener(b.dataset.abrir); KA.descargar(a.blob, a.nombre); }));
      ld.querySelectorAll('[data-borrar-doc]').forEach((b) => b.addEventListener('click', async () => { if (confirm('¿Borrar este documento?')) { await KA.archivos.borrar(b.dataset.borrarDoc); pintarDocs(); } }));
    };
    document.getElementById('doc').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 15 * 1024 * 1024) { alert('El archivo es muy grande (máximo 15 MB).'); return; }
      await KA.archivos.guardar({ id: 'd' + uid(), viviendaId: v.id, categoria: document.getElementById('cat-doc').value, nombre: f.name, tipo: f.type, fecha: new Date().toISOString(), blob: f });
      ev.target.value = ''; pintarDocs();
    });
    pintarDocs();
  }

  function tabDatos(v, c) {
    const plano = aplanar(v);
    NUMERICOS.forEach((k) => { if (plano[k] != null) plano[k] = numTxt(plano[k]); });
    const g = v.gastos || [];
    const campo = (n, l, extra = '') => `<div class="campo"><label>${l}<input type="text" name="${n}" ${extra}></label></div>`;
    const fecha = (n, l) => `<div class="campo"><label>${l}<input type="date" name="${n}"></label></div>`;
    const check = (n, l) => `<div class="campo"><label><input type="checkbox" name="${n}"> ${l}</label></div>`;
    c.innerHTML = `
      <details class="tarjeta" open><summary>Rellenar automáticamente con el texto del contrato</summary>
        <p class="ayuda" style="margin-top:10px">Pega el texto del contrato o elige el PDF. Lo leemos <b>en tu navegador</b> (no se envía a ningún sitio) y te enseñamos lo que encontramos antes de guardar nada.</p>
        <textarea id="txt-contrato" rows="6" placeholder="Pega aquí el texto del contrato…"></textarea>
        <div class="botones"><button class="boton" type="button" id="analizar">Analizar texto</button><label class="boton secundario" style="cursor:pointer">Elegir PDF<input type="file" accept="application/pdf" id="pdf" hidden></label></div>
        <div id="informe" style="margin-top:14px"></div></details>
      <form id="f-datos" class="tarjeta" style="margin-top:16px" autocomplete="off">
        <h3 style="margin-top:0">La vivienda</h3>
        <div class="fila">${campo('alias', 'Nombre corto')}${campo('direccion', 'Dirección completa')}</div>
        <div class="fila">${campo('catastro', 'Referencia catastral')}
          <div class="campo"><label>Tipo de alquiler<select name="tipo"><option value="habitual">Vivienda habitual</option><option value="temporal">De temporada</option><option value="habitacion">Habitación</option><option value="otro">Local u otro uso</option></select></label></div></div>
        <div class="fila"><div class="campo"><label>Yo soy<select name="rol"><option value="casero">El casero</option><option value="inquilino">El inquilino</option></select></label></div>
          <div class="campo"><label>¿Zona tensionada?<select name="tensionada"><option value="nose">No lo sé</option><option value="si">Sí</option><option value="no">No</option></select></label></div></div>
        <h3>Las personas</h3>
        <div class="fila">${campo('casero.nombre', 'Casero: nombre')}${campo('casero.dni', 'Casero: DNI/NIF')}</div>
        <div class="fila">${campo('casero.telefono', 'Casero: teléfono')}${campo('casero.email', 'Casero: email')}</div>
        ${check('casero.juridica', 'El casero es una empresa (persona jurídica)')}${check('casero.granTenedor', 'El casero es gran tenedor (más de 10 viviendas)')}
        <div class="campo"><label>¿Cuántos inquilinos?<select name="compartido"><option value="">Uno (o una familia o pareja)</option><option value="conjunto">Varios, con un solo contrato para todos</option><option value="habitaciones">Varios, con un contrato por habitación</option></select></label></div>
        <div class="solo-uno">
          <div class="fila">${campo('inquilino.nombre', 'Inquilino: nombre')}${campo('inquilino.dni', 'Inquilino: DNI/NIE')}</div>
          <div class="fila">${campo('inquilino.telefono', 'Inquilino: teléfono')}${campo('inquilino.email', 'Inquilino: email')}</div>
        </div>
        <div class="solo-varios">
          <p class="ayuda solo-hab">Cada habitación tiene su renta y su fianza. La renta total de la vivienda será la suma de todas.</p>
          <p class="ayuda solo-conj">Si no pones porcentajes, el alquiler se reparte a partes iguales.</p>
          <div id="zona-personas"></div>
          <div class="botones" style="margin:0 0 12px"><button type="button" class="boton-texto" id="mas-persona">Añadir otro inquilino</button></div>
          <div class="solo-hab">${campo('rentaPisoEntero', 'Renta que pedirías por el piso entero (€/mes, opcional)', 'inputmode="decimal"')}<p class="ayuda" style="margin-top:-6px">Sirve para comprobar el límite de la ley: sumadas, las habitaciones no pueden pasar de esa cantidad (art. 17.9 LAU).</p></div>
        </div>
        <div class="fila">${campo('avalista.nombre', 'Avalista: nombre (si hay)')}${campo('avalista.dni', 'Avalista: DNI')}</div>
        <h3>El contrato</h3>
        <div class="fila">${fecha('contrato.firma', 'Fecha de firma')}${fecha('contrato.llaves', 'Fecha de entrega de llaves (si fue después)')}</div>
        <div class="fila">${campo('contrato.duracionMeses', 'Duración pactada (meses)', 'inputmode="numeric"')}
          <div class="campo"><label>Actualización de la renta<select name="contrato.clausula"><option value="ipc">Con el IPC</option><option value="irav">Con el IRAV</option><option value="generica">Se actualiza sin decir índice</option><option value="fijo">% fijo</option><option value="ninguna">No hay cláusula</option><option value="nose">No lo sé</option></select></label></div></div>
        <div class="fila">${campo('contrato.fijo', '% fijo (si aplica)', 'inputmode="decimal"')}
          <div class="campo"><label>¿Renta por encima del índice de referencia?<select name="porEncimaIndice"><option value="nose">No lo sé</option><option value="no">No</option><option value="si">Sí</option></select></label></div></div>
        ${check('contrato.clausulaNecesidad', 'El contrato dice que el casero podría necesitar la vivienda para él o su familia (art. 9.3 LAU)')}
        <div class="campo"><label>Texto de la cláusula de actualización (cópialo del contrato)<textarea name="contrato.textoClausula" rows="3"></textarea></label></div>
        <h3>Dinero</h3>
        <div class="fila">${campo('renta', 'Renta mensual (€)', 'inputmode="decimal"')}${campo('diaPago', 'Día de pago de cada mes', 'inputmode="numeric"')}</div>
        <div class="fila">${campo('fianza', 'Fianza (€)', 'inputmode="decimal"')}${campo('garantia', 'Garantía adicional / aval (€)', 'inputmode="decimal"')}</div>
        <div class="fila"><div class="campo"><label>Forma de pago<select name="formaPago"><option>Transferencia bancaria</option><option>Domiciliación bancaria</option><option>Bizum</option><option>Efectivo</option></select></label></div><div></div></div>
        <div class="campo"><span class="etiqueta">Gastos que paga el inquilino además de la renta (al mes)</span>
          ${[0, 1, 2].map((i) => `<div class="fila" style="margin-bottom:8px"><input type="text" name="g-c-${i}" value="${e(g[i] ? g[i].concepto : '')}" placeholder="Ej.: Comunidad"><input type="text" name="g-i-${i}" inputmode="decimal" value="${e(g[i] ? numTxt(g[i].importe) : '')}" placeholder="€ al mes"></div>`).join('')}</div>
        ${check('fianzaDepositada.si', 'La fianza está depositada en el organismo de la comunidad autónoma')}
        <div class="fila">${fecha('fianzaDepositada.fecha', 'Fecha del depósito')}${campo('fianzaDepositada.organismo', 'Organismo')}</div>
        <h3>Mantenimiento y seguros</h3>
        <div class="fila">${campo('seguro.compania', 'Seguro: compañía')}${fecha('seguro.vence', 'Seguro: fecha de renovación')}</div>
        <div class="fila">${fecha('caldera.proxima', 'Próxima revisión de caldera')}${fecha('certificado.vence', 'Caducidad del certificado energético')}</div>
        <h3>Compra (para calcular la rentabilidad)</h3>
        <div class="fila">${campo('compra.precio', 'Precio de compra (€)', 'inputmode="decimal"')}${campo('compra.gastos', 'Gastos de compra: impuestos, notaría… (€)', 'inputmode="decimal"')}</div>
        <div class="fila">${campo('compra.reforma', 'Reforma y muebles (€)', 'inputmode="decimal"')}${campo('compra.cuotaHipoteca', 'Cuota mensual de hipoteca (€)', 'inputmode="decimal"')}</div>
        <div class="botones"><button class="boton grande" type="submit">Guardar cambios</button><span id="ok-datos" class="fuente" style="align-self:center"></span></div>
      </form>
      <div class="botones" style="margin-top:28px"><button class="boton-texto" type="button" id="borrar" style="color:var(--rojo)">Borrar esta vivienda y todos sus datos</button></div>`;
    const form = document.getElementById('f-datos');
    KA.rellenarForm(form, plano);
    // Varios inquilinos
    const zonaP = document.getElementById('zona-personas');
    let lista = (Array.isArray(v.inquilinos) && v.inquilinos.length ? v.inquilinos : [Object.assign({ id: 'p' + uid() }, v.inquilino || {})]).map((p) => Object.assign({}, p));
    const CAMPOS_P = ['nombre', 'dni', 'telefono', 'email', 'habitacion', 'renta', 'parte', 'fianza', 'entrada', 'salida'];
    const leerPersonas = () => { const d = KA.leerForm(form); return lista.map((p, i) => { const q = { id: p.id }; CAMPOS_P.forEach((k) => { const x = d[`p-${i}-${k}`]; q[k] = ['renta', 'parte', 'fianza'].includes(k) ? (x === '' || x == null ? '' : KA.leerNumero(x)) : (x || ''); }); return q; }); };
    const pintarPersonas = () => {
      zonaP.innerHTML = lista.map((p, i) => `<fieldset style="border:1px solid var(--borde);border-radius:10px;padding:10px 12px;margin:0 0 10px">
        <legend style="padding:0 6px;font-weight:600">Inquilino ${i + 1}</legend>
        <div class="fila">${campo(`p-${i}-nombre`, 'Nombre')}${campo(`p-${i}-dni`, 'DNI/NIE')}</div>
        <div class="fila">${campo(`p-${i}-telefono`, 'Teléfono')}${campo(`p-${i}-email`, 'Email')}</div>
        <div class="fila solo-hab">${campo(`p-${i}-habitacion`, 'Habitación', 'placeholder="Ej.: Habitación 2, exterior"')}${campo(`p-${i}-renta`, 'Su renta al mes (€)', 'inputmode="decimal"')}</div>
        <div class="fila solo-hab">${campo(`p-${i}-fianza`, 'Su fianza (€)', 'inputmode="decimal"')}<div></div></div>
        <div class="fila solo-conj">${campo(`p-${i}-parte`, 'Parte del alquiler (%, opcional)', 'inputmode="decimal"')}<div></div></div>
        <div class="fila">${fecha(`p-${i}-entrada`, 'Entró el (si no fue al firmar)')}${fecha(`p-${i}-salida`, 'Se va el (si lo sabes)')}</div>
        ${lista.length > 1 ? `<button type="button" class="boton-texto" data-quitar-p="${i}" style="color:var(--rojo)">Quitar a este inquilino</button>` : ''}
      </fieldset>`).join('');
      const vals = {}; lista.forEach((p, i) => CAMPOS_P.forEach((k) => { vals[`p-${i}-${k}`] = ['renta', 'parte', 'fianza'].includes(k) ? numTxt(p[k]) : (p[k] || ''); }));
      KA.rellenarForm(form, vals);
      zonaP.querySelectorAll('[data-quitar-p]').forEach((b) => b.addEventListener('click', () => { if (!confirm('¿Quitar a este inquilino de la lista? Si se ha ido del piso, mejor pon la fecha en «Se va el» para conservar sus pagos.')) return; lista = leerPersonas(); lista.splice(+b.dataset.quitarP, 1); pintarPersonas(); mostrarModo(); }));
    };
    const mostrarModo = () => {
      const m = form.compartido.value;
      form.querySelectorAll('.solo-uno').forEach((x) => x.classList.toggle('oculto', !!m));
      form.querySelectorAll('.solo-varios').forEach((x) => x.classList.toggle('oculto', !m));
      form.querySelectorAll('.solo-hab').forEach((x) => x.classList.toggle('oculto', m !== 'habitaciones'));
      form.querySelectorAll('.solo-conj').forEach((x) => x.classList.toggle('oculto', m !== 'conjunto'));
    };
    pintarPersonas(); mostrarModo();
    form.compartido.addEventListener('change', () => {
      if (form.compartido.value) {
        lista = leerPersonas();
        if (!lista[0].nombre && form['inquilino.nombre'].value) Object.assign(lista[0], { nombre: form['inquilino.nombre'].value, dni: form['inquilino.dni'].value, telefono: form['inquilino.telefono'].value, email: form['inquilino.email'].value });
        if (lista.length < 2) lista.push({ id: 'p' + uid() });
        pintarPersonas();
      }
      mostrarModo();
    });
    document.getElementById('mas-persona').addEventListener('click', () => { lista = leerPersonas(); if (lista.length >= 12) return; lista.push({ id: 'p' + uid() }); pintarPersonas(); mostrarModo(); });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = KA.leerForm(form);
      const vv = KA.vivienda(v.id);
      Object.keys(d).forEach((k) => {
        if (k.startsWith('g-') || k.startsWith('p-')) return;
        let val = d[k];
        if (NUMERICOS.includes(k)) val = val === '' ? '' : KA.leerNumero(val);
        set(vv, k, val);
      });
      if (d.compartido) {
        vv.inquilinos = leerPersonas().filter((p, i) => i === 0 || p.nombre || p.dni || +p.renta > 0);
        const p0 = vv.inquilinos[0] || {};
        vv.inquilino = Object.assign({}, vv.inquilino, { nombre: p0.nombre, dni: p0.dni, telefono: p0.telefono, email: p0.email });
        if (d.compartido === 'habitaciones') {
          const suma = vv.inquilinos.reduce((s, p) => s + (+p.renta || 0), 0);
          const sumaF = vv.inquilinos.reduce((s, p) => s + (+p.fianza || 0), 0);
          if (suma > 0) vv.renta = KA.redondear(suma, 2);
          if (sumaF > 0) vv.fianza = KA.redondear(sumaF, 2);
        }
        Object.keys(vv.pagos || {}).forEach((m) => { if (vv.pagos[m].personas) resumirMes(vv, m); });
      } else vv.inquilinos = [];
      vv.gastos = [0, 1, 2].map((i) => ({ concepto: d['g-c-' + i], importe: KA.leerNumero(d['g-i-' + i]) })).filter((x) => x.concepto && Number.isFinite(x.importe));
      KA.guardarVivienda(vv);
      document.getElementById('ok-datos').textContent = 'Guardado ✓';
      setTimeout(() => vistaVivienda(KA.vivienda(v.id), 'datos'), 600);
    });
    document.getElementById('borrar').addEventListener('click', async () => {
      if (!confirm('¿Seguro que quieres borrar esta vivienda, sus pagos, fotos y documentos? No se puede deshacer (salvo que tengas una copia de seguridad).')) return;
      KA.guardarViviendas(KA.viviendas().filter((x) => x.id !== v.id));
      try { await KA.archivos.borrarDeVivienda(v.id); } catch (err) { /* nada */ }
      ir('');
    });
    const inf = document.getElementById('informe');
    const analizar = (texto) => {
      const R = KA.analizarContrato(texto);
      if (!R.dinero.length && !R.fechas.length && !R.alertas.length) { inf.innerHTML = '<div class="aviso ojo">No hemos encontrado datos. Si el PDF es un escaneo (una foto), no tiene texto que leer: copia el texto a mano o rellena los datos abajo.</div>'; return; }
      KA.pintarInforme(inf, R);
      inf.insertAdjacentHTML('afterbegin', '<div class="botones" style="margin-bottom:10px"><button class="boton acento" type="button" id="aplicar">Usar estos datos en la ficha</button></div>');
      document.getElementById('aplicar').addEventListener('click', () => {
        const C = R.campos; const m = {};
        if (C.firma) m['contrato.firma'] = C.firma;
        if (C.renta) m.renta = numTxt(C.renta);
        if (C.fianza) m.fianza = numTxt(C.fianza);
        if (C.garantia) m.garantia = numTxt(C.garantia);
        if (C.duracionMeses) m['contrato.duracionMeses'] = C.duracionMeses;
        if (C.clausula) m['contrato.clausula'] = C.clausula;
        if (C.fijo) m['contrato.fijo'] = numTxt(C.fijo);
        if (C.tipo) m.tipo = C.tipo;
        if (C.juridica) m['casero.juridica'] = true;
        KA.rellenarForm(form, m);
        form.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('ok-datos').textContent = 'Datos copiados del contrato: revísalos y pulsa «Guardar cambios».';
      });
    };
    document.getElementById('analizar').addEventListener('click', () => analizar(document.getElementById('txt-contrato').value));
    document.getElementById('pdf').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      inf.innerHTML = '<p>Leyendo el PDF…</p>';
      try { const t = await KA.textoDePDF(f); document.getElementById('txt-contrato').value = t; analizar(t); }
      catch (err) { inf.innerHTML = '<div class="aviso ojo">No hemos podido leer el PDF. Prueba a copiar y pegar el texto.</div>'; }
    });
  }

  /* ---------- copia de seguridad ---------- */
  async function exportar() {
    let archivos = [];
    try { archivos = await KA.archivos.todos(); } catch (err) { /* sin archivos */ }
    const arch = [];
    for (const a of archivos) { const x = Object.assign({}, a); x.dataURL = await KA.blobADataURL(a.blob); delete x.blob; arch.push(x); }
    const copia = { app: 'kitdelalquiler', version: 1, fecha: new Date().toISOString(), viviendas: KA.viviendas(), archivos: arch };
    KA.descargar(JSON.stringify(copia), `copia-mi-alquiler-${KA.isoFecha(hoy)}.json`, 'application/json');
  }
  function enlazarImportar() {
    const inp = document.getElementById('imp'); if (!inp) return;
    inp.addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const copia = JSON.parse(await f.text());
        if (copia.app !== 'kitdelalquiler' || !Array.isArray(copia.viviendas)) throw new Error('formato');
        if (!confirm(`La copia tiene ${copia.viviendas.length} vivienda(s). Las que ya existan se sustituirán por las de la copia. ¿Continuar?`)) return;
        const l = KA.viviendas();
        copia.viviendas.forEach((v) => { const i = l.findIndex((x) => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); });
        KA.guardarViviendas(l);
        for (const a of copia.archivos || []) { const x = Object.assign({}, a); x.blob = await KA.dataURLABlob(a.dataURL); delete x.dataURL; await KA.archivos.guardar(x); }
        alert('Copia restaurada ✓'); ir(''); vistaPanel();
      } catch (err) { alert('Ese archivo no es una copia de seguridad válida de Kit del Alquiler.'); }
    });
  }

  /* ---------- enrutado ---------- */
  function render() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (location.hash === '#nueva' || h.has('nueva') && !h.get('v')) { vistaNueva(); return; }
    const id = h.get('v');
    if (id) { const v = KA.vivienda(id); if (!v) { ir(''); return; } KA.guardar('activa', id); vistaVivienda(v, h.get('t') || 'resumen'); return; }
    vistaPanel();
  }
  let ultimaVista = '';
  window.addEventListener('hashchange', () => { const base = location.hash.replace(/&t=.*/, ''); if (base !== ultimaVista) window.scrollTo(0, 0); ultimaVista = base; render(); });
  render();
})();
