<script lang="ts">
	import type { Course } from '../../types/academic';
	import CourseCard from './CourseCard.svelte';

	interface Props {
		courses: Course[];
		onSimulatePlan?: (course: Course) => void;
	}

	let { courses, onSimulatePlan }: Props = $props();

	type FilterMode = 'todas' | 'al_dia' | 'en_alerta' | 'criticas' | 'sin_notas';
	let filterMode = $state<FilterMode>('todas');

	function classifyCourse(course: Course): Exclude<FilterMode, 'todas'> {
		if (course.status === 'alerta' || course.statusBadge.type === 'error') {
			return 'criticas';
		}
		if (
			course.status === 'excelencia' ||
			course.status === 'habilitado' ||
			course.status === 'favorable'
		) {
			return 'al_dia';
		}
		if (course.statusBadge.text.toUpperCase().includes('ALERTA')) {
			return 'en_alerta';
		}
		return 'sin_notas';
	}

	let counts = $derived.by(() => {
		const res = {
			todas: courses.length,
			al_dia: 0,
			en_alerta: 0,
			criticas: 0,
			sin_notas: 0
		};
		for (const c of courses) {
			res[classifyCourse(c)] += 1;
		}
		return res;
	});

	let filteredCourses = $derived(
		filterMode === 'todas'
			? courses
			: courses.filter((c) => classifyCourse(c) === filterMode)
	);

	interface FilterOption {
		id: FilterMode;
		label: string;
		count: number;
		activeClass: string;
	}

	let filterOptions = $derived.by<FilterOption[]>(() => {
		const base: FilterOption[] = [
			{
				id: 'todas',
				label: 'Todas',
				count: counts.todas,
				activeClass: 'bg-primary text-on-primary border-primary'
			},
			{
				id: 'al_dia',
				label: 'Al día',
				count: counts.al_dia,
				activeClass: 'bg-secondary text-on-secondary border-secondary'
			},
			{
				id: 'en_alerta',
				label: 'En alerta',
				count: counts.en_alerta,
				activeClass: 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
			},
			{
				id: 'criticas',
				label: 'Críticas',
				count: counts.criticas,
				activeClass: 'bg-red-600 text-white border-red-600 dark:bg-red-500 dark:border-red-500'
			}
		];

		if (counts.sin_notas > 0) {
			base.push({
				id: 'sin_notas',
				label: 'Sin notas',
				count: counts.sin_notas,
				activeClass: 'bg-on-surface text-surface border-on-surface'
			});
		}

		return base;
	});
</script>

<div class="flex flex-col gap-space-md">
	<div
		class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container-lowest px-space-md py-3 rounded-2xl border border-outline-variant/25 shadow-xs"
	>
		<div class="flex items-center gap-space-xs shrink-0">
			<span class="material-symbols-outlined text-secondary text-lg">menu_book</span>
			<h2 class="font-headline-sm text-headline-sm text-on-surface font-bold">Cátedras En Curso</h2>
		</div>

		<div class="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Filtrar cátedras por estado">
			{#each filterOptions as opt (opt.id)}
				<button
					type="button"
					role="tab"
					aria-selected={filterMode === opt.id}
					onclick={() => (filterMode = opt.id)}
					class="px-2.5 py-1 rounded-full border font-label-sm text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 {filterMode === opt.id
						? opt.activeClass
						: 'bg-surface-container-low text-on-surface-variant border-outline-variant/30 hover:bg-surface-container hover:text-on-surface'}"
				>
					<span>{opt.label}</span>
					<span
						class="font-code-num text-[11px] px-1.5 py-0.2 rounded-full {filterMode === opt.id
							? 'bg-white/20'
							: 'bg-surface-container-high text-on-surface'}"
					>
						{opt.count}
					</span>
				</button>
			{/each}
		</div>
	</div>

	<!-- List of Course Cards -->
	{#if filteredCourses.length > 0}
		{#each filteredCourses as course (course.id)}
			<CourseCard {course} {onSimulatePlan} />
		{/each}
	{:else}
		<div
			class="rounded-xl bg-surface-container-lowest p-space-lg text-center border border-outline-variant/20 flex flex-col items-center gap-2"
		>
			<span class="material-symbols-outlined text-3xl text-outline">filter_list_off</span>
			<p class="font-body-sm text-body-sm text-on-surface-variant">
				No hay cátedras en esta categoría.
			</p>
			<button
				type="button"
				onclick={() => (filterMode = 'todas')}
				class="mt-1 px-3 py-1 rounded-full bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-xs font-semibold transition-colors cursor-pointer"
			>
				Ver todas
			</button>
		</div>
	{/if}
</div>
