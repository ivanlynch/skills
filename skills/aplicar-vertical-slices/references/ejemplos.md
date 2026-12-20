# Plantillas

Ejemplos tomados de una app de reparto con tres features (`reparto`, `seguimiento`, `chat-consumidor`). Reemplazá los nombres por los del dominio del proyecto.

## Regla pura y su test

```ts
// features/reparto/model/reglas.ts — sin React, sin red, sin plataforma
export interface Ruta { id: string; activa: boolean; pedidoEnCursoId: string | null }

export function iniciarRuta(ruta: Ruta, ubicacionActiva: boolean): Ruta {
  if (ruta.activa) throw new Error('La ruta ya está iniciada');
  if (!ubicacionActiva) throw new Error('Activá la ubicación para iniciar la ruta');
  return { ...ruta, activa: true };
}
```

```ts
// features/reparto/model/reglas.test.ts — se corre con: node --test "src/**/*.test.ts"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iniciarRuta } from './reglas.ts';

test('no inicia la ruta sin ubicación', () => {
  assert.throws(() => iniciarRuta({ id: 'r1', activa: false, pedidoEnCursoId: null }, false), /ubicación/);
});
```

Para importar con extensión `.ts` en el test, el `tsconfig.json` necesita `"allowImportingTsExtensions": true` y `"types": ["node"]` con `@types/node` instalado como devDependency.

## Contrato definido por la feature

```ts
// features/reparto/model/dependencias.ts
export interface DependenciasReparto {
  abrirPedido(pedidoId: string): void;
  abrirChat(pedidoId: string): void;
  abrirMapa(direccion: string): Promise<void>;
  ubicacionDisponible(): Promise<boolean>;
}
```

## Caso de uso con estado

```ts
// features/reparto/model/reparto.ts
import { crearStore, useStore } from '@/shared/estado';
import { obtenerRutaAsignada } from '../data/rutas';
import type { DependenciasReparto } from './dependencias';
import * as reglas from './reglas';

const store = crearStore<reglas.Ruta | null>(null);
export const useRuta = () => useStore(store);

export async function iniciarRuta(deps: Pick<DependenciasReparto, 'ubicacionDisponible'>) {
  const ruta = store.leer();
  if (!ruta) throw new Error('Todavía no se cargó la ruta');
  store.escribir(reglas.iniciarRuta(ruta, await deps.ubicacionDisponible()));
}

/** Estado de solo lectura que otros módulos pueden observar a través de la composición. */
export function observarContextoRuta(alCambiar: (c: { rutaId: string; activa: boolean } | null) => void) {
  const emitir = () => {
    const r = store.leer();
    alCambiar(r && { rutaId: r.id, activa: r.activa });
  };
  emitir();
  return store.suscribir(emitir);
}
```

## API pública

```ts
// features/reparto/index.ts
export { ListaPedidos } from './ui/ListaPedidos';
export { DetallePedido } from './ui/DetallePedido';
export { observarContextoRuta, pedidoAbierto } from './model/reparto';
export type { DependenciasReparto } from './model/dependencias';
```

## Composición

```ts
// composicion/dependencias.ts — único lugar que conoce features, navegación y plataforma
import { router } from 'expo-router';
import type { DependenciasChat } from '@/features/chat-consumidor';
import { pedidoAbierto, type DependenciasReparto } from '@/features/reparto';
import { abrirDireccion } from '@/platform/mapas';
import { ubicacionDisponible } from '@/platform/ubicacion';

export const dependenciasReparto: DependenciasReparto = {
  abrirPedido: (id) => router.push({ pathname: '/pedido/[id]', params: { id } }),
  abrirChat: (pedidoId) => router.push({ pathname: '/chat/[pedidoId]', params: { pedidoId } }),
  abrirMapa: abrirDireccion,
  ubicacionDisponible,
};

export const dependenciasChat: DependenciasChat = { pedidoAbierto };
```

## Flujo entre features

```ts
// composicion/flujos/operar-ruta.ts — reparto no sabe que seguimiento existe
import { observarContextoRuta } from '@/features/reparto';
import { detenerSeguimiento, iniciarSeguimiento } from '@/features/seguimiento';

export function iniciarFlujoOperarRuta(): () => void {
  const dejar = observarContextoRuta((c) => (c?.activa ? void iniciarSeguimiento({ rutaId: c.rutaId }) : detenerSeguimiento()));
  return () => {
    dejar();
    detenerSeguimiento();
  };
}
```

El flujo se monta una sola vez en el layout raíz: `useEffect(() => iniciarFlujoOperarRuta(), [])`.

## Ruta de Expo Router

```tsx
// app/pedido/[id].tsx — solo importa la pantalla pública y le pasa dependencias
import { useLocalSearchParams } from 'expo-router';
import { dependenciasReparto } from '@/composicion';
import { DetallePedido } from '@/features/reparto';

export default function PantallaPedido() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DetallePedido pedidoId={id} deps={dependenciasReparto} />;
}
```

## Capacidad de plataforma

```ts
// platform/ubicacion/index.ts — devuelve posiciones, no sabe qué es un pedido
import * as Location from 'expo-location';

export async function ubicacionDisponible(): Promise<boolean> {
  if (!(await Location.hasServicesEnabledAsync())) return false;
  return (await Location.requestForegroundPermissionsAsync()).granted;
}
```
