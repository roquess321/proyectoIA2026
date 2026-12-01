/**
 * Tablas oficiales de Equivalencia / Homologación de Asignaturas FIUNA (Plan 2013 → Plan 2023).
 * Extraídas directamente de `data/Homologaciones/Equivalencia de Asignaturas de Ingeniería *.pdf`.
 *
 * Soporta los 3 casos presentes en las resoluciones oficiales:
 * - 1 → 1: ej. Física 1 → MyC (Mecánica y Calor), Cálculo 3 → ED (Ecuaciones Diferenciales)
 * - 1 → N: ej. Cálculo 2 (Plan 2013) → C2 + AV; Probabilidad y Estadística → Proba + Estadistica;
 *          Hidráulica 1 (Civil) → IntroHidr + HCF; Circuitos Eléctricos (EMCA) → CE1 + CE2;
 *          Instalaciones Industriales (MEC) → IEI + IMI
 * - N → 1: ej. Estructuras 2 + Estructuras 3 → AE2; Proyecto 1 + Proyecto 2 → P1;
 *          Tecnología Mecánica 1 + Tecnología Mecánica 2 → TecMec
 */

export interface HomologationRule {
  /**
   * Asignaturas requeridas del Plan 2013.
   * Si tiene más de un elemento (regla N → 1), TODAS deben estar aprobadas.
   */
  fromOld: string[];
  /** Códigos de asignaturas del Plan 2023 que quedan homologadas al cumplirse `fromOld`. */
  toNewCodes: string[];
  /**
   * Si es true, solo se dispara cuando el alumno pertenece al Plan 2013 (o aprobó la materia antes de 2024).
   * Evita falsos positivos cuando una materia tiene exactamente el mismo nombre en Plan 2013 y Plan 2023
   * (caso típico: "Cálculo 2" 2013 → C2 + AV, mientras que "Cálculo 2" 2023 solo aprueba C2).
   */
  requiresPlan2013?: boolean;
}

/**
 * Materias exclusivas del Plan 2013 cuya presencia en actas o inscripciones identifica
 * de forma inequívoca a un estudiante proveniente del Plan 2013.
 */
export const PLAN_2013_SIGNATURE_SUBJECTS: ReadonlyArray<string> = [
  "FISICA 1",
  "FISICA 2",
  "FISICA 3",
  "FISICA 4",
  "GEOMETRIA ANALITICA",
  "ALGEBRA LINEAL 1",
  "ALGEBRA LINEAL 2",
  "COMPUTACION",
  "CALCULO 3",
  "CALCULO 4",
  "CALCULO 5",
  "PROBABILIDAD Y ESTADISTICA",
  "ELECTROMAGNETISMO 1",
  "FISICA DE SEMICONDUCTORES",
  "TERMOTECNIA 1",
  "TERMOTECNIA 2",
  "ESTRUCTURAS 1",
  "ESTRUCTURAS 2",
  "ESTRUCTURAS 3",
  "HIDRAULICA 1",
  "HIDRAULICA 2",
  "HIDROTECNIA 1",
  "HIDROTECNIA 2",
  "GEOTECNIA 1",
  "GEOTECNIA 2",
  "GEOLOGIA GENERAL",
  "TECNOLOGIA MECANICA 1",
  "TECNOLOGIA MECANICA 2",
  "MAQUINAS HIDRAULICAS",
  "DINAMICA DE MAQUINAS Y VIBRACIONES",
  "SISTEMAS DE CONTROL AUTOMATICO 1",
  "SISTEMAS DE CONTROL AUTOMATICO 2",
  "SISTEMAS DIGITALES 1",
  "SISTEMAS DIGITALES 2",
  "PROYECTO 3",
  "PROYECTO 4",
  "PROTOCOLOS DE COMUNICACION",
  "INSTRUMENTOS PARA CONTROL Y AUTOMATIZACION",
  "INTRODUCCION A LA INVESTIGACION",
  "ACONDICIONAMIENTO DEL AIRE Y REFRIGERACION",
  "AIRE ACONDICIONADO Y REFRIGERACION",
  "ECONOMIA Y EVALUACION DE PROYECTOS",
  "SANEAMIENTO Y MEDIO AMBIENTE 1",
  "SANEAMIENTO Y MEDIO AMBIENTE 2",
  "ELECTROTECNIA E INSTALACIONES ELECTRICAS",
  "INSTALACION Y EQUIPOS DE EDIFICIOS",
  "OBRAS FLUVIALES",
  "PUERTOS",
  "MATERIALES 1",
  "MATERIALES 2",
  "MECANICA DE MATERIALES 1",
  "ELECTROTECNIA 1",
  "ELECTROTECNIA 2",
  "SISTEMA AMBIENTAL",
  "SISTEMA DE CALIDAD",
  "PROCESOS INDUSTRIALES 1",
  "SISTEMA DE PLANIFICACION ESTRATEGICA",
  "ADMINISTRACION DE RR HH",
];

/**
 * Materias exclusivas del Plan 2023 en Ciclo Básico.
 */
export const PLAN_2023_CB_SIGNATURE_SUBJECTS: ReadonlyArray<string> = [
  "MECANICA Y CALOR",
  "OPTICA Y ONDAS",
  "GEOMETRIA VECTORIAL",
  "ALGEBRA MODERNA",
  "FUNDAMENTOS DE LA PROGRAMACION",
  "FUNDAMENTOS DE PROGRAMACION",
  "ANALISIS VECTORIAL",
];

/**
 * Reglas oficiales de homologación Plan 2013 → Plan 2023 por carrera (`careerKey`).
 * Nota: Las asignaturas de Plan 2013 marcadas como "----" en el PDF (sin equivalencia, ej. Física 3)
 * no generan ninguna regla de homologación.
 */
export const OFFICIAL_HOMOLOGATIONS_BY_CAREER: Readonly<
  Record<string, ReadonlyArray<HomologationRule>>
> = {
  // =========================================================================
  // INGENIERÍA MECATRÓNICA (Equivalencia de Asignaturas de Ingeniería Mecatrónica.pdf)
  // =========================================================================
  MCT_2023: [
    // 1° Semestre
    { fromOld: ["Física 1"], toNewCodes: ["MyC"] },
    { fromOld: ["Cálculo 1"], toNewCodes: ["C1"] },
    { fromOld: ["Geometría Analítica"], toNewCodes: ["GeoVect"] },
    { fromOld: ["Álgebra Lineal 1"], toNewCodes: ["AM"] },
    { fromOld: ["Dibujo Técnico"], toNewCodes: ["DT"] },
    // Geometría Descriptiva -> ---- (sin equivalencia en MCT 2023)

    // 2° Semestre
    { fromOld: ["Física 2"], toNewCodes: ["OyO"] },
    { fromOld: ["Cálculo 2"], toNewCodes: ["C2", "AV"], requiresPlan2013: true },
    { fromOld: ["Química General"], toNewCodes: ["Quimica"] },
    { fromOld: ["Álgebra Lineal 2"], toNewCodes: ["AL"] },
    { fromOld: ["Computación"], toNewCodes: ["FP"] },

    // 3° Semestre
    { fromOld: ["Cálculo 3"], toNewCodes: ["ED"] },
    { fromOld: ["Probabilidad y Estadística"], toNewCodes: ["Proba", "Estadistica"] },
    { fromOld: ["Electromagnetismo 1"], toNewCodes: ["EyM"] },
    { fromOld: ["Estática"], toNewCodes: ["Estatica"] },
    // Física 3 -> ----

    // 4° Semestre
    { fromOld: ["Física de Semiconductores"], toNewCodes: ["FdEA"] },
    { fromOld: ["Métodos Numéricos"], toNewCodes: ["MN"] },
    { fromOld: ["Teoría de Circuitos"], toNewCodes: ["TC"] },
    { fromOld: ["Programación Orientada a Objetos"], toNewCodes: ["POO"] },
    { fromOld: ["Dinámica"], toNewCodes: ["Dinamica"] },

    // 5° Semestre
    { fromOld: ["Señales y Sistemas"], toNewCodes: ["SyS"] },
    { fromOld: ["Electrónica 1"], toNewCodes: ["E1"] },
    { fromOld: ["Termodinámica"], toNewCodes: ["Termo"] },
    { fromOld: ["Mecanismos"], toNewCodes: ["Mecanismo"] },
    { fromOld: ["Materiales 1"], toNewCodes: ["Materiales"] },
    { fromOld: ["Mecánica de Sólidos"], toNewCodes: ["MecSol"] },

    // 6° Semestre
    { fromOld: ["Electrónica 2"], toNewCodes: ["E2"] },
    { fromOld: ["Elementos de Máquinas"], toNewCodes: ["ElemMaq"] },
    { fromOld: ["Proyecto 1", "Proyecto 2"], toNewCodes: ["P1"], requiresPlan2013: true },
    { fromOld: ["Actuadores y Máquinas Eléctricas"], toNewCodes: ["AyME"] },
    { fromOld: ["Fenómenos de Transporte"], toNewCodes: ["FenTransp"] },
    { fromOld: ["Diseño Lógico Digital"], toNewCodes: ["DLD"] },
    { fromOld: ["Organización de Empresas"], toNewCodes: ["OrgEmp"] },

    // 7° Semestre
    { fromOld: ["Procesamiento Digital de Señales"], toNewCodes: ["PDS"] },
    { fromOld: ["Controladores Lógicos"], toNewCodes: ["ContLog"] },
    {
      fromOld: ["Sistemas de Control Automático 1", "Sistemas de Control Automático 2"],
      toNewCodes: ["SCA"],
    },
    { fromOld: ["Sistemas Hidráulicos y Neumáticos"], toNewCodes: ["SHyN"] },
    { fromOld: ["Sistemas Digitales 1", "Sistemas Digitales 2"], toNewCodes: ["SD"] },
    { fromOld: ["Dibujo Mecánico"], toNewCodes: ["DM"] },

    // 8° Semestre
    { fromOld: ["Instrumentos para Control y Automatización"], toNewCodes: ["Inst"] },
    { fromOld: ["Proyecto 3", "Proyecto 4"], toNewCodes: ["P2"] },
    { fromOld: ["Fundamentos de Electrónica Industrial"], toNewCodes: ["FEI"] },
    { fromOld: ["Introducción a la Investigación"], toNewCodes: ["TFG1"] },
    { fromOld: ["Contabilidad y Finanzas"], toNewCodes: ["CyF"] },

    // 9° Semestre
    { fromOld: ["Robótica 1"], toNewCodes: ["R1"] },
    { fromOld: ["Protocolos de Comunicación", "Redes Industriales"], toNewCodes: ["RI"] },
    { fromOld: ["Sistemas de Control Digital"], toNewCodes: ["SCD"] },
    { fromOld: ["Legislación"], toNewCodes: ["Leg"] },
    { fromOld: ["Formulación y Gestión de Proyectos"], toNewCodes: ["FGP"] },

    // 10° Semestre
    { fromOld: ["Seguridad en el Trabajo"], toNewCodes: ["SegTrab"] },
    { fromOld: ["Gestión de Calidad y el Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Gestión de la Calidad y Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Robótica 2"], toNewCodes: ["R2"] },
  ],

  // =========================================================================
  // INGENIERÍA CIVIL (Equivalencia de Asignaturas de Ingeniería Civil.pdf)
  // =========================================================================
  CIV_2023: [
    // 1° Semestre
    { fromOld: ["Física 1"], toNewCodes: ["MyC"] },
    { fromOld: ["Cálculo 1"], toNewCodes: ["C1"] },
    { fromOld: ["Geometría Analítica"], toNewCodes: ["GeoVect"] },
    { fromOld: ["Álgebra Lineal 1"], toNewCodes: ["AM"] },
    { fromOld: ["Dibujo Técnico"], toNewCodes: ["DT"] },
    { fromOld: ["Geometría Descriptiva"], toNewCodes: ["Descri"] },

    // 2° Semestre
    { fromOld: ["Física 2"], toNewCodes: ["OyO"] },
    { fromOld: ["Cálculo 2"], toNewCodes: ["C2", "AV"], requiresPlan2013: true },
    { fromOld: ["Química General"], toNewCodes: ["Quimica"] },
    { fromOld: ["Álgebra Lineal 2"], toNewCodes: ["AL"] },
    { fromOld: ["Computación"], toNewCodes: ["FP"] },

    // 3° Semestre
    { fromOld: ["Cálculo 3"], toNewCodes: ["ED"] },
    { fromOld: ["Probabilidad y Estadística"], toNewCodes: ["Proba", "Estadistica"] },
    { fromOld: ["Estática"], toNewCodes: ["Estatica"] },
    // Física 3 -> ----
    { fromOld: ["Materiales de Obras Civiles 1"], toNewCodes: ["MOC1"] },
    { fromOld: ["Geología General"], toNewCodes: ["GeologiaA"] },

    // 4° Semestre
    { fromOld: ["Física 4"], toNewCodes: ["EyM"] },
    { fromOld: ["Dinámica"], toNewCodes: ["Dinamica"] },
    { fromOld: ["Cálculo 4"], toNewCodes: ["MN"] },
    { fromOld: ["Estructuras 1"], toNewCodes: ["AE1"] },
    { fromOld: ["Mecánica de Materiales 1"], toNewCodes: ["MM"] },

    // 5° Semestre
    { fromOld: ["Geotecnia 1"], toNewCodes: ["Geotecnia"] },
    { fromOld: ["Hidráulica 1"], toNewCodes: ["IntroHidr", "HCF"] },
    { fromOld: ["Mecánica de Materiales 2"], toNewCodes: ["MM2"] },
    { fromOld: ["Estructuras 2", "Estructuras 3"], toNewCodes: ["AE2"] },
    { fromOld: ["Topografía"], toNewCodes: ["Topo"] },
    { fromOld: ["Materiales de Obras Civiles 2"], toNewCodes: ["MOC2"] },

    // 6° Semestre
    { fromOld: ["Geotecnia 2"], toNewCodes: ["GeotecApl"] },
    { fromOld: ["Tecnología del Hormigón"], toNewCodes: ["TH"] },
    { fromOld: ["Construcciones 1"], toNewCodes: ["Constru1"] },
    // Introducción a la Investigación -> ----
    { fromOld: ["Estructura de Madera y Metal"], toNewCodes: ["EMM"] },
    { fromOld: ["Estructuras de Madera y Metal"], toNewCodes: ["EMM"] },
    { fromOld: ["Hidráulica 2"], toNewCodes: ["HCanales"] },

    // 7° Semestre
    { fromOld: ["Vías de Comunicación 1"], toNewCodes: ["VC1"] },
    { fromOld: ["Hormigón Armado 1"], toNewCodes: ["HA1"] },
    { fromOld: ["Construcciones 2"], toNewCodes: ["Constru2"] },
    { fromOld: ["Legislación"], toNewCodes: ["Legislacion"] },
    { fromOld: ["Organización de Empresas"], toNewCodes: ["OEmp"] },
    {
      fromOld: ["Electrotecnia e Instalaciones Eléctricas", "Instalación y Equipos de Edificios"],
      toNewCodes: ["IE"],
    },

    // 8° Semestre
    { fromOld: ["Instalación y Equipos de Edificios"], toNewCodes: ["IHPCI"] },
    { fromOld: ["Hidrotecnia 1"], toNewCodes: ["Hidrologia"] },
    { fromOld: ["Vías de Comunicación 2"], toNewCodes: ["VC2"] },
    { fromOld: ["Hormigón Armado 2"], toNewCodes: ["HA2"] },
    { fromOld: ["Contabilidad y Finanzas"], toNewCodes: ["ContFin"] },
    {
      fromOld: ["Saneamiento y Medio Ambiente 1", "Saneamiento y Medio Ambiente 2"],
      toNewCodes: ["SanAmb", "InfSan"],
    },

    // 9° Semestre
    { fromOld: ["Vías de Comunicación 3"], toNewCodes: ["VC3"] },
    { fromOld: ["Hidrotecnia 2"], toNewCodes: ["OHidraulicas"] },
    { fromOld: ["Seguridad en el Trabajo"], toNewCodes: ["SegTrabajo"] },
    { fromOld: ["Gestión de la Calidad y Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Programación y Control de Obras"], toNewCodes: ["PCO"] },

    // 10° Semestre
    { fromOld: ["Obras Fluviales", "Puertos"], toNewCodes: ["HFluvial"] },
    { fromOld: ["Construcciones 3"], toNewCodes: ["Constru3"] },
    { fromOld: ["Puentes"], toNewCodes: ["Puentes"] },
    { fromOld: ["Formulación y Gestión de Proyectos"], toNewCodes: ["FEP"] },
  ],

  // =========================================================================
  // INGENIERÍA ELECTROMECÁNICA (Equivalencia de Asignaturas de Ingeniería Electromecanica.pdf)
  // =========================================================================
  EMCA_2023: [
    // 1° Semestre
    { fromOld: ["Física 1"], toNewCodes: ["MyC"] },
    { fromOld: ["Cálculo 1"], toNewCodes: ["C1"] },
    { fromOld: ["Geometría Analítica"], toNewCodes: ["GeoVect"] },
    { fromOld: ["Álgebra Lineal 1"], toNewCodes: ["AM"] },
    { fromOld: ["Dibujo Técnico"], toNewCodes: ["DT"] },
    { fromOld: ["Geometría Descriptiva"], toNewCodes: ["Descri"] },

    // 2° Semestre
    { fromOld: ["Física 2"], toNewCodes: ["OyO"] },
    { fromOld: ["Cálculo 2"], toNewCodes: ["C2", "AV"], requiresPlan2013: true },
    { fromOld: ["Química General"], toNewCodes: ["Quimica"] },
    { fromOld: ["Álgebra Lineal 2"], toNewCodes: ["AL"] },
    { fromOld: ["Computación"], toNewCodes: ["FP"] },

    // 3° Semestre
    // Física 3 -> ----
    { fromOld: ["Probabilidad y Estadística"], toNewCodes: ["Proba", "Estadistica"] },
    { fromOld: ["Cálculo 3"], toNewCodes: ["ED"] },
    { fromOld: ["Ciencia y Tecnología de los Materiales"], toNewCodes: ["CTM"] },
    { fromOld: ["Estática"], toNewCodes: ["Estatica"] },

    // 4° Semestre
    { fromOld: ["Física 4"], toNewCodes: ["EyM"] },
    { fromOld: ["Dinámica"], toNewCodes: ["Dinamica"] },
    { fromOld: ["Cálculo 4"], toNewCodes: ["MN"] },
    { fromOld: ["Cálculo 5"], toNewCodes: ["CalcAv"] },
    { fromOld: ["Mecánica de Materiales 1"], toNewCodes: ["MM"] },

    // 5° Semestre
    { fromOld: ["Termodinámica"], toNewCodes: ["Termo"] },
    { fromOld: ["Circuitos Eléctricos"], toNewCodes: ["CE1", "CE2"] },
    { fromOld: ["Mecánica de Fluidos"], toNewCodes: ["MecFluidos"] },
    { fromOld: ["Materiales de Ingeniería"], toNewCodes: ["MatIng"] },
    { fromOld: ["Resistencia de Materiales"], toNewCodes: ["ResMat"] },

    // 6° Semestre
    { fromOld: ["Dinámica de Máquinas y Vibraciones"], toNewCodes: ["VibMec"] },
    { fromOld: ["Electrónica Básica Industrial"], toNewCodes: ["EBI"] },
    { fromOld: ["Transferencia de Calor"], toNewCodes: ["TransfCalor"] },
    { fromOld: ["Medición e Instrumentación"], toNewCodes: ["Inst"] },
    { fromOld: ["Sistemas de Control Automático 1"], toNewCodes: ["SCA"] },
    { fromOld: ["Organización de Empresas"], toNewCodes: ["OrgEmp"] },

    // 7° Semestre
    { fromOld: ["Máquinas Térmicas 1"], toNewCodes: ["MT1"] },
    { fromOld: ["Tecnología Mecánica 1", "Tecnología Mecánica 2"], toNewCodes: ["TecMec"] },
    { fromOld: ["Elementos de Máquinas"], toNewCodes: ["ElemMaq"] },
    { fromOld: ["Máquinas Eléctricas 1"], toNewCodes: ["ME1"] },
    { fromOld: ["Máquinas Hidráulicas"], toNewCodes: ["MaqFlujo"] },
    { fromOld: ["Contabilidad y Finanzas"], toNewCodes: ["ContFin"] },

    // 8° Semestre
    { fromOld: ["Instalaciones Industriales"], toNewCodes: ["InstInd"] },
    { fromOld: ["Distribución de Energía Eléctrica"], toNewCodes: ["DEE"] },
    { fromOld: ["Máquinas Térmicas 2"], toNewCodes: ["MT2"] },
    { fromOld: ["Instalaciones Eléctricas"], toNewCodes: ["InstElec"] },
    { fromOld: ["Máquinas Eléctricas 2"], toNewCodes: ["ME2"] },
    // Introducción a la Investigación -> ----

    // 9° Semestre
    { fromOld: ["Centrales Eléctricas"], toNewCodes: ["CentrElec"] },
    { fromOld: ["Transmisión de Energía Eléctrica"], toNewCodes: ["TEE"] },
    { fromOld: ["Subestaciones Eléctricas"], toNewCodes: ["SubElec"] },
    { fromOld: ["Economía y Evaluación de Proyectos"], toNewCodes: ["FGP"] },
    { fromOld: ["Aire Acondicionado y Refrigeración"], toNewCodes: ["RefClim"] },
    { fromOld: ["Legislación"], toNewCodes: ["Legislacion"] },

    // 10° Semestre
    { fromOld: ["Gestión de la Calidad y el Medioambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Gestión de Calidad y el Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Seguridad en el Trabajo"], toNewCodes: ["SegTrabajo"] },
  ],

  // =========================================================================
  // INGENIERÍA MECÁNICA (Equivalencia de Asignaturas de Ingeniería Mecánica.pdf)
  // =========================================================================
  MEC_2023: [
    // 1° Semestre
    { fromOld: ["Física 1"], toNewCodes: ["MyC"] },
    { fromOld: ["Cálculo 1"], toNewCodes: ["C1"] },
    { fromOld: ["Geometría Analítica"], toNewCodes: ["GeoVect"] },
    { fromOld: ["Álgebra Lineal 1"], toNewCodes: ["AM"] },
    { fromOld: ["Dibujo Técnico"], toNewCodes: ["DT"] },
    { fromOld: ["Geometría Descriptiva"], toNewCodes: ["GD"] },

    // 2° Semestre
    { fromOld: ["Física 2"], toNewCodes: ["OyO"] },
    { fromOld: ["Cálculo 2"], toNewCodes: ["C2", "AV"], requiresPlan2013: true },
    { fromOld: ["Química General"], toNewCodes: ["Quimica"] },
    { fromOld: ["Álgebra Lineal 2"], toNewCodes: ["AL"] },
    { fromOld: ["Computación"], toNewCodes: ["FP"] },

    // 3° Semestre
    { fromOld: ["Cálculo 3"], toNewCodes: ["ED"] },
    { fromOld: ["Probabilidad y Estadística"], toNewCodes: ["Proba", "Estadistica"] },
    { fromOld: ["Estática"], toNewCodes: ["Estatica"] },
    { fromOld: ["Ciencia y Tecnología de los Materiales"], toNewCodes: ["CTM"] },
    // Física 3 -> ----

    // 4° Semestre
    { fromOld: ["Física 4"], toNewCodes: ["EyM"] },
    { fromOld: ["Cálculo 4"], toNewCodes: ["MN"] },
    { fromOld: ["Dinámica"], toNewCodes: ["Dinamica"] },
    { fromOld: ["Mecánica de Materiales 1"], toNewCodes: ["MM"] },
    { fromOld: ["Cálculo 5"], toNewCodes: ["CA"] },

    // 5° Semestre
    { fromOld: ["Mecánica de Fluidos"], toNewCodes: ["MecFlu"] },
    { fromOld: ["Materiales 1"], toNewCodes: ["MI1"] },
    { fromOld: ["Termodinámica"], toNewCodes: ["Termo"] },
    { fromOld: ["Mecanismos"], toNewCodes: ["Mecanismo"] },
    { fromOld: ["Electrotecnia"], toNewCodes: ["Electro"] },
    { fromOld: ["Mecánica de Sólidos"], toNewCodes: ["RM"] },

    // 6° Semestre
    { fromOld: ["Elementos de Máquinas"], toNewCodes: ["EMaq"] },
    { fromOld: ["Electrónica Básica Industrial"], toNewCodes: ["EBI"] },
    { fromOld: ["Procesos de Fabricación 1"], toNewCodes: ["PF1"] },
    { fromOld: ["Transferencia de Calor"], toNewCodes: ["TC"] },
    { fromOld: ["Metrología"], toNewCodes: ["Metrol"] },
    { fromOld: ["Materiales 2"], toNewCodes: ["MI2"] },
    { fromOld: ["Laboratorio Mecánico 1"], toNewCodes: ["LM1"] },
    { fromOld: ["Organización de Empresas"], toNewCodes: ["OrgEmp"] },

    // 7° Semestre
    { fromOld: ["Procesos de Fabricación 2"], toNewCodes: ["PF2"] },
    { fromOld: ["Termotecnia 1"], toNewCodes: ["MT1"] },
    { fromOld: ["Vibraciones Mecánicas"], toNewCodes: ["VM"] },
    { fromOld: ["Automatización y Control"], toNewCodes: ["SCA"] },
    { fromOld: ["Dibujo Mecánico"], toNewCodes: ["DM"] },
    { fromOld: ["Laboratorio Mecánico 2"], toNewCodes: ["LM2"] },
    // Introducción a la Investigación -> ----
    { fromOld: ["Contabilidad y Finanzas"], toNewCodes: ["CyF"] },

    // 8° Semestre
    { fromOld: ["Instalaciones Industriales"], toNewCodes: ["IEI", "IMI"] },
    { fromOld: ["Termotecnia 2"], toNewCodes: ["MT2"] },
    { fromOld: ["Máquinas de Flujo"], toNewCodes: ["MaqFlu"] },
    { fromOld: ["Investigación Operativa"], toNewCodes: ["IO"] },
    { fromOld: ["Tecnología de Energías Alternativas"], toNewCodes: ["TEA"] },
    { fromOld: ["Legislación"], toNewCodes: ["Leg"] },
    { fromOld: ["Formulación y Gestión de Proyectos"], toNewCodes: ["FEP"] },

    // 9° Semestre
    { fromOld: ["Automotores"], toNewCodes: ["Auto"] },
    { fromOld: ["Plásticos"], toNewCodes: ["PS"] },
    { fromOld: ["Mantenimiento Mecánico"], toNewCodes: ["MantMec"] },
    { fromOld: ["Sistemas Hidráulicos y Neumáticos"], toNewCodes: ["SHyN"] },
    { fromOld: ["Laboratorio Mecánico 3"], toNewCodes: ["LM3"] },

    // 10° Semestre
    // Proyecto Integrado -> ----
    { fromOld: ["Acondicionamiento del Aire y Refrigeración"], toNewCodes: ["RyC"] },
    { fromOld: ["Gestión de Calidad y del Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Gestión de la Calidad y Medio Ambiente"], toNewCodes: ["GCMA"] },
    { fromOld: ["Seguridad en el Trabajo"], toNewCodes: ["SegTrab"] },
  ],

  // =========================================================================
  // INGENIERÍA INDUSTRIAL (Equivalencia de Asignaturas de Ingeniería Industrial.pdf)
  // =========================================================================
  IND_2023: [
    // 1° Semestre
    { fromOld: ["Física 1"], toNewCodes: ["MyC"] },
    { fromOld: ["Cálculo 1"], toNewCodes: ["C1"] },
    { fromOld: ["Geometría Analítica"], toNewCodes: ["GeoVect"] },
    { fromOld: ["Álgebra Lineal 1"], toNewCodes: ["AM"] },
    { fromOld: ["Dibujo Técnico"], toNewCodes: ["DT"] },
    { fromOld: ["Geometría Descriptiva"], toNewCodes: ["GD"] },

    // 2° Semestre
    { fromOld: ["Física 2"], toNewCodes: ["OyO"] },
    { fromOld: ["Cálculo 2"], toNewCodes: ["C2", "AV"], requiresPlan2013: true },
    { fromOld: ["Química General"], toNewCodes: ["Quimica"] },
    { fromOld: ["Álgebra Lineal 2"], toNewCodes: ["AL"] },
    { fromOld: ["Computación"], toNewCodes: ["FP"] },

    // 3° Semestre
    { fromOld: ["Cálculo 3"], toNewCodes: ["ED"] },
    { fromOld: ["Probabilidad y Estadística"], toNewCodes: ["Proba", "Estadistica"] },
    { fromOld: ["Estática"], toNewCodes: ["Estatica"] },
    { fromOld: ["Ciencia y Tecnología de Materiales"], toNewCodes: ["CTM"] },
    { fromOld: ["Ciencia y Tecnología de los Materiales"], toNewCodes: ["CTM"] },
    // Física 3 -> ----

    // 4° Semestre
    { fromOld: ["Dinámica"], toNewCodes: ["Dinamica"] },
    { fromOld: ["Mecánica de Materiales 1"], toNewCodes: ["MM"] },
    { fromOld: ["Cálculo 4"], toNewCodes: ["MN"] },
    { fromOld: ["Física 4"], toNewCodes: ["EyM"] },
    // Ciencias Sociales -> ----

    // 5° Semestre
    { fromOld: ["Electrotecnia 1", "Electrotecnia 2"], toNewCodes: ["Electro"] },
    { fromOld: ["Mecánica de Fluidos"], toNewCodes: ["MF"] },
    { fromOld: ["Tecnología Mecánica"], toNewCodes: ["TM"] },
    { fromOld: ["Investigación de Operaciones 1"], toNewCodes: ["IO1"] },
    { fromOld: ["Diseño de Sistemas de Manufactura"], toNewCodes: ["DSM"] },
    { fromOld: ["Economía"], toNewCodes: ["Econ"] },
    { fromOld: ["Termodinámica"], toNewCodes: ["Termo"] },

    // 6° Semestre
    { fromOld: ["Termotecnia"], toNewCodes: ["Termotec"] },
    { fromOld: ["Investigación de Operaciones 2"], toNewCodes: ["IO2"] },
    { fromOld: ["Legislación"], toNewCodes: ["Leg"] },
    { fromOld: ["Diseño de Instalaciones para Industrias 1"], toNewCodes: ["DII1"] },
    { fromOld: ["Contabilidad y Finanzas"], toNewCodes: ["ContFin"] },

    // 7° Semestre
    { fromOld: ["Operaciones Industriales"], toNewCodes: ["OI"] },
    { fromOld: ["Diseño de Instalaciones para Industrias 2"], toNewCodes: ["DII2"] },
    { fromOld: ["Planificación y Control de la Producción"], toNewCodes: ["PCP"] },
    { fromOld: ["Gestión Empresarial"], toNewCodes: ["GestEmp"] },
    { fromOld: ["Sistema Ambiental"], toNewCodes: ["GAyDS"] },
    { fromOld: ["Investigación de Operaciones 3"], toNewCodes: ["IO3"] },

    // 8° Semestre
    { fromOld: ["Procesos Industriales 1"], toNewCodes: ["PI"] },
    { fromOld: ["Sistema de Planificación Estratégica"], toNewCodes: ["PyDE"] },
    { fromOld: ["Sistema de Calidad"], toNewCodes: ["SGC"] },
    { fromOld: ["Tecnología de la Información"], toNewCodes: ["TecInf"] },
    { fromOld: ["Seguridad en el Trabajo"], toNewCodes: ["SegTrab"] },
    { fromOld: ["Ingeniería Económica"], toNewCodes: ["IngEco"] },

    // 9° Semestre
    { fromOld: ["Instrumentación y Automatización"], toNewCodes: ["IyA"] },
    { fromOld: ["Informática"], toNewCodes: ["IAI"] },
    { fromOld: ["Comercialización"], toNewCodes: ["Comerc"] },
    { fromOld: ["Introducción a la Investigación"], toNewCodes: ["PTFG"] },
    { fromOld: ["Costos Industriales"], toNewCodes: ["CostInd"] },

    // 10° Semestre
    { fromOld: ["Administración de RR.HH."], toNewCodes: ["GTH"] },
    { fromOld: ["Logística"], toNewCodes: ["LCS"] },
    { fromOld: ["Formulación y Evaluación de Proyectos"], toNewCodes: ["EyEP"] },
  ],
};
