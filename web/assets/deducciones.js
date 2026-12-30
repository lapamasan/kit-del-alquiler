/* Kit del Alquiler — deducciones autonómicas por alquiler (inquilinos y propietarios) y reglas forales.
   Régimen común: Manual práctico de Renta 2025, Parte 2, de la Agencia Tributaria (páginas actualizadas en marzo de 2026).
   País Vasco y Navarra tienen IRPF propio (Hacienda Foral): ahí no se aplican ni las deducciones estatales ni estas. */
(function () {
  'use strict';
  const KA = window.KA;
  const AEAT = 'https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025-deducciones-autonomicas/';
  const u = (s) => AEAT + s + '.html';
  // Mínimo personal básico: algunos límites se miden sobre la base menos el mínimo personal y familiar.
  const MINIMO = 5550;

  KA.RENTA_DATOS = 'Renta 2025 (la que se presentó en 2026)';

  KA.TERRITORIOS = [
    ['andalucia', 'Andalucía'], ['aragon', 'Aragón'], ['asturias', 'Asturias'], ['baleares', 'Illes Balears'], ['canarias', 'Canarias'],
    ['cantabria', 'Cantabria'], ['castillaLeon', 'Castilla y León'], ['castillaMancha', 'Castilla-La Mancha'], ['cataluna', 'Cataluña'],
    ['valenciana', 'Comunitat Valenciana'], ['extremadura', 'Extremadura'], ['galicia', 'Galicia'], ['madrid', 'Comunidad de Madrid'],
    ['murcia', 'Región de Murcia'], ['rioja', 'La Rioja'], ['ceutaMelilla', 'Ceuta o Melilla'],
    ['paisVasco', 'País Vasco'], ['navarra', 'Navarra']
  ];
  KA.esForal = (id) => id === 'paisVasco' || id === 'navarra';
  KA.nombreTerritorio = (id) => (KA.TERRITORIOS.find((t) => t[0] === id) || [, ''])[1];
  KA.opcionesTerritorio = (vacio) => `<option value="">${vacio || '— Elige —'}</option>` + KA.TERRITORIOS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');

  /* ---------- Inquilinos: deducción autonómica por alquiler de la vivienda habitual ----------
     p = { edad, base (base imponible general + ahorro), alquiler (anual), fn, mono, hijos2, disc (0|33|65), rural, paro } */
  const SI = () => true;
  const INQ = {
    andalucia: { url: u('comunidad-autonoma-andalucia/cantidades-invertidas-alquiler-vivienda-habitual'), base: 25000,
      items: [{ t: 'Menores de 35 años, mayores de 65 o personas con discapacidad', pct: 15, max: (p) => (p.disc >= 33 ? 1500 : 1200), si: (p) => p.edad < 35 || p.edad > 65 || p.disc >= 33 }] },
    aragon: { url: u('comunidad-autonoma-aragon/arrendamiento-vivienda-habitual-vinculado-operaciones-pago'), items: [],
      nota: 'Aragón no tiene una deducción general por alquiler. Solo hay una para quien vive de alquiler en la vivienda que entregó al banco (dación en pago).' },
    asturias: { url: u('comunidad-autonoma-principado-asturias/arrendamiento-vivienda-habitual'), base: 35000,
      items: [
        { t: 'Jóvenes de hasta 35 años (también el año en que cumples 36), familias numerosas o monoparentales', pct: 30, max: 1500, si: (p) => p.edad <= 36 || p.fn || p.mono },
        { t: 'Vivienda en un concejo en riesgo de despoblamiento', pct: 30, max: 1500, si: (p) => p.rural },
        { t: 'General', pct: 10, max: 500, si: SI }] },
    baleares: { url: u('comunidad-autonoma-illes-balears/arrendamiento-vivienda-habitual'), base: (p) => (p.fn || p.mono ? 39600 : 33000),
      extra: ['Que ni tú ni tu familia tengáis otra vivienda a menos de 70 km.'],
      items: [
        { t: 'Menores de 30 años, discapacidad del 33 % o más, familia numerosa, monoparental con 2 o más hijos, o autónomos de alta 183 días o más', pct: 20, max: 650, si: (p) => p.edad < 30 || p.disc >= 33 || p.fn || p.mono },
        { t: 'Menores de 36 años, o mayores de 65 que no trabajan', pct: 15, max: 530, si: (p) => p.edad < 36 || p.edad > 65 }] },
    canarias: { url: u('comunidad-autonoma-canarias/alquiler-vivienda-habitual'), base: 46455, esfuerzo: 10,
      items: [{ t: 'Alquiler de la vivienda habitual', pct: 24, max: (p) => (p.edad < 40 || p.edad >= 75 ? 760 : 740), si: SI }] },
    cantabria: { url: u('comunidad-autonoma-cantabria/arrendamiento-vivienda-habitual-jovenes-mayores-discapacidad'), esfuerzo: 10,
      items: [{ t: 'Menores de 36 años, mayores de 65 o discapacidad del 65 % o más', pct: 10, max: 300, si: (p) => p.edad < 36 || p.edad >= 65 || p.disc >= 65 }] },
    castillaLeon: { url: u('comunidad-autonoma-castilla-leon/arrendamiento-vivienda-habitual-jovenes'), base: 18900, menosMinimo: 'personal',
      items: [
        { t: 'Menores de 36 años en un municipio pequeño (hasta 10.000 habitantes, o 3.000 si está a menos de 30 km de la capital)', pct: 25, max: 612, si: (p) => p.edad < 36 && p.rural },
        { t: 'Menores de 36 años', pct: 20, max: 459, si: (p) => p.edad < 36 }] },
    castillaMancha: { url: u('comunidad-autonoma-castilla-mancha/arrendamiento-vivienda-habitual-menores-36-anos'), base: 12500, menosMinimo: 'hijos',
      items: [
        { t: 'Menores de 36 años en un municipio pequeño (hasta 2.500 habitantes, o hasta 10.000 lejos de una ciudad grande)', pct: 20, max: 612, si: (p) => p.edad < 36 && p.rural },
        { t: 'Menores de 36 años, familias numerosas o monoparentales, o discapacidad del 65 % o más', pct: 15, max: 500, si: (p) => p.edad < 36 || p.fn || p.mono || p.disc >= 65 }] },
    cataluna: { url: u('comunidad-autonoma-cataluna/alquiler-vivienda-habitual'), base: 30000, menosMinimo: 'personal',
      items: [
        { t: 'Familias numerosas o monoparentales', pct: 10, max: 1000, si: (p) => p.fn || p.mono },
        { t: 'Hasta 35 años, en paro 183 días o más, discapacidad del 65 % o más, o viudos de 65 años o más', pct: 10, max: 500, si: (p) => p.edad <= 35 || p.paro || p.disc >= 65 }] },
    valenciana: { url: u('comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual'), base: 30000, valenciana: true,
      extra: ['Contrato de un año o más.', 'Que ni tú ni tu familia tengáis otra vivienda a menos de 50 km.'],
      items: [{ t: 'Alquiler de la vivienda habitual (más si tienes hasta 35 años, discapacidad del 65 % o eres víctima de violencia de género)', pct: 20, max: 800, si: SI }] },
    extremadura: { url: u('comunidad-autonoma-extremadura/arrendamiento-vivienda-habitual'), base: 28000,
      extra: ['Que ni tú ni tu familia tengáis otra vivienda a menos de 75 km.'],
      items: [
        { t: 'En el medio rural (pueblos de menos de 3.000 habitantes)', pct: 30, max: 1500, si: (p) => p.rural && (p.edad < 36 || p.fn || p.mono || p.disc >= 65) },
        { t: 'Menores de 36 años, familias numerosas o monoparentales con 2 hijos, o discapacidad del 65 % o más', pct: 30, max: 1000, si: (p) => p.edad < 36 || p.fn || p.mono || p.disc >= 65 }] },
    galicia: { url: u('comunidad-autonoma-galicia/alquiler-vivienda-habitual'), base: 22000,
      extra: ['Contrato firmado después del 1 de enero de 2003.', 'Que el casero haya depositado la fianza en el Instituto Galego da Vivenda e Solo (IGVS).'],
      items: [
        { t: 'Hasta 35 años, con 2 o más hijos menores', pct: 20, max: 600, si: (p) => p.edad <= 35 && p.hijos2, doble: true },
        { t: 'Hasta 35 años', pct: 10, max: 300, si: (p) => p.edad <= 35, doble: true }] },
    madrid: { url: u('comunidad-madrid/arrendamiento-vivienda-habitual'), base: 26414.22, esfuerzo: 20,
      extra: ['Tener el resguardo del depósito de la fianza en la Agencia de Vivienda Social (pídeselo al casero).'],
      items: [{ t: 'Menores de 40 años', pct: 30, max: 1237.2, si: (p) => p.edad < 40 }] },
    murcia: { url: u('comunidad-autonoma-region-murcia/arrendamiento-vivienda-habitual'), base: 40000, menosMinimo: 'personal',
      extra: ['Que tu base del ahorro no pase de 1.800 €.', 'Que no tengas más del 50 % de otra vivienda.'],
      items: [{ t: 'Hasta 40 años, familias numerosas o discapacidad del 65 % o más', pct: 10, max: 300, si: (p) => p.edad <= 40 || p.fn || p.disc >= 65 }] },
    rioja: { url: u('comunidad-autonoma-rioja/arrendamiento-vivienda-habitual-menores-36-anos'), base: 18030,
      extra: ['Que tu base del ahorro no pase de 1.800 €.'],
      items: [
        { t: 'Menores de 36 años en uno de los pequeños municipios de La Rioja', pct: 20, max: 400, si: (p) => p.edad < 36 && p.rural },
        { t: 'Menores de 36 años', pct: 10, max: 300, si: (p) => p.edad < 36 }] },
    ceutaMelilla: { items: [], nota: 'Ceuta y Melilla no tienen deducción autonómica por alquiler. Sí puedes aplicar la estatal.' }
  };
  const FORAL_INQ = {
    paisVasco: 'En el País Vasco el IRPF es foral: no se aplica la deducción estatal. La de las Haciendas Forales es, con carácter general, del <b>20 % de lo que pagas de alquiler, con un máximo de 1.600 € al año</b> (Renta 2025), y es mayor para jóvenes y familias numerosas. Consulta tu caso en la web de tu Diputación: Álava, Bizkaia o Gipuzkoa.',
    navarra: 'En Navarra el IRPF es foral: no se aplica la deducción estatal. La Hacienda Foral tiene una deducción del <b>15 % de lo que pagas, hasta 1.500 € al año</b> (20 % y hasta 1.600 € si tienes menos de 30 años o eres familia monoparental), si tus rentas no pasan de 30.000 € y el alquiler es más del 10 % de ellas. Los jóvenes de 23 a 35 años tienen además la deducción por emancipación. Confírmalo en la web de Hacienda Foral de Navarra.'
  };

  const valor = (x, p) => (typeof x === 'function' ? x(p) : x);
  KA.deduccionAutonomica = function (ccaa, p) {
    if (!ccaa) return null;
    if (KA.esForal(ccaa)) return { foral: true, nombre: KA.nombreTerritorio(ccaa), texto: FORAL_INQ[ccaa] };
    const D = INQ[ccaa];
    if (!D) return null;
    const r = { foral: false, nombre: KA.nombreTerritorio(ccaa), url: D.url, nota: D.nota || '', extra: (D.extra || []).slice(), estado: 'no', importe: 0, linea: null, motivo: '' };
    if (!D.items.length) { r.motivo = D.nota; return r; }
    const posibles = D.items.filter((it) => it.si(p));
    if (!posibles.length) { r.motivo = 'Con los datos que has puesto no cumples el requisito de edad o de situación familiar.'; r.lineas = D.items; return r; }
    // Límite de base imponible. Si se mide restando el mínimo personal (5.550 € como poco), quien queda por debajo
    // restando solo ese mínimo lo cumple seguro; quien se pasa por poco puede cumplirlo con los mínimos por hijos.
    const lim = valor(D.base, p);
    const conHijos = p.fn || p.mono || p.hijos2;
    let estado = 'si';
    if (lim && p.base > lim) {
      const resta = D.menosMinimo === 'personal' ? MINIMO : 0;
      const hueco = !D.menosMinimo ? 0 : conHijos ? 6000 : D.menosMinimo === 'personal' && (p.disc >= 33 || p.edad >= 65) ? 3000 : 0;
      if (D.menosMinimo && p.base - resta <= lim) estado = 'si';
      else if (D.menosMinimo && p.base - resta - hueco <= lim) estado = 'quiza';
      else if (!(ccaa === 'extremadura' && p.rural && (p.fn || p.mono))) {
        r.motivo = `Tu base imponible pasa del límite de ${KA.eur(lim)}${D.menosMinimo === 'personal' ? ' (después de restar el mínimo personal y familiar)' : D.menosMinimo ? ' (después de restar el mínimo por hijos)' : ''}.`;
        return r;
      }
    }
    if (D.esfuerzo && p.alquiler <= p.base * D.esfuerzo / 100) { r.motivo = `El alquiler tiene que ser más del ${D.esfuerzo} % de tu base imponible.`; return r; }
    let mejor = null;
    posibles.forEach((it) => {
      let pct = it.pct, max = valor(it.max, p);
      if (D.valenciana) {
        const n = (p.edad <= 35 ? 1 : 0) + (p.disc >= 65 ? 1 : 0);
        pct = n >= 2 ? 30 : n === 1 ? 25 : 20; max = n >= 2 ? 1100 : n === 1 ? 950 : 800;
        if (p.base > 27000) max = KA.redondear(max * Math.max(0, 1 - (p.base - 27000) / 3000), 2);
      }
      let t = it.t;
      if (it.doble && p.disc >= 33) { pct *= 2; max *= 2; t += ' (el doble por discapacidad)'; }
      const importe = KA.redondear(Math.min(p.alquiler * pct / 100, max), 2);
      if (!mejor || importe > mejor.importe) mejor = { t, pct, max, importe };
    });
    Object.assign(r, { estado, importe: mejor.importe, linea: mejor });
    if (estado === 'quiza') r.motivo = `El límite (${KA.eur(lim)}) se mide sobre tu base menos el mínimo personal y familiar: con tu base puede que entres justo, según tus hijos y tu edad. Compruébalo en el borrador de la renta.`;
    if (D.esfuerzo) r.extra.unshift(`El alquiler tiene que ser más del ${D.esfuerzo} % de tu base imponible (lo cumples).`);
    return r;
  };

  /* ---------- Propietarios: deducciones autonómicas para quien alquila (régimen común) ---------- */
  KA.DED_PROPIETARIO = {
    aragon: [{ t: 'Alquilar como vivienda social', d: '30 % de la parte autonómica del IRPF que corresponde a ese alquiler, si alquilas a través de los programas de vivienda social del Gobierno de Aragón.', url: u('comunidad-autonoma-aragon/arrendamiento-vivienda-social') }],
    asturias: [{ t: 'Gastos del alquiler', d: 'Lo que pagues en reparaciones, formalización del contrato, seguros de daños e impago y certificado energético, hasta 500 € al año.', url: u('comunidad-autonoma-principado-asturias/gastos-derivados-arrendamiento-viviendas') }],
    baleares: [
      { t: 'Gastos del alquiler', d: '50 % de algunos gastos del alquiler, hasta 1.500 € al año (1.800 € si alquilas al Govern), con base de hasta 52.800 € y una renta de hasta 15 € al mes por m².', url: u('comunidad-autonoma-illes-balears/arrendamiento-bienes-inmuebles-otros-gastos') },
      { t: 'Seguro de impago', d: '75 % de la prima, hasta 440 € al año.', url: u('comunidad-autonoma-illes-balears/arrendamiento-bienes-inmuebles-primas-seguros') }],
    canarias: [
      { t: 'Poner en alquiler una vivienda vacía', d: '1.000 € por vivienda (hasta 5), el primer año, con un contrato de al menos 3 años.', url: u('comunidad-autonoma-canarias/puesta-viviendas-mercado-arrendamiento-viviendas-habituales') },
      { t: 'Seguro de impago', d: '75 % de la prima, hasta 150 € al año, si el alquiler no pasa de 800 € al mes.', url: u('comunidad-autonoma-canarias/gastos-primas-seguros-credito-cubrir-impagos') },
      { t: 'Arreglar la vivienda para alquilarla', d: '10 % de lo gastado, hasta 150 € por vivienda.', url: u('comunidad-autonoma-canarias/gastos-derivados-adecuacion-inmueble-destino-arrendamiento') }],
    cantabria: [{ t: 'Alquilar una vivienda vacía', d: '500 € por vivienda si llevaba al menos un año vacía y el alquiler no pasa de 1.000 € al mes.', url: u('comunidad-autonoma-cantabria/arrendamiento-viviendas-vacias') }],
    castillaLeon: [{ t: 'Rehabilitar viviendas del medio rural para alquilarlas', d: '15 % de la obra (hasta 20.000 € de base), si la vivienda vale menos de 150.000 € y el alquiler no pasa de 300 € al mes.', url: u('comunidad-autonoma-castilla-leon/rehabilitacion-viviendas-medio-rural-destinadas-alquiler') }],
    extremadura: [
      { t: 'Alquilar una vivienda vacía', d: 'El 100 % del rendimiento del alquiler (ya reducido), hasta 1.200 €, si llevaba al menos un año vacía y es la vivienda habitual del inquilino.', url: u('comunidad-autonoma-extremadura/arrendadores-viviendas-vacias') },
      { t: 'Rehabilitar viviendas en zonas rurales para alquilarlas', d: '15 % de lo invertido (hasta 9.040 € de base al año).', url: u('comunidad-autonoma-extremadura/inversiones-rehabilitacion-viviendas-zonas-rurales-alquiler') }],
    galicia: [
      { t: 'Alquilar una vivienda vacía', d: '500 € por vivienda si llevaba al menos un año vacía y el alquiler no pasa de 700 € al mes.', url: u('comunidad-autonoma-galicia/arrendamiento-viviendas-vacias') },
      { t: 'Arreglar una vivienda vacía para alquilarla', d: '15 % de las obras y gastos (hasta 3.000 € de base al año por vivienda), si vale menos de 250.000 €.', url: u('comunidad-autonoma-galicia/gastos-derivados-adecuacion-inmueble-vacio-vivienda') }],
    madrid: [
      { t: 'Alquilar una vivienda vacía', d: '1.000 € por vivienda si llevaba al menos un año vacía y el contrato dura 3 años o más.', url: u('comunidad-madrid/arrendamiento-viviendas-vacias') },
      { t: 'Gastos del alquiler', d: '10 % de reparaciones, formalización del contrato, seguros de daños e impago y certificado energético, hasta 154,65 € al año.', url: u('comunidad-madrid/gastos-derivados-arrendamiento-viviendas') }],
    valenciana: [{ t: 'Alquilar sin pasar del precio de referencia', d: '5 % de lo que cobras (hasta 3.300 € de base al año), si la renta no supera el precio de referencia de alquiler de la Generalitat.', url: u('comunitat-valenciana/obtencion-rentas-derivadas-arrendamientos-vivienda') }]
  };

  /* ---------- Propietarios en territorio foral ---------- */
  // País Vasco: art. 76 NF IRPF (redacción de 2025), escala del ahorro desde el 1/1/2026; igual en las tres Diputaciones.
  KA.ESCALA_AHORRO_PV = [[7500, 19], [15000, 20], [30000, 22], [50000, 24], [90000, 25.5], [120000, 26], [240000, 26.5], [300000, 27], [Infinity, 28]];
  KA.cuotaEscala = function (base, escala) {
    let resto = Math.max(0, base), desde = 0, cuota = 0;
    for (const [hasta, tipo] of escala) { const tramo = Math.min(resto, hasta - desde); if (tramo <= 0) break; cuota += tramo * tipo / 100; resto -= tramo; desde = hasta; }
    return KA.redondear(cuota, 2);
  };
  KA.MARGINALES = {
    comun: [[19, 'hasta 12.450 €'], [24, 'hasta 20.200 €'], [30, 'hasta 35.200 €'], [37, 'hasta 60.000 €'], [45, 'hasta 300.000 €'], [47, 'más de 300.000 €']],
    paisVasco: [[23, 'hasta 18.080 €'], [28, 'hasta 36.160 €'], [35, 'hasta 54.240 €'], [40, 'hasta 77.450 €'], [45, 'hasta 107.260 €'], [46, 'hasta 142.960 €'], [47, 'hasta 208.390 €'], [49, 'más de 208.390 €']],
    navarra: [[13, 'hasta 4.458 €'], [22, 'hasta 10.030 €'], [25, 'hasta 21.175 €'], [28, 'hasta 35.663 €'], [36.5, 'hasta 51.266 €'], [41.5, 'hasta 66.869 €'], [44, 'hasta 89.159 €'], [47, 'hasta 139.310 €'], [49, 'hasta 195.034 €'], [50.5, 'hasta 334.344 €'], [52, 'más de 334.344 €']]
  };
  KA.BONIF_PV = { permanente: 30, publico: 70, temporada: 20 };
  KA.REDUC_NAVARRA = { ninguna: 0, tensionada: 50, publico: 70, publicoTensionada: 90 };
})();
