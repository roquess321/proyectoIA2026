import type { StudentProfile, MetricCard, Course, ExamEvent } from '../types/academic';

export const studentProfile: StudentProfile = {
	nombre: 'Estudiante FIUNA (Modo Demo)',
	estado: 'Activo',
	matricula: '2023-0482',
	carrera: 'Ingeniería Mecatrónica',
	plan: 'Plan 2023',
	semestre: '5to Semestre',
	avatarUrl:
		'https://lh3.googleusercontent.com/aida-public/AB6AXuA8ZitLRoQXGL27Mkmxr1owEdulcIbP6K5AGhoHAnFh5Jfmqzstvf6KVros7nfczyJlSb1psjZQsI15AKUCfyzB_teYDyRlG_wT2DIrL5J2FZgNrbvQsUOCsO_jC6YA_UY1-5j8HthtMr6Yw-ZQHEa1DiLMuDcw50H9mtoerm8Dvwuey6LCW6IJOnFYCi4OihAqT_qjwfBc80osfyVse8sCzVp-V9FCyBEoHCTqv3p2UDc_yD3wpB7P'
};

export const metricCards: MetricCard[] = [
	{
		id: 'ppg',
		title: 'Promedio PPG',
		value: '4.12',
		total: '5.00',
		icon: 'analytics',
		footerType: 'badge',
		badgeText: '+0.18 vs. corte anterior',
		badgeIcon: 'trending_up'
	},
	{
		id: 'creditos',
		title: 'Avance Malla',
		value: '34',
		total: '62 mat.',
		icon: 'donut_large',
		footerType: 'progress',
		progressPercent: 54.8,
		badgeText: '54.8% completado'
	},
	{
		id: 'malla',
		title: 'Malla Curricular',
		value: '34',
		unit: 'aprobadas',
		icon: 'fact_check',
		footerType: 'split',
		leftLabel: 'Faltantes: 28 materias',
		rightLabel: 'Plan 2023'
	},
	{
		id: 'carga',
		title: 'Carga Semestral',
		value: '5',
		unit: 'asignaturas',
		icon: 'layers',
		footerType: 'badge',
		badgeText: '5 modelos IA activos',
		badgeIcon: 'schedule'
	},
	{
		id: 'habilitaciones',
		title: 'Habilitaciones',
		value: '',
		icon: 'shield',
		footerType: 'alert',
		safeCount: 4,
		alertCount: 1,
		alertMessage: 'Atención en Mec. Materiales 1'
	}
];

export const courses: Course[] = [
	{
		id: 'mecanica-de-materiales-1',
		code: 'MM1-304',
		name: 'Mecánica de Materiales 1',
		professor: 'Prof. Ing. Martínez',
		status: 'alerta',
		hasAlertBorder: true,
		statusBadge: {
			text: 'ALERTA DE RIESGO',
			type: 'error',
			icon: 'report_problem'
		},
		grades: [
			{ label: 'Parcial 1', value: '42', max: '100', subtext: 'Bajo Umbral (<50%)', highlight: true },
			{ label: 'Parcial 2', value: 'Pendiente', subtext: 'Simular en IA', isPending: true },
			{ label: 'Lab / TP', value: '75', max: '100', subtext: 'Conforme' },
			{ label: 'Meta P2', value: '≥ 65%', subtext: 'Para habilitar (≥50%)', highlight: true }
		],
		actionLink: {
			label: 'Simular Plan',
			path: 'agente-ia-pronosticos'
		},
		aiPrognosis: {
			text: 'Pronóstico Crítico (IA):',
			highlightText: 'Requiere ≥65% en P2 para habilitar derecho a examen final',
			isCritical: true
		},
		accumulatedScore: 'Proceso Actual: 48.6% (Umbral 50%)'
	},
	{
		id: 'calculo-1',
		code: 'CAL-101',
		name: 'Cálculo 1',
		professor: 'Prof. Dr. Silva',
		status: 'en_curso',
		statusBadge: {
			text: 'EN CURSO',
			type: 'neutral',
			dot: true
		},
		grades: [
			{ label: 'Parcial 1', value: '58', max: '100', subtext: 'Sobre Umbral' },
			{ label: 'Parcial 2', value: 'Pendiente', subtext: 'Faltan 8 días', isPending: true },
			{ label: 'TP / Taller', value: '80', max: '100', subtext: '80% Aprobatorio' },
			{ label: 'Meta P2', value: '≥ 68%', subtext: 'Objetivo Nota 3–4', highlight: true }
		],
		aiPrognosis: {
			text: 'Pronóstico IA:',
			highlightText: 'Con ≥68% en P2 asegura habilitación holgada según Ábaco Vigente'
		},
		accumulatedScore: 'Proceso Actual: 62.4%'
	},
	{
		id: 'estatica',
		code: 'EST-201',
		name: 'Estática',
		professor: 'Prof. Ing. Galeano',
		status: 'habilitado',
		statusBadge: {
			text: 'HABILITADO PARA FINAL',
			type: 'secondary',
			dot: true
		},
		grades: [
			{ label: 'Parcial 1', value: '64', max: '100', subtext: '64% Ponderado' },
			{ label: 'Parcial 2', value: '72', max: '100', subtext: '72% Ponderado' },
			{ label: 'Taller / TP', value: '85', max: '100', subtext: 'Reglamentario' },
			{ label: 'Condición', value: 'Habilitado', subtext: 'Ábaco Vigente ≥50%', isApproved: true }
		],
		aiPrognosis: {
			text: 'Pronóstico IA FIUNA:',
			highlightText: 'Calificación Proyectada 3–4 (Opción Exoneración CB ≥71%)'
		},
		accumulatedScore: 'Proceso Oficial: 71.2%'
	},
	{
		id: 'geometria-descriptiva',
		code: 'GDE-102',
		name: 'Geometría Descriptiva',
		professor: 'Prof. Ing. Cardozo',
		status: 'favorable',
		statusBadge: {
			text: 'EN CURSO FAVORABLE',
			type: 'neutral',
			dot: true
		},
		grades: [
			{ label: 'Parcial 1', value: '52', max: '100', subtext: '52% Conforme' },
			{ label: 'Láminas / TP', value: '78', max: '100', subtext: 'Entrega Completa' },
			{ label: 'Parcial 2', value: 'Pendiente', subtext: 'Próxima semana', isPending: true },
			{ label: 'Meta P2', value: '≥ 64%', subtext: 'Habilitación segura', highlight: true }
		],
		aiPrognosis: {
			text: 'Pronóstico IA:',
			highlightText: 'Tendencia estable hacia habilitación en 1ra convocatoria'
		},
		accumulatedScore: 'Proceso Estimado: 58.0%'
	},
	{
		id: 'electricidad-y-magnetismo',
		code: 'EYM-205',
		name: 'Electricidad y Magnetismo',
		professor: 'Prof. Msc. Gómez',
		status: 'excelencia',
		statusBadge: {
			text: 'HABILITADO CON EXCELENCIA',
			type: 'highest',
			icon: 'star'
		},
		grades: [
			{ label: 'Parcial 1', value: '76', max: '100', subtext: '76% Destacado' },
			{ label: 'Parcial 2', value: '82', max: '100', subtext: '82% Óptimo' },
			{ label: 'Laboratorio', value: '92', max: '100', subtext: 'Excelente' },
			{ label: 'Proyección Final', value: 'Exonera (4)', subtext: 'Proceso ≥ 81%', highlight: true }
		],
		aiPrognosis: {
			text: 'Pronóstico IA:',
			highlightText: 'Candidato a Exoneración Directa con Nota 4–5 (Ábaco Vigente)'
		},
		accumulatedScore: 'Proceso Oficial: 81.6%'
	}
];

export const examEvents: ExamEvent[] = [
	{
		id: 'exam-1',
		month: 'NOV',
		day: '04',
		title: 'Mecánica de Materiales 1',
		subtitle: '2do Parcial • Aula E-12',
		daysRemaining: 6,
		time: '08:00 hs',
		urgency: 'critical'
	},
	{
		id: 'exam-2',
		month: 'NOV',
		day: '10',
		title: 'Cálculo 1',
		subtitle: '2do Parcial • Aula M-04',
		daysRemaining: 12,
		time: '14:00 hs',
		urgency: 'warning'
	},
	{
		id: 'exam-3',
		month: 'NOV',
		day: '18',
		title: 'Geometría Descriptiva',
		subtitle: '2do Parcial • Salón Central',
		daysRemaining: 20,
		time: '16:00 hs',
		urgency: 'normal'
	},
	{
		id: 'exam-4',
		month: 'DIC',
		day: '02',
		title: '1er Periodo Finales',
		subtitle: 'Estática / Electricidad y Magnetismo',
		daysRemaining: 34,
		time: '08:00 hs',
		urgency: 'final'
	}
];
