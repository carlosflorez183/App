# Diseño: evaluación docente (encuesta de estudiantes y autoevaluación)

**Estado:** propuesta para revisión. Aún no implementado.
**Decisiones tomadas:**
- Quién genera el proceso: **Talento Humano** (crea y abre la encuesta por periodo).
- Anonimato: **sí**, la respuesta del estudiante no se asocia a su identidad para el docente.

---

## 1. Actores y permisos

| Actor | Configura | Responde | Ve resultados |
|---|---|---|---|
| **Talento Humano** | Todo: proceso, preguntas, escala, apertura y cierre | No | Sí, consolidado institucional |
| **Estudiante** | — | Encuesta de cada curso matriculado (una vez) | No |
| **Docente** | — | Solo su **autoevaluación** | **No** (no ve resultados de ningún tipo) |
| **Coordinador / Director / Decano de programa** | — | No | Sí, **solo los docentes de su programa** (informativo) |

Principios:
- Talento Humano es el único que configura el proceso.
- Los resultados son **informativos**: alimentan indicadores de gestión, no decisiones automáticas sobre contratos.
- El docente no accede a ninguna vista de resultados, ni propios ni de sus cursos.

## 2. Flujo

1. **Crear proceso** (Talento Humano): nombre, periodo (p. ej. 2026-1), fecha de apertura y cierre, y plantilla de preguntas.
2. **Abrir**: el sistema genera automáticamente una respuesta pendiente por cada par *estudiante matriculado × curso × docente titular* del periodo.
3. **Responder**: el estudiante ve en su campus los cursos pendientes de evaluar y responde. El docente ve su autoevaluación pendiente.
4. **Cerrar**: al llegar la fecha o manualmente, no se aceptan más respuestas.
5. **Resultados**: se calculan promedios por pregunta, por docente y por programa. Solo los ven Talento Humano (consolidado) y los coordinadores, directores o decanos de cada programa (únicamente sus docentes).

---

## 3. Modelo de datos propuesto

```
EvaluacionProceso
  id, nombre, periodo, tipo ('estudiante' | 'autoevaluacion'),
  apertura, cierre, estado ('borrador' | 'abierta' | 'cerrada'),
  creadoPor (usuarioId), creadoEn

EvaluacionPregunta
  id, procesoId, orden, texto,
  escala ('1-5' | 'si-no' | 'texto'), obligatoria

EvaluacionAsignacion          -- una fila por (estudiante, curso, docente) en el periodo
  id, procesoId, cursoId, docenteId, estudianteId (nullable en autoevaluación),
  respondidaEn (nullable)
  UNIQUE (procesoId, cursoId, estudianteId)

EvaluacionRespuesta           -- ANÓNIMA: no guarda estudianteId
  id, procesoId, cursoId, docenteId, preguntaId,
  valorNumero (nullable), valorTexto (nullable)
```

**Clave del anonimato:** la tabla de respuestas no tiene `estudianteId`. La tabla de asignaciones sí lo tiene, pero solo sirve para saber *quién ya respondió* (y no repetir), nunca para cruzarse con las respuestas. Las consultas que muestran resultados al docente agregan siempre y no devuelven filas sueltas, y se exige un **mínimo de respuestas** (p. ej. 5) antes de mostrar un promedio, para que un curso con 2 estudiantes no permita adivinar quién respondió qué.

---

## 4. Endpoints propuestos

| Método | Ruta | Rol | Función |
|---|---|---|---|
| POST | `/evaluacion/procesos` | talento_humano | Crear proceso y sus preguntas |
| PATCH | `/evaluacion/procesos/:id` | talento_humano | Editar (solo en borrador) o cambiar estado |
| POST | `/evaluacion/procesos/:id/abrir` | talento_humano | Genera asignaciones y abre |
| GET | `/evaluacion/mis-pendientes` | estudiante, profesor | Lo que debo responder |
| POST | `/evaluacion/asignaciones/:id/responder` | estudiante, profesor | Enviar respuestas (una vez) |
| GET | `/evaluacion/procesos/:id/resultados` | talento_humano (todo), director (solo su programa) | Resultados agregados |

Se elimina `/evaluacion/mis-resultados`: el docente no tiene acceso a resultados.

---

## 5. Reglas clave

- Un estudiante **solo** puede responder cursos en los que está inscrito en el periodo del proceso.
- Una asignación se responde **una sola vez**; no se edita después.
- El docente **no** puede responder la encuesta de sus propios cursos como estudiante, solo su autoevaluación.
- El docente **no** puede ver resultados en ningún endpoint ni pantalla.
- Un director, coordinador o decano solo ve resultados de los docentes de su programa; nunca de otros.
- Un proceso abierto **no** se modifica; para cambiar preguntas hay que cerrarlo y crear otro.
- Antes de mostrar un promedio se exige un mínimo de respuestas (configurable, sugerido 5).

---

## 6. Pantallas

- **Talento Humano → Evaluación docente (nueva pestaña):** lista de procesos, crear/editar plantilla, abrir/cerrar, avance de respuestas (% respondido), resultados por docente.
- **Campus del estudiante:** tarjeta "Evaluar cursos" con los pendientes y el formulario de respuesta.
- **Mi Cátedra del docente:** pestaña "Mi autoevaluación" (solo para responder; sin resultados).
- **Director de programa:** pestaña de resultados de solo lectura, filtrada a su programa.
- **Talento Humano → Indicadores:** consolidado institucional y por programa.

---

## 7. Esfuerzo estimado

| Parte | Horas |
|---|---|
| Modelo de datos y migración | 6 |
| Endpoints y reglas (abrir, responder, anonimato, mínimo de respuestas) | 16 |
| Pantalla de Talento Humano (procesos, plantilla, avance, resultados) | 14 |
| Formulario en campus del estudiante | 8 |
| Autoevaluación y vista del docente | 6 |
| Resultados para director y rectoría | 4 |
| Pruebas de anonimato y permisos | 6 |
| **Total** | **≈ 60 horas** |

Esto se suma a la sección de desarrollo pendiente de la cotización (≈ 424 horas).

---

## 8. Puntos a decidir antes de codificar

1. **Plantilla de preguntas:** la configura Talento Humano. Propongo que parta de un banco inicial de 8–10 preguntas que Talento Humano luego edita.
2. **Mínimo de respuestas** para publicar un promedio: sugerido 5; confirmar con la institución.
3. **Autoevaluación:** ¿es obligatoria y con qué preguntas distintas a la encuesta de estudiantes?
4. **Período de respuesta:** ¿cuántos días abierta la encuesta antes del cierre?
5. ~~Consecuencias~~ **Resuelto:** los resultados son informativos (indicadores de Talento Humano y dirección de programa).
6. **Coordinador de programa:** hoy existe el rol `director`. ¿Se usa ese mismo rol para coordinadores y decanos, o se crean roles separados? Afecta a quién ve qué.
