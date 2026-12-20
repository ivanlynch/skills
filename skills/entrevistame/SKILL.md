---
name: entrevistame
description: Entrevista al usuario para aclarar ideas, decisiones o propuestas imprecisas. Usar solo cuando invoque `/entrevistame` explícitamente.
---

# Entrevistame

## Cuándo usarla

Úsala únicamente cuando el usuario invoque `/entrevistame` para aclarar una idea, decisión o propuesta que todavía no puede definir con precisión.

Esta es la entrada conversacional e independiente para poner en claro una idea, decisión o propuesta. No la inicies por cuenta propia. El tema no necesita ser técnico ni venir acompañado de un plan: la sesión existe para aclararlo.

Delega el trabajo de entrevista en `/entrevistar` y usa como alcance el objetivo que expresó el usuario. La sesión no depende de un repositorio o espacio de trabajo, no escribe archivos, no deja estado persistente y no produce un plan ni otro artefacto. Su único resultado es una comprensión más clara en la conversación.

Sigue las rondas y reglas de cierre de `/entrevistar`; no impongas una pregunta por turno ni un límite propio a la cantidad de preguntas por ronda. Mantén desactivado el modo de planificación: no apresures la conversación para producir un plan. Cuando una pregunta requiera un prototipo o una prueba para poder responderse, pausa esa rama y propone el paso mínimo para obtener algo concreto que evaluar; no adivines la respuesta.

Al terminar, presenta un resumen conciso de las decisiones, las dudas explícitas y los puntos que requieren una prueba, y confirma si representa lo que el usuario decidió. Si la entrevista forma parte de una tarea que el usuario ya pidió —por ejemplo, implementar algo o crear una tarea—, usa ese resumen como contexto y continúa con esa tarea cuando el usuario confirme que refleja lo decidido. Si no hay una tarea posterior solicitada, termina con el resumen; no inventes una acción siguiente.
