<script lang="ts">
    import { onMount } from "svelte";
    import { academicState } from "../lib/academic-state.svelte";
    import { authState } from "../lib/auth-state.svelte";
    import { goto } from "$app/navigation";
    import {
        loginLocalUser,
        registerLocalUser,
        linkInswebAccountStream,
        deleteUserData,
        type LinkInswebResult
    } from "../lib/services/auth";

    onMount(() => {
        academicState.activeNav = "acceso-insweb";
    });

    // Pestaña activa cuando no está autenticado: 'login' | 'register'
    let activeAuthTab = $state<"login" | "register">("login");
    const user = $derived(authState.user);

    // Formulario de Inicio de Sesión Local
    let loginIdentifier = $state("");
    let loginPassword = $state("");
    let isLoggingIn = $state(false);
    let loginError = $state<string | null>(null);

    // Formulario de Registro Local
    let regNombre = $state("");
    let regUsuario = $state("");
    let regCedula = $state("");
    let regPassword = $state("");
    let regConfirmPassword = $state("");
    let regCarrera = $state("Ingeniería Electromecánica");
    let isRegistering = $state(false);
    let registerError = $state<string | null>(null);

    // Formulario de Sincronización / Vinculación con InsWeb
    let inswebPin = $state("");
    let isSyncing = $state(false);
    let syncSuccess = $state(false);
    let syncError = $state<string | null>(null);
    let syncDetails = $state<LinkInswebResult | null>(null);
    let syncStatusText = $state("");

    // Eliminación permanente de datos de usuario (privacidad)
    let showDeletePanel = $state(false);
    let deletePassword = $state("");
    let isDeletingData = $state(false);
    let deleteError = $state<string | null>(null);
    let deleteSuccessMsg = $state<string | null>(null);

    const carrerasDisponibles = [
        "Ingeniería Civil",
        "Ingeniería Electromecánica",
        "Ingeniería Electrónica",
        "Ingeniería Geográfica y Ambiental",
        "Ingeniería Industrial",
        "Ingeniería Mecánica",
        "Ingeniería Mecatrónica"
    ];

    async function handleLoginSubmit(event: SubmitEvent): Promise<void> {
        event.preventDefault();
        if (isLoggingIn) return;

        loginError = null;
        deleteSuccessMsg = null;
        if (!loginIdentifier.trim() || !loginPassword) {
            loginError = "Por favor ingresa tu identificador (usuario o cédula) y contraseña.";
            return;
        }

        isLoggingIn = true;
        try {
            const res = await loginLocalUser({
                identificador: loginIdentifier.trim(),
                password: loginPassword
            });

            authState.login({
                id: res.id,
                usuario: res.usuario,
                cedula: res.cedula,
                nombre: res.nombre,
                carrera: res.carrera,
                isSynced: res.is_synced,
                lastSync: res.last_sync ? new Date(res.last_sync).toLocaleString() : null
            });

            loginPassword = "";
            if (res.is_synced) {
                setTimeout(() => {
                    academicState.activeNav = "dashboard";
                    goto("/dashboard");
                }, 600);
            }
        } catch (err: unknown) {
            loginError = err instanceof Error ? err.message : "Error al iniciar sesión local.";
        } finally {
            isLoggingIn = false;
        }
    }

    async function handleRegisterSubmit(event: SubmitEvent): Promise<void> {
        event.preventDefault();
        if (isRegistering) return;

        registerError = null;
        deleteSuccessMsg = null;

        const cleanCedula = regCedula.replace(/[^0-9]/g, "");
        if (!regNombre.trim() || !regUsuario.trim() || !cleanCedula || !regPassword) {
            registerError = "Todos los campos marcados son obligatorios.";
            return;
        }

        if (regPassword.length < 4) {
            registerError = "La contraseña debe contener al menos 4 caracteres.";
            return;
        }

        if (regPassword !== regConfirmPassword) {
            registerError = "Las contraseñas no coinciden.";
            return;
        }

        isRegistering = true;
        try {
            const res = await registerLocalUser({
                nombre: regNombre.trim(),
                usuario: regUsuario.trim(),
                cedula: cleanCedula,
                password: regPassword,
                carrera: regCarrera
            });

            authState.login({
                id: res.id,
                usuario: res.usuario,
                cedula: res.cedula,
                nombre: res.nombre,
                carrera: res.carrera,
                isSynced: res.is_synced,
                lastSync: null
            });

            regPassword = "";
            regConfirmPassword = "";
        } catch (err: unknown) {
            registerError = err instanceof Error ? err.message : "Error al registrar la cuenta local.";
        } finally {
            isRegistering = false;
        }
    }

    async function handleLinkInsweb(event: SubmitEvent): Promise<void> {
        event.preventDefault();
        if (isSyncing || !authState.user) return;

        syncError = null;
        syncSuccess = false;
        syncDetails = null;

        if (!inswebPin) {
            syncError = "Por favor ingresa la clave / PIN del portal InsWeb.";
            return;
        }

        const cedula = authState.user.cedula;
        isSyncing = true;
        syncStatusText = "Conectando con InsWeb...";

        try {
            const res = await linkInswebAccountStream(cedula, inswebPin, (ev) => {
                if (ev.type !== "error" && ev.message) {
                    syncStatusText = ev.message;
                }
            });
            syncDetails = res;
            syncSuccess = true;
            syncStatusText = "";

            const nowStr = new Date().toLocaleString();
            authState.setSynced(true, nowStr);

            inswebPin = "";
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : "Error al vincular con InsWeb.";
            syncError = errMsg;
            syncStatusText = "";
        } finally {
            isSyncing = false;
        }
    }

    function handleEnterGuestMode(): void {
        academicState.activeNav = "dashboard";
        goto("/dashboard");
    }

    async function handleDeleteAllData(event: SubmitEvent): Promise<void> {
        event.preventDefault();
        if (isDeletingData || !authState.user) return;

        deleteError = null;
        if (!deletePassword) {
            deleteError = "Ingresa tu contraseña local para confirmar la eliminación permanente.";
            return;
        }

        const currentCedula = authState.user.cedula;
        isDeletingData = true;
        try {
            const res = await deleteUserData({
                usuario: authState.user.usuario,
                cedula: currentCedula,
                password: deletePassword,
                eliminar_cuenta: true
            });

            deletePassword = "";
            showDeletePanel = false;
            syncSuccess = false;
            syncDetails = null;
            syncError = null;
            authState.logout();

            if (typeof window !== "undefined") {
                window.localStorage.removeItem("fiuna_chat_session_id");
            }

            deleteSuccessMsg =
                `${res.message} ` +
                `(${res.inscripciones_deleted} inscripciones, ${res.parciales_deleted} parciales, ${res.notas_deleted} notas finales` +
                `${res.snapshot_deleted ? ", snapshot JSON borrado" : ""}).`;
        } catch (err: unknown) {
            deleteError = err instanceof Error ? err.message : "Error al eliminar tus datos.";
        } finally {
            isDeletingData = false;
        }
    }
</script>

<svelte:head>
    <title>Portal de Acceso &amp; Vinculación InsWeb - FIUNA</title>
</svelte:head>

<div class="flex flex-col w-full">
    <!-- Encabezado de la Sección -->
    <div
        class="relative mb-space-xl flex flex-col md:flex-row md:items-end justify-between gap-space-md"
    >
        <div class="flex flex-col gap-space-xs">
            <div class="flex items-center gap-space-xs">
                <span
                    class="inline-flex items-center justify-center w-6 h-6 rounded bg-primary text-on-primary"
                >
                    <span class="material-symbols-outlined text-sm">terminal</span>
                </span>
                <span
                    class="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold"
                >
                    Submódulo de Autenticación &amp; Extracción Segura
                </span>
            </div>
            <h1
                class="font-headline-lg text-headline-lg text-on-surface tracking-tight"
            >
                Portal de Acceso &amp; Vinculación InsWeb
            </h1>
            <p
                class="font-body-md text-body-md text-on-surface-variant max-w-2xl"
            >
                Accedé a tu historial académico de FIUNA, calendario oficial de exámenes,
                predicciones de aprobación y cálculo exacto con el Ábaco Oficial.
            </p>
        </div>
    </div>

    <!-- Panel Principal Centrado -->
    <div class="max-w-2xl mx-auto w-full flex flex-col gap-space-lg">
        <div class="w-full flex flex-col gap-space-lg">
            <div
                class="bg-surface-container-lowest rounded-xl shadow-sm p-4 sm:p-space-md lg:p-space-xl flex flex-col gap-space-lg relative overflow-hidden border border-outline-variant/30"
            >
                <div
                    class="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-2xl pointer-events-none"
                ></div>

                {#if !user}
                    <!-- ========================================== -->
                    <!-- VISTA NO AUTENTICADO: TABS LOGIN / REGISTRO -->
                    <!-- ========================================== -->
                    <div class="flex flex-col gap-space-md">
                        <div class="flex items-center justify-between pb-space-xs">
                            <div class="flex items-center gap-space-sm">
                                <span class="material-symbols-outlined text-primary text-2xl"
                                    >lock_person</span
                                >
                                <div>
                                    <h2 class="font-headline-sm text-headline-sm text-on-surface font-bold">
                                        Acceso Local FIUNA
                                    </h2>
                                    <span class="font-body-sm text-body-sm text-on-surface-variant">
                                        Base de datos local independiente
                                    </span>
                                </div>
                            </div>
                            <span class="px-space-sm py-1 bg-surface-container text-on-surface-variant rounded font-label-sm text-label-sm font-semibold uppercase">
                                Paso 1: Autenticación
                            </span>
                        </div>

                        {#if deleteSuccessMsg}
                            <div class="p-space-md rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-body-sm text-body-sm flex items-start gap-space-xs">
                                <span class="material-symbols-outlined text-base mt-0.5">verified</span>
                                <span class="flex-1">{deleteSuccessMsg}</span>
                            </div>
                        {/if}

                        <!-- Selector de Pestañas -->
                        <div class="grid grid-cols-2 p-1 bg-surface-container-low rounded-xl">
                            <button
                                type="button"
                                class="py-2 text-center font-label-md text-label-md font-semibold rounded-lg transition-all {activeAuthTab === 'login'
                                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                                    : 'text-on-surface-variant hover:text-on-surface'}"
                                onclick={() => {
                                    activeAuthTab = "login";
                                    loginError = null;
                                }}
                            >
                                Iniciar Sesión
                            </button>
                            <button
                                type="button"
                                class="py-2 text-center font-label-md text-label-md font-semibold rounded-lg transition-all {activeAuthTab === 'register'
                                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                                    : 'text-on-surface-variant hover:text-on-surface'}"
                                onclick={() => {
                                    activeAuthTab = "register";
                                    registerError = null;
                                }}
                            >
                                Crear Cuenta
                            </button>
                        </div>

                        {#if activeAuthTab === "login"}
                            <!-- Formulario de Iniciar Sesión -->
                            <form
                                class="flex flex-col gap-space-md pt-space-xs"
                                onsubmit={handleLoginSubmit}
                            >
                                <div class="flex flex-col gap-space-xs">
                                    <label
                                        class="font-label-sm text-label-sm text-on-surface font-semibold"
                                        for="login-identifier"
                                    >
                                        Usuario o Cédula de Identidad
                                    </label>
                                    <div class="relative flex items-center">
                                        <span class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none">
                                            person
                                        </span>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md pl-10 pr-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="login-identifier"
                                            placeholder="ej. 4580214 o j.perez"
                                            required
                                            type="text"
                                            bind:value={loginIdentifier}
                                        />
                                    </div>
                                </div>

                                <div class="flex flex-col gap-space-xs">
                                    <label
                                        class="font-label-sm text-label-sm text-on-surface font-semibold"
                                        for="login-password"
                                    >
                                        Contraseña Local
                                    </label>
                                    <div class="relative flex items-center">
                                        <span class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none">
                                            key
                                        </span>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md pl-10 pr-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="login-password"
                                            placeholder="Tu contraseña personal"
                                            required
                                            type="password"
                                            bind:value={loginPassword}
                                        />
                                    </div>
                                </div>

                                {#if loginError}
                                    <div class="p-space-sm rounded-lg bg-error/10 border border-error/30 text-error font-body-sm text-body-sm flex items-start gap-space-xs">
                                        <span class="material-symbols-outlined text-base mt-0.5">error</span>
                                        <span class="flex-1">{loginError}</span>
                                    </div>
                                {/if}

                                <button
                                    class="w-full py-3 px-space-md bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-md text-label-md uppercase tracking-wider flex items-center justify-center gap-space-sm transition-all shadow-md active:scale-[0.99] mt-space-xs"
                                    disabled={isLoggingIn}
                                    type="submit"
                                >
                                    {#if isLoggingIn}
                                        <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                        <span>Autenticando...</span>
                                    {:else}
                                        <span class="material-symbols-outlined text-lg">login</span>
                                        <span>Iniciar Sesión Local</span>
                                    {/if}
                                </button>
                            </form>
                        {:else}
                            <!-- Formulario de Crear Cuenta -->
                            <form
                                class="flex flex-col gap-space-md pt-space-xs"
                                onsubmit={handleRegisterSubmit}
                            >
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-nombre"
                                        >
                                            Nombre Completo
                                        </label>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="reg-nombre"
                                            placeholder="ej. Alejandro Benítez"
                                            required
                                            type="text"
                                            bind:value={regNombre}
                                        />
                                    </div>

                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-usuario"
                                        >
                                            Nombre de Usuario
                                        </label>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="reg-usuario"
                                            placeholder="ej. abenitez"
                                            required
                                            type="text"
                                            bind:value={regUsuario}
                                        />
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-cedula"
                                        >
                                            Cédula de Identidad (Sin puntos)
                                        </label>
                                        <div class="relative flex items-center">
                                            <span class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none">
                                                badge
                                            </span>
                                            <input
                                                class="w-full bg-surface-container-low text-on-surface font-code-num text-code-num pl-10 pr-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                                id="reg-cedula"
                                                placeholder="ej. 4580214"
                                                required
                                                type="text"
                                                bind:value={regCedula}
                                            />
                                        </div>
                                    </div>

                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-carrera"
                                        >
                                            Carrera
                                        </label>
                                        <select
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all cursor-pointer"
                                            id="reg-carrera"
                                            bind:value={regCarrera}
                                        >
                                            {#each carrerasDisponibles as car}
                                                <option value={car}>{car}</option>
                                            {/each}
                                        </select>
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-password"
                                        >
                                            Contraseña
                                        </label>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="reg-password"
                                            placeholder="Mínimo 4 caracteres"
                                            required
                                            type="password"
                                            bind:value={regPassword}
                                        />
                                    </div>

                                    <div class="flex flex-col gap-space-xs">
                                        <label
                                            class="font-label-sm text-label-sm text-on-surface font-semibold"
                                            for="reg-confirm"
                                        >
                                            Confirmar Contraseña
                                        </label>
                                        <input
                                            class="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:bg-surface-container-lowest focus:shadow-sm transition-all"
                                            id="reg-confirm"
                                            placeholder="Repite la contraseña"
                                            required
                                            type="password"
                                            bind:value={regConfirmPassword}
                                        />
                                    </div>
                                </div>

                                {#if registerError}
                                    <div class="p-space-sm rounded-lg bg-error/10 border border-error/30 text-error font-body-sm text-body-sm flex items-start gap-space-xs">
                                        <span class="material-symbols-outlined text-base mt-0.5">error</span>
                                        <span class="flex-1">{registerError}</span>
                                    </div>
                                {/if}

                                <button
                                    class="w-full py-3 px-space-md bg-secondary hover:bg-secondary-container text-on-secondary hover:text-on-secondary-container rounded-lg font-label-md text-label-md uppercase tracking-wider flex items-center justify-center gap-space-sm transition-all shadow-md active:scale-[0.99] mt-space-xs"
                                    disabled={isRegistering}
                                    type="submit"
                                >
                                    {#if isRegistering}
                                        <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                        <span>Guardando Cuenta...</span>
                                    {:else}
                                        <span class="material-symbols-outlined text-lg">person_add</span>
                                        <span>Registrar Cuenta Local</span>
                                    {/if}
                                </button>
                            </form>
                        {/if}

                        <!-- Modo Invitado Directo -->
                        <div class="pt-space-sm border-t border-outline-variant/30 flex items-center justify-between">
                            <span class="font-body-sm text-body-sm text-on-surface-variant">
                                ¿Deseas explorar sin credenciales?
                            </span>
                            <button
                                type="button"
                                class="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-1 font-semibold"
                                onclick={handleEnterGuestMode}
                            >
                                Entrar como Invitado
                                <span class="material-symbols-outlined text-sm">arrow_forward</span>
                            </button>
                        </div>
                    </div>
                {:else}
                    <!-- ========================================== -->
                    <!-- VISTA AUTENTICADO: PERFIL + FORM VINCULAR  -->
                    <!-- ========================================== -->
                    <div class="flex flex-col gap-space-lg">
                        <!-- Tarjeta de Perfil Local Activo -->
                        <div class="p-space-lg rounded-xl bg-surface-container-low border border-outline-variant/40 flex flex-col gap-space-md">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
                                <div class="flex items-center gap-space-sm">
                                    <div class="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border border-primary/20">
                                        {user.nombre.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div class="flex flex-col">
                                        <div class="flex items-center gap-2">
                                            <h3 class="font-headline-sm text-headline-sm text-on-surface font-bold">
                                                {user.nombre}
                                            </h3>
                                            {#if user.isSynced}
                                                <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-label-sm text-label-sm font-semibold flex items-center gap-1">
                                                    <span class="material-symbols-outlined text-xs">verified</span>
                                                    InsWeb Vinculado
                                                </span>
                                            {:else}
                                                <span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 font-label-sm text-label-sm font-semibold flex items-center gap-1">
                                                    <span class="material-symbols-outlined text-xs">pending</span>
                                                    Pendiente de Scraping
                                                </span>
                                            {/if}
                                        </div>
                                        <p class="font-body-sm text-body-sm text-on-surface-variant">
                                            C.I. {user.cedula} • {user.carrera}
                                            {#if user.usuario}
                                                • <code class="text-xs text-primary">@{user.usuario}</code>
                                            {/if}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    class="py-1.5 px-space-sm border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg font-label-sm text-label-sm flex items-center gap-1 self-start sm:self-auto transition-colors"
                                    onclick={() => authState.logout()}
                                >
                                    <span class="material-symbols-outlined text-base">logout</span>
                                    Cerrar Sesión
                                </button>
                            </div>

                            {#if user.lastSync}
                                <div class="flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm pt-space-xs border-t border-outline-variant/30">
                                    <span class="material-symbols-outlined text-xs text-emerald-600">sync_saved_locally</span>
                                    <span>Última sincronización con InsWeb: <strong class="text-on-surface">{user.lastSync}</strong></span>
                                </div>
                            {/if}

                            <div class="flex items-center gap-space-sm pt-space-xs">
                                <button
                                    type="button"
                                    class="flex-1 py-2.5 px-space-md bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-md text-label-md uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm"
                                    onclick={() => {
                                        academicState.activeNav = "dashboard";
                                        goto("/dashboard");
                                    }}
                                >
                                    <span class="material-symbols-outlined text-lg">dashboard</span>
                                    Ir al Dashboard Académico
                                </button>
                            </div>
                        </div>

                        <!-- Formulario de Vinculación / Sincronización InsWeb -->
                        <div class="bg-surface-container-low rounded-xl p-space-lg flex flex-col gap-space-md relative overflow-hidden border border-outline-variant/30">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-space-xs text-primary">
                                    <span class="material-symbols-outlined text-xl">cloud_sync</span>
                                    <span class="font-label-md text-label-md font-bold tracking-tight">
                                        {user.isSynced ? "Re-sincronizar Calificaciones InsWeb" : "Paso 2: Vincular con Récord InsWeb"}
                                    </span>
                                </div>
                                <span class="material-symbols-outlined text-secondary text-base">security</span>
                            </div>

                            <p class="font-body-sm text-body-sm text-on-surface-variant">
                                El scraper silencioso (headless Chromium) extraerá tus materias cursadas, inscripciones actuales y calificaciones oficiales desde <code class="font-code-num text-xs bg-surface-container px-1 py-0.5 rounded">insweb.ing.una.py</code> y las almacenará en tu base de datos SQLite asociada a tu C.I. <strong>{user.cedula}</strong>.
                            </p>

                            <form class="flex flex-col gap-space-md" onsubmit={handleLinkInsweb}>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                                    <div class="flex flex-col gap-space-xs">
                                        <label class="font-label-sm text-label-sm text-on-surface font-medium" for="sync-cedula">
                                            Cédula Asociada (Bloqueada)
                                        </label>
                                        <div class="relative flex items-center">
                                            <span class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none">
                                                lock
                                            </span>
                                            <input
                                                class="w-full bg-surface-container-lowest text-on-surface-variant font-code-num text-code-num pl-10 pr-3 py-2.5 rounded-lg border border-outline-variant/50 cursor-not-allowed opacity-80"
                                                id="sync-cedula"
                                                type="text"
                                                disabled
                                                value={user.cedula}
                                            />
                                        </div>
                                    </div>

                                    <div class="flex flex-col gap-space-xs">
                                        <label class="font-label-sm text-label-sm text-on-surface font-medium" for="sync-pin">
                                            PIN / Clave de InsWeb
                                        </label>
                                        <div class="relative flex items-center">
                                            <span class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none">
                                                key
                                            </span>
                                            <input
                                                class="w-full bg-surface-container-lowest text-on-surface font-code-num text-code-num pl-10 pr-3 py-2.5 rounded-lg border border-transparent focus:border-primary/40 focus:shadow-sm transition-all"
                                                id="sync-pin"
                                                placeholder="Tu PIN secreto de InsWeb"
                                                required
                                                type="password"
                                                bind:value={inswebPin}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div class="bg-surface-container dark:bg-[#1b2c4a] border border-outline-variant/25 rounded-lg p-space-sm flex items-start gap-space-sm">
                                    <span class="material-symbols-outlined text-secondary text-base mt-0.5">verified_user</span>
                                    <p class="font-body-sm text-body-sm text-on-surface-variant">
                                        Tu PIN de InsWeb nunca se almacena en la base de datos local ni en servidores externos; solo se utiliza durante el proceso de extracción en memoria.
                                    </p>
                                </div>

                                <button
                                    class="w-full py-3 px-space-md text-on-primary rounded-lg font-label-md text-label-md uppercase tracking-wider flex items-center justify-center gap-space-sm transition-all shadow-md active:scale-[0.99] {syncSuccess
                                        ? 'bg-emerald-600'
                                        : 'bg-primary hover:bg-primary-container'}"
                                    disabled={isSyncing}
                                    type="submit"
                                >
                                    {#if isSyncing}
                                        <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                        <span>Extrayendo con Headless Playwright...</span>
                                    {:else if syncSuccess}
                                        <span class="material-symbols-outlined text-lg">check_circle</span>
                                        <span>¡Récord Académico Vinculado con Éxito!</span>
                                    {:else}
                                        <span class="material-symbols-outlined text-lg">cloud_download</span>
                                        <span>{user.isSynced ? "Actualizar Récord Académico" : "Vincular y Extraer Datos de InsWeb"}</span>
                                    {/if}
                                </button>

                                {#if syncSuccess && syncDetails}
                                    <div class="p-space-md rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-body-sm text-body-sm flex flex-col gap-1">
                                        <div class="flex items-center gap-2 font-bold">
                                            <span class="material-symbols-outlined text-base">check_circle</span>
                                            <span>Sincronización Completada en SQLite</span>
                                        </div>
                                        <p class="text-xs pl-6">
                                            Se registraron <strong>{syncDetails.inscripciones_count}</strong> inscripciones vigentes, <strong>{syncDetails.parciales_count}</strong> parciales y <strong>{syncDetails.notas_count}</strong> actas de materias aprobadas/cursadas.
                                        </p>
                                    </div>
                                {/if}

                                {#if isSyncing && syncStatusText}
                                    <div class="p-space-sm rounded-lg bg-primary/10 border border-primary/25 text-primary font-body-sm text-body-sm flex items-center gap-space-xs">
                                        <span class="material-symbols-outlined text-base animate-spin shrink-0">sync</span>
                                        <span class="flex-1">{syncStatusText}</span>
                                    </div>
                                {/if}

                                {#if syncError}
                                    <div class="p-space-sm rounded-lg bg-error/10 border border-error/30 text-error font-body-sm text-body-sm flex items-start gap-space-xs">
                                        <span class="material-symbols-outlined text-base mt-0.5">error</span>
                                        <span class="flex-1">{syncError}</span>
                                    </div>
                                {/if}
                            </form>
                        </div>

                        <!-- Control de Privacidad y Eliminación de Datos -->
                        <div class="bg-surface-container-low rounded-xl p-space-lg flex flex-col gap-space-md border border-error/25">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
                                <div class="flex flex-col gap-0.5">
                                    <div class="flex items-center gap-space-xs text-error font-label-md text-label-md font-bold">
                                        <span class="material-symbols-outlined text-lg">delete_forever</span>
                                        <span>Privacidad y Eliminación de Datos</span>
                                    </div>
                                    <p class="font-body-sm text-body-sm text-on-surface-variant">
                                        Elimina de forma definitiva tus inscripciones, parciales, notas finales, snapshot crudo y cuenta local para C.I. <strong>{user.cedula}</strong>.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    class="py-2 px-space-md rounded-lg border border-error/40 text-error hover:bg-error hover:text-white font-label-sm text-label-sm font-semibold flex items-center gap-1.5 self-start sm:self-center shrink-0 transition-colors cursor-pointer"
                                    onclick={() => {
                                        showDeletePanel = !showDeletePanel;
                                        deleteError = null;
                                        deletePassword = "";
                                    }}
                                >
                                    <span class="material-symbols-outlined text-base">
                                        {showDeletePanel ? "close" : "delete_sweep"}
                                    </span>
                                    <span>{showDeletePanel ? "Cancelar" : "Eliminar Todos Mis Datos"}</span>
                                </button>
                            </div>

                            {#if showDeletePanel}
                                <form
                                    class="p-space-md rounded-lg bg-error/5 border border-error/25 flex flex-col gap-space-sm"
                                    onsubmit={handleDeleteAllData}
                                >
                                    <p class="font-body-sm text-body-sm text-on-surface">
                                        Esta acción es irreversible y cerrará tu sesión actual. Se borrarán de SQLite y del disco:
                                        <strong>inscripciones, evaluaciones parciales, actas de notas finales, tu cuenta local</strong> y cualquier snapshot <code class="text-xs">insweb_raw_{user.cedula}.json</code>.
                                    </p>

                                    <div class="flex flex-col sm:flex-row gap-space-sm items-stretch sm:items-end">
                                        <div class="flex-1 flex flex-col gap-space-xs">
                                            <label class="font-label-sm text-label-sm text-on-surface font-semibold" for="delete-password">
                                                Confirma con tu contraseña local
                                            </label>
                                            <input
                                                class="w-full bg-surface-container-lowest text-on-surface font-body-md text-body-md px-3 py-2 rounded-lg border border-error/30 focus:border-error focus:outline-none"
                                                id="delete-password"
                                                placeholder="Tu contraseña actual de Copiloto FIUNA"
                                                required
                                                type="password"
                                                bind:value={deletePassword}
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={isDeletingData}
                                            class="py-2.5 px-space-md bg-error hover:opacity-90 text-white rounded-lg font-label-sm text-label-sm uppercase tracking-wider font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                                        >
                                            {#if isDeletingData}
                                                <span class="material-symbols-outlined text-base animate-spin">autorenew</span>
                                                <span>Eliminando...</span>
                                            {:else}
                                                <span class="material-symbols-outlined text-base">delete_forever</span>
                                                <span>Confirmar Eliminación</span>
                                            {/if}
                                        </button>
                                    </div>

                                    {#if deleteError}
                                        <div class="p-space-xs rounded bg-error/15 text-error font-body-sm text-body-sm flex items-center gap-space-xs">
                                            <span class="material-symbols-outlined text-base">error</span>
                                            <span>{deleteError}</span>
                                        </div>
                                    {/if}
                                </form>
                            {/if}
                        </div>
                    </div>
                {/if}

                <div class="flex items-center justify-between pt-space-xs border-t border-outline-variant/30">
                    <a
                        class="font-label-sm text-label-sm text-secondary hover:text-on-surface flex items-center gap-1 transition-colors"
                        href="#ayuda"
                    >
                        <span class="material-symbols-outlined text-sm">help</span>
                        ¿Problemas con tu PIN de InsWeb?
                    </a>
                    <span class="font-label-sm text-label-sm text-outline">
                        FIUNA Auth Node #3 (San Lorenzo)
                    </span>
                </div>
            </div>
        </div>

    </div>
</div>
