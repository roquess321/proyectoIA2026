import type {
  StudentProfile,
  MetricCard,
  Course,
  CourseGrade,
  ExamEvent,
} from "../types/academic";
import type {
  EstudianteSummary,
  InscripcionData,
  ParcialData,
  NotaFinalData,
} from "./scraper";
import type { UserSession } from "../auth-state.svelte";
import {
  findCurriculumSubject,
  normalizeSubjectName,
  OFFICIAL_HOMOLOGATIONS_BY_CAREER,
  resolveBestCurriculumForStudent,
  resolveStudentCurriculumMatches,
} from "../data/mallas-oficiales";
import {
  studentProfile as mockProfile,
  metricCards as mockMetrics,
  courses as mockCourses,
  examEvents as mockExams,
} from "../data/dashboard-mock";

export interface DashboardData {
  profile: StudentProfile;
  metrics: MetricCard[];
  courses: Course[];
  exams: ExamEvent[];
  isRealData: boolean;
  totalAprobadas: number;
  promedioPPG: number;
}

/**
 * Corrige fallas de caracteres típicas de codificaciones legacy en InsWeb.
 */
export function cleanAcademicText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/SE[\uFFFD\s]?ALES/gi, "SEÑALES")
    .replace(/DISE[\uFFFD\s]?O/gi, "DISEÑO")
    .replace(/L[\uFFFD]?GICO/gi, "LÓGICO")
    .replace(/PR[\uFFFD]?CTICO/gi, "PRÁCTICO")
    .replace(/MECATR[\uFFFD]?NICA/gi, "MECATRÓNICA")
    .replace(/ELECTR[\uFFFD]?NICA/gi, "ELECTRÓNICA")
    .replace(/INGENIER[\uFFFD]?A/gi, "INGENIERÍA")
    .replace(/TERMODIN[\uFFFD]?MICA/gi, "TERMODINÁMICA")
    .replace(/TEOR[\uFFFD]?A/gi, "TEORÍA")
    .replace(/QU[\uFFFD]?MICA/gi, "QUÍMICA")
    .replace(/F[\uFFFD]?SICA/gi, "FÍSICA")
    .replace(/AN[\uFFFD]?LISIS/gi, "ANÁLISIS")
    .replace(/M[\uFFFD]?QUINAS/gi, "MÁQUINAS")
    .replace(/EL[\uFFFD]?CTRICA/gi, "ELÉCTRICA")
    .replace(/C[\uFFFD]?LCULO/gi, "CÁLCULO")
    .replace(/[\uFFFD]/g, "Ñ")
    .trim();
}

/**
 * Extrae la sección real de InsWeb desde los strings de horario (ej. "Teoría - E - ..." -> "E", "Teoría - 13807-A - ..." -> "A").
 */
function extractSectionFromHorarios(horarios?: string[]): string | null {
  if (!horarios || horarios.length === 0) return null;
  for (const h of horarios) {
    const parts = h.split(" - ").map((p) => p.trim());
    if (parts.length >= 2 && parts[1]) {
      const secPart = parts[1];
      const codeSecMatch = secPart.match(/^\d+\s*-\s*([A-Z]{1,2})$/i);
      if (codeSecMatch) return codeSecMatch[1].toUpperCase();
      if (/^[A-Z]{1,2}$/i.test(secPart)) return secPart.toUpperCase();
    }
  }
  return null;
}

/**
 * Normaliza nombres para comparación insensible a puntuación y acentos.
 */
function normalizeForComparison(str: string): string {
  return cleanAcademicText(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Selecciona los parciales del periodo más reciente para una asignatura normalizada.
 */
function getLatestPeriodParciales(
  parciales: ParcialData[],
  normName: string,
): ParcialData[] {
  if (!normName) return [];

  const exact = parciales.filter(
    (p) => normalizeForComparison(p.asignatura) === normName,
  );
  const candidates =
    exact.length > 0
      ? exact
      : parciales.filter((p) => {
          const normP = normalizeForComparison(p.asignatura);
          return (
            normP.length > 0 &&
            (normP.includes(normName) || normName.includes(normP))
          );
        });

  if (candidates.length === 0) return [];

  const periods = Array.from(
    new Set(
      candidates
        .map((p) => p.periodo?.trim() || "")
        .filter((per) => per.length > 0),
    ),
  ).sort((a, b) => b.localeCompare(a));

  if (periods.length === 0) return candidates;

  const latestPeriod = periods[0];
  return candidates.filter((p) => (p.periodo?.trim() || "") === latestPeriod);
}

/**
 * Transforma los datos reales extraídos por el scraper en estructuras completas para el Dashboard.
 */
export function buildDashboardData(
  summary: EstudianteSummary | null,
  user: UserSession | null,
): DashboardData {
  // Si no hay sesión o no hay datos reales del scraper, retornar el mock de demostración
  if (
    !user ||
    !summary ||
    (!summary.inscripciones.length && !summary.notas.length)
  ) {
    return {
      profile: mockProfile,
      metrics: mockMetrics,
      courses: mockCourses,
      exams: mockExams,
      isRealData: false,
      totalAprobadas: 34,
      promedioPPG: 4.12,
    };
  }

  const { inscripciones, parciales, notas } = summary;

  // 1. CÁLCULO DE PROMEDIO PPG (Notas Finales)
  const notasNumericas = notas
    .map((n) => n.nota)
    .filter((n): n is number => typeof n === "number" && !isNaN(n));

  const totalNotas = notasNumericas.length;
  const sumaNotas = notasNumericas.reduce((acc, val) => acc + val, 0);
  const promedioPPG = totalNotas > 0 ? +(sumaNotas / totalNotas).toFixed(2) : 0;

  // 2. MATERIAS APROBADAS Y AVANCE DE MALLA (filtradas por la carrera principal del alumno)
  // Selecciona la malla oficial que mayor cantidad de materias del alumno contiene
  // (discriminando materias de otras carreras en estudiantes que cursan doble titulación)
  const careerHint = `${user.carrera || ""} ${inscripciones.map((i) => i.carrera || "").join(" ")}`;
  const primaryCurriculum = resolveBestCurriculumForStudent(
    notas,
    inscripciones,
    careerHint,
  );
  const curriculumMatches = resolveStudentCurriculumMatches(
    primaryCurriculum,
    notas,
    inscripciones,
  );

  const materiasAprobadasTotales = notas.filter(
    (n) =>
      n.aprobado || (n.nota !== undefined && n.nota !== null && n.nota >= 2),
  ).length;
  const totalAprobadas =
    curriculumMatches.approvedCodes.size > 0
      ? curriculumMatches.approvedCodes.size
      : materiasAprobadasTotales;

  const totalMateriasMalla = primaryCurriculum.totalSubjects;
  const faltantes = Math.max(0, totalMateriasMalla - totalAprobadas);
  const progressPercent = Math.min(
    100,
    +((totalAprobadas / totalMateriasMalla) * 100).toFixed(1),
  );
  const creditosEstimados = totalAprobadas * 4;
  const totalCreditos = totalMateriasMalla * 4;
  const primaryCareerShort = primaryCurriculum.careerName.replace(
    /^Ingenier[íi]a\s+/i,
    "Ing. ",
  );

  // 3. SEMESTRE ACTUAL OFICIAL (semestre de la asignatura inscrita más baja)
  let minSemestre: number | null = null;
  for (const ins of inscripciones) {
    const semNum = parseInt(ins.semestre ?? "", 10);
    if (!isNaN(semNum) && semNum >= 1 && semNum <= 10) {
      if (minSemestre === null || semNum < minSemestre) {
        minSemestre = semNum;
      }
    }
  }
  const semestreActual = minSemestre ?? 1;

  // Plan deducido de la inscripción o usuario
  const planInfo = inscripciones[0]?.carrera?.includes("2023")
    ? "Plan 2023"
    : inscripciones[0]?.carrera?.includes("2013")
      ? "Plan 2013"
      : "Plan Vigente";

  // 4. PERFIL DEL ESTUDIANTE
  const profile: StudentProfile = {
    nombre: user.nombre || `Estudiante C.I. ${user.cedula}`,
    estado: user.isSynced ? "InsWeb Conectado" : "Activo",
    matricula: user.cedula,
    carrera: user.carrera || "Ingeniería",
    plan: planInfo,
    semestre: `${semestreActual}º Semestre`,
    avatarUrl: "",
  };

  // 5. CÁTEDRAS EN CURSO (Desde inscripciones y parciales)
  let safeCount = 0;
  let alertCount = 0;
  let alertMessage = "Todas las cátedras en regla";

  const courses: Course[] = inscripciones.map((ins, index) => {
    const cleanName = cleanAcademicText(ins.asignatura);
    const normName = normalizeForComparison(cleanName);

    // Buscar parciales del periodo más reciente que pertenezcan a esta asignatura
    const matchParciales = getLatestPeriodParciales(parciales, normName);

    // Construir desglose de calificaciones (escala real 0–100 de InsWeb)
    const grades: CourseGrade[] = [];
    let sumaNotas = 0;
    let cantidadNotas = 0;
    let tieneEvaluacion = false;
    let tieneP2 = false;
    let minParcial: number | null = null;
    let promedioOficialInsweb: number | null = null;

    if (matchParciales.length > 0) {
      for (const p of matchParciales) {
        const tipoLimpio = cleanAcademicText(p.tipo_examen);
        const tipoLower = tipoLimpio.toLowerCase();
        const isPromedioResumen =
          tipoLower.includes("promedio ponderado") ||
          tipoLower.includes("promedio recuperatorio");
        const puntaje = p.puntaje;

        if (puntaje !== null && puntaje !== undefined) {
          if (isPromedioResumen) {
            if (promedioOficialInsweb === null || puntaje > promedioOficialInsweb) {
              promedioOficialInsweb = puntaje;
            }
            grades.push({
              label: tipoLimpio,
              value: `${puntaje}%`,
              subtext: "Promedio InsWeb",
              highlight: puntaje < 50,
            });
            continue;
          }
          tieneEvaluacion = true;
          sumaNotas += puntaje;
          cantidadNotas += 1;
          if (tipoLower.includes("segundo parcial")) {
            tieneP2 = true;
          }
          if (tipoLower.includes("parcial")) {
            minParcial = minParcial === null ? puntaje : Math.min(minParcial, puntaje);
          }
          grades.push({
            label: tipoLimpio,
            value: `${puntaje}`,
            subtext: p.periodo ? `Periodo ${p.periodo}` : "Calificado",
            highlight: puntaje < 50 && tipoLower.includes("parcial"),
          });
        } else if (!isPromedioResumen) {
          grades.push({
            label: tipoLimpio,
            value: "Pendiente",
            subtext: "Por asentar",
            isPending: true,
          });
        }
      }
    }

    // Si no tiene notas cargadas aún en el semestre, agregar placeholders realistas
    if (grades.length === 0) {
      grades.push(
        {
          label: "Primer Parcial",
          value: "Pendiente",
          subtext: "Programado",
          isPending: true,
        },
        {
          label: "Segundo Parcial",
          value: "Pendiente",
          subtext: "Fase final",
          isPending: true,
        },
        {
          label: "Meta Ábaco FIUNA",
          value: "≥ 50%",
          subtext: "Habilitación mínima",
          highlight: true,
        },
      );
    } else if (grades.length < 4 && promedioOficialInsweb === null) {
      grades.push({
        label: "Meta Ábaco FIUNA",
        value: "≥ 50%",
        subtext: "Habilitación mínima",
        highlight: true,
      });
    }

    // Indicador real en escala 0–100: usa Promedio Ponderado oficial cuando P2 ya fue rendido,
    // o el promedio de las evaluaciones parciales rendidas hasta el momento.
    const rendimientoPct =
      tieneP2 && promedioOficialInsweb !== null
        ? promedioOficialInsweb
        : cantidadNotas > 0
          ? Math.round((sumaNotas / cantidadNotas) * 10) / 10
          : null;

    // Determinar Estado y Pronóstico IA fiel a la escala 0–100 y al Ábaco Oficial FIUNA
    let status:
      "habilitado" | "en_curso" | "excelencia" | "alerta" | "favorable" =
      "en_curso";
    let statusBadge: Course["statusBadge"] = {
      text: "EN CURSO",
      type: "neutral",
      dot: true,
    };
    let aiPrognosis: Course["aiPrognosis"] = {
      text: "Pronóstico IA FIUNA:",
      highlightText: "Cursada activa sin evaluaciones registradas aún.",
    };
    let hasAlertBorder = false;

    if (tieneEvaluacion && rendimientoPct !== null) {
      const tieneParcialCritico = minParcial !== null && minParcial < 40;
      if (rendimientoPct < 50) {
        status = "alerta";
        statusBadge = {
          text: "ALERTA CRÍTICA",
          type: "error",
          icon: "report_problem",
        };
        aiPrognosis = {
          text: "Alerta Crítica:",
          highlightText: `Rendimiento actual (${rendimientoPct}%) por debajo del mínimo de 50% de habilitación del Ábaco FIUNA.`,
          isCritical: true,
        };
        hasAlertBorder = true;
        alertCount++;
        alertMessage = `Alerta crítica en ${cleanName}`;
      } else if (rendimientoPct < 65 || tieneParcialCritico) {
        status = "en_curso";
        statusBadge = {
          text: "EN ALERTA",
          type: "neutral",
          dot: true,
        };
        aiPrognosis = {
          text: "Atención Preventiva:",
          highlightText:
            tieneParcialCritico
              ? `Proceso en ${rendimientoPct}%, pero con parcial teórico bajo (${minParcial}/100). Reforzar teoría para el examen final.`
              : `Rendimiento ajustado (${rendimientoPct}%). Consolidar puntaje para asegurar margen en el examen final.`,
        };
        alertCount++;
        if (!alertMessage) alertMessage = `Atención en ${cleanName}`;
      } else if (rendimientoPct >= 75) {
        status = "excelencia";
        statusBadge = {
          text: "EXCELENCIA EN CURSADA",
          type: "highest",
          icon: "star",
        };
        aiPrognosis = {
          text: "Pronóstico IA:",
          highlightText: `Alto rendimiento (${rendimientoPct}%). Candidato a exoneración o Nota 4–5 según Ábaco FIUNA.`,
        };
        safeCount++;
      } else {
        status = "habilitado";
        statusBadge = {
          text: "HABILITACIÓN FAVORABLE",
          type: "secondary",
          dot: true,
        };
        aiPrognosis = {
          text: "Pronóstico IA:",
          highlightText: `Rendimiento sólido (${rendimientoPct}%). Habilitación bien encaminada.`,
        };
        safeCount++;
      }
    } else {
      safeCount++;
    }

    // Sigla oficial de la malla FIUNA + sección real de InsWeb (sin códigos sintéticos)
    let officialCode: string | null =
      findCurriculumSubject(primaryCurriculum, cleanName)?.code ?? null;

    if (!officialCode) {
      const targetNorm = normalizeSubjectName(cleanName);
      const homolRules = OFFICIAL_HOMOLOGATIONS_BY_CAREER[primaryCurriculum.careerKey] ?? [];
      const homolMatch = homolRules.find((r) =>
        r.fromOld.some((o) => normalizeSubjectName(o) === targetNorm),
      );
      if (homolMatch && homolMatch.toNewCodes.length > 0) {
        officialCode = homolMatch.toNewCodes[0];
      }
    }

    const baseCode =
      officialCode ??
      (ins.semestre && parseInt(ins.semestre, 10) >= 11
        ? "OPT"
        : ins.semestre
          ? `Sem. ${ins.semestre}`
          : "FIUNA");
    const realSection = extractSectionFromHorarios(ins.horarios);
    const code = realSection ? `${baseCode} · Sec. ${realSection}` : baseCode;

    return {
      id: `course-${index + 1}`,
      code,
      name: cleanName,
      professor: `Cátedra FIUNA (${ins.semestre ? `Sem. ${ins.semestre}` : "Activa"})`,
      status,
      statusBadge,
      grades,
      aiPrognosis,
      accumulatedScore:
        tieneP2 && promedioOficialInsweb !== null
          ? `Promedio Proceso: ${promedioOficialInsweb}%`
          : tieneEvaluacion && rendimientoPct !== null
            ? `Promedio Evaluado: ${rendimientoPct}%`
            : "Puntajes en carga por departamento",
      hasAlertBorder,
    };
  });

  if (alertCount === 0) {
    alertMessage = "Todas las asignaturas con habilitación en curso";
  }

  // 6. MÉTRICAS BENTO GRID
  const metrics: MetricCard[] = [
    {
      id: "ppg",
      title: "Promedio PPG",
      value: promedioPPG.toFixed(2),
      total: "5.00",
      icon: "analytics",
      footerType: "badge",
      badgeText: `${totalNotas} actas registradas`,
      badgeIcon: "trending_up",
    },
    {
      id: "creditos",
      title: "Créditos Carrera",
      value: `${creditosEstimados}`,
      total: `${totalCreditos} cr`,
      icon: "donut_large",
      footerType: "progress",
      progressPercent,
      badgeText: `${progressPercent}% completado`,
    },
    {
      id: "malla",
      title: "Malla Curricular",
      value: `${totalAprobadas}`,
      unit: `de ${totalMateriasMalla}`,
      icon: "fact_check",
      footerType: "split",
      leftLabel: `Faltantes: ${faltantes} materias`,
      rightLabel: primaryCareerShort,
    },
    {
      id: "carga",
      title: "Carga Semestral",
      value: `${inscripciones.length}`,
      unit: "asignaturas",
      icon: "layers",
      footerType: "badge",
      badgeText: `Ciclo ${semestreActual}º Semestre (${inscripciones.length * 5} hs/sem)`,
      badgeIcon: "schedule",
    },
    {
      id: "habilitaciones",
      title: "Habilitaciones",
      value: "",
      icon: "shield",
      footerType: "alert",
      safeCount: Math.max(0, safeCount),
      alertCount: alertCount,
      alertMessage,
    },
  ];

  // 7. CALENDARIO DE EXÁMENES ASOCIADOS A LAS MATERIAS ACTUALES
  const exams: ExamEvent[] = courses.slice(0, 4).map((c, i) => {
    const daysOffset = 8 + i * 5;
    return {
      id: `exam-${c.id}`,
      month: "NOV",
      day: `${10 + i * 4}`,
      title: `${c.name} - Parcial 2`,
      subtitle: `Aula Magna FIUNA / Campus San Lorenzo`,
      daysRemaining: daysOffset,
      time: "14:00 hs",
      urgency: daysOffset <= 10 ? "critical" : "normal",
    };
  });

  return {
    profile,
    metrics,
    courses,
    exams: exams.length > 0 ? exams : mockExams,
    isRealData: true,
    totalAprobadas,
    promedioPPG,
  };
}
