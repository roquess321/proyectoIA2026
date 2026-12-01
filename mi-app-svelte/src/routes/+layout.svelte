<script lang="ts">
	import { onMount } from "svelte";
	import Sidebar from "#lib/components/Sidebar.svelte";
	import Header from "#lib/components/Header.svelte";
	import { academicState } from "../lib/academic-state.svelte";
	import type { LayoutProps } from "./$types";

	let { children }: LayoutProps = $props();

	onMount(() => {
		void academicState.checkBackendConnection();

		const intervalId = window.setInterval(() => {
			void academicState.checkBackendConnection();
		}, 30000);

		const handleOnline = () => {
			void academicState.checkBackendConnection();
		};
		const handleOffline = () => {
			academicState.backendOnline = false;
		};

		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);

		return () => {
			window.clearInterval(intervalId);
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	});
</script>

<div class="bg-background font-body-md text-on-surface min-h-screen">
	<!-- Barra lateral institucional -->
	<Sidebar />

	<!-- Contenedor principal con offset para el sidebar en pantallas grandes -->
	<div class="pl-0 lg:pl-72 transition-[padding] duration-300">
		<!-- Barra superior con usuario y estado -->
		<Header />

		<!-- Renderizado de la ruta actual con espacio superior suficiente para que el header fijo nunca se superponga -->
		<main
			class="w-full pt-20 sm:pt-20 lg:pt-24 pb-10 sm:pb-16 bg-background px-3 sm:px-space-md lg:px-space-lg min-h-screen"
		>
			{#if academicState.backendOnline === false}
				<div
					role="alert"
					class="mb-4 p-3.5 rounded-xl bg-error-container border border-error/40 text-on-error-container shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
				>
					<div class="flex items-start sm:items-center gap-2.5">
						<span class="material-symbols-outlined text-error text-xl shrink-0 mt-0.5 sm:mt-0">
							cloud_off
						</span>
						<div class="flex flex-col gap-0.5">
							<div class="flex flex-wrap items-center gap-2">
								<span
									class="px-1.5 py-0.5 rounded bg-error text-on-error font-code-num text-[11px] font-bold tracking-wide"
								>
									ERR_SERVER_OFFLINE
								</span>
								<strong class="font-label-md text-sm font-bold text-on-error-container">
									Servidor desconectado
								</strong>
							</div>
							<span class="font-body-sm text-xs text-on-error-container">
								No se pudo establecer conexión con el servidor backend. Las predicciones IA, el chat y la sincronización InsWeb no estarán disponibles hasta que vuelva a estar en línea.
							</span>
						</div>
					</div>
					<button
						type="button"
						disabled={academicState.isCheckingBackend}
						onclick={() => void academicState.checkBackendConnection()}
						class="px-3 py-1.5 rounded-lg bg-error text-on-error hover:opacity-90 font-label-sm text-xs font-semibold flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-60 transition-opacity"
					>
						<span
							class="material-symbols-outlined text-sm {academicState.isCheckingBackend
								? 'animate-spin'
								: ''}"
						>
							refresh
						</span>
						<span>{academicState.isCheckingBackend ? "Verificando..." : "Reintentar"}</span>
					</button>
				</div>
			{/if}

			{@render children()}
		</main>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
		overscroll-behavior: none;
	}
	:global(::-webkit-scrollbar) {
		display: none;
	}
</style>
