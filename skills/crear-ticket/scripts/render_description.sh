#!/usr/bin/env bash
# Dependencies: bash and standard POSIX utilities (mktemp, cat, mv, sed).
# Exit code 6 indicates invalid or incomplete input.
# Headings come from --headings-file so the ticket can be written in any language.
set -euo pipefail
usage() { echo "Uso: $0 --headings-file F --context-file F --problem-file F --objective-file F --scope-file F --acceptance-file F --out-of-scope-file F --resources-file F --output-file F" >&2; exit 6; }
headings_file=""; context_file=""; problem_file=""; objective_file=""; scope_file=""; acceptance_file=""; out_of_scope_file=""; resources_file=""; output_file=""
while [[ $# -gt 0 ]]; do
  [[ $# -ge 2 || "$1" == -h || "$1" == --help ]] || { echo "Falta el valor de $1" >&2; usage; }
  case "$1" in
    --headings-file) headings_file="$2"; shift 2 ;;
    --context-file) context_file="$2"; shift 2 ;;
    --problem-file) problem_file="$2"; shift 2 ;;
    --objective-file) objective_file="$2"; shift 2 ;;
    --scope-file) scope_file="$2"; shift 2 ;;
    --acceptance-file) acceptance_file="$2"; shift 2 ;;
    --out-of-scope-file) out_of_scope_file="$2"; shift 2 ;;
    --resources-file) resources_file="$2"; shift 2 ;;
    --output-file) output_file="$2"; shift 2 ;;
    -h|--help) usage ;;
    *) echo "Argumento desconocido: $1" >&2; usage ;;
  esac
done
[[ -n "$output_file" ]] || usage
[[ -s "$headings_file" ]] || { echo "Falta el archivo de encabezados o está vacío: $headings_file" >&2; exit 6; }

headings=()
while IFS= read -r line || [[ -n "$line" ]]; do
  line="$(printf '%s' "$line" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//')"
  [[ -n "$line" ]] && headings+=("$line")
done < "$headings_file"
[[ ${#headings[@]} -eq 7 ]] || { echo "El archivo de encabezados debe tener 7 líneas no vacías (tiene ${#headings[@]}): contexto, problema, objetivo, alcance, criterios de aceptación, fuera de alcance y recursos" >&2; exit 6; }

files=("$context_file" "$problem_file" "$objective_file" "$scope_file" "$acceptance_file" "$out_of_scope_file" "$resources_file")
for file in "${files[@]}"; do [[ -s "$file" ]] || { echo "Archivo de sección vacío o inexistente: $file" >&2; exit 6; }; done

tmp="$(mktemp)"; trap 'rm -f "$tmp"' EXIT
for i in "${!files[@]}"; do
  [[ "$i" -eq 0 ]] || printf '\n' >> "$tmp"
  printf '## %s\n\n' "${headings[$i]#\#\# }" >> "$tmp"
  cat "${files[$i]}" >> "$tmp"
  [[ -z "$(tail -c 1 "${files[$i]}")" ]] || printf '\n' >> "$tmp"
done
mv "$tmp" "$output_file"
