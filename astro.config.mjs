import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Sin dominio propio todavía: en Vercel se usa la URL de producción del proyecto.
// Cuando haya dominio, basta con definir SITE_URL en las variables de entorno.
const sitio =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:4321');

// Sitio 100 % estático. La única función de servidor vive aparte, en /api/correo.js.
export default defineConfig({
  site: sitio,
  output: 'static',
  // Mismas URL que tendrá WordPress con enlaces permanentes /%category%/%postname%/
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (pagina) => !pagina.endsWith('/buscar/') })],
});
