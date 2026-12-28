# Plantillas

Ejemplos tomados de una app de reparto con tres features (`reparto`, `seguimiento`, `chat-consumidor`). Reemplazá los nombres por los del dominio del proyecto. Están en el orden en que conviene escribir una feature: reglas, contrato, datos, caso de uso, pantalla, API pública y composición.

## Regla pura y su test

```ts
// features/reparto/model/reglas.ts — sin framework, sin red, sin plataforma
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
import { crearStore } from '@/shared/estado';
import { obtenerRutaAsignada } from '../data/rutas';
import type { DependenciasReparto } from './dependencias';
import * as reglas from './reglas';

const store = crearStore<reglas.Ruta | null>(null);

export function observarRuta(alCambiar: (ruta: reglas.Ruta | null) => void): () => void {
  alCambiar(store.leer());
  return store.suscribir(() => alCambiar(store.leer()));
}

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
  return observarRuta((r) => alCambiar(r && { rutaId: r.id, activa: r.activa, pedidoEnCursoId: r.pedidoEnCursoId }));
}
```

## Pantalla

`features/reparto/ui/ListaPedidos` recibe por `deps` la parte del contrato que usa (`ubicacionDisponible`). Al mostrarse llama a `observarRuta`, conectada con el mecanismo de su framework, y a `cargarRuta`; al cerrarse deja de observar. El botón para iniciar la ruta llama a `iniciarRuta(deps)` y, si una carga o una regla fallan, muestra el mensaje del error. Sin reglas, sin `data/`, sin escribir el store y sin rutas.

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
import type { DependenciasChat } from '@/features/chat-consumidor';
import { cargarRuta, pedidoAbierto, type DependenciasReparto } from '@/features/reparto';
import { abrirDireccion } from '@/platform/mapas';
import { navegar } from '@/platform/navegacion';
import { ubicacionDisponible } from '@/platform/ubicacion';

export const dependenciasReparto: DependenciasReparto = {
  abrirPedido: (id) => navegar('pedido', { id }),
  abrirChat: (pedidoId) => navegar('chat', { pedidoId }),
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

`app/` llama a `conectarSesion()` una sola vez al arrancar.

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

`app/` llama a `iniciarFlujoOperarRuta(mostrarError)` una sola vez al arrancar. Como el flujo no tiene pantalla, `mostrarError` es la función que muestra el error al usuario. Los comandos se encolan porque detener puede llegar mientras iniciar todavía espera. Además, el flujo recibe un aviso por cada cambio del store, así que los comandos que llama tienen que poder repetirse sin efecto: `iniciarSeguimiento` con el seguimiento ya activo solo actualiza el contexto.

## Ruta

La ruta de un pedido, en `app/`, recibe el id del pedido de la navegación y muestra `DetallePedido`, importada de `@/features/reparto`, pasándole `pedidoId` y `deps={dependenciasReparto}`, de `@/composicion`. No tiene reglas, estado ni acceso a datos.

## Capacidad de plataforma

```ts
// platform/ubicacion/index.ts — devuelve posiciones, no sabe qué es un pedido
import * as gps from 'marco-ubicacion'; // el paquete que use el proyecto

export async function ubicacionDisponible(): Promise<boolean> {
  if (!(await gps.servicioActivo())) return false;
  return (await gps.pedirPermiso()).concedido;
}
```
