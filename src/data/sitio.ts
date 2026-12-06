// Datos generales del medio. Todo lo que aquí se define equivale, en WordPress,
// a Ajustes generales, categorías y usuarios.

export const SITIO = {
  nombre: 'CORAL',
  lema: 'Revista de pensamiento crítico',
  descripcion:
    'CORAL es una revista de pensamiento crítico para jóvenes universitarios: literatura, arte, política, psicología, deportes, música y cine.',
  agencia: 'Florey',
  urlAgencia: 'https://florey.es',
};

// Secciones = categorías de WordPress. El orden es el del menú.
// `tono` es el color de cada sección: tiñe los huecos de imagen y el visor de portada.
export const SECCIONES = [
  { slug: 'literatura', nombre: 'Literatura', tono: 'oklch(0.42 0.07 25)' },
  { slug: 'arte', nombre: 'Arte', tono: 'oklch(0.45 0.06 70)' },
  { slug: 'politica', nombre: 'Política', tono: 'oklch(0.36 0.05 250)' },
  { slug: 'psicologia', nombre: 'Psicología', tono: 'oklch(0.42 0.05 160)' },
  { slug: 'deportes', nombre: 'Deportes', tono: 'oklch(0.44 0.08 45)' },
  { slug: 'musica', nombre: 'Música', tono: 'oklch(0.38 0.06 300)' },
  { slug: 'cine', nombre: 'Cine', tono: 'oklch(0.34 0.03 60)' },
] as const;

// Cabecera: tres secciones a la izquierda del logotipo y las cuatro de cultura dentro
// de la cápsula de la derecha. El menú lateral las muestra todas.
export const NAV_IZQUIERDA = ['politica', 'psicologia', 'deportes'] as const;
export const NAV_CAPSULA = ['literatura', 'arte', 'musica', 'cine'] as const;

// Autores = usuarios de WordPress. La firma manuscrita de cada uno se guarda en
// public/firmas/<slug>.svg (o .png / .webp) y aparece sola al final de sus artículos.
export const AUTORES = [
  { slug: 'javi-lustres', nombre: 'Javi Lustres', bio: '' },
  { slug: 'toni-pons', nombre: 'Toni Pons', bio: '' },
  { slug: 'agente-misterioso', nombre: 'Agente Misterioso', bio: '' },
  { slug: 'unai-aguero', nombre: 'Unai Agüero', bio: '' },
  { slug: 'jorge-fernandez', nombre: 'Jorge Fernández', bio: '' },
] as const;

export const tonoDe = (slug?: string) => SECCIONES.find((s) => s.slug === slug)?.tono;

export type SlugSeccion = (typeof SECCIONES)[number]['slug'];
export type SlugAutor = (typeof AUTORES)[number]['slug'];
