import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'check-boundaries.mjs');

// Copia del script con las listas cargadas, como queda instalado en un proyecto.
const dirCopia = mkdtempSync(join(tmpdir(), 'fronteras-script-'));
after(() => rmSync(dirCopia, { recursive: true }));
const CON_LISTAS = join(dirCopia, 'check-boundaries.mjs');
const copia = readFileSync(SCRIPT, 'utf8')
  .replace('const FRAMEWORK_UI = [', "const FRAMEWORK_UI = ['marco', ")
  .replace('const PERMITIDOS = [', "const PERMITIDOS = ['@marco/consultas', ");
writeFileSync(CON_LISTAS, copia);

function verificar(archivo, codigo, { conFeature = true, script = SCRIPT } = {}) {
  const src = mkdtempSync(join(tmpdir(), 'fronteras-'));
  try {
    if (conFeature) {
      mkdirSync(join(src, 'features/a'), { recursive: true });
      writeFileSync(join(src, 'features/a/index.ts'), '');
    }
    mkdirSync(dirname(join(src, archivo)), { recursive: true });
    writeFileSync(join(src, archivo), codigo);
    return spawnSync(process.execPath, [script, src], { encoding: 'utf8', timeout: 10_000 });
  } finally {
    rmSync(src, { recursive: true });
  }
}

const listaComentada = (comentario) => `export {\n${Array.from({ length: 30 }, (_, i) => `  n${i}, ${comentario}`).join('\n')}\n};`;

const prohibidos = [
  ['features/a/ui/x.tsx', "import type { B } from '@/features/b';", /features no puede depender/],
  ['features/a/ui/x.tsx', "const b = require('@/features/b');", /features no puede depender/],
  ['features/a/ui/x.tsx', "const b = import('@/features/b');", /features no puede depender/],
  ['features/a/ui/x.jsx', "import { api } from '../data/api';", /ui no importa data/],
  ['features/a/ui/x.tsx', "import { navegador } from 'marco-navegacion';", /envolvelo en platform/],
  ['features/a/ui/x.tsx', "import { Y } from '..';", /por su index/],
  ['features/a/model/x.ts', "import { Aviso } from 'marco-nativo';", /envolvelo en platform/],
  ['features/a/model/x.ts', "import { gps } from '@/platform/gps';", /model no importa platform/],
  ['features/a/model/x.ts', "import { Y } from '../ui/Y';", /solo ui y el index/],
  ['features/a/model/reglas.ts', "import { estado } from 'marco';", /reglas solo importa de su propio model/],
  ['features/a/model/pedidos/reglas.ts', "import { api } from '../../data/api';", /reglas solo importa de su propio model/],
  ['features/a/data/x.ts', "import * as gps from 'marco-ubicacion';", /envolvelo en platform/],
  ['features/a/data/x.ts', "import S from '@marco-nativo/almacen';", /envolvelo en platform/],
  ['features/a/data/x.ts', "import { regla } from '../model/reglas';", /solo tipos/],
  ['features/a/data/x.ts', "export type X = string\nexport { regla } from '../model/reglas'", /solo tipos/],
  ['composicion/x.ts', "import { store } from '@/features/a/model/store';", /import profundo/],
  ['composicion/x.ts', "import x from '@/app';", /composicion no puede depender/],
  ['platform/gps/index.ts', "import { red } from '@/platform/red';", /platform no puede depender/],
  ['shared/ui/x.ts', "import { gps } from '@/platform/gps';", /shared no puede depender/],
  ['components/Viejo.tsx', "import { X } from '@/features/a/ui/X';", /import profundo/],
  ['features/a/ui/x.tsx', "import * as gps from 'marco-ubicacion';", /marco-ubicacion: paquete no permitido ahí: envolvelo en platform/],
  ['features/a/ui/x.tsx', "import { navegacion } from '@marco-navegacion/nativo';", /paquete no permitido ahí/],
  ['features/a/hooks/x.ts', "import { api } from '../data/api';", /hooks\/x\.ts: .*capas ui, model y data/],
  ['features/a/x.ts', '', /a\/x\.ts: .*capas ui, model y data/],
  ['features/a/model/x.ts', "import { Boton } from '@/shared/ui';", /model no importa shared\/ui/],
  ['features/a/data/x.ts', "import { Boton } from '@/shared/ui';", /data no importa shared\/ui/],
  ['shared/ui/x.ts', "import { navegador } from 'marco-navegacion';", /paquete no permitido ahí/],
  ['features/a/ui/x.tsx', "import { s } from '~/features/b/model/store';", /usá el alias @\/ o corregilo/],
  ['composicion/x.ts', "import { B } from 'src/features/b';", /usá el alias @\/ o corregilo/],
  ['features/a/model/x.js', "import { B } from '@/features/b';", /features no puede depender/],
  ['features/a/model/reglas.js', "const m = require('marco');", /reglas solo importa/],
  ['features/a/ui/x.jsx', "import { navegador } from 'marco-navegacion';", /envolvelo en platform/],
  ['features/a/ui/X.componente', "<script>\nimport { B } from '@/features/b';\n</script>", /a\/ui\/X\.componente → @\/features\/b: features no puede depender/],
  ['features/a/ui/x.tsx', "import {\n  B, // arranca el GPS\n} from '@/features/b';", /features no puede depender de features\/b/],
  ['features/a/ui/x.tsx', "export {\n  B, /* arranca el GPS */\n} from '@/features/b';", /features no puede depender de features\/b/],
  ['features/a/ui/x.tsx', "import {\n  B, // viene from 'marco'\n} from '@/features/b';", /features no puede depender de features\/b/],
];
for (const [archivo, codigo, motivo] of prohibidos)
  test(`prohíbe en ${archivo}: ${codigo}`, () => {
    const { status, stderr } = verificar(archivo, codigo);
    assert.equal(status, 1);
    assert.match(stderr, motivo);
  });

const permitidos = [
  ['features/a/index.ts', "export { X } from './ui/X';\nexport { leer } from './model/x';"],
  ['features/a/ui/x.tsx', "import { Vista } from 'marco';\nimport { Boton } from '@/shared/ui';\nimport { caso } from '../model/caso';", CON_LISTAS],
  ['features/a/model/x.ts', "import { crearStore } from '@/shared/estado';\nimport { api } from '../data/api';"],
  ['features/a/model/reglas.ts', "import type { X } from './tipos';"],
  ['features/a/data/x.ts', "import { gps } from '@/platform/gps';\nimport type { Pedido } from '../model/reglas';"],
  ['shared/ui/x.ts', "import { crearStore } from '@/shared/estado';"],
  ['composicion/x.ts', "import { navegador } from 'marco-navegacion';\nimport { A } from '@/features/a';"],
  ['app/_layout.tsx', "import '@/global.css';\nimport { deps } from '@/composicion';"],
  ['App.tsx', "import { A } from '@/features/a';"],
  ['components/Viejo.tsx', "import { Boton } from '@/shared/ui';"],
  ['app/vieja.tsx', "import { Boton } from '@/components/boton';"],
  ['shared/estado/index.ts', "import { consultar } from '@marco/consultas';", CON_LISTAS],
  ['platform/gps/index.ts', "import * as gps from 'marco-ubicacion';"],
  ['features/a/ui/x.tsx', "import { estado } from 'marco';\nimport { jsx } from 'marco/interno';", CON_LISTAS],
  ['shared/ui/x.ts', "import { Vista } from 'marco';\nimport x from 'marco/interno';", CON_LISTAS],
  ['shared/ui/x.ts', "import { consultar } from '@marco/consultas';", CON_LISTAS],
  ['features/a/ui/x.tsx', "import { consultar } from '@marco/consultas';\nimport x from '@marco/consultas/interno';", CON_LISTAS],
  ['features/a/ui/X.componente', "<script>\nimport { caso } from '../model/caso';\nimport { Boton } from '@/shared/ui';\n</script>"],
  ['features/a/estilos.css', "@import '@/features/b/estilos.css';"],
  ['features/a/estilos.scss', '@import "marco/estilos";'],
  ['features/a/README.md', "import { B } from '@/features/b';"],
  ['features/a/ui/X.test.componente', "import { B } from '@/features/b';"],
  ['features/a/logo.svg', '<svg></svg>'],
  ['features/a/model/x.ts', listaComentada('// arranca el GPS')],
  ['features/a/model/x.ts', listaComentada('/* arranca el GPS */')],
];
for (const [archivo, codigo, script] of permitidos)
  test(`permite los imports normales de ${archivo}`, () => {
    const { status, stdout } = verificar(archivo, codigo, { script });
    assert.equal(status, 0);
    assert.equal(stdout, 'Fronteras OK\n');
  });

for (const archivo of ['features/a/model/x.ts', 'features/a/data/x.ts', 'features/a/index.ts', 'shared/estado/index.ts'])
  test(`el framework de interfaz no se importa en ${archivo}`, () => {
    const { status, stderr } = verificar(archivo, "import { x } from 'marco';", { script: CON_LISTAS });
    assert.equal(status, 1);
    assert.match(stderr, /\/x\.ts → marco: el framework de interfaz|\/index\.ts → marco: el framework de interfaz/);
  });

test('permite un paquete con scope solo por su nombre completo', () => {
  const { status, stderr } = verificar('features/a/ui/x.tsx', "import x from '@marco/consultas-extra';", { script: CON_LISTAS });
  assert.equal(status, 1);
  assert.match(stderr, /@marco\/consultas-extra: paquete no permitido ahí/);
});

test('avisa, sin fallar, cuando un módulo usa código viejo', () => {
  const { status, stdout } = verificar('features/a/ui/x.tsx', "import { fecha } from '@/utils/fecha';");
  assert.equal(status, 0);
  assert.match(stdout, /fuera de la estructura:\n.*utils\/fecha/);
});

test('falla si no encuentra ninguna feature', () => {
  const { status, stderr } = verificar('composicion/x.ts', '', { conFeature: false });
  assert.equal(status, 1);
  assert.match(stderr, /fronteras-\w+: no encontré ninguna feature/);
});

function correr(carpeta) {
  return spawnSync(process.execPath, [join(import.meta.dirname, 'check-boundaries.mjs'), carpeta], { encoding: 'utf8' });
}

test('falla si el alias repite la carpeta verificada', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'fronteras-'));
  try {
    for (const carpeta of ['src', 'fuente']) {
      const base = join(raiz, carpeta);
      mkdirSync(join(base, 'features/a'), { recursive: true });
      writeFileSync(join(base, 'features/a/index.ts'), `import { s } from '@/${carpeta}/features/b/model/store';`);
      const { status, stdout, stderr } = correr(base);
      assert.equal(status, 1);
      assert.match(stderr, new RegExp(`a/index\\.ts → @/${carpeta}/features/b/model/store: .*apuntar a ${carpeta}; importá sin repetir`));
      assert.equal(stdout, '');
    }
  } finally {
    rmSync(raiz, { recursive: true });
  }
});

test('falla con un mensaje claro si la carpeta no existe', () => {
  const { status, stderr } = correr(join(tmpdir(), 'fronteras-no-existe', 'src'));
  assert.equal(status, 1);
  assert.match(stderr, /fronteras-no-existe\/src: la carpeta a verificar no existe/);
  assert.doesNotMatch(stderr, /ENOENT/);
});
