<script lang="ts">
	import { academicState, navItems } from "../academic-state.svelte";
	import { authState } from "../auth-state.svelte";

	function handleNavClick(path: string): void {
		academicState.activeNav = path;
		academicState.closeMobileMenu();
	}
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && academicState.closeMobileMenu()} />

<!-- Backdrop / Overlay retráctil para escritorio y móvil -->
{#if academicState.isMobileMenuOpen}
	<div
		class="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 transition-opacity"
		onclick={() => academicState.closeMobileMenu()}
		onkeydown={(e) => e.key === "Escape" && academicState.closeMobileMenu()}
		tabindex="0"
		role="button"
		aria-label="Cerrar menú de navegación"
	></div>
{/if}

<aside
	class="fixed left-0 top-0 h-full w-68 bg-surface-container-lowest shadow-xl z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out {academicState.isMobileMenuOpen
		? 'translate-x-0'
		: '-translate-x-full'}"
>
	<div class="flex flex-col">
		<!-- Brand / Logo -->
		<div
			class="h-16 flex items-center justify-between px-space-lg gap-space-sm bg-primary dark:bg-[#0f172a] dark:border-b dark:border-slate-700/40 text-white"
		>
			<div class="flex items-center gap-space-sm">
				<img
					alt="Logo FIUNA Academic AI"
					class="h-9 w-9 object-contain"
					src="/favicon.png"
				/>
				<div class="flex flex-col">
					<span
						class="font-headline-sm text-headline-sm font-bold tracking-tight text-on-primary leading-none"
					>
						FIUNA
					</span>
					<span
						class="font-label-sm text-label-sm tracking-wider uppercase text-secondary-fixed opacity-90"
					>
						Academic AI Suite
					</span>
				</div>
			</div>

			<!-- Botón de cerrar menú -->
			<button
				type="button"
				class="p-1.5 rounded-lg hover:bg-white/15 text-on-primary transition-colors cursor-pointer"
				onclick={() => academicState.closeMobileMenu()}
				aria-label="Cerrar menú"
			>
				<span class="material-symbols-outlined text-xl">close</span>
			</button>
		</div>

		<!-- Nav Links (solo icono + título, sin descripción) -->
		<nav
			class="flex flex-col gap-1 px-space-md mt-space-md overflow-y-auto flex-1"
		>
			{#each navItems as item (item.path)}
				<a
					href={item.href}
					class="flex items-center gap-space-sm px-space-md py-2.5 rounded-lg text-left transition-all {academicState.activeNav ===
					item.path
						? 'bg-primary-container text-white dark:bg-[#1e3a5f] dark:text-[#dbeafe] font-semibold shadow-sm'
						: 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface dark:hover:bg-surface-container-high dark:hover:text-on-surface'}"
					onclick={() => handleNavClick(item.path)}
				>
					<span
						class="material-symbols-outlined text-lg {academicState.activeNav ===
						item.path
							? 'text-secondary-fixed dark:text-[#b1c7f0]'
							: ''}"
					>
						{item.icon}
					</span>
					<span class="font-label-md text-label-md">{item.title}</span>
				</a>
			{/each}
		</nav>
	</div>

	<!-- Sección inferior fija: Sincronizar InsWeb + Perfil e Historial -->
	<div class="border-t border-outline-variant/20 p-space-md flex flex-col gap-1.5">
		{#if authState.isLoggedIn && authState.user}
			<a
				href="/"
				onclick={() => handleNavClick("acceso-insweb")}
				class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-all {academicState.activeNav === 'acceso-insweb'
					? 'bg-primary-container text-white dark:bg-[#1e3a5f] dark:text-[#dbeafe] font-semibold shadow-sm'
					: 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface dark:hover:bg-surface-container-high'}"
			>
				<span class="material-symbols-outlined text-lg">cloud_sync</span>
				<span class="font-label-md text-sm">Sincronizar InsWeb</span>
			</a>
			<a
				href="/perfil"
				onclick={() => handleNavClick("perfil")}
				class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-all {academicState.activeNav === 'perfil'
					? 'bg-primary-container text-white dark:bg-[#1e3a5f] dark:text-[#dbeafe] font-semibold shadow-sm'
					: 'text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high'}"
			>
				<div
					class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 {academicState.activeNav === 'perfil'
						? 'bg-white/20 text-white'
						: 'bg-primary text-on-primary'}"
				>
					{authState.user.nombre.slice(0, 2).toUpperCase()}
				</div>
				<div class="flex flex-col min-w-0 flex-1">
					<span class="font-label-md text-sm font-semibold truncate leading-tight">
						{authState.user.nombre}
					</span>
					<span
						class="font-label-sm text-[11px] truncate {academicState.activeNav === 'perfil'
							? 'text-secondary-fixed opacity-90'
							: 'text-on-surface-variant'}"
					>
						Perfil e Historial
					</span>
				</div>
				<span class="material-symbols-outlined text-base opacity-70">chevron_right</span>
			</a>
		{:else}
			<a
				href="/"
				onclick={() => handleNavClick("acceso-insweb")}
				class="flex items-center gap-space-sm px-space-md py-2.5 rounded-lg transition-all {academicState.activeNav === 'acceso-insweb'
					? 'bg-primary-container text-white dark:bg-[#1e3a5f] dark:text-[#dbeafe] font-semibold shadow-sm'
					: 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface dark:hover:bg-surface-container-high'}"
			>
				<span class="material-symbols-outlined text-lg">account_circle</span>
				<span class="font-label-md text-label-md">Perfil / Acceder</span>
			</a>
		{/if}
	</div>
</aside>
