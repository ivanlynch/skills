// Verifica las reglas de dependencia de la arquitectura vertical slices (skill aplicar-vertical-slices). Sin dependencias: lee los imports con una regex.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const src = resolve(process.argv[2] ?? 'src');
const archivos = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

// 'features/reparto/ui/X.tsx' → { modulo: 'features/reparto', resto: 'ui/X.tsx' }
function ubicar(ruta) {
  const partes = relative(src, ruta).split('/');
  if (['features', 'platform', 'shared'].includes(partes[0]) && partes.length >= 2)
    return { modulo: partes.slice(0, 2).join('/'), resto: partes.slice(2).join('/') };
  if (['app', 'composicion'].includes(partes[0])) return { modulo: partes[0], resto: partes.slice(1).join('/') };
  return { modulo: null, resto: partes.join('/') };
}

const puede = {
  app: () => true,
  composicion: () => true,
  features: (destino, origen) => destino === origen || /^(platform|shared)\//.test(destino),
  platform: (destino, origen) => destino === origen,
  shared: (destino) => destino.startsWith('shared/'),
};

const errores = [];
for (const archivo of archivos(src)) {
  if (archivo.endsWith('.test.ts')) continue;
  const origen = ubicar(archivo);
  const codigo = readFileSync(archivo, 'utf8');
  for (const [, especificador] of codigo.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
    let destinoRuta;
    if (especificador.startsWith('@/')) destinoRuta = join(src, especificador.slice(2));
    else if (especificador.startsWith('.')) destinoRuta = resolve(dirname(archivo), especificador);
    else continue; // paquete externo
    const destino = ubicar(destinoRuta);
    const donde = `${relative(process.cwd(), archivo)} → ${especificador}`;
    if (!destino.modulo) continue; // archivo suelto de src, como global.css

    if (destino.modulo === origen.modulo) {
      if (destino.resto === '' || destino.resto === 'index')
        errores.push(`${donde}: un módulo no se importa a sí mismo por su index (ciclo)`);
      const capa = (r) => r.split('/')[0];
      if (capa(origen.resto) === 'ui' && capa(destino.resto) === 'data') errores.push(`${donde}: ui no importa data`);
      if (capa(origen.resto) !== 'ui' && capa(destino.resto) === 'ui' && origen.resto !== 'index.ts')
        errores.push(`${donde}: solo ui (y el index) importan ui`);
      continue;
    }
    if (destino.resto !== '' && destino.resto !== 'index')
      errores.push(`${donde}: import profundo, usá la API pública de ${destino.modulo}`);
    const capaOrigen = origen.modulo.split('/')[0];
    if (!puede[capaOrigen]?.(destino.modulo, origen.modulo))
      errores.push(`${donde}: ${capaOrigen} no puede depender de ${destino.modulo}`);
  }
}

if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}
console.log('Fronteras OK');
