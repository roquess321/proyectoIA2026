<script lang="ts">
	import { academicState, navItems } from "../academic-state.svelte";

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
			class="h-16 flex items-center justify-between px-space-lg gap-space-sm bg-[#001026] dark:bg-[#0d182b] dark:border-b dark:border-slate-700/40 text-white"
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
						? 'bg-primary-container text-white dark:bg-[#132c4d] dark:text-[#d3e4fe] font-semibold shadow-sm'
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

	<!-- Footer sutil del Sidebar -->
	<div class="px-space-md py-space-sm border-t border-outline-variant/15 flex items-center justify-between text-on-surface-variant">
		<span class="font-label-sm text-label-sm text-on-surface-variant/80">FIUNA • UNA</span>
		<span class="font-code-num text-code-num text-xs opacity-70">v2.5.0</span>
	</div>
</aside>
