---
name: modelar-dominio
description: Define y afina el modelo de dominio de un proyecto mientras se conversa sobre un diseño, con un glosario en GLOSSARY.md y las decisiones importantes en ADR. Usar cuando el usuario quiera modelar el dominio, definir o aclarar términos del negocio, acordar un lenguaje común, crear o editar el glosario o registrar una decisión de arquitectura (ADR).
---

# Modelar dominio

Acordar con el usuario qué significa cada concepto del proyecto y dejarlo escrito en el momento en que se resuelve. Leer el glosario solo para usar sus palabras no requiere esta skill.

## Flujo

### 1. Leer lo que ya existe

Buscar `GLOSSARY.md` y `docs/adr/` en la raíz del repositorio, o los archivos equivalentes que el proyecto ya use, y leer el código relacionado con el tema. Si el proyecto ya tiene glosario o ADR, respetar su ubicación, su idioma y su formato; los formatos de abajo son para empezar de cero. No crear archivos vacíos: cada uno nace con su primer término o su primera decisión.

### 2. Entrevistar

Invocar `/entrevistar` sobre el tema y seguir sus rondas. Además, durante la conversación:

- **Contrastar con el glosario.** Si el usuario usa un término con otro significado, señalarlo enseguida: «El glosario define "cancelación" como X, pero parece que hablás de Y. ¿Cuál es?».
- **Precisar lo ambiguo.** Si una palabra es vaga o nombra varias cosas, proponer un término exacto: «Decís "cuenta": ¿es el **Cliente** o el **Usuario**?».
- **Calificar los sustantivos genéricos.** Si «estado», «tipo» o «evento» puede significar dos cosas, nombrarlo junto con su concepto: **Estado del pedido**, no **Estado**.
- **Probar con casos concretos.** Inventar situaciones límite que obliguen a definir dónde termina un concepto y empieza otro.
- **Contrastar con el código.** Si lo que dice el usuario no coincide con el código, mostrar la contradicción y preguntar cuál es la correcta: «El código cancela el pedido completo, pero dijiste que se puede cancelar una parte».

### 3. Escribir cada término al resolverlo

Cuando el usuario confirma un término, actualizar `GLOSSARY.md` antes de la ronda siguiente, sin esperar al final de la entrevista. Si el término reemplaza a otro, corregir también las definiciones que lo mencionan.

```md
# <Nombre del proyecto>

<Qué es y para qué existe, en una o dos oraciones.>

## Lenguaje

**Pedido**:
Conjunto de productos que un **Cliente** solicita en una misma compra.
_Evitar_: orden, compra
```

- Definir qué es el concepto, en una o dos oraciones.
- Elegir una sola palabra por concepto y listar los sinónimos descartados en `_Evitar_`. Omitir esa línea si no hay ninguno.
- Poner en negrita los otros términos del glosario que aparezcan en una definición.
- Incluir solo conceptos propios del proyecto, no conceptos generales de programación.
- No incluir detalles de implementación, requisitos ni notas de trabajo.

### 4. Ofrecer un ADR solo cuando se justifica

Ofrecerlo únicamente si la decisión cumple las tres condiciones:

1. Es difícil de revertir.
2. Sorprendería a alguien que no conoce el contexto.
3. Se eligió entre alternativas reales.

Si el usuario acepta, crear `docs/adr/NNNN-<titulo-corto>.md` con el número siguiente al más alto que exista, o `0001` si es el primero:

```md
# <Decisión en una oración corta>

<Contexto, decisión y motivo, en una a tres oraciones.>
```

Agregar `## Opciones consideradas` o `## Consecuencias` solo si aportan algo que el párrafo no dice.

Si una decisión nueva contradice un ADR, avisarle al usuario y acordar qué hacer con el anterior antes de modificarlo.

### 5. Cerrar sin perder decisiones

En el resultado final de `/entrevistar`, indicar junto a cada decisión dónde quedó: en el glosario, en un ADR (con su ruta) o «solo en esta conversación». Si hay decisiones del último grupo, avisar que se pierden al cerrar la sesión, para que el usuario pueda llevarlas a su especificación o a un ticket.

Antes de cerrar, comprobar en el disco que los archivos mencionados existen y contienen lo acordado.
