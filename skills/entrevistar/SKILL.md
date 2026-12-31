---
name: entrevistar
description: Entrevistar al usuario de forma rigurosa sobre un plan, una decisión o una idea hasta poner a prueba y aclarar su razonamiento. Usar cuando el usuario necesite recorrer decisiones, cerrar ambigüedades o alcanzar un entendimiento compartido.
---

Entrevistarme de forma insistente sobre todos los aspectos del tema hasta alcanzar un entendimiento compartido. Recorrer cada rama del árbol de decisiones. En cada ronda, preguntar todas las decisiones cuyos requisitos ya estén resueltos; dejar para rondas posteriores solo las decisiones que dependan de respuestas pendientes. Para cada pregunta, proporcionar una respuesta recomendada.

Organizar la entrevista en rondas y esperar mis respuestas antes de avanzar a la siguiente. No imponer una cantidad fija de preguntas por ronda.

## Plantilla de cada ronda

Cuando las preguntas se escriban en el mensaje, usar siempre esta plantilla, incluso si la ronda tiene una sola pregunta. Reemplazar solo los textos entre `<` y `>`, y mantener el orden, las negritas, las líneas en blanco y los separadores `---`. No encerrar la ronda en un bloque de código.

```markdown
**Ronda <número>**

**1. <Pregunta en una sola oración>**

<Contexto necesario para decidir, en una o dos oraciones>

- **A.** <Alternativa>
- **B.** <Alternativa>

**Recomendación:** <letra>. <Motivo en una oración>

---

**2. <Pregunta en una sola oración>**

**Recomendación:** <Respuesta propuesta>. <Motivo en una oración>

---

Responde con el número de cada pregunta, por ejemplo «1 sí, 2 no, porque…». «Sí» acepta la recomendación; si aceptas todas, alcanza con un solo «sí».
```

La pregunta 1 muestra el caso con alternativas y la 2, el caso sin alternativas. Usar en cada pregunta el que corresponda:

- Repetir el bloque completo por cada pregunta y continuar la numeración dentro de la ronda.
- Agregar una viñeta por cada alternativa, siguiendo con C, D, etc.
- Omitir el párrafo de contexto si la pregunta se entiende sin él. Es la única parte opcional.
- Formular la pregunta para que responder «sí» acepte la recomendación.
- No usar emojis.

Ejemplo de una ronda completa:

```markdown
**Ronda 1**

**1. ¿Qué debe hacer el botón?**

- **A.** Guardar los cambios.
- **B.** Enviar el formulario.

**Recomendación:** A. Permite revisar los datos antes de enviarlos.

---

**2. ¿Qué texto debe mostrar el botón?**

El resto de los botones del formulario usa un verbo en infinitivo.

**Recomendación:** «Guardar cambios». Mantiene el mismo estilo y dice qué va a pasar.

---

Responde con el número de cada pregunta, por ejemplo «1 sí, 2 no, porque…». «Sí» acepta la recomendación; si aceptas todas, alcanza con un solo «sí».
```

## Desarrollo y cierre

Si un *hecho* puede obtenerse explorando el entorno —sistema de archivos, herramientas u otras fuentes disponibles—, investigarlo en lugar de preguntármelo. Las *decisiones*, en cambio, me corresponden: planteármelas en las rondas pertinentes y esperar mis respuestas antes de avanzar.

No considerar completa la entrevista mientras quede alguna decisión disponible sin resolver. Si una decisión requiere un prototipo o una prueba para poder responderse, pausa esa rama, indica qué decisión sigue abierta y propone la prueba mínima para resolverla. Puedes continuar con otras ramas independientes, pero no presentes un resultado final como completo hasta retomar y resolver la rama pausada.

Cuando la entrevista esté completa, presenta un resultado conciso con las decisiones alcanzadas, las validaciones que puedan comprobarlas y el siguiente paso que se infiera del contexto o del consumidor de la entrevista. Si no se puede inferir un siguiente paso, no inventes uno. Cierra preguntando si el resumen representa lo decidido. No realices la acción siguiente hasta que yo confirme que alcanzamos un entendimiento compartido. Cuando lo confirme, continúa con ese siguiente paso; si no había ninguno, termina con el resumen.

Si una validación solo comprueba una decisión ya tomada, inclúyela en el resultado final como validación; no deja abierta la entrevista. No incluyas decisiones pendientes en un resultado marcado como completo.

Usar este formato para el resultado final:

```text
Resultado de la entrevista

Decisiones:
1. El botón guarda los cambios al activarse.
2. El botón aparece al final del formulario.

Validaciones:
- Probar el botón en un formulario largo para confirmar que su ubicación resulta clara.

Siguiente paso: implementar el botón con estas decisiones.

¿Este resumen representa lo que decidiste?
```

Cuando la entrevista esté pausada porque una prueba hace falta para decidir, indicar la rama pendiente y la prueba necesaria, sin presentarlo como resultado final:

```text
Entrevista pausada

Decisión pendiente: si el botón debe guardar automáticamente al cambiar un campo.
Para resolverla: probar un prototipo que compare el guardado automático con un botón explícito.
```
