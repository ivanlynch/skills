import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

function verificar(archivo, codigo) {
  const src = mkdtempSync(join(tmpdir(), 'fronteras-'));
  try {
    mkdirSync(dirname(join(src, archivo)), { recursive: true });
    writeFileSync(join(src, archivo), codigo);
    return spawnSync(process.execPath, [join(import.meta.dirname, 'check-boundaries.mjs'), src], { encoding: 'utf8' });
  } finally {
    rmSync(src, { recursive: true });
  }
}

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
];
for (const [archivo, codigo] of permitidos)
  test(`permite los imports normales de ${archivo}`, () => {
    const { status, stdout } = verificar(archivo, codigo);
    assert.equal(status, 0);
    assert.equal(stdout, 'Fronteras OK\n');
  });

test('avisa, sin fallar, cuando un módulo usa código viejo', () => {
  const { status, stdout } = verificar('features/a/ui/x.tsx', "import { fecha } from '@/utils/fecha';");
  assert.equal(status, 0);
  assert.match(stdout, /fuera de la estructura:\n.*utils\/fecha/);
});
