# Reglas de la arquitectura vertical slices

## Conceptos

**Feature.** Módulo dueño de algo que el usuario hace, con un motivo propio para cambiar. Reúne pantallas, reglas, estado y acceso a datos de ese tema. Si se borra, lo único que se rompe es lo que importaba su `index.ts`, y eso siempre está en la composición o en las rutas.

**Platform.** Capacidad técnica del dispositivo o del entorno: leer el GPS, escanear un código, abrir una app de mapas, hacer una petición. Sabe el *cómo*, nunca el *para qué*. Cambia cuando cambia una librería o un permiso del sistema operativo.

**Shared/ui.** Componentes visuales con el mismo significado en cualquier pantalla: botón, input, texto con tema. No hace fetch, no navega, no tiene textos de negocio.

**Shared/estado.** Store mínimo con `leer`, `escribir` y `suscribir`. Existe cuando alguna feature comparte estado entre pantallas; cada feature crea su propio store con él.

**Composición.** El único lugar que conoce a todas las features. Conecta lo que una feature necesita con lo que otra ofrece o con `platform/`, y resuelve la navegación entre features.

**Contrato (puerto).** Interfaz que una feature declara, en sus propios términos, para lo que necesita de afuera. Lo define el consumidor, no el proveedor.

**Flujo.** Coordinación entre dos o más features que no pertenece a ninguna. Vive en `composicion/flujos/` y se lee de arriba abajo.

## Dónde va cada cosa

| Qué | Dónde | Dónde no |
|---|---|---|
| Pantalla | `features/<dueña>/ui/`; la ruta solo la importa y le pasa dependencias | `app/` con lógica, `shared/` |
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
| `app/` (rutas) | `composicion/`; `index.ts` de features, `platform/*` y `shared/*` | Internos de cualquier módulo |
| `composicion/` | `index.ts` de features, `platform/*` y `shared/*` | `app/`, internos de cualquier módulo |
| `features/x` | Sus propios archivos, solo en `index.ts`, `ui/`, `model/` y `data/`; `index.ts` de `platform/*` y `shared/*`; los paquetes de `PERMITIDOS` y, solo desde `ui/`, los de `FRAMEWORK_UI` | Cualquier cosa de otra feature, incluidos tipos; `app/`; `composicion/`; otros paquetes externos |
| `platform/x` | Sus propios archivos | Features, `shared/`, `app/`, `composicion/` |
| `shared/x` | Otros módulos de `shared/`; los paquetes de `PERMITIDOS` y, solo desde `shared/ui`, los de `FRAMEWORK_UI` | Todo lo demás |
| `ui/` de una feature | `model/` | `data/` |
| `model/` | `data/`, `shared/*`, sus contratos | `ui/`, `platform/*`, `shared/ui`, el framework de interfaz |
| `model/reglas.ts` | Archivos de su propio `model/` | Todo lo demás, incluidos los paquetes |
| `data/` | `platform/*`; de `model/`, solo tipos con `import type` | `ui/`, `shared/ui`, el framework de interfaz |

El paquete que navega va en `platform/`; las features navegan por contrato. `composicion/` tampoco importa `app/`, porque las rutas la importan a ella.

`model/` importa `data/` directamente, sin una interfaz en el medio. Se eligió así porque lo que más conviene probar ya está aislado en `reglas.ts` y la inversión agrega cableado en cada feature. El costo es que un caso de uso no se prueba sin su `data/`.

El grafo es acíclico por construcción: ninguna flecha sube y ninguna va de lado, salvo entre módulos de `shared/`, donde los ciclos se cuidan en la revisión. Un cambio en una feature solo puede romper esa feature y la línea de la composición que la conecta.

## API pública

El `index.ts` de una feature exporta solo cuatro tipos de cosas: pantallas o componentes de entrada para las rutas; comandos o consultas de solo lectura que otro módulo necesita (por ejemplo, `observarContextoRuta`); los contratos que la composición debe cumplir; y los tipos de esas firmas.

Siempre son privados los stores, los repositorios, los DTOs, los mappers, los componentes internos y los casos de uso que nadie de afuera necesita. Si otro módulo necesita algo privado, la discusión es si entra en la API, no cómo saltarse la puerta.

## Estado, errores y sesión

**Estado.** Cada dato tiene una sola feature dueña y solo ella lo escribe. En un caso de uso con `await`, el store se lee después de esperar: si se lee antes, al escribir se pisa cualquier cambio que haya ocurrido en el medio. Si el caso de uso guarda en el backend, la regla se valida antes de guardar y el backend rechaza los duplicados, porque dos llamadas a la vez pasan la validación. Una vez que el backend aceptó, la acción ya no se rechaza: al store releído se le aplica un cambio que no lanza, sin volver a validar, y que conserva lo que cambió mientras se guardaba. Si la sesión cambió mientras se guardaba, no se escribe nada ni se muestra un error.

**Errores.** Las reglas y los casos de uso lanzan `Error` con un mensaje para el usuario y `ui/` lo muestra. `data/` traduce los errores técnicos antes de que lleguen a `model/`.

**Sesión.** La composición le pasa el token a `platform/red`. Ninguna otra feature importa la de sesión para poder pedir datos. Cada feature con datos del usuario exporta un comando que vacía su store y la composición llama a todos esos comandos cuando la sesión termina. Una carga pedida en una sesión anterior se descarta: su respuesta no se guarda.

## Ciclos y `shared` sin dueño

Los ciclos se evitan con tres mecanismos, en este orden de preferencia: un callback inyectado por la composición; la observación de estado de solo lectura conectada por un flujo; y, si dos features necesitan los tipos de la otra, unirlas o mover el concepto a una sola.

`shared/` no acumula código sin dueño si se cumplen estas condiciones: no hay carpetas genéricas; algo sube solo cuando lo usan dos features con el mismo significado y se describe sin palabras del negocio; y vuelve a su feature cuando empieza a tener ramas por tipo de pantalla o de entidad.

## Cuándo dividir una feature

Una feature se divide cuando su `model/` tiene subdominios que cambian por separado y con dueños distintos. La señal es que dos personas o equipos tocan el mismo módulo por motivos que nunca coinciden. Antes de eso, partí `model/` por subdominio (`model/pedidos/`, `model/entrega/`) en lugar de por capa.
