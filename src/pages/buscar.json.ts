// Índice del buscador: se genera al construir el sitio.
import type { APIRoute } from 'astro';
import { getArticulos, fechaLarga } from '../lib/articulos';

const llano = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const GET: APIRoute = async () => {
  const articulos = await getArticulos();
  const indice = articulos.map((a) => ({
    titulo: a.titulo,
    extracto: a.extracto,
    url: a.url,
    seccion: a.seccionInfo.nombre,
    autor: a.autorInfo.nombre,
    fecha: fechaLarga(a.fecha),
    texto: llano(
      [a.titulo, a.extracto, a.seccionInfo.nombre, a.autorInfo.nombre, a.etiquetas.join(' '), a.entrada.body ?? ''].join(' '),
    ),
  }));

  return new Response(JSON.stringify(indice), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
