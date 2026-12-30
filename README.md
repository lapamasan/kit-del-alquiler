# Kit del Alquiler

Web gratuita con herramientas para **caseros e inquilinos** en España, al día con la ley de 2026
(RDL 29/2026, LAU y Ley 12/2023). Es una web estática: HTML, CSS y JavaScript, sin servidor
ni base de datos. **Los datos de cada persona se quedan en su navegador**: no se envían a ningún sitio.

## Qué tiene

| Página | Para quién | Qué hace |
|---|---|---|
| `/` | Todos | Portada: «¿Quién eres?» (casero, inquilino o busco piso) e índices en vivo |
| `/mi-alquiler/` | Los dos | Panel de cada vivienda: fechas clave, pagos, gastos, inventario con fotos, actas, documentos, semáforo de riesgo y calendario `.ics` |
| `/subida-alquiler/` | Los dos | Cuánto puede subir la renta (IRAV, IPC, tope del 2 % y 0 % del RDL 29/2026) y carta para avisar |
| `/antes-de-firmar/` | Inquilino | Revisa el contrato (texto o PDF) y marca cláusulas ilegales; lista de comprobaciones |
| `/fianza/` | Los dos | Si lo que piden es legal y cuánto hay que devolver, con intereses por retraso |
| `/recibo-alquiler/` | Casero | Recibos en PDF de un mes o de todo el año |
| `/modelos-cartas/` | Los dos | Cartas en tres tonos (amable, neutro, firme), rellenadas con los datos de la vivienda |
| `/generador-contrato/` | Casero | Borrador de contrato de vivienda, temporada, habitación o vacacional (con IVA, depósito y cancelación) |
| `/rentabilidad-alquiler/` | Casero | Rentabilidad real con hipoteca e IRPF: régimen común (art. 23.2), País Vasco y Navarra, y deducciones autonómicas del propietario |
| `/coste-alquiler/` | Inquilino | Cuánto alquiler te puedes permitir, cuánto cuesta entrar y la deducción por alquiler: estatal (10 %) y de cada comunidad (`assets/deducciones.js`, Renta 2025) |
| `/plantillas/` | Los dos | Plantillas para imprimir, en blanco o rellenas: acta de entrada e inventario, documento de finalización, contadores, muebles, reparto de gastos, pagos, llaves, mascota, convivencia y lista de documentos |
| `/piso-compartido/` | Los dos | Contrato conjunto o por habitaciones y calculadora del reparto entre compañeros, con días sueltos |
| `/documentos-alquiler/` | Los dos | Qué documentos es razonable pedir según el perfil del inquilino y marca de agua o tapado de datos en el navegador |
| `/alquiler-vacacional/` | Casero | Vacacional, temporada o habitual; asistente «¿lleva IVA?», calculadora y facturas |
| `/que-hacer/` | Los dos | Qué hacer paso a paso ante impago, averías, subidas, fianza, desahucio, estafas… |
| `/guia/` | Los dos | La ley explicada fácil, con el registro de cambios |
| `/indices/` | Los dos | Gráfico y tabla del IRAV y el IPC |
| `/caseros/`, `/inquilinos/` | Cada uno | Portadas por perfil (con el asistente de IRPF y las obligaciones del casero) |
| `/como-calculamos/` | Todos | Fuentes, fórmulas y límites |
| `/aviso-legal/`, `/condiciones/`, `/privacidad/` | Todos | Textos legales (**tienes que rellenar los `[ ]`**) |

## Probarla en tu ordenador

Necesitas Python (viene con muchas instalaciones; si no, https://www.python.org).
Abre PowerShell en esta carpeta y ejecuta:

```powershell
python -m http.server 8123 --bind 127.0.0.1 --directory web
```

Luego abre http://127.0.0.1:8123 en el navegador. Para pararlo, pulsa `Ctrl + C`.

## Estructura

```
web/                    ← la web que se publica (todo lo que ve la gente)
  assets/comun.js       ← reglas legales, fechas del contrato, menú y pie (KA.LEY, KA.hitosContrato…)
  assets/indices.js     ← últimos datos del INE (se regenera solo)
  assets/patrocinios.js ← los enlaces patrocinados (vacíos = cajas ocultas)
  assets/*.js           ← una herramienta por archivo
  data/indices.json     ← los mismos datos del INE, en JSON
scripts/
  actualizar-indices.ps1  ← descarga IRAV e IPC del INE y regenera assets/indices.js
  vigilar-boe.ps1         ← avisa si el BOE cambia la LAU, el RDL 29/2026, la Ley 12/2023 o el IRPF
  normativa-vigilada.json ← fecha de la última versión revisada de cada norma
.github/workflows/
  actualizar.yml          ← cada lunes y cada día 16: índices del INE + vigilancia del BOE
  publicar.yml            ← publica web/ en GitHub Pages cuando algo cambia
```

## Lo que se actualiza solo (cuando esté en GitHub)

- **IRAV e IPC**: el INE los publica a mitad de mes. El día 16 y cada lunes se descargan y, si hay
  dato nuevo, la web se vuelve a publicar sola.
- **Cambios en la ley**: cada lunes se mira la fecha de actualización de las normas en la API del BOE.
  Si alguna cambia, se abre un aviso («issue») en GitHub con el enlace. **Eso sí hay que revisarlo a mano**
  (o pedírmelo): leer qué cambió y ajustar `comun.js`, la guía y las cartas.

Para probarlo a mano en tu ordenador:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/actualizar-indices.ps1
```

```powershell
powershell -ExecutionPolicy Bypass -File scripts/vigilar-boe.ps1
```

## Dónde está publicada

- Web: https://lapamasan.github.io/kit-del-alquiler/
- Repositorio: https://github.com/lapamasan/kit-del-alquiler (GitHub Pages publica la carpeta `web/`
  con GitHub Actions cada vez que cambia).

## Lo que queda por hacer

1. **Rellenar tus datos** en `web/aviso-legal/index.html`, `web/condiciones/index.html` y `web/privacidad/index.html`
   (todo lo que está entre `[ ]`). La ley (LSSI) exige un aviso legal con el titular de la web.
   Los textos legales (aviso legal, condiciones de uso, privacidad y la nota «Información orientativa»
   del pie de cada página) son un modelo razonable, pero **no los ha revisado un abogado**: antes de ganar
   dinero con la web conviene que un profesional les eche un vistazo.
2. **Dominio (opcional, unos 10 €/año: esto lo pagas tú si quieres).** `kitdelalquiler.es` parecía
   libre el 28/12/2026 (compruébalo en el registrador). Si lo compras, en Settings → Pages → Custom domain
   escribe el dominio y sigue las instrucciones de DNS. Después cambia `https://lapamasan.github.io/kit-del-alquiler/`
   por `https://tudominio.es/` en todas las páginas (etiquetas `canonical` y `og:url`), `web/robots.txt` y `web/sitemap.xml`.
   La página de error `404.html` funciona en las dos direcciones sin tocarla.
3. **Google Search Console** (gratis): da de alta la web y envía `sitemap.xml` para que Google la encuentre.
4. **Revisión por un abogado** antes de darle mucha difusión, sobre todo del generador de contratos
   y de las cartas. La web avisa de que es orientativa, pero conviene.

## Cómo ganar dinero con ella (sin estropear la confianza)

1. **Primero, tráfico.** Las búsquedas de «subida alquiler 2027», «recibo alquiler», «modelo contrato
   alquiler 2026», «fianza alquiler devolución» o «deducción alquiler 2026» tienen mucho volumen y
   cambian con cada ley: una web al día gana. Mientras, no pongas nada de pago.
2. **Afiliación con productos útiles y opcionales**: seguro de impago **solo para caseros** (nunca
   obligatorio para el inquilino), gestorías para la renta, firma electrónica, comparadores de luz e
   internet para quien se muda, mudanzas. Siempre marcados como «enlace patrocinado».
3. **Versión Pro** (necesita servidor y cuentas; más adelante): copia en la nube y en varios dispositivos,
   portal compartido casero‑inquilino, recordatorios por correo, firma electrónica y asistente con IA.
   Unos 3–5 €/mes para caseros con varias viviendas.
4. **Lo que no hay que hacer nunca**: anuncios de agencias, recomendar dejar de pagar, vender datos,
   o pedir registro para usar lo básico.

### Enlaces patrocinados: cómo activarlos

Todos están en **`web/assets/patrocinios.js`**. Cada caja tiene un `enlace`; mientras esté vacío, la caja
no aparece. Para activar una, pega el enlace de afiliado (empieza por `https://`) entre las comillas y,
si quieres, el nombre de la empresa en `empresa`. Después sube el archivo a GitHub (en la web del
repositorio: abre el archivo → icono del lápiz → pega → «Commit changes»). En un par de minutos está publicada.

| Caja | Dónde sale | Qué ofrecer |
|---|---|---|
| `burofax` | Debajo de cualquier carta (cartas, fianza, subida) | Burofax online |
| `mudanza` | Debajo de la carta del inquilino para irse o no renovar | Mudanzas |
| `suministros` | «¿Cuánto necesito para entrar?» | Comparador de luz e internet |
| `seguroHogar` | Debajo del informe del revisor de contratos | Seguro de hogar para inquilinos (voluntario) |
| `gestoria` | Resultado del IRPF en «Para propietarios» | Gestoría online para la renta |
| `certificado` | Debajo del borrador de contrato | Certificado energético |
| `seguroImpago` | Resultado de «Rentabilidad» | Seguro de impago, solo para el propietario |

La web añade sola la palabra «Patrocinado», abre el enlace en otra pestaña con `rel="sponsored"` y no
envía ningún dato del usuario. Las páginas «No puedo pagar», «Me quieren echar» y «¿Es una estafa?» no
tienen caja a propósito.

## Mantenimiento

- Cuando GitHub abra un aviso del BOE: lee qué cambió, actualiza `KA.LEY` y `KA.REVISION_LEGAL` en
  `web/assets/comun.js`, la guía (`web/guia/`, sección «Registro de cambios») y, si hace falta, las cartas.
- El interés legal del dinero (fianzas) cambia cada año con los Presupuestos: está en `KA.LEY` de `comun.js`.
- Nada de la web es asesoramiento jurídico: es información orientativa con sus fuentes enlazadas.
