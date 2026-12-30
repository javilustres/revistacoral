// Datos generales del medio. Todo lo que aquí se define equivale, en WordPress,
// a Ajustes generales, categorías y usuarios.

export const SITIO = {
  nombre: 'CORAL',
  lema: 'Revista de pensamiento crítico',
  descripcion:
    'CORAL es una revista de pensamiento crítico para jóvenes universitarios: política, economía, derecho, filosofía, psicología, sociedad, oratoria, literatura, relato, arte, diseño, cine, música y deportes.',
  frase: 'Pensar es la mayor forma de placer',
  instagram: 'https://www.instagram.com/revistacoral.ib/',
  // Correo al que escriben los anunciantes. Cambiarlo aquí cuando haya correo con dominio propio.
  correoAnunciantes: 'javiernavarrolustres@gmail.com',
  // Artículo fijado con los puestos que busca la revista (pie, menú y Redacción).
  convocatoria: '/coral/coral-necesita-tu-firma/',
  agencia: 'Florey',
  urlAgencia: 'https://florey.es',
};

// Criterio (30 dic 2026, decisión de Javi): la sección dice de qué trata el texto; el género
// (ensayo, crítica, relato…) va aparte, en el campo `formato` de cada artículo.
// Las secciones se agrupan en bloques, como en los periódicos: el menú y «Por secciones»
// siguen este orden.
export const BLOQUES = [
  { slug: 'poder', nombre: 'Poder' },
  { slug: 'ideas', nombre: 'Ideas' },
  { slug: 'cultura', nombre: 'Cultura' },
  { slug: 'vida', nombre: 'Vida' },
] as const;

// Secciones = categorías de WordPress. El orden es el del menú.
// `tono` es el color de cada sección: tiñe los huecos de imagen y la entrevista del mes.
export const SECCIONES = [
  { slug: 'politica', nombre: 'Política', bloque: 'poder', tono: 'oklch(0.36 0.05 250)' },
  { slug: 'economia', nombre: 'Economía', bloque: 'poder', tono: 'oklch(0.40 0.05 210)' },
  { slug: 'derecho', nombre: 'Derecho', bloque: 'poder', tono: 'oklch(0.34 0.04 230)' },
  { slug: 'filosofia', nombre: 'Filosofía', bloque: 'ideas', tono: 'oklch(0.40 0.05 110)' },
  { slug: 'psicologia', nombre: 'Psicología', bloque: 'ideas', tono: 'oklch(0.42 0.05 160)' },
  { slug: 'sociedad', nombre: 'Sociedad', bloque: 'ideas', tono: 'oklch(0.42 0.06 95)' },
  // Oratoria: sin jefe de sección definitivo por ahora (dic 2026); la estrena Antoni Pons.
  { slug: 'oratoria', nombre: 'Oratoria', bloque: 'ideas', tono: 'oklch(0.40 0.06 275)' },
  // Literatura: lo que se escribe sobre libros y autores. La ficción va en Relato.
  { slug: 'literatura', nombre: 'Literatura', bloque: 'cultura', tono: 'oklch(0.42 0.07 25)' },
  { slug: 'relato', nombre: 'Relato', bloque: 'cultura', tono: 'oklch(0.40 0.08 10)' },
  // La dirección sigue siendo /diseno/; el nombre incluye la pintura y las demás artes.
  { slug: 'diseno', nombre: 'Arte y diseño', bloque: 'cultura', tono: 'oklch(0.45 0.06 70)' },
  { slug: 'cine', nombre: 'Cine', bloque: 'cultura', tono: 'oklch(0.34 0.03 60)' },
  { slug: 'musica', nombre: 'Música', bloque: 'cultura', tono: 'oklch(0.38 0.06 300)' },
  { slug: 'deportes', nombre: 'Deportes', bloque: 'vida', tono: 'oklch(0.44 0.08 45)' },
  // Ciencia y Salud esperan a su jefe de sección: no salen hasta su primer artículo.
  { slug: 'ciencia', nombre: 'Ciencia', bloque: 'vida', tono: 'oklch(0.40 0.06 185)' },
  { slug: 'salud', nombre: 'Salud', bloque: 'vida', tono: 'oklch(0.42 0.07 140)' },
  // Coral: la casa. Avisos de la propia revista (qué buscamos, novedades). No sale en el
  // menú ni en «Por secciones»; su artículo fijado abre la portada bajo el carrusel.
  { slug: 'coral', nombre: 'Coral', bloque: 'casa', tono: 'oklch(0.50 0.12 35)' },
] as const;

// Géneros (campo `formato` de cada artículo). «articulo» es el genérico y no se muestra;
// los demás salen junto a la sección: «Literatura, ensayo».
export const FORMATOS = {
  articulo: '',
  entrevista: 'entrevista',
  ensayo: 'ensayo',
  critica: 'crítica',
  relato: 'relato',
  cronica: 'crónica',
  columna: 'columna',
} as const;

export const conFormato = (seccion: string, formato?: string) => {
  const genero = FORMATOS[(formato ?? 'articulo') as keyof typeof FORMATOS];
  return genero ? `${seccion}, ${genero}` : seccion;
};

// Secciones que no salen en el menú, en el pie ni en «Por secciones».
export const SECCIONES_CASA: readonly string[] = ['coral'];

// Autores = usuarios de WordPress. La firma manuscrita de cada uno se guarda en
// public/firmas/<slug>.svg (o .png / .webp) y aparece sola al final de sus artículos.
// `cargo` sale bajo el nombre en Redacción, en la página de autor y en la firma.
// Cargos según el Acta Fundacional (nov 2026).
export const AUTORES = [
  { slug: 'javi-lustres', nombre: 'Javi Lustres', cargo: 'Director, Literatura y Diseño', bio: '' },
  { slug: 'antoni-pons', nombre: 'Antoni Pons', cargo: 'Jefe de sección, Política y Economía', bio: '' },
  { slug: 'unai-aguero', nombre: 'Unai Agüero', cargo: 'Jefe de sección, Deportes y Música', bio: '' },
  { slug: 'jorge-fernandez', nombre: 'Jorge Fernández', cargo: 'Jefe de sección, Cine', bio: '' },
  { slug: 'dennis-garcia', nombre: 'Dennis García', cargo: 'Jefe de sección, Filosofía', bio: '' },
  { slug: 'cafe', nombre: 'Café', cargo: 'Redactor independiente', bio: '' },
] as const;

export const tonoDe = (slug?: string) => SECCIONES.find((s) => s.slug === slug)?.tono;

export type SlugSeccion = (typeof SECCIONES)[number]['slug'];
export type SlugAutor = (typeof AUTORES)[number]['slug'];
