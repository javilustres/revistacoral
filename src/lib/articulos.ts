import { getCollection } from 'astro:content';
import { AUTORES, BLOQUES, SECCIONES, SECCIONES_CASA } from '../data/sitio';

// Un artículo con `fecha` futura está programado: no se publica hasta que llega su
// hora. La web es estática, así que lo saca la siguiente compilación (ver
// .github/workflows/publicar.yml, que la lanza a la hora de salida).
const yaSalio = (fecha: Date) => fecha.valueOf() <= Date.now();

export async function getArticulos() {
  return (await todosLosArticulos()).filter((a) => yaSalio(a.fecha));
}

async function todosLosArticulos() {
  const entradas = await getCollection('articulos', ({ data }) => !data.borrador);
  return entradas
    .map((entrada) => ({
      ...entrada.data,
      // Por si algún título trae *asteriscos*: se quitan en todas partes.
      titulo: entrada.data.titulo.replace(/\*/g, ''),
      tituloMarcado: entrada.data.titulo,
      entrada,
      slug: entrada.id,
      url: `/${entrada.data.seccion}/${entrada.id}/`,
      seccionInfo: SECCIONES.find((s) => s.slug === entrada.data.seccion)!,
      autorInfo: AUTORES.find((a) => a.slug === entrada.data.autor)!,
    }))
    .sort((a, b) => b.fecha.valueOf() - a.fecha.valueOf());
}

export type Articulo = Awaited<ReturnType<typeof getArticulos>>[number];

export function fechaLarga(fecha: Date, idioma: 'es' | 'ca' = 'es') {
  return new Intl.DateTimeFormat(idioma === 'ca' ? 'ca-ES' : 'es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Madrid',
  }).format(fecha);
}

// JSON-LD seguro para incrustar en <script>.
export const jsonld = (datos: unknown) => JSON.stringify(datos).replace(/</g, '\\u003c');

// Secciones con al menos un artículo publicado: las vacías no salen en el menú ni en el pie
// hasta que estrenan la primera pieza. Excepción: las secciones `fija` (las de Deportes), que
// salen siempre. En «Por secciones» de la portada solo salen las que tienen artículos.
export async function getSeccionesVivas() {
  const vivas = new Set((await getArticulos()).map((a) => a.seccion));
  return SECCIONES.filter((s) => (vivas.has(s.slug) || s.fija) && !SECCIONES_CASA.includes(s.slug));
}

// Bloques del menú (Poder, Pensamiento, Arte, Deportes, Vida) con sus secciones vivas; los vacíos no salen.
export async function getBloquesVivos() {
  const vivas = await getSeccionesVivas();
  return BLOQUES.map((b) => ({ ...b, secciones: vivas.filter((s) => s.bloque === b.slug) })).filter(
    (b) => b.secciones.length > 0,
  );
}
