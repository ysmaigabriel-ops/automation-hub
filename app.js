
/**
 * AUTOMATION HUB
 * APP.JS
 *
 * Etapa 3F
 * Optimización de rendimiento y seguridad
 * Compatible con Backend V7
 * Esquema V2.1
 *
 * Módulos:
 * Dashboard, Clientes, Lanzamientos,
 * Campañas, Publicaciones,
 * Lógicas de automatización y Editor visual.
 */


/* =========================================
   ESTADO GLOBAL
========================================= */

const APP = {

  user: null,
  workspaces: [],
  workspaceId: "",
  workspace: null,

  summary: null,
  clients: [],
  launchTypes: [],

  page: "dashboard",
  editingClient: null,

  requestId: 0,
  workspaceGeneration: 0,

  saving: false,
  loading: false,

  loadedAt: 0

};


const $ = id => document.getElementById(id);


const PAGES = {

  dashboard: "Dashboard",
  clientes: "Clientes",
  lanzamientos: "Lanzamientos",
  campanas: "Campañas",
  publicaciones: "Publicaciones",
  automatizaciones: "Lógicas de automatización",
  disparadores: "Disparadores",
  mensajes: "Mensajes",
  etiquetas: "Etiquetas",
  campos: "Campos personalizados",
  historial: "Historial de versiones"

};


/* =========================================
   UTILIDADES
========================================= */

function escapeHTML(value) {

  return String(value ?? "").replace(

    /[&<>"']/g,

    c => ({

      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"

    })[c]

  );

}


function appContext() {

  return {

    session: sessionVersion,
    workspace: APP.workspaceId,
    generation: APP.workspaceGeneration

  };

}


function appContextValid(context) {

  return (

    context.session === sessionVersion &&

    context.workspace === APP.workspaceId &&

    context.generation === APP.workspaceGeneration

  );

}


/* =========================================
   ESTADO GLOBAL DE GUARDADO
========================================= */

function appModulesSaving() {

  return Boolean(

    LAN.saving ||

    (
      typeof CAM !== "undefined" &&
      CAM.saving
    ) ||

    (
      typeof PUB !== "undefined" &&
      PUB.saving
    ) ||

    (
      typeof LOG !== "undefined" &&
      LOG.saving
    ) ||

    (
      typeof ED !== "undefined" &&
      ED.saving
    )

  );

}


function appIsSaving() {

  return Boolean(

    APP.saving ||

    appModulesSaving()

  );

}


/* =========================================
   PROTECCIÓN DEL EDITOR VISUAL
========================================= */

function appEditorOpen() {

  return Boolean(

    typeof ED !== "undefined" &&

    ED.id

  );

}


function appCanLeaveEditor() {

  if (!appEditorOpen()) {

    return true;

  }

  if (typeof editorCanLeave === "function") {

    return editorCanLeave();

  }

  return true;

}


function appResetEditor() {

  if (

    typeof resetLogicEditor === "function"

  ) {

    resetLogicEditor();

  }

}


/* =========================================
   MEMORIA DEL WORKSPACE
========================================= */

function clearWorkspaceMemory() {

  APP.workspaceGeneration++;

  APP.workspace = null;

  APP.summary = null;

  APP.clients = [];

  APP.launchTypes = [];

  APP.loadedAt = 0;

  APP.loading = false;

  apiClearPending();

  resetLaunchModule();

  if (

    typeof resetCampaignModule === "function"

  ) {

    resetCampaignModule();

  }

  if (

    typeof resetPublicationModule === "function"

  ) {

    resetPublicationModule();

  }

  appResetEditor();

  if (

    typeof resetLogicModule === "function"

  ) {

    resetLogicModule();

  }

  $("pub-notification")?.remove();

  $("logNotification")?.remove();

}


/* =========================================
   LIMPIEZA DEL MÓDULO DE LANZAMIENTOS
========================================= */

function resetLaunchModule() {

  LAN.request++;

  LAN.dialogRequest++;

  LAN.tipos = [];

  LAN.registros = [];

  LAN.cliente = "";

  LAN.saving = false;

  LAN.loading = false;

  LAN.cache.clear();

  LAN.cacheContext = "";

  const dialog = $("launchDialog");

  if (dialog) {

    dialog.remove();

  }

}


/* =========================================
   RESTABLECER APLICACIÓN
========================================= */

function resetApp() {

  APP.requestId++;

  clearWorkspaceMemory();

  APP.user = null;

  APP.workspaces = [];

  APP.workspaceId = "";

  APP.editingClient = null;

  APP.saving = false;

  APP.page = "dashboard";

  if ($("clientDialog").open) {

    $("clientDialog").close();

  }

  $("clientForm").reset();

  $("clientFormStatus").hidden = true;

  $("saveClientButton").disabled = false;

  $("cancelClientButton").disabled = false;

  $("saveClientButton").textContent =
    "Guardar cliente";

  $("pageContent").replaceChildren();

  $("workspaceSelect").replaceChildren();

  $("userName").textContent = "";

  $("userRole").textContent = "";

  $("userAvatar").textContent = "";

  $("breadcrumb").textContent =
    "Dashboard";

  $("toast").hidden = true;

  clearTimeout(notify.timer);

  $("sidebar").classList.remove("open");

  $("connectionStatus").textContent =
    "● Conectando";

  $("connectionStatus")
    .classList.remove("offline");

}


/* =========================================
   NOTIFICACIONES
========================================= */

function notify(message, error = false) {

  const toast = $("toast");

  toast.textContent = message;

  toast.className =
    "toast" + (error ? " error" : "");

  toast.hidden = false;

  clearTimeout(notify.timer);

  notify.timer = setTimeout(() => {

    toast.hidden = true;

  }, 5000);

}


/* =========================================
   ESTADO DE CONEXIÓN
========================================= */

function setConnection(state) {

  const element = $("connectionStatus");

  const labels = {

    loading: "● Conectando",

    online: "● Conectado",

    offline: "● Error de conexión"

  };

  element.textContent =
    labels[state] || labels.loading;

  element.classList.toggle(

    "offline",

    state === "offline"

  );

}


/* =========================================
   PERMISOS
========================================= */

function canManageClients() {

  const summary = APP.summary;

  return Boolean(

    summary &&

    ["owner", "admin"].includes(summary.rol) &&

    summary.alcance === "todos"

  );

}


/* =========================================
   INICIAR APLICACIÓN
========================================= */

async function startApp(user, workspaces) {

  if (

    !Array.isArray(workspaces) ||

    !workspaces.length

  ) {

    throw new Error(

      "No tienes espacios de trabajo disponibles."

    );

  }

  clearWorkspaceMemory();

  APP.user = user;

  APP.workspaces = workspaces;

  const preferred = workspaces.find(

    w => w.id_workspace ===
      CONFIG.DEFAULT_WORKSPACE

  ) || workspaces[0];

  if (!preferred.id_workspace) {

    throw new Error(

      "El workspace no tiene un identificador válido."

    );

  }

  APP.workspaceId = preferred.id_workspace;

  APP.page = "dashboard";

  $("workspaceSelect").replaceChildren();

  workspaces.forEach(workspace => {

    const option = document.createElement("option");

    option.value = workspace.id_workspace;

    option.textContent =
      workspace.nombre || workspace.id_workspace;

    $("workspaceSelect").append(option);

  });

  $("workspaceSelect").value =
    APP.workspaceId;

  $("userName").textContent =
    user.nombre || "Usuario";

  $("userAvatar").textContent =

    (user.nombre || "U")
      .charAt(0)
      .toUpperCase();

  $("loginScreen").hidden = true;

  $("appScreen").hidden = false;

  await loadWorkspace();

}


/* =========================================
   CARGA UNIFICADA DEL WORKSPACE
   BACKEND V7
========================================= */

async function loadWorkspace() {

  if (!APP.workspaceId) {

    return;

  }

  if (appModulesSaving()) {

    notify(

      "Espera a que termine el guardado."

    );

    return;

  }

  if (!appCanLeaveEditor()) {

    return;

  }

  const request = ++APP.requestId;

  APP.workspaceGeneration++;

  const context = appContext();

  const inicio = performance.now();

  apiClearPending();


  /* INVALIDAR LANZAMIENTOS */

  LAN.request++;

  LAN.dialogRequest++;

  LAN.loading = false;

  LAN.cache.clear();

  LAN.cacheContext = "";

  const launchDialog = $("launchDialog");

  if (launchDialog) {

    launchDialog.remove();

  }


  /* INVALIDAR CAMPAÑAS */

  if (

    typeof resetCampaignModule === "function"

  ) {

    resetCampaignModule();

  }


  /* INVALIDAR PUBLICACIONES */

  if (

    typeof resetPublicationModule === "function"

  ) {

    resetPublicationModule();

  }


  /* INVALIDAR EDITOR Y LÓGICAS */

  appResetEditor();

  if (

    typeof resetLogicModule === "function"

  ) {

    resetLogicModule();

  }


  /* LIMPIAR INFORMACIÓN ANTERIOR */

  APP.loading = true;

  APP.summary = null;

  APP.clients = [];

  APP.launchTypes = [];

  APP.workspace = null;

  APP.loadedAt = 0;

  LAN.tipos = [];

  LAN.registros = [];

  $("userRole").textContent = "";

  $("pageContent").innerHTML = `

    <div class="panel">

      <div class="loading-state">

        <div class="loading-spinner"></div>

        <p>Cargando espacio de trabajo...</p>

      </div>

    </div>

  `;

  setConnection("loading");

  try {

    const result = await apiCargarWorkspace();

    if (

      request !== APP.requestId ||

      !appContextValid(context)

    ) {

      return;

    }

    if (

      !result ||

      !result.workspace ||

      !result.resumen ||

      !Array.isArray(result.clientes) ||

      !Array.isArray(result.tipos_lanzamiento)

    ) {

      throw new Error(

        "Respuesta del workspace inválida."

      );

    }

    if (

      result.workspace.id_workspace !==
        context.workspace

    ) {

      throw new Error(

        "El workspace recibido no coincide."

      );

    }


    /* GUARDAR INFORMACIÓN EN MEMORIA */

    APP.workspace = result.workspace;

    APP.summary = result.resumen;

    APP.clients = result.clientes;

    APP.launchTypes = result.tipos_lanzamiento;

    APP.loadedAt = Date.now();

    APP.loading = false;


    /* COMPATIBILIDAD CON LANZAMIENTOS */

    LAN.tipos = APP.launchTypes.slice();


    /* MOSTRAR ROL */

    $("userRole").textContent = ({

      owner: "Propietario",

      admin: "Administrador",

      editor: "Editor",

      lector: "Lector"

    })[APP.summary.rol] || APP.summary.rol || "";


    /* ESTADO DE CONEXIÓN */

    setConnection("online");


    /* DIAGNÓSTICO DE RENDIMIENTO */

    console.debug(

      "[Automation Hub]",

      "Workspace cargado",

      Math.round(performance.now() - inicio) + " ms",

      {

        clientes: APP.clients.length,

        tipos_lanzamiento: APP.launchTypes.length

      }

    );


    /* RENDERIZAR MÓDULO ACTUAL */

    navigate(APP.page);

  } catch (error) {

    if (

      request !== APP.requestId ||

      !appContextValid(context)

    ) {

      return;

    }

    APP.loading = false;

    setConnection("offline");

    $("pageContent").innerHTML = `

      <div class="panel">

        <h2>No se pudo cargar el workspace</h2>

        <p>${escapeHTML(error.message)}</p>

        <button
          class="button primary"
          id="retryWorkspace">

          Reintentar

        </button>

      </div>

    `;

    $("retryWorkspace").onclick =
      loadWorkspace;

  }

}


/* =========================================
   ACTUALIZACIÓN LOCAL DE MÉTRICAS
========================================= */

function updateSummaryMetric(key, delta) {

  if (!APP.summary) {

    return;

  }

  const current = Number(APP.summary[key]);

  if (!Number.isFinite(current)) {

    return;

  }

  APP.summary[key] = Math.max(

    0,

    current + delta

  );

}


/* =========================================
   SINCRONIZAR MÉTRICAS DE LÓGICAS
   CLIENTE ÚNICO
========================================= */

function syncLogicSummary() {

  if (

    !APP.summary ||

    typeof LOG === "undefined" ||

    !LOG.ready ||

    !Array.isArray(LOG.registros) ||

    LOG.workspaceId !== APP.workspaceId

  ) {

    return;

  }

  /*
   * Solo sincronizar el total global cuando
   * el workspace tiene exactamente un cliente.
   */

  if (APP.clients.length !== 1) {

    return;

  }

  if (

    APP.clients[0].id_cliente !== LOG.clienteId

  ) {

    return;

  }

  APP.summary.automatizaciones =
    LOG.registros.length;

  APP.summary.automatizaciones_activas =
    LOG.registros.filter(

      a => a.estado === "activo"

    ).length;

  APP.summary.automatizaciones_borrador =
    LOG.registros.filter(

      a => a.estado === "borrador"

    ).length;

}


/* =========================================
   ACTUALIZAR CLIENTE EN MEMORIA
========================================= */

function upsertClientMemory(client) {

  if (

    !client ||

    !client.id_cliente ||

    client.id_workspace !== APP.workspaceId

  ) {

    return false;

  }

  const index = APP.clients.findIndex(

    c => c.id_cliente === client.id_cliente

  );

  if (index >= 0) {

    APP.clients[index] = {

      ...APP.clients[index],

      ...client

    };

  } else {

    APP.clients.push(client);

  }

  if (APP.summary) {

    APP.summary.clientes =
      APP.clients.length;

  }


  /* INVALIDAR CACHÉ DEL CLIENTE MODIFICADO */

  lanInvalidarCache(client.id_cliente);

  if (

    typeof camInvalidarCache === "function"

  ) {

    camInvalidarCache(client.id_cliente);

  }

  if (

    typeof invalidatePublicationCache === "function"

  ) {

    invalidatePublicationCache();

  }

  if (

    typeof invalidateLogicCache === "function"

  ) {

    invalidateLogicCache();

  }

  return true;

}


/* =========================================
   NAVEGACIÓN
========================================= */

function navigate(page) {

  if (!Object.hasOwn(PAGES, page)) {

    page = "dashboard";

  }


  /* BLOQUEAR CAMBIOS DURANTE GUARDADO */

  if (appIsSaving()) {

    if (page !== APP.page) {

      notify(

        "Espera a que termine el guardado."

      );

      return;

    }

    if (appModulesSaving()) {

      return;

    }

  }


  /* PROTEGER CAMBIOS DEL EDITOR */

  if (appEditorOpen()) {

    if (!appCanLeaveEditor()) {

      return;

    }

    appResetEditor();

  }


  /* SALIR DEL MÓDULO DE LANZAMIENTOS */

  if (page !== "lanzamientos") {

    LAN.request++;

    LAN.dialogRequest++;

    LAN.loading = false;

    const dialog = $("launchDialog");

    if (dialog) {

      dialog.remove();

    }

  }


  /* SALIR DEL MÓDULO DE CAMPAÑAS */

  if (

    page !== "campanas" &&

    typeof CAM !== "undefined"

  ) {

    CAM.request++;

    CAM.dialogRequest++;

    CAM.loading = false;

    const dialog = $("campaignDialog");

    if (dialog) {

      dialog.remove();

    }

  }


  /* SALIR DEL MÓDULO DE PUBLICACIONES */

  if (

    page !== "publicaciones" &&

    typeof PUB !== "undefined"

  ) {

    PUB.requestId++;

    PUB.dialogRequest++;

    PUB.loading = false;

    PUB.editing = null;

    $("pub-dialog")?.remove();

    $("pub-notification")?.remove();

  }


  /* SALIR DEL MÓDULO DE LÓGICAS */

  if (

    page !== "automatizaciones" &&

    typeof LOG !== "undefined"

  ) {

    syncLogicSummary();

    LOG.requestId++;

    LOG.loading = false;

    if (

      typeof logCloseDialog === "function"

    ) {

      logCloseDialog(true);

    }

    $("logNotification")?.remove();

  }


  /* INVALIDAR REFERENCIAS DE OTROS MÓDULOS
     AL REGRESAR A LA BIBLIOTECA */

  if (

    page === "automatizaciones" &&

    ["lanzamientos", "campanas", "publicaciones"]

      .includes(APP.page) &&

    typeof invalidateLogicCache === "function"

  ) {

    invalidateLogicCache();

  }


  /* ACTUALIZAR NAVEGACIÓN */

  APP.page = page;

  $("breadcrumb").textContent =
    PAGES[page];

  document.querySelectorAll("[data-page]")
    .forEach(button => {

      button.classList.toggle(

        "active",

        button.dataset.page === page

      );

    });

  $("sidebar").classList.remove("open");

  if (APP.loading || !APP.summary) {

    return;

  }


  /* RENDERIZAR MÓDULO */

  switch (page) {

    case "dashboard":

      renderDashboard();

      break;

    case "clientes":

      renderClients();

      break;

    case "lanzamientos":

      renderLanzamientos();

      break;

    case "campanas":

      if (

        typeof renderCampanas === "function"

      ) {

        renderCampanas();

      } else {

        renderPending(page);

      }

      break;

    case "publicaciones":

      if (

        typeof renderPublicaciones === "function"

      ) {

        renderPublicaciones(

          $("pageContent")

        );

      } else {

        renderPending(page);

      }

      break;

    case "automatizaciones":

      if (

        typeof renderLogicas === "function"

      ) {

        renderLogicas(

          $("pageContent")

        );

      } else {

        renderPending(page);

      }

      break;

    default:

      renderPending(page);

  }

}


/* =========================================
   COMPONENTE DE MÉTRICAS
========================================= */

function metric(label, value, icon) {

  return `

    <div class="metric">

      <div class="metric-icon">

        ${escapeHTML(icon)}

      </div>

      <div class="metric-value">

        ${escapeHTML(value ?? "—")}

      </div>

      <div class="metric-label">

        ${escapeHTML(label)}

      </div>

    </div>

  `;

}


/* =========================================
   DASHBOARD
========================================= */

function renderDashboard() {

  syncLogicSummary();

  const s = APP.summary;

  if (!s) {

    return;

  }

  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>

          Hola, ${escapeHTML(APP.user?.nombre)}

        </h1>

        <p>

          Organiza y documenta tus automatizaciones.

        </p>

      </div>

      ${canManageClients() ? `

        <button
          class="button primary"
          id="dashboardNewClient">

          + Nuevo cliente

        </button>

      ` : ""}

    </div>


    <div class="metrics">

      ${metric(
        "Lógicas de automatización",
        s.automatizaciones,
        "⌘"
      )}

      ${metric(
        "Lanzamientos",
        s.lanzamientos,
        "↗"
      )}

      ${metric(
        "Campañas",
        s.campanas,
        "◎"
      )}

      ${metric(
        "Publicaciones",
        s.publicaciones,
        "▤"
      )}

      ${metric(
        "Clientes",
        s.clientes,
        "▦"
      )}

      ${metric(
        "Tipos de lanzamiento",
        s.tipos_lanzamiento,
        "◈"
      )}

      ${metric(
        "Lógicas activas",
        s.automatizaciones_activas,
        "✓"
      )}

      ${metric(
        "Lógicas en borrador",
        s.automatizaciones_borrador,
        "✎"
      )}

    </div>


    <div class="panel">

      <div class="panel-heading">

        <h2>Accesos rápidos</h2>

      </div>

      <div class="toolbar">

        <button
          class="button secondary"
          id="quickClients">

          ▦ Clientes

        </button>

        <button
          class="button secondary"
          id="quickLaunches">

          ↗ Lanzamientos

        </button>

        <button
          class="button secondary"
          id="quickCampaigns">

          ◎ Campañas

        </button>

        <button
          class="button secondary"
          id="quickPublications">

          ▤ Publicaciones

        </button>

        <button
          class="button secondary"
          id="quickLogics">

          ⌘ Lógicas de automatización

        </button>

      </div>

    </div>


    <div class="panel">

      <div class="panel-heading">

        <h2>Clientes registrados</h2>

        <button
          class="button secondary small"
          id="viewClients">

          Ver clientes

        </button>

      </div>

      <div id="dashboardClients"></div>

    </div>


    <div class="panel">

      <div class="panel-heading">

        <h2>Estado del espacio de trabajo</h2>

        <button
          class="button secondary small"
          id="refreshDashboard">

          Actualizar

        </button>

      </div>

      <p>

        <strong>Workspace:</strong>

        ${escapeHTML(s.nombre)}

      </p>

      <p>

        <strong>Miembros:</strong>

        ${escapeHTML(s.miembros ?? "—")}

      </p>

      <p class="muted">

        Última sincronización:

        ${escapeHTML(

          APP.loadedAt

            ? new Date(APP.loadedAt)
                .toLocaleString("es-MX")

            : "—"

        )}

      </p>

      <p class="muted">

        Información obtenida de Google Sheets.

      </p>

    </div>

  `;


  /* EVENTOS */

  if ($("dashboardNewClient")) {

    $("dashboardNewClient").onclick =
      () => openClient();

  }

  $("quickClients").onclick =
    () => navigate("clientes");

  $("quickLaunches").onclick =
    () => navigate("lanzamientos");

  $("quickCampaigns").onclick =
    () => navigate("campanas");

  $("quickPublications").onclick =
    () => navigate("publicaciones");

  $("quickLogics").onclick =
    () => navigate("automatizaciones");

  $("viewClients").onclick =
    () => navigate("clientes");

  $("refreshDashboard").onclick = () => {

    if (!appIsSaving()) {

      loadWorkspace();

    }

  };


  /* CLIENTES RECIENTES */

  if (!APP.clients.length) {

    $("dashboardClients").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">▦</div>

        <h3>Aún no tienes clientes</h3>

        <p>

          Registra la primera marca para comenzar
          a organizar tus lanzamientos.

        </p>

      </div>

    `;

    return;

  }

  $("dashboardClients").innerHTML = `

    <div class="table-wrap">

      <table>

        <thead>

          <tr>

            <th>Cliente</th>

            <th>Estado</th>

            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${APP.clients.slice(0, 5).map(c => `

            <tr>

              <td class="client-name">

                ${escapeHTML(c.nombre)}

              </td>

              <td>

                ${stateBadge(c.estado)}

              </td>

              <td>

                <button
                  class="button secondary small"
                  data-dashboard-launches="${escapeHTML(c.id_cliente)}">

                  Ver lanzamientos

                </button>

              </td>

            </tr>

          `).join("")}

        </tbody>

      </table>

    </div>

  `;

  $("dashboardClients")
    .querySelectorAll("[data-dashboard-launches]")
    .forEach(button => {

      button.onclick = () => {

        if (appIsSaving()) return;

        LAN.cliente =
          button.dataset.dashboardLaunches;

        navigate("lanzamientos");

      };

    });

}


/* =========================================
   ESTADOS
========================================= */

function stateBadge(state) {

  const clases = {

    activo: "active",

    borrador: "draft",

    pausado: "paused",

    inactivo: "inactive",

    archivado: "archived"

  };

  return `

    <span class="state ${clases[state] || ""}">

      ${escapeHTML(state || "Sin estado")}

    </span>

  `;

}


/* =========================================
   MÓDULO DE CLIENTES
========================================= */

function renderClients() {

  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>Clientes</h1>

        <p>

          Organiza las marcas que gestionas.

        </p>

      </div>

      ${canManageClients() ? `

        <button
          class="button primary"
          id="newClientButton">

          + Nuevo cliente

        </button>

      ` : ""}

    </div>


    <div class="panel">

      <div class="toolbar">

        <input
          id="clientSearch"
          class="search"
          type="search"
          placeholder="Buscar cliente..."
        >

        <select id="clientFilter">

          <option value="">

            Todos los estados

          </option>

          <option value="activo">

            Activos

          </option>

          <option value="inactivo">

            Inactivos

          </option>

        </select>

        <button
          class="button secondary"
          id="refreshClients">

          Actualizar

        </button>

      </div>

      <div id="clientTable"></div>

    </div>

  `;

  if ($("newClientButton")) {

    $("newClientButton").onclick =
      () => openClient();

  }

  $("clientSearch").oninput =
    renderClientTable;

  $("clientFilter").onchange =
    renderClientTable;

  $("refreshClients").onclick = () => {

    if (!appIsSaving()) {

      loadWorkspace();

    }

  };

  renderClientTable();

}


/* =========================================
   TABLA DE CLIENTES
   FILTROS LOCALES
========================================= */

function renderClientTable() {

  if (

    !$("clientSearch") ||

    !$("clientFilter") ||

    !$("clientTable")

  ) {

    return;

  }

  const search = $("clientSearch")
    .value.trim().toLowerCase();

  const filter = $("clientFilter").value;

  const clients = APP.clients.filter(c => {

    const text = [

      c.nombre,

      c.descripcion

    ].join(" ").toLowerCase();

    return text.includes(search) &&

      (!filter || c.estado === filter);

  });

  if (!clients.length) {

    $("clientTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">▦</div>

        <h3>No hay clientes para mostrar</h3>

        <p>

          Registra un cliente o modifica
          los filtros de búsqueda.

        </p>

      </div>

    `;

    return;

  }

  $("clientTable").innerHTML = `

    <div class="table-wrap">

      <table>

        <thead>

          <tr>

            <th>Cliente</th>

            <th>Descripción</th>

            <th>Estado</th>

            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${clients.map(c => `

            <tr>

              <td class="client-name">

                ${escapeHTML(c.nombre)}

              </td>

              <td>

                ${escapeHTML(c.descripcion || "—")}

              </td>

              <td>

                ${stateBadge(c.estado)}

              </td>

              <td>

                <div style="
                  display:flex;
                  gap:8px;
                  flex-wrap:wrap;
                ">

                  <button
                    class="button secondary small"
                    data-client-launches="${escapeHTML(c.id_cliente)}">

                    Lanzamientos

                  </button>

                  ${canManageClients() ? `

                    <button
                      class="button secondary small"
                      data-edit="${escapeHTML(c.id_cliente)}">

                      Editar

                    </button>

                  ` : ""}

                </div>

              </td>

            </tr>

          `).join("")}

        </tbody>

      </table>

    </div>

  `;

  $("clientTable")
    .querySelectorAll("[data-edit]")
    .forEach(button => {

      button.onclick = () => {

        openClient(button.dataset.edit);

      };

    });

  $("clientTable")
    .querySelectorAll("[data-client-launches]")
    .forEach(button => {

      button.onclick = () => {

        if (appIsSaving()) return;

        LAN.cliente =
          button.dataset.clientLaunches;

        navigate("lanzamientos");

      };

    });

}


/* =========================================
   ABRIR FORMULARIO DE CLIENTE
========================================= */

function openClient(id = null) {

  if (

    APP.loading ||

    appIsSaving()

  ) {

    return;

  }

  if (!canManageClients()) {

    notify("Permiso insuficiente.", true);

    return;

  }

  const client = id

    ? APP.clients.find(
        c => c.id_cliente === id
      )

    : null;

  if (id && !client) {

    notify("Cliente no encontrado.", true);

    return;

  }

  APP.editingClient =
    client?.id_cliente || null;

  $("clientForm").reset();

  $("clientDialogTitle").textContent =

    client ? "Editar cliente" : "Nuevo cliente";

  $("clientName").value =
    client?.nombre || "";

  $("clientDescription").value =
    client?.descripcion || "";

  $("clientLogo").value =
    client?.logo_url || "";

  $("clientState").value =
    client?.estado || "activo";

  $("clientStateField").hidden =
    !client;

  $("clientFormStatus").hidden = true;

  $("clientDialog").showModal();

}


/* =========================================
   GUARDAR CLIENTE
   SIN RECARGA GENERAL
========================================= */

async function saveClient(event) {

  event.preventDefault();

  if (

    APP.loading ||

    appIsSaving() ||

    !canManageClients()

  ) {

    return;

  }

  const context = appContext();

  const editing = APP.editingClient;

  const data = {

    nombre: $("clientName").value.trim(),

    descripcion:
      $("clientDescription").value.trim(),

    logo_url:
      $("clientLogo").value.trim()

  };

  $("clientFormStatus").hidden = true;

  if (!data.nombre) {

    $("clientFormStatus").textContent =
      "El nombre del cliente es obligatorio.";

    $("clientFormStatus").hidden = false;

    return;

  }

  if (

    data.logo_url &&

    !/^https:\/\//i.test(data.logo_url)

  ) {

    $("clientFormStatus").textContent =
      "La URL del logotipo debe comenzar con https://";

    $("clientFormStatus").hidden = false;

    return;

  }

  if (editing) {

    data.id_cliente = editing;

    data.estado = $("clientState").value;

  }

  APP.saving = true;

  $("saveClientButton").disabled = true;

  $("cancelClientButton").disabled = true;

  $("saveClientButton").textContent =
    "Guardando cliente...";

  let necesitaSincronizacion = false;

  try {

    const result = await workspaceAPI(

      editing

        ? "clientes.actualizar"

        : "clientes.crear",

      data

    );

    if (!appContextValid(context)) {

      return;

    }


    /* ACTUALIZAR MEMORIA */

    const client = result?.cliente || result;

    const updated = upsertClientMemory(client);


    /* CERRAR FORMULARIO */

    $("clientDialog").close();

    APP.editingClient = null;

    APP.page = "clientes";


    /* NOTIFICACIÓN */

    notify(

      editing

        ? "Cliente actualizado correctamente."

        : "Cliente registrado correctamente."

    );


    /* ACTUALIZAR INTERFAZ */

    if (updated) {

      if ($("clientTable")) {

        renderClientTable();

      } else {

        navigate("clientes");

      }

      console.debug(

        "[Automation Hub]",

        "Cliente actualizado en memoria",

        "Sin recarga del workspace"

      );

    } else {

      necesitaSincronizacion = true;

    }

  } catch (error) {

    if (!appContextValid(context)) {

      return;

    }

    $("clientFormStatus").textContent =
      error.message;

    $("clientFormStatus").hidden = false;

  } finally {

    if (appContextValid(context)) {

      APP.saving = false;

      $("saveClientButton").disabled = false;

      $("cancelClientButton").disabled = false;

      $("saveClientButton").textContent =
        "Guardar cliente";

    }

  }

  /*
   * Ejecutar la sincronización después de
   * liberar el estado de guardado.
   */

  if (

    necesitaSincronizacion &&

    appContextValid(context)

  ) {

    await loadWorkspace();

  }

}


/* =========================================
   MÓDULOS PENDIENTES
========================================= */

function renderPending(page) {

  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>${escapeHTML(PAGES[page])}</h1>

        <p>Documentación de automatizaciones</p>

      </div>

    </div>

    <div class="panel">

      <div class="empty-state">

        <div class="empty-icon">⌘</div>

        <h3>Módulo pendiente de habilitación</h3>

        <p>

          Este módulo todavía no permite
          registrar ni consultar información.

        </p>

        <button
          class="button secondary"
          id="backDashboard">

          Volver al dashboard

        </button>

      </div>

    </div>

  `;

  $("backDashboard").onclick =
    () => navigate("dashboard");

}


/* =========================================
   INICIALIZACIÓN
========================================= */

window.addEventListener("load", () => {


  /* NAVEGACIÓN */

  document.querySelectorAll("[data-page]")
    .forEach(button => {

      button.onclick = () => {

        navigate(button.dataset.page);

      };

    });


  /* CERRAR SESIÓN */

  $("logoutButton").onclick = () => {

    if (appIsSaving()) {

      notify(

        "Espera a que termine el guardado."

      );

      return;

    }

    if (!appCanLeaveEditor()) {

      return;

    }

    logout();

  };


  /* CAMBIAR WORKSPACE */

  $("workspaceSelect").onchange = event => {

    if (appIsSaving()) {

      event.target.value =
        APP.workspaceId;

      notify(

        "Espera a que termine el guardado."

      );

      return;

    }

    const nextWorkspace = event.target.value;

    if (nextWorkspace === APP.workspaceId) {

      return;

    }

    if (!APP.workspaces.some(

      w => w.id_workspace === nextWorkspace

    )) {

      event.target.value =
        APP.workspaceId;

      notify(

        "Espacio de trabajo no autorizado.",

        true

      );

      return;

    }

    if (!appCanLeaveEditor()) {

      event.target.value =
        APP.workspaceId;

      return;

    }

    if ($("clientDialog").open) {

      $("clientDialog").close();

    }

    APP.requestId++;

    clearWorkspaceMemory();

    APP.workspaceId = nextWorkspace;

    APP.page = "dashboard";

    APP.editingClient = null;

    loadWorkspace();

  };


  /* MENÚ MÓVIL */

  $("mobileMenu").onclick = () => {

    $("sidebar").classList.toggle("open");

  };


  /* FORMULARIO DE CLIENTES */

  $("clientForm").onsubmit =
    saveClient;

  $("cancelClientButton").onclick = () => {

    if (!APP.saving) {

      $("clientDialog").close();

    }

  };

  $("clientDialog").addEventListener(

    "cancel",

    event => {

      if (APP.saving) {

        event.preventDefault();

      }

    }

  );

  $("clientDialog").addEventListener(

    "close",

    () => {

      if (!APP.saving) {

        APP.editingClient = null;

      }

    }

  );


  /* AUTENTICACIÓN CON GOOGLE */

  initializeGoogle();

});


/* =========================================
   FIN DE APP.JS

   AUTOMATION HUB
   ETAPA 3F
   BACKEND V7
   ESQUEMA V2.1
========================================= */
