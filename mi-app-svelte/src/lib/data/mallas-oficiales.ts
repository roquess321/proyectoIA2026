/**
 * Registro oficial de Mallas Curriculares FIUNA (extraídas de data/Mallas oficiales/).
 * Arquitectura extensible por carrera: actualmente incluye Ingeniería Mecatrónica (Malla 2023, 62 asignaturas).
 */

import type { CurriculumCourse, SemesterCurriculumBlock } from "../types/academic-history";
import type { InscripcionData, NotaFinalData } from "../services/scraper";

export interface OfficialCurriculumSubject {
  code: string;
  name: string;
  semester: number;
  cycle: "CB" | "CP";
  /** Códigos de asignaturas correlativas dentro de la misma malla */
  prerequisites: string[];
  /** Regla administrativa especial (ej. "Regular 8vo", "Según reglamento de TFG") */
  ruleNote?: string;
  /** Alias o nombres equivalentes usados en InsWeb / planes anteriores */
  aliases?: string[];
}

export interface OfficialCurriculum {
  careerKey: string;
  careerName: string;
  plan: string;
  keywords: string[];
  totalSubjects: number;
  subjects: OfficialCurriculumSubject[];
}

export function normalizeSubjectName(text: string): string {
  return text
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bI\b/g, "1")
    .replace(/\bII\b/g, "2")
    .replace(/\bIII\b/g, "3")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

const MCT_2023_SUBJECTS: OfficialCurriculumSubject[] = [
  // 1° Semestre — Cursos Básicos
  { code: "MyC", name: "Mecánica y Calor", semester: 1, cycle: "CB", prerequisites: [], aliases: ["FISICA 1", "MECANICA Y CALOR"] },
  { code: "C1", name: "Cálculo 1", semester: 1, cycle: "CB", prerequisites: [], aliases: ["CALCULO 1"] },
  { code: "GeoVect", name: "Geometría Vectorial", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA ANALITICA", "GEOMETRIA VECTORIAL", "GEOMETRIA ANALITICA Y VECTORIAL"] },
  { code: "AM", name: "Álgebra Moderna", semester: 1, cycle: "CB", prerequisites: [], aliases: ["ALGEBRA LINEAL 1", "ALGEBRA MODERNA", "ALGEBRA 1"] },
  { code: "DT", name: "Dibujo Técnico", semester: 1, cycle: "CB", prerequisites: [], aliases: ["DIBUJO TECNICO"] },

  // 2° Semestre — Cursos Básicos
  { code: "OyO", name: "Óptica y Ondas", semester: 2, cycle: "CB", prerequisites: ["MyC", "C1"], aliases: ["FISICA 2", "OPTICA Y ONDAS"] },
  { code: "C2", name: "Cálculo 2", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "C1"], aliases: ["CALCULO 2"] },
  { code: "AL", name: "Álgebra Lineal", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "AM"], aliases: ["ALGEBRA LINEAL 2", "ALGEBRA LINEAL"] },
  { code: "FP", name: "Fundamentos de la Programación", semester: 2, cycle: "CB", prerequisites: ["AM"], aliases: ["COMPUTACION", "FUNDAMENTOS DE LA PROGRAMACION", "FUNDAMENTOS DE PROGRAMACION"] },
  { code: "Quimica", name: "Química General", semester: 2, cycle: "CB", prerequisites: [], aliases: ["QUIMICA GENERAL", "QUIMICA"] },

  // 3° Semestre — Cursos Básicos
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["FISICA 3", "ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES", "CALCULO 4"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL", "CALCULO 3"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD", "PROBABILIDAD Y ESTADISTICA"] },
  { code: "Estatica", name: "Estática", semester: 3, cycle: "CB", prerequisites: ["C2", "MyC"], aliases: ["ESTATICA"] },
  { code: "EDyA", name: "Estructura de Datos y Algoritmos", semester: 3, cycle: "CB", prerequisites: ["FP"], aliases: ["ESTRUCTURA DE DATOS Y ALGORITMOS", "ESTRUCTURA DE DATOS"] },

  // 4° Semestre — Cursos Básicos
  { code: "FdEA", name: "Fundamentos de Electrónica Analógica", semester: 4, cycle: "CB", prerequisites: ["EyM"], aliases: ["FUNDAMENTOS DE ELECTR ANALOGICA", "FUNDAMENTOS DE ELECTRONICA ANALOGICA"] },
  { code: "TC", name: "Teoría de Circuitos", semester: 4, cycle: "CB", prerequisites: ["EyM"], aliases: ["TEORIA DE CIRCUITOS", "CIRCUITOS ELECTRICOS"] },
  { code: "MN", name: "Métodos Numéricos", semester: 4, cycle: "CB", prerequisites: ["ED"], aliases: ["METODOS NUMERICOS", "CALCULO NUMERICO"] },
  { code: "Estadistica", name: "Estadística", semester: 4, cycle: "CB", prerequisites: ["FP", "Proba"], aliases: ["ESTADISTICA"] },
  { code: "Dinamica", name: "Dinámica", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["DINAMICA"] },
  { code: "POO", name: "Programación Orientada a Objetos", semester: 4, cycle: "CB", prerequisites: ["EDyA"], aliases: ["PROGRAMACION ORIENTADA A OBJETOS"] },

  // 5° Semestre — Cursos Profesionales
  { code: "Termo", name: "Termodinámica", semester: 5, cycle: "CP", prerequisites: ["MyC", "ED"], aliases: ["TERMODINAMICA"] },
  { code: "E1", name: "Electrónica 1", semester: 5, cycle: "CP", prerequisites: ["TC", "FdEA"], aliases: ["ELECTRONICA 1"] },
  { code: "DLD", name: "Diseño Lógico y Digital", semester: 5, cycle: "CP", prerequisites: ["TC", "FdEA"], aliases: ["DISEÑO LOGICO DIGITAL", "DISENO LOGICO DIGITAL", "DISEÑO LOGICO Y DIGITAL"] },
  { code: "SyS", name: "Señales y Sistemas", semester: 5, cycle: "CP", prerequisites: ["MN", "Estadistica"], aliases: ["SEÑALES Y SISTEMAS", "SENALES Y SISTEMAS"] },
  { code: "MecSol", name: "Mecánica de Sólidos", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANICA DE SOLIDOS", "MECANICA DE MATERIALES 1"] },
  { code: "Materiales", name: "Materiales", semester: 5, cycle: "CP", prerequisites: ["Quimica"], aliases: ["MATERIALES", "CIENCIA DE LOS MATERIALES"] },
  { code: "DM", name: "Dibujo Mecánico", semester: 5, cycle: "CP", prerequisites: ["DT"], aliases: ["DIBUJO MECANICO"] },

  // 6° Semestre — Cursos Profesionales
  { code: "FenTransp", name: "Fenómenos de Transporte", semester: 6, cycle: "CP", prerequisites: ["Termo"], aliases: ["FENOMENOS DE TRANSPORTE"] },
  { code: "E2", name: "Electrónica 2", semester: 6, cycle: "CP", prerequisites: ["E1"], aliases: ["ELECTRONICA 2"] },
  { code: "ContLog", name: "Controladores Lógicos", semester: 6, cycle: "CP", prerequisites: ["DLD", "E1"], aliases: ["CONTROLADORES LOGICOS"] },
  { code: "PDS", name: "Procesamiento Digital de Señales", semester: 6, cycle: "CP", prerequisites: ["SyS"], aliases: ["PROCESAMIENTO DIGITAL DE SEÑALES", "PROCESAMIENTO DIGITAL DE SENALES"] },
  { code: "ElemMaq", name: "Elementos de Máquinas", semester: 6, cycle: "CP", prerequisites: ["MecSol"], aliases: ["ELEMENTOS DE MAQUINAS"] },
  { code: "PF", name: "Procesos de Fabricación", semester: 6, cycle: "CP", prerequisites: ["Materiales"], aliases: ["PROCESOS DE FABRICACION"] },
  { code: "AyME", name: "Actuadores y Máquinas Eléctricas", semester: 6, cycle: "CP", prerequisites: ["TC"], aliases: ["ACTUADORES Y MAQUINAS ELECTRICAS"] },

  // 7° Semestre — Cursos Profesionales
  { code: "SCA", name: "Sistemas de Control Analógico", semester: 7, cycle: "CP", prerequisites: ["SyS"], aliases: ["SISTEMAS DE CONTROL ANALOGICO"] },
  { code: "RI", name: "Redes Industriales", semester: 7, cycle: "CP", prerequisites: ["ContLog"], aliases: ["REDES INDUSTRIALES", "REDES INSDUTRIALES"] },
  { code: "P1", name: "Proyecto 1", semester: 7, cycle: "CP", prerequisites: ["PDS", "ContLog"], aliases: ["PROYECTO 1"] },
  { code: "R1", name: "Robótica 1", semester: 7, cycle: "CP", prerequisites: ["PDS"], aliases: ["ROBOTICA 1"] },
  { code: "Mecanismo", name: "Mecanismo", semester: 7, cycle: "CP", prerequisites: ["ElemMaq"], aliases: ["MECANISMO", "MECANISMOS"] },
  { code: "Inst", name: "Instrumentación", semester: 7, cycle: "CP", prerequisites: ["ElemMaq"], aliases: ["INSTRUMENTACION"] },
  { code: "IEI", name: "Instalaciones Eléctricas Industriales", semester: 7, cycle: "CP", prerequisites: ["AyME"], aliases: ["INSTALACIONES ELECTRICAS INDUSTRIALES", "INTALACIONES ELECTRICAS INDUSTRIALES"] },

  // 8° Semestre — Cursos Profesionales
  { code: "SCD", name: "Sistemas de Control Digital", semester: 8, cycle: "CP", prerequisites: ["SCA"], aliases: ["SISTEMAS DE CONTROL DIGITAL"] },
  { code: "SHyN", name: "Sistemas Hidráulicos y Neumáticos", semester: 8, cycle: "CP", prerequisites: ["FenTransp"], aliases: ["SIST HIDRAULICOS Y NEUMATICOS", "SISTEMAS HIDRAULICOS Y NEUMATICOS"] },
  { code: "P2", name: "Proyecto 2", semester: 8, cycle: "CP", prerequisites: ["P1"], aliases: ["PROYECTO 2"] },
  { code: "R2", name: "Robótica 2", semester: 8, cycle: "CP", prerequisites: ["R1"], aliases: ["ROBOTICA 2"] },
  { code: "SD", name: "Sistemas Digitales", semester: 8, cycle: "CP", prerequisites: ["DLD"], aliases: ["SISTEMAS DIGITALES"] },
  { code: "OPT1", name: "Optativa 1", semester: 8, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 1"] },
  { code: "FEI", name: "Fundamentos de Electrónica Industrial", semester: 8, cycle: "CP", prerequisites: ["IEI"], aliases: ["FUNDAMENTOS DE ELECTRONICA INDUSTRIAL"] },

  // 9° Semestre — Cursos Profesionales
  { code: "FGP", name: "Formulación y Gestión de Proyectos", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["FORMULACION Y GEST DE PROYECTOS", "FORMULACION Y GESTION DE PROYECTOS"] },
  { code: "IEmp", name: "Introducción al Emprendedurismo", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["INTRODUCCION AL EMPRENDEDURISMO"] },
  { code: "OrgEmp", name: "Organización de Empresas", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["ORGANIZACION DE EMPRESAS"] },
  { code: "Leg", name: "Legislación", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["LEGISLACION"] },
  { code: "TFG1", name: "Proyecto de TFG 1", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento de TFG", aliases: ["PROYECTO DE TFG 1", "TFG 1"] },
  { code: "OPT2", name: "Optativa 2", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 2"] },
  { code: "Pas", name: "Pasantía", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["PASANTIA"] },

  // 10° Semestre — Cursos Profesionales
  { code: "GCMA", name: "Gestión de Calidad y Medio Ambiente", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["GEST DE CALIDAD Y MEDIO AMBIENTE", "GESTION DE CALIDAD Y MEDIO AMBIENTE"] },
  { code: "CyF", name: "Contabilidad y Finanzas", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["CONTABILIDAD Y FINANZAS"] },
  { code: "SegTrab", name: "Seguridad en el Trabajo", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["SEGURIDAD EN EL TRABAJO"] },
  { code: "OPT3", name: "Optativa 3", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 3"] },
  { code: "TFG2", name: "Proyecto de TFG 2", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento de TFG", aliases: ["PROYECTO DE TFG 2", "TFG 2"] },
];

export const OFFICIAL_CURRICULA: ReadonlyArray<OfficialCurriculum> = [
  {
    careerKey: "MCT_2023",
    careerName: "Ingeniería Mecatrónica",
    plan: "Malla 2023",
    keywords: ["MECATRON", "MCT"],
    totalSubjects: MCT_2023_SUBJECTS.length,
    subjects: MCT_2023_SUBJECTS,
  },
];

/**
 * Resuelve la malla oficial correspondiente a la carrera del estudiante (null si aún no se cargó su PDF).
 */
export function resolveOfficialCurriculum(
  careerText?: string | null,
): OfficialCurriculum | null {
  if (!careerText) return null;
  const norm = normalizeSubjectName(careerText);
  for (const cur of OFFICIAL_CURRICULA) {
    if (cur.keywords.some((kw) => norm.includes(kw))) {
      return cur;
    }
  }
  return null;
}

/**
 * Busca una asignatura dentro de la malla oficial comparando nombre normalizado y alias de InsWeb.
 */
export function findCurriculumSubject(
  curriculum: OfficialCurriculum,
  subjectName: string,
): OfficialCurriculumSubject | null {
  const target = normalizeSubjectName(subjectName);
  if (!target) return null;

  for (const subj of curriculum.subjects) {
    if (normalizeSubjectName(subj.name) === target) return subj;
    if (subj.aliases?.some((a) => normalizeSubjectName(a) === target)) return subj;
  }

  for (const subj of curriculum.subjects) {
    const nName = normalizeSubjectName(subj.name);
    if (nName.length >= 6 && (target.includes(nName) || nName.includes(target))) {
      return subj;
    }
    if (
      subj.aliases?.some((a) => {
        const na = normalizeSubjectName(a);
        return na.length >= 6 && (target.includes(na) || na.includes(target));
      })
    ) {
      return subj;
    }
  }

  return null;
}

/**
 * Devuelve las correlativas previas (prerequisites) y las materias que desbloquea (unlocks)
 * según el grafo oficial de la malla curricular.
 */
export function getOfficialPrerequisitesAndUnlocks(
  curriculum: OfficialCurriculum | null,
  subjectName: string,
): {
  subject: OfficialCurriculumSubject | null;
  prerequisites: string[];
  unlocks: string[];
} {
  if (!curriculum) {
    return {
      subject: null,
      prerequisites: ["Plan de Correlativas FIUNA"],
      unlocks: ["Asignaturas de Ciclos Posteriores"],
    };
  }

  const found = findCurriculumSubject(curriculum, subjectName);
  if (!found) {
    return {
      subject: null,
      prerequisites: ["Optativa / Plan de Correlativas FIUNA"],
      unlocks: ["Créditos optativos de carrera"],
    };
  }

  const byCode = new Map(curriculum.subjects.map((s) => [s.code, s]));

  const prerequisites =
    found.prerequisites.length > 0
      ? found.prerequisites.map((code) => {
          const pre = byCode.get(code);
          return pre ? `${pre.code} — ${pre.name}` : code;
        })
      : found.ruleNote
        ? [found.ruleNote]
        : [];

  const unlocks = curriculum.subjects
    .filter((s) => s.prerequisites.includes(found.code))
    .map((s) => `${s.code} — ${s.name}`);

  return {
    subject: found,
    prerequisites,
    unlocks: unlocks.length > 0 ? unlocks : ["Cierre de ciclo / Sin dependientes directas"],
  };
}

/**
 * Construye los 10 bloques semestrales de la malla oficial cruzando las notas finales e inscripciones
 * reales del alumno en InsWeb, determinando automáticamente APROBADA / CURSO / HABILITADA / BLOQUEADA.
 */
export function buildOfficialCurriculumBlocks(
  curriculum: OfficialCurriculum,
  notas: NotaFinalData[],
  inscripciones: InscripcionData[],
): SemesterCurriculumBlock[] {
  const approvedCodes = new Set<string>();
  const approvedGradeByCode = new Map<string, number>();
  const inProgressCodes = new Set<string>();

  for (const nota of notas) {
    const esAprobada = Boolean(nota.aprobado && nota.nota && nota.nota >= 2);
    if (!esAprobada) continue;
    const match = findCurriculumSubject(curriculum, nota.asignatura);
    if (match) {
      approvedCodes.add(match.code);
      if (typeof nota.nota === "number") {
        const prev = approvedGradeByCode.get(match.code) ?? 0;
        approvedGradeByCode.set(match.code, Math.max(prev, nota.nota));
      }
    }
  }

  for (const ins of inscripciones) {
    const match = findCurriculumSubject(curriculum, ins.asignatura);
    if (match && !approvedCodes.has(match.code)) {
      inProgressCodes.add(match.code);
    }
  }

  const byCode = new Map(curriculum.subjects.map((s) => [s.code, s]));
  const maxSem = Math.max(...curriculum.subjects.map((s) => s.semester));
  const blocks: SemesterCurriculumBlock[] = [];

  for (let sem = 1; sem <= maxSem; sem++) {
    const semSubjects = curriculum.subjects.filter((s) => s.semester === sem);
    const cycleLabel = sem <= 4 ? "Cursos Básicos" : "Cursos Profesionales";

    const courses: CurriculumCourse[] = semSubjects.map((subj) => {
      if (approvedCodes.has(subj.code)) {
        const grade = approvedGradeByCode.get(subj.code);
        return {
          code: subj.code,
          name: subj.name,
          status: "APROBADA",
          gradeText: grade ? `Aprobada • Nota ${grade}` : "Aprobada",
          credits: 4,
        };
      }

      if (inProgressCodes.has(subj.code)) {
        return {
          code: subj.code,
          name: subj.name,
          status: "CURSO",
          gradeText: "En curso • Periodo Activo",
          credits: 4,
        };
      }

      const missingPrereqs = subj.prerequisites.filter(
        (preCode) => !approvedCodes.has(preCode),
      );

      if (missingPrereqs.length === 0) {
        return {
          code: subj.code,
          name: subj.name,
          status: "HABILITADA",
          gradeText: subj.ruleNote ? subj.ruleNote : "Habilitada para cursar",
          credits: 4,
        };
      }

      const missingNames = missingPrereqs
        .map((c) => byCode.get(c)?.code ?? c)
        .join(", ");

      return {
        code: subj.code,
        name: subj.name,
        status: "BLOQUEADA",
        gradeText: `Requiere: ${missingNames}`,
        note: `Correlativas pendientes: ${missingNames}`,
        credits: 4,
      };
    });

    blocks.push({
      semesterName: `${sem}° Semestre — ${cycleLabel}`,
      credits: semSubjects.length * 4,
      courses,
    });
  }

  return blocks;
}
