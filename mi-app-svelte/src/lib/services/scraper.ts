import { getApiBase } from "./api-base";
import bundledClassSchedule2027_1 from "../data/horarios-clases-2027_1.json";

export interface ScraperSyncRequest {
  cedula: string;
  pin: string;
}

export interface ScraperSyncResponse {
  ok: boolean;
  message: string;
  cedula: string;
  inscripciones_count: number;
  parciales_count: number;
  notas_count: number;
}

export interface InscripcionData {
  carrera?: string;
  asignatura: string;
  semestre?: string;
  estado?: string;
  horarios?: string[];
}

export interface ParcialData {
  asignatura: string;
  tipo_examen: string;
  puntaje?: number;
  periodo?: string;
}

export interface NotaFinalData {
  asignatura: string;
  nota?: number;
  nota_literal?: string;
  fecha?: string;
  nro_acta?: string;
  tipo?: string;
  aprobado: boolean;
}

export interface EstudianteSummary {
  cedula: string;
  fecha_actualizacion?: string;
  inscripciones: InscripcionData[];
  parciales: ParcialData[];
  notas: NotaFinalData[];
}

export type ScraperStepId =
  | "handshake"
  | "inscripciones"
  | "calificaciones"
  | "persistencia";

export type ScraperStepStatus = "idle" | "running" | "done" | "error";

export interface ScraperStatusData {
  api_online: boolean;
  playwright_ready: boolean;
  insweb_url: string;
  insweb_reachable: boolean | null;
  insweb_latency_ms: number | null;
  insweb_status_code: number | null;
  sqlite_ready: boolean;
  estudiantes_count: number;
  active_jobs: number;
  student_synced: boolean | null;
  student_last_sync: string | null;
  student_inscripciones_count: number | null;
  student_parciales_count: number | null;
  student_notas_count: number | null;
}

export interface ScraperStreamProgressEvent {
  type: "progress";
  step: ScraperStepId;
  step_status: Exclude<ScraperStepStatus, "idle">;
  progress: number;
  message: string;
  meta?: Record<string, string | number | boolean | null>;
}

export interface ScraperStreamCompleteEvent {
  type: "complete";
  ok: true;
  cedula: string;
  message: string;
  inscripciones_count: number;
  parciales_count: number;
  notas_count: number;
  progress: number;
}

export interface ScraperStreamErrorEvent {
  type: "error";
  ok: false;
  detail: string;
  step?: ScraperStepId;
  step_status?: "error";
}

export type ScraperStreamEvent =
  | ScraperStreamProgressEvent
  | ScraperStreamCompleteEvent
  | ScraperStreamErrorEvent;

/**
 * Consulta la telemetría real del motor de scraping, conectividad a INSWEB y estado de SQLite.
 */
export async function getScraperStatus(
  cedula?: string | null,
  checkInsweb = true,
): Promise<ScraperStatusData> {
  const params = new URLSearchParams();
  params.set("check_insweb", checkInsweb ? "true" : "false");
  if (cedula && cedula.trim()) {
    params.set("cedula", cedula.trim());
  }

  const res = await fetch(`${getApiBase()}/api/scraper/status?${params.toString()}`);
  if (!res.ok) {
    const errData = (await res
      .json()
      .catch(() => ({ detail: "No se pudo consultar el estado del scraper." }))) as {
      detail?: string;
    };
    throw new Error(
      errData.detail || `Error al consultar estado del scraper (${res.status})`,
    );
  }
  return (await res.json()) as ScraperStatusData;
}

/**
 * Invoca al backend FastAPI para iniciar la extracción en vivo desde INSWEB con Playwright en modo silencioso.
 */
export async function syncInsweb(
  cedula: string,
  pin: string,
): Promise<ScraperSyncResponse> {
  const res = await fetch(`${getApiBase()}/api/scraper/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cedula, pin }),
  });

  if (!res.ok) {
    const errData = await res
      .json()
      .catch(() => ({ detail: "Error de red o servidor no disponible" }));
    throw new Error(
      errData.detail || `Error al sincronizar con INSWEB (${res.status})`,
    );
  }

  return (await res.json()) as ScraperSyncResponse;
}

const STUDENT_CACHE_PREFIX = "fiuna_student_cache_v1_";

/**
 * Lee el snapshot en caché de sesión del estudiante para evitar parpadeos de datos mock al recargar (F5).
 */
export function getCachedEstudiante(
  cedula?: string | null,
): EstudianteSummary | null {
  if (typeof window === "undefined" || !cedula) return null;
  try {
    const raw = sessionStorage.getItem(`${STUDENT_CACHE_PREFIX}${cedula.trim()}`);
    if (!raw) return null;
    return JSON.parse(raw) as EstudianteSummary;
  } catch {
    return null;
  }
}

export function clearCachedEstudiante(): void {
  if (typeof window === "undefined") return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STUDENT_CACHE_PREFIX)) keys.push(k);
    }
    for (const k of keys) sessionStorage.removeItem(k);
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

/**
 * Obtiene el resumen consolidado de los datos académicos guardados en SQLite.
 */
export async function getEstudiante(
  cedula: string,
): Promise<EstudianteSummary> {
  const res = await fetch(
    `${getApiBase()}/api/estudiantes/${encodeURIComponent(cedula)}`,
  );
  if (!res.ok) {
    const errData = await res
      .json()
      .catch(() => ({ detail: "Estudiante no encontrado" }));
    throw new Error(
      errData.detail || `Error al consultar estudiante (${res.status})`,
    );
  }
  const data = (await res.json()) as EstudianteSummary;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(
        `${STUDENT_CACHE_PREFIX}${cedula.trim()}`,
        JSON.stringify(data),
      );
    } catch {
      // Ignorar si se excede cuota de sessionStorage
    }
  }
  return data;
}

export interface OfficialExamItem {
  id: string;
  asignatura: string;
  instancia: string;
  fecha: string;
  month: string;
  day: string;
  title: string;
  subtitle: string;
  days_remaining: number;
  time: string;
  urgency: "normal" | "warning" | "critical" | "final";
}

export interface OfficialScheduleResponse {
  source: string;
  periodo: string | null;
  fuente: string;
  actualizado_en: string | null;
  archivo: string;
  examenes: OfficialExamItem[];
}

/**
 * Obtiene el calendario oficial de exámenes leído desde data/horarios_oficiales/.
 */
export async function getOfficialExamSchedule(
  cedula?: string | null,
): Promise<OfficialScheduleResponse> {
  const params = new URLSearchParams();
  if (cedula && cedula.trim()) {
    params.set("cedula", cedula.trim());
  }
  const query = params.toString();
  const apiBase = getApiBase();
  const url = query
    ? `${apiBase}/api/horarios/examenes?${query}`
    : `${apiBase}/api/horarios/examenes`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Error al consultar calendario oficial (${res.status})`);
  }
  return (await res.json()) as OfficialScheduleResponse;
}

export interface OfficialClassBlock {
  carrera: string;
  semestre: string;
  seccion: string;
  asignatura: string;
  tipo: string;
  dia: string;
  inicio: string;
  fin: string;
}

export interface OfficialClassScheduleResponse {
  source: string;
  periodo: string | null;
  fuente: string;
  archivo: string;
  periodos_disponibles: string[];
  total_clases: number;
  clases: OfficialClassBlock[];
}

function normalizeCareerTokens(text: string): Set<string> {
  const stop = new Set(["INGENIERIA", "ING", "PLAN", "MALLA", "EN", "DE", "Y", "LA", "EL", "2013", "2023"]);
  const clean = text
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  return new Set(clean.split(" ").filter((t) => t.length > 1 && !stop.has(t)));
}

function buildBundledClassScheduleFallback(
  carrera?: string | null,
): OfficialClassScheduleResponse {
  const raw = bundledClassSchedule2027_1 as {
    periodo: string;
    fuente: string;
    archivo_pdf: string;
    clases: OfficialClassBlock[];
  };
  const targetTokens = carrera ? normalizeCareerTokens(carrera) : new Set<string>();
  const filtered =
    targetTokens.size === 0
      ? raw.clases
      : raw.clases.filter((blk) => {
          const blkNorm = (blk.carrera || "")
            .toUpperCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
          if (blkNorm.includes("BASICO")) return true;
          const blkTokens = normalizeCareerTokens(blk.carrera || "");
          for (const t of targetTokens) {
            if (blkTokens.has(t)) return true;
          }
          return false;
        });

  return {
    source: "bundled-fallback",
    periodo: raw.periodo,
    fuente: raw.fuente,
    archivo: raw.archivo_pdf,
    periodos_disponibles: [raw.periodo],
    total_clases: filtered.length,
    clases: filtered,
  };
}

/**
 * Obtiene los horarios oficiales de clases del próximo semestre desde data/Horarios de clases/<periodo>/.
 * Si el backend aún no expone el endpoint o hay una caída temporal, utiliza la resolución oficial
 * empaquetada localmente (`2027-1`) para evitar errores de conexión en la pestaña Horarios.
 */
export async function getOfficialClassSchedule(
  carrera?: string | null,
  periodo?: string | null,
): Promise<OfficialClassScheduleResponse> {
  const params = new URLSearchParams();
  if (carrera && carrera.trim()) {
    params.set("carrera", carrera.trim());
  }
  if (periodo && periodo.trim()) {
    params.set("periodo", periodo.trim());
  }
  const query = params.toString();
  const apiBase = getApiBase();
  const url = query
    ? `${apiBase}/api/horarios/clases?${query}`
    : `${apiBase}/api/horarios/clases`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = (await res.json()) as OfficialClassScheduleResponse;
      if (Array.isArray(data.clases) && data.clases.length > 0) {
        return data;
      }
    }
  } catch {
    // Fallback transparente a la resolución oficial empaquetada
  } finally {
    clearTimeout(timer);
  }

  return buildBundledClassScheduleFallback(carrera);
}
