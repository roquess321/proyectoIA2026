<script lang="ts">
	import type { ExamEvent } from '../../types/academic';
	import { getCurrentAcademicPeriod } from '../../services/period';

	interface Props {
		exams: ExamEvent[];
		isLoading?: boolean;
		isOfficialSource?: boolean;
		sourceLabel?: string | null;
		periodCode?: string | null;
	}

	let {
		exams,
		isLoading = false,
		isOfficialSource = false,
		sourceLabel = null,
		periodCode = null
	}: Props = $props();
	const currentPeriod = getCurrentAcademicPeriod();
	let displayPeriod = $derived(periodCode || currentPeriod.code);
</script>

<div class="flex flex-col rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
	<div class="flex items-center justify-between pb-space-sm">
		<div class="flex items-center gap-space-xs">
			<span class="material-symbols-outlined text-secondary text-lg">event_upcoming</span>
			<h2 class="font-headline-sm text-headline-sm text-on-surface font-bold">
				Calendario de Exámenes
			</h2>
		</div>
		<span
			class="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded font-code-num"
		>
			FIUNA {displayPeriod}
		</span>
	</div>

	<div class="flex items-center justify-between gap-2 flex-wrap">
		<p class="font-body-sm text-body-sm text-on-surface-variant">
			Fechas de Parciales y Periodos Ordinarios de Finales según cronograma de Facultad.
		</p>
		{#if !isLoading}
			<span
				class="inline-flex items-center gap-1 px-2 py-0.5 rounded font-code-num text-[11px] font-semibold {isOfficialSource
					? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
					: 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}"
				title={sourceLabel || 'data/horarios_oficiales/calendario_examenes.json'}
			>
				<span class="material-symbols-outlined text-xs">
					{isOfficialSource ? 'folder_data' : 'schedule'}
				</span>
				{isOfficialSource ? 'Horario Oficial (Archivo)' : 'Referencia Simulada'}
			</span>
		{/if}
	</div>

	<!-- Exam Items List -->
	<div class="mt-space-md flex flex-col gap-space-sm">
		{#if isLoading}
			<div class="flex flex-col gap-2 animate-pulse">
				{#each [1, 2, 3] as _}
					<div class="h-16 rounded-lg bg-surface-container-low border border-outline-variant/20"></div>
				{/each}
			</div>
		{:else}
		{#each exams as exam (exam.id)}
			<div
				class="flex items-center justify-between p-space-sm rounded-lg {exam.urgency === 'critical'
					? 'bg-red-50/70 dark:bg-red-950/25 border border-red-300/60 dark:border-red-500/35'
					: exam.urgency === 'warning'
						? 'bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/60 dark:border-amber-500/35'
						: exam.urgency === 'final'
							? 'bg-surface-container-high'
							: 'bg-surface-container-low hover:bg-surface-container'} transition-colors"
			>
				<div class="flex items-center gap-space-sm">
					{#if exam.urgency === 'critical'}
						<div
							class="flex flex-col items-center justify-center h-12 w-12 rounded bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300 border border-red-300/80 dark:border-red-500/45 shadow-sm shrink-0"
						>
							<span class="font-label-sm text-label-sm font-bold uppercase leading-none">
								{exam.month}
							</span>
							<span class="font-headline-sm text-headline-sm font-bold font-code-num leading-tight">
								{exam.day}
							</span>
						</div>
					{:else if exam.urgency === 'warning'}
						<div
							class="flex flex-col items-center justify-center h-12 w-12 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/80 dark:border-amber-500/45 shadow-sm shrink-0"
						>
							<span class="font-label-sm text-label-sm font-bold uppercase leading-none">
								{exam.month}
							</span>
							<span class="font-headline-sm text-headline-sm font-bold font-code-num leading-tight">
								{exam.day}
							</span>
						</div>
					{:else if exam.urgency === 'final'}
						<div
							class="flex flex-col items-center justify-center h-12 w-12 rounded bg-primary text-on-primary shadow-sm shrink-0"
						>
							<span class="font-label-sm text-label-sm font-bold uppercase leading-none">
								{exam.month}
							</span>
							<span class="font-headline-sm text-headline-sm font-bold font-code-num leading-tight">
								{exam.day}
							</span>
						</div>
					{:else}
						<div
							class="flex flex-col items-center justify-center h-12 w-12 rounded bg-surface-container-lowest text-on-surface shadow-sm shrink-0"
						>
							<span
								class="font-label-sm text-label-sm font-bold text-secondary uppercase leading-none"
							>
								{exam.month}
							</span>
							<span class="font-headline-sm text-headline-sm font-bold font-code-num leading-tight">
								{exam.day}
							</span>
						</div>
					{/if}

					<div class="flex flex-col">
						<span class="font-label-md text-label-md font-semibold text-on-surface line-clamp-1">
							{exam.title}
						</span>
						<span
							class="font-body-sm text-body-sm {exam.urgency === 'critical'
								? 'text-red-700 dark:text-red-300 font-medium'
								: exam.urgency === 'warning'
									? 'text-amber-800 dark:text-amber-300 font-medium'
									: 'text-on-surface-variant'}"
						>
							{exam.subtitle}
						</span>
					</div>
				</div>

				<div class="flex flex-col items-end shrink-0">
					<span
						class="font-label-sm text-label-sm font-bold font-code-num {exam.urgency === 'critical'
							? 'text-red-700 dark:text-red-400'
							: exam.urgency === 'warning'
								? 'text-amber-700 dark:text-amber-300'
								: 'text-secondary'}"
					>
						{exam.daysRemaining} DÍAS
					</span>
					<span class="font-label-sm text-label-sm text-outline">{exam.time}</span>
				</div>
			</div>
		{/each}
		{/if}
	</div>

	<div class="mt-space-md pt-space-sm flex items-center justify-between">
		<span class="font-body-sm text-body-sm text-on-surface-variant">
			Sede San Lorenzo • Campus UNA
		</span>
		<button
			type="button"
			class="font-label-sm text-label-sm text-secondary hover:text-on-surface font-semibold hover:underline"
		>
			Descargar PDF
		</button>
	</div>
</div>
