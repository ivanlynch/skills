#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$SCRIPT_DIR/../get_ticket.sh"

assert_status() {
  local expected="$1"
  shift
  set +e
  "$@" >/dev/null 2>/dev/null
  local actual=$?
  set -e
  [[ "$actual" -eq "$expected" ]] || {
    echo "Se esperaba exit code $expected, se obtuvo $actual" >&2
    exit 1
  }
}

assert_status 1 bash "$SCRIPT"
assert_status 1 bash "$SCRIPT" invalid
assert_status 2 env -u JIRA_BASE_URL -u JIRA_EMAIL -u JIRA_API_TOKEN bash "$SCRIPT" PROJ-1234

fake_bin="$(mktemp -d)"
trap 'rm -rf "$fake_bin"' EXIT
cat >"$fake_bin/curl" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
output=''
previous=''
for arg in "$@"; do
  if [[ "$previous" == '--output' ]]; then output="$arg"; fi
  previous="$arg"
done
url="${*: -1}"
[[ "$url" == 'https://jira.example/rest/api/3/issue/PROJ-1234?fields=summary,description' ]] || exit 90
case "${FAKE_SCENARIO:-success}" in
  not-found) printf '{}' >"$output"; printf '404' ;;
  unauthorized) printf '{}' >"$output"; printf '401' ;;
  invalid-json) printf '{' >"$output"; printf '200' ;;
  *)
    printf '%s' '{"fields":{"summary":"Título","description":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Descripción"},{"type":"hardBreak"},{"type":"text","text":"segunda"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Punto"}]}]}]}]}}}' >"$output"
    printf '200'
    ;;
esac
EOF
chmod +x "$fake_bin/curl"

result="$(PATH="$fake_bin:$PATH" JIRA_BASE_URL=https://jira.example JIRA_EMAIL=user@example JIRA_API_TOKEN=secret \
  bash "$SCRIPT" proj-1234)"
printf '%s' "$result" | jq -e '
  .ticket_id == "PROJ-1234" and
  .title == "Título" and
  .description == "Descripción\nsegunda\nPunto"
' >/dev/null

assert_status 3 env FAKE_SCENARIO=not-found PATH="$fake_bin:$PATH" \
  JIRA_BASE_URL=https://jira.example JIRA_EMAIL=user@example JIRA_API_TOKEN=secret \
  bash "$SCRIPT" PROJ-1234
assert_status 2 env FAKE_SCENARIO=unauthorized PATH="$fake_bin:$PATH" \
  JIRA_BASE_URL=https://jira.example JIRA_EMAIL=user@example JIRA_API_TOKEN=secret \
  bash "$SCRIPT" PROJ-1234
assert_status 4 env FAKE_SCENARIO=invalid-json PATH="$fake_bin:$PATH" \
  JIRA_BASE_URL=https://jira.example JIRA_EMAIL=user@example JIRA_API_TOKEN=secret \
  bash "$SCRIPT" PROJ-1234

echo "OK: validación de ID, autenticación, ADF y errores de Jira"