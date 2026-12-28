// Verifica las fronteras entre módulos y capas de la arquitectura vertical slices. Sin dependencias: lee los imports con una regex.
// Uso: node scripts/check-boundaries.mjs [carpeta], por defecto src.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';

const ALIAS = '@/'; // alias de tsconfig.json que apunta a la carpeta verificada
// Completar al instalar. El paquete que navega no va en ninguna: se envuelve en platform/.
const FRAMEWORK_UI = []; // framework de interfaz: solo ui/ y shared/ui
const PERMITIDOS = []; // demás paquetes externos para features y shared
// Con otro alias: un prefijo seguido de una carpeta de la estructura y algo dentro. '@acme/shared' sigue siendo un paquete.
const OTRO_ALIAS = /^(?:[^./][^/]*\/|[@~#])(features|platform|shared|composicion|app)\/./;
const src = resolve(process.argv[2] ?? 'src');
if (!existsSync(src)) {
  console.error(`${src}: la carpeta a verificar no existe`);
  process.exit(1);
}
const carpeta = basename(src);
const archivos = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? archivos(join(dir, e.name))
      : !/\.test\.\w+$|\.(md|css|scss|sass|less|styl)$/.test(e.name)
        ? [join(dir, e.name)]
        : [],
  );

// 'features/reparto/ui/X.tsx' → { modulo: 'features/reparto', resto: 'ui/X.tsx' }. Sin módulo: código todavía fuera de la estructura.
function ubicar(ruta) {
  const partes = relative(src, ruta).split('/');
  if (['features', 'platform', 'shared'].includes(partes[0]) && partes.length >= 2)
    return { modulo: partes.slice(0, 2).join('/'), resto: partes.slice(2).join('/') };
  if (['app', 'composicion'].includes(partes[0])) return { modulo: partes[0], resto: partes.slice(1).join('/') };
  return { modulo: null, resto: partes.join('/') };
}

const capa = (resto) => resto.split('/')[0];
const puede = {
  app: () => true,
  composicion: (destino) => destino !== 'app',
  features: (destino) => /^(platform|shared)\//.test(destino),
  platform: () => false,
  shared: (destino) => destino.startsWith('shared/'),
};

// import/export ... from, import '...', import('...') y require('...'). El primer grupo marca `import type`.
// Cada comentario se lee de una sola forma; si no, una lista de `export` comentada cuelga el chequeo.
const IMPORTS = /(?:\b(?:import|export)\s+(type\s)?(?:[\w\s{},*$]|\/\/.*[\r\n]|\/\*(?:(?!\*\/)[\s\S])*\*\/)*?from\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;

const errores = [];
let hayFeatures = false;
const sinMigrar = [];
for (const archivo of archivos(src)) {
  const imports = [...readFileSync(archivo, 'utf8').matchAll(IMPORTS)];
  // Con otra extensión (componentes de un framework) solo cuenta si importa algo: el resto son imágenes, datos y demás.
  if (!/\.[jt]sx?$/.test(archivo) && !imports.length) continue;
  const origen = ubicar(archivo);
  const capaOrigen = origen.modulo?.startsWith('features/') ? capa(origen.resto) : null; // null fuera de una feature
  const esReglas = capaOrigen === 'model' && /\/reglas\.[jt]s$/.test(origen.resto);
  if (origen.modulo?.startsWith('features/') && origen.resto) {
    hayFeatures = true;
    if (!/^(ui|model|data)\/|^index\.[jt]sx?$/.test(origen.resto))
      errores.push(`${relative(process.cwd(), archivo)}: en una feature solo van index.ts y las capas ui, model y data`);
  }

  for (const [, soloTipo, especificador] of imports) {
    const donde = `${relative(process.cwd(), archivo)} → ${especificador}`;
    const error = (motivo) => errores.push(`${donde}: ${motivo}`);

    if (`${especificador}/`.startsWith(`${ALIAS}${carpeta}/`)) {
      error(`el alias ${ALIAS} tiene que apuntar a ${carpeta}; importá sin repetir ${carpeta}/`);
      continue;
    }

    if (!especificador.startsWith(ALIAS) && !especificador.startsWith('.')) {
      const en = (lista) => lista.some((p) => especificador === p || especificador.startsWith(`${p}/`));
      const esUi = capaOrigen === 'ui' || origen.modulo === 'shared/ui';
      if (OTRO_ALIAS.test(especificador)) error(`usá el alias ${ALIAS} o corregilo en el script`);
      else if (esReglas) error('reglas solo importa de su propio model');
      else if (/^(features|shared)\//.test(origen.modulo) && !en(PERMITIDOS) && !(esUi && en(FRAMEWORK_UI)))
        error(
          en(FRAMEWORK_UI)
            ? 'el framework de interfaz solo se importa en ui/ y shared/ui'
            : 'paquete no permitido ahí: envolvelo en platform/ o sumalo a una lista del script',
        );
      continue;
    }

    const destino = ubicar(
      especificador.startsWith('.') ? resolve(dirname(archivo), especificador) : join(src, especificador.slice(ALIAS.length)),
    );
    const mismoModulo = destino.modulo === origen.modulo;
    if (esReglas && !(mismoModulo && capa(destino.resto) === 'model')) error('reglas solo importa de su propio model');

    if (['model', 'data'].includes(capaOrigen) && destino.modulo === 'shared/ui') error(`${capaOrigen} no importa shared/ui`);

    if (!destino.modulo) {
      const esCodigo = !/\.(?![jt]sx?$)\w+$/.test(especificador); // global.css o logo.png no cuentan
      // Las pantallas viejas viven en app/ y usan código viejo: avisar por cada una taparía lo que importa la estructura nueva.
      if (origen.modulo && origen.modulo !== 'app' && esCodigo) sinMigrar.push(donde);
      continue;
    }
    if (mismoModulo) {
      if (destino.resto === '' || destino.resto === 'index') error('un módulo no se importa a sí mismo por su index (ciclo)');
      if (capaOrigen === 'ui' && capa(destino.resto) === 'data') error('ui no importa data');
      if (['model', 'data'].includes(capaOrigen) && capa(destino.resto) === 'ui') error('solo ui y el index importan ui');
      if (capaOrigen === 'data' && capa(destino.resto) === 'model' && !soloTipo)
        error('data importa de model solo tipos (import type)');
      continue;
    }
    if (destino.resto !== '' && destino.resto !== 'index') error(`import profundo, usá la API pública de ${destino.modulo}`);
    if (capaOrigen === 'model' && destino.modulo.startsWith('platform/'))
      error('model no importa platform, llega por data o por contrato');
    if (origen.modulo && !puede[capa(origen.modulo)](destino.modulo))
      error(`${capa(origen.modulo)} no puede depender de ${destino.modulo}`);
  }
}

if (!hayFeatures) errores.push(`${src}: no encontré ninguna feature en features/`);

if (sinMigrar.length) console.log(`Aviso, imports hacia código fuera de la estructura:\n${sinMigrar.join('\n')}`);
if (errores.length) {
  console.error(errores.join('\n'));
  process.exit(1);
}
console.log('Fronteras OK');
