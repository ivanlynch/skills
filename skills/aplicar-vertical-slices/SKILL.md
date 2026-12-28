---
name: aplicar-vertical-slices
description: "Implementa y mantiene una arquitectura modular por features (vertical slices) en aplicaciones con interfaz web, móviles o de escritorio, con cualquier framework: features con index.ts como única API pública, capas ui/model/data, composición en un solo lugar, platform/ para capacidades del dispositivo, shared/ sin negocio y un chequeo automático de fronteras de imports. Usar cuando el usuario pida estructurar o escalar una aplicación con interfaz, crear una feature nueva, conectar dos features sin acoplarlas, agregar una capacidad del dispositivo, decidir dónde va un archivo o revisar imports que violan límites entre módulos."
---

# Aplicar vertical slices

Organiza una aplicación con interfaz por features verticales. Cada feature es dueña de algo que el usuario hace (pantallas, reglas, estado y datos), expone solo su `index.ts` y nunca importa otra feature: la colaboración pasa por un único punto de composición. Las reglas completas, con el porqué de cada una, están en `references/reglas.md`; las plantillas de código, en `references/ejemplos.md`.

## Estructura

```text
src/
  app/            # punto de entrada: rutas finas, navegador y arranque
  composicion/    # conecta contratos con implementaciones; flujos/ coordina features
  features/<x>/
    index.ts      # API pública: lo único importable desde afuera
    ui/           # pantallas, componentes propios, validación de formulario
    model/        # reglas puras (reglas.ts), casos de uso, estado, contratos
    data/         # backend y plataforma; traduce DTOs y errores
  platform/<x>/   # capacidades del dispositivo, sin negocio (ubicación, mapas, cámara)
  shared/ui/      # design system sin palabras del negocio
  shared/estado/  # store genérico, si alguna feature comparte estado entre pantallas
```

La composición no va en `src/app/`: algunos frameworks toman cada archivo de ahí como pantalla. Una carpeta se crea cuando hay un archivo para ella.

## Reglas que no se negocian

1. Una feature no importa nada de otra feature, ni siquiera `import type`. Lo que necesita lo declara como contrato en `model/dependencias.ts` (un componente, en `ui/`) y la composición lo cumple.
2. Desde afuera de un módulo solo se importa su `index.ts`. Dentro del módulo se usan rutas relativas y nunca el propio `index.ts`, porque eso cierra un ciclo.
3. Dentro de una feature, `ui` usa `model`, `model` usa `data` y `data` solo importa tipos de `model`, con `import type`. `ui` nunca importa `data`. `model` y `data` no importan el framework de interfaz; el SDK del dispositivo se envuelve en `platform/`. `model` expone lecturas y observaciones; `ui/` las conecta a su framework.
4. Ninguna feature importa el paquete que navega: pide `abrirX(id)` por contrato y la composición decide la ruta.
5. `platform/` y `shared/` no conocen ninguna feature. Si el nombre de algo tiene una palabra del negocio, no va en `shared/`.
6. No existen `utils/`, `helpers/`, `common/` ni `lib/` sueltos. Duplicar un poco es preferible a una abstracción prematura.
7. Entre features viajan identificadores primitivos (`pedidoId: string`), no entidades.

## Flujo

### 1. Entender el proyecto

Leé `package.json` y la carpeta `src/`. El proyecto usa esta arquitectura si sus features exponen un `index.ts` y hay una carpeta de composición: una carpeta `features/` sola no alcanza.

Si no la usa y el usuario no la pidió, preguntale si quiere adoptarla antes de cambiar nada; si no quiere, hacé la tarea con la estructura que el proyecto ya tiene y no sigas este flujo.

Si la adopta en un proyecto con otra estructura, no la reescribas entera: el código nuevo nace con estas reglas y lo viejo se mueve a su feature cuando una tarea cambia sus reglas. Si la tarea solo necesita un dato o un componente viejo, usalo donde está (ver "Casos borde"). Usá el idioma de nombres que ya usa el equipo.

### 2. Elegir la operación

- **Crear una feature.** Antes de crearla, confirmá que tiene un motivo propio para cambiar. Si comparte estado y reglas con otra (por ejemplo, la ruta y sus pedidos), es la misma feature. Seguí las plantillas de `references/ejemplos.md` en su orden: `model/reglas.ts` con su test, contrato, `data/`, casos de uso, `ui/`, `index.ts` y composición.
- **Conectar dos features.** Elegí el mecanismo en este orden: un callback que la feature consumidora declara en su contrato; después, observación de estado de solo lectura más un flujo en `composicion/flujos/`; y si dos features necesitan los tipos de la otra, el límite está mal: uní las features o mové el concepto a una sola. No uses un bus de eventos. Si una pantalla muestra adentro un componente de otra feature, declara en `ui/`, y no en `model/dependencias.ts` porque su tipo es del framework, una función como `mostrarChat(pedidoId)` que devuelve el componente; el `index.ts` exporta ese tipo y la composición la cumple con el componente público de la otra feature. Si los componentes van uno debajo del otro y no dependen entre sí, alcanza con que la ruta los ponga juntos.
- **Agregar una capacidad del dispositivo.** Va en `platform/<capacidad>/index.ts`, con entradas y salidas genéricas (por ejemplo, una posición, no un pedido). La feature la usa desde `data/`, o la recibe por contrato desde la composición.
- **Navegar entre features.** Ninguna feature conoce rutas. Recibe funciones como `abrirChat(pedidoId)` y la composición las cumple con `platform/navegacion`, que envuelve lo que use el proyecto para navegar.
- **Subir algo a `shared/`.** Solo si lo usan dos features con el mismo significado y se describe sin palabras del negocio. Si después empieza a tener ramas por tipo de pantalla, vuelve a la feature.
- **Decidir dónde va un archivo.** Usá la tabla "Dónde va cada cosa" de `references/reglas.md`.

### 3. Instalar el chequeo de fronteras

Si el proyecto no lo tiene, copiá `assets/check-boundaries.mjs` a `scripts/` del proyecto y agregá en `package.json` el script `"check:boundaries": "node scripts/check-boundaries.mjs"`. Sin dependencias, comprueba todas las reglas de la tabla "Dependencias permitidas" de `references/reglas.md`. Si el proyecto ya tiene una copia, comparala con la del skill y actualizala si quedó vieja, conservando sus paquetes permitidos.

Completá en el script `FRAMEWORK_UI` (framework de interfaz, solo para `ui/` y `shared/ui`) y `PERMITIDOS` (demás paquetes para `features/` y `shared/`). El paquete que navega no va en ninguna: se envuelve en `platform/`. Sirve para JavaScript y TypeScript, y revisa también componentes con otra extensión que tengan imports.

Corré el chequeo antes de escribir código. Si ya hay violaciones, anotalas y contáselas al usuario, sin corregirlas.

El script espera el alias `@/` apuntando a `src/` y los nombres de carpeta de la estructura de arriba. Comprobá en `tsconfig.json` o `jsconfig.json` a qué carpeta apunta el alias, no solo su prefijo. Si apunta a la raíz (`@/*` hacia `./*`), cambiá sus rutas a `["./src/*", "./*"]`, para que busque primero en `src/` y después en la raíz: lo nuevo se importa como `@/features/...` y los imports viejos siguen funcionando. Si el proyecto usa otro alias o tradujo los nombres (por ejemplo, `composition/`), cambialos en el script. Para confirmar que controla de verdad, agregá un import prohibido, comprobá que falle y sacalo.

En un proyecto existente, el código que todavía está fuera de la estructura no hace fallar el chequeo. Si lo importa una feature, `platform/`, `shared/` o la composición, el script lo muestra como aviso: contáselo al usuario como lo que falta migrar. Las pantallas viejas de `app/` no generan avisos.

Si una feature necesita compartir estado entre pantallas, copiá `assets/estado.ts` a `src/shared/estado/index.ts` (en JavaScript, sin los tipos).

### 4. Verificar

Antes de dar la tarea por terminada, corré `npm run check:boundaries`, el typecheck si el proyecto usa TypeScript (`npx tsc --noEmit`) y los tests de reglas puras. Las reglas en `model/reglas.ts` no importan paquetes ni plataforma, así que se testean con `node --test` sin dependencias. Si el chequeo de fronteras muestra violaciones nuevas, las que no estaban en la corrida del paso 3, corregí el diseño (contrato, flujo o feature mal cortada), no el script. Las que ya existían no impiden terminar la tarea.

## Casos borde

- **La feature necesita un dato que vive en código viejo**: declara el contrato igual que con otra feature y la composición lo cumple importando el código viejo, así la feature no cambia cuando ese código se migre. Si el dato vive en un mecanismo del framework que la composición no puede leer, pasalo a un store de `shared/estado` y conservá la forma en que las pantallas viejas lo leen, para no tocarlas.
- **La feature necesita leer estado de otra**: si el dato decide cómo se dibuja la pantalla (por ejemplo, el chat habilita el campo de texto solo con el pedido abierto), declara como contrato `observarPedidoAbierto(pedidoId, alCambiar)`, que avisa el valor actual y cada cambio y devuelve la función para dejar de observar, porque una consulta puntual no redibuja la pantalla cuando el dato cambia. Junto a la observación declara también el comando que carga el dato, `cargarPedidoAbierto(): Promise<void>`, y la pantalla lo llama al montarse, porque puede abrirse directo, sin que otra pantalla haya cargado el dato. Si solo se valida al ejecutar una acción (por ejemplo, al enviar el mensaje), declara la consulta puntual `pedidoAbierto(pedidoId): Promise<boolean>`, que espera la carga del dato antes de responder. En los dos casos la composición lo cumple con la API pública de la otra feature.
- **Algo debe seguir vivo fuera de una pantalla** (por ejemplo, el seguimiento de ubicación mientras la ruta está activa): creá un flujo en `composicion/flujos/` e inicialo, igual que la sesión, una sola vez al arrancar, en `app/`, no desde una pantalla.
- **Un componente de `shared/ui` necesita un botón en el encabezado o una prop que depende de una feature**: la decisión va en la ruta o en `app/`, no en `shared/ui`.
- **Datos sin backend definido**: la implementación simulada va en `data/` con un comentario `shortcut:` que diga qué reemplazar. `model/` y `ui/` no cambian cuando llegue el backend real.
