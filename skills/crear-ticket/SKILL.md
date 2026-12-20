---
name: crear-ticket
description: Entrevista al usuario para redactar un ticket de Jira listo para copiar o, si pide crearlo, registrarlo como Technical Task o subtarea. Usar cuando quiera definir, redactar o crear una tarea en Jira.
---

# Crear un ticket de Jira

Esta skill tiene dos modos. Elegí según lo que pidió el usuario; no escribas en Jira por inferencia.

- **Redactar:** prepara el título y la descripción para copiar. No modifica Jira. Admite User Story, Task o Bug.
- **Crear en Jira:** registra una Technical Task independiente o una subtarea bajo un issue existente. Solo usar cuando el usuario pida explícitamente la creación en Jira. No admite crear directamente User Stories ni Bugs con el script actual; para esos tipos, usar el modo Redactar.

En ambos modos, el ticket se redacta en el idioma que ya usa el equipo, inferido del contexto en este orden:

1. El idioma de otros tickets del mismo proyecto, por ejemplo el parent o tickets relacionados que se puedan leer con `/consultar-ticket`.
2. El idioma del repositorio: README, documentación, mensajes de commit y comentarios del código.

Si el contexto no alcanza o mezcla idiomas sin un criterio claro, preguntarle al usuario antes de redactar. Las plantillas de esta skill están escritas en español solo como referencia de estructura: traducir encabezados y textos fijos al idioma elegido, manteniendo las secciones y su orden. La entrevista sigue el idioma de la conversación.

## Entrevista y confirmación

Usar `/entrevistar` como parte obligatoria del flujo:

1. Seguir las rondas de `/entrevistar`: agrupar las decisiones independientes y dejar para rondas posteriores las que dependan de respuestas previas. No imponer una pregunta por turno.
2. Investigar primero los hechos disponibles en el workspace o el contexto recibido.
3. En modo Redactar, confirmar el tipo (User Story, Task o Bug). En ambos
   modos, cerrar el objetivo, el módulo o componente, el contexto y la
   motivación, el usuario/sistema/rol afectado, el alcance y fuera de alcance,
   los criterios de aceptación, los detalles técnicos, los recursos, las
   dependencias y las restricciones relevantes.
4. Si un dato no es esencial, declararlo como supuesto o como no definido en lugar de bloquear el flujo.
5. Presentar el entendimiento compartido en el idioma de la conversación y pedir confirmación explícita antes de generar el resultado final.
6. En modo **Crear en Jira**, confirmar también que el usuario autoriza crear exactamente ese contenido en Jira. Sin esa autorización, no ejecutar el script.

No inventar datos ni criterios. Si el usuario corrige el entendimiento, actualizarlo y volver a pedir confirmación.

## Modo Redactar

Entregar un ticket listo para copiar, sin invocar los scripts de creación ni modificar Jira. Adaptar el formato al tipo elegido.

### User Story o Task

```markdown
## Título

[Módulo/Componente]: Breve descripción del objetivo

## Contexto o planteo del problema

[Razón de negocio o problema técnico que motiva la tarea. Explicar por qué es necesaria.]

## Descripción / User Story

**Como** [rol del usuario / sistema],
**quiero** [acción o funcionalidad],
**para** [beneficio de negocio u objetivo].

## Criterios de aceptación

- **Dado que** [precondición], **cuando** [acción], **entonces** [resultado verificable].
- [ ] [Criterio adicional verificable]

## Detalles técnicos y consideraciones

- **Endpoints / APIs involucradas:** [detalle o No aplica]
- **Módulos / dominio:** [detalle o No aplica]
- **Accesibilidad:** [requisito o No aplica]
- **Dependencias y restricciones:** [detalle o No aplica]

## Diseño / recursos

- **Figma:** [link o No aplica]
- **Documentación / RFC:** [link o No aplica]
- **Otros recursos:** [link, captura, log o No aplica]
```

### Bug

```markdown
## Título

[Módulo/Componente]: Corregir [comportamiento defectuoso]

## 🐛 Descripción del bug

[Resumen de la falla y del ambiente: Staging/Production, iOS/Android, versión u otro dato relevante.]

## 🔄 Pasos para reproducir

1. [Paso reproducible]
2. [Paso reproducible]

## 🎯 Comportamiento esperado

[Lo que debería pasar.]

## 💥 Comportamiento actual

[Lo que pasa actualmente.]

## ✅ Criterios de aceptación

- [ ] El escenario que reproducía el error funciona según el comportamiento esperado.
- [ ] No se introduce ninguna regresión en los escenarios relacionados.

## 📷 Evidencias / logs

- [Captura, video, log o stack trace; usar No aplica si no existe.]

## Detalles técnicos y recursos

- **Módulo / dominio:** [detalle o No aplica]
- **Dependencias y restricciones:** [detalle o No aplica]
- **Documentación / RFC / Figma:** [link o No aplica]
```

Reglas de calidad para ambos tipos:

- El título debe ser claro, conciso y comunicar acción, componente y resultado cuando corresponda.
- La descripción explica por qué, qué, quién y resultado esperado.
- Los criterios de aceptación son verificables; preferir Given-When-Then si hay precondiciones y eventos claros.
- No inventar endpoints, módulos, estados, versiones, enlaces, logs ni requisitos.
- Usar «No aplica» (traducido al idioma del ticket) solo cuando la sección no corresponda.
- No duplicar en la descripción metadata que Jira ya guarda en campos nativos, como Components, Labels o Fix Version.
- Mantener un objetivo principal por ticket. Si abarca dominios independientes o parece superar tres a cinco días, recomendar una división.

## Modo Crear en Jira

### Configuración y alcance admitido

Para una tarea independiente, el script crea una `Technical Task` bajo el parent definido en `JIRA_CURRENT_BAU_ID`, en el proyecto de ese parent y con el tipo de issue `JIRA_DEFAULT_TASK_ID`. Si están definidas `JIRA_TEAM_FIELD` (por ejemplo `customfield_10100`) y `JIRA_TEAM_OPTION_ID`, también completa ese campo de equipo. No asigna Sprint. Si falta alguna variable, el script lo avisa solo (ver **Autenticación y errores**).

Para una subtarea:

- Usar el ticket recibido como `--parent-key`, no el parent predeterminado.
- El script obtiene el proyecto, revisa los tipos de subtarea disponibles y copia el `Team Name` del parent si lo tiene. Jira hace que la subtarea herede el Sprint del parent.
- Si hay un solo tipo de subtarea disponible, se elige. Si hay varios, mostrar nombres e IDs, preguntarle al usuario y pasar la elección con `--subtask-issue-type-id`. Si no hay ninguno, detenerse.
- No crear una subtarea bajo otra subtarea.

La plantilla de creación es una Technical Task. No cambiar el tipo ni los campos predeterminados por inferencia o automatizaciones de Jira.

### Redacción del contenido que se va a crear

Generar el título en el idioma elegido para el ticket. Para tareas relacionadas con frontend —pantallas, componentes, hooks, navegación, estilos, pruebas o configuración de la aplicación cliente—, el título empieza exactamente con `[Front] `; no duplicar el prefijo.

La descripción usa exactamente estos encabezados y en este orden:

```markdown
## Contexto

[Contexto breve del problema, con la evidencia disponible.]

## Problema

[Problema técnico o de negocio, con la evidencia disponible.]

## Objetivo

[Resultado esperado, en una frase directa.]

## Alcance

- [Entrega o comportamiento incluido.]

## Criterios de aceptación

- [ ] [Critério verificável.]

## Fuera de alcance

- [Ítem explícitamente excluido o Jira relacionado.]

## Recursos

- [Issue, RFC, documentación u otro recurso relacionado.]
```

Reglas de redacción:

- Mantener el formato simple, conciso y orientado a la entrega.
- Preservar literalmente nombres de archivos, campos, eventos, categorías, orígenes de error, productos y servicios observados.
- Mantener `[x]` en criterios que el usuario informe como completados; usar `[ ]` para los pendientes.
- Incluir rutas de archivos solo si se proporcionaron o se encontraron en el workspace.
- Si no se conoce el fuera de alcance, escribir «No definido», traducido al idioma del ticket.
- No agregar `## Título`, secciones adicionales ni una User Story, salvo que el usuario lo pida expresamente.
- Para bugs, adaptar `Contexto` para describir comportamiento actual y esperado, pasos de reproducción y evidencia.

Guardar cada sección en un archivo temporal sin secretos y renderizarla con el script bundleado; no armar la descripción a mano. Los siete encabezados van en un archivo aparte, uno por línea, en el idioma del ticket y en este orden: contexto, problema, objetivo, alcance, criterios de aceptación, fuera de alcance y recursos.

```bash
bash <skill-dir>/scripts/render_description.sh \
  --headings-file /ruta/encabezados.txt \
  --context-file /ruta/contexto.txt \
  --problem-file /ruta/problema.txt \
  --objective-file /ruta/objetivo.txt \
  --scope-file /ruta/alcance.txt \
  --acceptance-file /ruta/criterios.txt \
  --out-of-scope-file /ruta/fuera-de-alcance.txt \
  --resources-file /ruta/recursos.txt \
  --output-file /ruta/descripcion.md
```

El script valida que haya siete encabezados y siete secciones con contenido, y los arma en ese orden. Luego convierte el Markdown a Atlassian Document Format (ADF) antes de enviarlo a Jira.

### Crear el issue o la subtarea

Usar una sola vez el script, únicamente después de la confirmación explícita de creación:

```bash
bash <skill-dir>/scripts/create_jira_issue.sh \
  --title-file /ruta/titulo.txt \
  --description-file /ruta/descripcion.md
```

Para crear una subtarea bajo el ticket aprobado:

```bash
bash <skill-dir>/scripts/create_jira_issue.sh \
  --title-file /ruta/titulo.txt \
  --description-file /ruta/descripcion.md \
  --parent-key "$PARENT_KEY" \
  --subtask-issue-type-id "$SUBTASK_ISSUE_TYPE_ID"
```

Si el script informa que hay varios tipos de subtarea, preguntar cuál usar, confirmar de nuevo el contenido final y ejecutar una sola vez con el ID elegido. No reintentar automáticamente una creación fallida: puede duplicar el ticket. Si la respuesta de Jira es ambigua, consultar Jira antes de intentar crear otra vez.

El script devuelve JSON con `issue_key`, `issue_id`, `parent`, `project`, `issue_type`, `title` y `url`. Informar esos datos solo cuando Jira los confirme.

## Integración con `/cocinar`

Cuando `/cocinar` solicite crear subtareas para tareas del plan aprobado, seguir el modo **Crear en Jira** con el parent recibido. Crear una subtarea por cada tarea nueva, respetar la confirmación explícita antes de cada escritura y no ejecutar el plan hasta que las subtareas necesarias estén creadas. No crear issues mediante llamadas directas a Jira.

## Autenticación y errores

El script valida su propia configuración antes de hacer nada: no hace falta revisar las variables de entorno antes de ejecutarlo. Si falta alguna, termina con exit code `2` y un mensaje `CONFIG_REQUIRED` que dice qué falta y qué hacer; seguir esa instrucción.

Si el exit code `2` llega sin `CONFIG_REQUIRED`, Jira rechazó las credenciales (`401`/`403`): detener la creación, no reintentar y pedirle al usuario que revise sus credenciales. Nunca mostrar, registrar ni pedir que pegue en el chat el valor de `JIRA_API_TOKEN`.

- Exit code `3`: issue, proyecto o tipo no encontrado/disponible.
- Exit code `4`: error de conexión o respuesta de Jira.
- Exit code `5`: falta `curl` o `jq`.
- Exit code `6`: entrada o payload inválido, parent no admitido, tipo de subtarea por elegir u otro error validable.
- No afirmar que se creó el ticket si no hay `issue_key` en la respuesta.
