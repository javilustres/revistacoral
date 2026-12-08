// Publica los artículos programados cuya hora ya ha llegado.
// La web es estática: un artículo con fecha futura no se genera hasta la siguiente
// compilación. Este script mira qué artículos ya deberían estar fuera y todavía no
// están en la web; si encuentra alguno, lo anota en GITHUB_OUTPUT para que el flujo
// haga un commit vacío, que Vercel convierte en una nueva publicación.
import { readdirSync, readFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

const WEB = process.env.WEB_URL ?? 'https://revistacoral.vercel.app';
const CARPETA = 'src/content/articulos';
const ahora = Date.now();
const DOS_SEMANAS = 14 * 24 * 3600 * 1000;

const campo = (cabecera, nombre) => {
  const linea = cabecera.split('\n').find((l) => l.startsWith(`${nombre}:`));
  return linea?.slice(nombre.length + 1).trim().replace(/^["']|["']$/g, '');
};

const pendientes = [];
for (const archivo of readdirSync(CARPETA).filter((f) => f.endsWith('.md'))) {
  const texto = readFileSync(join(CARPETA, archivo), 'utf8');
  const cabecera = texto.split('---')[1] ?? '';
  if (campo(cabecera, 'borrador') === 'true') continue;
  const fecha = new Date(campo(cabecera, 'fecha'));
  // Solo los que han vencido hace poco: los antiguos ya están publicados.
  if (isNaN(fecha) || fecha > ahora || ahora - fecha > DOS_SEMANAS) continue;
  const url = `${WEB}/${campo(cabecera, 'seccion')}/${archivo.replace(/\.md$/, '')}/`;
  const respuesta = await fetch(url, { method: 'HEAD', redirect: 'manual' });
  console.log(`${respuesta.status} ${url}`);
  if (respuesta.status === 404) pendientes.push(campo(cabecera, 'titulo'));
}

if (process.env.FORZAR === 'true' && pendientes.length === 0) pendientes.push('publicación manual');

console.log(pendientes.length ? `Por publicar: ${pendientes.join(' | ')}` : 'Nada que publicar.');
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `publicar=${pendientes.length > 0}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, `mensaje=Publica: ${pendientes.join(' | ').replace(/\n/g, ' ')}\n`);
}
