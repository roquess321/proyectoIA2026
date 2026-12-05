import type { EstudianteSummary, OfficialExamItem } from './scraper';

export interface RecuperatorioAlertItem {
	subjectName: string;
	shortName: string;
	procesoPct: number;
	examDateIso: string;
	examTime: string;
	examTimestamp: number;
	deadlineTimestamp: number;
	instancia: string;
}

const REGISTRATION_CUTOFF_MS = 24 * 60 * 60 * 1000; // 24 horas antes del examen

function normalizeText(raw: string | null | undefined): string {
	const cleaned = (raw ?? '')
		.replace(/\s+/g, ' ')
		.trim()
		.toUpperCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');
	const tokens = cleaned.split(' ').filter(Boolean);
	const romanMap: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4' };
	if (tokens.length > 0 && romanMap[tokens[tokens.length - 1]]) {
		tokens[tokens.length - 1] = romanMap[tokens[tokens.length - 1]];
	}
	return tokens.join(' ');
}

function singularize(norm: string): string {
	return norm
		.split(' ')
		.map((t) => (t.length >= 5 && t.endsWith('S') ? t.slice(0, -1) : t))
		.join(' ');
}

function matchesSubject(a: string, b: string): boolean {
	const na = normalizeText(a);
	const nb = normalizeText(b);
	if (!na || !nb) return false;
	if (na === nb || na.includes(nb) || nb.includes(na)) return true;
	const sa = singularize(na);
	const sb = singularize(nb);
	return sa === sb || sa.includes(sb) || sb.includes(sa);
}

function parseExamDateTime(fechaRaw: string, horaRaw: string): number | null {
	const cleanDate = fechaRaw.trim();
	let year = 0;
	let month = 0;
	let day = 0;

	const isoMatch = cleanDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	const dmyMatch = cleanDate.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);

	if (isoMatch) {
		year = Number(isoMatch[1]);
		month = Number(isoMatch[2]);
		day = Number(isoMatch[3]);
	} else if (dmyMatch) {
		day = Number(dmyMatch[1]);
		month = Number(dmyMatch[2]);
		year = Number(dmyMatch[3]);
	} else {
		return null;
	}

	let hours = 8;
	let minutes = 0;
	const timeMatch = horaRaw.match(/(\d{1,2}):(\d{2})/);
	if (timeMatch) {
		hours = Number(timeMatch[1]);
		minutes = Number(timeMatch[2]);
	}

	const dt = new Date(year, month - 1, day, hours, minutes, 0, 0);
	return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

function shortenSubjectName(name: string): string {
	const clean = name.replace(/\s+/g, ' ').trim();
	if (clean.length <= 22) return clean;
	return `${clean.slice(0, 20).trimEnd()}…`;
}

/**
 * Identifica las asignaturas del semestre actual en las que el estudiante no habilitó
 * examen final (proceso < 50% tras rendir P2 o con promedio ponderado oficial publicado)
 * y calcula la fecha límite de inscripción al examen de recuperación (24 h antes del examen).
 */
export function buildRecuperatorioAlerts(
	summary: EstudianteSummary | null,
	exams: OfficialExamItem[],
	nowMs: number = Date.now()
): RecuperatorioAlertItem[] {
	if (!summary || !summary.inscripciones.length || !exams.length) return [];

	const alerts: RecuperatorioAlertItem[] = [];
	const seenSubjects = new Set<string>();

	for (const ins of summary.inscripciones) {
		const rawName = (ins.asignatura ?? '').replace(/\s+/g, ' ').trim();
		const normName = normalizeText(rawName);
		if (!normName || seenSubjects.has(normName)) continue;

		// Obtener evaluaciones de esta asignatura en su periodo más reciente
		const subjectEvals = summary.parciales.filter((p) => matchesSubject(p.asignatura, rawName));
		if (subjectEvals.length === 0) continue;

		const periods = Array.from(
			new Set(subjectEvals.map((p) => p.periodo?.trim() || '').filter(Boolean))
		).sort((a, b) => b.localeCompare(a));
		const latestEvals =
			periods.length > 0
				? subjectEvals.filter((p) => (p.periodo?.trim() || '') === periods[0])
				: subjectEvals;

		let promedioOficial: number | null = null;
		let tieneP2 = false;
		let sumaNotas = 0;
		let cantidadNotas = 0;

		for (const ev of latestEvals) {
			const tipo = (ev.tipo_examen ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
			const puntaje = ev.puntaje;
			if (puntaje === null || puntaje === undefined || Number.isNaN(Number(puntaje))) continue;
			const val = Number(puntaje);

			const isPromedio =
				tipo.includes('promedio ponderado') || tipo.includes('promedio recuperatorio');
			if (isPromedio) {
				if (promedioOficial === null || val > promedioOficial) {
					promedioOficial = val;
				}
				continue;
			}

			sumaNotas += val;
			cantidadNotas += 1;
			if (tipo.includes('segundo parcial')) {
				tieneP2 = true;
			}
		}

		// Solo considerar "no habilitó final" si ya cerró el proceso (tiene P2 o Promedio Oficial)
		if (!tieneP2 && promedioOficial === null) continue;

		const procesoFinal =
			promedioOficial !== null
				? promedioOficial
				: cantidadNotas > 0
					? Math.round((sumaNotas / cantidadNotas) * 10) / 10
					: null;

		if (procesoFinal === null || procesoFinal >= 50) continue;

		// Buscar fecha del Recuperatorio (o 1er Final, instancia en la que se rinde en FIUNA)
		const matchingExams = exams
			.filter((ex) => matchesSubject(ex.asignatura, rawName))
			.map((ex) => ({
				exam: ex,
				ts: parseExamDateTime(ex.fecha, ex.time),
				instLower: (ex.instancia ?? '').toLowerCase()
			}))
			.filter((item): item is { exam: OfficialExamItem; ts: number; instLower: string } => {
				return item.ts !== null && item.ts > nowMs;
			});

		if (matchingExams.length === 0) continue;

		const target =
			matchingExams.find((m) => m.instLower.includes('recuper')) ??
			matchingExams.find((m) => m.instLower.includes('1er final') || m.instLower.includes('primer final')) ??
			matchingExams.sort((a, b) => a.ts - b.ts)[0];

		if (!target) continue;

		seenSubjects.add(normName);
		alerts.push({
			subjectName: rawName,
			shortName: shortenSubjectName(rawName),
			procesoPct: Math.round(procesoFinal * 10) / 10,
			examDateIso: target.exam.fecha,
			examTime: target.exam.time,
			examTimestamp: target.ts,
			deadlineTimestamp: target.ts - REGISTRATION_CUTOFF_MS,
			instancia: target.exam.instancia
		});
	}

	alerts.sort((a, b) => a.deadlineTimestamp - b.deadlineTimestamp);
	return alerts;
}

/**
 * Formatea una cuenta regresiva compacta (ej. "2d 14h 05m" o "14h 05m 22s").
 */
export function formatCountdown(remainingMs: number): string {
	if (remainingMs <= 0) return 'Inscripción cerrada';
	const totalSec = Math.floor(remainingMs / 1000);
	const days = Math.floor(totalSec / 86400);
	const hours = Math.floor((totalSec % 86400) / 3600);
	const minutes = Math.floor((totalSec % 3600) / 60);
	const seconds = totalSec % 60;

	const pad = (n: number): string => String(n).padStart(2, '0');
	if (days > 0) {
		return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
	}
	return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}
