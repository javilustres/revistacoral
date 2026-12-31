import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { AUTORES, DISCIPLINAS, FORMATOS, SECCIONES } from './data/sitio';

const slugs = <T extends readonly { slug: string }[]>(lista: T) =>
  lista.map((x) => x.slug) as [string, ...string[]];

// Cada campo tiene su equivalente en una entrada de WordPress (ver README).
const articulos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articulos' }),
  schema: z.object({
    titulo: z.string(),
    extracto: z.string(),
    fecha: z.coerce.date(),
    actualizado: z.coerce.date().optional(),
    seccion: z.enum(slugs(SECCIONES)),
    etiquetas: z.array(z.string()).default([]),
    autor: z.enum(slugs(AUTORES)),
    idioma: z.enum(['es', 'ca']).default('es'),
    // Género del texto (ver FORMATOS en sitio.ts): la sección dice el tema; esto, la forma.
    formato: z.enum(Object.keys(FORMATOS) as [string, ...string[]]).default('articulo'),
    portada: z.boolean().default(false),
    // Fijado: abre la portada en una tira bajo el carrusel, y no se repite en ningún otro bloque.
    fijado: z.boolean().default(false),
    imagen: z.string().optional(),
    imagenAlt: z.string().default(''),
    // Pie de foto: el Manual Florey pide que toda fotografía lo lleve.
    imagenPie: z.string().optional(),
    // Punto de la imagen que debe verse siempre al recortarla (p. ej. «20% 30%»).
    imagenFoco: z.string().optional(),
    // Encuadre en móvil (pantalla vertical), si el de escritorio deja fuera lo importante.
    imagenFocoMovil: z.string().optional(),
    borrador: z.boolean().default(false),
  }),
});

// Proyectos (31 dic 2026): fichas breves de proyectos culturales jóvenes de Mallorca, al estilo
// de un directorio. No son artículos ni se cobra por salir: es una muestra desinteresada.
// En WordPress serán un tipo de entrada propio («proyecto»).
const proyectos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/proyectos' }),
  schema: z.object({
    nombre: z.string(),
    // Una línea: qué es, en pocas palabras («Sello discográfico independiente»).
    que: z.string(),
    disciplina: z.enum(DISCIPLINAS.map((d) => d.slug) as [string, ...string[]]),
    // Municipio o barrio: «Palma», «Palma, Santa Catalina», «Inca».
    lugar: z.string(),
    desde: z.number().int().optional(),
    // Quién lo lleva, si lo dicen ellos mismos en público.
    quien: z.string().optional(),
    web: z.string().url().optional(),
    instagram: z.string().url().optional(),
    otros: z.array(z.object({ nombre: z.string(), url: z.string().url() })).default([]),
    imagen: z.string().optional(),
    imagenAlt: z.string().default(''),
    imagenPie: z.string().optional(),
    // Fecha en que entra en la muestra (ordena el listado: lo más nuevo, primero).
    alta: z.coerce.date(),
    // Fuentes públicas de cada dato (no se publican; sirven para revisar la ficha).
    fuentes: z.array(z.string()).default([]),
    borrador: z.boolean().default(false),
  }),
});

export const collections = { articulos, proyectos };
