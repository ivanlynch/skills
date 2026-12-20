#!/usr/bin/env bash
set -euo pipefail

# Return a Jira issue's title and description as JSON.
# Dependencies: bash, curl and jq. Credentials use JIRA_BASE_URL, JIRA_EMAIL
# and JIRA_API_TOKEN; the token is never printed.

INVALID_INPUT=1
AUTH_REQUIRED=2
NOT_FOUND=3
REQUEST_FAILED=4
DEPENDENCY_MISSING=5
ISSUE_PATTERN='^[A-Z][A-Z0-9]+-[0-9]+$'

err() { echo "$*" >&2; }
fail() {
  local code="$1"
  shift
  err "$*"
  exit "$code"
}

required_env() {
  local name="$1"
  [[ -n "${!name:-}" ]] || fail "$AUTH_REQUIRED" "AUTH_REQUIRED: falta $name"
}

cleanup() {
  rm -f "${response_file:-}"
}

main() {
  [[ "$#" -eq 1 ]] || fail "$INVALID_INPUT" "Uso: get_ticket.sh PROJECT-123"

  local ticket_id
  ticket_id="$(printf '%s' "$1" | tr '[:lower:]' '[:upper:]')"
  [[ "$ticket_id" =~ $ISSUE_PATTERN ]] || \
    fail "$INVALID_INPUT" "El ticket-id debe tener formato PROJECT-123"

  command -v curl >/dev/null 2>&1 || fail "$DEPENDENCY_MISSING" "Falta la dependencia: curl"
  command -v jq >/dev/null 2>&1 || fail "$DEPENDENCY_MISSING" "Falta la dependencia: jq"
  required_env JIRA_BASE_URL
  required_env JIRA_EMAIL
  required_env JIRA_API_TOKEN

  local base_url="${JIRA_BASE_URL%/}" http_code
  response_file="$(mktemp)"
  trap cleanup EXIT

  if ! http_code="$(curl --silent --show-error --location \
    --output "$response_file" --write-out '%{http_code}' \
    --user "$JIRA_EMAIL:$JIRA_API_TOKEN" \
    --header 'Accept: application/json' \
    --header 'User-Agent: codex-jira-skill' \
    "$base_url/rest/api/3/issue/$ticket_id?fields=summary,description" 2>/dev/null)"; then
    fail "$REQUEST_FAILED" "No se pudo conectar con Jira"
  fi

  case "$http_code" in
    200) ;;
    401|403) fail "$AUTH_REQUIRED" "AUTH_REQUIRED: Jira rechazó las credenciales ($http_code)" ;;
    404) fail "$NOT_FOUND" "No se encontró el ticket $ticket_id" ;;
    *) fail "$REQUEST_FAILED" "Jira respondió con HTTP $http_code" ;;
  esac

  jq -e '
    type == "object" and
    (.fields | type == "object") and
    (.fields.summary | type == "string" and length > 0)
  ' "$response_file" >/dev/null 2>&1 || \
    fail "$REQUEST_FAILED" "Jira devolvió una respuesta inválida o sin título"

  jq -c --arg ticket_id "$ticket_id" '
    def adf_text:
      if type == "string" then .
      elif type == "object" then
        .type as $node_type
        | (if $node_type == "hardBreak" then "\n" else "" end)
        + (if (.text | type) == "string" then .text else "" end)
        + (if (.content | type) == "array" then ([.content[] | adf_text] | join("")) else "" end)
        + (if (["paragraph", "heading", "listItem", "blockquote", "codeBlock"] | index($node_type)) != null then "\n" else "" end)
      else ""
      end;
    def trim: gsub("^\\s+"; "") | gsub("\\s+$"; "");
    {
      ticket_id: $ticket_id,
      title: (.fields.summary | trim),
      description: ((.fields.description // "") | adf_text | trim)
    }
  ' "$response_file" 2>/dev/null || \
    fail "$REQUEST_FAILED" "Jira devolvió una descripción inválida"
}

main "$@"
