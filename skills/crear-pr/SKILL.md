---
name: crear-pr
description: Abre una pull request a partir de los cambios de la branch actual, completando la plantilla de PR del repositorio o, si no hay una, una plantilla por defecto. Usar cuando el usuario pida crear, abrir o preparar una pull request.
compatibility: Requiere un repositorio Git con un remoto y una herramienta para abrir PRs en él, por ejemplo `gh` para GitHub.
---

# Crear PR

Abre una pull request para los cambios de la branch actual, con una descripción que completa exactamente la plantilla del repositorio.

## 1. Reunir el contexto

Antes de escribir nada, averigua:

- la branch actual y la branch de destino (por defecto, la principal del remoto);
- los commits y el diff entre ambas;
- las verificaciones que se corrieron y su resultado real;
- las instrucciones del repositorio sobre PRs: `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` o documentación equivalente.

Si las instrucciones del repositorio describen otro flujo para abrir PRs, síguelo. No inventes datos ni presentes como ejecutada una verificación sin evidencia.

## 2. Elegir la plantilla

Busca la plantilla de PR del repositorio, sin distinguir mayúsculas de minúsculas, en este orden:

1. `.github/pull_request_template.md`;
2. `pull_request_template.md` en la raíz o en `docs/`;
3. los archivos de `.github/PULL_REQUEST_TEMPLATE/`. Si hay más de uno, elige el que corresponda al tipo de cambio y, si no es evidente, pregúntale al usuario.

Si no encuentras ninguna, usa [la plantilla por defecto](assets/pull_request_template.md).

## 3. Completar la plantilla

Completa la plantilla tal como está:

- conserva todas sus secciones, en el mismo orden y con los mismos títulos;
- reemplaza los comentarios y los textos de ejemplo por el contenido real, y quita los que solo explican cómo llenarla;
- marca una casilla (`- [x]`) solo si lo que afirma es cierto para este cambio;
- si una sección no aplica, escribe `No aplica` con el motivo en una frase, en vez de borrarla;
- si una sección pide un dato que no puedes obtener del repositorio, por ejemplo el enlace a un ticket, pídeselo al usuario en vez de inventarlo.

Escribe la descripción en el idioma que usan la plantilla y las PRs recientes del repositorio. Si no hay de dónde inferirlo, pregúntale al usuario.

## 4. Elegir el título

Usa el formato que indiquen las instrucciones del repositorio. Si no indican ninguno, sigue el formato de los títulos de las PRs recientes; si tampoco hay, escribe un título corto que describa el cambio.

## 5. Revisar antes de publicar

Antes de abrir la PR, comprueba que:

- la branch contiene solo cambios del alcance pedido;
- ninguna sección de la plantilla quedó vacía ni con texto de ejemplo;
- la descripción y el diff no exponen secretos, tokens ni credenciales.

Si algo falla, corrígelo o informa el bloqueo antes de abrirla.

## 6. Publicar

Sube la branch y abre la PR con la herramienta disponible, por ejemplo `gh pr create --title "<título>" --body-file <archivo>`. Después confirma que la PR existe e informa el enlace y el título final.
