// Publica en el perfil personal de LinkedIn de Javi el carrusel que indica
// .github/instagram/publicar-ahora.json (las mismas 6 diapositivas que Instagram),
// juntas en un PDF, que LinkedIn muestra como carrusel para pasar.
// - "modo": "comprobar" lo prepara todo (clave, PDF, texto y subida del PDF) pero no publica.
// - Antes de publicar espera a que el artículo esté visible en la web.
// - Los reels no se publican en LinkedIn.
// Los registros de este repositorio son públicos: nunca se imprime la clave.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const WEB = process.env.WEB_URL ?? 'https://revistacoral.vercel.app';
const VERSION = process.env.LI_VERSION ?? '202611'; // versión de la API de LinkedIn (AAAAMM)
const clave = (process.env.LI_TOKEN ?? '').trim();
const parar = (m) => { console.log(`ERROR: ${m}`); process.exit(1); };
if (!clave) parar('falta el secreto LI_TOKEN');
const espera = (s) => new Promise((r) => setTimeout(r, s * 1000));

const entrada = process.env.SLUG
  ? { slug: process.env.SLUG, modo: process.env.MODO || 'comprobar' }
  : JSON.parse(readFileSync('.github/instagram/publicar-ahora.json', 'utf8'));
const { slug, modo } = entrada;
if (!/^[a-z0-9-]+$/.test(slug ?? '')) parar('slug no válido');
if (!['publicar', 'comprobar'].includes(modo)) parar('modo no válido');
const carpeta = `.github/instagram/${slug}`;
const post = JSON.parse(readFileSync(`${carpeta}/post.json`, 'utf8'));
if (post.tipo === 'reel') { console.log('Es un reel: no se publica en LinkedIn'); process.exit(0); }
for (let n = 1; n <= 6; n++) if (!existsSync(`${carpeta}/${n}.jpg`)) parar(`falta la diapositiva ${n}`);

const md = readFileSync(`src/content/articulos/${slug}.md`, 'utf8');
const campo = (c) => md.split('---')[1].split('\n').find((l) => l.startsWith(`${c}:`))?.slice(c.length + 1).trim().replace(/^["']|["']$/g, '');
if (campo('borrador') === 'true') parar('el artículo está en borrador');
const url = `${WEB}/${campo('seccion')}/${slug}/`;

// Texto: el campo "linkedin" de post.json si existe; si no, el de Instagram con el enlace
// directo en lugar de «enlace en la bio» (en LinkedIn los enlaces sí funcionan).
let texto = (post.linkedin ?? post.texto ?? '').trim();
if (!post.linkedin) texto = texto.replace(/enlace en la bio\.?/gi, url).replace(/en la bio\.?/gi, url);
if (!texto.includes(url)) texto += `\n\n${url}`;
if (texto.length > 3000) parar('el texto pasa de 3.000 caracteres');
// LinkedIn corta el texto en algunos signos si no van protegidos con \.
const protegido = texto.replace(/[\\|{}@\[\]()<>#*_~]/g, (s) => `\\${s}`);
console.log(`Modo: ${modo} · ${url}`);

// PDF con las 6 diapositivas, una por página, sin recomprimir las imágenes.
function medidas(jpg) {
  let i = 2;
  while (i < jpg.length) {
    if (jpg[i] !== 0xff) { i++; continue; }
    const m = jpg[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { alto: jpg.readUInt16BE(i + 5), ancho: jpg.readUInt16BE(i + 7) };
    i += 2 + jpg.readUInt16BE(i + 2);
  }
  parar('no se pueden leer las medidas de una diapositiva');
}
function hacerPdf(jpgs) {
  const objetos = [];
  const anadir = (o) => { objetos.push(o); return objetos.length; };
  const catalogo = anadir(null), paginas = anadir(null), hijos = [];
  jpgs.forEach((jpg) => {
    const { ancho, alto } = medidas(jpg);
    const img = anadir([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${ancho} /Height ${alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`), jpg, Buffer.from('\nendstream')]);
    const dibujo = `q ${ancho} 0 0 ${alto} 0 0 cm /I Do Q`;
    const cont = anadir([Buffer.from(`<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`)]);
    hijos.push(anadir([Buffer.from(`<< /Type /Page /Parent ${paginas} 0 R /MediaBox [0 0 ${ancho} ${alto}] /Resources << /XObject << /I ${img} 0 R >> >> /Contents ${cont} 0 R >>`)]));
  });
  objetos[catalogo - 1] = [Buffer.from(`<< /Type /Catalog /Pages ${paginas} 0 R >>`)];
  objetos[paginas - 1] = [Buffer.from(`<< /Type /Pages /Kids [${hijos.map((h) => `${h} 0 R`).join(' ')}] /Count ${hijos.length} >>`)];
  const partes = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
  let pos = partes[0].length;
  const sitios = [];
  objetos.forEach((o, n) => {
    sitios.push(pos);
    const trozo = Buffer.concat([Buffer.from(`${n + 1} 0 obj\n`), ...o, Buffer.from('\nendobj\n')]);
    partes.push(trozo); pos += trozo.length;
  });
  const tabla = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${sitios.map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root ${catalogo} 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  return Buffer.concat([...partes, Buffer.from(tabla)]);
}
const pdf = hacerPdf([1, 2, 3, 4, 5, 6].map((n) => readFileSync(`${carpeta}/${n}.jpg`)));
console.log(`PDF preparado: 6 páginas, ${(pdf.length / 1048576).toFixed(1)} MB`);
if (pdf.length > 100 * 1048576) parar('el PDF pasa de 100 MB');
if (process.env.PDF_SALIDA) { writeFileSync(process.env.PDF_SALIDA, pdf); console.log(texto); process.exit(0); } // solo para probar en local

async function pedir(ruta, datos) {
  const r = await fetch(ruta.startsWith('http') ? ruta : `https://api.linkedin.com${ruta}`, {
    method: datos ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${clave}`, 'LinkedIn-Version': VERSION, 'X-Restli-Protocol-Version': '2.0.0',
      ...(datos && { 'Content-Type': 'application/json' }),
    },
    body: datos && JSON.stringify(datos),
  });
  const t = await r.text();
  if (!r.ok) {
    if (r.status === 401) throw new Error('la clave de LinkedIn ha caducado o no es válida: hay que generar otra y cambiar el secreto LI_TOKEN');
    throw new Error(`LinkedIn respondió ${r.status}: ${t.slice(0, 300)}`.split(clave).join('***'));
  }
  return { datos: t ? JSON.parse(t) : {}, cabeceras: r.headers };
}

try {
  const { datos: yo } = await pedir('/v2/userinfo');
  if (!yo.sub) parar('no se ha podido saber de quién es la clave');
  const autor = `urn:li:person:${yo.sub}`;
  console.log(`Clave válida (cuenta de ${yo.name ?? 'LinkedIn'})`);

  if (modo === 'publicar') {
    if (new Date(campo('fecha')) > new Date()) parar('la fecha todavía no ha llegado');
    let visible = false;
    for (let i = 0; i < 60 && !visible; i++) {
      visible = (await fetch(url, { method: 'HEAD', redirect: 'manual' })).status === 200;
      if (!visible) await espera(15);
    }
    if (!visible) parar('el artículo no aparece en la web; no se publica en LinkedIn');
    console.log('Artículo visible en la web');
  }

  const { datos: subida } = await pedir('/rest/documents?action=initializeUpload', { initializeUploadRequest: { owner: autor } });
  const { uploadUrl, document } = subida.value ?? {};
  if (!uploadUrl || !document) parar('LinkedIn no ha dado dónde subir el PDF');
  const r = await fetch(uploadUrl, { method: 'PUT', headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/pdf' }, body: pdf });
  if (!r.ok) parar(`no se ha podido subir el PDF (${r.status})`);
  console.log('PDF subido a LinkedIn');
  if (modo === 'comprobar') {
    console.log('--- Texto que saldría ---\n' + texto + '\n---');
    console.log('COMPROBADO: todo listo, no se ha publicado nada');
    process.exit(0);
  }
  let hecho;
  for (let i = 0; i < 6 && !hecho; i++) {
    try {
      hecho = await pedir('/rest/posts', {
        author: autor,
        commentary: protegido,
        visibility: 'PUBLIC',
        distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
        content: { media: { title: (post.titulo ?? campo('titulo')).replace(/<[^>]+>/g, '').slice(0, 200), id: document } },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      });
    } catch (e) {
      // El PDF puede tardar unos segundos en estar listo; si no, el error es otro.
      if (i < 5 && /document|processing|not ready|asset/i.test(e.message)) { await espera(10); continue; }
      throw e;
    }
  }
  const id = hecho.cabeceras.get('x-restli-id');
  console.log(`PUBLICADO: https://www.linkedin.com/feed/update/${id}/`);
} catch (e) { parar(e.message); }
