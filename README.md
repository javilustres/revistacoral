# CORAL · web

Web de CORAL, revista de pensamiento crítico para jóvenes universitarios (antes CAMPUS). Está hecha con Astro, se publica en Vercel
y está pensada para convertirse más adelante en un tema de WordPress sin perder ni
los artículos ni sus direcciones.

**Diseño (dic 2026):** la portada funciona como la de una revista de quiosco. Los principios
están en `PRODUCT.md`; colores, tipografías y medidas, en las variables del principio de
`src/styles/global.css`; los nombres de sección y el correo de anunciantes, en `src/data/sitio.ts`.

## Arrancar

```
npm install
npm run dev       # abre http://localhost:4321
npm run build     # genera el sitio en dist/
```

Hace falta Node 22 o superior.

## Publicar un artículo

Crea un archivo `.md` en `src/content/articulos/`. El nombre del archivo es la
dirección del artículo: `el-ruido-y-la-furia.md` en la sección `literatura` se
publica en `/literatura/el-ruido-y-la-furia/`.

```md
---
titulo: "El titular"
extracto: "La entradilla, en una o dos frases."
fecha: 2026-11-20
seccion: literatura
autor: javi-lustres
etiquetas: [faulkner, novela]
---

El texto del artículo, en Markdown.

## Titulares

El titular es el 80 % del artículo: lo leen cinco veces más personas que el texto.
Resumen del borrador «el titular» (en el proyecto de CORAL):

- **Personal y útil:** en segunda persona, creíble y con un beneficio para quien lee.
  Mejor con un dato concreto que solo esté en el texto.
- **Por orden de eficacia:** interés del lector, noticia, curiosidad, solución fácil.
  La curiosidad sola falla casi siempre.
- **Cómo, cuándo, quién, por qué y qué** funcionan muy bien.
- **El protagonista dentro:** el personaje, la obra, el tema.
- **Nada de titulares «ingeniosos»** sin significado ni de mayúsculas (Manual Florey).
- **La imagen continúa el titular:** tiene que estar relacionada con él y seguir su historia.

**Sin resaltes.** El titular va entero en la misma letra: sin colores, sin cursivas
y sin mayúsculas. Son artículos, no anuncios.

## Un ladillo

> Una cita destacada.
```

| Campo | Obligatorio | Valores | En WordPress será |
|---|---|---|---|
| `titulo` | sí | texto | Título de la entrada |
| `extracto` | sí | texto | Extracto |
| `fecha` | sí | `AAAA-MM-DD` | Fecha de publicación |
| `seccion` | sí | `literatura`, `diseno`, `filosofia`, `economia`, `politica`, `publicidad`, `psicologia`, `deportes`, `musica`, `cine` | Categoría |
| `autor` | sí | `javi-lustres`, `antoni-pons`, `cafe`, `unai-aguero`, `jorge-fernandez` | Autor (usuario) |
| `etiquetas` | no | lista | Etiquetas |
| `idioma` | no | `es` (por defecto) o `ca` | Idioma de la entrada |
| `formato` | no | `articulo` (por defecto) o `entrevista` | Etiqueta o taxonomía «formato» |
| `portada` | no | `true` | Entrada fija (sticky) |
| `imagen` | no | ruta, p. ej. `/media/faulkner.jpg` | Imagen destacada |
| `imagenAlt` | no | texto | Texto alternativo de la imagen |
| `actualizado` | no | `AAAA-MM-DD` | Fecha de modificación |
| `borrador` | no | `true` | Estado «borrador» |

Las imágenes se guardan en `public/media/`. Si un artículo no tiene imagen, la web
deja un hueco con la misma proporción.

Los 14 artículos `muestra-*.md` son de relleno. Se borran sin más cuando haya
contenido real.

## Qué sale en la portada

Ningún artículo sale dos veces: cada bloque toma los que quedan libres.

1. **Apertura:** siempre el artículo más reciente.
2. **Lo último:** los tres siguientes.
3. **Próximamente:** los artículos programados, con cuenta atrás y suscripción.
4. **Destacado a sangre:** la última entrevista (`formato: entrevista`) o, si no hay, el último
   artículo con `portada: true`.
5. **Por secciones:** lo que queda, un bloque por sección. Las vacías no salen.
6. **Publicidad**, **revista impresa** y **Del archivo** (la pieza más antigua, solo si no ha
   salido ya más arriba).

## Anuncios

Hay dos espacios: `portada` y `articulo` (al final de cada artículo). Mientras están libres sale
el anuncio de la casa, que lleva a `/anunciate/`. Para poner uno, guarda la imagen en
`public/anuncios/` y añádelo a `src/data/anuncios.json`:

```json
[
  {
    "lugar": "portada",
    "anunciante": "Nombre del negocio",
    "titular": "El titular del anuncio",
    "texto": "Una o dos frases.",
    "boton": "Reservar mesa",
    "enlace": "https://ejemplo.es",
    "imagen": "/anuncios/ejemplo.webp",
    "hasta": "2027-02-01"
  }
]
```

`imagen` y `hasta` son opcionales. Pasada la fecha de `hasta`, el anuncio desaparece la siguiente
vez que se publique la web. Todos llevan encima la palabra «Publicidad».

## Firmas manuscritas

Guarda la firma escaneada en `public/firmas/` con el identificador del autor como nombre:
`javi-lustres.svg` (también vale `.png` o `.webp`, mejor con fondo transparente y trazo negro).
Aparece sola al final de sus artículos; si no hay firma, sale solo el nombre.

## Edición en PDF

Guarda el PDF y su portada en `public/ediciones/` y añade el número al principio
de `src/data/ediciones.json`:

```json
[
  {
    "numero": 1,
    "titulo": "Título del número",
    "fecha": "2027-01-15",
    "pdf": "/ediciones/coral-01.pdf",
    "portada": "/ediciones/coral-01.jpg"
  }
]
```

## Secciones y autores

Se definen en `src/data/sitio.ts`. Ahí se añade una sección, se cambia el orden
del menú o se escribe la biografía de cada autor.

## Correos del pie de página

El formulario envía el correo a `api/correo.js`, una función de Vercel. Guarda
cada correo con la fecha del consentimiento en una base de datos Upstash Redis.
Para activarlo:

1. En el panel de Vercel, dentro del proyecto: **Storage → Create Database →
   Upstash Redis**, y conéctala al proyecto.
2. Comprueba que el proyecto tiene las variables `KV_REST_API_URL` y
   `KV_REST_API_TOKEN` (si Vercel les pone otro nombre, hay que ajustarlo en
   `api/correo.js`).
3. Vuelve a desplegar.

Mientras no esté conectada, el formulario responde «Todavía no podemos guardar
correos». En local (`npm run dev`) la función no se ejecuta.

Los correos se consultan en el panel de Upstash, en la clave `coral:correos`.

**Antes de activarlo:** completa el responsable y el correo de contacto en
`src/pages/privacidad.astro`. Recoger correos sin identificar a quien los trata
incumple el RGPD.

## Textos legales

`aviso-legal`, `privacidad` y `cookies` están en `src/pages/` como borradores, con
los datos del titular marcados como `[pendiente]` y sin indexar en buscadores.
Cuando estén completos, pon `provisional={false}` en cada página.

## Paso a WordPress

La estructura está pensada para ese cambio:

| Aquí | En el tema de WordPress |
|---|---|
| `src/pages/index.astro` | `front-page.php` |
| `src/pages/[seccion]/[slug].astro` | `single.php` |
| `src/pages/[seccion]/index.astro`, `src/components/Listado.astro` | `category.php` / `archive.php` |
| `src/pages/autor/[autor].astro` | `author.php` |
| `src/pages/archivo.astro` | `home.php` (página de entradas) |
| `src/pages/buscar.astro` | `search.php` |
| `src/layouts/Legal.astro` | `page.php` |
| `src/components/Cabecera.astro`, `Pie.astro` | `header.php`, `footer.php` |
| `src/components/Tarjeta.astro`, `Firma.astro` | `template-parts/` |
| `src/styles/global.css` | `style.css` |

Para que las direcciones no cambien, en WordPress habrá que usar la estructura de
enlaces permanentes `/%category%/%postname%/`, quitar el prefijo `category` de las
secciones y cambiar la base de autor a `autor`.

El script que convierte los `.md` en un archivo de importación de WordPress está
pendiente; se escribirá cuando llegue la migración.

## Publicar

El proyecto de Vercel está conectado a este repositorio: cada cambio que llega a la rama `main` se publica solo en https://revistacoral.vercel.app. Las imágenes de los artículos van en `public/imagenes/`.
