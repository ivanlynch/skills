#!/bin/sh
set -eu

REQUESTED="${1:-all}"
case "$REQUESTED" in
  all|codex|claude|cursor) ;;
  *) echo "Uso: uninstall.sh [all|codex|claude|cursor]" >&2; exit 2 ;;
esac

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" 2>/dev/null && pwd || true)

remove_link() {
  target_path=$1
  if [ -L "$target_path" ]; then
    rm "$target_path"
    echo "Eliminado: $target_path"
  fi
}

remove_shared_skills() {
  target_root=$1
  for skill in "$script_dir"/skills/*; do
    [ -d "$skill" ] || continue
    remove_link "$target_root/$(basename "$skill")"
  done
  for target_path in "$target_root"/*; do
    [ -L "$target_path" ] || continue
    link_target=$(readlink "$target_path")
    case "$link_target" in
      "$script_dir/skills/"*)
        skill_name=${link_target#"$script_dir/skills/"}
        case "$skill_name" in ''|*/*) continue ;; esac
        [ -d "$link_target" ] && continue
        remove_link "$target_path"
        ;;
    esac
  done
}

remove_codex() {
  remove_shared_skills "$HOME/.agents/skills"
}

remove_claude() {
  remove_shared_skills "$HOME/.claude/skills"
}

remove_cursor() {
  remove_shared_skills "$HOME/.agents/skills"
}

case "$REQUESTED" in
  all) remove_codex; remove_claude; remove_cursor ;;
  codex) remove_codex ;;
  claude) remove_claude ;;
  cursor) remove_cursor ;;
esac
