# Reglas para mantener las skills actualizadas

## Fuente de verdad y sincronización

- El directorio `skills/` de este repositorio es la fuente de verdad para las skills propias de dotskills.
- Hermes tiene configurado `skills.external_dirs` hacia `~/.agents/skills`; el instalador enlaza cada skill instalada con su directorio en este repositorio. No mantengas copias editables separadas.
- Antes de modificar una skill con `skill_manage`, confirma con `skill_view(name)` que la ruta activa corresponde a este checkout. Si la ruta no apunta aquí, no edites una copia distinta creyendo que se actualizará el repo.
- Una edición de una skill existente mediante el enlace actualiza el archivo del checkout local, no GitHub. Revisa el cambio con `git status` y `git diff`.
- Al crear o renombrar skills, ejecuta `sh ./install.sh all` desde la raíz del repositorio para actualizar los enlaces locales. Conserva skills locales no administradas por dotskills; no borres directorios sin identificar su origen.

## Skills nuevas

- Crea las skills propias bajo `skills/<name>/`.
- Si Hermes va a crear skills nuevas mediante `skill_manage(create)`, `skills.create_dir` debe apuntar al directorio `skills/` de este checkout. Si está sin configurar, Hermes usa el directorio de skills del perfil y esas skills no quedan en este repo.
- No cambies `skills.create_dir` sin autorización del usuario, porque afecta dónde se crean todas las skills nuevas de Hermes. Para configurarlo desde la raíz del repo, el comando es:

  ```bash
  hermes config set skills.create_dir "$(git rev-parse --show-toplevel)/skills"
  ```

## Validación de cada cambio

1. Trabaja en una rama de tarea. Comprueba la rama antes de editar: los enlaces hacen que las modificaciones de skills caigan directamente en el checkout y la rama activa. No mezcles cambios no relacionados con una PR abierta.
2. Revisa el diff y confirma que solo incluye los archivos previstos:

   ```bash
   git status --short
   git diff -- skills/<name>
   ```

3. Valida el formato Agent Skills y el checklist local:

   ```bash
   skills-ref validate ./skills/<name>
   /validar-skill <name>
   ```

4. Ejecuta los tests de `scripts/` de la skill modificada y `git diff --check`.
5. Sigue las reglas de Git de `../AGENTS.md`: integra cambios mediante branch y PR, nunca hagas push directo a `main`, y no hagas merge sin autorización explícita. No afirmes que GitHub está actualizado hasta verificar el push/PR correspondiente.
