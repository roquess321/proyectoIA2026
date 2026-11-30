<script lang="ts">
	import { authState } from "../../auth-state.svelte";

	export interface Props {
		cedula?: string;
		carrera?: string;
	}

	let { cedula, carrera }: Props = $props();

	let displayCedula = $derived(cedula || authState.user?.cedula || "16842-FIUNA");
	let displayCarrera = $derived(carrera || authState.user?.carrera || "Malla Curricular Plan 2013");
</script>

<div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
	<div class="flex flex-col gap-1">
		<div class="flex flex-wrap items-center gap-2">
			<span class="font-label-sm text-xs sm:text-label-sm uppercase tracking-wider text-secondary font-bold">
				{displayCarrera}
			</span>
			<span class="w-1.5 h-1.5 rounded-full bg-outline"></span>
			<span class="font-code-num text-xs sm:text-code-num text-on-surface-variant font-medium">
				C.I. / Matrícula: {displayCedula}
			</span>
		</div>
		<h1 class="font-headline-lg text-2xl sm:text-headline-lg text-primary tracking-tight font-bold">
			Historial Académico
		</h1>
		<p class="font-body-sm text-body-sm text-on-surface-variant">
			Registro oficial de calificaciones convalidadas y actas académicas de InsWeb.
		</p>
	</div>
</div>
