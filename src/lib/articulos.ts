import { getCollection } from 'astro:content';
import { AUTORES, SECCIONES } from '../data/sitio';

export async function getArticulos() {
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
