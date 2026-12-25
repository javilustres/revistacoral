// Guarda los correos que la gente deja en el pie de página.
// Es la única pieza del sitio que se ejecuta en el servidor: una función de Vercel
// (carpeta /api). El resto de la web es estática.

const CLAVE = 'coral:correos';
const FORMATO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Almacén: Upstash Redis por su API REST. Guarda correo → fecha del consentimiento.
// HSETNX no pisa la fecha si el correo ya estaba, así que apuntarse dos veces no duplica.
async function guardar(correo, idioma = 'es') {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return 'sin-configurar';

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['HSETNX', CLAVE, correo, new Date().toISOString()]),
    });
    if (!r.ok) return 'error';
    // Idioma de la newsletter de cada correo (es o ca). Si se vuelve a apuntar, se actualiza.
    await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['HSET', 'coral:idiomas', correo, idioma]),
    }).catch(() => {});
    return 'ok';
  } catch {
    return 'error';
  }
}

export async function POST(request) {
  const quiereJson = request.headers.get('accept')?.includes('application/json') ?? false;

  // Con JavaScript el formulario espera JSON; sin él, una página mínima.
  const responder = (status, mensaje) =>
    quiereJson
      ? Response.json({ mensaje }, { status })
      : new Response(
          `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CORAL</title><p>${mensaje}</p><p><a href="/">Volver a CORAL</a></p></html>`,
          { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        );

  let datos;
  try {
    datos = await request.formData();
  } catch {
    return responder(400, 'No hemos entendido el envío. Vuelve a intentarlo.');
  }

  // Campo trampa relleno: es un robot. Se responde como si todo hubiera ido bien.
  if (datos.get('web')) return responder(200, 'Hecho. Te escribiremos cuando haya novedades.');

  const correo = String(datos.get('correo') ?? '').trim().toLowerCase();
  if (correo.length > 254 || !FORMATO.test(correo)) {
    return responder(400, 'Ese correo no parece válido. Revísalo y vuelve a enviarlo.');
  }
  if (datos.get('acepto') !== 'si') {
    return responder(400, 'Para guardar tu correo necesitamos que aceptes la política de privacidad.');
  }

  const idioma = datos.get('idioma') === 'ca' ? 'ca' : 'es';
  const resultado = await guardar(correo, idioma);
  if (resultado === 'ok') return responder(200, 'Hecho. Te escribiremos cuando haya novedades.');
  if (resultado === 'sin-configurar') {
    return responder(503, 'Todavía no podemos guardar correos. Vuelve a intentarlo dentro de unos días.');
  }
  return responder(502, 'No hemos podido guardar tu correo. Inténtalo de nuevo en un rato.');
}
