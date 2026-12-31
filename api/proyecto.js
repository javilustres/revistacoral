// Recibe las propuestas del formulario «¿Tienes un proyecto?» de /proyectos/.
// Nada se publica solo: la propuesta se guarda y se avisa a la redacción, que la revisa y,
// si encaja, le hace su ficha en src/content/proyectos/.
//
// Mismas variables que api/correo.js (Upstash Redis y Resend). Las propuestas se guardan en la
// lista coral:proyectos (Vercel → Storage → revistacoral-database → Data Browser).

const CLAVE = 'coral:proyectos';
const FORMATO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DISCIPLINAS = ['musica', 'artes-visuales', 'escena', 'palabra', 'cine', 'espacios'];

// Texto limpio: sin caracteres de control ni < >, espacios simples y con tope de longitud.
const limpio = (v, max, saltos = false) => {
  let t = String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ');
  t = saltos ? t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : t.replace(/\s+/g, ' ');
  return t.trim().slice(0, max);
};

async function guardar(propuesta) {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return 'sin-configurar';
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['LPUSH', CLAVE, JSON.stringify(propuesta)]),
    });
    return r.ok ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}

async function avisar(p) {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) return;
  const texto = [
    `Proyecto: ${p.nombre}`,
    `Disciplina: ${p.disciplina}`,
    `Dónde: ${p.lugar}`,
    p.enlace ? `Enlace: ${p.enlace}` : null,
    '',
    p.descripcion,
    '',
    `Lo envía: ${p.persona} (${p.correo})`,
    '',
    'Todas las propuestas están en Vercel → Storage → revistacoral-database → Data Browser, clave coral:proyectos.',
  ]
    .filter((l) => l !== null)
    .join('\n');
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CORREO_REMITENTE || 'CORAL <onboarding@resend.dev>',
        to: process.env.CORREO_AVISOS || 'javiernavarrolustres@gmail.com',
        reply_to: p.correo,
        subject: `Proyecto propuesto para CORAL: ${p.nombre}`,
        text: texto,
      }),
    });
    if (!r.ok) console.error('Resend', r.status, await r.text());
  } catch (e) {
    console.error('Resend', e);
  }
}

export async function POST(request) {
  const quiereJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const responder = (status, mensaje) =>
    quiereJson
      ? Response.json({ mensaje }, { status })
      : new Response(
          `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CORAL</title><p>${mensaje}</p><p><a href="/proyectos/">Volver a Proyectos</a></p></html>`,
          { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        );
  const GRACIAS = 'Recibido. Lo leemos y, si encaja en la muestra, te escribimos.';

  let datos;
  try {
    datos = await request.formData();
  } catch {
    return responder(400, 'No hemos entendido el envío. Vuelve a intentarlo.');
  }

  // Robots: campo trampa relleno o formulario enviado en menos de 4 segundos. Se les responde
  // como si todo hubiera ido bien, para no darles pistas.
  if (datos.get('web')) return responder(200, GRACIAS);
  const t = Number(datos.get('t'));
  if (t && Date.now() - t < 4000) return responder(200, GRACIAS);

  const p = {
    nombre: limpio(datos.get('nombre'), 80),
    disciplina: String(datos.get('disciplina') ?? ''),
    lugar: limpio(datos.get('lugar'), 80),
    enlace: limpio(datos.get('enlace'), 200),
    descripcion: limpio(datos.get('descripcion'), 600, true),
    persona: limpio(datos.get('persona'), 80),
    correo: String(datos.get('correo') ?? '').trim().toLowerCase(),
    fecha: new Date().toISOString(),
  };

  if (!p.nombre || !p.lugar || !p.descripcion || !p.persona) {
    return responder(400, 'Faltan datos: rellena todos los campos obligatorios.');
  }
  if (!DISCIPLINAS.includes(p.disciplina)) return responder(400, 'Elige una disciplina de la lista.');
  if (p.correo.length > 254 || !FORMATO.test(p.correo)) {
    return responder(400, 'Ese correo no parece válido. Revísalo y vuelve a enviarlo.');
  }
  if (p.enlace && !/^https?:\/\/\S+\.\S+/.test(p.enlace)) {
    return responder(400, 'El enlace tiene que empezar por https://');
  }
  if (datos.get('acepto') !== 'si') {
    return responder(400, 'Para enviarlo necesitamos que aceptes la política de privacidad.');
  }

  const resultado = await guardar(p);
  if (resultado === 'ok') {
    await avisar(p);
    return responder(200, GRACIAS);
  }
  if (resultado === 'sin-configurar') {
    return responder(503, 'Todavía no podemos recibir propuestas. Vuelve a intentarlo dentro de unos días.');
  }
  return responder(502, 'No hemos podido enviarlo. Inténtalo de nuevo en un rato.');
}
