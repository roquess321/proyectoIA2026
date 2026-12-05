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
	import AcademicHistoryView from '../history/AcademicHistoryView.svelte';

	const initialCached = getCachedEstudiante(authState.user?.cedula);
	let hydrated = $state(false);
	let isLoading = $state(Boolean(authState.user?.cedula && !initialCached));
	let studentData = $state<EstudianteSummary | null>(initialCached);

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
</script>

<svelte:head>
	<title>Perfil e Historial - FIUNA Academic AI Suite</title>
</svelte:head>

<div class="flex flex-col w-full gap-space-lg">
	{#if !hydrated || (authState.isLoggedIn && isLoading && !studentData)}
		<div class="flex flex-col gap-space-md animate-pulse">
			<div class="h-28 rounded-2xl bg-surface-container-lowest border border-outline-variant/20"></div>
			<div class="h-72 rounded-2xl bg-surface-container-lowest border border-outline-variant/20"></div>
		</div>
	{:else}
		<!-- Ficha del estudiante con acceso directo a actualizar desde InsWeb -->
		<StatusBanner profile={dashboard.profile} />

		<!-- Historial Académico completo -->
		<AcademicHistoryView />
	{/if}
</div>
