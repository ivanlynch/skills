---
name: consultar-ticket
description: Consulta en Jira el título, la descripción, el estado y las subtareas de uno o varios tickets. Usar cuando el usuario pida contexto, estado o subtareas de Jira, o cuando otro skill necesite esos datos.
---

# Consultar tickets de Jira

Esta skill ofrece consultas de solo lectura. No crea, modifica, transiciona ni elimina issues. Elegí el tipo de consulta por la intención explícita; si no queda claro qué datos se necesitan, preguntá antes de llamar a Jira.

## Tipos de consulta

- **Detalles:** para obtener título y descripción de un ticket. Acepta un `ticket-id`.
- **Estado:** para consultar el estado de uno o varios tickets. Conserva el orden de entrada y los duplicados.
- **Subtareas:** para obtener las subtareas de un ticket padre.
- **Contexto completo:** cuando otro workflow necesita título, descripción y subtareas del mismo ticket. Ejecuta detalles y subtareas; entrega un único JSON con `ticket_id`, `title`, `description` y `subtasks`, usando únicamente los datos devueltos por ambos scripts.

Normalizá los IDs a mayúsculas. Para listas de estado, se aceptan argumentos o una línea por ID en stdin. Los scripts validan el formato y no dependen de herramientas MCP de Atlassian.

## Ejecución

Ejecutá solo el script correspondiente a la información solicitada:

```bash
# Detalles de un ticket
bash <skill-dir>/scripts/get_ticket.sh PROJ-1234

# Estado de uno o varios tickets
bash <skill-dir>/scripts/get_issue_statuses.sh PROJ-14448 PROJ-14446

# Estado desde una lista, una línea por ticket
printf '%s\n' PROJ-14448 PROJ-14446 | \
  bash <skill-dir>/scripts/get_issue_statuses.sh

# Subtareas de un ticket padre
bash <skill-dir>/scripts/get_subtasks.sh PROJ-1234
```

Para **contexto completo**, ejecutá primero `get_ticket.sh` y luego `get_subtasks.sh` con el mismo ID. Si cualquiera falla, detené el flujo y reportá el error; no presentes contexto parcial como completo.

## Contratos de salida

Usá la salida de cada script como fuente de verdad. No inventes ni completes datos ausentes.

- **Detalles:** JSON con `ticket_id`, `title` y `description`. El script convierte ADF a texto plano.
- **Estado:** objeto `issues` con `ticket_id`, `status`, `url` y, para un issue no encontrado, `error`. No traduzcas ni infieras los estados. Un HTTP 404 de un ID individual no cancela el resto de la lista.
- **Subtareas:** JSON con `ticket_id` y `subtasks`; cada subtarea tiene `ticket_id` y `title`. Si no hay subtareas, devuelve `[]`.
- **Contexto completo:** combina sin alterar los datos de detalles y subtareas en `{ "ticket_id": ..., "title": ..., "description": ..., "subtasks": [...] }`.

## Autenticación ausente o inválida

Exit code `2` indica que faltan credenciales o que Jira respondió `401`/`403`. Detené la consulta, no reintentes en el mismo turno y pedí al usuario que configure:

```bash
export JIRA_BASE_URL="https://tu-empresa.atlassian.net"
export JIRA_EMAIL="tu-email@tu-empresa.com"
export JIRA_API_TOKEN="tu-api-token"
test -n "$JIRA_BASE_URL" && echo "JIRA_BASE_URL configurada"
test -n "$JIRA_EMAIL" && echo "JIRA_EMAIL configurada"
test -n "$JIRA_API_TOKEN" && echo "JIRA_API_TOKEN configurada"
```

Pedir una única confirmación cuando termine de configurar los accesos. Después, repetir la consulta una sola vez. Nunca mostrar, registrar ni pedir que pegue en el chat el valor de `JIRA_API_TOKEN`.

## Otros errores

Los códigos varían por consulta; respetá el mensaje del script y no inventes resultados:

| Consulta | Código | Significado |
| --- | --- | --- |
| Detalles | `1` | ID inválido o argumentos incorrectos |
| Detalles | `2` | Credenciales ausentes o rechazadas |
| Detalles | `3` | Ticket no encontrado |
| Detalles | `4` | Conexión o respuesta inválida de Jira |
| Detalles | `5` | Falta `curl` o `jq` |
| Estado | `1` | Entrada inválida o lista vacía |
| Estado | `3` | Conexión o respuesta inválida de Jira |
| Estado | `5` | Falta `curl` o `jq` |
| Subtareas | `3` | Issue padre no encontrado |
| Subtareas | `4` | ID inválido, conexión o respuesta inválida de Jira |
| Subtareas | `5` | Falta `curl` o `jq` |

Una respuesta inválida o un fallo de conexión detiene la consulta. No afirmes que un ticket fue encontrado si el script no lo confirma.
