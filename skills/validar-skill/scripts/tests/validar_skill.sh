#!/usr/bin/env bash
# Test de validar_skill.sh: corre init/mark/pending/status contra un repo
# temporal aislado (no toca el repo real ni el TMPDIR real).
# Uso: scripts/tests/validar_skill.sh (sin argumentos)
set -uo pipefail

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/validar_skill.sh"
CHECKLIST_SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/validaciones.md"

pass=0
fail=0

assert_exit() {
  local desc="$1" expected="$2" actual="$3"
  if [ "$actual" -eq "$expected" ]; then
    echo "PASS  $desc"; pass=$((pass + 1))
  else
    echo "FAIL  $desc (esperado exit $expected, fue $actual)"; fail=$((fail + 1))
  fi
}

assert_contains() {
  local desc="$1" haystack="$2" needle="$3"
  if printf '%s' "$haystack" | grep -qF "$needle"; then
    echo "PASS  $desc"; pass=$((pass + 1))
  else
    echo "FAIL  $desc (no contiene: $needle)"; fail=$((fail + 1))
  fi
}

complete_checklist() {
  local target="$1" id
  while IFS= read -r id; do
    [ -n "$id" ] || continue
    if ! "$SCRIPT" mark "$target" "$id" DONE "completado para test" >/dev/null 2>&1; then
      "$SCRIPT" mark "$target" "$id" NA "no aplica en fixture" >/dev/null 2>&1 || true
    fi
  done < <(grep -oE '^\| `[a-z0-9-]+' "$CHECKLIST_SRC" | sed -E 's/^\| `//')
}

workdir="$(mktemp -d)"
export TMPDIR="$workdir/tmp"
mkdir -p "$TMPDIR" "$workdir/repo/skills/skill-de-prueba"
mkdir -p "$workdir/bin"
cat > "$workdir/bin/skills-ref" <<'EOF'
#!/usr/bin/env bash
skill_dir="$2"
if grep -q '^unrecognized-key:' "$skill_dir/SKILL.md"; then
  echo "Unexpected fields in frontmatter: unrecognized-key" >&2
  exit 1
fi
if grep -Fq 'metadata: [unclosed' "$skill_dir/SKILL.md"; then
  echo "Invalid YAML frontmatter" >&2
  exit 1
fi
echo "Valid skill: $skill_dir"
EOF
chmod +x "$workdir/bin/skills-ref"
export PATH="$workdir/bin:$PATH"
# Isolate the test from the real local list of sensitive terms.
export DOTSKILLS_TERMINOS_SENSIBLES="$workdir/terminos-sensibles.txt"
cd "$workdir/repo" || exit 1

cat > skills/skill-de-prueba/SKILL.md <<'EOF'
---
name: skill-de-prueba
description: Skill de prueba para testear validar_skill.sh.
---

# Skill de prueba

Contenido mínimo.
EOF

first_id="$(grep -oE '^\| `[a-z0-9-]+`' "$CHECKLIST_SRC" | head -1 | sed -E 's/^\| `([a-z0-9-]+)`$/\1/')"

out="$("$SCRIPT" init skill-de-prueba 2>&1)"; code=$?
assert_exit "init primera vez sale con exit 0" 0 "$code"
assert_contains "init primera vez informa 'primer init'" "$out" "primer init"
assert_contains "init primera vez arranca INCOMPLETO" "$out" "VEREDICTO: INCOMPLETO"

out="$("$SCRIPT" init skill-de-prueba 2>&1)"; code=$?
assert_exit "segundo init sin cambios sale con exit 0" 0 "$code"
assert_contains "segundo init informa 'sin cambios'" "$out" "sin cambios"

out="$("$SCRIPT" mark skill-de-prueba id-que-no-existe DONE "nota" 2>&1)"; code=$?
assert_exit "mark con id desconocido falla" 1 "$code"
assert_contains "mark con id desconocido informa el error" "$out" "ID desconocido"

out="$("$SCRIPT" mark skill-de-prueba "$first_id" MAYBE "nota" 2>&1)"; code=$?
assert_exit "mark con estado inválido falla" 1 "$code"
assert_contains "mark con estado inválido informa el error" "$out" "Estado inválido"

out="$("$SCRIPT" mark skill-de-prueba "$first_id" DONE "justificación de prueba" 2>&1)"; code=$?
assert_exit "mark válido sale con exit 0" 0 "$code"
assert_contains "mark válido confirma el id y estado" "$out" "$first_id=DONE"

out="$("$SCRIPT" pending skill-de-prueba 2>&1)"
if printf '%s\n' "$out" | grep -qx "$first_id"; then
  echo "FAIL  pending ya no debería listar $first_id"; fail=$((fail + 1))
else
  echo "PASS  pending ya no lista $first_id"; pass=$((pass + 1))
fi

mkdir -p skills/skill-sin-init
cat > skills/skill-sin-init/SKILL.md <<'EOF'
---
name: skill-sin-init
description: Otra skill de prueba, nunca inicializada.
---

# Skill sin init
EOF
out="$("$SCRIPT" mark skill-sin-init "$first_id" DONE "nota" 2>&1)"; code=$?
assert_exit "mark sin init previo falla" 1 "$code"
assert_contains "mark sin init previo informa el error" "$out" "No hay estado"

echo "Línea nueva que cambia el hash." >> skills/skill-de-prueba/SKILL.md
out="$("$SCRIPT" init skill-de-prueba 2>&1)"; code=$?
assert_exit "re-init tras cambio sale con exit 0" 0 "$code"
assert_contains "re-init tras cambio informa el reinicio" "$out" "el contenido cambió"
assert_contains "re-init tras cambio vuelve a INCOMPLETO" "$out" "VEREDICTO: INCOMPLETO"

# Algunos IDs ahora se auto-verifican (ver verificar_mecanico en el script):
# para 'skill-de-prueba' varios de esos van a ser DONE de verdad (el nombre
# coincide, la descripción y el cuerpo tienen longitud válida, no hay
# scripts/) y el script rechaza marcarlos NA. Probamos DONE primero; si el
# script lo rechaza (porque mecánicamente corresponde NA), caemos a NA.
while IFS= read -r id; do
  [ -n "$id" ] || continue
  if ! "$SCRIPT" mark skill-de-prueba "$id" DONE "marcado DONE para completar el test" >/dev/null 2>&1; then
    "$SCRIPT" mark skill-de-prueba "$id" NA "marcado NA para completar el test" >/dev/null
  fi
done < <(grep -oE '^\| `[a-z0-9-]+`' "$CHECKLIST_SRC" | sed -E 's/^\| `([a-z0-9-]+)`$/\1/')

out="$("$SCRIPT" status skill-de-prueba 2>&1)"; code=$?
assert_exit "status final sale con exit 0" 0 "$code"
assert_contains "status final informa COMPLETO" "$out" "VEREDICTO: COMPLETO"

echo "Cambio después de cerrar checklist." >> skills/skill-de-prueba/SKILL.md
out="$("$SCRIPT" pending skill-de-prueba 2>&1)"; code=$?
assert_exit "pending detecta y reinicia un skill modificado" 0 "$code"
assert_contains "pending informa que el contenido cambió" "$out" "el contenido cambió"
assert_contains "pending vuelve a listar puntos como pendientes" "$out" "$first_id"

mkdir -p skills/skill-status-stale
cat > skills/skill-status-stale/SKILL.md <<'EOF'
---
name: skill-status-stale
description: Skill para probar el reinicio automático de status.
---

# Status stale
EOF
"$SCRIPT" init skill-status-stale >/dev/null 2>&1
complete_checklist skill-status-stale
mkdir -p skills/skill-status-stale/docs
printf 'Archivo adicional del skill.\n' > skills/skill-status-stale/docs/guide.md
out="$("$SCRIPT" status skill-status-stale 2>&1)"; code=$?
assert_exit "status detecta cambios en archivos adicionales del skill" 0 "$code"
assert_contains "status informa que reinició el checklist" "$out" "el contenido cambió"
assert_contains "status ya no informa COMPLETO tras el cambio" "$out" "VEREDICTO: INCOMPLETO"

mkdir -p skills/área
cat > skills/área/SKILL.md <<'EOF'
---
name: área
description: Skill de prueba con nombre Unicode válido.
---

# Área
EOF
"$SCRIPT" init área >/dev/null 2>&1
out="$("$SCRIPT" mark área name-charset DONE "nombre Unicode válido" 2>&1)"; code=$?
assert_exit "name-charset acepta minúsculas Unicode válidas" 0 "$code"

long_name="$(printf 'á%.0s' {1..64})"
long_description="$(printf 'á%.0s' {1..600})"
mkdir -p "skills/$long_name"
cat > "skills/$long_name/SKILL.md" <<EOF
---
name: $long_name
description: $long_description
---

# Skill Unicode largo
EOF
"$SCRIPT" init "$long_name" >/dev/null 2>&1
out="$(LC_ALL=C "$SCRIPT" mark "$long_name" name-longitud DONE "nombre de 64 caracteres Unicode" 2>&1)"; code=$?
assert_exit "name-longitud cuenta caracteres Unicode y no bytes" 0 "$code"
out="$(LC_ALL=C "$SCRIPT" mark "$long_name" description-longitud DONE "descripción Unicode menor a 1024 caracteres" 2>&1)"; code=$?
assert_exit "description-longitud cuenta caracteres Unicode y no bytes" 0 "$code"

mkdir -p skills/skill-campo-extra
cat > skills/skill-campo-extra/SKILL.md <<'EOF'
---
name: skill-campo-extra
description: Skill con una clave frontmatter no permitida.
unrecognized-key: value
---

# Campo extra
EOF
"$SCRIPT" init skill-campo-extra >/dev/null 2>&1
out="$("$SCRIPT" mark skill-campo-extra agent-skills-format DONE "formato válido" 2>&1)"; code=$?
assert_exit "agent-skills-format rechaza campos frontmatter no permitidos" 1 "$code"
assert_contains "rechazo identifica la clave no permitida" "$out" "unrecognized-key"

mkdir -p skills/skill-yaml-roto
cat > skills/skill-yaml-roto/SKILL.md <<'EOF'
---
name: skill-yaml-roto
description: Skill con un frontmatter YAML inválido.
metadata: [unclosed
---

# YAML roto
EOF
"$SCRIPT" init skill-yaml-roto >/dev/null 2>&1
out="$("$SCRIPT" mark skill-yaml-roto agent-skills-format DONE "formato válido" 2>&1)"; code=$?
assert_exit "agent-skills-format rechaza YAML inválido" 1 "$code"
assert_contains "rechazo identifica el YAML inválido" "$out" "Invalid YAML frontmatter"

# --- Verificación mecánica: no se puede marcar DONE lo que no lo está ---

mkdir -p skills/skill-test-roto/scripts/tests
cat > skills/skill-test-roto/SKILL.md <<'EOF'
---
name: skill-test-roto
description: Skill de prueba cuyo test bundleado falla de verdad.
---

# Skill test roto
EOF
cat > skills/skill-test-roto/scripts/algo.sh <<'EOF'
#!/usr/bin/env bash
echo "hago algo"
EOF
chmod +x skills/skill-test-roto/scripts/algo.sh
cat > skills/skill-test-roto/scripts/tests/algo.sh <<'EOF'
#!/usr/bin/env bash
echo "este test siempre falla" >&2
exit 1
EOF
chmod +x skills/skill-test-roto/scripts/tests/algo.sh

"$SCRIPT" init skill-test-roto >/dev/null 2>&1
out="$("$SCRIPT" mark skill-test-roto scripts-con-test DONE "el agente dice que pasa" 2>&1)"; code=$?
assert_exit "mark DONE de un test que falla de verdad es rechazado" 1 "$code"
assert_contains "el rechazo explica que el test falla al correrlo" "$out" "fallan al correrlos ahora"

out="$("$SCRIPT" mark skill-test-roto scripts-con-test NA "no aplica" 2>&1)"; code=$?
assert_exit "mark NA cuando en realidad scripts/ existe también es rechazado" 1 "$code"

# --- Verificación mecánica: el caso feliz (test que sí pasa) se acepta ---

mkdir -p skills/skill-test-ok/scripts/tests
cat > skills/skill-test-ok/SKILL.md <<'EOF'
---
name: skill-test-ok
description: Skill de prueba cuyo test bundleado pasa de verdad.
---

# Skill test ok
EOF
cat > skills/skill-test-ok/scripts/algo.sh <<'EOF'
#!/usr/bin/env bash
echo "hago algo"
EOF
chmod +x skills/skill-test-ok/scripts/algo.sh
cat > skills/skill-test-ok/scripts/tests/algo.sh <<'EOF'
#!/usr/bin/env bash
exit 0
EOF
chmod +x skills/skill-test-ok/scripts/tests/algo.sh

"$SCRIPT" init skill-test-ok >/dev/null 2>&1
out="$("$SCRIPT" mark skill-test-ok scripts-con-test DONE "nota" 2>&1)"; code=$?
assert_exit "mark DONE de un test que sí pasa se acepta" 0 "$code"

# --- Verificación mecánica: nombre de directorio vs 'name' del frontmatter ---

mkdir -p skills/skill-nombre-raro
cat > skills/skill-nombre-raro/SKILL.md <<'EOF'
---
name: otro-nombre
description: El directorio y el 'name' del frontmatter no coinciden a propósito.
---

# Nombre raro
EOF
"$SCRIPT" init skill-nombre-raro >/dev/null 2>&1
out="$("$SCRIPT" mark skill-nombre-raro dir-nombre-coincide DONE "el agente dice que coincide" 2>&1)"; code=$?
assert_exit "mark DONE cuando el nombre no coincide de verdad es rechazado" 1 "$code"
assert_contains "el rechazo explica el desajuste" "$out" "no coincide"

# --- Verificación mecánica: campo condicional presente no puede ser NA ---

mkdir -p skills/skill-con-license
cat > skills/skill-con-license/SKILL.md <<'EOF'
---
name: skill-con-license
description: Skill de prueba con el campo license presente en el frontmatter.
license: MIT
---

# Con license
EOF
"$SCRIPT" init skill-con-license >/dev/null 2>&1
out="$("$SCRIPT" mark skill-con-license license-formato NA "no aplica" 2>&1)"; code=$?
assert_exit "mark NA de license-formato cuando license existe es rechazado" 1 "$code"
assert_contains "el rechazo explica que el campo existe" "$out" "define 'license'"

out="$("$SCRIPT" mark skill-con-license license-formato DONE "MIT, nombre corto válido" 2>&1)"; code=$?
assert_exit "mark DONE de license-formato cuando license existe se acepta" 0 "$code"

# --- Verificación mecánica: sin datos sensibles ---

mkdir -p skills/skill-sensible
cat > skills/skill-sensible/SKILL.md <<'EOF'
---
name: skill-sensible
description: Skill de prueba para el chequeo de datos sensibles.
---

# Sensible

Configurar `JIRA_EMAIL="tu-email@tu-empresa.com"` y `https://tu-empresa.atlassian.net`.
EOF
# Built at runtime so this test file does not itself contain a real-looking email.
printf 'Contacto: %s@%s.\n' persona empresa-real.com >> skills/skill-sensible/SKILL.md
"$SCRIPT" init skill-sensible >/dev/null 2>&1
out="$("$SCRIPT" mark skill-sensible sin-datos-sensibles DONE "revisado" 2>&1)"; code=$?
assert_exit "mark DONE con un email real es rechazado" 1 "$code"
assert_contains "el rechazo señala archivo y línea del email" "$out" "SKILL.md:9 (email)"
case "$out" in *empresa-real*) echo "FAIL  el rechazo no debe repetir el dato"; fail=$((fail + 1)) ;; *) echo "PASS  el rechazo no repite el dato"; pass=$((pass + 1)) ;; esac

sed -i.bak 's/empresa-real\.com/example.com/' skills/skill-sensible/SKILL.md && rm -f skills/skill-sensible/SKILL.md.bak
printf '%s\n' '# comentario' 'Proyecto Secreto' > "$DOTSKILLS_TERMINOS_SENSIBLES"
printf '%s\n' 'Equipo del proyecto secreto.' >> skills/skill-sensible/SKILL.md
"$SCRIPT" init skill-sensible >/dev/null 2>&1
out="$("$SCRIPT" mark skill-sensible sin-datos-sensibles DONE "revisado" 2>&1)"; code=$?
assert_exit "mark DONE con un término de la lista local es rechazado" 1 "$code"
assert_contains "el rechazo identifica la lista local" "$out" "término de la lista local"

printf '%s\n' 'Proyecto Inexistente' > "$DOTSKILLS_TERMINOS_SENSIBLES"
out="$("$SCRIPT" mark skill-sensible sin-datos-sensibles DONE "revisado" 2>&1)"; code=$?
assert_exit "mark DONE sin datos sensibles se acepta" 0 "$code"
rm -f "$DOTSKILLS_TERMINOS_SENSIBLES"

cd / || true
rm -rf "$workdir"

echo "---"
echo "PASS=$pass FAIL=$fail"
if [ "$fail" -eq 0 ]; then
  echo "VEREDICTO: OK"
  exit 0
else
  echo "VEREDICTO: FALLÓ ($fail)"
  exit 1
fi
