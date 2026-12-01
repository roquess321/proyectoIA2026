/**
 * Registro oficial de Mallas Curriculares FIUNA (extraídas de data/Mallas oficiales/).
 * Incluye Mallas Plan 2023: Ingeniería Mecatrónica (62), Ingeniería Civil (65),
 * Ingeniería Electromecánica (63), Ingeniería Mecánica (66) e Ingeniería Industrial (62).
 */

import type { CurriculumCourse, SemesterCurriculumBlock } from "../types/academic-history";
import type { InscripcionData, NotaFinalData } from "../services/scraper";
import {
  OFFICIAL_HOMOLOGATIONS_BY_CAREER,
  PLAN_2013_SIGNATURE_SUBJECTS,
  PLAN_2023_CB_SIGNATURE_SUBJECTS,
  type HomologationRule,
} from "./homologaciones-oficiales";

export { OFFICIAL_HOMOLOGATIONS_BY_CAREER, type HomologationRule };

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
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD"] },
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
  { code: "MecSol", name: "Mecánica de Sólidos", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANICA DE SOLIDOS"] },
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

const CIV_2023_SUBJECTS: OfficialCurriculumSubject[] = [
  // 1° Semestre — Cursos Básicos
  { code: "MyC", name: "Mecánica y Calor", semester: 1, cycle: "CB", prerequisites: [], aliases: ["FISICA 1", "MECANICA Y CALOR"] },
  { code: "C1", name: "Cálculo 1", semester: 1, cycle: "CB", prerequisites: [], aliases: ["CALCULO 1"] },
  { code: "GeoVect", name: "Geometría Vectorial", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA ANALITICA", "GEOMETRIA VECTORIAL"] },
  { code: "AM", name: "Álgebra Moderna", semester: 1, cycle: "CB", prerequisites: [], aliases: ["ALGEBRA LINEAL 1", "ALGEBRA MODERNA"] },
  { code: "Descri", name: "Geometría Descriptiva", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA DESCRIPTIVA"] },
  { code: "DT", name: "Dibujo Técnico", semester: 1, cycle: "CB", prerequisites: [], aliases: ["DIBUJO TECNICO"] },

  // 2° Semestre — Cursos Básicos
  { code: "OyO", name: "Óptica y Ondas", semester: 2, cycle: "CB", prerequisites: ["MyC", "C1"], aliases: ["FISICA 2", "OPTICA Y ONDAS"] },
  { code: "C2", name: "Cálculo 2", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "C1"], aliases: ["CALCULO 2"] },
  { code: "AL", name: "Álgebra Lineal", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "AM"], aliases: ["ALGEBRA LINEAL 2", "ALGEBRA LINEAL"] },
  { code: "FP", name: "Fundamentos de la Programación", semester: 2, cycle: "CB", prerequisites: ["AM"], aliases: ["COMPUTACION", "FUNDAMENTOS DE LA PROGRAMACION"] },
  { code: "Quimica", name: "Química General", semester: 2, cycle: "CB", prerequisites: [], aliases: ["QUIMICA GENERAL", "QUIMICA"] },

  // 3° Semestre — Cursos Básicos
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD"] },
  { code: "Estatica", name: "Estática", semester: 3, cycle: "CB", prerequisites: ["AL", "MyC"], aliases: ["ESTATICA"] },
  { code: "MOC1", name: "Materiales de Obras Civiles 1", semester: 3, cycle: "CB", prerequisites: ["DT", "Quimica"], aliases: ["MATERIALES DE OBRAS CIVILES 1"] },
  { code: "GeologiaA", name: "Geología Aplicada", semester: 3, cycle: "CB", prerequisites: ["Quimica"], aliases: ["GEOLOGIA APLICADA", "GEOLOGIA"] },

  // 4° Semestre — Cursos Básicos
  { code: "Dinamica", name: "Dinámica", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["DINAMICA"] },
  { code: "MN", name: "Métodos Numéricos", semester: 4, cycle: "CB", prerequisites: ["FP", "ED"], aliases: ["METODOS NUMERICOS", "CALCULO NUMERICO"] },
  { code: "Estadistica", name: "Estadística", semester: 4, cycle: "CB", prerequisites: ["FP", "Proba"], aliases: ["ESTADISTICA"] },
  { code: "MM", name: "Mecánica de Materiales", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["MECANICA DE MATERIALES", "MECANICA DE MATERIALES 1"] },
  { code: "AE1", name: "Análisis Estructural 1", semester: 4, cycle: "CB", prerequisites: ["FP", "Estatica"], aliases: ["ANALISIS ESTRUCTURAL 1"] },
  { code: "IntroHidr", name: "Introducción a la Hidráulica", semester: 4, cycle: "CB", prerequisites: ["OyO", "ED"], aliases: ["INTRODUCCION A LA HIDRAULICA"] },

  // 5° Semestre — Cursos Profesionales
  { code: "HCF", name: "Hidráulica de Conductos Forzados", semester: 5, cycle: "CP", prerequisites: ["IntroHidr", "MN"], aliases: ["HIDRAULICA DE CONDUC FORZADOS", "HIDRAULICA DE CONDUCTOS FORZADOS"] },
  { code: "Geotecnia", name: "Geotecnia", semester: 5, cycle: "CP", prerequisites: ["MM", "GeologiaA"], aliases: ["GEOTECNIA"] },
  { code: "Topo", name: "Topografía y Geodesia", semester: 5, cycle: "CP", prerequisites: ["DT", "Estadistica"], aliases: ["TOPOGRAFIA Y GEODESIA", "TOPOGRAFIA"] },
  { code: "MM2", name: "Mecánica de Materiales 2", semester: 5, cycle: "CP", prerequisites: ["MM", "AE1"], aliases: ["MECANICA DE MATERIALES 2"] },
  { code: "AE2", name: "Análisis Estructural 2", semester: 5, cycle: "CP", prerequisites: ["MM", "AE1"], aliases: ["ANALISIS ESTRUCTURAL 2"] },
  { code: "MOC2", name: "Materiales de Obras Civiles 2", semester: 5, cycle: "CP", prerequisites: ["MOC1", "Estadistica"], aliases: ["MATERIALES DE OBRAS CIVILES 2"] },

  // 6° Semestre — Cursos Profesionales
  { code: "HCanales", name: "Hidráulica de Canales", semester: 6, cycle: "CP", prerequisites: ["HCF"], aliases: ["HIDRAULICA DE CANALES"] },
  { code: "GeotecApl", name: "Geotecnia Aplicada", semester: 6, cycle: "CP", prerequisites: ["IntroHidr", "Geotecnia"], aliases: ["GEOTECNIA APLICADA"] },
  { code: "TH", name: "Tecnología del Hormigón", semester: 6, cycle: "CP", prerequisites: ["AE1", "MOC2"], aliases: ["TECNOLOGIA DEL HORMIGON"] },
  { code: "Constru1", name: "Construcciones 1", semester: 6, cycle: "CP", prerequisites: ["Descri", "MOC2"], aliases: ["CONSTRUCCIONES 1", "CONTRUCCIONES 1"] },
  { code: "AE3", name: "Análisis Estructural 3", semester: 6, cycle: "CP", prerequisites: ["MM2", "AE2"], aliases: ["ANALISIS ESTRUCTURAL 3"] },
  { code: "EMM", name: "Estructuras de Madera y Metal", semester: 6, cycle: "CP", prerequisites: ["MM", "MOC1"], aliases: ["ESTRUCTURAS DE MADERA Y METAL"] },
  { code: "ContFin", name: "Contabilidad y Finanzas", semester: 6, cycle: "CP", prerequisites: [], ruleNote: "Regular 6to", aliases: ["CONTABILIDAD Y FINANZAS"] },

  // 7° Semestre — Cursos Profesionales
  { code: "Hidrologia", name: "Hidrología", semester: 7, cycle: "CP", prerequisites: ["Topo", "HCanales"], aliases: ["HIDROLOGIA"] },
  { code: "VC1", name: "Vías de Comunicación 1", semester: 7, cycle: "CP", prerequisites: ["Topo", "GeotecApl"], aliases: ["VIAS DE COMUNICACION 1"] },
  { code: "HA1", name: "Hormigón Armado 1", semester: 7, cycle: "CP", prerequisites: ["TH", "AE3"], aliases: ["HORMIGON ARMADO 1"] },
  { code: "Constru2", name: "Construcciones 2", semester: 7, cycle: "CP", prerequisites: ["Constru1", "EMM"], aliases: ["CONSTRUCCIONES 2", "CONTRUCCIONES 2"] },
  { code: "IE", name: "Instalaciones Eléctricas", semester: 7, cycle: "CP", prerequisites: ["Constru1", "EyM"], aliases: ["INSTALACIONES ELECTRICAS"] },
  { code: "SanAmb", name: "Saneamiento Ambiental", semester: 7, cycle: "CP", prerequisites: ["Quimica", "HCanales"], aliases: ["SANEAMIENTO AMBIENTAL"] },
  { code: "Legislacion", name: "Legislación", semester: 7, cycle: "CP", prerequisites: ["ContFin"], aliases: ["LEGISLACION"] },

  // 8° Semestre — Cursos Profesionales
  { code: "OHidraulicas", name: "Obras Hidráulicas", semester: 8, cycle: "CP", prerequisites: ["Hidrologia"], aliases: ["OBRAS HIDRAULICAS"] },
  { code: "VC2", name: "Vías de Comunicación 2", semester: 8, cycle: "CP", prerequisites: ["VC1"], aliases: ["VIAS DE COMUNICACION 2"] },
  { code: "HA2", name: "Hormigón Armado 2", semester: 8, cycle: "CP", prerequisites: ["HA1", "GeotecApl"], aliases: ["HORMIGON ARMADO 2"] },
  { code: "IHPCI", name: "Inst. Hidrosanitaria y PCI", semester: 8, cycle: "CP", prerequisites: ["Constru2", "HCanales"], aliases: ["INS HIDROSANITARIA Y PCI", "INSTALACION HIDROSANITARIA Y PCI"] },
  { code: "InfSan", name: "Infraestructura Sanitaria", semester: 8, cycle: "CP", prerequisites: ["SanAmb"], aliases: ["INFRAESTRUCTURA SANITARIA"] },
  { code: "OEmp", name: "Organización de Empresas", semester: 8, cycle: "CP", prerequisites: ["ContFin"], aliases: ["ORGANIZACION DE EMPRESAS"] },
  { code: "SegTrabajo", name: "Seguridad en el Trabajo", semester: 8, cycle: "CP", prerequisites: ["Legislacion"], aliases: ["SEGURIDAD EN EL TRABAJO"] },

  // 9° Semestre — Cursos Profesionales
  { code: "HFluvial", name: "Hidráulica Fluvial", semester: 9, cycle: "CP", prerequisites: ["OHidraulicas"], aliases: ["HIDRAULICA FLUVIAL"] },
  { code: "VC3", name: "Vías de Comunicación 3", semester: 9, cycle: "CP", prerequisites: ["VC2"], aliases: ["VIAS DE COMUNICACION 3"] },
  { code: "Constru3", name: "Construcciones 3", semester: 9, cycle: "CP", prerequisites: ["HA2", "IHPCI"], aliases: ["CONSTRUCCIONES 3", "CONTRUCCIONES 3"] },
  { code: "OPT1", name: "Optativa 1", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 1"] },
  { code: "OPT2", name: "Optativa 2", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 2"] },
  { code: "GCMA", name: "Gestión de Calidad y Medio Ambiente", semester: 9, cycle: "CP", prerequisites: ["OEmp", "SegTrabajo"], aliases: ["GESTION DE CALIDAD Y MEDIO AMBIENTE"] },
  { code: "TFG", name: "Proyecto TFG", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 9no", aliases: ["PROYECTO TFG", "TFG"] },

  // 10° Semestre — Cursos Profesionales
  { code: "Puentes", name: "Puentes", semester: 10, cycle: "CP", prerequisites: ["HFluvial", "HA2"], aliases: ["PUENTES"] },
  { code: "PlanTrans", name: "Planeamiento de Tránsito y Transporte", semester: 10, cycle: "CP", prerequisites: ["VC3"], aliases: ["PLANEAMIENTO DE TRANS Y TRANSPORTE", "PLANEAMINETO DE TRANS Y TRANSPORTE"] },
  { code: "PCO", name: "Programación y Control de Obras", semester: 10, cycle: "CP", prerequisites: ["VC3", "Constru3"], aliases: ["PROGRAMACION Y CONTROL DE OBRAS"] },
  { code: "OPT3", name: "Optativa 3", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 3"] },
  { code: "OPT4", name: "Optativa 4", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 4"] },
  { code: "OPT5", name: "Optativa 5", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 8vo", aliases: ["OPTATIVA 5"] },
  { code: "FEP", name: "Formulación y Evaluación de Proyectos", semester: 10, cycle: "CP", prerequisites: ["OEmp"], aliases: ["FORMULACION Y EVALUACION DE PROYECTOS"] },
];

const EMCA_2023_SUBJECTS: OfficialCurriculumSubject[] = [
  // 1° Semestre — Cursos Básicos
  { code: "MyC", name: "Mecánica y Calor", semester: 1, cycle: "CB", prerequisites: [], aliases: ["FISICA 1", "MECANICA Y CALOR"] },
  { code: "C1", name: "Cálculo 1", semester: 1, cycle: "CB", prerequisites: [], aliases: ["CALCULO 1"] },
  { code: "GeoVect", name: "Geometría Vectorial", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA ANALITICA", "GEOMETRIA VECTORIAL"] },
  { code: "AM", name: "Álgebra Moderna", semester: 1, cycle: "CB", prerequisites: [], aliases: ["ALGEBRA LINEAL 1", "ALGEBRA MODERNA"] },
  { code: "Descri", name: "Geometría Descriptiva", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA DESCRIPTIVA"] },
  { code: "DT", name: "Dibujo Técnico", semester: 1, cycle: "CB", prerequisites: [], aliases: ["DIBUJO TECNICO"] },

  // 2° Semestre — Cursos Básicos
  { code: "OyO", name: "Óptica y Ondas", semester: 2, cycle: "CB", prerequisites: ["MyC", "C1"], aliases: ["FISICA 2", "OPTICA Y ONDAS"] },
  { code: "C2", name: "Cálculo 2", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "C1"], aliases: ["CALCULO 2"] },
  { code: "AL", name: "Álgebra Lineal", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "AM"], aliases: ["ALGEBRA LINEAL 2", "ALGEBRA LINEAL"] },
  { code: "FP", name: "Fundamentos de la Programación", semester: 2, cycle: "CB", prerequisites: ["AM"], aliases: ["COMPUTACION", "FUNDAMENTOS DE LA PROGRAMACION"] },
  { code: "Quimica", name: "Química General", semester: 2, cycle: "CB", prerequisites: [], aliases: ["QUIMICA GENERAL", "QUIMICA"] },

  // 3° Semestre — Cursos Básicos
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD"] },
  { code: "Estatica", name: "Estática", semester: 3, cycle: "CB", prerequisites: ["AL", "MyC"], aliases: ["ESTATICA"] },
  { code: "CTM", name: "Ciencia y Tecnología de los Materiales", semester: 3, cycle: "CB", prerequisites: ["Quimica"], aliases: ["CIENCIA Y TECNOLOGIA DE LOS MATERIALES"] },

  // 4° Semestre — Cursos Básicos
  { code: "Dinamica", name: "Dinámica", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["DINAMICA"] },
  { code: "MN", name: "Métodos Numéricos", semester: 4, cycle: "CB", prerequisites: ["FP", "ED"], aliases: ["METODOS NUMERICOS", "CALCULO NUMERICO"] },
  { code: "CalcAv", name: "Cálculo Avanzado", semester: 4, cycle: "CB", prerequisites: ["ED"], aliases: ["CALCULO AVANZADO", "CALCULO 5"] },
  { code: "MM", name: "Mecánica de Materiales", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["MECANICA DE MATERIALES", "MECANICA DE MATERIALES 1"] },
  { code: "Estadistica", name: "Estadística", semester: 4, cycle: "CB", prerequisites: ["FP", "Proba"], aliases: ["ESTADISTICA"] },

  // 5° Semestre — Cursos Profesionales
  { code: "Termo", name: "Termodinámica", semester: 5, cycle: "CP", prerequisites: ["MN", "MyC"], aliases: ["TERMODINAMICA"] },
  { code: "Inst", name: "Medición e Instrumentación", semester: 5, cycle: "CP", prerequisites: ["EyM"], aliases: ["MEDICION E INSTRUMENTACION", "MEDICIONES E INSTRUMENTACION"] },
  { code: "CE1", name: "Circuitos Eléctricos 1", semester: 5, cycle: "CP", prerequisites: ["EyM", "CalcAv"], aliases: ["CIRCUITOS ELECTRICOS 1", "CIRCUITOS ELECTRICOS"] },
  { code: "ResMat", name: "Resistencia de Materiales", semester: 5, cycle: "CP", prerequisites: ["MM", "Dinamica"], aliases: ["RESISTENCIA DE MATERIALES"] },
  { code: "MecFluidos", name: "Mecánica de Fluidos", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANICA DE FLUIDOS"] },
  { code: "MatIng", name: "Materiales de Ingeniería", semester: 5, cycle: "CP", prerequisites: ["CTM"], aliases: ["MATERIALES DE INGENIERIA"] },

  // 6° Semestre — Cursos Profesionales
  { code: "TransfCalor", name: "Transferencia de Calor", semester: 6, cycle: "CP", prerequisites: ["Termo"], aliases: ["TRANSFERENCIA DE CALOR"] },
  { code: "ME1", name: "Máquinas Eléctricas 1", semester: 6, cycle: "CP", prerequisites: ["Inst"], aliases: ["MAQUINAS ELECTRICAS 1"] },
  { code: "CE2", name: "Circuitos Eléctricos 2", semester: 6, cycle: "CP", prerequisites: ["CE1"], aliases: ["CIRCUITOS ELECTRICOS 2"] },
  { code: "ElemMaq", name: "Elementos de Máquinas", semester: 6, cycle: "CP", prerequisites: ["ResMat"], aliases: ["ELEMENTOS DE MAQUINAS"] },
  { code: "EBI", name: "Electrónica Básica Industrial", semester: 6, cycle: "CP", prerequisites: ["CE1"], aliases: ["ELECTRONICA BASICA INDUSTRIAL"] },
  { code: "TecMec", name: "Tecnología Mecánica", semester: 6, cycle: "CP", prerequisites: ["MatIng"], aliases: ["TECNOLOGIA MECANICA"] },

  // 7° Semestre — Cursos Profesionales
  { code: "MT1", name: "Máquinas Térmicas 1", semester: 7, cycle: "CP", prerequisites: ["TransfCalor"], aliases: ["MAQUINAS TERMICAS 1", "MAQUINAS TERMICAS I"] },
  { code: "ME2", name: "Máquinas Eléctricas 2", semester: 7, cycle: "CP", prerequisites: ["ME1"], aliases: ["MAQUINAS ELECTRICAS 2"] },
  { code: "DEE", name: "Distribución de Energía Eléctrica", semester: 7, cycle: "CP", prerequisites: ["ME1"], aliases: ["DISTRIBUCION DE ENERGIA ELECTRICA"] },
  { code: "MaqFlujo", name: "Máquinas de Flujo", semester: 7, cycle: "CP", prerequisites: ["MecFluidos"], aliases: ["MAQUINAS DE FLUJO", "MAQUINAS HIDRAULICAS"] },
  { code: "SCA", name: "Sistemas de Control Automático", semester: 7, cycle: "CP", prerequisites: ["EBI", "CalcAv"], aliases: ["SISTEMAS DE CONTROL AUTOMATICO", "SIST DE CONTROL AUTOMATICO"] },
  { code: "InstInd", name: "Instalaciones Industriales", semester: 7, cycle: "CP", prerequisites: ["TecMec"], aliases: ["INSTALACIONES INDUSTRIALES"] },
  { code: "ContFin", name: "Contabilidad y Finanzas", semester: 7, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo", aliases: ["CONTABILIDAD Y FINANZAS"] },

  // 8° Semestre — Cursos Profesionales
  { code: "MT2", name: "Máquinas Térmicas 2", semester: 8, cycle: "CP", prerequisites: ["MT1"], aliases: ["MAQUINAS TERMICAS 2"] },
  { code: "CentrElec", name: "Centrales Eléctricas", semester: 8, cycle: "CP", prerequisites: ["ME2"], aliases: ["CENTRALES ELECTRICAS"] },
  { code: "InstElec", name: "Instalaciones Eléctricas", semester: 8, cycle: "CP", prerequisites: ["ME1"], aliases: ["INSTALACIONES ELECTRICAS"] },
  { code: "SubElec", name: "Subestaciones Eléctricas", semester: 8, cycle: "CP", prerequisites: ["ME1"], aliases: ["SUBESTACIONES ELECTRICAS"] },
  { code: "ACI", name: "Automatización y Control Industrial", semester: 8, cycle: "CP", prerequisites: ["SCA"], aliases: ["AUTOMATIZACION Y CONTROL INDUSTRIAL"] },
  { code: "Legislacion", name: "Legislación", semester: 8, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo", aliases: ["LEGISLACION"] },
  { code: "TEE", name: "Transmisión de Energía Eléctrica", semester: 8, cycle: "CP", prerequisites: ["DEE"], aliases: ["TRANSMISION DE ENERGIA ELECTRICA"] },

  // 9° Semestre — Cursos Profesionales
  { code: "RefClim", name: "Refrigeración y Climatización", semester: 9, cycle: "CP", prerequisites: ["MT1"], aliases: ["REFRIGERACION Y CLIMATIZACION", "AIRE ACONDICIONADO Y REFRIGERACION"] },
  { code: "TEA", name: "Tecnología de Energías Alternativas", semester: 9, cycle: "CP", prerequisites: ["MT1", "CentrElec"], aliases: ["TECNOLOGIA DE ENERG ALTERNATIVAS", "TECNOLOGIA DE ENERGIAS ALTERNATIVAS"] },
  { code: "VibMec", name: "Vibraciones Mecánicas", semester: 9, cycle: "CP", prerequisites: ["ElemMaq"], aliases: ["VIBRACIONES MECANICAS", "DINAMICA DE MAQUINAS Y VIBRACIONES"] },
  { code: "OPT1", name: "Optativa 1", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 1"] },
  { code: "OPT2", name: "Optativa 2", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 2"] },
  { code: "PTFG", name: "Proyecto TFG", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 9no", aliases: ["PROYECTO TFG"] },
  { code: "OrgEmp", name: "Organización de Empresas", semester: 9, cycle: "CP", prerequisites: ["ContFin"], aliases: ["ORGANIZACION DE EMPRESAS"] },
  { code: "Pasantia", name: "Pasantía", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["PASANTIA"] },

  // 10° Semestre — Cursos Profesionales
  { code: "OPT3", name: "Optativa 3", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 3"] },
  { code: "OPT4", name: "Optativa 4", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 4"] },
  { code: "OPT5", name: "Optativa 5", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 5"] },
  { code: "SegTrabajo", name: "Seguridad en el Trabajo", semester: 10, cycle: "CP", prerequisites: ["Legislacion"], aliases: ["SEGURIDAD EN EL TRABAJO"] },
  { code: "GCMA", name: "Gestión de Calidad y Medio Ambiente", semester: 10, cycle: "CP", prerequisites: ["Legislacion"], aliases: ["GEST DE CALIDAD Y MEDIO AMBIENTE", "GESTION DE CALIDAD Y MEDIO AMBIENTE"] },
  { code: "TFG", name: "TFG", semester: 10, cycle: "CP", prerequisites: ["PTFG"], aliases: ["TFG", "TRABAJO FINAL DE GRADO"] },
  { code: "FGP", name: "Formulación y Gestión de Proyectos", semester: 10, cycle: "CP", prerequisites: ["OrgEmp"], aliases: ["FORMULACION Y GESTION DE PROYECTOS"] },
];

const MEC_2023_SUBJECTS: OfficialCurriculumSubject[] = [
  // 1° Semestre — Cursos Básicos (6)
  { code: "MyC", name: "Mecánica y Calor", semester: 1, cycle: "CB", prerequisites: [], aliases: ["FISICA 1", "MECANICA Y CALOR"] },
  { code: "C1", name: "Cálculo 1", semester: 1, cycle: "CB", prerequisites: [], aliases: ["CALCULO 1"] },
  { code: "GeoVect", name: "Geometría Vectorial", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA ANALITICA", "GEOMETRIA VECTORIAL", "GEOMETRIA ANALITICA Y VECTORIAL"] },
  { code: "AM", name: "Álgebra Moderna", semester: 1, cycle: "CB", prerequisites: [], aliases: ["ALGEBRA LINEAL 1", "ALGEBRA MODERNA", "ALGEBRA 1"] },
  { code: "GD", name: "Geometría Descriptiva", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA DESCRIPTIVA"] },
  { code: "DT", name: "Dibujo Técnico", semester: 1, cycle: "CB", prerequisites: [], aliases: ["DIBUJO TECNICO"] },

  // 2° Semestre — Cursos Básicos (5)
  { code: "OyO", name: "Óptica y Ondas", semester: 2, cycle: "CB", prerequisites: ["MyC", "C1"], aliases: ["FISICA 2", "OPTICA Y ONDAS"] },
  { code: "C2", name: "Cálculo 2", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "C1"], aliases: ["CALCULO 2"] },
  { code: "AL", name: "Álgebra Lineal", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "AM"], aliases: ["ALGEBRA LINEAL 2", "ALGEBRA LINEAL"] },
  { code: "FP", name: "Fundamentos de la Programación", semester: 2, cycle: "CB", prerequisites: ["AM"], aliases: ["COMPUTACION", "FUNDAMENTOS DE LA PROGRAMACION", "FUNDAMENTOS DE PROGRAMACION"] },
  { code: "Quimica", name: "Química General", semester: 2, cycle: "CB", prerequisites: [], aliases: ["QUIMICA GENERAL", "QUIMICA"] },

  // 3° Semestre — Cursos Básicos (6)
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD"] },
  { code: "Estatica", name: "Estática", semester: 3, cycle: "CB", prerequisites: ["AL", "MyC"], aliases: ["ESTATICA"] },
  { code: "CTM", name: "Ciencia y Tecnología de los Materiales", semester: 3, cycle: "CB", prerequisites: ["Quimica"], aliases: ["CIENCIA Y TECNOLOGIA DE LOS MATERIALES", "CIENCIAS Y TECNOLOGIA DE LOS MATERIALES"] },

  // 4° Semestre — Cursos Básicos (5)
  { code: "Dinamica", name: "Dinámica", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["DINAMICA"] },
  { code: "MN", name: "Métodos Numéricos", semester: 4, cycle: "CB", prerequisites: ["FP", "ED"], aliases: ["METODOS NUMERICOS", "CALCULO NUMERICO"] },
  { code: "CA", name: "Cálculo Avanzado", semester: 4, cycle: "CB", prerequisites: ["ED"], aliases: ["CALCULO AVANZADO"] },
  { code: "MM", name: "Mecánica de Materiales", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["MECANICA DE MATERIALES", "MECANICA DE MATERIALES 1"] },
  { code: "Estadistica", name: "Estadística", semester: 4, cycle: "CB", prerequisites: ["FP", "Proba"], aliases: ["ESTADISTICA"] },

  // 5° Semestre — Cursos Profesionales (6)
  { code: "Electro", name: "Electrotecnia", semester: 5, cycle: "CP", prerequisites: ["EyM"], aliases: ["ELECTROTECNIA"] },
  { code: "Termo", name: "Termodinámica", semester: 5, cycle: "CP", prerequisites: ["MN", "MyC"], aliases: ["TERMODINAMICA"] },
  { code: "Mecanismo", name: "Mecanismo", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANISMO", "MECANISMOS"] },
  { code: "RM", name: "Resistencia de Materiales", semester: 5, cycle: "CP", prerequisites: ["MM", "Dinamica"], aliases: ["RESISTENCIA DE MATERIALES"] },
  { code: "MecFlu", name: "Mecánica de Fluidos", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANICA DE FLUIDOS"] },
  { code: "MI1", name: "Materiales de Ingeniería 1", semester: 5, cycle: "CP", prerequisites: ["CTM"], aliases: ["MATERIALES DE INGENIERIA 1"] },

  // 6° Semestre — Cursos Profesionales (7)
  { code: "EBI", name: "Electrónica Básica Industrial", semester: 6, cycle: "CP", prerequisites: ["Electro"], aliases: ["ELECTRONICA BASICA INDUSTRIAL"] },
  { code: "LM1", name: "Laboratorio Mecánico 1", semester: 6, cycle: "CP", prerequisites: ["Electro", "Termo"], aliases: ["LABORATORIO MECANICO 1"] },
  { code: "TC", name: "Transferencia de Calor", semester: 6, cycle: "CP", prerequisites: ["Termo"], aliases: ["TRANSFERENCIA DE CALOR"] },
  { code: "EMaq", name: "Elementos de Máquinas", semester: 6, cycle: "CP", prerequisites: ["RM"], aliases: ["ELEMENTOS DE MAQUINAS"] },
  { code: "PF1", name: "Procesos de Fabricación 1", semester: 6, cycle: "CP", prerequisites: ["MI1"], aliases: ["PROCESOS DE FABRICACION 1"] },
  { code: "MI2", name: "Materiales de Ingeniería 2", semester: 6, cycle: "CP", prerequisites: ["MI1"], aliases: ["MATERIALES DE INGENIERIA 2"] },
  { code: "Metrol", name: "Metrología", semester: 6, cycle: "CP", prerequisites: ["MI1"], aliases: ["METROLOGIA"] },

  // 7° Semestre — Cursos Profesionales (7)
  { code: "SCA", name: "Sist. de Control Automático", semester: 7, cycle: "CP", prerequisites: ["EBI", "CA"], aliases: ["SISTEMAS DE CONTROL AUTOMATICO", "SIST DE CONTROL AUTOMATICO", "CONTROL AUTOMATICO"] },
  { code: "LM2", name: "Laboratorio Mecánico 2", semester: 7, cycle: "CP", prerequisites: ["LM1"], aliases: ["LABORATORIO MECANICO 2"] },
  { code: "MT1", name: "Máquinas Térmicas 1", semester: 7, cycle: "CP", prerequisites: ["TC"], aliases: ["MAQUINAS TERMICAS 1"] },
  { code: "VM", name: "Vibraciones Mecánicas", semester: 7, cycle: "CP", prerequisites: ["EMaq", "CA"], aliases: ["VIBRACIONES MECANICAS"] },
  { code: "PF2", name: "Procesos de Fabricación 2", semester: 7, cycle: "CP", prerequisites: ["PF1", "MI2"], aliases: ["PROCESOS DE FABRICACION 2"] },
  { code: "MaqFlu", name: "Máquinas de Flujo", semester: 7, cycle: "CP", prerequisites: ["MecFlu"], aliases: ["MAQUINAS DE FLUJO"] },
  { code: "CyF", name: "Contabilidad y Finanzas", semester: 7, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo", aliases: ["CONTABILIDAD Y FINANZAS"] },

  // 8° Semestre — Cursos Profesionales (8)
  { code: "IEI", name: "Instalaciones Eléctricas Industriales", semester: 8, cycle: "CP", prerequisites: ["EBI"], aliases: ["INSTALACIONES ELECTRICAS INDUSTRIALES", "INTALACIONES ELECTRICAS INDUSTR"] },
  { code: "IO", name: "Investigación Operativa", semester: 8, cycle: "CP", prerequisites: ["MN", "Estadistica"], aliases: ["INVESTIGACION OPERATIVA"] },
  { code: "MT2", name: "Máquinas Térmicas 2", semester: 8, cycle: "CP", prerequisites: ["MT1"], aliases: ["MAQUINAS TERMICAS 2"] },
  { code: "IMI", name: "Instalaciones Mecánicas Industriales", semester: 8, cycle: "CP", prerequisites: ["VM"], aliases: ["INSTALACIONES MECANICAS INDUSTRIALES", "INTRALACIONES MECANICAS INDUST"] },
  { code: "PS", name: "Plásticos Sustentables", semester: 8, cycle: "CP", prerequisites: ["PF2"], aliases: ["PLASTICOS SUSTENTABLES"] },
  { code: "SHyN", name: "Sist. Hidráulicos y Neumáticos", semester: 8, cycle: "CP", prerequisites: ["MaqFlu"], aliases: ["SISTEMAS HIDRAULICOS Y NEUMATICOS", "SIST HIDRAULICOS Y NEUMATICOS"] },
  { code: "Leg", name: "Legislación", semester: 8, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo", aliases: ["LEGISLACION"] },
  { code: "DM", name: "Dibujo Mecánico", semester: 8, cycle: "CP", prerequisites: ["Mecanismo", "DT", "Metrol"], aliases: ["DIBUJO MECANICO"] },

  // 9° Semestre — Cursos Profesionales (8)
  { code: "LM3", name: "Laboratorio Mecánico 3", semester: 9, cycle: "CP", prerequisites: ["LM2"], aliases: ["LABORATORIO MECANICO 3"] },
  { code: "TEA", name: "Tecn. de Energías Alternativas", semester: 9, cycle: "CP", prerequisites: ["MT1", "IEI"], aliases: ["TECNOLOGIA DE ENERGIAS ALTERNATIVAS", "TECN DE ENERGIAS ALTERNATIVAS", "ENERGIAS ALTERNATIVAS"] },
  { code: "RyC", name: "Refrigeración y Climatización", semester: 9, cycle: "CP", prerequisites: ["MT1", "IEI"], aliases: ["REFRIGERACION Y CLIMATIZACION"] },
  { code: "Auto", name: "Automotores", semester: 9, cycle: "CP", prerequisites: ["MT2"], aliases: ["AUTOMOTORES"] },
  { code: "MantMec", name: "Mantenimiento Mecánico", semester: 9, cycle: "CP", prerequisites: ["IMI", "VM"], aliases: ["MANTENIMIENTO MECANICO"] },
  { code: "PTFG", name: "Proyecto TFG", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 9no", aliases: ["PROYECTO TFG", "PROYECTO DE TFG"] },
  { code: "Pas", name: "Pasantía", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según reglamento", aliases: ["PASANTIA"] },
  { code: "OrgEmp", name: "Organización de Empresas", semester: 9, cycle: "CP", prerequisites: ["CyF"], aliases: ["ORGANIZACION DE EMPRESAS"] },

  // 10° Semestre — Cursos Profesionales (8)
  { code: "OPT1", name: "Optativa 1", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 1"] },
  { code: "OPT2", name: "Optativa 2", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 2"] },
  { code: "OPT3", name: "Optativa 3", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 3"] },
  { code: "OPT4", name: "Optativa 4", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Regular 7mo, según Asig.", aliases: ["OPTATIVA 4"] },
  { code: "TFG", name: "TFG", semester: 10, cycle: "CP", prerequisites: ["PTFG"], aliases: ["TFG", "TRABAJO FINAL DE GRADO"] },
  { code: "SegTrab", name: "Seguridad en el Trabajo", semester: 10, cycle: "CP", prerequisites: ["Leg"], aliases: ["SEGURIDAD EN EL TRABAJO"] },
  { code: "GCMA", name: "Gestión de Calidad y Medio Ambiente", semester: 10, cycle: "CP", prerequisites: ["Leg"], aliases: ["GEST DE CALIDAD Y MEDIO AMBIENTE", "GESTION DE CALIDAD Y MEDIO AMBIENTE"] },
  { code: "FEP", name: "Formulación y Evaluación de Proyectos", semester: 10, cycle: "CP", prerequisites: ["OrgEmp"], aliases: ["FORMULACION Y EVALUACION DE PROYECTOS", "FORMULACION Y GESTION DE PROYECTOS"] },
];

const IND_2023_SUBJECTS: OfficialCurriculumSubject[] = [
  // 1° Semestre — Cursos Básicos (6)
  { code: "MyC", name: "Mecánica y Calor", semester: 1, cycle: "CB", prerequisites: [], aliases: ["FISICA 1", "MECANICA Y CALOR"] },
  { code: "C1", name: "Cálculo 1", semester: 1, cycle: "CB", prerequisites: [], aliases: ["CALCULO 1"] },
  { code: "GeoVect", name: "Geometría Vectorial", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA ANALITICA", "GEOMETRIA VECTORIAL", "GEOMETRIA ANALITICA Y VECTORIAL"] },
  { code: "AM", name: "Álgebra Moderna", semester: 1, cycle: "CB", prerequisites: [], aliases: ["ALGEBRA LINEAL 1", "ALGEBRA MODERNA", "ALGEBRA 1"] },
  { code: "GD", name: "Geometría Descriptiva", semester: 1, cycle: "CB", prerequisites: [], aliases: ["GEOMETRIA DESCRIPTIVA"] },
  { code: "DT", name: "Dibujo Técnico", semester: 1, cycle: "CB", prerequisites: [], aliases: ["DIBUJO TECNICO"] },

  // 2° Semestre — Cursos Básicos (5)
  { code: "OyO", name: "Óptica y Ondas", semester: 2, cycle: "CB", prerequisites: ["MyC", "C1"], aliases: ["FISICA 2", "OPTICA Y ONDAS"] },
  { code: "C2", name: "Cálculo 2", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "C1"], aliases: ["CALCULO 2"] },
  { code: "AL", name: "Álgebra Lineal", semester: 2, cycle: "CB", prerequisites: ["GeoVect", "AM"], aliases: ["ALGEBRA LINEAL 2", "ALGEBRA LINEAL"] },
  { code: "FP", name: "Fundamentos de la Programación", semester: 2, cycle: "CB", prerequisites: ["AM"], aliases: ["COMPUTACION", "FUNDAMENTOS DE LA PROGRAMACION", "FUNDAMENTOS DE PROGRAMACION"] },
  { code: "Quimica", name: "Química General", semester: 2, cycle: "CB", prerequisites: [], aliases: ["QUIMICA GENERAL", "QUIMICA"] },

  // 3° Semestre — Cursos Básicos (6)
  { code: "EyM", name: "Electricidad y Magnetismo", semester: 3, cycle: "CB", prerequisites: ["OyO", "C2"], aliases: ["ELECTRICIDAD Y MAGNETISMO"] },
  { code: "ED", name: "Ecuaciones Diferenciales", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ECUACIONES DIFERENCIALES"] },
  { code: "AV", name: "Análisis Vectorial", semester: 3, cycle: "CB", prerequisites: ["AL", "C2"], aliases: ["ANALISIS VECTORIAL"] },
  { code: "Proba", name: "Probabilidad", semester: 3, cycle: "CB", prerequisites: ["C2"], aliases: ["PROBABILIDAD"] },
  { code: "Estatica", name: "Estática", semester: 3, cycle: "CB", prerequisites: ["AL", "MyC"], aliases: ["ESTATICA"] },
  { code: "CTM", name: "Ciencia y Tecnología de los Materiales", semester: 3, cycle: "CB", prerequisites: ["Quimica"], aliases: ["CIENCIA Y TECNOLOGIA DE LOS MATERIALES", "CIENCIA Y TECNOLOGIA DE MATERIALES", "CIENCIAS Y TECNOLOGIA DE LOS MATERIALES"] },

  // 4° Semestre — Cursos Básicos (5)
  { code: "Dinamica", name: "Dinámica", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["DINAMICA"] },
  { code: "MN", name: "Métodos Numéricos", semester: 4, cycle: "CB", prerequisites: ["FP", "ED"], aliases: ["METODOS NUMERICOS", "CALCULO NUMERICO"] },
  { code: "Estadistica", name: "Estadística", semester: 4, cycle: "CB", prerequisites: ["FP", "Proba"], aliases: ["ESTADISTICA"] },
  { code: "MM", name: "Mecánica de Materiales", semester: 4, cycle: "CB", prerequisites: ["ED", "Estatica"], aliases: ["MECANICA DE MATERIALES", "MECANICA DE MATERIALES 1"] },
  { code: "IO1", name: "Investigación de Operaciones 1", semester: 4, cycle: "CB", prerequisites: ["Proba"], aliases: ["INVESTIGACION DE OPERACIONES 1"] },

  // 5° Semestre — Cursos Profesionales (7)
  { code: "Termo", name: "Termodinámica", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["TERMODINAMICA"] },
  { code: "Electro", name: "Electrotecnia", semester: 5, cycle: "CP", prerequisites: ["EyM"], aliases: ["ELECTROTECNIA"] },
  { code: "MF", name: "Mecánica de Fluidos", semester: 5, cycle: "CP", prerequisites: ["Dinamica"], aliases: ["MECANICA DE FLUIDOS"] },
  { code: "TM", name: "Tecnología Mecánica", semester: 5, cycle: "CP", prerequisites: ["MM"], aliases: ["TECNOLOGIA MECANICA"] },
  { code: "IO2", name: "Investigación de Operaciones 2", semester: 5, cycle: "CP", prerequisites: ["IO1", "MN"], aliases: ["INVESTIGACION DE OPERACIONES 2"] },
  { code: "DSM", name: "Diseño de Sistemas de Manufactura", semester: 5, cycle: "CP", prerequisites: ["IO1"], aliases: ["DISENO DE SISTEMAS DE MANUFACTURA", "DISENO DE SIST DE MANUFACTURA"] },
  { code: "Econ", name: "Economía", semester: 5, cycle: "CP", prerequisites: ["Estadistica"], aliases: ["ECONOMIA"] },

  // 6° Semestre — Cursos Profesionales (7)
  { code: "Termotec", name: "Termotecnia", semester: 6, cycle: "CP", prerequisites: ["MF", "Termo"], aliases: ["TERMOTECNIA"] },
  { code: "DII1", name: "Diseño de Instalaciones Industriales 1", semester: 6, cycle: "CP", prerequisites: ["TM", "Electro"], aliases: ["DISENO DE INST INDUSTRIALES 1", "DISENO DE INSTALACIONES INDUSTRIALES 1", "DISENO DE INSTALACIONES PARA INDUSTRIAS 1"] },
  { code: "ContFin", name: "Contabilidad Financiera", semester: 6, cycle: "CP", prerequisites: ["Estadistica"], aliases: ["CONTABILIDAD FINANCIERA"] },
  { code: "Leg", name: "Legislación", semester: 6, cycle: "CP", prerequisites: [], ruleNote: "Regular 5to", aliases: ["LEGISLACION"] },
  { code: "IO3", name: "Investigación de Operaciones 3", semester: 6, cycle: "CP", prerequisites: ["IO2"], aliases: ["INVESTIGACION DE OPERACIONES 3"] },
  { code: "SGC", name: "Sistemas de Gestión de Calidad", semester: 6, cycle: "CP", prerequisites: ["DSM"], aliases: ["SIST DE GESTION DE CALIDAD", "SISTEMAS DE GESTION DE CALIDAD", "SISTEMA DE GESTION DE LA CALIDAD"] },
  { code: "GestEmp", name: "Gestión Empresarial", semester: 6, cycle: "CP", prerequisites: ["Econ"], aliases: ["GESTION EMPRESARIAL"] },

  // 7° Semestre — Cursos Profesionales (7)
  { code: "OI", name: "Operaciones Industriales", semester: 7, cycle: "CP", prerequisites: ["Termotec"], aliases: ["OPERACIONES INDUSTRIALES"] },
  { code: "DII2", name: "Diseño de Instalaciones Industriales 2", semester: 7, cycle: "CP", prerequisites: ["DII1"], aliases: ["DISENO DE INST INDUSTRIALES 2", "DISENO DE INSTALACIONES INDUSTRIALES 2", "DISENO DE INSTALACIONES PARA INDUSTRIAS 2"] },
  { code: "CostInd", name: "Costos Industriales", semester: 7, cycle: "CP", prerequisites: ["ContFin"], aliases: ["COSTOS INDUSTRIALES"] },
  { code: "SegTrab", name: "Seguridad en el Trabajo e Higiene Industrial", semester: 7, cycle: "CP", prerequisites: ["Leg"], aliases: ["SEGURIDAD EN EL TRAB Y HIGIENE IND", "SEGURIDAD EN EL TRABAJO E HIGIENE INDUSTRIAL", "SEGURIDAD EN EL TRABAJO E HIGIENE INDUSTRIA"] },
  { code: "IAI", name: "Informática Aplicada a la Industria", semester: 7, cycle: "CP", prerequisites: ["IO3"], aliases: ["INFORMATICA APLIC A LA INDUSTRIA", "INFORMATICA APLICADA A LA INDUSTRIA"] },
  { code: "PCP", name: "Planificación y Control de Producción", semester: 7, cycle: "CP", prerequisites: ["SGC"], aliases: ["PLANIFICACION Y CONTROL DE PROD", "PLANIFICACION Y CONTROL DE PRODUCCION", "PLANIFICACION Y CONTROL DE LA PRODUCCION"] },
  { code: "Comerc", name: "Comercialización", semester: 7, cycle: "CP", prerequisites: ["GestEmp"], aliases: ["COMERCIALIZACION"] },

  // 8° Semestre — Cursos Profesionales (6)
  { code: "PI", name: "Procesos Industriales", semester: 8, cycle: "CP", prerequisites: ["OI"], aliases: ["PROCESOS INDUSTRIALES"] },
  { code: "LCS", name: "Logística y Cadena de Suministros", semester: 8, cycle: "CP", prerequisites: ["Comerc"], aliases: ["LOGIST Y CADENA DE SUMINISTROS", "LOGISTICA Y CADENA DE SUMINISTROS", "LOGISTICA Y CADENA DE SUMINISTRO"] },
  { code: "IngEco", name: "Ingeniería Económica", semester: 8, cycle: "CP", prerequisites: ["CostInd"], aliases: ["INGENIERIA ECONOMICA"] },
  { code: "GAyDS", name: "Gestión Ambiental y Desarrollo Sostenible", semester: 8, cycle: "CP", prerequisites: ["SegTrab"], aliases: ["GESTION AMBIENTAL Y DESARROLLO SOST", "GESTION AMBIENTAL Y DESARROLLO SOSTENIBLE"] },
  { code: "TecInf", name: "Tecnología de la Información", semester: 8, cycle: "CP", prerequisites: ["IAI"], aliases: ["TECNOLOGIA DE LA INFORMACION"] },
  { code: "GPyS", name: "Gestión de la Producción y los Servicios", semester: 8, cycle: "CP", prerequisites: ["PCP"], aliases: ["GESTION DE LA PRODUCCION Y LOS SERVICIOS"] },

  // 9° Semestre — Cursos Profesionales (7)
  { code: "IyA", name: "Instrumentación y Automatización", semester: 9, cycle: "CP", prerequisites: ["PI"], aliases: ["INSTRUMENTACION Y AUTOMATIZACION"] },
  { code: "PyDE", name: "Planificación y Dirección Estratégica", semester: 9, cycle: "CP", prerequisites: ["LCS"], aliases: ["PLANIF Y DIRECCION ESTRATEGICA", "PLANIFICACION Y DIRECCION ESTRATEGICA"] },
  { code: "EyEP", name: "Elaboración y Evaluación de Proyectos", semester: 9, cycle: "CP", prerequisites: ["IngEco", "GAyDS"], aliases: ["ELAB Y EVALUACION DE PROYECTOS", "ELABORACION Y EVALUACION DE PROYECTOS"] },
  { code: "OPT1", name: "Optativa 1", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Según Asignatura", aliases: ["OPTATIVA 1"] },
  { code: "ADTD", name: "Análisis de Datos en Toma de Decisión", semester: 9, cycle: "CP", prerequisites: ["TecInf"], aliases: ["ANALISIS DE DAT EN TOMA DE DECISION", "ANALISIS DE DATOS EN TOMA DE DECISION"] },
  { code: "GTH", name: "Gestión del Talento Humano", semester: 9, cycle: "CP", prerequisites: ["GPyS"], aliases: ["GESTION DEL TALENTO HUMANO"] },
  { code: "PTFG", name: "Proyecto TFG", semester: 9, cycle: "CP", prerequisites: [], ruleNote: "Regular 9no", aliases: ["PROYECTO TFG", "PROYECTO DE TFG"] },

  // 10° Semestre — Cursos Profesionales (6)
  { code: "SSP", name: "Simulación de Sistemas Productivos", semester: 10, cycle: "CP", prerequisites: ["ADTD"], aliases: ["SIMULACRO DE SIST PRODUCTIVOS", "SIMULACION DE SISTEMAS PRODUCTIVOS", "SIMULACION DE SIST PRODUCTIVOS"] },
  { code: "GIyE", name: "Gestión de la Innovación y Emprendedurismo", semester: 10, cycle: "CP", prerequisites: ["PyDE"], aliases: ["GESTION DE LA INNOV Y EMPRENDEDURISMO", "GESTION DE LA INNOVACION Y EMPRENDEDURISMO"] },
  { code: "GestProy", name: "Gestión de Proyectos", semester: 10, cycle: "CP", prerequisites: ["EyEP"], aliases: ["GESTION DE PROYECTOS"] },
  { code: "OPT2", name: "Optativa 2", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según Asignatura", aliases: ["OPTATIVA 2"] },
  { code: "OPT3", name: "Optativa 3", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según Asignatura", aliases: ["OPTATIVA 3"] },
  { code: "OPT4", name: "Optativa 4", semester: 10, cycle: "CP", prerequisites: [], ruleNote: "Según Asignatura", aliases: ["OPTATIVA 4"] },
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
  {
    careerKey: "CIV_2023",
    careerName: "Ingeniería Civil",
    plan: "Malla 2023",
    keywords: ["CIVIL", "CIV"],
    totalSubjects: CIV_2023_SUBJECTS.length,
    subjects: CIV_2023_SUBJECTS,
  },
  {
    careerKey: "EMCA_2023",
    careerName: "Ingeniería Electromecánica",
    plan: "Malla 2023",
    keywords: ["ELECTROMEC", "EMCA", "ELM"],
    totalSubjects: EMCA_2023_SUBJECTS.length,
    subjects: EMCA_2023_SUBJECTS,
  },
  {
    careerKey: "MEC_2023",
    careerName: "Ingeniería Mecánica",
    plan: "Malla 2023",
    keywords: ["INGENIERIA MECANICA", "MECANICA", "MEC"],
    totalSubjects: MEC_2023_SUBJECTS.length,
    subjects: MEC_2023_SUBJECTS,
  },
  {
    careerKey: "IND_2023",
    careerName: "Ingeniería Industrial",
    plan: "Malla 2023",
    keywords: ["INDUSTRIAL", "IND"],
    totalSubjects: IND_2023_SUBJECTS.length,
    subjects: IND_2023_SUBJECTS,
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

export interface StudentCurriculumMatchResult {
  approvedCodes: Set<string>;
  approvedGradeByCode: Record<string, number>;
  /** Mapa code -> descripción de la(s) materia(s) de Plan 2013 que homologaron esta materia Plan 2023 */
  homologatedByCode: Record<string, string>;
  inProgressCodes: Set<string>;
  isPlan2013: boolean;
}

const HOMOLOG_STOPWORDS = new Set(["DE", "DEL", "LA", "LAS", "EL", "LOS", "Y", "E", "EN", "A", "AL", "PARA"]);

function normalizeForHomologation(text: string): string {
  const tokens = normalizeSubjectName(text)
    .split(" ")
    .filter((tok) => tok && !HOMOLOG_STOPWORDS.has(tok))
    .map((tok) => (tok.length > 4 && tok.endsWith("S") ? tok.slice(0, -1) : tok));
  return tokens.join(" ");
}

function extractActaYear(fecha?: string | null): number | null {
  if (!fecha) return null;
  const m = fecha.match(/(20\d{2})/);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Determina si el estudiante proviene del Plan 2013 a partir de sus asignaturas
 * (presencia de materias exclusivas de Plan 2013 o actas anteriores a 2023).
 */
export function isPlan2013Student(
  notas: NotaFinalData[] = [],
  inscripciones: InscripcionData[] = [],
): boolean {
  const oldSig = new Set(PLAN_2013_SIGNATURE_SUBJECTS.map((s) => normalizeSubjectName(s)));
  const newCbSig = new Set(PLAN_2023_CB_SIGNATURE_SUBJECTS.map((s) => normalizeSubjectName(s)));

  const matchedOld = new Set<string>();
  const matchedNewCb = new Set<string>();
  let hasPre2023Acta = false;

  for (const n of notas) {
    const norm = normalizeSubjectName(n.asignatura || "");
    if (oldSig.has(norm)) matchedOld.add(norm);
    if (newCbSig.has(norm)) matchedNewCb.add(norm);
    const yr = extractActaYear(n.fecha);
    if (yr !== null && yr <= 2022) hasPre2023Acta = true;
  }

  for (const ins of inscripciones) {
    const norm = normalizeSubjectName(ins.asignatura || "");
    if (oldSig.has(norm)) matchedOld.add(norm);
    if (newCbSig.has(norm)) matchedNewCb.add(norm);
  }

  if (matchedOld.size >= 2 && matchedOld.size >= matchedNewCb.size) return true;
  if (hasPre2023Acta && matchedNewCb.size === 0) return true;
  return false;
}

/**
 * Cruza las notas finales e inscripciones reales de InsWeb con la malla oficial Plan 2023,
 * aplicando tanto coincidencias directas como las tablas oficiales de homologación Plan 2013 → 2023
 * (1 → 1, 1 → N y N → 1).
 */
export function resolveStudentCurriculumMatches(
  curriculum: OfficialCurriculum,
  notas: NotaFinalData[] = [],
  inscripciones: InscripcionData[] = [],
): StudentCurriculumMatchResult {
  const approvedCodes = new Set<string>();
  const directApprovedCodes = new Set<string>();
  const approvedGradeByCode: Record<string, number> = {};
  const homologatedByCode: Record<string, string> = {};
  const inProgressCodes = new Set<string>();

  const isPlan2013 = isPlan2013Student(notas, inscripciones);
  const rules = OFFICIAL_HOMOLOGATIONS_BY_CAREER[curriculum.careerKey] ?? [];
  const validCodes = new Set(curriculum.subjects.map((s) => s.code));

  // Códigos que en Plan 2013 requieren N → 1 (ej. Proyecto 1 + Proyecto 2 → P1)
  // para evitar que una sola materia de Plan 2013 con igual nombre apruebe por match directo.
  const multiOldGuardByCode = new Map<string, Set<string>>();
  if (isPlan2013) {
    for (const rule of rules) {
      if (rule.fromOld.length > 1) {
        const oldKeys = rule.fromOld.map((o) => normalizeForHomologation(o));
        for (const code of rule.toNewCodes) {
          const existing = multiOldGuardByCode.get(code) ?? new Set<string>();
          for (const k of oldKeys) existing.add(k);
          multiOldGuardByCode.set(code, existing);
        }
      }
    }
  }

  interface ApprovedRecord {
    rawName: string;
    grade: number;
    minYear: number | null;
  }

  const approvedByExact = new Map<string, ApprovedRecord>();
  const approvedByFlex = new Map<string, ApprovedRecord>();

  for (const nota of notas) {
    const esAprobada = Boolean(nota.aprobado && typeof nota.nota === "number" && nota.nota >= 2);
    if (!esAprobada || !nota.asignatura) continue;

    const exactKey = normalizeSubjectName(nota.asignatura);
    const flexKey = normalizeForHomologation(nota.asignatura);
    const yr = extractActaYear(nota.fecha);
    const grade = nota.nota as number;

    const updateRec = (map: Map<string, ApprovedRecord>, key: string) => {
      if (!key) return;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, { rawName: nota.asignatura, grade, minYear: yr });
      } else {
        map.set(key, {
          rawName: prev.rawName,
          grade: Math.max(prev.grade, grade),
          minYear:
            prev.minYear !== null && yr !== null
              ? Math.min(prev.minYear, yr)
              : (prev.minYear ?? yr),
        });
      }
    };

    updateRec(approvedByExact, exactKey);
    updateRec(approvedByFlex, flexKey);

    // 1) Match directo contra asignaturas Plan 2023
    const direct = findCurriculumSubject(curriculum, nota.asignatura);
    if (direct) {
      const guardedOldKeys = multiOldGuardByCode.get(direct.code);
      if (!guardedOldKeys || !guardedOldKeys.has(flexKey)) {
        approvedCodes.add(direct.code);
        directApprovedCodes.add(direct.code);
        approvedGradeByCode[direct.code] = Math.max(approvedGradeByCode[direct.code] ?? 0, grade);
      }
    }
  }

  const enrolledByExact = new Map<string, string>();
  const enrolledByFlex = new Map<string, string>();

  for (const ins of inscripciones) {
    if (!ins.asignatura) continue;
    const exactKey = normalizeSubjectName(ins.asignatura);
    const flexKey = normalizeForHomologation(ins.asignatura);
    if (exactKey) enrolledByExact.set(exactKey, ins.asignatura);
    if (flexKey) enrolledByFlex.set(flexKey, ins.asignatura);

    const direct = findCurriculumSubject(curriculum, ins.asignatura);
    if (direct && !approvedCodes.has(direct.code)) {
      const guardedOldKeys = multiOldGuardByCode.get(direct.code);
      if (!guardedOldKeys || !guardedOldKeys.has(flexKey)) {
        inProgressCodes.add(direct.code);
      }
    }
  }

  const lookupApproved = (oldName: string): ApprovedRecord | null => {
    const exact = approvedByExact.get(normalizeSubjectName(oldName));
    if (exact) return exact;
    return approvedByFlex.get(normalizeForHomologation(oldName)) ?? null;
  };

  const hasEnrolled = (oldName: string): boolean => {
    return (
      enrolledByExact.has(normalizeSubjectName(oldName)) ||
      enrolledByFlex.has(normalizeForHomologation(oldName))
    );
  };

  // 2) Evaluar tablas oficiales de homologación Plan 2013 → Plan 2023
  for (const rule of rules) {
    const matchedApproved: ApprovedRecord[] = [];
    for (const oldName of rule.fromOld) {
      const rec = lookupApproved(oldName);
      if (rec) matchedApproved.push(rec);
    }

    const allOldApproved = matchedApproved.length === rule.fromOld.length;
    const minMatchedYear = matchedApproved.reduce<number | null>(
      (acc, r) =>
        r.minYear !== null ? (acc === null ? r.minYear : Math.min(acc, r.minYear)) : acc,
      null,
    );
    const passesPlanGuard =
      !rule.requiresPlan2013 || isPlan2013 || (minMatchedYear !== null && minMatchedYear <= 2023);

    if (allOldApproved && passesPlanGuard) {
      const bestGrade = matchedApproved.reduce((acc, r) => Math.max(acc, r.grade), 0);
      const sourceLabel = rule.fromOld.join(" + ");
      const isMultiRule = rule.fromOld.length > 1 || rule.toNewCodes.length > 1;

      for (const code of rule.toNewCodes) {
        if (!validCodes.has(code)) continue;
        const alreadyDirect = directApprovedCodes.has(code);
        approvedCodes.add(code);
        if (bestGrade > 0) {
          approvedGradeByCode[code] = Math.max(approvedGradeByCode[code] ?? 0, bestGrade);
        }
        // Registrar trazabilidad de homologación si no era un match idéntico Plan 2023 o si es regla 1→N / N→1
        const targetSubj = curriculum.subjects.find((s) => s.code === code);
        const sameNameAsNew =
          rule.fromOld.length === 1 &&
          targetSubj &&
          normalizeForHomologation(rule.fromOld[0]) === normalizeForHomologation(targetSubj.name);

        if (!alreadyDirect || (isMultiRule && !sameNameAsNew) || !sameNameAsNew) {
          homologatedByCode[code] = sourceLabel;
        }
        inProgressCodes.delete(code);
      }
    } else if (!rule.requiresPlan2013 || isPlan2013) {
      // Si alguna materia requerida está en curso y el resto ya aprobadas, marcar destino(s) en curso
      const allApprovedOrEnrolled = rule.fromOld.every(
        (oldName) => lookupApproved(oldName) !== null || hasEnrolled(oldName),
      );
      const anyEnrolled = rule.fromOld.some((oldName) => hasEnrolled(oldName));
      if (allApprovedOrEnrolled && anyEnrolled) {
        for (const code of rule.toNewCodes) {
          if (validCodes.has(code) && !approvedCodes.has(code)) {
            inProgressCodes.add(code);
          }
        }
      }
    }
  }

  return {
    approvedCodes,
    approvedGradeByCode,
    homologatedByCode,
    inProgressCodes,
    isPlan2013,
  };
}

/**
 * Selecciona la malla oficial que mayor cantidad de asignaturas del estudiante contiene
 * (cruzando notas, inscripciones reales y tablas oficiales de homologación Plan 2013 → 2023).
 * En caso de empate (ej. materias de Ciclo Básico), desempata priorizando la carrera declarada.
 */
export function resolveBestCurriculumForStudent(
  notas: NotaFinalData[] = [],
  inscripciones: InscripcionData[] = [],
  careerText?: string | null,
): OfficialCurriculum {
  const declared = resolveOfficialCurriculum(careerText);
  const hasRecords = notas.length > 0 || inscripciones.length > 0;

  if (!hasRecords) {
    return declared ?? OFFICIAL_CURRICULA[0];
  }

  let bestCur: OfficialCurriculum = declared ?? OFFICIAL_CURRICULA[0];
  let bestScore = -1;

  for (const cur of OFFICIAL_CURRICULA) {
    const resolved = resolveStudentCurriculumMatches(cur, notas, inscripciones);
    const matchedCodes = new Set<string>([
      ...resolved.approvedCodes,
      ...resolved.inProgressCodes,
    ]);
    const tieBreaker = declared && cur.careerKey === declared.careerKey ? 0.5 : 0;
    const score = matchedCodes.size + tieBreaker;
    if (score > bestScore) {
      bestScore = score;
      bestCur = cur;
    }
  }

  return bestCur;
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
  const { approvedCodes, approvedGradeByCode, homologatedByCode, inProgressCodes } =
    resolveStudentCurriculumMatches(curriculum, notas, inscripciones);

  const byCode = new Map(curriculum.subjects.map((s) => [s.code, s]));
  const maxSem = Math.max(...curriculum.subjects.map((s) => s.semester));
  const blocks: SemesterCurriculumBlock[] = [];

  for (let sem = 1; sem <= maxSem; sem++) {
    const semSubjects = curriculum.subjects.filter((s) => s.semester === sem);
    const cycleLabel = sem <= 4 ? "Cursos Básicos" : "Cursos Profesionales";

    const courses: CurriculumCourse[] = semSubjects.map((subj) => {
      if (approvedCodes.has(subj.code)) {
        const grade = approvedGradeByCode[subj.code];
        const homolFrom = homologatedByCode[subj.code];
        return {
          code: subj.code,
          name: subj.name,
          status: "APROBADA",
          gradeText: homolFrom
            ? `Homologada (${homolFrom})${grade ? ` • Nota ${grade}` : ""}`
            : grade
              ? `Aprobada • Nota ${grade}`
              : "Aprobada",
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
