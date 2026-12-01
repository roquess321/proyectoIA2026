<script lang="ts">
	import type {
		MLPredictResponse,
		MLModelProbability,
		MLSequentialPredictResponse
	} from '../../services/types';
	import type { SubjectSimulation } from '../../types/simulator';

	export interface Props {
		probability: number | null;
		totalProcess: number | null;
		subject?: SubjectSimulation;
		p2Value?: number;
		includeP2Projection?: boolean;
		mlPrediction?: MLPredictResponse | null;
		mlSequential?: MLSequentialPredictResponse | null;
		mlLoading?: boolean;
	}

	let {
		probability,
		totalProcess,
		subject,
		p2Value = 0,
		includeP2Projection = false,
		mlPrediction = null,
		mlSequential = null,
		mlLoading = false
	}: Props = $props();

	const circumference = 314.159;

	let strokeOffset = $derived(
		probability !== null
			? circumference - (circumference * Math.min(100, Math.max(0, probability))) / 100
			: circumference
	);

	let progressPercent = $derived(
		totalProcess !== null ? Math.min(100, Math.max(0, (totalProcess / 50) * 100)) : 0
	);

	let deltaHabilitacion = $derived(totalProcess !== null ? totalProcess - 30.0 : 0);

	// Promedio de proceso más visible (prioriza el Promedio Ponderado oficial de InsWeb)
	let displayedProceso = $derived.by((): { value: number; isOfficial: boolean; label: string } | null => {
		if (!subject) return null;
		if (subject.procesoOficial !== null && subject.procesoOficial !== undefined) {
			return {
				value: subject.procesoOficial,
				isOfficial: true,
				label: 'Promedio de proceso oficial (InsWeb)'
			};
		}
		if (
			subject.p1 !== null &&
			subject.p1Weight &&
			subject.p2Weight &&
			subject.labWeight &&
			subject.projectWeight &&
			subject.lab !== null &&
			subject.project !== null &&
			subject.project !== undefined
		) {
			const effectiveP2 = subject.p2 !== null ? subject.p2 : includeP2Projection ? p2Value : null;
			if (effectiveP2 !== null) {
				const totalW = subject.p1Weight + subject.p2Weight + subject.labWeight + subject.projectWeight;
				const val =
					Math.round(
						((subject.p1 * subject.p1Weight +
							effectiveP2 * subject.p2Weight +
							subject.lab * subject.labWeight +
							subject.project * subject.projectWeight) /
							totalW) *
							10
					) / 10;
				return {
					value: val,
					isOfficial: subject.p2 !== null,
					label: subject.p2 !== null ? 'Promedio de proceso ponderado' : 'Promedio de proceso proyectado'
				};
			}
		}
		const mlAvg =
			mlPrediction?.resumen?.analisis_serie_temporal?.puntos_acumulados_promedio ??
			mlSequential?.puntos_acumulados_promedio ??
			null;
		if (typeof mlAvg === 'number' && !Number.isNaN(mlAvg)) {
			return {
				value: Math.round(mlAvg * 10) / 10,
				isOfficial: false,
				label: 'Promedio de proceso estimado'
			};
		}
		return null;
	});

	let riskInfo = $derived.by(() => {
		if (mlLoading && probability === null) {
			return {
				label: 'Calculando...',
				chipClass:
					'bg-surface-container-high text-on-surface-variant border border-outline-variant/40',
				gaugeColor: 'text-outline'
			};
		}
		if (probability === null) {
			return {
				label: subject?.p1 === null ? 'Sin 1er Parcial aún' : 'Sin estimación',
				chipClass:
					'bg-surface-container-high text-on-surface-variant border border-outline-variant/40',
				gaugeColor: 'text-outline'
			};
		} else if (probability >= 75) {
			return {
				label: 'Muy buen camino',
				chipClass:
					'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50',
				gaugeColor: 'text-emerald-500'
			};
		} else if (probability >= 50) {
			return {
				label: 'Atención · Recuperable',
				chipClass:
					'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200 border border-amber-300 dark:border-amber-700/50',
				gaugeColor: 'text-amber-500'
			};
		} else {
			return {
				label: 'Necesita refuerzo',
				chipClass:
					'bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50',
				gaugeColor: 'text-rose-500'
			};
		}
	});

	let modelEntries = $derived.by(() => {
		if (!mlPrediction)
			return [] as Array<{ key: string; item: MLModelProbability; isTemporal: boolean }>;
		const entries: Array<{ key: string; item: MLModelProbability; isTemporal: boolean }> = [];
		for (const [key, item] of Object.entries(mlPrediction.probabilidades)) {
			if (item) {
				entries.push({
					key,
					item,
					isTemporal: key === 'ensamble_temporal_gb' || key === 'red_neuronal_lstm'
				});
			}
		}
		return entries;
	});
</script>

<div
	class="bg-surface-container-lowest p-4 sm:p-space-lg rounded-xl shadow-sm flex flex-col gap-space-md relative overflow-hidden"
>
	<div
		class="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-secondary-fixed/20 blur-2xl pointer-events-none"
	></div>

	<div class="flex flex-col md:flex-row gap-space-md sm:gap-space-lg items-center">
		<!-- Circular Gauge Chart -->
		<div class="relative w-44 h-44 flex items-center justify-center shrink-0">
			<svg class="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
				<!-- Background Track Circle -->
				<circle
					class="text-surface-container-high"
					cx="60"
					cy="60"
					fill="transparent"
					r="50"
					stroke="currentColor"
					stroke-width="10"
				></circle>
				<!-- Animated Probability Circle -->
				<circle
					class="{riskInfo.gaugeColor} transition-all duration-700 ease-out"
					cx="60"
					cy="60"
					fill="transparent"
					r="50"
					stroke="currentColor"
					stroke-dasharray={circumference}
					stroke-dashoffset={strokeOffset}
					stroke-linecap="round"
					stroke-width="10"
				></circle>
			</svg>

			<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
				<span class="font-headline-xl text-headline-xl leading-none font-bold text-primary">
					{probability !== null ? `${probability}%` : '--%'}
				</span>
				<span class="font-label-sm text-label-sm font-semibold tracking-wider uppercase text-outline mt-1">
					{#if mlLoading && probability === null}
						Calculando
					{:else if probability === null}
						{subject?.p1 === null ? 'Sin P1' : '--'}
					{:else if mlPrediction}
						Promedio IA
					{:else if mlSequential}
						Según avance
					{:else}
						Estimación
					{/if}
				</span>
			</div>
		</div>

		<!-- Metric Details & Trajectory -->
		<div class="flex flex-col gap-space-xs flex-1 w-full">
			<div class="flex flex-wrap items-center gap-space-xs">
				<span
					class="px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase shadow-xs {riskInfo.chipClass}"
				>
					{riskInfo.label}
				</span>
				<span class="font-code-num text-code-num text-on-surface-variant flex items-center gap-1">
					<span class="material-symbols-outlined text-xs text-secondary {mlLoading ? 'animate-spin' : ''}">
						{mlLoading ? 'sync' : mlPrediction || mlSequential ? 'psychology' : 'info'}
					</span>
					{#if mlLoading}
						Calculando estimación...
					{:else if mlPrediction}
						Estimación basada en 5 modelos de IA
					{:else if mlSequential}
						Proyección según tu avance ({mlSequential.hito})
					{:else if probability === null}
						Esperando nota del 1er Parcial
					{:else}
						Cálculo rápido local (sin conexión al servidor)
					{/if}
				</span>
			</div>

			<p class="font-body-md text-body-md text-on-surface leading-relaxed mt-1">
				{#if probability === null}
					Todavía no hay nota del 1er Parcial en InsWeb para estimar tus chances de aprobar.
				{:else if mlPrediction}
					{mlPrediction.resumen.diagnostico}
				{:else if mlSequential}
					{mlSequential.diagnostico}
				{:else}
					Ajustá la nota del 2do Parcial para ver cuánto necesitás para habilitar el examen final.
				{/if}
			</p>

			<!-- Micro Score Progress Bar (solo si la materia tiene pesos oficiales 50/50) o Resumen Fiel de Notas -->
			{#if subject?.hasOfficialWeights && totalProcess !== null}
				<div class="bg-surface-container-low p-space-sm rounded-lg flex flex-col gap-1.5 mt-space-xs">
					<div class="flex justify-between items-center text-on-surface font-label-sm text-label-sm">
						<span class="font-medium text-on-surface-variant">
							Puntaje de Proceso Acumulado (P1 + P2 + Lab)
						</span>
						<span class="font-code-num text-code-num font-bold text-primary">
							{totalProcess.toFixed(1)} / 50 Puntos
						</span>
					</div>

					<div class="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
						<div
							class="h-full bg-secondary rounded-full transition-all duration-300"
							style="width: {progressPercent}%"
						></div>
					</div>

					<div class="flex flex-col sm:flex-row sm:justify-between sm:items-center text-outline text-[11px] font-code-num gap-0.5">
						<span>Umbral Habilitación: 30.0 pts (60%)</span>
						{#if deltaHabilitacion >= 0}
							<span class="text-secondary font-semibold">
								+{deltaHabilitacion.toFixed(1)} pts margen de seguridad
							</span>
						{:else}
							<span class="text-rose-500 font-semibold">
								{deltaHabilitacion.toFixed(1)} pts (INSUFICIENTE - NO HABILITA)
							</span>
						{/if}
					</div>
				</div>
			{:else if subject}
				<div class="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/30 flex flex-col gap-2.5 mt-space-xs">
					{#if displayedProceso !== null}
						{@const proc = displayedProceso.value}
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-col">
								<span class="font-label-sm text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
									{displayedProceso.label}
								</span>
								<div class="flex items-baseline gap-2 mt-0.5">
									<span
										class="font-code-num text-2xl sm:text-3xl font-extrabold leading-none {proc >= 50
											? 'text-emerald-600 dark:text-emerald-400'
											: 'text-rose-600 dark:text-rose-400'}"
									>
										{proc.toFixed(1)}%
									</span>
									<span class="font-code-num text-xs text-outline">/ 100%</span>
								</div>
							</div>
							<span
								class="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 {proc >= 81
									? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/60'
									: proc >= 71
										? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/60'
										: proc >= 50
											? 'bg-sky-100 text-sky-900 dark:bg-sky-950/80 dark:text-sky-200 border border-sky-300 dark:border-sky-700/60'
											: 'bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-200 border border-rose-300 dark:border-rose-700/60'}"
							>
								<span class="material-symbols-outlined text-sm">
									{proc >= 71 ? 'workspace_premium' : proc >= 50 ? 'check_circle' : 'warning'}
								</span>
								{#if proc >= 81}
									Exonera (CB y CP)
								{:else if proc >= 71}
									Habilitado · Exonera CB
								{:else if proc >= 50}
									Habilitado para Final (≥ 50%)
								{:else}
									Por debajo del 50% mínimo
								{/if}
							</span>
						</div>

						<!-- Barra visual 0–100% con marca de habilitación en 50% -->
						<div class="relative w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
							<div
								class="h-full rounded-full transition-all duration-500 {proc >= 71
									? 'bg-emerald-500'
									: proc >= 50
										? 'bg-sky-500'
										: 'bg-rose-500'}"
								style="width: {Math.min(100, Math.max(0, proc))}%"
							></div>
							<div
								class="absolute top-0 bottom-0 left-1/2 w-0.5 bg-on-surface/50"
								title="Mínimo para habilitar examen final: 50%"
							></div>
						</div>
						<div class="flex items-center justify-between text-[11px] font-code-num text-outline -mt-1">
							<span>0%</span>
							<span class="font-semibold text-on-surface-variant">Mín. habilitación: 50%</span>
							<span>100%</span>
						</div>
					{/if}

					<!-- Desglose compacto de evaluaciones -->
					<div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-outline-variant/20 text-[11px] font-code-num">
						<span class="px-2 py-0.5 rounded bg-surface-container text-on-surface font-medium">
							1er Parcial: <strong>{subject.p1 !== null ? `${subject.p1}%` : 'Pendiente'}</strong>
						</span>
						<span class="px-2 py-0.5 rounded bg-surface-container text-on-surface font-medium">
							2do Parcial: <strong>{subject.p2 !== null ? `${subject.p2}%` : includeP2Projection ? `${p2Value}% (proy.)` : 'Pendiente'}</strong>
						</span>
						{#if subject.hasLab}
							<span class="px-2 py-0.5 rounded bg-surface-container text-on-surface font-medium">
								{subject.labLabel ?? 'Lab/TP'}: <strong>{subject.lab !== null ? `${subject.lab}%` : 'Pendiente'}</strong>
							</span>
						{/if}
						{#if subject.hasProject}
							<span class="px-2 py-0.5 rounded bg-surface-container text-on-surface font-medium">
								{subject.projectLabel ?? 'Proyecto'}: <strong>{subject.project !== null && subject.project !== undefined ? `${subject.project}%` : 'Pendiente'}</strong>
							</span>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- Desglose en tiempo real de los 5 modelos (cuando hay proceso completo) o 2 modelos temporales (GB + LSTM) -->
	{#if modelEntries.length > 0}
		<div class="pt-space-sm border-t border-outline-variant/20">
			<div class="flex items-center justify-between mb-2 flex-wrap gap-1">
				<span class="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
					Qué estima cada modelo de IA
				</span>
				{#if mlPrediction?.resumen.probabilidad_modelos_clasicos != null && mlPrediction?.resumen.probabilidad_modelos_temporales != null}
					<span class="font-code-num text-[11px] text-secondary font-semibold">
						Históricos: {mlPrediction.resumen.probabilidad_modelos_clasicos}% • Evolución: {mlPrediction.resumen.probabilidad_modelos_temporales}%
					</span>
				{/if}
			</div>
			<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
				{#each modelEntries as entry (entry.key)}
					<div
						class="p-2 rounded-lg border flex flex-col justify-between gap-1 {entry.isTemporal
							? 'bg-secondary-fixed/20 border-secondary/30 dark:bg-secondary-container/20'
							: 'bg-surface-container-low border-outline-variant/20'}"
					>
						<div class="flex items-center justify-between gap-1">
							<span class="text-[10px] font-bold uppercase tracking-wide {entry.isTemporal ? 'text-secondary' : 'text-outline'}">
								{entry.isTemporal ? 'Evolución' : 'Histórico'}
							</span>
							<span class="font-code-num text-xs font-bold {entry.item.probabilidad >= 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}">
								{entry.item.probabilidad.toFixed(1)}%
							</span>
						</div>
						<span class="text-[11px] font-semibold text-on-surface leading-tight truncate" title={entry.item.nombre}>
							{entry.item.nombre}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{:else if mlSequential?.comparativa_modelos}
		<div class="pt-space-sm border-t border-outline-variant/20">
			<div class="flex items-center justify-between mb-2 flex-wrap gap-1">
				<span class="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
					Estimación según tu evolución en el semestre
				</span>
				<span class="font-code-num text-[11px] text-secondary font-semibold">
					Etapa {mlSequential.etapa_temporal} • {mlSequential.estado_trayectoria}
				</span>
			</div>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
				<div class="p-2.5 rounded-lg border bg-secondary-fixed/20 border-secondary/30 dark:bg-secondary-container/20 flex items-center justify-between gap-2">
					<div class="flex flex-col min-w-0">
						<span class="text-[10px] font-bold uppercase tracking-wide text-secondary">
							Evolución de notas
						</span>
						<span class="text-xs font-semibold text-on-surface truncate">
							{mlSequential.comparativa_modelos.ensamble_clasico.modelo}
						</span>
					</div>
					<span class="font-code-num text-sm font-bold shrink-0 {mlSequential.comparativa_modelos.ensamble_clasico.probabilidad >= 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}">
						{mlSequential.comparativa_modelos.ensamble_clasico.probabilidad.toFixed(1)}%
					</span>
				</div>

				<div class="p-2.5 rounded-lg border bg-secondary-fixed/20 border-secondary/30 dark:bg-secondary-container/20 flex items-center justify-between gap-2">
					<div class="flex flex-col min-w-0">
						<span class="text-[10px] font-bold uppercase tracking-wide text-secondary">
							Red neuronal (LSTM)
						</span>
						<span class="text-xs font-semibold text-on-surface truncate">
							{mlSequential.comparativa_modelos.red_neuronal_lstm.modelo}
						</span>
					</div>
					<span class="font-code-num text-sm font-bold shrink-0 {mlSequential.comparativa_modelos.red_neuronal_lstm.probabilidad >= 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}">
						{mlSequential.comparativa_modelos.red_neuronal_lstm.probabilidad.toFixed(1)}%
					</span>
				</div>
			</div>
		</div>
	{/if}
</div>
