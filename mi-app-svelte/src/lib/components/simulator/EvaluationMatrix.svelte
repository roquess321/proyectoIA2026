<script lang="ts">
	import type { SubjectSimulation } from "../../types/simulator";

	export interface Props {
		subject: SubjectSimulation;
		p2Value: number;
		includeP2Projection?: boolean;
		onP2Change: (value: number) => void;
		onToggleP2Projection?: (enabled: boolean) => void;
	}

	let {
		subject,
		p2Value,
		includeP2Projection = true,
		onP2Change,
		onToggleP2Projection
	}: Props = $props();

	let p1Percentage = $derived(
		subject.p1 !== null && subject.p1Max > 0
			? Math.round((subject.p1 / subject.p1Max) * 100)
			: null
	);
	let labPercentage = $derived(
		subject.hasLab && subject.lab !== null && subject.labMax > 0
			? Math.round((subject.lab / subject.labMax) * 100)
			: null
	);
	let projectMaxVal = $derived(subject.projectMax ?? 100);
	let projectPercentage = $derived(
		subject.hasProject &&
			subject.project !== null &&
			subject.project !== undefined &&
			projectMaxVal > 0
			? Math.round((subject.project / projectMaxVal) * 100)
			: null
	);

	let isP2Locked = $derived(subject.p2 !== null);
	let displayedP2 = $derived(subject.p2 !== null ? subject.p2 : p2Value);

	function handleSliderInput(val: number): void {
		if (isP2Locked) return;
		if (!includeP2Projection && onToggleP2Projection) {
			onToggleP2Projection(true);
		}
		onP2Change(val);
	}
</script>

<div
	class="bg-surface-container-lowest p-4 sm:p-space-lg rounded-xl shadow-sm flex flex-col gap-space-md"
>
	<div
		class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-space-xs"
	>
		<div class="flex items-center gap-space-xs">
			<span class="material-symbols-outlined text-secondary text-xl"
				>tune</span
			>
			<h2
				class="font-headline-sm text-base sm:text-headline-sm text-on-surface font-semibold"
			>
				Matriz Paramétrica de Calificación
			</h2>
		</div>
		<span
			class="font-label-sm text-xs sm:text-label-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded self-start sm:self-auto"
		>
			{subject.catedra} • Escala 0–{subject.p1Max}
		</span>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
		<!-- Primer Parcial (Real de SQLite o Demo) -->
		<div
			class="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between"
		>
			<div class="flex items-center justify-between">
				<span
					class="font-label-md text-label-md font-semibold text-on-surface flex items-center gap-1.5"
				>
					<span>Primer Parcial (P1)</span>
					{#if subject.p1Weight}
						<span class="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary font-code-num text-[10px] font-bold">
							Peso {subject.p1Weight}%
						</span>
					{/if}
				</span>
				<span
					class="flex items-center gap-1 font-label-sm text-label-sm text-outline"
				>
					<span class="material-symbols-outlined text-sm">lock</span>
					InsWeb Sync
				</span>
			</div>
			<div class="my-space-md flex items-baseline justify-between gap-2">
				{#if subject.p1 !== null && p1Percentage !== null}
					<span
						class="font-headline-lg text-headline-lg font-bold text-primary font-code-num"
					>
						{subject.p1 < 10
							? `0${subject.p1.toFixed(1)}`
							: subject.p1.toFixed(1)}
						<span
							class="text-on-surface-variant font-normal text-headline-sm"
						>
							/ {subject.p1Max}
						</span>
					</span>
					<span
						class="px-2 py-0.5 rounded text-[11px] font-semibold {p1Percentage <
						60
							? 'bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-200'
							: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200'}"
					>
						{p1Percentage}% ({p1Percentage < 60 ? "Bajo" : "Óptimo"})
					</span>
				{:else}
					<div class="flex flex-col">
						<span class="font-headline-md text-headline-md font-bold text-on-surface-variant">
							Pendiente
						</span>
						<span class="text-xs text-outline">Sin nota en InsWeb</span>
					</div>
					<span
						class="px-2 py-0.5 rounded text-[11px] font-semibold bg-surface-container-high text-on-surface-variant"
					>
						Sin rendir
					</span>
				{/if}
			</div>
			<div
				class="flex items-center justify-between text-outline font-body-sm text-body-sm gap-2"
			>
				<span>{subject.p1Date}</span>
				<span class="font-code-num text-code-num"
					>Media ref. dataset: {subject.p1ClassAverage}/{subject.p1Max}</span
				>
			</div>
		</div>

		<!-- Laboratorio / Trabajo Práctico (Solo si la materia lo posee) -->
		<div
			class="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between"
		>
			<div class="flex items-center justify-between gap-2">
				<span
					class="font-label-md text-label-md font-semibold text-on-surface truncate flex items-center gap-1.5"
				>
					<span class="truncate">{subject.labLabel ?? "Laboratorio & TP"}</span>
					{#if subject.labWeight}
						<span class="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary font-code-num text-[10px] font-bold shrink-0">
							Peso {subject.labWeight}%
						</span>
					{/if}
				</span>
				<span
					class="flex items-center gap-1 font-label-sm text-label-sm {subject.hasLab ? 'text-secondary' : 'text-outline'} font-medium shrink-0"
				>
					<span class="material-symbols-outlined text-sm">
						{subject.hasLab ? "verified" : "block"}
					</span>
					{subject.hasLab ? "Registrado" : "No aplica"}
				</span>
			</div>
			<div class="my-space-md flex items-baseline justify-between gap-2">
				{#if !subject.hasLab}
					<div class="flex flex-col">
						<span class="font-headline-md text-headline-md font-bold text-on-surface-variant">
							No posee
						</span>
						<span class="text-xs text-outline">No aplica en esta materia</span>
					</div>
					<span
						class="px-2 py-0.5 rounded text-[11px] font-semibold bg-surface-container-high text-on-surface-variant"
					>
						Sin Lab/TP
					</span>
				{:else if subject.lab === null || labPercentage === null}
					<div class="flex flex-col">
						<span class="font-headline-md text-headline-md font-bold text-on-surface-variant">
							Pendiente
						</span>
						<span class="text-xs text-outline">
							{subject.labLabel ?? "TP / Laboratorio"} sin puntaje aún
						</span>
					</div>
					<span
						class="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200"
					>
						Pendiente
					</span>
				{:else}
					<span
						class="font-headline-lg text-headline-lg font-bold text-primary font-code-num"
					>
						{subject.lab < 10
							? `0${subject.lab.toFixed(1)}`
							: subject.lab.toFixed(1)}
						<span
							class="text-on-surface-variant font-normal text-headline-sm"
						>
							/ {subject.labMax}
						</span>
					</span>
					<span
						class="px-2 py-0.5 rounded text-[11px] font-semibold {labPercentage <
						60
							? 'bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-200'
							: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200'}"
					>
						{labPercentage}% ({labPercentage < 60 ? "Bajo" : "Óptimo"})
					</span>
				{/if}
			</div>
			<div
				class="flex items-center justify-between text-outline font-body-sm text-body-sm"
			>
				{#if !subject.hasLab}
					<span>Sin evaluaciones prácticas registradas en InsWeb</span>
				{:else}
					<span>{subject.labSessionsEvaluated} Registro(s) en periodo</span>
					<span class="font-code-num text-code-num">
						Pendientes: {subject.labPendingDeliveries}
					</span>
				{/if}
			</div>
		</div>

		{#if subject.hasProject}
			<!-- Proyecto (Real de InsWeb con su peso) -->
			<div
				class="md:col-span-2 bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between border border-secondary/20"
			>
				<div class="flex items-center justify-between gap-2">
					<span
						class="font-label-md text-label-md font-semibold text-on-surface flex items-center gap-1.5"
					>
						<span>{subject.projectLabel ?? "Proyecto"}</span>
						{#if subject.projectWeight}
							<span class="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary font-code-num text-[10px] font-bold">
								Peso {subject.projectWeight}%
							</span>
						{/if}
					</span>
					<span
						class="flex items-center gap-1 font-label-sm text-label-sm text-secondary font-medium shrink-0"
					>
						<span class="material-symbols-outlined text-sm">
							{subject.project !== null && subject.project !== undefined ? "verified" : "schedule"}
						</span>
						{subject.project !== null && subject.project !== undefined ? "InsWeb Sync" : "Pendiente"}
					</span>
				</div>
				<div class="my-space-sm flex items-baseline justify-between gap-2">
					{#if subject.project !== null && subject.project !== undefined && projectPercentage !== null}
						<span
							class="font-headline-lg text-headline-lg font-bold text-primary font-code-num"
						>
							{subject.project < 10
								? `0${subject.project.toFixed(1)}`
								: subject.project.toFixed(1)}
							<span
								class="text-on-surface-variant font-normal text-headline-sm"
							>
								/ {projectMaxVal}
							</span>
						</span>
						<span
							class="px-2 py-0.5 rounded text-[11px] font-semibold {projectPercentage <
							60
								? 'bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-200'
								: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200'}"
						>
							{projectPercentage}% ({projectPercentage < 60 ? "Bajo" : "Óptimo"})
						</span>
					{:else}
						<div class="flex flex-col">
							<span class="font-headline-md text-headline-md font-bold text-on-surface-variant">
								Pendiente
							</span>
							<span class="text-xs text-outline">Proyecto sin puntaje cargado aún en InsWeb</span>
						</div>
						<span
							class="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200"
						>
							Pendiente
						</span>
					{/if}
				</div>
				<div class="flex items-center justify-between text-outline font-body-sm text-body-sm gap-2">
					<span>Evaluación de Proyecto incluida en el cálculo de habilitación</span>
					{#if subject.procesoOficial !== null && subject.procesoOficial !== undefined}
						<span class="font-code-num text-code-num text-secondary font-semibold">
							Proceso oficial InsWeb: {subject.procesoOficial}%
						</span>
					{/if}
				</div>
			</div>
		{/if}

		<!-- Segundo Parcial (Simulador Slider - Full Width within subgrid) -->
		<div
			class="md:col-span-2 bg-surface-container-high/60 p-space-md rounded-lg flex flex-col gap-space-sm shadow-xs border border-outline-variant/30"
		>
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
				<div class="flex items-center gap-space-xs flex-wrap">
					<span
						class="material-symbols-outlined text-secondary text-lg"
						>{isP2Locked ? "lock" : "sliders"}</span
					>
					<span
						class="font-label-md text-label-md font-semibold text-on-surface"
					>
						Segundo Parcial (P2) - {isP2Locked ? "Nota Oficial Registrada" : "Proyección Dinámica"}
					</span>
					{#if subject.p2Weight}
						<span class="px-1.5 py-0.5 rounded bg-surface-container text-secondary font-code-num text-[10px] font-bold">
							Peso {subject.p2Weight}%
						</span>
					{/if}
				</div>
				<div class="flex flex-wrap items-center gap-2">
					{#if isP2Locked}
						<span
							class="flex items-center gap-1 font-label-sm text-label-sm text-outline bg-surface-container px-2 py-0.5 rounded"
						>
							<span class="material-symbols-outlined text-sm">lock</span>
							InsWeb Sync (Bloqueado)
						</span>
					{:else if !subject.hasOfficialWeights && onToggleP2Projection}
						<div class="inline-flex rounded-lg bg-surface-container p-0.5 border border-outline-variant/30">
							<button
								type="button"
								class="px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer {!includeP2Projection
									? 'bg-primary text-on-primary shadow-2xs'
									: 'text-on-surface-variant hover:text-on-surface'}"
								onclick={() => onToggleP2Projection(false)}
							>
								Evaluar solo P1 (Hito 1)
							</button>
							<button
								type="button"
								class="px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer {includeP2Projection
									? 'bg-secondary text-on-secondary shadow-2xs'
									: 'text-on-surface-variant hover:text-on-surface'}"
								onclick={() => onToggleP2Projection(true)}
							>
								Proyectar P2
							</button>
						</div>
					{/if}
					<span
						class="font-headline-sm text-headline-sm font-bold bg-primary-container px-2.5 py-0.5 rounded font-code-num text-secondary-fixed dark:text-[#b1c7f0]"
					>
						{includeP2Projection || isP2Locked ? `${displayedP2} / ${subject.p2Max}` : "Sin proyectar"}
					</span>
				</div>
			</div>

			<div class="py-2">
				<input
					type="range"
					min="0"
					max={subject.p2Max}
					step="1"
					disabled={isP2Locked}
					class="w-full h-2.5 bg-surface-container-highest rounded-lg appearance-none accent-secondary focus:outline-none {isP2Locked
						? 'opacity-55 cursor-not-allowed'
						: 'cursor-pointer'}"
					value={displayedP2}
					oninput={(e) =>
						handleSliderInput(parseFloat(e.currentTarget.value))}
				/>
				<div
					class="flex justify-between text-[11px] font-code-num text-outline mt-1.5 px-0.5 flex-wrap gap-1 {isP2Locked
						? 'opacity-50 pointer-events-none'
						: ''}"
				>
					{#if subject.p2Max === 100}
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(0)}>
							0 pts
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(40)}>
							40 pts
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(60)}>
							60 pts (60%)
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(80)}>
							80 pts
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(100)}>
							100 pts
						</button>
					{:else}
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(0)}>
							0 pts (Catastrófico)
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(10)}>
							10 pts (50%)
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(13)}>
							13 pts (Mín. Sugerido)
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(16)}>
							16 pts (Excelente)
						</button>
						<button type="button" disabled={isP2Locked} class="hover:text-secondary cursor-pointer transition-colors disabled:cursor-not-allowed" onclick={() => handleSliderInput(20)}>
							20 pts (Perfecto)
						</button>
					{/if}
				</div>
			</div>

			<div
				class="flex items-center justify-between bg-surface-container-lowest p-space-sm rounded-lg text-on-surface"
			>
				<span
					class="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1"
				>
					<span
						class="material-symbols-outlined text-base text-secondary"
						>{isP2Locked ? "verified" : "insights"}</span
					>
					Modo de Evaluación:
				</span>
				<span
					class="font-label-md text-label-md font-semibold text-secondary text-right"
				>
					{#if isP2Locked}
						Nota oficial sincronizada desde InsWeb (simulador bloqueado)
					{:else if subject.hasOfficialWeights}
						Aporta +{p2Value.toFixed(1)} pts al proceso total
					{:else if includeP2Projection}
						Escala real 0–100 (sin ponderación forzada 50/50)
					{:else}
						Modo Hito 1: evaluando solo con notas reales registradas
					{/if}
				</span>
			</div>
		</div>
	</div>
</div>
