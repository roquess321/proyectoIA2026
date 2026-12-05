<script lang="ts">
	import { onMount } from 'svelte';
	import { academicState } from '../../academic-state.svelte';
	import { authState } from '../../auth-state.svelte';
	import {
		getCachedEstudiante,
		getEstudiante,
		type EstudianteSummary
	} from '../../services/scraper';
	import { buildDashboardData, type DashboardData } from '../../services/dashboard-stats';
	import StatusBanner from '../dashboard/StatusBanner.svelte';
	import StatCards from '../dashboard/StatCards.svelte';
	import AcademicHistoryView from '../history/AcademicHistoryView.svelte';

	const initialCached = getCachedEstudiante(authState.user?.cedula);
	let hydrated = $state(false);
	let isLoading = $state(Boolean(authState.user?.cedula && !initialCached));
	let studentData = $state<EstudianteSummary | null>(initialCached);
	let activeTab = $state<'historial' | 'cuenta'>('historial');

	const user = $derived(authState.user);

	async function loadProfileData(): Promise<void> {
		if (!user?.cedula) {
			studentData = null;
			return;
		}
		isLoading = true;
		try {
			studentData = await getEstudiante(user.cedula);
		} catch {
			studentData = null;
		} finally {
			isLoading = false;
		}
	}

	onMount(() => {
		hydrated = true;
		academicState.activeNav = 'perfil';
		if (user?.cedula) {
			void loadProfileData();
		}
	});

	$effect(() => {
		if (user?.cedula) {
			void loadProfileData();
		} else {
			studentData = null;
		}
	});

	let dashboard: DashboardData = $derived(buildDashboardData(studentData, user));
	let careerMetrics = $derived(
		dashboard.metrics.filter((m) => m.id === 'malla' || m.id === 'ppg')
	);
</script>

<svelte:head>
	<title>Perfil e Historial - FIUNA Academic AI Suite</title>
</svelte:head>

<div class="flex flex-col w-full gap-space-lg">
	{#if !hydrated || (authState.isLoggedIn && isLoading && !studentData)}
		<div class="flex flex-col gap-space-md animate-pulse">
			<div class="h-28 rounded-xl bg-surface-container-lowest border border-outline-variant/20"></div>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
				<div class="h-28 rounded-xl bg-surface-container-lowest border border-outline-variant/20"></div>
				<div class="h-28 rounded-xl bg-surface-container-lowest border border-outline-variant/20"></div>
			</div>
			<div class="h-72 rounded-xl bg-surface-container-lowest border border-outline-variant/20"></div>
		</div>
	{:else}
		<!-- Ficha del estudiante (movida desde Dashboard) -->
		<StatusBanner profile={dashboard.profile} />

		<!-- Métricas históricas de carrera (Malla Curricular y Promedio General) -->
		{#if careerMetrics.length > 0}
			<StatCards metrics={careerMetrics} />
		{/if}

		<!-- Selector de sección dentro de Perfil -->
		<div class="flex items-center gap-2 border-b border-outline-variant/25 pb-2">
			<button
				type="button"
				onclick={() => (activeTab = 'historial')}
				class="px-3.5 py-2 rounded-lg font-label-md text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer {activeTab === 'historial'
					? 'bg-primary text-on-primary shadow-xs'
					: 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'}"
			>
				<span class="material-symbols-outlined text-lg">history_edu</span>
				<span>Historial Académico</span>
			</button>
			<button
				type="button"
				onclick={() => (activeTab = 'cuenta')}
				class="px-3.5 py-2 rounded-lg font-label-md text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer {activeTab === 'cuenta'
					? 'bg-primary text-on-primary shadow-xs'
					: 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'}"
			>
				<span class="material-symbols-outlined text-lg">manage_accounts</span>
				<span>Cuenta e InsWeb</span>
			</button>
		</div>

		{#if activeTab === 'historial'}
			<AcademicHistoryView />
		{:else}
			<div class="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm border border-outline-variant/20 flex flex-col gap-space-md">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
					<div class="flex flex-col gap-0.5">
						<h3 class="font-headline-sm text-headline-sm font-bold text-on-surface">
							Sincronización con InsWeb
						</h3>
						<p class="font-body-sm text-body-sm text-on-surface-variant">
							Actualizá tus notas parciales, inscripciones y actas cuando se publiquen nuevas calificaciones.
						</p>
					</div>
					<a
						href="/"
						onclick={() => (academicState.activeNav = 'acceso-insweb')}
						class="px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-sm font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0"
					>
						<span class="material-symbols-outlined text-lg">cloud_sync</span>
						<span>{user?.isSynced ? 'Actualizar desde InsWeb' : 'Vincular InsWeb'}</span>
					</a>
				</div>

				{#if user}
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-space-sm pt-space-sm border-t border-outline-variant/20">
						<div class="p-space-sm rounded-lg bg-surface-container-low">
							<span class="font-label-sm text-xs text-on-surface-variant block">Estudiante</span>
							<strong class="font-body-md text-sm text-on-surface">{user.nombre}</strong>
						</div>
						<div class="p-space-sm rounded-lg bg-surface-container-low">
							<span class="font-label-sm text-xs text-on-surface-variant block">Cédula de Identidad</span>
							<strong class="font-code-num text-sm text-on-surface">{user.cedula}</strong>
						</div>
						<div class="p-space-sm rounded-lg bg-surface-container-low">
							<span class="font-label-sm text-xs text-on-surface-variant block">Estado InsWeb</span>
							<strong class="font-body-md text-sm {user.isSynced ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">
								{user.isSynced ? 'Vinculado' : 'Sin sincronizar'}
							</strong>
						</div>
					</div>

					<div class="pt-space-xs flex justify-end">
						<button
							type="button"
							onclick={() => authState.logout()}
							class="px-3.5 py-2 rounded-lg border border-error/40 text-error hover:bg-error/10 font-label-sm text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
						>
							<span class="material-symbols-outlined text-base">logout</span>
							<span>Cerrar Sesión</span>
						</button>
					</div>
				{/if}
			</div>
		{/if}
	{/if}
</div>
