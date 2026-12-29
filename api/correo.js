// Guarda los correos que la gente deja en los formularios de suscripción y avisa por correo.
// Es la única pieza del sitio que se ejecuta en el servidor: una función de Vercel
// (carpeta /api). El resto de la web es estática.
//
// Envío de correos con Resend (resend.com), por su API. Variables en Vercel:
//   RESEND_API_KEY     clave de Resend. Sin ella no se envía nada, pero el correo se guarda igual.
//   CORREO_AVISOS      dónde llega el aviso de cada alta (por defecto, el de Javi).
//   CORREO_REMITENTE   remitente de la bienvenida, p. ej. «CORAL <hola@revistacoral.com>».
//                      Solo funciona con un dominio verificado en Resend; mientras no lo haya,
//                      no se manda bienvenida y el aviso sale de onboarding@resend.dev.

const CLAVE = 'coral:correos';
const FORMATO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Almacén: Upstash Redis por su API REST. Guarda correo → fecha del consentimiento.
// HSETNX no pisa la fecha si el correo ya estaba, así que apuntarse dos veces no duplica.
async function guardar(correo, idioma = 'es', nombre = '') {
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
    // HSETNX devuelve 1 si el correo es nuevo y 0 si ya estaba.
    const nuevo = (await r.json().catch(() => ({})))?.result === 1;
    // Idioma de la newsletter de cada correo (es o ca). Si se vuelve a apuntar, se actualiza.
    await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['HSET', 'coral:idiomas', correo, idioma]),
    }).catch(() => {});
    // Nombre, si lo ha dejado (opcional). Si se vuelve a apuntar con otro nombre, se actualiza.
    if (nombre) {
      await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(['HSET', 'coral:nombres', correo, nombre]),
      }).catch(() => {});
    }
    return nuevo ? 'nuevo' : 'repetido';
  } catch {
    return 'error';
  }
}

async function enviar({ from, to, subject, text }) {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) return;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!r.ok) console.error('Resend', r.status, await r.text());
  } catch (e) {
    console.error('Resend', e);
  }
}

// Aviso a la redacción y bienvenida al suscriptor. Si falla, el alta ya está guardada.
async function avisar(correo, idioma, nombre = '') {
  const remitente = process.env.CORREO_REMITENTE;
  const avisos = process.env.CORREO_AVISOS || 'javiernavarrolustres@gmail.com';
  await Promise.all([
    enviar({
      from: remitente || 'CORAL <onboarding@resend.dev>',
      to: avisos,
      subject: `Nuevo suscriptor en CORAL: ${nombre ? `${nombre} (${correo})` : correo}`,
      text: `${nombre ? `${nombre} (${correo})` : correo} se ha suscrito a CORAL (newsletter en ${idioma === 'ca' ? 'catalán' : 'castellano'}).\n\nLa lista completa está en Vercel → Storage → revistacoral-database → Data Browser, clave coral:correos (nombres en coral:nombres).`,
    }),
    remitente &&
      enviar({
        from: remitente,
        to: correo,
        subject: idioma === 'ca' ? 'Ja ets a CORAL' : 'Ya estás en CORAL',
        text:
          idioma === 'ca'
            ? (nombre ? `Hola, ${nombre}:\n\n` : '') + 'Gràcies per subscriure’t a CORAL. T’escriurem quan publiquem articles nous.\n\nPensar és la forma més gran de plaer.\n\nhttps://revistacoral.vercel.app\n\nSi no t’hi vols quedar, respon a aquest correu i et donarem de baixa.'
            : (nombre ? `Hola, ${nombre}:\n\n` : '') + 'Gracias por suscribirte a CORAL. Te escribiremos cuando publiquemos artículos nuevos.\n\nPensar es la mayor forma de placer.\n\nhttps://revistacoral.vercel.app\n\nSi no quieres seguir, responde a este correo y te damos de baja.',
      }),
  ]);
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
  // Nombre opcional: sin saltos de línea ni caracteres de control, y como mucho 80 caracteres.
  const nombre = String(datos.get('nombre') ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const resultado = await guardar(correo, idioma, nombre);
  if (resultado === 'nuevo') await avisar(correo, idioma, nombre);
  if (resultado === 'nuevo' || resultado === 'repetido') {
    return responder(200, 'Hecho. Te escribiremos cuando haya novedades.');
  }
  if (resultado === 'sin-configurar') {
    return responder(503, 'Todavía no podemos guardar correos. Vuelve a intentarlo dentro de unos días.');
  }
  return responder(502, 'No hemos podido guardar tu correo. Inténtalo de nuevo en un rato.');
}
