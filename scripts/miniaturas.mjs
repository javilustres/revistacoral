// Hace copias pequeñas (640 y 1200 px de ancho) de las imágenes de los artículos, para que
// el móvil no descargue la grande. Se ejecuta sola antes de cada compilación y deja el
// resultado en public/imagenes/mini/ (no se guarda en el repositorio).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const origen = path.join(process.cwd(), 'public', 'imagenes');
const destino = path.join(origen, 'mini');
fs.mkdirSync(destino, { recursive: true });

for (const archivo of fs.readdirSync(origen).filter((f) => /\.(webp|jpe?g|png)$/i.test(f))) {
  const entrada = path.join(origen, archivo);
  const { width = 0 } = await sharp(entrada).metadata();
  for (const ancho of [640, 1200]) {
    if (width <= ancho) continue;
    const salida = path.join(destino, `${path.parse(archivo).name}-${ancho}.webp`);
    if (fs.existsSync(salida) && fs.statSync(salida).mtimeMs > fs.statSync(entrada).mtimeMs) continue;
    await sharp(entrada).resize({ width: ancho }).webp({ quality: 76 }).toFile(salida);
  }
}
