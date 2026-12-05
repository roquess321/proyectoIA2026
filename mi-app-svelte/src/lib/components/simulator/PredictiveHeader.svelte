<script lang="ts">
	import type {
		MLClassicMetadataItem,
		MLLstmMetadataItem,
		MLModelMetricsEntry,
		MLPredictResponse,
		MLSequentialPredictResponse,
		MLSeriesMetadataItem
	} from '../../services/types';
	import type { SubjectSimulation } from '../../types/simulator';

	export interface Props {
		subjects: SubjectSimulation[];
		selectedSubjectId: string;
		onSubjectChange: (id: string) => void;
		bestAuc?: number | null;
		sampleCount?: number | null;
		activeModelsCount?: number | null;
		isBackendLive?: boolean;
		activeModelLabel?: string;
		isSpecificModel?: boolean;
		classicMetadata?: MLClassicMetadataItem | null;
		seriesMetadata?: MLSeriesMetadataItem | null;
		lstmMetadata?: MLLstmMetadataItem | null;
		mlPrediction?: MLPredictResponse | null;
		mlSequential?: MLSequentialPredictResponse | null;
	}

	let {
		subjects,
		selectedSubjectId,
		onSubjectChange,
		bestAuc = null,
		sampleCount = null,
		activeModelsCount = null,
		isBackendLive = false,
		activeModelLabel = 'estatica (base)',
		isSpecificModel = false,
		classicMetadata = null,
		seriesMetadata = null,
		lstmMetadata = null,
		mlPrediction = null,
		mlSequential = null
	}: Props = $props();

	let showTrainingMetrics = $state(false);

	let aucDisplay = $derived(
		bestAuc !== null && bestAuc !== undefined ? `${(bestAuc * 100).toFixed(1)}%` : '--%'
	);
	let samplesDisplay = $derived(sampleCount !== null && sampleCount !== undefined ? sampleCount : '--');
	let modelsDisplay = $derived(activeModelsCount ?? 5);

	function fmtPct(val: number | undefined | null): string {
		if (val === undefined || val === null || Number.isNaN(val)) return '--';
		return `${(val * 100).toFixed(1)}%`;
	}

	interface ClassicRow {
		key: 'regresion_logistica' | 'arbol_decision' | 'random_forest';
		label: string;
		metrics: MLModelMetricsEntry | undefined;
		estimate: number | null;
	}

	let classicRows = $derived<ClassicRow[]>([
		{
			key: 'regresion_logistica',
			label: 'Regresión Logística',
			metrics: classicMetadata?.metricas?.regresion_logistica,
			estimate: mlPrediction?.probabilidades?.regresion_logistica?.probabilidad ?? null
		},
		{
			key: 'arbol_decision',
			label: 'Árbol de Decisión',
			metrics: classicMetadata?.metricas?.arbol_decision,
			estimate: mlPrediction?.probabilidades?.arbol_decision?.probabilidad ?? null
		},
		{
			key: 'random_forest',
			label: 'Random Forest',
			metrics: classicMetadata?.metricas?.random_forest,
			estimate: mlPrediction?.probabilidades?.random_forest?.probabilidad ?? null
		}
	]);

	let gbEstimate = $derived<number | null>(
		mlPrediction?.probabilidades?.ensamble_temporal_gb?.probabilidad ??
			mlSequential?.comparativa_modelos?.ensamble_clasico?.probabilidad ??
			null
	);

	let lstmEstimate = $derived<number | null>(
		mlPrediction?.probabilidades?.red_neuronal_lstm?.probabilidad ??
			mlSequential?.comparativa_modelos?.red_neuronal_lstm?.probabilidad ??
			null
	);

	let approvalRateDisplay = $derived(
		classicMetadata?.tasa_aprobacion_real !== undefined
			? fmtPct(classicMetadata.tasa_aprobacion_real)
			: '--'
	);
</script>

<div class="grid grid-cols-12 gap-space-md">
	<!-- Left Status & Subject Selector Banner -->
	<div
		class="col-span-12 lg:col-span-7 flex flex-col md:flex-row items-start md:items-center justify-between p-space-md bg-surface-container-lowest rounded-2xl border border-outline-variant/25 shadow-xs gap-space-md"
	>
		<div class="flex items-center gap-space-md">
			<div
				class="w-12 h-12 rounded-lg bg-primary-container text-secondary-fixed dark:text-[#b1c7f0] flex items-center justify-center shrink-0 shadow-sm"
			>
				<span class="material-symbols-outlined text-2xl">analytics</span>
			</div>
			<div class="flex flex-col">
				<div class="flex items-center gap-space-xs">
					<span
						class="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold"
					>
						Simulador Académico FIUNA
					</span>
				</div>
				<h1 class="font-headline-sm text-headline-sm text-on-surface font-bold tracking-tight">
					Simulador de Notas y Aprobación
				</h1>
			</div>
		</div>

		<div class="flex items-center gap-space-sm w-full md:w-auto">
			<label class="sr-only" for="subjectSelect">Seleccionar Cátedra</label>
			<div class="relative w-full md:w-80">
				<select
					id="subjectSelect"
					class="w-full bg-surface-container-low text-on-surface font-label-md text-label-md py-2.5 pl-3 pr-8 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-secondary cursor-pointer shadow-sm transition-colors border border-outline-variant/30"
					value={selectedSubjectId}
					onchange={(e) => onSubjectChange(e.currentTarget.value)}
				>
					{#each subjects as subject (subject.id)}
						<option value={subject.id}>
							{subject.name}
						</option>
					{/each}
				</select>
				<span
					class="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-base"
				>
					expand_more
				</span>
			</div>
		</div>
	</div>

	<!-- Quick Vital Cohort Card + Retrain & Toggle Metrics Buttons -->
	<div
		class="col-span-12 lg:col-span-5 bg-surface-container-lowest p-space-md rounded-2xl border border-outline-variant/25 shadow-xs flex flex-col justify-between gap-space-sm"
	>
		<div class="flex items-center justify-between gap-space-sm">
			<div class="flex flex-col min-w-0">
				<div class="flex items-center gap-1.5 flex-wrap">
					<span class="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
						Confiabilidad del Modelo IA
					</span>
					<span
						class="w-2 h-2 rounded-full {isBackendLive ? 'bg-emerald-500' : 'bg-amber-500'}"
						title={isBackendLive ? 'Conectado al servidor' : 'Sin conexión con el servidor'}
					></span>
					<span
						class="px-1.5 py-0.5 rounded font-label-sm text-[10px] font-semibold uppercase {isSpecificModel
							? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
							: 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}"
					>
						{isSpecificModel ? 'Modelo específico' : 'Base: estatica'}
					</span>
				</div>
				<div class="flex items-baseline gap-space-xs mt-0.5">
					<span class="font-headline-md text-headline-md font-bold text-primary font-code-num">
						{aucDisplay}
					</span>
					<span class="font-code-num text-code-num text-secondary font-semibold">
						N={samplesDisplay} registros
					</span>
				</div>
				<span class="font-body-sm text-body-sm text-outline truncate mt-0.5" title={activeModelLabel}>
					{modelsDisplay} modelos activos • {activeModelLabel}
				</span>
			</div>

			<div class="flex flex-col items-end gap-1.5 shrink-0">
				<button
					type="button"
					onclick={() => (showTrainingMetrics = !showTrainingMetrics)}
					class="w-full px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30 font-label-sm text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
					aria-expanded={showTrainingMetrics}
				>
					<span class="material-symbols-outlined text-sm text-secondary">monitoring</span>
					<span>{showTrainingMetrics ? 'Ocultar métricas' : 'Ver métricas'}</span>
					<span class="material-symbols-outlined text-sm">
						{showTrainingMetrics ? 'expand_less' : 'expand_more'}
					</span>
				</button>
			</div>
		</div>
	</div>

	<!-- Panel Desplegable de Métricas del Último Entrenamiento -->
	{#if showTrainingMetrics}
		<div
			class="col-span-12 bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/30 flex flex-col gap-space-md"
		>
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-space-xs border-b border-outline-variant/20">
				<div class="flex items-center gap-2">
					<span class="material-symbols-outlined text-primary text-xl">assessment</span>
					<div>
						<h3 class="font-label-md text-label-md font-bold text-on-surface">
							Estimación y Métricas por Modelo ({activeModelLabel})
						</h3>
						<p class="font-body-sm text-xs text-on-surface-variant">
							Probabilidad estimada actual y precisión histórica de cada modelo
						</p>
					</div>
				</div>

				<div class="flex items-center gap-2 flex-wrap">
					{#if mlPrediction?.resumen.probabilidad_modelos_clasicos != null && mlPrediction?.resumen.probabilidad_modelos_temporales != null}
						<span class="px-2.5 py-0.5 rounded bg-secondary-fixed/40 dark:bg-secondary-container/40 border border-secondary/30 font-code-num text-xs text-secondary font-semibold">
							Históricos: {mlPrediction.resumen.probabilidad_modelos_clasicos}% • Evolución: {mlPrediction.resumen.probabilidad_modelos_temporales}%
						</span>
					{:else if mlSequential}
						<span class="px-2.5 py-0.5 rounded bg-secondary-fixed/40 dark:bg-secondary-container/40 border border-secondary/30 font-code-num text-xs text-secondary font-semibold">
							Etapa {mlSequential.etapa_temporal} • {mlSequential.estado_trayectoria}
						</span>
					{/if}
					<span class="px-2 py-0.5 rounded bg-surface-container-low font-code-num text-xs text-on-surface">
						Muestras: <strong>{samplesDisplay}</strong>
					</span>
					<span class="px-2 py-0.5 rounded bg-surface-container-low font-code-num text-xs text-on-surface">
						Aprobación histórica: <strong>{approvalRateDisplay}</strong>
					</span>
				</div>
			</div>

			<div class="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
				<!-- Tabla 1: Modelos Clásicos -->
				<div class="lg:col-span-7 bg-surface-container-low p-space-sm rounded-lg flex flex-col gap-2">
					<div class="flex items-center justify-between">
						<span class="font-label-sm text-xs uppercase font-bold text-on-surface tracking-wider">
							Modelos Históricos
						</span>
						<span class="font-code-num text-[11px] text-secondary font-semibold">Estimación actual resaltada</span>
					</div>

					<div class="overflow-x-auto">
						<table class="w-full text-left border-collapse font-code-num text-xs">
							<thead>
								<tr class="border-b border-outline-variant/30 text-on-surface-variant">
									<th class="py-1.5 pr-2 font-semibold">Modelo</th>
									<th class="py-1.5 px-2 text-right font-bold text-secondary bg-secondary-fixed/25 dark:bg-secondary-container/25 rounded-t">
										Estimación
									</th>
									<th class="py-1.5 px-2 text-right font-semibold">Precisión</th>
									<th class="py-1.5 px-2 text-right font-semibold">Exactitud</th>
									<th class="py-1.5 pl-2 text-right font-semibold">F1</th>
								</tr>
							</thead>
							<tbody>
								{#each classicRows as row (row.key)}
									<tr class="border-b border-outline-variant/15 last:border-b-0">
										<td class="py-1.5 pr-2 font-body-sm font-semibold text-on-surface">
											{row.label}
										</td>
										<td class="py-1.5 px-2 text-right bg-secondary-fixed/20 dark:bg-secondary-container/20">
											{#if row.estimate !== null}
												<span
													class="inline-block px-2 py-0.5 rounded font-bold {row.estimate >= 50
														? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
														: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'}"
												>
													{row.estimate.toFixed(1)}%
												</span>
											{:else}
												<span class="text-outline">--</span>
											{/if}
										</td>
										<td class="py-1.5 px-2 text-right font-bold text-primary">
											{fmtPct(row.metrics?.auc_roc)}
										</td>
										<td class="py-1.5 px-2 text-right text-on-surface">
											{fmtPct(row.metrics?.accuracy)}
										</td>
										<td class="py-1.5 pl-2 text-right font-semibold text-secondary">
											{fmtPct(row.metrics?.f1)}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>

				<!-- Tabla 2: Modelos Secuenciales / Evolución por etapas -->
				<div class="lg:col-span-5 bg-surface-container-low p-space-sm rounded-lg flex flex-col gap-2">
					<div class="flex items-center justify-between">
						<span class="font-label-sm text-xs uppercase font-bold text-on-surface tracking-wider">
							Evolución por etapas
						</span>
						<span class="font-code-num text-[11px] text-secondary font-semibold">Estimación actual resaltada</span>
					</div>

					<div class="overflow-x-auto">
						<table class="w-full text-left border-collapse font-code-num text-xs">
							<thead>
								<tr class="border-b border-outline-variant/30 text-on-surface-variant">
									<th class="py-1.5 pr-2 font-semibold">Modelo</th>
									<th class="py-1.5 px-2 text-right font-bold text-secondary bg-secondary-fixed/25 dark:bg-secondary-container/25 rounded-t">
										Estimación
									</th>
									<th class="py-1.5 px-2 text-right font-semibold" title="Solo 1er Parcial">Solo P1</th>
									<th class="py-1.5 px-2 text-right font-semibold" title="1er Parcial + TP/Lab">P1 + TP</th>
									<th class="py-1.5 pl-2 text-right font-semibold" title="Proceso completo (P1 + TP + P2)">Completo</th>
								</tr>
							</thead>
							<tbody>
								<tr class="border-b border-outline-variant/15">
									<td class="py-1.5 pr-2 font-body-sm font-semibold text-on-surface">
										Gradient Boosting
									</td>
									<td class="py-1.5 px-2 text-right bg-secondary-fixed/20 dark:bg-secondary-container/20">
										{#if gbEstimate !== null}
											<span
												class="inline-block px-2 py-0.5 rounded font-bold {gbEstimate >= 50
													? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
													: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'}"
											>
												{gbEstimate.toFixed(1)}%
											</span>
										{:else}
											<span class="text-outline">--</span>
										{/if}
									</td>
									<td class="py-1.5 px-2 text-right text-on-surface">
										{fmtPct(seriesMetadata?.metricas?.hito_1_primer_parcial?.auc_roc)}
									</td>
									<td class="py-1.5 px-2 text-right text-on-surface">
										{fmtPct(seriesMetadata?.metricas?.hito_2_tp_taller?.auc_roc)}
									</td>
									<td class="py-1.5 pl-2 text-right font-bold text-primary">
										{fmtPct(seriesMetadata?.metricas?.hito_3_proceso_completo?.auc_roc)}
									</td>
								</tr>
								<tr>
									<td class="py-1.5 pr-2 font-body-sm font-semibold text-on-surface">
										Red Neuronal
									</td>
									<td class="py-1.5 px-2 text-right bg-secondary-fixed/20 dark:bg-secondary-container/20">
										{#if lstmEstimate !== null}
											<span
												class="inline-block px-2 py-0.5 rounded font-bold {lstmEstimate >= 50
													? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
													: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'}"
											>
												{lstmEstimate.toFixed(1)}%
											</span>
										{:else}
											<span class="text-outline">--</span>
										{/if}
									</td>
									<td class="py-1.5 px-2 text-right text-on-surface">
										{fmtPct(lstmMetadata?.metricas_por_hito?.hito_1_primer_parcial?.auc_roc)}
									</td>
									<td class="py-1.5 px-2 text-right text-on-surface">
										{fmtPct(lstmMetadata?.metricas_por_hito?.hito_2_tp_taller?.auc_roc)}
									</td>
									<td class="py-1.5 pl-2 text-right font-bold text-primary">
										{fmtPct(lstmMetadata?.metricas_por_hito?.hito_3_proceso_completo?.auc_roc)}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	{/if}
</div>
