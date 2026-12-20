---
name: validar-skill
description: Audita un skill existente de este repositorio (skills/<nombre>/) contra el estándar Agent Skills (agentskills.io) y las convenciones propias del repo, con un checklist persistido de forma determinística en un script. Úsala después de crear o modificar un skill, antes de darlo por terminado.
compatibility: Requires Bash and sha256sum or shasum. Format checks need skills-ref on PATH or uvx with GitHub access.
---

# Validar Skill

Audita `skills/<name>/` punto por punto contra `validaciones.md`. El script guarda el checklist fuera del repo y comprueba el hash del checklist y de todos los archivos del skill al ejecutar `init`, `pending`, `status` o `mark`. Si detecta un cambio, reinicia los puntos a `PENDING`; ningún veredicto completo anterior sobrevive a una edición.

## Flujo

### 1. Inicializar

Ejecutar desde la raíz del repositorio antes de empezar:

```bash
<skill-dir>/scripts/validar_skill.sh init <name>
```

Si el contenido no cambió desde el último `init`, conserva el estado y muestra el resumen actual. Si cambió (o es la primera vez), reinicia todos los puntos de `validaciones.md` a `PENDING` e indica la cantidad vigente; no la hardcodees.

### 2. Verificar los puntos pendientes

Leer `<skill-dir>/validaciones.md` para el detalle de cada punto. Consultar el estado con:

```bash
<skill-dir>/scripts/validar_skill.sh pending <name>
```

Resolver los puntos inspeccionando el skill evaluado. Para los que requieren criterio, comprobar el contenido y marcar de inmediato cada resultado:

```bash
<skill-dir>/scripts/validar_skill.sh mark <name> <id> DONE "<justificación breve>"
<skill-dir>/scripts/validar_skill.sh mark <name> <id> NA "<por qué no aplica>"
```

Usar `NA` únicamente para puntos condicionales cuyo campo o directorio no existe en el skill evaluado. Todo lo demás es `DONE` o queda `PENDING`.

`name-longitud`, `name-charset`, `description-longitud` y `agent-skills-format` ejecutan automáticamente `skills-ref validate`. El script usa `skills-ref` si está instalado; si no, intenta con `uvx` y la biblioteca oficial de Agent Skills. Si no hay ninguna opción disponible o la validación falla, no se puede marcar el punto `DONE` ni completar la auditoría. No sustituyas este control por una inspección manual.

`mark` también verifica automáticamente los puntos mecánicos y rechaza un estado que no coincide con lo encontrado. Entre ellos: coincidencia del directorio, longitud del nombre y la descripción, charset del nombre, formato Agent Skills, límite de líneas del `SKILL.md`, ubicación exclusiva, política Bash del repo, ejecución real de los tests bundleados y ausencia de datos sensibles. Para los puntos condicionales, impide marcar `NA` si el campo está presente.

`sin-datos-sensibles` busca secretos, emails reales y dominios propios de Atlassian, además de términos de una lista local que no vive en el repo: el archivo indicado en `DOTSKILLS_TERMINOS_SENSIBLES`, o `~/.config/dotskills/terminos-sensibles.txt` si la variable no está definida. La lista tiene un término por línea y admite comentarios con `#`. El rechazo del script solo muestra archivo y línea, nunca el valor encontrado. Si detecta un posible secreto, no abras ni imprimas esa línea, no copies el valor y no lo pegues en el chat, terminal, issue o PR. Informa únicamente la ruta y el número de línea, y pide al usuario que retire o rote el secreto desde su gestor o fuente original. Después vuelve a ejecutar la auditoría para confirmar que el hallazgo desapareció. Para otros datos sensibles, pide al usuario que los reemplace por un placeholder genérico sin mostrar el valor detectado.

### 3. Resolver los puntos que requieren criterio

Volver a correr `pending <name>`. Para lo que siga pendiente y no pueda resolverse inspeccionando el skill (por ejemplo, si la descripción cubre suficientemente cuándo activarlo o si un requisito de `compatibility` es real), invocar `/entrevistar` y seguir sus rondas y recomendaciones. Esperar las respuestas antes de marcarlo. Si el usuario no sabe o no responde, dejarlo `PENDING`.

No entrevistar por puntos que ya deberían haberse resuelto inspeccionando o validando el skill.

### 4. Repetir hasta veredicto completo

```bash
<skill-dir>/scripts/validar_skill.sh status <name>
```

Repetir los pasos 2–3 hasta que el resumen diga `VEREDICTO: COMPLETO`. `pending` y `status` también detectan cambios y reinician el checklist. Si `mark` detecta que el contenido cambió, reinicia el checklist, rechaza esa marca y exige volver a revisar los puntos pendientes.

### 5. Reportar

Mostrar como resultado final la salida de `status <name>` tal cual la imprime el script; no la reescribas ni la resumas de forma libre.

## Notas

- Ejecutar todos los comandos desde la raíz del repositorio, porque el objetivo se resuelve como `./skills/<name>`.
- El estado de la auditoría vive en `TMPDIR`, fuera del repo.
- El script requiere Bash y `sha256sum` o `shasum`. Para la validación oficial requiere `skills-ref`; si no está en `PATH`, usa `uvx` para obtenerla desde `https://github.com/agentskills/agentskills`, por lo que necesita `uvx` y acceso a GitHub si no está cacheada.
- `validaciones.md` es la definición estática del checklist. Si el estándar cambia, actualiza también `references/especificacion.md`; el siguiente comando de auditoría reiniciará el checklist por el cambio de hash.
- El hash incluye las rutas y el contenido de todos los archivos del skill, además del checklist. Si cambia, el estado no puede permanecer completo.
