/* Kit del Alquiler: enlaces patrocinados.

   CÓMO ACTIVAR UNA CAJA
   1. Consigue el enlace de afiliado de la empresa (por ejemplo, en Awin).
   2. Pégalo entre las comillas de «enlace». Tiene que empezar por https://
   3. Si quieres que se vea el nombre de la empresa, escríbelo en «empresa».
   4. Sube el cambio a GitHub: la caja aparece sola en su página.
   Mientras «enlace» esté vacío, la caja no se muestra.

   Puedes cambiar «titulo» y «texto». No borres las comillas ni las comas.

   REGLAS
   - Solo servicios útiles y voluntarios, siempre con la palabra «Patrocinado» (la pone la web sola).
   - Nunca seguros de impago para inquilinos, agencias inmobiliarias ni préstamos rápidos.
   - Nunca en «No puedo pagar», «Me quieren echar» ni «¿Es una estafa?» (esas páginas no tienen caja). */
window.KA_PATROCINIOS = {

  /* Debajo de cualquier carta: modelos de cartas, reclamar la fianza, subida del alquiler. */
  burofax: {
    enlace: '',
    empresa: '',
    icono: 'carta',
    titulo: 'Envía la carta por burofax sin salir de casa',
    texto: 'Con certificación de texto y acuse de recibo, para poder demostrar qué enviaste y cuándo.'
  },

  /* Debajo de la carta del inquilino para dejar el piso o no renovar. */
  mudanza: {
    enlace: '',
    empresa: '',
    icono: 'casa',
    titulo: 'Pide presupuesto para tu mudanza',
    texto: 'Compara precios de empresas de mudanzas antes de decidir.'
  },

  /* En «¿Cuánto necesito para entrar?», dentro de «Cuánto cuesta alquilar». */
  suministros: {
    enlace: '',
    empresa: '',
    icono: 'rayo',
    titulo: 'Da de alta la luz e internet en tu nuevo piso',
    texto: 'Compara tarifas y haz el alta o el cambio de titular sin papeleo.'
  },

  /* Debajo del informe del revisor de contratos («Revisar el contrato»). */
  seguroHogar: {
    enlace: '',
    empresa: '',
    icono: 'escudo',
    titulo: 'Protege tus cosas con un seguro de hogar para inquilinos',
    texto: 'Cubre tus muebles y aparatos y los daños que causes sin querer. Es voluntario: nadie te lo puede exigir para alquilar.'
  },

  /* En el resultado de «¿Cuánto te reduce Hacienda?» (propietarios). */
  gestoria: {
    enlace: '',
    empresa: '',
    icono: 'recibo',
    titulo: 'Deja la declaración de la renta en manos de una gestoría',
    texto: 'Para que te apliquen bien la reducción y los gastos deducibles del alquiler.'
  },

  /* Debajo del borrador de contrato (propietarios). */
  certificado: {
    enlace: '',
    empresa: '',
    icono: 'rayo',
    titulo: '¿Te falta el certificado energético?',
    texto: 'Es obligatorio para anunciar y alquilar la vivienda. Pide presupuesto a un técnico certificador.'
  },

  /* En el resultado de «Rentabilidad» (propietarios). Este seguro es solo del propietario. */
  seguroImpago: {
    enlace: '',
    empresa: '',
    icono: 'escudo',
    titulo: 'Protégete del impago con un seguro para propietarios',
    texto: 'Lo contratas y lo pagas tú, y es un gasto deducible. Al inquilino no se le puede cobrar.'
  }
};
