<script lang="ts">
	import { onMount } from 'svelte';
	import { academicState } from '../academic-state.svelte';
	import { authState } from '../auth-state.svelte';
	import { getCurrentAcademicPeriod } from '../services/period';
	import {
		getCachedEstudiante,
		getEstudiante,
		getOfficialExamSchedule,
		type EstudianteSummary,
		type OfficialExamItem
	} from '../services/scraper';
	import {
		buildRecuperatorioAlerts,
		formatCountdown
	} from '../services/recuperatorio-alert';

	let dark = $state(false);
	const currentPeriod = getCurrentAcademicPeriod();

	let studentSummary = $state<EstudianteSummary | null>(null);
	let officialExams = $state<OfficialExamItem[]>([]);
	let nowMs = $state(Date.now());

	let recuperatorioAlerts = $derived(
		buildRecuperatorioAlerts(studentSummary, officialExams, nowMs)
	);
	let primaryAlert = $derived(recuperatorioAlerts[0] ?? null);
	let remainingMs = $derived(
		primaryAlert ? primaryAlert.deadlineTimestamp - nowMs : 0
	);
	let countdownText = $derived(
		primaryAlert ? formatCountdown(remainingMs) : ''
	);
	let isUrgent = $derived(
		primaryAlert !== null && remainingMs > 0 && remainingMs <= 24 * 60 * 60 * 1000
	);
	let isClosed = $derived(primaryAlert !== null && remainingMs <= 0);

	function formatDeadlineDate(ts: number): string {
		const dt = new Date(ts);
		const dd = String(dt.getDate()).padStart(2, '0');
		const mm = String(dt.getMonth() + 1).padStart(2, '0');
		const yyyy = dt.getFullYear();
		const hh = String(dt.getHours()).padStart(2, '0');
		const min = String(dt.getMinutes()).padStart(2, '0');
		return `${dd}/${mm}/${yyyy} ${hh}:${min} hs`;
	}

	let alertTooltip = $derived.by(() => {
		if (recuperatorioAlerts.length === 0) return '';
		return recuperatorioAlerts
			.map((a) => {
				const deadlineStr = formatDeadlineDate(a.deadlineTimestamp);
				return `${a.subjectName} (proceso ${a.procesoPct}%): inscripción hasta ${deadlineStr} · examen ${a.examDateIso} ${a.examTime}`;
			})
			.join('\n');
	});

	function applyTheme(): void {
		const html = document.documentElement;
		if (dark) {
			html.classList.add('dark');
		} else {
			html.classList.remove('dark');
		}
		localStorage.setItem('theme', dark ? 'dark' : 'light');
	}

	function toggleTheme(): void {
		dark = !dark;
	}

	onMount(() => {
		const saved = localStorage.getItem('theme');
		dark = saved === 'dark';
		applyTheme();
	});

	$effect(() => {
		applyTheme();
	});

	// Cargar datos del alumno y calendario oficial para detectar alertas de recuperatorio
	$effect(() => {
		const cedula = authState.user?.cedula;
		if (!cedula) {
			studentSummary = null;
			officialExams = [];
			return;
		}

		let cancelled = false;
		const cached = getCachedEstudiante(cedula);
		if (cached) {
			studentSummary = cached;
		}

		void (async () => {
			try {
				const [summaryRes, scheduleRes] = await Promise.all([
					getEstudiante(cedula),
					getOfficialExamSchedule(cedula)
				]);
				if (!cancelled) {
					studentSummary = summaryRes;
					officialExams = scheduleRes.examenes ?? [];
				}
			} catch {
				// Silencioso si el servidor no responde
			}
		})();

		return () => {
			cancelled = true;
		};
	});

	// Temporizador en vivo cada segundo mientras haya una alerta de recuperatorio activa
	$effect(() => {
		if (recuperatorioAlerts.length === 0) return;
		const timerId = window.setInterval(() => {
			nowMs = Date.now();
		}, 1000);
		return () => {
			window.clearInterval(timerId);
		};
	});
</script>

<header
	class="fixed top-0 left-0 right-0 h-16 bg-surface/90 border-b border-outline-variant/30 dark:border-surface-container-high/60 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:shadow-none z-40 flex items-center justify-between px-3 sm:px-space-md lg:px-space-lg transition-all"
>
	<div class="flex items-center gap-1 sm:gap-space-md">
		<!-- Botón Hamburguesa para abrir/cerrar barra lateral retráctil -->
		<button
			type="button"
			class="p-2 rounded-lg text-on-surface hover:bg-surface-container active:bg-surface-container-high transition-colors cursor-pointer mr-0.5"
			onclick={() => academicState.toggleMobileMenu()}
			aria-label="Abrir menú de navegación"
			title="Menú de navegación"
		>
			<span class="material-symbols-outlined text-2xl">menu</span>
		</button>

		<!-- Logo / Marca -->
		<div class="flex items-center gap-1.5 mr-1">
			<span class="font-headline-sm text-base font-bold text-primary dark:text-white leading-none">FIUNA</span>
			<span class="text-[10px] uppercase font-bold text-secondary px-1.5 py-0.5 rounded bg-secondary-fixed/60 dark:bg-secondary-container/40">AI</span>
		</div>

		<!-- Periodo Lectivo (Visible en pantallas medianas y grandes) -->
		<div class="hidden md:flex items-center gap-space-xs bg-surface-container-high px-space-sm py-1 rounded">
			<span class="material-symbols-outlined text-primary text-base">calendar_month</span>
			<span class="font-label-sm text-label-sm font-semibold text-on-surface">
				{currentPeriod.label}
			</span>
		</div>
	</div>

	{#if primaryAlert}
		<div
			role="status"
			title={alertTooltip}
			class="mx-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs min-w-0 max-w-[55vw] sm:max-w-[420px] lg:max-w-[520px] {isUrgent || isClosed
				? 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-200'
				: 'bg-amber-500/15 border-amber-500/40 text-amber-900 dark:text-amber-200'}"
		>
			<span class="material-symbols-outlined text-sm shrink-0 {isUrgent ? 'animate-pulse' : ''}">
				{isClosed ? 'event_busy' : 'timer'}
			</span>
			<span class="truncate font-medium">
				<span class="hidden sm:inline">Inscripción recup. </span>
				<strong class="font-semibold">{primaryAlert.shortName}</strong>:
			</span>
			<span class="font-code-num font-bold whitespace-nowrap shrink-0">
				{countdownText}
			</span>
			{#if recuperatorioAlerts.length > 1}
				<span
					class="px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/15 font-code-num text-[10px] font-bold shrink-0"
				>
					+{recuperatorioAlerts.length - 1}
				</span>
			{/if}
		</div>
	{/if}

	<div class="flex items-center gap-1 sm:gap-space-md">
		{#if authState.isLoggedIn && authState.user}
			<a
				href="/"
				onclick={() => (academicState.activeNav = 'acceso-insweb')}
				title={authState.user.isSynced ? 'Actualizar datos desde InsWeb' : 'Vincular con InsWeb'}
				class="px-2 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors flex items-center gap-1.5 font-label-sm text-xs font-semibold"
			>
				<span class="material-symbols-outlined text-lg {authState.user.isSynced ? 'text-secondary' : 'text-amber-500'}">
					cloud_sync
				</span>
				<span class="hidden lg:inline">InsWeb</span>
			</a>
		{/if}

		<!-- Botón de tema oscuro/claro -->
		<button
			class="p-space-xs rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
			title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
			type="button"
			onclick={toggleTheme}
		>
			<span class="material-symbols-outlined text-xl">
				{dark ? 'light_mode' : 'dark_mode'}
			</span>
		</button>

		<div class="h-6 w-px bg-surface-container-high hidden sm:block"></div>

		{#if authState.isLoggedIn && authState.user}
			<div class="flex items-center gap-1 sm:gap-space-sm pl-0.5 sm:pl-space-xs">
				<a
					href="/perfil"
					onclick={() => (academicState.activeNav = 'perfil')}
					class="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-container transition-colors"
					title="Ir a tu Perfil e Historial"
				>
					<div class="hidden sm:flex flex-col text-right">
						<span class="font-label-md text-label-md font-semibold text-on-surface leading-tight truncate max-w-[150px]">
							{authState.user.nombre}
						</span>
						<span class="font-label-sm text-label-sm text-on-surface-variant truncate max-w-[150px]">
							{authState.user.carrera}
						</span>
					</div>
					<div
						class="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs ring-2 ring-surface-container-high shrink-0"
					>
						{authState.user.nombre.slice(0, 2).toUpperCase()}
					</div>
				</a>
				<button
					type="button"
					class="p-space-xs rounded text-outline hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
					title="Cerrar Sesión"
					onclick={() => authState.logout()}
				>
					<span class="material-symbols-outlined text-lg">logout</span>
				</button>
			</div>
		{:else}
			<div class="flex items-center gap-1 sm:gap-space-sm pl-0.5 sm:pl-space-xs">
				<a
					href="/"
					class="px-2.5 sm:px-space-sm py-1 rounded bg-primary text-on-primary font-label-sm text-label-sm hover:bg-primary-container transition-colors shadow-sm whitespace-nowrap"
					onclick={() => (academicState.activeNav = 'acceso-insweb')}
				>
					Acceder
				</a>
			</div>
		{/if}
	</div>
</header>