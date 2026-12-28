/* Kit del Alquiler — reglas fiscales del alquiler de vivienda (IRPF) tras el RDL 29/2026.
   Fuente: art. 23.2 y art. 68.6 LIRPF, redactados por el art. 6 del RDL 29/2026 (BOE-A-2026-20823). */
(function () {
  'use strict';
  const KA = window.KA;

  /* Reducción del rendimiento neto positivo por alquiler de vivienda (art. 23.2 LIRPF).
     o = { granTenedor, primeraVez, bajoIndice, tensionada, joven, comparacion, mismoInquilino, social, rehabilitada, prorrogaTacita }
     comparacion (solo si no es la primera vez): 'baja5' | 'igual' | 'sube5' | 'sube10' | 'sube15' | 'sube20' | 'subeMas' */
  KA.reduccionIRPF = function (o) {
    const c = [];
    const add = (pct, motivo) => c.push({ pct, motivo });
    if (!o.granTenedor) {
      if (o.primeraVez) {
        if (o.bajoIndice) add(100, 'Primera vez que alquilas la vivienda y la renta está por debajo del índice de referencia (art. 23.2.b.1.º).');
        else if (o.tensionada && o.joven) add(95, 'Primera vez que la alquilas, en zona tensionada y con inquilino de 18 a 35 años (art. 23.2.b.2.º).');
        else if (o.tensionada) add(90, 'Primera vez que la alquilas, en zona tensionada (art. 23.2.b.3.º).');
        else if (o.joven) add(85, 'Primera vez que la alquilas, con inquilino de 18 a 35 años (art. 23.2.b.4.º).');
        else add(50, 'Primera vez que la alquilas, con renta igual o superior al índice de referencia (art. 23.2.b.5.º).');
      } else {
        switch (o.comparacion) {
          case 'baja5':
            if (o.mismoInquilino || o.bajoIndice) add(100, 'Nuevo contrato con la renta rebajada más de un 5 %, con el mismo inquilino al acabar el plazo o por debajo del índice de referencia (art. 23.2.a.1.º a′).');
            else if (o.tensionada && o.joven) add(95, 'Nuevo contrato con la renta rebajada más de un 5 %, en zona tensionada e inquilino de 18 a 35 años (art. 23.2.a.1.º b′).');
            else if (o.tensionada) add(90, 'Nuevo contrato con la renta rebajada más de un 5 %, en zona tensionada (art. 23.2.a.1.º c′).');
            else if (o.joven) add(85, 'Nuevo contrato con la renta rebajada más de un 5 %, con inquilino de 18 a 35 años (art. 23.2.a.1.º d′).');
            else add(70, 'Nuevo contrato con la renta rebajada más de un 5 % (art. 23.2.a.1.º e′).');
            break;
          case 'igual': add(50, 'Nuevo contrato con una renta que no supera la del contrato anterior (art. 23.2.a.2.º).'); break;
          case 'sube5': add(40, 'Nuevo contrato con una subida de la renta de hasta el 5 % (art. 23.2.a.3.º a′).'); break;
          case 'sube10': add(30, 'Nuevo contrato con una subida de entre el 5 % y el 10 % (art. 23.2.a.3.º b′).'); break;
          case 'sube15': add(25, 'Nuevo contrato con una subida de entre el 10 % y el 15 % (art. 23.2.a.3.º c′).'); break;
          case 'sube20': add(20, 'Nuevo contrato con una subida de entre el 15 % y el 20 % (art. 23.2.a.3.º d′).'); break;
          case 'subeMas': add(15, 'Nuevo contrato con una subida de más del 20 % (art. 23.2.a.3.º e′).'); break;
          default: break;
        }
      }
      if (o.prorrogaTacita && o.bajoIndice) add(80, 'Durante la prórroga tácita (art. 10.1 LAU) con renta que no supera el índice de referencia (art. 23.2, último párrafo).');
    }
    if (o.social) add(70, 'El inquilino es una Administración o entidad sin ánimo de lucro que la destina a alquiler social, o la vivienda está en un programa público con renta limitada (art. 23.2.c).');
    if (o.rehabilitada) add(60, 'La vivienda se rehabilitó en los dos años anteriores al contrato (art. 23.2.d).');
    if (!c.length) return { pct: 0, motivo: o.granTenedor ? 'Los grandes tenedores no pueden aplicar las reducciones por contrato nuevo o primer alquiler.' : 'No se cumple ningún supuesto de reducción.', todas: [] };
    c.sort((a, b) => b.pct - a.pct);
    return { pct: c[0].pct, motivo: c[0].motivo, todas: c };
  };

  /* Deducción estatal por alquiler de vivienda habitual (art. 68.6 LIRPF, nueva con el RDL 29/2026). */
  KA.deduccionInquilino = function (baseImponible, alquilerAnual) {
    const B = +baseImponible, A = +alquilerAnual;
    if (!(A > 0) || !Number.isFinite(B)) return null;
    if (B >= 33007.2) return { ok: false, deduccion: 0, baseMax: 0, motivo: 'Tu base imponible es de 33.007,20 € o más: no puedes aplicar esta deducción.' };
    const baseMax = B <= 23007.2 ? 11630 : Math.max(0, 11630 - 1.163 * (B - 23007.2));
    const deduccion = KA.redondear(0.10 * Math.min(A, baseMax), 2);
    return { ok: true, deduccion, baseMax: KA.redondear(baseMax, 2), motivo: `Puedes deducir el 10 % de lo que pagas de alquiler, con un máximo de ${KA.eur(baseMax)} de base al año.` };
  };

  /* Cuota mensual de un préstamo (sistema francés) e intereses del primer año. */
  KA.hipoteca = function (capital, interesAnual, anios) {
    const P = +capital, n = Math.round(+anios * 12), i = (+interesAnual) / 100 / 12;
    if (!(P > 0) || !(n > 0)) return { cuota: 0, intereses1: 0 };
    const cuota = i > 0 ? (P * i) / (1 - Math.pow(1 + i, -n)) : P / n;
    let saldo = P, intereses1 = 0;
    for (let m = 0; m < Math.min(12, n); m++) { const int = saldo * i; intereses1 += int; saldo -= cuota - int; }
    return { cuota, intereses1 };
  };
})();
