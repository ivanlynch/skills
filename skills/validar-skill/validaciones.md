# Checklist de validación de skills

Lista estática de puntos que audita `/validar-skill`. Combina requisitos y recomendaciones del estándar Agent Skills con convenciones propias del repositorio; la columna «Origen» los distingue. El estado por skill se guarda en `TMPDIR` mediante `scripts/validar_skill.sh`.

Los puntos marcados «Condicional» solo aplican si existe el campo o directorio correspondiente; si no existe, se marcan `NA`. Los requisitos del estándar se basan en `references/especificacion.md`; las convenciones del repo son adicionales y no deben presentarse como exigencias del estándar.

`skills-ref validate` es el control automático de formato del estándar. `scripts/validar_skill.sh` extrae los IDs de la primera columna: no cambies el formato ni muevas esa columna sin actualizar el script.

| ID | Origen | Descripción |
| --- | --- | --- |
| `dir-nombre-coincide` | Estándar | El nombre del directorio (`skills/<nombre>/`) coincide exactamente con `name` en el frontmatter. |
| `name-longitud` | Estándar | `name` tiene entre 1 y 64 caracteres. Lo verifica `skills-ref validate` para contar caracteres Unicode. |
| `name-charset` | Estándar | `name` contiene solo minúsculas alfanuméricas Unicode y guiones, sin caracteres inválidos. Lo verifica `skills-ref validate`. |
| `name-sin-guion-borde` | Estándar | `name` no empieza ni termina con guion. |
| `name-sin-guion-doble` | Estándar | `name` no tiene guiones consecutivos (`--`). |
| `description-longitud` | Estándar | `description` tiene entre 1 y 1024 caracteres, no vacía. Lo verifica `skills-ref validate`. |
| `description-yaml-segura` | Convención repo | Si `description` contiene `: `, el valor está entre comillas o usa un bloque YAML válido; evita que YAML lo interprete como un mapa anidado. |
| `description-que-y-cuando` | Estándar | `description` describe qué hace el skill y cuándo usarlo. |
| `description-palabras-clave` | Estándar | `description` incluye palabras clave específicas para ayudar a decidir cuándo activarlo. |
| `agent-skills-format` | Estándar | `skills-ref validate` acepta el `SKILL.md`: frontmatter YAML válido, campos permitidos y campos requeridos válidos. |
| `license-formato` (Condicional) | Estándar | Si existe `license`: nombre corto de licencia o referencia a un archivo de licencia incluido. |
| `compatibility-formato` (Condicional) | Estándar | Si existe `compatibility`: tiene entre 1 y 500 caracteres. |
| `compatibility-necesidad-real` (Condicional) | Estándar | Si existe `compatibility`: describe un requisito de entorno real, no agregado preventivamente. |
| `metadata-formato` (Condicional) | Estándar | Si existe `metadata`: es un mapa de claves y valores string. |
| `metadata-claves-unicas` (Condicional) | Estándar | Si existe `metadata`: sus claves son razonablemente únicas, sin choque previsible con otras herramientas. |
| `allowed-tools-formato` (Condicional) | Estándar | Si existe `allowed-tools`: es un string separado por espacios. |
| `cuerpo-idioma-espanol` | Convención repo | El cuerpo (fuera de bloques de código) está en español. |
| `cuerpo-instrucciones-accionables` | Recomendación estándar | El cuerpo da pasos concretos cuando ayudan a usar el skill. |
| `cuerpo-longitud` | Recomendación estándar | El `SKILL.md` principal permanece por debajo de 500 líneas y mueve detalles a referencias cuando conviene. |
| `referencias-rutas-relativas` | Estándar | Toda referencia a otro archivo del skill usa ruta relativa desde la raíz, sin subir niveles (`../`). |
| `referencias-un-nivel` | Estándar | Las referencias no encadenan más de un nivel de profundidad. |
| `scripts-documentados` (Condicional) | Recomendación estándar | Si existe `scripts/`: cada script documenta dependencias y maneja errores con mensajes claros. |
| `scripts-bash-no-python` (Condicional) | Convención repo | Si existe `scripts/`: usa Bash; no Python ni otro runtime que requiera instalar un intérprete aparte. El estándar permite otros lenguajes según la implementación. |
| `scripts-con-test` (Condicional) | Convención repo | Si existe `scripts/`: cada script `<nombre>.sh` tiene un test correspondiente en `scripts/tests/<nombre>.sh`. |
| `scripts-no-duplicados` | Convención repo | Ningún script bundleado duplica uno que ya es propiedad de otro skill del repo. |
| `ubicacion-exclusiva` | Convención repo | El skill vive únicamente en `skills/<nombre>/`, sin copias en otras carpetas del repo. |
| `prefijo-referencias-slash` | Convención repo | Las referencias a otros skills dentro del cuerpo usan `/nombre`. |
| `sin-datos-sensibles` | Convención repo | El skill no contiene secretos (tokens, llaves privadas), emails reales, dominios propios de Atlassian ni términos de la lista local de términos sensibles (`DOTSKILLS_TERMINOS_SENSIBLES` o `~/.config/dotskills/terminos-sensibles.txt`). Los ejemplos usan placeholders como `tu-empresa`, `example` o `PROJ`. |
