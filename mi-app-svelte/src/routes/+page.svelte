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
                `(${res.inscripciones_deleted} inscripciones, ${res.parciales_deleted} parciales, ${res.notas_deleted} notas finales).`;
        } catch (err: unknown) {
            deleteError = err instanceof Error ? err.message : "Error al eliminar tus datos.";
        } finally {
            isDeletingData = false;
        }
    }
</script>

<svelte:head>
    <title>Acceso y Sincronización InsWeb - FIUNA</title>
</svelte:head>

<div class="w-full max-w-xl mx-auto flex flex-col gap-space-lg py-2 sm:py-6">
    <!-- Encabezado centrado -->
    <div class="flex flex-col items-center text-center gap-2">
        <div
            class="w-12 h-12 rounded-2xl bg-primary text-on-primary shadow-md flex items-center justify-center"
        >
            <span class="material-symbols-outlined text-2xl">
                {user ? "cloud_sync" : "school"}
            </span>
        </div>
        <h1 class="font-headline-lg text-2xl sm:text-headline-lg font-bold text-on-surface tracking-tight">
            {user ? "Sincronización con InsWeb" : "Copiloto Académico FIUNA"}
        </h1>
        <p class="font-body-sm text-body-sm text-on-surface-variant max-w-md">
            {user
                ? "Mantené actualizadas tus materias, notas parciales e historial oficial."
                : "Ingresá para seguir tu semestre, simular notas y consultar tus horarios."}
        </p>
    </div>

    {#if !user}
        <!-- ========================================== -->
        <!-- VISTA NO AUTENTICADO: LOGIN / REGISTRO     -->
        <!-- ========================================== -->
        <div
            class="bg-surface-container-lowest rounded-2xl shadow-md border border-outline-variant/25 overflow-hidden"
        >
            <div class="h-1 w-full bg-gradient-to-r from-primary via-secondary to-primary"></div>

            <div class="p-5 sm:p-7 flex flex-col gap-space-md">
                {#if deleteSuccessMsg}
                    <div
                        class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-body-sm text-xs flex items-start gap-2"
                    >
                        <span class="material-symbols-outlined text-base mt-0.5 shrink-0">verified</span>
                        <span class="flex-1">{deleteSuccessMsg}</span>
                    </div>
                {/if}

                <!-- Pestañas Iniciar Sesión / Crear Cuenta -->
                <div class="grid grid-cols-2 p-1 bg-surface-container-low rounded-xl border border-outline-variant/20">
                    <button
                        type="button"
                        class="py-2 px-3 text-center font-label-md text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 {activeAuthTab === 'login'
                            ? 'bg-surface-container-lowest text-primary shadow-sm'
                            : 'text-on-surface-variant hover:text-on-surface'}"
                        onclick={() => {
                            activeAuthTab = "login";
                            loginError = null;
                        }}
                    >
                        <span class="material-symbols-outlined text-base">login</span>
                        <span>Iniciar Sesión</span>
                    </button>
                    <button
                        type="button"
                        class="py-2 px-3 text-center font-label-md text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 {activeAuthTab === 'register'
                            ? 'bg-surface-container-lowest text-primary shadow-sm'
                            : 'text-on-surface-variant hover:text-on-surface'}"
                        onclick={() => {
                            activeAuthTab = "register";
                            registerError = null;
                        }}
                    >
                        <span class="material-symbols-outlined text-base">person_add</span>
                        <span>Crear Cuenta</span>
                    </button>
                </div>

                {#if activeAuthTab === "login"}
                    <form class="flex flex-col gap-4 pt-1" onsubmit={handleLoginSubmit}>
                        <div class="flex flex-col gap-1.5">
                            <label
                                class="font-label-sm text-xs text-on-surface font-semibold"
                                for="login-identifier"
                            >
                                Usuario o Cédula de Identidad
                            </label>
                            <div class="relative flex items-center">
                                <span
                                    class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none"
                                >
                                    person
                                </span>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="login-identifier"
                                    placeholder="ej. 4580214 o j.perez"
                                    required
                                    type="text"
                                    bind:value={loginIdentifier}
                                />
                            </div>
                        </div>

                        <div class="flex flex-col gap-1.5">
                            <label
                                class="font-label-sm text-xs text-on-surface font-semibold"
                                for="login-password"
                            >
                                Contraseña
                            </label>
                            <div class="relative flex items-center">
                                <span
                                    class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none"
                                >
                                    lock
                                </span>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="login-password"
                                    placeholder="Tu contraseña"
                                    required
                                    type="password"
                                    bind:value={loginPassword}
                                />
                            </div>
                        </div>

                        {#if loginError}
                            <div
                                class="p-3 rounded-xl bg-error/10 border border-error/30 text-error font-body-sm text-xs flex items-start gap-2"
                            >
                                <span class="material-symbols-outlined text-base mt-0.5 shrink-0">error</span>
                                <span class="flex-1">{loginError}</span>
                            </div>
                        {/if}

                        <button
                            class="w-full py-3 px-4 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-label-md text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60 mt-1"
                            disabled={isLoggingIn}
                            type="submit"
                        >
                            {#if isLoggingIn}
                                <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                <span>Ingresando...</span>
                            {:else}
                                <span class="material-symbols-outlined text-lg">login</span>
                                <span>Iniciar Sesión</span>
                            {/if}
                        </button>
                    </form>
                {:else}
                    <form class="flex flex-col gap-4 pt-1" onsubmit={handleRegisterSubmit}>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-nombre"
                                >
                                    Nombre Completo
                                </label>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="reg-nombre"
                                    placeholder="ej. Alejandro Benítez"
                                    required
                                    type="text"
                                    bind:value={regNombre}
                                />
                            </div>

                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-usuario"
                                >
                                    Usuario
                                </label>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="reg-usuario"
                                    placeholder="ej. abenitez"
                                    required
                                    type="text"
                                    bind:value={regUsuario}
                                />
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-cedula"
                                >
                                    Cédula (sin puntos)
                                </label>
                                <div class="relative flex items-center">
                                    <span
                                        class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none"
                                    >
                                        badge
                                    </span>
                                    <input
                                        class="w-full bg-surface-container-low text-on-surface font-code-num text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                        id="reg-cedula"
                                        placeholder="ej. 4580214"
                                        required
                                        type="text"
                                        bind:value={regCedula}
                                    />
                                </div>
                            </div>

                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-carrera"
                                >
                                    Carrera
                                </label>
                                <select
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all cursor-pointer"
                                    id="reg-carrera"
                                    bind:value={regCarrera}
                                >
                                    {#each carrerasDisponibles as car}
                                        <option value={car}>{car}</option>
                                    {/each}
                                </select>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-password"
                                >
                                    Contraseña
                                </label>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="reg-password"
                                    placeholder="Mínimo 4 caracteres"
                                    required
                                    type="password"
                                    bind:value={regPassword}
                                />
                            </div>

                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="reg-confirm"
                                >
                                    Confirmar Contraseña
                                </label>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                    id="reg-confirm"
                                    placeholder="Repetí la contraseña"
                                    required
                                    type="password"
                                    bind:value={regConfirmPassword}
                                />
                            </div>
                        </div>

                        {#if registerError}
                            <div
                                class="p-3 rounded-xl bg-error/10 border border-error/30 text-error font-body-sm text-xs flex items-start gap-2"
                            >
                                <span class="material-symbols-outlined text-base mt-0.5 shrink-0">error</span>
                                <span class="flex-1">{registerError}</span>
                            </div>
                        {/if}

                        <button
                            class="w-full py-3 px-4 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-label-md text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60 mt-1"
                            disabled={isRegistering}
                            type="submit"
                        >
                            {#if isRegistering}
                                <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                <span>Creando cuenta...</span>
                            {:else}
                                <span class="material-symbols-outlined text-lg">person_add</span>
                                <span>Crear Cuenta</span>
                            {/if}
                        </button>
                    </form>
                {/if}
            </div>

            <!-- Pie: modo invitado -->
            <div
                class="px-5 sm:px-7 py-3.5 bg-surface-container-low/70 border-t border-outline-variant/20 flex items-center justify-between gap-2"
            >
                <span class="font-body-sm text-xs text-on-surface-variant">
                    ¿Querés probar sin cuenta?
                </span>
                <button
                    type="button"
                    class="font-label-sm text-xs text-primary hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    onclick={handleEnterGuestMode}
                >
                    <span>Entrar como Invitado</span>
                    <span class="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
            </div>
        </div>
    {:else}
        <!-- ========================================== -->
        <!-- VISTA AUTENTICADO: RESUMEN + SYNC INSWEB   -->
        <!-- ========================================== -->
        <div class="flex flex-col gap-space-md">
            <!-- Tarjeta 1: Cuenta Activa + Accesos Rápidos -->
            <div
                class="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/25 p-4 sm:p-5 flex flex-col gap-4"
            >
                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <div
                            class="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm shrink-0 shadow-xs"
                        >
                            {user.nombre.slice(0, 2).toUpperCase()}
                        </div>
                        <div class="flex flex-col min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                                <h2 class="font-headline-sm text-base font-bold text-on-surface truncate">
                                    {user.nombre}
                                </h2>
                                {#if user.isSynced}
                                    <span
                                        class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-label-sm text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                                    >
                                        <span class="material-symbols-outlined text-xs">verified</span>
                                        Vinculado
                                    </span>
                                {:else}
                                    <span
                                        class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 font-label-sm text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                                    >
                                        <span class="material-symbols-outlined text-xs">pending</span>
                                        Sin sincronizar
                                    </span>
                                {/if}
                            </div>
                            <p class="font-body-sm text-xs text-on-surface-variant truncate">
                                C.I. {user.cedula} • {user.carrera}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        class="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer shrink-0"
                        title="Cerrar Sesión"
                        onclick={() => authState.logout()}
                    >
                        <span class="material-symbols-outlined text-lg">logout</span>
                    </button>
                </div>

                {#if user.lastSync}
                    <div
                        class="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-xs bg-surface-container-low px-3 py-1.5 rounded-lg"
                    >
                        <span class="material-symbols-outlined text-sm text-emerald-600 dark:text-emerald-400">
                            schedule
                        </span>
                        <span>Última actualización: <strong class="text-on-surface">{user.lastSync}</strong></span>
                    </div>
                {/if}

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                        type="button"
                        class="py-2.5 px-4 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-label-md text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                        onclick={() => {
                            academicState.activeNav = "dashboard";
                            goto("/dashboard");
                        }}
                    >
                        <span class="material-symbols-outlined text-lg">dashboard</span>
                        <span>Ir al Dashboard</span>
                    </button>
                    <button
                        type="button"
                        class="py-2.5 px-4 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-xl font-label-md text-sm font-semibold border border-outline-variant/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                        onclick={() => {
                            academicState.activeNav = "perfil";
                            goto("/perfil");
                        }}
                    >
                        <span class="material-symbols-outlined text-lg text-secondary">history_edu</span>
                        <span>Ver Perfil e Historial</span>
                    </button>
                </div>
            </div>

            <!-- Tarjeta 2: Formulario de Sincronización InsWeb -->
            <div
                class="bg-surface-container-lowest rounded-2xl shadow-md border border-outline-variant/25 overflow-hidden"
            >
                <div class="h-1 w-full bg-gradient-to-r from-primary via-secondary to-primary"></div>

                <div class="p-5 sm:p-6 flex flex-col gap-4">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2 text-on-surface">
                            <span class="material-symbols-outlined text-primary text-xl">cloud_download</span>
                            <h3 class="font-headline-sm text-base font-bold">
                                {user.isSynced ? "Actualizar datos desde InsWeb" : "Vincular con InsWeb"}
                            </h3>
                        </div>
                        <span class="font-code-num text-[11px] text-outline bg-surface-container-low px-2 py-0.5 rounded">
                            insweb.ing.una.py
                        </span>
                    </div>

                    <form class="flex flex-col gap-4" onsubmit={handleLinkInsweb}>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface-variant font-semibold"
                                    for="sync-cedula"
                                >
                                    Cédula de Identidad
                                </label>
                                <div class="relative flex items-center">
                                    <span
                                        class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none"
                                    >
                                        badge
                                    </span>
                                    <input
                                        class="w-full bg-surface-container-low text-on-surface-variant font-code-num text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-outline-variant/30 cursor-not-allowed opacity-80"
                                        id="sync-cedula"
                                        type="text"
                                        disabled
                                        value={user.cedula}
                                    />
                                </div>
                            </div>

                            <div class="flex flex-col gap-1.5">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="sync-pin"
                                >
                                    PIN de InsWeb
                                </label>
                                <div class="relative flex items-center">
                                    <span
                                        class="material-symbols-outlined absolute left-3 text-outline text-lg pointer-events-none"
                                    >
                                        key
                                    </span>
                                    <input
                                        class="w-full bg-surface-container-low text-on-surface font-code-num text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-outline-variant/35 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
                                        id="sync-pin"
                                        placeholder="Tu PIN de InsWeb"
                                        required
                                        type="password"
                                        bind:value={inswebPin}
                                    />
                                </div>
                            </div>
                        </div>

                        <div
                            class="flex items-center gap-2 text-on-surface-variant font-body-sm text-xs bg-surface-container-low/80 px-3 py-2 rounded-xl border border-outline-variant/20"
                        >
                            <span class="material-symbols-outlined text-secondary text-base shrink-0">
                                verified_user
                            </span>
                            <span>Tu PIN no se guarda; solo se usa durante la sincronización.</span>
                        </div>

                        <button
                            class="w-full py-3 px-4 text-on-primary rounded-xl font-label-md text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60 {syncSuccess
                                ? 'bg-emerald-600'
                                : 'bg-primary hover:bg-primary-container'}"
                            disabled={isSyncing}
                            type="submit"
                        >
                            {#if isSyncing}
                                <span class="material-symbols-outlined text-lg animate-spin">autorenew</span>
                                <span>Sincronizando con InsWeb...</span>
                            {:else if syncSuccess}
                                <span class="material-symbols-outlined text-lg">check_circle</span>
                                <span>¡Datos actualizados con éxito!</span>
                            {:else}
                                <span class="material-symbols-outlined text-lg">cloud_download</span>
                                <span>{user.isSynced ? "Actualizar datos ahora" : "Sincronizar con InsWeb"}</span>
                            {/if}
                        </button>

                        {#if syncSuccess && syncDetails}
                            <div
                                class="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-body-sm text-xs flex flex-col gap-1"
                            >
                                <div class="flex items-center gap-1.5 font-bold">
                                    <span class="material-symbols-outlined text-base">check_circle</span>
                                    <span>Sincronización completada</span>
                                </div>
                                <p class="pl-6">
                                    <strong>{syncDetails.inscripciones_count}</strong> materias en curso,
                                    <strong>{syncDetails.parciales_count}</strong> parciales y
                                    <strong>{syncDetails.notas_count}</strong> actas registradas.
                                </p>
                            </div>
                        {/if}

                        {#if isSyncing && syncStatusText}
                            <div
                                class="p-3 rounded-xl bg-primary/10 border border-primary/25 text-primary font-body-sm text-xs flex items-center gap-2"
                            >
                                <span class="material-symbols-outlined text-base animate-spin shrink-0">sync</span>
                                <span class="flex-1">{syncStatusText}</span>
                            </div>
                        {/if}

                        {#if syncError}
                            <div
                                class="p-3 rounded-xl bg-error/10 border border-error/30 text-error font-body-sm text-xs flex items-start gap-2"
                            >
                                <span class="material-symbols-outlined text-base mt-0.5 shrink-0">error</span>
                                <span class="flex-1">{syncError}</span>
                            </div>
                        {/if}
                    </form>
                </div>
            </div>

            <!-- Sección discreta de eliminación de datos -->
            <div class="flex flex-col gap-2">
                <button
                    type="button"
                    class="self-center px-3 py-1.5 rounded-lg text-outline hover:text-error hover:bg-error/5 font-label-sm text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    onclick={() => {
                        showDeletePanel = !showDeletePanel;
                        deleteError = null;
                        deletePassword = "";
                    }}
                >
                    <span class="material-symbols-outlined text-sm">
                        {showDeletePanel ? "expand_less" : "delete_outline"}
                    </span>
                    <span>{showDeletePanel ? "Ocultar eliminación de cuenta" : "Eliminar mi cuenta y datos"}</span>
                </button>

                {#if showDeletePanel}
                    <form
                        class="p-4 rounded-2xl bg-surface-container-lowest border border-error/30 shadow-sm flex flex-col gap-3"
                        onsubmit={handleDeleteAllData}
                    >
                        <div class="flex items-start gap-2 text-error">
                            <span class="material-symbols-outlined text-lg mt-0.5 shrink-0">warning</span>
                            <p class="font-body-sm text-xs text-on-surface">
                                Esta acción es irreversible y borra tus inscripciones, parciales, actas y cuenta para C.I. <strong>{user.cedula}</strong>.
                            </p>
                        </div>

                        <div class="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                            <div class="flex-1 flex flex-col gap-1">
                                <label
                                    class="font-label-sm text-xs text-on-surface font-semibold"
                                    for="delete-password"
                                >
                                    Confirmá con tu contraseña
                                </label>
                                <input
                                    class="w-full bg-surface-container-low text-on-surface font-body-md text-sm px-3.5 py-2 rounded-xl border border-error/35 focus:border-error focus:outline-none"
                                    id="delete-password"
                                    placeholder="Tu contraseña actual"
                                    required
                                    type="password"
                                    bind:value={deletePassword}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isDeletingData}
                                class="py-2 px-4 bg-error hover:opacity-90 text-white rounded-xl font-label-sm text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 shrink-0"
                            >
                                {#if isDeletingData}
                                    <span class="material-symbols-outlined text-base animate-spin">autorenew</span>
                                    <span>Eliminando...</span>
                                {:else}
                                    <span class="material-symbols-outlined text-base">delete_forever</span>
                                    <span>Eliminar todo</span>
                                {/if}
                            </button>
                        </div>

                        {#if deleteError}
                            <div
                                class="p-2.5 rounded-lg bg-error/10 text-error font-body-sm text-xs flex items-center gap-1.5"
                            >
                                <span class="material-symbols-outlined text-base">error</span>
                                <span>{deleteError}</span>
                            </div>
                        {/if}
                    </form>
                {/if}
            </div>
        </div>
    {/if}
</div>
