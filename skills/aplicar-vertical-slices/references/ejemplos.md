# Plantillas

Ejemplos tomados de una app de reparto con tres features (`reparto`, `seguimiento`, `chat-consumidor`). Reemplazá los nombres por los del dominio del proyecto. Están en el orden en que conviene escribir una feature: reglas, contrato, datos, caso de uso, pantalla, API pública y composición.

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

## Datos

```ts
// features/reparto/data/rutas.ts — de model solo importa tipos
import type { Ruta } from '../model/reglas';

// shortcut: datos en memoria porque no hay backend definido; reemplazar por el cliente real y traducir acá su DTO y sus errores.
export async function obtenerRutaAsignada(): Promise<Ruta> {
  return { id: 'r-1', activa: false, pedidoEnCursoId: null };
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

let sesion = 0;
export function vaciarReparto() {
  sesion++;
  store.escribir(null);
}

export async function cargarRuta() {
  if (store.leer()) return;
  const pedidaEn = sesion;
  const ruta = await obtenerRutaAsignada();
  if (pedidaEn === sesion && !store.leer()) store.escribir(ruta); // otro componente pudo cargarla mientras se esperaba
}

export async function iniciarRuta(deps: Pick<DependenciasReparto, 'ubicacionDisponible'>) {
  const ubicacionActiva = await deps.ubicacionDisponible();
  const ruta = store.leer(); // se lee después del await: la ruta pudo cambiar mientras se pedía el permiso
  if (!ruta) throw new Error('Todavía no se cargó la ruta');
  store.escribir(reglas.iniciarRuta(ruta, ubicacionActiva));
}

/** Consulta puntual que la composición usa para cumplir el contrato de otra feature. */
export const pedidoAbierto = (pedidoId: string) => store.leer()?.pedidoEnCursoId === pedidoId;

/** Estado de solo lectura que otros módulos pueden observar a través de la composición. */
export type ContextoRuta = { rutaId: string; activa: boolean; pedidoEnCursoId: string | null } | null;

export function observarContextoRuta(alCambiar: (contexto: ContextoRuta) => void): () => void {
  const emitir = () => {
    const r = store.leer();
    alCambiar(r && { rutaId: r.id, activa: r.activa, pedidoEnCursoId: r.pedidoEnCursoId });
  };
  emitir();
  return store.suscribir(emitir);
}
```

## Pantalla

```tsx
// features/reparto/ui/ListaPedidos.tsx — recibe el contrato por la prop deps y muestra el motivo si una regla rechaza la acción
import { useEffect } from 'react';
import { Alert, Button, Text, View } from 'react-native';
import type { DependenciasReparto } from '../model/dependencias';
import { cargarRuta, iniciarRuta, useRuta } from '../model/reparto';

type Props = { deps: Pick<DependenciasReparto, 'ubicacionDisponible'> };

const mostrarError = (e: Error) => Alert.alert('No se pudo completar', e.message);

export function ListaPedidos({ deps }: Props) {
  const ruta = useRuta();
  useEffect(() => void cargarRuta().catch(mostrarError), []);

  if (!ruta) return <Text>Cargando la ruta…</Text>;
  return (
    <View>
      <Text>{ruta.activa ? 'Ruta en curso' : 'Ruta sin iniciar'}</Text>
      <Button title="Iniciar ruta" disabled={ruta.activa} onPress={() => iniciarRuta(deps).catch(mostrarError)} />
    </View>
  );
}
```

## API pública

```ts
// features/reparto/index.ts
export { ListaPedidos } from './ui/ListaPedidos';
export { DetallePedido } from './ui/DetallePedido';
export { cargarRuta, observarContextoRuta, pedidoAbierto, vaciarReparto } from './model/reparto';
export type { ContextoRuta } from './model/reparto';
export type { DependenciasReparto } from './model/dependencias';
```

## Composición

```ts
// composicion/dependencias.ts — único lugar que conoce features, navegación y plataforma
import { router } from 'expo-router';
import type { DependenciasChat } from '@/features/chat-consumidor';
import { cargarRuta, pedidoAbierto, type DependenciasReparto } from '@/features/reparto';
import { abrirDireccion } from '@/platform/mapas';
import { ubicacionDisponible } from '@/platform/ubicacion';

export const dependenciasReparto: DependenciasReparto = {
  abrirPedido: (id) => router.push({ pathname: '/pedido/[id]', params: { id } }),
  abrirChat: (pedidoId) => router.push({ pathname: '/chat/[pedidoId]', params: { pedidoId } }),
  abrirMapa: abrirDireccion,
  ubicacionDisponible,
};

export const dependenciasChat: DependenciasChat = {
  pedidoAbierto: async (pedidoId) => {
    await cargarRuta(); // el chat puede abrirse sin que ninguna pantalla haya cargado la ruta
    return pedidoAbierto(pedidoId);
  },
};
```

```ts
// composicion/sesion.ts — observarToken, de la feature sesion, avisa el token actual y cada cambio, con null al salir
import { vaciarReparto } from '@/features/reparto';
import { observarToken } from '@/features/sesion';
import { usarToken } from '@/platform/red';

export function conectarSesion(): () => void {
  return observarToken((token) => {
    usarToken(token);
    if (!token) vaciarReparto();
  });
}
```

```ts
// composicion/index.ts — lo que importan las rutas
export { iniciarFlujoOperarRuta } from './flujos/operar-ruta';
export { dependenciasChat, dependenciasReparto } from './dependencias';
export { conectarSesion } from './sesion';
```

`conectarSesion` se monta una sola vez en el layout raíz: `useEffect(conectarSesion, [])`.

## Flujo entre features

```ts
// composicion/flujos/operar-ruta.ts — reparto no sabe que seguimiento existe
import { observarContextoRuta } from '@/features/reparto';
import { detenerSeguimiento, iniciarSeguimiento } from '@/features/seguimiento';

export function iniciarFlujoOperarRuta(alFallar: (e: Error) => void): () => void {
  let ultimo: Promise<void> = Promise.resolve();
  const enOrden = (paso: () => void | Promise<void>) => {
    ultimo = ultimo.then(paso).catch(alFallar);
  };
  const dejar = observarContextoRuta((c) => {
    if (c?.activa) enOrden(() => iniciarSeguimiento({ rutaId: c.rutaId, pedidoId: c.pedidoEnCursoId }));
    else enOrden(detenerSeguimiento);
  });
  return () => {
    dejar();
    enOrden(detenerSeguimiento);
  };
}
```

El flujo se monta una sola vez en el layout raíz: `useEffect(() => iniciarFlujoOperarRuta(mostrarError), [])`. Como el flujo no tiene pantalla, `mostrarError` es la función que muestra el error al usuario, por ejemplo con `Alert`. Los comandos se encolan porque detener puede llegar mientras iniciar todavía espera. Además, el flujo recibe un aviso por cada cambio del store, así que los comandos que llama tienen que poder repetirse sin efecto: `iniciarSeguimiento` con el seguimiento ya activo solo actualiza el contexto.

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
