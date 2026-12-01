<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { academicState } from '../../academic-state.svelte';
	import { authState } from '../../auth-state.svelte';
	import {
		getCachedEstudiante,
		getEstudiante,
		getOfficialClassSchedule,
		type EstudianteSummary,
		type InscripcionData,
		type OfficialClassBlock,
		type OfficialClassScheduleResponse
	} from '../../services/scraper';
	import {
		OFFICIAL_CURRICULA,
		findCurriculumSubject,
		normalizeSubjectName,
		resolveBestCurriculumForStudent,
		resolveOfficialCurriculum,
		resolveStudentCurriculumMatches,
		type OfficialCurriculum,
		type OfficialCurriculumSubject
	} from '../../data/mallas-oficiales';
	import {
		buildFiunaAbacoProjection,
		evaluateFiunaAbacoGrade,
		evaluateFiunaExoneration
	} from '../../services/fiuna-abaco';

	type ActiveTab = 'malla' | 'horario' | 'abaco';
	let activeTab = $state<ActiveTab>('malla');

	const CAREER_STORAGE_PREFIX = 'fiuna_primary_career_v1_';

	function getInitialCareerKey(): string {
		const cedula = authState.user?.cedula;
		if (cedula) {
			const cached = getCachedEstudiante(cedula);
			if (cached) {
				const careerTxt = `${authState.user?.carrera || ''} ${(cached.inscripciones || []).map((i) => i.carrera || '').join(' ')}`;
				return resolveBestCurriculumForStudent(cached.notas, cached.inscripciones, careerTxt).careerKey;
			}
			if (typeof window !== 'undefined') {
				try {
					const savedKey = localStorage.getItem(`${CAREER_STORAGE_PREFIX}${cedula.trim()}`);
					if (savedKey && OFFICIAL_CURRICULA.some((c) => c.careerKey === savedKey)) {
						return savedKey;
					}
				} catch {
					// Ignorar storage inaccesible
				}
			}
			const declared = resolveOfficialCurriculum(authState.user?.carrera);
			if (declared) return declared.careerKey;
		}
		return OFFICIAL_CURRICULA[0].careerKey;
	}

	function savePrimaryCareerForUser(cedula: string, careerKey: string): void {
		try {
			localStorage.setItem(`${CAREER_STORAGE_PREFIX}${cedula.trim()}`, careerKey);
		} catch {
			// Ignorar storage inaccesible
		}
	}

	// Selector reactivo de carrera oficial (MCT 2023, CIV 2023, EMCA 2023, MEC 2023)
	let selectedCareerKey = $state<string>(getInitialCareerKey());
	let curriculum = $derived<OfficialCurriculum>(
		OFFICIAL_CURRICULA.find((c) => c.careerKey === selectedCareerKey) ?? OFFICIAL_CURRICULA[0]
	);
	let byCode = $derived(
		new Map<string, OfficialCurriculumSubject>(curriculum.subjects.map((s) => [s.code, s]))
	);
	const semesters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

	// === TAB 1: MALLA DINÁMICA & PERMANENCIA (10 AÑOS + PRÓRROGA) ===
	let officialApprovedCodes = $state<string[]>([]);
	let officialGradeByCode = $state<Record<string, number>>({});
	let homologatedByCode = $state<Record<string, string>>({});
	let isPlan2013Detected = $state(false);
	let simulatedApprovedCodes = $state<string[]>([]);
	let inProgressCodes = $state<string[]>([]);
	let cicloInicio = $state('2020-01');
	let prorrogaAnhos = $state(0);
	let studentData = $state<EstudianteSummary | null>(null);
	let isLoadingStudent = $state(false);
	let filterCycle = $state<'todos' | 'CB' | 'CP' | 'habilitadas'>('todos');

	const user = $derived(authState.user);
	const homologatedCount = $derived(Object.keys(homologatedByCode).length);

	function applyInswebApproved(
		summary: EstudianteSummary,
		targetCurriculum: OfficialCurriculum = curriculum
	): void {
		const matched = resolveStudentCurriculumMatches(
			targetCurriculum,
			summary.notas || [],
			summary.inscripciones || []
		);
		officialApprovedCodes = Array.from(matched.approvedCodes);
		officialGradeByCode = matched.approvedGradeByCode;
		homologatedByCode = matched.homologatedByCode;
		isPlan2013Detected = matched.isPlan2013;
		simulatedApprovedCodes = simulatedApprovedCodes.filter((c) => !matched.approvedCodes.has(c));
		inProgressCodes = Array.from(matched.inProgressCodes);

		// Inferir año de inicio aproximado a partir del acta más antigua si existe
		const years = (summary.notas || [])
			.map((n) => {
				const m = (n.fecha || '').match(/(20\d{2})/);
				return m ? parseInt(m[1], 10) : null;
			})
			.filter((y): y is number => y !== null);
		if (years.length > 0) {
			const minYear = Math.min(...years);
			cicloInicio = `${minYear}-01`;
		}
	}

	function handleCareerChange(newKey: string): void {
		selectedCareerKey = newKey;
		simulatedApprovedCodes = [];
		const nextCurr =
			OFFICIAL_CURRICULA.find((c) => c.careerKey === newKey) ?? OFFICIAL_CURRICULA[0];
		if (studentData) {
			applyInswebApproved(studentData, nextCurr);
		} else {
			officialApprovedCodes = [];
			officialGradeByCode = {};
			homologatedByCode = {};
			isPlan2013Detected = false;
			inProgressCodes = [];
		}
	}

	async function loadFromInsweb(): Promise<void> {
		if (!user?.cedula) return;
		isLoadingStudent = true;
		try {
			const data = await getEstudiante(user.cedula);
			studentData = data;
			const careerTxt = `${user?.carrera || ''} ${(data.inscripciones || []).map((i) => i.carrera || '').join(' ')}`;
			const bestCurr = resolveBestCurriculumForStudent(data.notas, data.inscripciones, careerTxt);
			selectedCareerKey = bestCurr.careerKey;
			savePrimaryCareerForUser(user.cedula, bestCurr.careerKey);
			applyInswebApproved(data, bestCurr);
			loadScheduleFromInsweb(false);
		} catch {
			// Mantiene estado interactivo local si el backend está offline
		} finally {
			isLoadingStudent = false;
		}
	}

	let officialApprovedSet = $derived(new Set(officialApprovedCodes));
	let approvedSet = $derived(new Set([...officialApprovedCodes, ...simulatedApprovedCodes]));
	let inProgressSet = $derived(new Set(inProgressCodes));

	function toggleSubjectApproved(code: string): void {
		// Bloquear materias ya aprobadas oficialmente en actas de InsWeb para evitar missclicks
		if (officialApprovedSet.has(code)) return;
		if (simulatedApprovedCodes.includes(code)) {
			simulatedApprovedCodes = simulatedApprovedCodes.filter((c) => c !== code);
		} else {
			simulatedApprovedCodes = [...simulatedApprovedCodes, code];
		}
	}

	function clearSimulation(): void {
		simulatedApprovedCodes = [];
	}

	type DynamicStatus = 'aprobada' | 'habilitada' | 'especial' | 'bloqueada';

	function getSubjectDynamicStatus(subj: OfficialCurriculumSubject): {
		status: DynamicStatus;
		missing: string[];
	} {
		if (approvedSet.has(subj.code)) {
			return { status: 'aprobada', missing: [] };
		}
		const missing = subj.prerequisites.filter((pre) => !approvedSet.has(pre));
		if (missing.length > 0) {
			return { status: 'bloqueada', missing };
		}
		if (subj.ruleNote) {
			return { status: 'especial', missing: [] };
		}
		return { status: 'habilitada', missing: [] };
	}

	let stats = $derived.by(() => {
		const total = curriculum.subjects.length;
		const aprobadas = approvedSet.size;
		const noAprobadas = Math.max(0, total - aprobadas);
		const pctAprobadas = total > 0 ? +((aprobadas / total) * 100).toFixed(1) : 0;
		const pctFaltantes = +(100 - pctAprobadas).toFixed(1);

		let habilitadasCount = 0;
		let especialesCount = 0;
		for (const s of curriculum.subjects) {
			const st = getSubjectDynamicStatus(s).status;
			if (st === 'habilitada') habilitadasCount++;
			else if (st === 'especial') especialesCount++;
		}
		return { total, aprobadas, noAprobadas, pctAprobadas, pctFaltantes, habilitadasCount, especialesCount };
	});

	// Cálculo de permanencia (regla exacta del Excel: Año Inicio + 10 + Prórroga)
	let permanencia = $derived.by(() => {
		const m = cicloInicio.trim().match(/^(\d{4})-(0[12])$/);
		if (!m) {
			return { valid: false, cicloLimite: 'Formato: AÑO-01 o AÑO-02', dentroDePlazo: true, anhosRestantes: 0 };
		}
		const anhoInicio = parseInt(m[1], 10);
		const sem = m[2];
		const prorroga = Math.max(0, Math.min(5, Number(prorrogaAnhos) || 0));
		const anhoLimite = anhoInicio + 10 + prorroga;
		const now = new Date();
		const currentYear = now.getFullYear();
		const currentSem = now.getMonth() < 6 ? 1 : 2;
		const limitVal = anhoLimite * 10 + parseInt(sem, 10);
		const currVal = currentYear * 10 + currentSem;
		const dentroDePlazo = currVal < limitVal;
		const anhosRestantes = Math.max(0, +(anhoLimite - currentYear + (parseInt(sem, 10) - currentSem) * 0.5).toFixed(1));
		return {
			valid: true,
			cicloLimite: `${anhoLimite}-${sem}`,
			dentroDePlazo,
			anhosRestantes
		};
	});

	let habilitadasList = $derived(
		curriculum.subjects.filter((s) => {
			const st = getSubjectDynamicStatus(s).status;
			return st === 'habilitada' || st === 'especial' || inProgressSet.has(s.code);
		})
	);

	// === TAB 2: PLANIFICADOR DE HORARIO SEMANAL (Lunes a Sábado, 07:00–22:00) ===
	const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;
	const TIME_SLOTS = [
		'07:00 - 08:00',
		'08:00 - 09:00',
		'09:00 - 10:00',
		'10:00 - 11:00',
		'11:00 - 12:00',
		'12:00 - 13:00',
		'13:00 - 14:00',
		'14:00 - 15:00',
		'15:00 - 16:00',
		'16:00 - 17:00',
		'17:00 - 18:00',
		'18:00 - 19:00',
		'19:00 - 20:00',
		'20:00 - 21:00',
		'21:00 - 22:00'
	] as const;

	interface ScheduleEntry {
		subject: string;
		type: 'Teoría' | 'Práctica' | 'Laboratorio';
		room: string;
		exactTime?: string;
		source?: 'insweb' | 'manual';
	}

	const SCHEDULE_STORAGE_PREFIX = 'fiuna_dynamic_schedule_v3_';
	const LEGACY_SCHEDULE_KEYS = ['fiuna_dynamic_schedule_v1', 'fiuna_dynamic_schedule_v2'];

	function getScheduleStorageKey(cedula?: string | null): string {
		const id = cedula?.trim() || 'guest';
		return `${SCHEDULE_STORAGE_PREFIX}${id}`;
	}

	let scheduleGrid = $state<Record<string, ScheduleEntry>>({});
	let selectedSlotKey = $state<string | null>(null);
	let slotSubjectInput = $state('');
	let slotTypeInput = $state<'Teoría' | 'Práctica' | 'Laboratorio'>('Teoría');
	let slotRoomInput = $state('');
	let inswebClassesLoadedCount = $state(0);

	function normalizeDayName(raw: string): (typeof DAYS)[number] | null {
		const n = raw
			.trim()
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '');
		if (n.startsWith('lun')) return 'Lunes';
		if (n.startsWith('mar')) return 'Martes';
		if (n.startsWith('mie')) return 'Miércoles';
		if (n.startsWith('jue')) return 'Jueves';
		if (n.startsWith('vie')) return 'Viernes';
		if (n.startsWith('sab')) return 'Sábado';
		return null;
	}

	function parseInswebSchedule(inscripciones: InscripcionData[]): {
		grid: Record<string, ScheduleEntry>;
		classesCount: number;
	} {
		const grid: Record<string, ScheduleEntry> = {};
		let classesCount = 0;

		for (const ins of inscripciones) {
			const subjName = (ins.asignatura || '').trim();
			const rawList = ins.horarios || [];
			if (!subjName || rawList.length === 0) continue;

			for (const rawLine of rawList) {
				const line = rawLine.trim();
				if (!line) continue;

				// Ejemplo real de InsWeb: "Teoría - A - NNN NN Martes 14:00/15:50"
				const dayMatch = line.match(
					/\b(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado)\b/i
				);
				const timeMatch = line.match(/(\d{1,2}):(\d{2})\s*[/\-]\s*(\d{1,2}):(\d{2})/);
				if (!dayMatch || !timeMatch) continue;

				const day = normalizeDayName(dayMatch[1]);
				if (!day) continue;

				const startH = parseInt(timeMatch[1], 10);
				const startM = parseInt(timeMatch[2], 10);
				const endH = parseInt(timeMatch[3], 10);
				const endM = parseInt(timeMatch[4], 10);
				const exactTime = `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}–${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

				const lower = line.toLowerCase();
				let type: ScheduleEntry['type'] = 'Teoría';
				if (lower.includes('laboratorio') || lower.includes('lab')) {
					type = 'Laboratorio';
				} else if (lower.includes('práctica') || lower.includes('practica') || lower.includes('taller')) {
					type = 'Práctica';
				}

				// Extraer sección si viene en formato "Tipo - A - ..."
				const secMatch = line.match(/^[^-]+-\s*([A-Z0-9]+)\s*-/i);
				const room = secMatch ? `Sec. ${secMatch[1].toUpperCase()}` : '';

				const lastSlotHour = endM > 0 ? endH : Math.max(startH, endH - 1);
				let placedAny = false;
				for (let h = startH; h <= lastSlotHour; h++) {
					if (h < 7 || h > 21) continue;
					const slotLabel = `${String(h).padStart(2, '0')}:00 - ${String(h + 1).padStart(2, '0')}:00`;
					const key = `${day}|${slotLabel}`;
					grid[key] = {
						subject: subjName,
						type,
						room,
						exactTime,
						source: 'insweb'
					};
					placedAny = true;
				}
				if (placedAny) classesCount += 1;
			}
		}

		return { grid, classesCount };
	}

	function loadScheduleFromInsweb(forceOverwrite = true): void {
		if (!studentData?.inscripciones?.length) return;
		const { grid, classesCount } = parseInswebSchedule(studentData.inscripciones);
		if (classesCount === 0) return;
		if (forceOverwrite || Object.keys(scheduleGrid).length === 0) {
			scheduleGrid = grid;
			inswebClassesLoadedCount = classesCount;
			saveSchedule();
		}
	}

	function loadSavedScheduleForUser(cedula?: string | null): void {
		scheduleGrid = {};
		inswebClassesLoadedCount = 0;
		selectedSlotKey = null;
		try {
			for (const legacyKey of LEGACY_SCHEDULE_KEYS) {
				localStorage.removeItem(legacyKey);
			}
			const saved = localStorage.getItem(getScheduleStorageKey(cedula));
			if (saved) {
				const parsed = JSON.parse(saved) as Record<string, ScheduleEntry>;
				scheduleGrid = parsed;
				inswebClassesLoadedCount = Object.values(parsed).filter((e) => e.source === 'insweb').length;
			}
		} catch {
			scheduleGrid = {};
		}
	}

	function saveSchedule(): void {
		try {
			localStorage.setItem(getScheduleStorageKey(user?.cedula), JSON.stringify(scheduleGrid));
		} catch {
			// Ignorar si storage no está disponible
		}
	}

	function openSlotEditor(day: string, slot: string): void {
		const key = `${day}|${slot}`;
		selectedSlotKey = key;
		const existing = scheduleGrid[key];
		if (existing) {
			slotSubjectInput = existing.subject;
			slotTypeInput = existing.type;
			slotRoomInput = existing.room;
		} else {
			slotSubjectInput = habilitadasList[0]?.name ?? '';
			slotTypeInput = 'Teoría';
			slotRoomInput = '';
		}
	}

	function saveSlotEntry(): void {
		if (!selectedSlotKey) return;
		const clean = slotSubjectInput.trim();
		if (!clean) {
			const next = { ...scheduleGrid };
			delete next[selectedSlotKey];
			scheduleGrid = next;
		} else {
			scheduleGrid = {
				...scheduleGrid,
				[selectedSlotKey]: {
					subject: clean,
					type: slotTypeInput,
					room: slotRoomInput.trim(),
					source: 'manual'
				}
			};
		}
		saveSchedule();
		selectedSlotKey = null;
	}

	function removeSlotEntry(key: string): void {
		const next = { ...scheduleGrid };
		delete next[key];
		scheduleGrid = next;
		saveSchedule();
		if (selectedSlotKey === key) selectedSlotKey = null;
	}

	function clearSchedule(): void {
		scheduleGrid = {};
		inswebClassesLoadedCount = 0;
		saveSchedule();
		selectedSlotKey = null;
	}

	let totalScheduledBlocks = $derived(Object.keys(scheduleGrid).length);

	// === SUB-VENTANA 2 DE HORARIO: PRÓXIMO SEMESTRE (RESOLUCIÓN OFICIAL + MALLA DINÁMICA) ===
	type ScheduleSubTab = 'actual' | 'proximo';
	let scheduleSubTab = $state<ScheduleSubTab>('actual');
	let nextClassScheduleData = $state<OfficialClassScheduleResponse | null>(null);
	let selectedNextPeriod = $state<string>('');
	let isLoadingNextSchedule = $state(false);
	let nextScheduleError = $state<string | null>(null);
	/** Mapa codeMateria -> seccion seleccionada (ej. { "Termo": "A" }), aislado por cédula */
	let selectedNextSections = $state<Record<string, string>>({});

	const NEXT_SCHEDULE_STORAGE_PREFIX = 'fiuna_next_schedule_v1_';

	function getNextScheduleStorageKey(cedula?: string | null, careerKey?: string): string {
		const id = cedula?.trim() || 'guest';
		return `${NEXT_SCHEDULE_STORAGE_PREFIX}${id}_${careerKey || curriculum.careerKey}`;
	}

	function loadSavedNextSections(cedula?: string | null, careerKey?: string): void {
		selectedNextSections = {};
		if (typeof window === 'undefined') return;
		try {
			const raw = localStorage.getItem(getNextScheduleStorageKey(cedula, careerKey));
			if (raw) {
				selectedNextSections = JSON.parse(raw) as Record<string, string>;
			}
		} catch {
			selectedNextSections = {};
		}
	}

	function saveNextSections(): void {
		if (typeof window === 'undefined') return;
		try {
			localStorage.setItem(
				getNextScheduleStorageKey(user?.cedula, curriculum.careerKey),
				JSON.stringify(selectedNextSections)
			);
		} catch {
			// Ignorar storage inaccesible
		}
	}

	async function loadNextSemesterResolution(careerName: string, periodo?: string): Promise<void> {
		isLoadingNextSchedule = true;
		nextScheduleError = null;
		try {
			const data = await getOfficialClassSchedule(careerName, periodo || undefined);
			nextClassScheduleData = data;
			if (!selectedNextPeriod && data.periodo) {
				selectedNextPeriod = data.periodo;
			}
		} catch {
			nextScheduleError =
				'No se pudo cargar la resolución oficial de horarios de clases desde el backend.';
		} finally {
			isLoadingNextSchedule = false;
		}
	}

	function compactNorm(text: string): string {
		return normalizeSubjectName(text)
			.replace(/\([^)]*\)/g, '')
			.replace(/\s+/g, '');
	}

	function simulatePassInProgress(): void {
		const next = new Set(simulatedApprovedCodes);
		for (const code of inProgressCodes) {
			if (!officialApprovedSet.has(code)) {
				next.add(code);
			}
		}
		simulatedApprovedCodes = Array.from(next);
	}

	interface NextSubjectOffer {
		subject: OfficialCurriculumSubject;
		sections: Record<string, OfficialClassBlock[]>;
		sectionKeys: string[];
		isElective?: boolean;
	}

	/**
	 * Cruza en vivo las materias HABILITADAS de la Malla Dinámica (excluyendo las ya aprobadas o simuladas)
	 * con las clases oficiales de la resolución del próximo semestre.
	 * También incluye automáticamente las optativas reales de la carrera en la resolución cuando
	 * el estudiante tiene habilitada al menos una Optativa (OPT1..OPT4) en su Malla Dinámica.
	 */
	let nextSemesterOffers = $derived.by<NextSubjectOffer[]>(() => {
		const clases = nextClassScheduleData?.clases ?? [];
		if (clases.length === 0) return [];

		// Materias habilitadas aún NO aprobadas (reales ni simuladas)
		const eligible = curriculum.subjects.filter((s) => {
			if (approvedSet.has(s.code)) return false;
			const st = getSubjectDynamicStatus(s).status;
			return st === 'habilitada' || st === 'especial';
		});

		const hasEnabledElectiveSlot = eligible.some(
			(s) => s.code.toUpperCase().startsWith('OPT') || s.name.toLowerCase().includes('optativa')
		);

		const offers: NextSubjectOffer[] = [];
		const matchedBlockIndices = new Set<number>();

		for (const subj of eligible) {
			if (subj.code.toUpperCase().startsWith('OPT')) continue;

			const subjNames = new Set<string>([
				compactNorm(subj.name),
				...(subj.aliases ?? []).map((a) => compactNorm(a))
			]);

			const matchedBlocks: OfficialClassBlock[] = [];
			clases.forEach((blk, idx) => {
				const cBlk = compactNorm(blk.asignatura);
				if (!cBlk) return;
				let isMatch = subjNames.has(cBlk);
				if (!isMatch) {
					for (const sn of subjNames) {
						if (sn.length >= 8 && (cBlk.includes(sn) || sn.includes(cBlk))) {
							isMatch = true;
							break;
						}
					}
				}
				if (!isMatch) {
					const viaFinder = findCurriculumSubject(curriculum, blk.asignatura);
					isMatch = viaFinder?.code === subj.code;
				}
				if (isMatch) {
					matchedBlocks.push(blk);
					matchedBlockIndices.add(idx);
				}
			});

			if (matchedBlocks.length === 0) continue;

			const sections: Record<string, OfficialClassBlock[]> = {};
			for (const blk of matchedBlocks) {
				const sec = (blk.seccion || 'A').trim().toUpperCase();
				if (!sections[sec]) sections[sec] = [];
				sections[sec].push(blk);
			}
			const sectionKeys = Object.keys(sections).sort();
			offers.push({ subject: subj, sections, sectionKeys, isElective: false });
		}

		// Agregar optativas reales de la carrera desde la resolución cuando hay cupo OPT habilitado
		if (hasEnabledElectiveSlot) {
			// Excluir materias obligatorias de la malla (aunque ya estén aprobadas o bloqueadas)
			const mandatoryCompactNames = new Set<string>();
			for (const s of curriculum.subjects) {
				if (s.code.toUpperCase().startsWith('OPT')) continue;
				mandatoryCompactNames.add(compactNorm(s.name));
				for (const a of s.aliases ?? []) mandatoryCompactNames.add(compactNorm(a));
			}

			const approvedRawNames = new Set<string>(
				(studentData?.notas ?? [])
					.filter((n) => n.aprobado && typeof n.nota === 'number' && n.nota >= 2)
					.map((n) => compactNorm(n.asignatura))
			);

			const electiveGroups = new Map<string, { displayName: string; blocks: OfficialClassBlock[] }>();
			clases.forEach((blk, idx) => {
				if (matchedBlockIndices.has(idx)) return;
				// Solo optativas específicas de la carrera (no Cursos Básicos ni Complementarias)
				const carUpper = blk.carrera.toUpperCase();
				if (carUpper.includes('BASICO') || carUpper.includes('COMPLEMENTAR')) return;

				const cBlk = compactNorm(blk.asignatura);
				if (!cBlk || cBlk.length < 3) return;
				if (approvedRawNames.has(cBlk)) return;

				// Verificar que no sea una obligatoria bloqueada/aprobada de la malla
				if (mandatoryCompactNames.has(cBlk)) return;
				const viaFinder = findCurriculumSubject(curriculum, blk.asignatura);
				if (viaFinder && !viaFinder.code.toUpperCase().startsWith('OPT')) return;

				const existing = electiveGroups.get(cBlk);
				if (existing) {
					existing.blocks.push(blk);
				} else {
					electiveGroups.set(cBlk, { displayName: blk.asignatura, blocks: [blk] });
				}
			});

			for (const [cKey, grp] of electiveGroups.entries()) {
				const sections: Record<string, OfficialClassBlock[]> = {};
				for (const blk of grp.blocks) {
					const sec = (blk.seccion || 'A').trim().toUpperCase();
					if (!sections[sec]) sections[sec] = [];
					sections[sec].push(blk);
				}
				const sectionKeys = Object.keys(sections).sort();
				offers.push({
					subject: {
						code: `OPT_${cKey.slice(0, 12)}`,
						name: grp.displayName,
						semester: 10,
						cycle: 'CP',
						prerequisites: [],
						ruleNote: 'Optativa de carrera'
					},
					sections,
					sectionKeys,
					isElective: true
				});
			}
		}

		offers.sort((a, b) => {
			if (Boolean(a.isElective) !== Boolean(b.isElective)) return a.isElective ? 1 : -1;
			return a.subject.semester - b.subject.semester || a.subject.name.localeCompare(b.subject.name);
		});
		return offers;
	});

	function toggleNextSection(subjectCode: string, sec: string): void {
		const next = { ...selectedNextSections };
		if (next[subjectCode] === sec) {
			delete next[subjectCode];
		} else {
			next[subjectCode] = sec;
		}
		selectedNextSections = next;
		saveNextSections();
	}

	function clearNextScheduleSelection(): void {
		selectedNextSections = {};
		saveNextSections();
	}

	interface NextGridCellEntry {
		subjectCode: string;
		subject: string;
		type: 'Teoría' | 'Práctica' | 'Laboratorio';
		section: string;
		exactTime: string;
	}

	/** Grilla horaria del próximo semestre + detección automática de choques */
	let nextScheduleComputed = $derived.by(() => {
		const grid: Record<string, NextGridCellEntry[]> = {};
		const offerByCode = new Map(nextSemesterOffers.map((o) => [o.subject.code, o]));
		let activeSubjectsCount = 0;

		for (const [code, sec] of Object.entries(selectedNextSections)) {
			const offer = offerByCode.get(code);
			if (!offer) continue; // Si la materia fue aprobada en Malla Dinámica, se quita automáticamente
			const blocks = offer.sections[sec];
			if (!blocks || blocks.length === 0) continue;
			activeSubjectsCount += 1;

			for (const blk of blocks) {
				const day = normalizeDayName(blk.dia);
				if (!day) continue;
				const mStart = blk.inicio.match(/^(\d{1,2}):(\d{2})$/);
				const mEnd = blk.fin.match(/^(\d{1,2}):(\d{2})$/);
				if (!mStart || !mEnd) continue;
				const startH = parseInt(mStart[1], 10);
				const endH = parseInt(mEnd[1], 10);
				const endM = parseInt(mEnd[2], 10);
				const lastSlotHour = endM > 0 ? endH : Math.max(startH, endH - 1);

				const tipoNorm: 'Teoría' | 'Práctica' | 'Laboratorio' =
					blk.tipo === 'Laboratorio'
						? 'Laboratorio'
						: blk.tipo === 'Práctica'
							? 'Práctica'
							: 'Teoría';

				for (let h = startH; h <= lastSlotHour; h++) {
					if (h < 7 || h > 21) continue;
					const slotLabel = `${String(h).padStart(2, '0')}:00 - ${String(h + 1).padStart(2, '0')}:00`;
					const key = `${day}|${slotLabel}`;
					if (!grid[key]) grid[key] = [];
					const dup = grid[key].some(
						(e) => e.subjectCode === code && e.type === tipoNorm && e.exactTime === `${blk.inicio}–${blk.fin}`
					);
					if (!dup) {
						grid[key].push({
							subjectCode: code,
							subject: offer.subject.name,
							type: tipoNorm,
							section: sec,
							exactTime: `${blk.inicio}–${blk.fin}`
						});
					}
				}
			}
		}

		const conflicts: string[] = [];
		for (const [key, entries] of Object.entries(grid)) {
			const uniqueCodes = new Set(entries.map((e) => e.subjectCode));
			if (uniqueCodes.size > 1) {
				const [d, s] = key.split('|');
				const names = Array.from(new Set(entries.map((e) => `${e.subject} (${e.section})`))).join(' vs ');
				conflicts.push(`${d} ${s}: ${names}`);
			}
		}

		return { grid, conflicts, activeSubjectsCount };
	});

	// === TAB 3: CALCULADORA INTERACTIVA DEL ÁBACO VIGENTE FIUNA (solo %) ===
	let procesoPctInput = $state(70); // Evaluación de Proceso: 0–100% (habilita desde 50%)
	let finalPctInput = $state(60); // Examen Final: 0–100% (mínimo aprobatorio: 40%)

	let effectiveProcesoPct = $derived(
		Math.max(0, Math.min(100, Math.round(Number(procesoPctInput) || 0)))
	);
	let effectiveFinalPct = $derived(
		Math.max(0, Math.min(100, Math.round(Number(finalPctInput) || 0)))
	);

	let abacoGrade = $derived(evaluateFiunaAbacoGrade(effectiveProcesoPct, effectiveFinalPct));
	let abacoExon = $derived(evaluateFiunaExoneration(effectiveProcesoPct));
	let abacoProjection = $derived(buildFiunaAbacoProjection(effectiveProcesoPct));

	const ABACO_SAMPLE_PROCESS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100] as const;
	const ABACO_SAMPLE_FINAL = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40] as const;

	function gradeColorClass(grade: number): string {
		if (grade === 5) return 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/40';
		if (grade === 4) return 'bg-amber-400/25 text-amber-900 dark:text-amber-200 border-amber-500/40';
		if (grade === 3) return 'bg-sky-500/20 text-sky-900 dark:text-sky-200 border-sky-500/40';
		if (grade === 2) return 'bg-rose-400/20 text-rose-900 dark:text-rose-200 border-rose-400/40';
		return 'bg-slate-400/20 text-slate-700 dark:text-slate-400 border-slate-500/30';
	}

	onMount(() => {
		academicState.activeNav = 'malla-dinamica';
	});

	$effect(() => {
		const currentCedula = user?.cedula ?? null;
		const currentCarrera = user?.carrera ?? '';
		untrack(() => {
			loadSavedScheduleForUser(currentCedula);
			officialApprovedCodes = [];
			officialGradeByCode = {};
			homologatedByCode = {};
			isPlan2013Detected = false;
			simulatedApprovedCodes = [];
			inProgressCodes = [];

			if (currentCedula) {
				const cached = getCachedEstudiante(currentCedula);
				if (cached) {
					studentData = cached;
					const careerTxt = `${currentCarrera} ${(cached.inscripciones || []).map((i) => i.carrera || '').join(' ')}`;
					const bestCurr = resolveBestCurriculumForStudent(cached.notas, cached.inscripciones, careerTxt);
					selectedCareerKey = bestCurr.careerKey;
					savePrimaryCareerForUser(currentCedula, bestCurr.careerKey);
					applyInswebApproved(cached, bestCurr);
					loadScheduleFromInsweb(false);
				} else {
					studentData = null;
					const declared = resolveOfficialCurriculum(currentCarrera);
					if (declared) selectedCareerKey = declared.careerKey;
				}
				void loadFromInsweb();
			} else {
				studentData = null;
				selectedCareerKey = OFFICIAL_CURRICULA[0].careerKey;
			}
		});
	});
	$effect(() => {
		const activeCareerName = curriculum.careerName;
		const activeCareerKey = curriculum.careerKey;
		const activePeriod = selectedNextPeriod;
		const activeCedula = user?.cedula ?? null;
		untrack(() => {
			loadSavedNextSections(activeCedula, activeCareerKey);
			void loadNextSemesterResolution(activeCareerName, activePeriod);
		});
	});
</script>

<svelte:head>
	<title>Malla Dinámica, Horario &amp; Ábaco - FIUNA Academic AI Suite</title>
</svelte:head>

<div class="flex flex-col w-full gap-space-lg pb-16">
	<!-- Cabecera -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
		<div class="flex flex-col gap-1">
			<div class="flex flex-wrap items-center gap-space-sm">
				<h1 class="font-headline-lg text-headline-lg text-on-surface tracking-tight">
					Malla Dinámica &amp; Planificador FIUNA
				</h1>
				<select
					value={selectedCareerKey}
					onchange={(e) => handleCareerChange(e.currentTarget.value)}
					aria-label="Seleccionar carrera oficial"
					class="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 font-label-sm text-xs sm:text-sm font-bold text-primary shadow-xs cursor-pointer focus:outline-none focus:border-primary"
				>
					{#each OFFICIAL_CURRICULA as cur (cur.careerKey)}
						<option value={cur.careerKey}>
							{cur.careerName} ({cur.plan} • {cur.totalSubjects} mat.)
						</option>
					{/each}
				</select>
			</div>
			<p class="font-body-md text-body-md text-on-surface-variant">
				Simulá el desbloqueo de correlativas ({curriculum.careerName} — {curriculum.plan}), controlá tu plazo de permanencia, armá tu horario semanal y calculá notas en el Ábaco Oficial.
			</p>
		</div>

		<!-- Selector de Pestañas -->
		<div class="inline-flex rounded-xl bg-surface-container p-1 border border-outline-variant/30 self-start md:self-auto shrink-0">
			<button
				type="button"
				onclick={() => (activeTab = 'malla')}
				class="px-3.5 py-2 rounded-lg font-label-sm text-xs sm:text-label-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer {activeTab === 'malla'
					? 'bg-primary text-on-primary shadow-sm'
					: 'text-on-surface-variant hover:text-on-surface'}"
			>
				<span class="material-symbols-outlined text-base">grid_view</span>
				<span>Malla Dinámica</span>
			</button>
			<button
				type="button"
				onclick={() => (activeTab = 'horario')}
				class="px-3.5 py-2 rounded-lg font-label-sm text-xs sm:text-label-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer {activeTab === 'horario'
					? 'bg-primary text-on-primary shadow-sm'
					: 'text-on-surface-variant hover:text-on-surface'}"
			>
				<span class="material-symbols-outlined text-base">calendar_view_week</span>
				<span>Horario ({totalScheduledBlocks})</span>
			</button>
			<button
				type="button"
				onclick={() => (activeTab = 'abaco')}
				class="px-3.5 py-2 rounded-lg font-label-sm text-xs sm:text-label-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer {activeTab === 'abaco'
					? 'bg-primary text-on-primary shadow-sm'
					: 'text-on-surface-variant hover:text-on-surface'}"
			>
				<span class="material-symbols-outlined text-base">calculate</span>
				<span>Ábaco de Notas</span>
			</button>
		</div>
	</div>

	<!-- ==================== TAB 1: MALLA DINÁMICA ==================== -->
	{#if activeTab === 'malla'}
		<!-- Panel Superior: Permanencia + KPIs de Avance -->
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
			<!-- Control de Permanencia (Regla 10 años + Prórroga) -->
			<div class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-space-sm">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<span class="material-symbols-outlined text-secondary text-xl">hourglass_top</span>
						<span class="font-label-md text-label-md font-bold text-on-surface">
							Control de Permanencia FIUNA (10 años)
						</span>
					</div>
					<span
						class="px-2.5 py-0.5 rounded font-code-num text-xs font-bold {permanencia.dentroDePlazo
							? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30'
							: 'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30'}"
					>
						Límite: {permanencia.cicloLimite}
					</span>
				</div>

				<div class="grid grid-cols-2 gap-space-sm mt-1">
					<label class="flex flex-col gap-1">
						<span class="font-label-sm text-xs text-on-surface-variant">Ciclo de Inicio (AÑO-01/02)</span>
						<input
							type="text"
							bind:value={cicloInicio}
							placeholder="2020-01"
							class="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 font-code-num text-sm text-on-surface focus:outline-none focus:border-primary"
						/>
					</label>
					<label class="flex flex-col gap-1">
						<span class="font-label-sm text-xs text-on-surface-variant">Prórroga (años)</span>
						<input
							type="number"
							min="0"
							max="5"
							bind:value={prorrogaAnhos}
							class="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/40 font-code-num text-sm text-on-surface focus:outline-none focus:border-primary"
						/>
					</label>
				</div>

				<p class="font-body-sm text-xs text-on-surface-variant">
					{#if !permanencia.valid}
						Ingresá el ciclo de inicio con formato <code>AÑO-01</code> o <code>AÑO-02</code>.
					{:else if permanencia.dentroDePlazo}
						Estás <strong class="text-sky-600 dark:text-sky-300">dentro del plazo reglamentario</strong> (~{permanencia.anhosRestantes} años restantes antes del ciclo límite {permanencia.cicloLimite}).
					{:else}
						<strong class="text-error">Ciclo límite alcanzado ({permanencia.cicloLimite}):</strong> requiere gestión de prórroga en Coordinación.
					{/if}
				</p>
			</div>

			<!-- KPIs Dinámicos + Acciones -->
			<div class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col justify-between gap-space-sm">
				<div class="grid grid-cols-2 sm:grid-cols-4 gap-space-sm">
					<div class="bg-surface-container-low rounded-lg p-space-sm flex flex-col">
						<span class="font-label-sm text-[11px] uppercase text-outline">Aprobadas</span>
						<span class="font-headline-md text-xl font-bold text-emerald-600 dark:text-emerald-400 font-code-num">
							{stats.aprobadas} / {stats.total}
						</span>
						<span class="font-code-num text-xs text-on-surface-variant">{stats.pctAprobadas}% avance</span>
					</div>
					<div class="bg-surface-container-low rounded-lg p-space-sm flex flex-col">
						<span class="font-label-sm text-[11px] uppercase text-outline">Faltantes</span>
						<span class="font-headline-md text-xl font-bold text-on-surface font-code-num">
							{stats.noAprobadas}
						</span>
						<span class="font-code-num text-xs text-on-surface-variant">{stats.pctFaltantes}% restante</span>
					</div>
					<div class="bg-surface-container-low rounded-lg p-space-sm flex flex-col">
						<span class="font-label-sm text-[11px] uppercase text-outline">Habilitadas</span>
						<span class="font-headline-md text-xl font-bold text-secondary font-code-num">
							{stats.habilitadasCount}
						</span>
						<span class="font-code-num text-xs text-on-surface-variant">Listas para cursar</span>
					</div>
					<div class="bg-surface-container-low rounded-lg p-space-sm flex flex-col">
						<span class="font-label-sm text-[11px] uppercase text-outline">Req. Especial</span>
						<span class="font-headline-md text-xl font-bold text-amber-600 dark:text-amber-300 font-code-num">
							{stats.especialesCount}
						</span>
						<span class="font-code-num text-xs text-on-surface-variant">Reglamento / 8vo</span>
					</div>
				</div>

				<!-- Barra de Progreso + Botones -->
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
					<div class="flex flex-wrap items-center gap-2 text-xs">
						<span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Aprobada</span>
						<span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Habilitada</span>
						<span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Req. Especial</span>
						<span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-slate-400"></span> Bloqueada</span>
						{#if homologatedCount > 0}
							<span
								class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]"
								title={isPlan2013Detected
									? 'Plan 2013 detectado: materias cruzadas con la tabla oficial de equivalencias FIUNA (Plan 2013 → 2023)'
									: 'Materias equivalentes cruzadas con la tabla oficial FIUNA (Plan 2013 → 2023)'}
							>
								<span class="material-symbols-outlined text-[13px]">swap_horiz</span>
								{homologatedCount} homologada{homologatedCount === 1 ? '' : 's'} (2013→2023)
							</span>
						{/if}
					</div>

					<div class="flex items-center gap-2 flex-wrap">
						{#if user?.cedula}
							<button
								type="button"
								disabled={isLoadingStudent}
								onclick={() => (studentData ? applyInswebApproved(studentData) : loadFromInsweb())}
								class="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
							>
								<span class="material-symbols-outlined text-sm {isLoadingStudent ? 'animate-spin' : ''}">sync</span>
								<span>Cargar desde InsWeb</span>
							</button>
						{/if}
						<button
							type="button"
							onclick={clearSimulation}
							disabled={simulatedApprovedCodes.length === 0}
							class="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-xs font-semibold border border-outline-variant/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
						>
							Limpiar simulación ({simulatedApprovedCodes.length})
						</button>
					</div>
				</div>
			</div>
		</div>

		<!-- Filtro rápido -->
		<div class="flex items-center gap-2 flex-wrap">
			{#each [
				{ id: 'todos', label: 'Todos los semestres (1°–10°)' },
				{ id: 'CB', label: 'Cursos Básicos (1°–4°)' },
				{ id: 'CP', label: 'Cursos Profesionales (5°–10°)' },
				{ id: 'habilitadas', label: 'Solo Habilitadas ahora' }
			] as const as f}
				<button
					type="button"
					onclick={() => (filterCycle = f.id)}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer {filterCycle === f.id
						? 'bg-primary-container text-white'
						: 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant/30'}"
				>
					{f.label}
				</button>
			{/each}
		</div>

		<!-- Carril Horizontal de los 10 Semestres lado a lado con scrollbar nativo -->
		<div class="malla-scroll-x flex gap-space-sm overflow-x-auto pb-3">
			{#each semesters as sem}
				{@const semSubjects = curriculum.subjects.filter((s) => {
					if (s.semester !== sem) return false;
					if (filterCycle === 'CB') return s.cycle === 'CB';
					if (filterCycle === 'CP') return s.cycle === 'CP';
					if (filterCycle === 'habilitadas') return getSubjectDynamicStatus(s).status === 'habilitada';
					return true;
				})}
				{#if semSubjects.length > 0}
					<div class="w-56 sm:w-60 shrink-0 bg-surface-container-lowest rounded-xl p-space-sm shadow-sm flex flex-col gap-2">
						<div class="flex items-center justify-between pb-1.5 border-b border-outline-variant/20">
							<span class="font-label-md text-sm font-bold text-on-surface">
								{sem}° Semestre
							</span>
							<span class="font-code-num text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
								{sem <= 4 ? 'CB' : 'CP'}
							</span>
						</div>

						<div class="flex flex-col gap-1.5">
							{#each semSubjects as subj (subj.code)}
								{@const dyn = getSubjectDynamicStatus(subj)}
								{@const isOfficialApproved = officialApprovedSet.has(subj.code)}
								{@const officialGrade = officialGradeByCode[subj.code]}
								{@const homolSource = homologatedByCode[subj.code]}
								<button
									type="button"
									disabled={isOfficialApproved}
									onclick={() => toggleSubjectApproved(subj.code)}
									title={isOfficialApproved
										? homolSource
											? `Homologada por ${homolSource} (Plan 2013 → 2023)${officialGrade ? ` • Nota ${officialGrade}` : ''} — bloqueada para evitar desmarcado accidental`
											: `Aprobada oficialmente en InsWeb${officialGrade ? ` (Nota ${officialGrade})` : ''} — bloqueada para evitar desmarcado accidental`
										: 'Clic para simular aprobación / desmarcar'}
									class="w-full text-left p-2.5 rounded-lg border transition-all flex items-start gap-2 shadow-2xs {isOfficialApproved
										? 'bg-emerald-600 border-emerald-700 text-white cursor-default'
										: dyn.status === 'aprobada'
											? 'bg-emerald-500 border-emerald-600 text-white cursor-pointer hover:bg-emerald-600'
											: dyn.status === 'habilitada'
												? 'bg-sky-500 border-sky-600 text-white cursor-pointer hover:bg-sky-600'
												: dyn.status === 'especial'
													? 'bg-amber-500 border-amber-600 text-white cursor-pointer hover:bg-amber-600'
													: 'bg-slate-200 border-slate-300 text-slate-700 dark:bg-slate-700/80 dark:border-slate-600 dark:text-slate-200 cursor-pointer hover:bg-slate-300/80 dark:hover:bg-slate-700'}"
								>
									<span
										class="material-symbols-outlined text-base mt-0.5 shrink-0 {dyn.status === 'bloqueada'
											? 'text-slate-500 dark:text-slate-400'
											: 'text-white'}"
									>
										{isOfficialApproved
											? 'verified'
											: dyn.status === 'aprobada'
												? 'check_box'
												: dyn.status === 'habilitada'
													? 'check_box_outline_blank'
													: dyn.status === 'especial'
														? 'gavel'
														: 'lock'}
									</span>
									<div class="flex flex-col min-w-0 flex-1">
										<div class="flex items-center justify-between gap-1">
											<span class="font-label-sm text-xs font-semibold leading-snug">
												{subj.name}
											</span>
											{#if isOfficialApproved}
												<span class="material-symbols-outlined text-[13px] text-white/85 shrink-0" title="Bloqueada (Acta oficial)">
													lock
												</span>
											{:else if inProgressSet.has(subj.code) && dyn.status !== 'aprobada'}
												<span class="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-black/25 text-white shrink-0">
													Cursando
												</span>
											{/if}
										</div>
										<span
											class="font-code-num text-[10px] mt-0.5 truncate {dyn.status === 'bloqueada'
												? 'text-slate-500 dark:text-slate-300/80'
												: 'text-white/85'}"
										>
											{#if isOfficialApproved}
												{#if homolSource}
													Homol.{officialGrade ? ` • Nota ${officialGrade}` : ''} ({subj.code})
												{:else}
													Oficial{officialGrade ? ` • Nota ${officialGrade}` : ''} ({subj.code})
												{/if}
											{:else if dyn.status === 'aprobada'}
												Simulada ({subj.code})
											{:else if dyn.status === 'habilitada'}
												Habilitada • {subj.code}
											{:else if dyn.status === 'especial'}
												{subj.ruleNote}
											{:else}
												Falta: {dyn.missing.map((c) => byCode.get(c)?.code ?? c).join(', ')}
											{/if}
										</span>
									</div>
								</button>
							{/each}
						</div>
					</div>
				{/if}
			{/each}
		</div>

	<!-- ==================== TAB 2: PLANIFICADOR DE HORARIO ==================== -->
	{:else if activeTab === 'horario'}
		<div class="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-space-md">
			<!-- Selector de sub-ventanas: Semestre en Curso vs. Próximo Semestre -->
			<div class="flex flex-wrap items-center justify-between gap-2 pb-space-sm border-b border-outline-variant/25">
				<div class="inline-flex rounded-xl bg-surface-container-low p-1 border border-outline-variant/30 gap-1">
					<button
						type="button"
						onclick={() => (scheduleSubTab = 'actual')}
						class="px-3.5 py-1.5 rounded-lg font-label-sm text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer {scheduleSubTab === 'actual'
							? 'bg-primary text-on-primary shadow-xs'
							: 'text-on-surface-variant hover:text-on-surface'}"
					>
						<span class="material-symbols-outlined text-base">today</span>
						<span>Semestre en Curso</span>
					</button>
					<button
						type="button"
						onclick={() => (scheduleSubTab = 'proximo')}
						class="px-3.5 py-1.5 rounded-lg font-label-sm text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer {scheduleSubTab === 'proximo'
							? 'bg-primary text-on-primary shadow-xs'
							: 'text-on-surface-variant hover:text-on-surface'}"
					>
						<span class="material-symbols-outlined text-base">event_upcoming</span>
						<span>Próximo Semestre ({nextClassScheduleData?.periodo ?? 'Resolución'})</span>
						{#if nextSemesterOffers.length > 0}
							<span class="px-1.5 py-0.5 rounded-full text-[10px] font-code-num font-bold {scheduleSubTab === 'proximo' ? 'bg-white/20 text-on-primary' : 'bg-sky-500/20 text-sky-700 dark:text-sky-300'}">
								{nextSemesterOffers.length} hab.
							</span>
						{/if}
					</button>
				</div>

				{#if scheduleSubTab === 'proximo' && nextClassScheduleData}
					<div class="flex items-center gap-2 flex-wrap">
						{#if nextClassScheduleData.periodos_disponibles.length > 1}
							<select
								value={selectedNextPeriod}
								onchange={(e) => {
									selectedNextPeriod = e.currentTarget.value;
								}}
								aria-label="Seleccionar resolución de periodo"
								class="px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-code-num font-semibold text-on-surface cursor-pointer"
							>
								{#each nextClassScheduleData.periodos_disponibles as per}
									<option value={per}>{per}</option>
								{/each}
							</select>
						{/if}
						<span class="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-code-num text-[11px] font-semibold">
							{nextClassScheduleData.fuente}
						</span>
					</div>
				{/if}
			</div>

			{#if scheduleSubTab === 'actual'}
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
				<div>
					<h2 class="font-headline-sm text-headline-sm font-bold text-on-surface">
						Horario de Clases — Semestre en Curso (Lunes a Sábado)
					</h2>
					<p class="font-body-sm text-body-sm text-on-surface-variant">
						{#if inswebClassesLoadedCount > 0}
							Mostrando tus <strong>{inswebClassesLoadedCount} clases oficiales</strong> importadas de tu inscripción en InsWeb. También podés hacer clic en cualquier bloque para editar o agregar horarios.
						{:else}
							Hacé clic en cualquier bloque horario para asignar una materia habilitada, o cargá tu horario oficial desde tu inscripción en InsWeb.
						{/if}
					</p>
				</div>
				<div class="flex items-center gap-2 self-start sm:self-auto flex-wrap">
					{#if studentData?.inscripciones?.some((i) => (i.horarios?.length ?? 0) > 0)}
						<button
							type="button"
							onclick={() => loadScheduleFromInsweb(true)}
							class="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-xs"
						>
							<span class="material-symbols-outlined text-sm">sync</span>
							<span>Cargar horario de InsWeb</span>
						</button>
					{/if}
					<button
						type="button"
						onclick={clearSchedule}
						class="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-xs font-semibold border border-outline-variant/30 cursor-pointer"
					>
						Limpiar horario
					</button>
				</div>
			</div>

			{#if selectedSlotKey}
				{@const [selDay, selTime] = selectedSlotKey.split('|')}
				<div class="p-space-md rounded-xl bg-surface-container-low border border-primary/40 flex flex-col gap-space-sm">
					<div class="flex items-center justify-between">
						<span class="font-label-md text-sm font-bold text-on-surface">
							Editar bloque: <span class="text-secondary">{selDay} • {selTime}</span>
						</span>
						<button
							type="button"
							onclick={() => (selectedSlotKey = null)}
							class="text-xs text-outline hover:text-on-surface cursor-pointer"
						>
							Cerrar
						</button>
					</div>
					<div class="grid grid-cols-1 sm:grid-cols-4 gap-space-sm">
						<div class="sm:col-span-2 flex flex-col gap-1">
							<span class="text-xs text-on-surface-variant font-medium">Materia (habilitadas o libre)</span>
							<input
								type="text"
								list="habilitadas-datalist"
								bind:value={slotSubjectInput}
								placeholder="Ej. Electrónica 1"
								class="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface"
							/>
							<datalist id="habilitadas-datalist">
								{#each habilitadasList as h}
									<option value={h.name}></option>
								{/each}
							</datalist>
						</div>
						<div class="flex flex-col gap-1">
							<span class="text-xs text-on-surface-variant font-medium">Tipo</span>
							<select
								bind:value={slotTypeInput}
								class="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface"
							>
								<option value="Teoría">Teoría</option>
								<option value="Práctica">Práctica</option>
								<option value="Laboratorio">Laboratorio</option>
							</select>
						</div>
						<div class="flex flex-col gap-1">
							<span class="text-xs text-on-surface-variant font-medium">Aula / Sección</span>
							<input
								type="text"
								bind:value={slotRoomInput}
								placeholder="Ej. Sec. A - Aula 12"
								class="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface"
							/>
						</div>
					</div>
					<div class="flex items-center gap-2 justify-end">
						{#if scheduleGrid[selectedSlotKey]}
							<button
								type="button"
								onclick={() => selectedSlotKey && removeSlotEntry(selectedSlotKey)}
								class="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
							>
								Quitar bloque
							</button>
						{/if}
						<button
							type="button"
							onclick={saveSlotEntry}
							class="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
						>
							Guardar en horario
						</button>
					</div>
				</div>
			{/if}

			<div class="overflow-x-auto">
				<table class="w-full border-collapse min-w-[760px]">
					<thead>
						<tr class="border-b border-outline-variant/30">
							<th class="py-2 px-2 text-left font-label-sm text-xs uppercase text-outline w-32">Horario</th>
							{#each DAYS as day}
								<th class="py-2 px-2 text-center font-label-sm text-xs uppercase text-on-surface">{day}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each TIME_SLOTS as slot}
							<tr class="border-b border-outline-variant/15">
								<td class="py-2 px-2 font-code-num text-xs text-on-surface-variant whitespace-nowrap font-semibold">
									{slot}
								</td>
								{#each DAYS as day}
									{@const key = `${day}|${slot}`}
									{@const entry = scheduleGrid[key]}
									<td class="p-1 align-top">
										<button
											type="button"
											onclick={() => openSlotEditor(day, slot)}
											class="w-full min-h-[58px] p-1.5 rounded-lg text-left transition-all cursor-pointer border {entry
												? entry.type === 'Laboratorio'
													? 'bg-emerald-500/15 border-emerald-500/40'
													: entry.type === 'Práctica'
														? 'bg-amber-500/15 border-amber-500/40'
														: 'bg-sky-500/15 border-sky-500/40'
												: 'bg-surface-container-low/60 border-dashed border-outline-variant/25 hover:border-secondary/50 hover:bg-surface-container'}"
										>
											{#if entry}
												<div class="flex flex-col gap-0.5">
													<span class="font-label-sm text-xs font-bold text-on-surface leading-tight line-clamp-2">
														{entry.subject}
													</span>
													<span class="font-code-num text-[10px] text-on-surface-variant">
														{entry.type}{entry.room ? ` • ${entry.room}` : ''}
													</span>
													{#if entry.exactTime}
														<span class="font-code-num text-[10px] text-secondary font-semibold">
															{entry.exactTime}
														</span>
													{/if}
												</div>
											{:else}
												<span class="text-[11px] text-outline/60 flex items-center justify-center h-full">+</span>
											{/if}
										</button>
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{:else}
			<!-- ==================== SUB-VENTANA 2: PRÓXIMO SEMESTRE (MALLA DINÁMICA + RESOLUCIÓN OFICIAL) ==================== -->
			<div class="flex flex-col gap-space-md">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
					<div>
						<h2 class="font-headline-sm text-headline-sm font-bold text-on-surface">
							Planificador de Próximo Semestre — {curriculum.careerName}
						</h2>
						<p class="font-body-sm text-body-sm text-on-surface-variant">
							Se actualiza automáticamente según las materias <strong>habilitadas</strong> en tu Malla Dinámica (incluyendo aprobaciones simuladas) y la resolución oficial vigente en <code>data/Horarios de clases/</code>.
						</p>
					</div>
					<div class="flex items-center gap-2 self-start sm:self-auto flex-wrap">
						{#if inProgressCodes.length > 0}
							<button
								type="button"
								onclick={simulatePassInProgress}
								class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-xs"
							>
								<span class="material-symbols-outlined text-sm">auto_awesome</span>
								<span>Simular aprobación en curso ({inProgressCodes.length})</span>
							</button>
						{/if}
						<button
							type="button"
							onclick={() => loadNextSemesterResolution(curriculum.careerName, selectedNextPeriod)}
							class="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold border border-outline-variant/30 flex items-center gap-1 cursor-pointer"
						>
							<span class="material-symbols-outlined text-sm {isLoadingNextSchedule ? 'animate-spin' : ''}">refresh</span>
							<span>Recargar resolución</span>
						</button>
						<button
							type="button"
							onclick={clearNextScheduleSelection}
							class="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-xs font-semibold border border-outline-variant/30 cursor-pointer"
						>
							Limpiar selección
						</button>
					</div>
				</div>

				{#if nextScheduleError}
					<div class="p-3 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-xs font-medium">
						{nextScheduleError}
					</div>
				{/if}

				{#if nextScheduleComputed.conflicts.length > 0}
					<div class="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-800 dark:text-red-300 flex flex-col gap-1">
						<div class="flex items-center gap-1.5 font-label-sm text-xs font-bold uppercase">
							<span class="material-symbols-outlined text-base">warning</span>
							<span>Choque de horario detectado ({nextScheduleComputed.conflicts.length} bloque{nextScheduleComputed.conflicts.length === 1 ? '' : 's'})</span>
						</div>
						<ul class="text-xs list-disc pl-5 space-y-0.5">
							{#each nextScheduleComputed.conflicts.slice(0, 5) as c}
								<li>{c}</li>
							{/each}
						</ul>
					</div>
				{/if}

				<!-- Selector de Materias Habilitadas y Secciones de la Resolución -->
				<div class="p-space-md rounded-xl bg-surface-container-low border border-outline-variant/30 flex flex-col gap-space-sm">
					<div class="flex items-center justify-between flex-wrap gap-2">
						<span class="font-label-sm text-xs uppercase font-bold text-on-surface">
							Materias habilitadas con horario disponible ({nextSemesterOffers.length})
						</span>
						<span class="font-code-num text-xs text-secondary font-semibold">
							Seleccionadas: {nextScheduleComputed.activeSubjectsCount}
						</span>
					</div>

					{#if isLoadingNextSchedule}
						<p class="text-xs text-on-surface-variant animate-pulse">
							Consultando resolución oficial de horarios de clases...
						</p>
					{:else if nextSemesterOffers.length === 0}
						<p class="text-xs text-on-surface-variant">
							No se encontraron horarios habilitados para esta carrera en la resolución cargada. Probá simular aprobaciones en la pestaña <strong>Malla Dinámica</strong> o verificá que la carpeta <code>data/Horarios de clases/</code> tenga la resolución del periodo.
						</p>
					{:else}
						<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
							{#each nextSemesterOffers as offer (offer.subject.code)}
								{@const chosenSec = selectedNextSections[offer.subject.code]}
								<div class="p-2.5 rounded-lg border flex flex-col gap-1.5 transition-colors {chosenSec
									? 'bg-sky-500/10 border-sky-500/45'
									: 'bg-surface-container-lowest border-outline-variant/25'}">
									<div class="flex items-start justify-between gap-2">
										<div class="flex flex-col">
											<span class="font-label-sm text-xs font-bold text-on-surface leading-tight">
												{offer.subject.name}
											</span>
											<span class="font-code-num text-[10px] text-on-surface-variant">
												{#if offer.isElective}
													<span class="text-amber-700 dark:text-amber-300 font-semibold">Optativa</span> • Resolución {nextClassScheduleData?.periodo ?? ''}
												{:else}
													{offer.subject.semester}° Sem • {offer.subject.code}
												{/if}
											</span>
										</div>
										{#if chosenSec}
											<span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-800 dark:text-sky-300 font-code-num text-[10px] font-bold">
												Sec. {chosenSec}
											</span>
										{/if}
									</div>
									<div class="flex flex-wrap gap-1.5">
										{#each offer.sectionKeys as sec}
											<button
												type="button"
												onclick={() => toggleNextSection(offer.subject.code, sec)}
												class="px-2 py-0.5 rounded text-[11px] font-code-num font-semibold border cursor-pointer transition-all {chosenSec === sec
													? 'bg-primary text-on-primary border-primary shadow-xs'
													: 'bg-surface-container-low text-on-surface-variant border-outline-variant/35 hover:border-secondary hover:text-on-surface'}"
											>
												Sec. {sec} ({offer.sections[sec].length})
											</button>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Grilla Horaria del Próximo Semestre -->
				<div class="overflow-x-auto">
					<table class="w-full border-collapse min-w-[760px]">
						<thead>
							<tr class="border-b border-outline-variant/30">
								<th class="py-2 px-2 text-left font-label-sm text-xs uppercase text-outline w-32">Horario</th>
								{#each DAYS as day}
									<th class="py-2 px-2 text-center font-label-sm text-xs uppercase text-on-surface">{day}</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each TIME_SLOTS as slot}
								<tr class="border-b border-outline-variant/15">
									<td class="py-2 px-2 font-code-num text-xs text-on-surface-variant whitespace-nowrap font-semibold">
										{slot}
									</td>
									{#each DAYS as day}
										{@const key = `${day}|${slot}`}
										{@const entries = nextScheduleComputed.grid[key] ?? []}
										{@const isConflict = new Set(entries.map((e) => e.subjectCode)).size > 1}
										<td class="p-1 align-top">
											<div
												class="w-full min-h-[54px] p-1.5 rounded-lg border flex flex-col gap-1 {isConflict
													? 'bg-red-500/20 border-red-500/60'
													: entries.length > 0
														? entries[0].type === 'Laboratorio'
															? 'bg-emerald-500/15 border-emerald-500/40'
															: entries[0].type === 'Práctica'
																? 'bg-amber-500/15 border-amber-500/40'
																: 'bg-sky-500/15 border-sky-500/40'
														: 'bg-surface-container-low/40 border-dashed border-outline-variant/20'}"
											>
												{#each entries as entry}
													<div class="flex flex-col">
														<span class="font-label-sm text-[11px] font-bold text-on-surface leading-tight line-clamp-2">
															{entry.subject}
														</span>
														<span class="font-code-num text-[10px] text-on-surface-variant">
															{entry.type} • Sec. {entry.section}
														</span>
														<span class="font-code-num text-[10px] {isConflict ? 'text-red-700 dark:text-red-300 font-bold' : 'text-secondary font-semibold'}">
															{entry.exactTime}
														</span>
													</div>
												{/each}
											</div>
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
			{/if}
		</div>

	<!-- ==================== TAB 3: ÁBACO DE NOTAS INTERACTIVO ==================== -->
	{:else}
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
			<!-- Controles y Resultado Instantáneo -->
			<div class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-space-md">
				<div class="flex items-center justify-between gap-2">
					<div>
						<h2 class="font-headline-sm text-headline-sm font-bold text-on-surface">
							Calculadora Ábaco Vigente FIUNA
						</h2>
						<p class="font-body-sm text-xs text-on-surface-variant">
							Escala oficial en porcentajes (%) • Proceso ≥ 50% y Final ≥ 40%
						</p>
					</div>
					<span class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-code-num text-xs font-bold shrink-0">
						Escala %
					</span>
				</div>

				<div class="flex flex-col gap-3">
					<label class="flex flex-col gap-1.5">
						<div class="flex items-center justify-between text-xs font-semibold gap-2">
							<span class="text-on-surface">Evaluación de Proceso (0–100%)</span>
							<div class="flex items-center gap-1">
								<input
									type="number"
									min="0"
									max="100"
									step="1"
									bind:value={procesoPctInput}
									class="w-16 px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant/40 text-right font-code-num text-xs font-bold text-secondary focus:outline-none focus:ring-1 focus:ring-secondary"
								/>
								<span class="font-code-num text-xs font-bold text-secondary">%</span>
							</div>
						</div>
						<input
							type="range"
							min="0"
							max="100"
							step="1"
							bind:value={procesoPctInput}
							class="w-full accent-secondary cursor-pointer"
						/>
						{#if effectiveProcesoPct < 50}
							<span class="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
								Por debajo de 50%: asignatura no habilitada para rendir examen final.
							</span>
						{/if}
					</label>

					<label class="flex flex-col gap-1.5">
						<div class="flex items-center justify-between text-xs font-semibold gap-2">
							<span class="text-on-surface">Examen Final (0–100%)</span>
							<div class="flex items-center gap-1">
								<input
									type="number"
									min="0"
									max="100"
									step="1"
									bind:value={finalPctInput}
									class="w-16 px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant/40 text-right font-code-num text-xs font-bold text-secondary focus:outline-none focus:ring-1 focus:ring-secondary"
								/>
								<span class="font-code-num text-xs font-bold text-secondary">%</span>
							</div>
						</div>
						<input
							type="range"
							min="0"
							max="100"
							step="1"
							bind:value={finalPctInput}
							class="w-full accent-secondary cursor-pointer"
						/>
						{#if effectiveFinalPct < 40}
							<span class="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
								Por debajo de 40% en el Examen Final: calificación automática 1.
							</span>
						{/if}
					</label>
				</div>

				<!-- Resultado Grande -->
				<div class="p-space-md rounded-xl border flex items-center justify-between {gradeColorClass(abacoGrade)}">
					<div class="flex flex-col">
						<span class="font-label-sm text-xs uppercase font-bold opacity-85">Nota Final Obtenida</span>
						<span class="font-body-sm text-xs mt-0.5">
							Proceso {effectiveProcesoPct}% • Final {effectiveFinalPct}%
						</span>
					</div>
					<span class="font-headline-xl text-4xl font-bold font-code-num">
						{abacoGrade}
					</span>
				</div>

				<!-- Exoneración -->
				<div class="p-space-sm rounded-lg bg-surface-container-low flex flex-col gap-1 text-xs">
					<span class="font-bold text-on-surface uppercase tracking-wider text-[11px]">
						Exoneración por Proceso ({effectiveProcesoPct}%)
					</span>
					<div class="flex items-center justify-between">
						<span class="text-on-surface-variant">Ciclo Básico (CB):</span>
						<strong class="font-code-num text-on-surface">
							{abacoExon.cicloBasico ? `Exonera con Nota ${abacoExon.cicloBasico}` : 'No exonera (< 71%)'}
						</strong>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-on-surface-variant">Ciclo Profesional (CP):</span>
						<strong class="font-code-num text-on-surface">
							{abacoExon.cicloProfesional ? `Exonera con Nota ${abacoExon.cicloProfesional}` : 'No exonera (< 81%)'}
						</strong>
					</div>
				</div>

				<!-- Mínimo necesario en Final para cada Nota -->
				<div class="grid grid-cols-4 gap-2">
					{#each ([2, 3, 4, 5] as const) as g}
						{@const sc = abacoProjection.scenarios[g]}
						<div class="p-2 rounded-lg bg-surface-container-low text-center flex flex-col">
							<span class="text-[10px] font-bold uppercase text-outline">Nota {g}</span>
							<span class="font-code-num text-sm font-bold text-primary mt-0.5">
								{sc.minFinalPercent !== null ? `${sc.minFinalPercent}%` : 'N/A'}
							</span>
						</div>
					{/each}
				</div>
			</div>

			<!-- Matriz Visual del Ábaco Vigente FIUNA -->
			<div class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-space-sm">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h3 class="font-label-md text-label-md font-bold text-on-surface">
						Matriz del Ábaco Vigente FIUNA (Evaluación de Proceso % vs Examen Final %)
					</h3>
					<span class="font-code-num text-xs text-outline">Eje X: Proceso (%) • Eje Y: Final (%)</span>
				</div>
				<div class="overflow-x-auto">
					<table class="w-full border-collapse font-code-num text-xs text-center">
						<thead>
							<tr>
								<th class="p-1.5 text-left text-outline">Final \ Proc.</th>
								{#each ABACO_SAMPLE_PROCESS as p}
									<th class="p-1.5 {Math.abs(effectiveProcesoPct - p) <= 2 ? 'text-primary font-bold underline' : 'text-on-surface-variant'}">
										{p}%
									</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each ABACO_SAMPLE_FINAL as f}
								<tr>
									<td class="p-1.5 text-left font-semibold {Math.abs(effectiveFinalPct - f) <= 2 ? 'text-primary underline' : 'text-on-surface-variant'}">
										{f}%
									</td>
									{#each ABACO_SAMPLE_PROCESS as p}
										{@const g = evaluateFiunaAbacoGrade(p, f)}
										{@const isNear = Math.abs(effectiveProcesoPct - p) <= 2 && Math.abs(effectiveFinalPct - f) <= 2}
										<td class="p-1">
											<button
												type="button"
												onclick={() => {
													procesoPctInput = p;
													finalPctInput = f;
												}}
												title="Proceso {p}% • Final {f}% → Nota {g}"
												class="inline-flex w-7 h-6 items-center justify-center rounded border text-[11px] font-bold cursor-pointer transition-transform hover:scale-105 {gradeColorClass(g)} {isNear ? 'ring-2 ring-primary scale-110' : ''}"
											>
												{g}
											</button>
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
						<tfoot class="border-t-2 border-outline-variant/40">
							<tr>
								<td class="p-1.5 text-left font-bold text-on-surface-variant text-[11px]">Exon. CB</td>
								{#each ABACO_SAMPLE_PROCESS as p}
									{@const cb = evaluateFiunaExoneration(p).cicloBasico ?? 1}
									<td class="p-1">
										<span class="inline-flex w-7 h-6 items-center justify-center rounded border text-[11px] font-bold {gradeColorClass(cb)}">
											{cb}
										</span>
									</td>
								{/each}
							</tr>
							<tr>
								<td class="p-1.5 text-left font-bold text-on-surface-variant text-[11px]">Exon. CP</td>
								{#each ABACO_SAMPLE_PROCESS as p}
									{@const cp = evaluateFiunaExoneration(p).cicloProfesional ?? 1}
									<td class="p-1">
										<span class="inline-flex w-7 h-6 items-center justify-center rounded border text-[11px] font-bold {gradeColorClass(cp)}">
											{cp}
										</span>
									</td>
								{/each}
							</tr>
						</tfoot>
					</table>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	/* Scrollbar horizontal nativo visible (sobrescribe el display:none global del layout) */
	.malla-scroll-x {
		scrollbar-width: auto;
		scrollbar-color: rgba(100, 116, 139, 0.55) rgba(148, 163, 184, 0.16);
	}
	.malla-scroll-x::-webkit-scrollbar {
		display: block !important;
		height: 12px;
	}
	.malla-scroll-x::-webkit-scrollbar-track {
		background: rgba(148, 163, 184, 0.18);
		border-radius: 9999px;
	}
	.malla-scroll-x::-webkit-scrollbar-thumb {
		background: rgba(100, 116, 139, 0.6);
		border-radius: 9999px;
		border: 2px solid transparent;
		background-clip: content-box;
	}
	.malla-scroll-x::-webkit-scrollbar-thumb:hover {
		background: rgba(56, 189, 248, 0.85);
		background-clip: content-box;
	}
</style>
