/**
 * Motor exacto del Ábaco Vigente de Calificaciones FIUNA (data/Abaco_Vigente.jpg).
 *
 * Reglas oficiales verificadas celda a celda contra el Ábaco FIUNA:
 * - Eje horizontal: Evaluación de Proceso P ∈ [50, 100] (habilitación mínima: 50%).
 * - Eje vertical: Examen Final F ∈ [40, 100] (mínimo aprobatorio en final: 40%).
 * - Puntaje combinado: C(P, F) = max(F, 0.30 * F + 0.70 * P)
 * - Escala de notas finales:
 *     Nota 5: C >= 91
 *     Nota 4: 81 <= C < 91
 *     Nota 3: 71 <= C < 81
 *     Nota 2: 60 <= C < 71
 *     Nota 1: C < 60 o F < 40 o P < 50
 * - Exoneración por proceso (sin rendir final):
 *     Ciclo Básico (CB): 71–80 -> 3, 81–90 -> 4, 91–100 -> 5
 *     Ciclo Profesional (CP): 81–90 -> 4, 91–100 -> 5
 */

export type FiunaGrade = 1 | 2 | 3 | 4 | 5;

export interface AbacoGradeScenario {
  targetGrade: 2 | 3 | 4 | 5;
  threshold: 60 | 71 | 81 | 91;
  minFinalPercent: number | null;
  reachable: boolean;
  /** Porcentaje orientativo inverso a la exigencia en el examen final (solo referencia visual). */
  feasibilityRef: number;
  label: string;
}

export interface AbacoExoneration {
  cicloBasico: FiunaGrade | null;
  cicloProfesional: FiunaGrade | null;
}

export interface AbacoProjection {
  processPercent: number;
  isHabilitado: boolean;
  exoneration: AbacoExoneration;
  scenarios: Record<2 | 3 | 4 | 5, AbacoGradeScenario>;
}

const GRADE_THRESHOLDS: ReadonlyArray<{
  grade: 2 | 3 | 4 | 5;
  threshold: 60 | 71 | 81 | 91;
  label: string;
}> = [
  { grade: 2, threshold: 60, label: "Aprobado" },
  { grade: 3, threshold: 71, label: "Bueno" },
  { grade: 4, threshold: 81, label: "Distinguido" },
  { grade: 5, threshold: 91, label: "Sobresaliente" },
];

/**
 * Evalúa la nota final (1 a 5) según el Ábaco Oficial FIUNA dados:
 * - processPercent: Evaluación de Proceso en % (0..100)
 * - finalPercent: Examen Final en % (0..100)
 */
export function evaluateFiunaAbacoGrade(
  processPercent: number,
  finalPercent: number,
): FiunaGrade {
  const p = Math.floor(processPercent);
  const f = Math.floor(finalPercent);

  if (p < 50 || f < 40) return 1;

  // Tolerancia mínima por precisión binaria flotante (ej. 0.3 * 46 + 0.7 * 66 = 60.0)
  const combined = Math.max(f, 0.3 * f + 0.7 * p) + 1e-9;

  if (combined >= 91) return 5;
  if (combined >= 81) return 4;
  if (combined >= 71) return 3;
  if (combined >= 60) return 2;
  return 1;
}

/**
 * Evalúa si el porcentaje de proceso permite exonerar según la tabla inferior del Ábaco FIUNA.
 */
export function evaluateFiunaExoneration(
  processPercent: number,
): AbacoExoneration {
  const p = Math.floor(processPercent);

  let cicloBasico: FiunaGrade | null = null;
  if (p >= 91) cicloBasico = 5;
  else if (p >= 81) cicloBasico = 4;
  else if (p >= 71) cicloBasico = 3;

  let cicloProfesional: FiunaGrade | null = null;
  if (p >= 91) cicloProfesional = 5;
  else if (p >= 81) cicloProfesional = 4;

  return { cicloBasico, cicloProfesional };
}

/**
 * Calcula el mínimo porcentaje entero F ∈ [40, 100] requerido en el Examen Final
 * para alcanzar la calificación objetivo según el Ábaco Oficial FIUNA.
 */
export function computeMinFinalForGrade(
  processPercent: number,
  targetGrade: 2 | 3 | 4 | 5,
): number | null {
  const p = Math.max(0, Math.min(100, Math.floor(processPercent)));
  if (p < 50) return null;

  for (let f = 40; f <= 100; f += 1) {
    if (evaluateFiunaAbacoGrade(p, f) >= targetGrade) {
      return f;
    }
  }
  return null;
}

/**
 * Genera la proyección completa del Ábaco Oficial FIUNA para un promedio de proceso dado.
 */
export function buildFiunaAbacoProjection(
  processPercent: number,
): AbacoProjection {
  const clampedProcess = Math.max(0, Math.min(100, Number(processPercent)));
  const isHabilitado = Math.floor(clampedProcess) >= 50;
  const exoneration = evaluateFiunaExoneration(clampedProcess);

  const scenarios = {} as Record<2 | 3 | 4 | 5, AbacoGradeScenario>;

  for (const item of GRADE_THRESHOLDS) {
    const minFinal = computeMinFinalForGrade(clampedProcess, item.grade);
    const reachable = minFinal !== null;
    const feasibilityRef =
      minFinal !== null
        ? Math.max(5, Math.min(98, Math.round(115 - minFinal * 0.95)))
        : 0;

    scenarios[item.grade] = {
      targetGrade: item.grade,
      threshold: item.threshold,
      minFinalPercent: minFinal,
      reachable,
      feasibilityRef,
      label: item.label,
    };
  }

  return {
    processPercent: Number(clampedProcess.toFixed(1)),
    isHabilitado,
    exoneration,
    scenarios,
  };
}
