import { getCollection } from 'astro:content';
import { DISCIPLINAS } from '../data/sitio';

// Proyectos de la muestra, del más nuevo al más antiguo (por fecha de alta y, a igualdad, por nombre).
export async function getProyectos() {
  const entradas = await getCollection('proyectos', ({ data }) => !data.borrador);
  return entradas
    .map((entrada) => ({
      ...entrada.data,
      entrada,
      slug: entrada.id,
      url: `/proyectos/${entrada.id}/`,
      disciplinaInfo: DISCIPLINAS.find((d) => d.slug === entrada.data.disciplina)!,
    }))
    .sort((a, b) => b.alta.valueOf() - a.alta.valueOf() || a.nombre.localeCompare(b.nombre, 'es'));
}

export type Proyecto = Awaited<ReturnType<typeof getProyectos>>[number];

// Enlaces de una ficha, en el orden en que se enseñan.
export const enlacesDe = (p: Proyecto) =>
  [
    p.web && { nombre: 'Web', url: p.web },
    p.instagram && { nombre: 'Instagram', url: p.instagram },
    ...p.otros,
  ].filter(Boolean) as { nombre: string; url: string }[];
