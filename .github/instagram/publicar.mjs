// Publica en Instagram el carrusel (o el reel) que indica publicar-ahora.json.
// - "modo": "comprobar" hace todo menos publicar. Solo "publicar" publica.
// - Antes espera a que el artículo esté visible en la web.
// - No publica dos veces: si ya hay una publicación reciente con el mismo texto, para.
// Los registros de este repositorio son públicos: nunca se imprime la clave.
import { readFileSync, existsSync } from 'node:fs';
const WEB = process.env.WEB_URL ?? 'https://revistacoral.vercel.app';
const CUENTA = '17841433402476514'; // Instagram de CORAL (no es secreto)
const API = 'https://graph.facebook.com/v25.0';
const clave = (process.env.IG_TOKEN_PUBLICAR ?? '').trim();
const parar = (m) => { console.log(`ERROR: ${m}`); process.exit(1); };
if (!clave) parar('falta el secreto IG_TOKEN_PUBLICAR');
const espera = (s) => new Promise((r) => setTimeout(r, s * 1000));

const { slug, modo } = JSON.parse(readFileSync('.github/instagram/publicar-ahora.json', 'utf8'));
if (!/^[a-z0-9-]+$/.test(slug ?? '')) parar('slug no válido');
if (!['publicar', 'comprobar'].includes(modo)) parar('modo no válido');
const carpeta = `.github/instagram/${slug}`;
const post = JSON.parse(readFileSync(`${carpeta}/post.json`, 'utf8'));
const { texto } = post;
if (!texto || texto.length > 2200) parar('el texto de la publicación falta o pasa de 2.200 caracteres');
// Reel: post.json con "tipo": "reel", "video" (ruta en la web, p. ej. /reels/x.mp4),
// "fecha" (no sale antes) y opcional "portada_ms" (fotograma de la portada).
const esReel = post.tipo === 'reel';
// Carrusel suelto (sin artículo en la web): post.json con "tipo": "carrusel",
// "fecha" (no sale antes) y "diapositivas" (de 2 a 10 imágenes, 1.jpg, 2.jpg…).
const esSuelto = post.tipo === 'carrusel';
const total = esSuelto ? post.diapositivas : 6;
let url;
if (esReel) {
  if (!/^\/reels\/[a-z0-9-]+\.mp4$/.test(post.video ?? '')) parar('ruta de vídeo no válida');
  if (!post.fecha || isNaN(new Date(post.fecha))) parar('falta la fecha del reel');
  url = `${WEB}${post.video}`;
} else {
  if (esSuelto) {
    if (!Number.isInteger(total) || total < 2 || total > 10) parar('número de diapositivas no válido');
    if (!post.fecha || isNaN(new Date(post.fecha))) parar('falta la fecha del carrusel');
    url = WEB;
  }
  for (let n = 1; n <= total; n++) if (!existsSync(`${carpeta}/${n}.jpg`)) parar(`falta la diapositiva ${n}`);
}
const md = esReel || esSuelto ? '' : readFileSync(`src/content/articulos/${slug}.md`, 'utf8');
const campo = (c) => md.split('---')[1].split('\n').find((l) => l.startsWith(`${c}:`))?.slice(c.length + 1).trim().replace(/^["']|["']$/g, '');
if (!esReel && !esSuelto) {
  if (campo('borrador') === 'true') parar('el artículo está en borrador');
  url = `${WEB}/${campo('seccion')}/${slug}/`;
}
console.log(`Modo: ${modo} · ${esReel ? 'reel' : esSuelto ? `carrusel suelto (${total})` : 'carrusel'} · ${url}`);

async function pedir(ruta, datos) {
  const r = await fetch(`${API}/${ruta}`, {
    method: datos ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${clave}`, ...(datos && { 'Content-Type': 'application/json' }) },
    body: datos && JSON.stringify(datos),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(String(j.error?.message ?? `HTTP ${r.status}`).split(clave).join('***'));
  return j;
}
const limpio = (t) => (t ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

try {
  if (modo === 'publicar') {
    if (new Date(esReel || esSuelto ? post.fecha : campo('fecha')) > new Date()) parar('la fecha todavía no ha llegado');
    let visible = false;
    for (let i = 0; i < 60 && !visible; i++) {
      visible = (await fetch(url, { method: 'HEAD', redirect: 'manual' })).status === 200;
      if (!visible) await espera(15);
    }
    if (!visible) parar(esReel ? 'el vídeo no está en la web' : 'el artículo no aparece en la web; no se publica en Instagram');
    console.log(esReel ? 'Vídeo disponible en la web' : 'Artículo visible en la web');
  }
  const { data = [] } = await pedir(`${CUENTA}/media?fields=caption,permalink&limit=30`);
  const ya = data.find((m) => limpio(m.caption) === limpio(texto));
  if (ya) { console.log(`Ya estaba publicado: ${ya.permalink}`); process.exit(0); }

  let id;
  if (esReel) {
    const datos = { media_type: 'REELS', video_url: url, caption: texto, share_to_feed: true };
    if (Number.isInteger(post.portada_ms)) datos.thumb_offset = post.portada_ms;
    ({ id } = await pedir(`${CUENTA}/media`, datos));
  } else {
    const base = `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/${process.env.GITHUB_SHA}/${carpeta}`;
    const hijos = [];
    for (let n = 1; n <= total; n++) hijos.push((await pedir(`${CUENTA}/media`, { image_url: `${base}/${n}.jpg`, is_carousel_item: true })).id);
    ({ id } = await pedir(`${CUENTA}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), caption: texto }));
  }
  let estado;
  for (let i = 0; i < (esReel ? 90 : 30); i++) {
    estado = (await pedir(`${id}?fields=status_code`)).status_code;
    if (estado !== 'IN_PROGRESS') break;
    await espera(5);
  }
  if (estado !== 'FINISHED') parar(`Instagram no ha podido preparar ${esReel ? 'el reel' : 'el carrusel'} (${estado})`);
  console.log(esReel ? 'Reel preparado' : 'Carrusel preparado');
  if (modo === 'comprobar') { console.log('COMPROBADO: todo listo, no se ha publicado nada'); process.exit(0); }
  const hecho = await pedir(`${CUENTA}/media_publish`, { creation_id: id });
  const { permalink } = await pedir(`${hecho.id}?fields=permalink`);
  console.log(`PUBLICADO: ${permalink}`);
} catch (e) { parar(e.message); }
