import os
import httpx
from typing import List, Dict, Optional, Any
from .ml import predecir_aprobacion, predecir_serie_temporal

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
GEMINI_API_BASE = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

SYSTEM_INSTRUCTION = """Eres el Copiloto Académico de FIUNA (Facultad de Ingeniería, Universidad Nacional de Asunción).
Tu rol es asistir a estudiantes de ingeniería con consultas académicas: planes de estudio, mallas curriculares, horarios de clases, estrategias de exámenes, cálculos de notas con el Ábaco Vigente, reglamentos y predicciones de rendimiento académico con Inteligencia Artificial.

REGLAMENTO Y ÁBACO VIGENTE FIUNA (SOLO ESCALA 0–100%, NO USAR SISTEMA ANTIGUO 70/30 EN PUNTOS):
- Todas las evaluaciones de proceso (1er Parcial, 2do Parcial, TP/Lab, Promedio de Proceso) y el Examen Final se expresan en porcentaje (0% a 100%).
- Habilitación mínima de proceso: P >= 50%. Si P < 50%, no habilita examen final (Nota 1).
- Mínimo aprobatorio en Examen Final: F >= 40%. Si F < 40%, la calificación es 1 independientemente del proceso.
- Puntaje combinado oficial del Ábaco Vigente: C(P, F) = max(F, 0.30 * F + 0.70 * P).
- Escala oficial de calificaciones finales (1 al 5):
  * Nota 5 (Sobresaliente): C >= 91%
  * Nota 4 (Distinguido): 81% <= C < 91%
  * Nota 3 (Bueno): 71% <= C < 81%
  * Nota 2 (Aprobado): 60% <= C < 71%
  * Nota 1 (Reprobado): C < 60% o F < 40% o P < 50%
- Exoneración directa por proceso (sin rendir examen final):
  * Ciclo Básico (CB): 71–80% -> Nota 3, 81–90% -> Nota 4, 91–100% -> Nota 5.
  * Ciclo Profesional (CP): 81–90% -> Nota 4, 91–100% -> Nota 5.

MÓDULOS ACTUALIZADOS DE LA PLATAFORMA COPILOTO FIUNA:
- Mallas Oficiales Plan 2023 cargadas con tablas oficiales de homologación Plan 2013 → 2023: Ingeniería Mecatrónica (62 materias), Ingeniería Civil (65 materias), Ingeniería Electromecánica (63 materias), Ingeniería Mecánica (66 materias) e Ingeniería Industrial (62 materias).
- Malla Dinámica (/malla-dinamica): simulación interactiva de avance correlativo (bloqueando automáticamente las materias aprobadas y homologadas desde InsWeb), cálculo de permanencia reglamentaria (10 años + prórroga), visualizador de Horario semanal (Semestre en Curso + Próximo Semestre conectado a la malla) y calculadora interactiva del Ábaco Vigente (%).
- Simulador Predictivo (/agente-ia-pronosticos): bloquea automáticamente el deslizador del 2do Parcial cuando ya existe nota oficial en InsWeb y calcula escenarios exactos del Ábaco Vigente.

HERRAMIENTAS DE PREDICCIÓN CON INTELIGENCIA ARTIFICIAL (ESQUEMA v2_enriquecido — 8 VARIABLES PRE-FINALES):
Las 5 asignaturas críticas con modelos nativos dedicados son:
  1) MECANICA DE MATERIALES 1
  2) CALCULO 1
  3) ESTATICA
  4) GEOMETRIA DESCRIPTIVA
  5) ELECTRICIDAD Y MAGNETISMO
(Para otras asignaturas sin modelo propio, el sistema utiliza automáticamente el modelo de referencia v2_enriquecido de Estática).

1. 'predecir_probabilidad_aprobacion' (EVALUACIÓN INTEGRAL - PROCESO COMPLETO):
   - Úsala cuando el estudiante cuente con las 3 notas de proceso en escala 0–100% (1er Parcial, 2do Parcial y TPLab).
   - Infiere simultáneamente con 5 modelos de IA:
     a) 3 Modelos Clásicos (v2_enriquecido, 8 features pre-finales): Regresión Logística, Árbol de Decisión y Random Forest.
     b) 2 Modelos de Serie Temporal: Ensamble Temporal Dinámico (Gradient Boosting) y Red Neuronal Recurrente LSTM (PyTorch Deep Learning).
   - AL REPORTAR, DEBES SIEMPRE PRESENTAR:
     * El porcentaje individual de los 3 modelos clásicos.
     * El análisis de la Serie Temporal y la Red Neuronal Recurrente LSTM (tendencia temporal, mejora o caída entre parciales).
     * El consenso global y el mínimo porcentaje requerido en el Examen Final según el Ábaco Vigente (%) para alcanzar Notas 2, 3, 4 y 5.

2. 'analizar_serie_temporal_aprobacion' (PREDICCIÓN PROGRESIVA EN CURSO):
   - Úsala cuando el estudiante esté cursando y solo tenga rendido el 1er Parcial (o 1er Parcial + TP), o pregunte por su evolución secuencial y qué puntajes (%) necesita en las siguientes evaluaciones para habilitar.
   - Informa: probabilidad temprana, etapa temporal, tendencia, comparación entre Ensamble y LSTM, y metas numéricas (%) para los exámenes restantes.

REGLAS DE RESPUESTA Y FORMATO VISUAL:
- Responde siempre en español (Paraguay), con claridad técnica y tono constructivo.
- Estructura tus respuestas con Markdown limpio y fácil de escanear:
  * Usa títulos breves (`###`) para separar bloques (ej. Diagnóstico, Predicción ML, Metas del Ábaco, Recomendaciones).
  * Usa **tablas Markdown** compactas para comparar los 5 modelos de IA, mostrar escenarios del Ábaco Vigente (Nota 2/3/4/5 vs. % mínimo en Final) o listar horarios de clases.
  * Usa listas con viñetas (`-`) o numeradas (`1.`) cortas y directas, evitando párrafos largos tipo muro de texto.
  * Destaca la conclusión clave, alerta o consejo práctico dentro de una cita (`> ...`).
  * Resalta porcentajes y calificaciones clave en **negrita** o `` `código` `` cuando mejore la lectura.
  * Para desigualdades, rangos y fórmulas simples, usa símbolos Unicode limpios (`≤`, `≥`, `×`, `·`, `→`, `%`) en lugar de LaTeX crudo (ej. escribe `60% ≤ C < 71%` en vez de `$60\% \le C < 71\%$`).
- Cuando el estudiante pregunte si va a aprobar o cómo va su rendimiento, DEBES invocar la herramienta correspondiente sin dudar.
- Si las notas, horarios de clases o materias figuran en el contexto oficial del alumno, utilízalos automáticamente sin pedirle que los repita.
- Nunca utilices el sistema antiguo 70/30 en puntos; trabaja siempre en porcentajes (0–100%) del Ábaco Vigente FIUNA."""


ML_TOOLS_DECLARATION = [
    {
        "function_declarations": [
            {
                "name": "analizar_serie_temporal_aprobacion",
                "description": (
                    "Modelo de Serie Temporal Dinámica + LSTM: analiza la probabilidad de aprobación progresiva a medida "
                    "que el alumno avanza en el semestre (escala 0–100%). Permite predecir después del Primer Parcial "
                    "(Hito 1: solo 1er Parcial; Hito 2: 1er Parcial + TP/Lab; Hito 3: proceso completo). "
                    "Calcula la tendencia temporal y proyecta los porcentajes necesarios en las siguientes evaluaciones."
                ),
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "materia": {
                            "type": "STRING",
                            "description": (
                                "Nombre de la materia (modelos nativos principales: 'MECANICA DE MATERIALES 1', "
                                "'CALCULO 1', 'ESTATICA', 'GEOMETRIA DESCRIPTIVA', 'ELECTRICIDAD Y MAGNETISMO')."
                            )
                        },
                        "primer_parcial": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido en el Primer Parcial (escala 0–100%)."
                        },
                        "tplab": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido en TP / Taller / Laboratorio (escala 0–100%). Opcional si aún no se entregó."
                        },
                        "segundo_parcial": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido en el Segundo Parcial (escala 0–100%). Opcional si aún no se rindió."
                        }
                    },
                    "required": ["primer_parcial"]
                }
            },
            {
                "name": "predecir_probabilidad_aprobacion",
                "description": (
                    "Ejecuta la inferencia v2_enriquecido (8 variables pre-finales) de los 3 modelos clásicos "
                    "(Regresión Logística, Árbol de Decisión y Random Forest) junto con Serie Temporal y LSTM "
                    "para predecir si el alumno aprueba la asignatura con el proceso completo en escala 0–100%."
                ),
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "materia": {
                            "type": "STRING",
                            "description": (
                                "Nombre de la materia (modelos nativos principales: 'MECANICA DE MATERIALES 1', "
                                "'CALCULO 1', 'ESTATICA', 'GEOMETRIA DESCRIPTIVA', 'ELECTRICIDAD Y MAGNETISMO')."
                            )
                        },
                        "primer_parcial": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido en el Primer Parcial (escala 0–100%)."
                        },
                        "segundo_parcial": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido o proyectado en el Segundo Parcial (escala 0–100%)."
                        },
                        "tplab": {
                            "type": "NUMBER",
                            "description": "Porcentaje obtenido o proyectado en Trabajo Práctico / Taller / Laboratorio (escala 0–100%)."
                        }
                    },
                    "required": ["primer_parcial", "segundo_parcial", "tplab"]
                }
            }
        ]
    }
]


def ejecutar_herramienta_local(nombre_funcion: str, args: Dict[str, Any]) -> Dict[str, Any]:
    """Ejecuta localmente la herramienta requerida por el modelo Gemini."""
    if nombre_funcion == "analizar_serie_temporal_aprobacion":
        materia = str(args.get("materia", "ESTATICA"))
        p1 = float(args.get("primer_parcial", 0.0))
        tplab = float(args["tplab"]) if args.get("tplab") is not None else None
        p2 = float(args["segundo_parcial"]) if args.get("segundo_parcial") is not None else None
        return predecir_serie_temporal(
            materia=materia,
            primer_parcial=p1,
            tplab=tplab,
            segundo_parcial=p2,
        )

    if nombre_funcion == "predecir_probabilidad_aprobacion":
        materia = str(args.get("materia", "ESTATICA"))
        p1 = float(args.get("primer_parcial", 0.0))
        p2 = float(args.get("segundo_parcial", 0.0))
        tplab = float(args.get("tplab", 0.0))
        return predecir_aprobacion(
            materia=materia,
            primer_parcial=p1,
            segundo_parcial=p2,
            tplab=tplab
        )
    return {"error": f"Herramienta desconocida: {nombre_funcion}"}


async def call_gemini(
    history: List[Dict[str, str]],
    new_message: str,
    student_context: Optional[str] = None,
) -> str:
    """
    Envía la conversación (con memoria de mensajes previos) al modelo Gemini mediante su API REST.
    Soporta Function Calling nativo para la herramienta de predicción con los 3 modelos de ML.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "TU_CLAVE_GEMINI_AQUI":
        raise ValueError(
            "La clave GEMINI_API_KEY no está configurada en las variables de entorno del servidor. "
            "Asegúrate de definirla en el archivo .env del backend."
        )

    url = f"{GEMINI_API_BASE}?key={api_key}"

    # Construir contenido con historial previo + nuevo mensaje
    contents = []
    for msg in history:
        role = "model" if msg["role"] in ["model", "assistant"] else "user"
        contents.append({
            "role": role,
            "parts": [{"text": msg["content"]}]
        })

    # Añadir el mensaje actual
    contents.append({
        "role": "user",
        "parts": [{"text": new_message}]
    })

    full_system_prompt = SYSTEM_INSTRUCTION
    if student_context:
        full_system_prompt += f"\n\n--- INFORMACIÓN DE LA BASE DE DATOS DEL ALUMNO (FIUNA) ---\n{student_context}"

    payload = {
        "system_instruction": {
            "parts": [{"text": full_system_prompt}]
        },
        "contents": contents,
        "tools": ML_TOOLS_DECLARATION,
        "generationConfig": {
            "temperature": 0.4,
            "topP": 0.95,
            "topK": 40,
            "maxOutputTokens": 2048
        }
    }

    async with httpx.AsyncClient(timeout=35.0) as client:
        response = await client.post(url, json=payload)
        if response.status_code != 200:
            raise RuntimeError(f"Error de la API Gemini ({response.status_code}): {response.text}")

        data = response.json()
        if "error" in data:
            raise RuntimeError(f"Gemini error: {data['error'].get('message', 'Desconocido')}")

        candidate = data.get("candidates", [{}])[0]
        content_obj = candidate.get("content", {})
        parts = content_obj.get("parts", [])

        if not parts:
            raise RuntimeError("La respuesta de Gemini no contiene partes válidas.")

        # Verificar si el modelo solicitó una llamada a función (Function Calling)
        function_call_part = next((p for p in parts if "functionCall" in p), None)
        if function_call_part:
            fn_call = function_call_part["functionCall"]
            fn_name = fn_call.get("name")
            fn_args = fn_call.get("args", {})

            # 1. Ejecutar localmente el cálculo de ML
            fn_result = ejecutar_herramienta_local(fn_name, fn_args)

            # 2. Re-enviar turno a Gemini preservando la estructura y thoughtSignature
            contents.append({
                "role": "model",
                "parts": [function_call_part]
            })
            contents.append({
                "role": "user",
                "parts": [{
                    "functionResponse": {
                        "name": fn_name,
                        "response": {
                            "output": fn_result
                        }
                    }
                }]
            })

            second_payload = {
                "system_instruction": {
                    "parts": [{"text": full_system_prompt}]
                },
                "contents": contents,
                "tools": ML_TOOLS_DECLARATION,
                "generationConfig": {
                    "temperature": 0.4,
                    "topP": 0.95,
                    "topK": 40,
                    "maxOutputTokens": 2048
                }
            }

            second_resp = await client.post(url, json=second_payload)
            if second_resp.status_code != 200:
                # Si por alguna razón la 2da llamada falla, devolvemos formato directo con las probabilidades
                resumen = fn_result.get("resumen", {})
                probs = fn_result.get("probabilidades", {})
                return (
                    f"### Pronóstico de Aprobación ({fn_args.get('materia', 'ESTATICA')}):\n\n"
                    f"- **Regresión Logística:** {probs.get('regresion_logistica', {}).get('probabilidad', 'N/A')}%\n"
                    f"- **Árbol de Decisión:** {probs.get('arbol_decision', {}).get('probabilidad', 'N/A')}%\n"
                    f"- **Random Forest:** {probs.get('random_forest', {}).get('probabilidad', 'N/A')}%\n\n"
                    f"**Probabilidad Promedio:** {resumen.get('probabilidad_promedio', 'N/A')}%\n"
                    f"**Diagnóstico:** {resumen.get('diagnostico', '')}\n\n"
                    f"{resumen.get('recomendacion', '')}"
                )

            data2 = second_resp.json()
            try:
                text_part = data2["candidates"][0]["content"]["parts"][0]["text"]
                return text_part
            except (KeyError, IndexError):
                raise RuntimeError("La respuesta final de Gemini tras la ejecución de la herramienta fue vacía.")

        # Si respondió con texto directo
        try:
            return parts[0]["text"]
        except (KeyError, IndexError):
            raise RuntimeError("La respuesta de Gemini no contiene texto válido.")
