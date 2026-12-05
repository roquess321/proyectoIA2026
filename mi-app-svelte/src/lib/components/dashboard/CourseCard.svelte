<script lang="ts">
	import { slide } from 'svelte/transition';
	import type { Course } from '../../types/academic';
	import { academicState } from '../../academic-state.svelte';
	import { goto } from '$app/navigation';

	interface Props {
		course: Course;
		onSimulatePlan?: (course: Course) => void;
	}

	let { course, onSimulatePlan }: Props = $props();

	let isExpanded = $state(false);
</script>

<div
	class="group flex flex-col rounded-2xl bg-surface-container-lowest border shadow-xs transition-all hover:shadow-sm relative overflow-hidden {course.hasAlertBorder
		? 'border-red-500/35 dark:border-red-400/40'
		: course.status === 'en_curso'
			? 'border-amber-500/35 dark:border-amber-400/35'
			: 'border-outline-variant/25'}"
>
	{#if course.hasAlertBorder}
		<div class="absolute left-0 top-0 bottom-0 w-1 bg-red-600 dark:bg-red-500"></div>
	{:else if course.status === 'en_curso'}
		<div class="absolute left-0 top-0 bottom-0 w-1 bg-amber-500 dark:bg-amber-400"></div>
	{/if}

	<button
		type="button"
		aria-expanded={isExpanded}
		onclick={() => (isExpanded = !isExpanded)}
		class="w-full text-left p-space-md flex items-center justify-between gap-3 cursor-pointer hover:bg-surface-container-low/60 transition-colors {course.hasAlertBorder ||
		course.status === 'en_curso'
			? 'pl-5'
			: ''}"
	>
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-1 min-w-0">
			<div class="min-w-0">
				<div class="flex items-center gap-space-xs">
					<span
						class="font-label-sm text-label-sm font-semibold {course.hasAlertBorder
							? 'text-error'
							: 'text-secondary'} font-code-num"
					>
						{course.code}
					</span>
					<span class="text-outline-variant">•</span>
					<span class="font-label-sm text-label-sm text-on-surface-variant truncate">
						{course.professor}
					</span>
				</div>
				<h3 class="font-headline-sm text-headline-sm text-on-surface font-bold mt-0.5 truncate">
					{course.name}
				</h3>
			</div>

			<!-- Status badge -->
			{#if course.statusBadge.type === 'error'}
				<span
					class="inline-flex items-center gap-1.5 rounded bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300/70 dark:border-red-500/40 px-2.5 py-1 font-label-sm text-label-sm font-semibold self-start sm:self-center shrink-0"
				>
					{#if course.statusBadge.icon}
						<span class="material-symbols-outlined text-xs">{course.statusBadge.icon}</span>
					{/if}
					{course.statusBadge.text}
				</span>
			{:else if course.status === 'en_curso'}
				<span
					class="inline-flex items-center gap-1.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40 px-2.5 py-1 font-label-sm text-label-sm font-semibold self-start sm:self-center shrink-0"
				>
					{#if course.statusBadge.dot}
						<span class="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400"></span>
					{/if}
					{course.statusBadge.text}
				</span>
			{:else if course.statusBadge.type === 'highest'}
				<span
					class="inline-flex items-center gap-1.5 rounded bg-surface-container-highest px-2.5 py-1 font-label-sm text-label-sm font-semibold text-primary self-start sm:self-center shrink-0"
				>
					{#if course.statusBadge.icon}
						<span class="material-symbols-outlined text-xs text-secondary">
							{course.statusBadge.icon}
						</span>
					{/if}
					{course.statusBadge.text}
				</span>
			{:else if course.statusBadge.type === 'secondary'}
				<span
					class="inline-flex items-center gap-1.5 rounded bg-surface-container-low px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-secondary-container self-start sm:self-center shrink-0"
				>
					{#if course.statusBadge.dot}
						<span class="h-2 w-2 rounded-full bg-secondary"></span>
					{/if}
					{course.statusBadge.text}
				</span>
			{:else}
				<span
					class="inline-flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-surface self-start sm:self-center shrink-0"
				>
					{#if course.statusBadge.dot}
						<span class="h-2 w-2 rounded-full bg-secondary"></span>
					{/if}
					{course.statusBadge.text}
				</span>
			{/if}
		</div>

		<span
			class="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant group-hover:text-on-surface shrink-0 transition-colors"
			title={isExpanded ? 'Comprimir materia' : 'Expandir materia'}
		>
			<span class="material-symbols-outlined text-xl">
				{isExpanded ? 'expand_less' : 'expand_more'}
			</span>
		</span>
	</button>

	{#if isExpanded}
		<div transition:slide={{ duration: 180 }} class="px-space-md pb-space-md pt-0">
			<!-- Grades grid -->
			<div
				class="grid grid-cols-2 sm:grid-cols-4 gap-space-sm bg-surface-container-low p-space-sm rounded-lg {course.hasAlertBorder ||
				course.status === 'en_curso'
					? 'pl-3'
					: ''}"
			>
		{#each course.grades as grade, idx}
			<div class="flex flex-col">
				<span class="font-label-sm text-label-sm text-on-surface-variant">{grade.label}</span>

				{#if grade.isApproved}
					<span
						class="font-headline-sm text-headline-sm text-secondary font-bold flex items-center gap-1"
					>
						<span class="material-symbols-outlined text-base">check_circle</span>
						{grade.value}
					</span>
					<span class="font-label-sm text-label-sm text-on-surface-variant">{grade.subtext}</span>
				{:else if course.actionLink && idx === 3}
					<button
						type="button"
						class="font-label-sm text-label-sm text-secondary hover:underline font-semibold flex items-center gap-1 mt-1 text-left"
						onclick={() => {
							if (onSimulatePlan) {
								onSimulatePlan(course);
							} else {
								academicState.activeNav = 'agente-ia-pronosticos';
								goto('/agente-ia-pronosticos');
							}
						}}
					>
						<span class="material-symbols-outlined text-xs">tune</span>
						{course.actionLink.label}
					</button>
				{:else}
					<span
						class="font-headline-sm text-headline-sm font-bold font-code-num {grade.highlight &&
						course.hasAlertBorder
							? 'text-error'
							: 'text-on-surface'}"
					>
						{grade.value}
						{#if grade.max}
							<span class="text-body-sm font-normal text-on-surface-variant">/ {grade.max}</span>
						{/if}
					</span>
					<span
						class="font-label-sm text-label-sm {grade.highlight && course.hasAlertBorder
							? 'text-error font-semibold'
							: grade.subtext.includes('Faltan')
								? 'text-on-tertiary-container font-medium'
								: 'text-on-surface-variant'}"
					>
						{grade.subtext}
					</span>
				{/if}
			</div>
		{/each}
	</div>

	<!-- AI Prognosis Footer -->
	<div
		class="mt-space-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-space-xs text-on-surface-variant {course.hasAlertBorder
			? 'pl-2'
			: ''}"
	>
		<div
			class="flex items-center gap-1 font-body-sm text-body-sm {course.aiPrognosis.isCritical
				? 'text-error'
				: ''}"
		>
			<span
				class="material-symbols-outlined text-base {course.aiPrognosis.isCritical
					? 'text-error'
					: 'text-secondary'}"
			>
				{course.aiPrognosis.isCritical ? 'emergency' : 'psychology'}
			</span>
			<span>
				{course.aiPrognosis.text}
				<strong class="{course.aiPrognosis.isCritical ? '' : 'text-on-surface'} font-semibold">
					{course.aiPrognosis.highlightText}
				</strong>
			</span>
		</div>
		<span class="font-label-sm text-label-sm font-code-num text-outline">
			{course.accumulatedScore}
		</span>
	</div>
		</div>
	{/if}
</div>
