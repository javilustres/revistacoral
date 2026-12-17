// Comprueba la clave de Instagram SIN publicar nada: nunca llama a /media_publish.
// Los registros de este repositorio son públicos: no se imprime ninguna clave.
const CUENTA = '17841433402476514';
const clave = (process.env.IG_TOKEN_PUBLICAR ?? '').trim();
if (!clave) { console.log('FALTA el secreto IG_TOKEN_PUBLICAR'); process.exit(1); }
const tipo = clave.startsWith('EAA') ? 'EAA' : clave.startsWith('IG') ? 'IG' : 'otro';
console.log('Tipo de clave:', tipo);
const API = tipo === 'IG' ? 'https://graph.instagram.com/v25.0' : 'https://graph.facebook.com/v25.0';
const yo = tipo === 'IG' ? 'me' : CUENTA;
const limpio = (t) => String(t).split(clave).join('***');
async function pedir(ruta, datos) {
  const r = await fetch(`${API}/${ruta}`, {
    method: datos ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${clave}`, ...(datos && { 'Content-Type': 'application/json' }) },
    body: datos && JSON.stringify(datos),
  });
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(limpio(`${j.error.code}/${j.error.error_subcode ?? '-'} ${j.error.message} ${j.error.error_user_msg ?? ''}`));
  return j;
}
let fallos = 0;
async function paso(nombre, f) {
  try { const v = await f(); console.log('BIEN ', nombre, v ?? ''); return v; }
  catch (e) { fallos++; console.log('FALLA', nombre, '->', limpio(e.message)); }
}
await paso('cuenta', async () => (await pedir(`${yo}?fields=username`)).username);
await paso('permisos', async () => (await pedir('me/permissions')).data.filter((p) => p.status === 'granted').map((p) => p.permission).join(', '));
await paso('datos de la clave', async () => {
  const d = (await pedir(`debug_token?input_token=${encodeURIComponent(clave)}`)).data;
  const f = (t) => (t ? new Date(t * 1000).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) : 'sin fecha');
  return JSON.stringify({ app: d.application, tipo: d.type, creada: f(d.issued_at), caduca: d.expires_at ? f(d.expires_at) : 'nunca', permisos: d.scopes, activos: d.granular_scopes });
});
await paso('cupo de publicación', async () => JSON.stringify((await pedir(`${yo}/content_publishing_limit?fields=quota_usage,config`)).data));
const base = `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/${process.env.GITHUB_SHA}/.github/prueba`;
const hijos = [];
for (let n = 1; n <= 6; n++) {
  const id = await paso(`diapositiva ${n}`, async () => (await pedir(`${yo}/media`, { image_url: `${base}/${n}.jpg`, is_carousel_item: true })).id);
  if (!id) break;
  hijos.push(id);
}
if (hijos.length === 6) {
  const id = await paso('carrusel preparado (sin publicar)', async () => (await pedir(`${yo}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), caption: 'Prueba sin publicar' })).id);
  if (id) await paso('estado del carrusel', async () => {
    for (let i = 0; i < 12; i++) {
      const s = (await pedir(`${id}?fields=status_code`)).status_code;
      if (s === 'FINISHED') return s;
      if (s === 'ERROR' || s === 'EXPIRED') throw new Error(s);
      await new Promise((r) => setTimeout(r, 5000));
    }
    throw new Error('no terminó a tiempo');
  });
}
console.log(fallos ? `RESULTADO: ${fallos} fallo(s)` : 'RESULTADO: todo bien');
process.exit(fallos ? 1 : 0);
