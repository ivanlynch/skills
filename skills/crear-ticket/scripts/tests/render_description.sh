#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
SKILL_DIR="$(cd -- "$SCRIPT_DIR/../.." && pwd)"
RENDERER="$SKILL_DIR/scripts/render_description.sh"
TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TEMP_DIR"' EXIT

for name in context problem objective scope acceptance out-of-scope resources; do
  printf '%s\n' "$name" > "$TEMP_DIR/$name.txt"
done
# The last section has no trailing newline on purpose.
printf '%s' resources > "$TEMP_DIR/resources.txt"

render() {
  "$RENDERER" \
    --headings-file "$1" \
    --context-file "$TEMP_DIR/context.txt" \
    --problem-file "$TEMP_DIR/problem.txt" \
    --objective-file "$TEMP_DIR/objective.txt" \
    --scope-file "$TEMP_DIR/scope.txt" \
    --acceptance-file "$TEMP_DIR/acceptance.txt" \
    --out-of-scope-file "$TEMP_DIR/out-of-scope.txt" \
    --resources-file "$TEMP_DIR/resources.txt" \
    --output-file "$TEMP_DIR/output.md"
}

# Headings in any language, with or without the leading "## ".
printf '%s\n' Context Problem '## Goal' Scope 'Acceptance criteria' 'Out of scope' Resources > "$TEMP_DIR/headings.txt"
render "$TEMP_DIR/headings.txt"

expected='## Context

context

## Problem

problem

## Goal

objective

## Scope

scope

## Acceptance criteria

acceptance

## Out of scope

out-of-scope

## Resources

resources'
actual="$(cat "$TEMP_DIR/output.md")"
[[ "$actual" == "$expected" ]] || { echo "render output mismatch" >&2; diff -u <(printf '%s\n' "$expected") "$TEMP_DIR/output.md" >&2; exit 1; }

# Six headings instead of seven must fail with exit code 6.
printf '%s\n' Contexto Problema Objetivo Alcance Criterios 'Fuera de alcance' > "$TEMP_DIR/short-headings.txt"
set +e
render "$TEMP_DIR/short-headings.txt" 2>/dev/null
status=$?
set -e
[[ "$status" -eq 6 ]] || { echo "Se esperaba exit code 6 con 6 encabezados, se obtuvo $status" >&2; exit 1; }

echo "render_description: ok"
