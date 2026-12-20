#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
home="$tmp_dir/home"
target_root="$home/.agents/skills"
manual_target="$tmp_dir/manual-skill"
mkdir -p "$target_root" "$manual_target"

ln -s "$REPO_ROOT/skills/deleted-skill" "$target_root/deleted-skill"
ln -s "$manual_target" "$target_root/manual-skill"

(
  cd "$tmp_dir"
  HOME="$home" sh "$REPO_ROOT/install.sh" codex >/dev/null
)

[[ ! -L "$target_root/deleted-skill" ]] || {
  echo "El instalador dejó el enlace obsoleto de deleted-skill" >&2
  exit 1
}
[[ -L "$target_root/consultar-ticket" ]] || {
  echo "El instalador no creó el enlace de consultar-ticket" >&2
  exit 1
}
[[ -L "$target_root/manual-skill" && "$(readlink "$target_root/manual-skill")" == "$manual_target" ]] || {
  echo "El instalador modificó un enlace ajeno a dotskills" >&2
  exit 1
}

ln -s "$REPO_ROOT/skills/deleted-skill" "$target_root/deleted-skill"
(
  cd "$tmp_dir"
  HOME="$home" sh "$REPO_ROOT/uninstall.sh" codex >/dev/null
)

[[ ! -L "$target_root/deleted-skill" && ! -L "$target_root/consultar-ticket" ]] || {
  echo "El desinstalador dejó enlaces de skills eliminadas o instaladas" >&2
  exit 1
}
[[ -L "$target_root/manual-skill" && "$(readlink "$target_root/manual-skill")" == "$manual_target" ]] || {
  echo "El desinstalador eliminó un enlace ajeno a dotskills" >&2
  exit 1
}

echo "OK: instala skills actuales y limpia solo enlaces obsoletos de dotskills"