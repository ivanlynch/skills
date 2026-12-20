# skills

Workflows reutilizables para asistentes de programación: Codex, Claude Code y
Cursor.

`skills` reúne las instrucciones, comandos y scripts auxiliares que uso para
analizar tickets, planificar implementaciones, documentar proyectos y preparar
pull requests. Cada skill sigue el formato abierto [Agent
Skills](https://agentskills.io) y se instala con
[`npx skills`](https://github.com/vercel-labs/skills).

## Instalación

Para instalar todas las skills de forma global, en todos los asistentes que
tengas:

```bash
npx skills add ivanlynch/skills -g -s '*' -a '*'
```

Sin opciones, `npx skills add ivanlynch/skills` pregunta qué skills instalar,
en qué asistentes y si van en el proyecto actual o de forma global. Para ver
las skills disponibles sin instalar nada:

```bash
npx skills add ivanlynch/skills --list
```

## Uso

La invocación es igual en las tres herramientas:

```text
/crear-ticket
/cocinar PROJ-1234
```

`PROJ-1234` es solamente un ejemplo neutro de un identificador de Jira.
Reemplázalo por el identificador real de tu proyecto.

## Actualizar y desinstalar

```bash
npx skills update
npx skills remove
```

`npx skills list` muestra lo que está instalado.

## Workflows incluidos

### Ticket → pull request

| Workflow | Propósito |
| --- | --- |
| `crear-ticket` | Redacta un ticket para copiar o crea una Technical Task/subtarea en Jira tras entrevista y confirmación. |
| `consultar-ticket` | Consulta título, descripción, estado y subtareas de uno o varios tickets Jira. |
| `crear-feature-flag` | Genera una propuesta de feature flag de Split.io a partir de un ticket Jira. |
| `cocinar` | Carga un ticket de Jira y entrega a `/sdd` reglas para dividir el plan en unidades lógicas de hasta 300 líneas y crear subtareas bajo ese ticket. |
| `crear-pr` | Prepara una pull request a partir de cambios implementados. |

### Documentación (Diátaxis)

| Workflow | Propósito |
| --- | --- |
| `documentar` | Coordina la creación o mejora de documentación con Diátaxis. |
| `crear-readme` | Genera o actualiza un README.md a partir del análisis del proyecto. |

### Autoría y validación de skills

| Workflow | Propósito |
| --- | --- |
| `crear-skill` | Crea un nuevo skill conforme al estándar Agent Skills. |
| `validar-skill` | Audita un skill existente contra el estándar y las convenciones del repo. |

### Transversal

| Workflow | Propósito |
| --- | --- |
| `entrevistame` | Aclara ideas, decisiones o propuestas todavía imprecisas cuando el usuario la invoca explícitamente. |
| `entrevistar` | Recorre decisiones pendientes en rondas, agrupando las independientes, hasta alcanzar entendimiento compartido. |
| `consultar-metricas` | Muestra cuántas veces se invocó cada skill instalado, a partir de un hook de Claude Code que hay que configurar una vez. |
| `commit` | Analiza, propone y gestiona commits siguiendo Conventional Commits. |

## Dependencias de los workflows

Los archivos se pueden instalar sin configurar servicios externos, pero algunos
workflows esperan capacidades adicionales:

- `cocinar` usa `consultar-ticket` para cargar detalles y subtareas, y
  `crear-ticket` para crear las subtareas del plan aprobado; requiere acceso a
  Jira y la skill `/sdd`. El traspaso pide apuntar a tareas de hasta 300 líneas
  sin cambiar el límite duro de 500 de `/sdd`;
- `crear-feature-flag` usa el modo de detalles de `consultar-ticket` para obtener
  el contexto Jira antes de generar la propuesta de Split.io;
- `documentar` organiza el trabajo internamente en sub-skills privadas
  (clasificación, tutoriales, guías, referencia, explicaciones y validación)
  anidadas en `skills/documentar/skills/`; no se instalan ni se invocan por
  separado;
- `crear-skill` se completa habitualmente validando el resultado con
  `validar-skill`;
- `crear-pr` necesita un repositorio Git y acceso a GitHub para abrir la PR;
- `consultar-metricas` solo mide uso en Claude Code, y solo después de agregar a mano el hook que él mismo indica en `~/.claude/settings.json` — sin eso, el log de uso queda vacío;

Estas dependencias pueden existir en tu instalación del asistente o en el
proyecto donde trabajas. `dotskills` no crea credenciales ni configura
conectores de Jira, Atlassian o GitHub.

## Estructura del repositorio

```text
skills/
└── skills/               # Cada skill vive una sola vez: <nombre>/SKILL.md
    └── <nombre>/         # + scripts/, references/, assets/, recursos propios
```

Cada `skills/<nombre>/` es un directorio autocontenido: si invoca scripts, van
en bash puro (sin Python, sin JSON, sin dependencias externas como `jq`) dentro
de su propio `scripts/`. Un skill que dependa de otro lo referencia por nombre
de skill vecino, nunca copiando el script. Cuando una skill solo tiene sentido
como parte del flujo de otra (por ejemplo, el análisis de alcance y la
ejecución tarea por tarea de `cocinar`), su contenido vive directamente en
`references/` y `scripts/` de la skill dueña en vez de existir como skill
separada — así queda claro que no es invocable por su cuenta.

## Desarrollo

```bash
git clone https://github.com/ivanlynch/skills.git
cd skills
```

Para probar una skill que estás editando sin publicarla, instalala desde el
checkout local con `npx skills add ./ -s <nombre>`. Antes de dar un cambio por
terminado, validala con `/validar-skill <nombre>`.

## Solución de problemas

### Un asistente no muestra una skill

Comprobá con `npx skills list` que esté instalada para ese asistente y volvé a
abrir la herramienta. Si sigue sin aparecer, reinstalala con
`npx skills add ivanlynch/skills -s <nombre> --force`.

## Documentación relacionada

- [Agent Skills (estándar abierto)](https://agentskills.io)
- [Skills en Claude Code](https://code.claude.com/docs/en/skills)
- [Skills en Codex](https://learn.chatgpt.com/docs/build-skills)
- [Skills en Cursor](https://cursor.com/docs/skills)
- [Reglas de Cursor](https://docs.cursor.com/context/rules)
