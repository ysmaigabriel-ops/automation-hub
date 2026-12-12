
/**
 * AUTOMATION HUB
 * APP.JS
 * Panel administrativo
 * Módulos: Dashboard, Clientes y Lanzamientos
 */

const APP = {

  user: null,
  workspaces: [],
  workspaceId: "",
  summary: null,
  clients: [],
  page: "dashboard",
  editingClient: null,
  requestId: 0,
  saving: false

};


const $ = id => document.getElementById(id);


const PAGES = {

  dashboard: "Dashboard",
  clientes: "Clientes",
  lanzamientos: "Lanzamientos",
  campanas: "Campañas",
  publicaciones: "Publicaciones",
  automatizaciones: "Automatizaciones",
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


function resetLaunchModule() {

  LAN.request++;

  LAN.tipos = [];

  LAN.registros = [];

  LAN.cliente = "";

  const dialog = $("launchDialog");

  if (dialog) {

    dialog.remove();

  }

}


/* =========================================
   RESTABLECER APLICACIÓN
========================================= */

function resetApp() {

  resetLaunchModule();

  APP.requestId++;

  APP.user = null;

  APP.workspaces = [];

  APP.workspaceId = "";

  APP.summary = null;

  APP.clients = [];

  APP.editingClient = null;

  APP.saving = false;

  APP.page = "dashboard";

  if ($("clientDialog").open) {

    $("clientDialog").close();

  }

  $("clientForm").reset();

  $("clientFormStatus").hidden = true;

  $("saveClientButton").disabled = false;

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
    (user.nombre || "U").charAt(0).toUpperCase();

  $("loginScreen").hidden = true;

  $("appScreen").hidden = false;

  await loadWorkspace();

}


/* =========================================
   CARGAR WORKSPACE
========================================= */

async function loadWorkspace() {

  const request = ++APP.requestId;

  const session = sessionVersion;

  const workspace = APP.workspaceId;

  LAN.request++;

  APP.summary = null;

  APP.clients = [];

  $("pageContent").innerHTML = `

    <div class="panel">

      Cargando espacio de trabajo...

    </div>

  `;

  $("connectionStatus").textContent =
    "● Conectando";

  try {

    const [summary, clients] = await Promise.all([

      workspaceAPI("workspaces.resumen"),

      workspaceAPI("clientes.listar")

    ]);

    if (
      request !== APP.requestId ||
      session !== sessionVersion ||
      workspace !== APP.workspaceId
    ) {

      return;

    }

    if (
      !summary ||
      !Array.isArray(clients)
    ) {

      throw new Error(
        "Respuesta del workspace inválida."
      );

    }

    APP.summary = summary;

    APP.clients = clients;

    $("userRole").textContent =

      ({

        owner: "Propietario",

        admin: "Administrador",

        editor: "Editor",

        lector: "Lector"

      })[summary.rol] || summary.rol || "";

    $("connectionStatus").textContent =
      "● Conectado";

    $("connectionStatus")
      .classList.remove("offline");

    navigate(APP.page);

  } catch (error) {

    if (
      request !== APP.requestId ||
      session !== sessionVersion ||
      workspace !== APP.workspaceId
    ) {

      return;

    }

    $("connectionStatus").textContent =
      "● Error de conexión";

    $("connectionStatus")
      .classList.add("offline");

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
   NAVEGACIÓN
========================================= */

function navigate(page) {

  if (!Object.hasOwn(PAGES, page)) {

    page = "dashboard";

  }

  if (
    APP.saving ||
    LAN.saving
  ) {

    if (page !== APP.page) {

      notify(
        "Espera a que termine el guardado."
      );

      return;

    }

  }

  if (page !== "lanzamientos") {

    LAN.request++;

    const dialog = $("launchDialog");

    if (dialog) {

      dialog.remove();

    }

  }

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

  if (!APP.summary) {

    return;

  }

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

  const s = APP.summary;

  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>

          Hola, ${escapeHTML(APP.user.nombre)}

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
        "Automatizaciones",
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
        "Flujos activos",
        s.automatizaciones_activas,
        "✓"
      )}

      ${metric(
        "Flujos en borrador",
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

      <h2>Estado del espacio de trabajo</h2>

      <p>

        <strong>Workspace:</strong>

        ${escapeHTML(s.nombre)}

      </p>

      <p>

        <strong>Miembros:</strong>

        ${escapeHTML(s.miembros ?? "—")}

      </p>

      <p class="muted">

        Información obtenida de Google Sheets.

      </p>

    </div>

  `;

  if ($("dashboardNewClient")) {

    $("dashboardNewClient").onclick =
      () => openClient();

  }

  $("quickClients").onclick =
    () => navigate("clientes");

  $("quickLaunches").onclick =
    () => navigate("lanzamientos");

  $("viewClients").onclick =
    () => navigate("clientes");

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

  } else {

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

          LAN.cliente =
            button.dataset.dashboardLaunches;

          navigate("lanzamientos");

        };

      });

  }

}


/* =========================================
   ESTADOS
========================================= */

function stateBadge(state) {

  return `

    <span class="state
      ${state === "activo" ? "active" : ""}">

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

  $("refreshClients").onclick =
    loadWorkspace;

  renderClientTable();

}


/* =========================================
   TABLA DE CLIENTES
========================================= */

function renderClientTable() {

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

                    data-client-launches="${escapeHTML(c.id_cliente)}"

                  >

                    Lanzamientos

                  </button>

                  ${canManageClients() ? `

                    <button

                      class="button secondary small"

                      data-edit="${escapeHTML(c.id_cliente)}"

                    >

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

  if (APP.saving || LAN.saving) {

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
========================================= */

async function saveClient(event) {

  event.preventDefault();

  if (
    APP.saving ||
    LAN.saving ||
    !canManageClients()
  ) {

    return;

  }

  const current = sessionVersion;

  const workspace = APP.workspaceId;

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
    "Guardando...";

  try {

    await workspaceAPI(

      editing

        ? "clientes.actualizar"

        : "clientes.crear",

      data

    );

    if (
      current !== sessionVersion ||
      workspace !== APP.workspaceId
    ) {

      return;

    }

    $("clientDialog").close();

    notify(

      editing

        ? "Cliente actualizado correctamente."

        : "Cliente registrado correctamente."

    );

    APP.page = "clientes";

    await loadWorkspace();

  } catch (error) {

    if (
      current !== sessionVersion ||
      workspace !== APP.workspaceId
    ) {

      return;

    }

    $("clientFormStatus").textContent =
      error.message;

    $("clientFormStatus").hidden = false;

  } finally {

    if (current === sessionVersion) {

      APP.saving = false;

      $("saveClientButton").disabled = false;

      $("cancelClientButton").disabled = false;

      $("saveClientButton").textContent =
        "Guardar cliente";

    }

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
   INICIALIZACIÓN DE LA APLICACIÓN
========================================= */

window.addEventListener("load", () => {

  document.querySelectorAll("[data-page]")
    .forEach(button => {

      button.onclick = () => {

        navigate(button.dataset.page);

      };

    });


  /* CERRAR SESIÓN */

  $("logoutButton").onclick = () => {

    logout();

  };


  /* CAMBIAR WORKSPACE */

  $("workspaceSelect").onchange = event => {

    if (APP.saving || LAN.saving) {

      event.target.value =
        APP.workspaceId;

      notify(
        "Espera a que termine el guardado."
      );

      return;

    }

    if ($("clientDialog").open) {

      $("clientDialog").close();

    }

    resetLaunchModule();

    APP.workspaceId =
      event.target.value;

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
