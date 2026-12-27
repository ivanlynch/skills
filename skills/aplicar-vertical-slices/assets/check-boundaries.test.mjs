import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'check-boundaries.mjs');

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
  ['features/a/ui/x.tsx', "import { router } from 'expo-router';", /no navega/],
  ['features/a/ui/x.tsx', "import { Y } from '..';", /por su index/],
  ['features/a/model/x.ts', "import { Alert } from 'react-native';", /se envuelve en platform/],
  ['features/a/model/x.ts', "import { gps } from '@/platform/gps';", /model no importa platform/],
  ['features/a/model/x.ts', "import { Y } from '../ui/Y';", /solo ui y el index/],
  ['features/a/model/reglas.ts', "import { useState } from 'react';", /reglas solo importa de su propio model/],
  ['features/a/model/pedidos/reglas.ts', "import { api } from '../../data/api';", /reglas solo importa de su propio model/],
  ['features/a/data/x.ts', "import * as Location from 'expo-location';", /se envuelve en platform/],
  ['features/a/data/x.ts', "import S from '@react-native-async-storage/async-storage';", /se envuelve en platform/],
  ['features/a/data/x.ts', "import { regla } from '../model/reglas';", /solo tipos/],
  ['features/a/data/x.ts', "export type X = string\nexport { regla } from '../model/reglas'", /solo tipos/],
  ['composicion/x.ts', "import { store } from '@/features/a/model/store';", /import profundo/],
  ['composicion/x.ts', "import x from '@/app';", /composicion no puede depender/],
  ['platform/gps/index.ts', "import { red } from '@/platform/red';", /platform no puede depender/],
  ['shared/ui/x.ts', "import { gps } from '@/platform/gps';", /shared no puede depender/],
  ['components/Viejo.tsx', "import { X } from '@/features/a/ui/X';", /import profundo/],
  ['features/a/ui/x.tsx', "import * as Location from 'expo-location';", /expo-location: paquete no permitido ahí: envolvelo en platform/],
  ['features/a/ui/x.tsx', "import { useNavigation } from '@react-navigation/native';", /paquete no permitido ahí/],
  ['features/a/hooks/x.ts', "import { api } from '../data/api';", /hooks\/x\.ts: .*capas ui, model y data/],
  ['features/a/x.ts', '', /a\/x\.ts: .*capas ui, model y data/],
  ['features/a/model/x.ts', "import { Boton } from '@/shared/ui';", /model no importa shared\/ui/],
  ['features/a/data/x.ts', "import { Boton } from '@/shared/ui';", /data no importa shared\/ui/],
  ['shared/ui/x.ts', "import { router } from 'expo-router';", /paquete no permitido ahí/],
  ['features/a/ui/x.tsx', "import { s } from '~/features/b/model/store';", /usá el alias @\/ o corregilo/],
  ['composicion/x.ts', "import { B } from 'src/features/b';", /usá el alias @\/ o corregilo/],
  ['features/a/ui/x.tsx', "import {\n  B, // arranca el GPS\n} from '@/features/b';", /features no puede depender de features\/b/],
  ['features/a/ui/x.tsx', "export {\n  B, /* arranca el GPS */\n} from '@/features/b';", /features no puede depender de features\/b/],
  ['features/a/ui/x.tsx', "import {\n  B, // viene from 'react'\n} from '@/features/b';", /features no puede depender de features\/b/],
];
for (const [archivo, codigo, motivo] of prohibidos)
  test(`prohíbe en ${archivo}: ${codigo}`, () => {
    const { status, stderr } = verificar(archivo, codigo);
    assert.equal(status, 1);
    assert.match(stderr, motivo);
  });

const permitidos = [
  ['features/a/index.ts', "export { X } from './ui/X';\nexport { leer } from './model/x';"],
  ['features/a/ui/x.tsx', "import { View } from 'react-native';\nimport { Boton } from '@/shared/ui';\nimport { caso } from '../model/caso';"],
  ['features/a/model/x.ts', "import { crearStore } from '@/shared/estado';\nimport { api } from '../data/api';"],
  ['features/a/model/reglas.ts', "import type { X } from './tipos';"],
  ['features/a/data/x.ts', "import { gps } from '@/platform/gps';\nimport type { Pedido } from '../model/reglas';"],
  ['shared/ui/x.ts', "import { crearStore } from '@/shared/estado';"],
  ['composicion/x.ts', "import { router } from 'expo-router';\nimport { A } from '@/features/a';"],
  ['app/_layout.tsx', "import '@/global.css';\nimport { deps } from '@/composicion';"],
  ['App.tsx', "import { A } from '@/features/a';"],
  ['components/Viejo.tsx', "import { Boton } from '@/shared/ui';"],
  ['app/vieja.tsx', "import { Boton } from '@/components/boton';"],
  ['shared/estado/index.ts', "import { useSyncExternalStore } from 'react';"],
  ['platform/gps/index.ts', "import * as Location from 'expo-location';"],
  ['features/a/ui/x.tsx', "import { useState } from 'react';\nimport { jsx } from 'react/jsx-runtime';"],
  ['features/a/model/x.ts', listaComentada('// arranca el GPS')],
  ['features/a/model/x.ts', listaComentada('/* arranca el GPS */')],
];
for (const [archivo, codigo] of permitidos)
  test(`permite los imports normales de ${archivo}`, () => {
    const { status, stdout } = verificar(archivo, codigo);
    assert.equal(status, 0);
    assert.equal(stdout, 'Fronteras OK\n');
  });

test('permite un paquete con scope por su nombre completo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fronteras-script-'));
  try {
    const script = join(dir, 'check-boundaries.mjs');
    const original = readFileSync(SCRIPT, 'utf8');
    const copia = original.replace('const PERMITIDOS = [', "const PERMITIDOS = ['@tanstack/react-query', ");
    assert.notEqual(copia, original);
    writeFileSync(script, copia);
    for (const [archivo, codigo] of [
      ['features/a/ui/x.tsx', "import { useQuery } from '@tanstack/react-query';\nimport x from '@tanstack/react-query/build';"],
      ['shared/ui/x.ts', "import { useQuery } from '@tanstack/react-query';"],
    ]) {
      const { status, stdout } = verificar(archivo, codigo, { script });
      assert.equal(status, 0);
      assert.equal(stdout, 'Fronteras OK\n');
    }
    const { status, stderr } = verificar('features/a/ui/x.tsx', "import x from '@tanstack/react-query-devtools';", { script });
    assert.equal(status, 1);
    assert.match(stderr, /@tanstack\/react-query-devtools: paquete no permitido ahí/);
  } finally {
    rmSync(dir, { recursive: true });
  }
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
