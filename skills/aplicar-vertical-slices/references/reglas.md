# Reglas de la arquitectura vertical slices

## Conceptos

**Feature.** Módulo dueño de algo que el usuario hace, con un motivo propio para cambiar. Reúne pantallas, reglas, estado y acceso a datos de ese tema. Si se borra, lo único que se rompe es lo que importaba su `index.ts`, y eso siempre está en la composición o en las rutas.

**Platform.** Capacidad técnica del dispositivo o del entorno: leer el GPS, escanear un código, abrir una app de mapas, hacer una petición. Sabe el *cómo*, nunca el *para qué*. Cambia cuando cambia una librería o un permiso del sistema operativo.

**Shared/ui.** Componentes visuales con el mismo significado en cualquier pantalla: botón, input, texto con tema. No hace fetch, no navega, no tiene textos de negocio.

**Shared/estado.** Store mínimo sobre `useSyncExternalStore`. Solo existe si dos o más features necesitan estado global.

**Composición.** El único lugar que conoce a todas las features. Conecta lo que una feature necesita con lo que otra ofrece o con `platform/`, y resuelve la navegación entre features.

**Contrato (puerto).** Interfaz que una feature declara, en sus propios términos, para lo que necesita de afuera. Lo define el consumidor, no el proveedor.

**Flujo.** Coordinación entre dos o más features que no pertenece a ninguna. Vive en `composicion/flujos/` y se lee de arriba abajo.

## Dónde va cada cosa

| Qué | Dónde | Dónde no |
|---|---|---|
| Pantalla | `features/<dueña>/ui/`; la ruta de Expo Router solo la importa y le pasa dependencias | `app/` con lógica, `shared/` |
| Regla de negocio | `features/<dueña>/model/reglas.ts`, pura | Componentes de UI; copiada en otra feature |
| Validación de formulario | `ui/` de la feature | `model/`, salvo que también deba cumplirse fuera del formulario |
| Validación final | El caso de uso en `model/` la aplica siempre; la UI puede anticiparla | Solo en la UI |
| Componente reutilizable | En la feature si tiene negocio; en `shared/ui` si se describe sin palabras del negocio y lo usan dos features | `shared/ui` con props como `esCancelacion` o `estadoPedido` |
| Integración del dispositivo | `platform/<capacidad>/` | Llamadas al SO desde pantallas |
| Servicio propio de una feature | `features/<x>/data/` | Llamadas sueltas en pantallas |
| Tipo de un concepto de negocio | En la feature dueña; entre features viajan ids primitivos | `shared/` |

## Dependencias permitidas

| Desde | Puede importar | No puede importar |
|---|---|---|
| `app/` (rutas) y `composicion/` | `index.ts` de features, `platform/*` y `shared/*` | Internos de cualquier módulo |
| `features/x` | Sus propios archivos; `index.ts` de `platform/*` y `shared/*` | Cualquier cosa de otra feature, incluidos tipos; `app/`; `composicion/` |
| `platform/x` | Sus propios archivos | Features, `shared/`, `app/`, `composicion/` |
| `shared/x` | Otros módulos de `shared/` | Todo lo demás |
| `ui/` de una feature | `model/` | `data/` |
| `model/` | `data/`, sus contratos | `ui/` |
| `data/` | Solo tipos de `model/` | `ui/` |

El grafo es acíclico por construcción: ninguna flecha sube y ninguna va de lado. Un cambio en una feature solo puede romper esa feature y la línea de la composición que la conecta.

## API pública

El `index.ts` de una feature exporta solo cuatro tipos de cosas: pantallas o componentes de entrada para las rutas; comandos o consultas de solo lectura que otro módulo necesita (por ejemplo, `observarContextoRuta`); los contratos que la composición debe cumplir; y los tipos de esas firmas.

Siempre son privados los stores, los repositorios, los DTOs, los mappers, los componentes internos y los casos de uso que nadie de afuera necesita. Si otro módulo necesita algo privado, la discusión es si entra en la API, no cómo saltarse la puerta.

## Ciclos y `shared` sin dueño

Los ciclos se evitan con tres mecanismos, en este orden de preferencia: un callback inyectado por la composición; la observación de estado de solo lectura conectada por un flujo; y, si dos features necesitan los tipos de la otra, unirlas o mover el concepto a una sola.

`shared/` no acumula código sin dueño si se cumplen estas condiciones: no hay carpetas genéricas; algo sube solo cuando lo usan dos features con el mismo significado y se describe sin palabras del negocio; y vuelve a su feature cuando empieza a tener ramas por tipo de pantalla o de entidad.

## Cuándo dividir una feature

Una feature se divide cuando su `model/` tiene subdominios que cambian por separado y con dueños distintos. La señal es que dos personas o equipos tocan el mismo módulo por motivos que nunca coinciden. Antes de eso, partí `model/` por subdominio (`model/pedidos/`, `model/entrega/`) en lugar de por capa.
