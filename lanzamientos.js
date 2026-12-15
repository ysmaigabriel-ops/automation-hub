
/**
 * AUTOMATION HUB
 * LANZAMIENTOS.JS
 *
 * Etapa 3E
 * Optimización de rendimiento
 * Compatible con Backend V6
 * Integración con Campañas y Publicaciones
 */


/* =========================================
   ESTADO DEL MÓDULO
========================================= */

const LAN = {

  tipos: [],
  registros: [],
  cliente: "",

  request: 0,
  dialogRequest: 0,

  saving: false,
  loading: false,

  cache: new Map(),

  cacheContext: "",

  cacheTTL: 5 * 60 * 1000

};


/* =========================================
   PERMISOS
========================================= */

function lanPuedeEditar() {

  return ["owner", "admin", "editor"]
    .includes(APP.summary?.rol);

}


/* =========================================
   UTILIDADES
========================================= */

function lanOpciones(
  lista,
  campoId,
  seleccionado = ""
) {

  return lista.map(item => `

    <option
      value="${escapeHTML(item[campoId])}"
      ${item[campoId] === seleccionado
        ? "selected"
        : ""}>

      ${escapeHTML(item.nombre)}

    </option>

  `).join("");

}


function lanFecha(valor) {

  return valor
    ? String(valor).slice(0, 10)
    : "";

}


function lanVigente(
  request,
  workspace,
  session
) {

  return (

    request === LAN.request &&

    workspace === APP.workspaceId &&

    session === sessionVersion &&

    APP.page === "lanzamientos"

  );

}


/* =========================================
   CONTEXTO DE MEMORIA
========================================= */

function lanContextKey() {

  return JSON.stringify([

    sessionVersion,

    APP.workspaceId,

    APP.workspaceGeneration,

    APP.loadedAt

  ]);

}


function lanPrepararMemoria() {

  const context = lanContextKey();

  if (LAN.cacheContext !== context) {

    LAN.cache.clear();

    LAN.registros = [];

    LAN.cacheContext = context;

    LAN.dialogRequest++;

  }

  LAN.tipos = Array.isArray(APP.launchTypes)

    ? APP.launchTypes.slice()

    : [];

}


/* =========================================
   CACHÉ POR CLIENTE
========================================= */

function lanCacheKey(cliente) {

  return JSON.stringify([

    lanContextKey(),

    cliente

  ]);

}


function lanLeerCache(cliente) {

  const key = lanCacheKey(cliente);

  const item = LAN.cache.get(key);

  if (!item) {

    return null;

  }

  if (

    Date.now() - item.timestamp >

    LAN.cacheTTL

  ) {

    LAN.cache.delete(key);

    return null;

  }

  return item.registros.map(

    registro => ({ ...registro })

  );

}


function lanGuardarCache(
  cliente,
  registros,
  timestamp = Date.now()
) {

  LAN.cache.set(

    lanCacheKey(cliente),

    {

      registros: registros.map(

        registro => ({ ...registro })

      ),

      timestamp

    }

  );

}


function lanInvalidarCache(cliente = null) {

  if (cliente) {

    LAN.cache.delete(

      lanCacheKey(cliente)

    );

  } else {

    LAN.cache.clear();

  }

}


/* =========================================
   ESTADO DE CARGA
========================================= */

function lanMostrarCarga() {

  LAN.loading = true;

  if ($("newLaunch")) {

    $("newLaunch").disabled = true;

  }

  if ($("launchTable")) {

    $("launchTable").innerHTML = `

      <div class="loading-state">

        <div class="loading-spinner"></div>

        <p>Cargando lanzamientos...</p>

      </div>

    `;

  }

}


function lanActualizarBotonNuevo() {

  const button = $("newLaunch");

  if (!button) {

    return;

  }

  const cliente = APP.clients.find(

    c => c.id_cliente === LAN.cliente

  );

  button.disabled = (

    LAN.loading ||

    LAN.saving ||

    !lanPuedeEditar() ||

    cliente?.estado !== "activo" ||

    !LAN.tipos.some(

      t => t.estado === "activo"

    )

  );

}


/* =========================================
   RENDERIZAR MÓDULO
========================================= */

async function renderLanzamientos() {

  if (!APP.summary || APP.loading) {

    return;

  }

  LAN.request++;

  LAN.dialogRequest++;

  LAN.loading = false;

  lanPrepararMemoria();

  LAN.registros = [];

  const clienteActual = APP.clients.find(

    c => c.id_cliente === LAN.cliente

  );

  LAN.cliente = clienteActual

    ? clienteActual.id_cliente

    : APP.clients[0]?.id_cliente || "";


  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>Lanzamientos</h1>

        <p>
          Organiza los lanzamientos de tus clientes.
        </p>

      </div>

      ${lanPuedeEditar() ? `

        <button
          class="button primary"
          id="newLaunch"
          disabled>

          + Nuevo lanzamiento

        </button>

      ` : ""}

    </div>

    <div class="panel">

      <div class="toolbar">

        <select id="launchClient">

          ${APP.clients.length

            ? lanOpciones(
                APP.clients,
                "id_cliente",
                LAN.cliente
              )

            : '<option value="">Sin clientes</option>'}

        </select>

        <input
          id="launchSearch"
          class="search"
          type="search"
          placeholder="Buscar lanzamiento...">

        <select id="launchTypeFilter">

          <option value="">Todos los tipos</option>

          ${lanOpciones(
            LAN.tipos,
            "id_tipo_lanzamiento"
          )}

        </select>

        <select id="launchStateFilter">

          <option value="">Todos los estados</option>

        </select>

        <button
          class="button secondary"
          id="refreshLaunches">

          Actualizar

        </button>

      </div>

      <div
        id="launchSyncStatus"
        class="muted launch-sync-status">

      </div>

      <div id="launchTable"></div>

    </div>

  `;


  /* EVENTOS */

  $("launchClient").onchange = event => {

    if (LAN.saving) {

      event.target.value = LAN.cliente;

      return;

    }

    LAN.cliente = event.target.value;

    LAN.dialogRequest++;

    $("launchSearch").value = "";

    $("launchTypeFilter").value = "";

    $("launchStateFilter").value = "";

    cargarLanzamientos();

  };


  $("launchSearch").oninput =
    renderTablaLanzamientos;


  $("launchTypeFilter").onchange =
    renderTablaLanzamientos;


  $("launchStateFilter").onchange =
    renderTablaLanzamientos;


  $("refreshLaunches").onclick = () => {

    if (!LAN.saving) {

      cargarLanzamientos(true);

    }

  };


  if ($("newLaunch")) {

    $("newLaunch").onclick =

      () => abrirLanzamiento();

  }


  /* SIN CLIENTES */

  if (!APP.clients.length) {

    $("launchClient").disabled = true;

    $("refreshLaunches").disabled = true;

    $("launchTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">↗</div>

        <h3>Primero registra un cliente</h3>

        <p>
          Cada lanzamiento debe pertenecer a una marca.
        </p>

        <button
          class="button secondary"
          id="launchGoClients">

          Ir a clientes

        </button>

      </div>

    `;

    $("launchGoClients").onclick =

      () => navigate("clientes");

    return;

  }


  /* CARGAR REGISTROS */

  await cargarLanzamientos();

}


/* =========================================
   CARGAR LANZAMIENTOS
========================================= */

async function cargarLanzamientos(
  force = false
) {

  if (

    !LAN.cliente ||

    LAN.saving ||

    APP.page !== "lanzamientos" ||

    !$("launchTable")

  ) {

    return;

  }

  lanPrepararMemoria();

  const request = ++LAN.request;

  const workspace = APP.workspaceId;

  const session = sessionVersion;

  const context = lanContextKey();

  const cliente = LAN.cliente;

  const inicio = performance.now();

  LAN.dialogRequest++;

  LAN.registros = [];

  LAN.loading = false;


  /* VALIDAR CLIENTE */

  if (!APP.clients.some(

    c => c.id_cliente === cliente

  )) {

    $("launchTable").textContent =

      "Cliente no disponible.";

    lanActualizarBotonNuevo();

    return;

  }


  /* ACTUALIZACIÓN FORZADA */

  if (force) {

    lanInvalidarCache(cliente);

  }


  /* INTENTAR LEER DESDE MEMORIA */

  const cached = force

    ? null

    : lanLeerCache(cliente);

  if (cached !== null) {

    LAN.registros = cached;

    LAN.loading = false;

    lanActualizarFiltros();

    lanActualizarBotonNuevo();

    renderTablaLanzamientos();

    lanMostrarSincronizacion("memory");

    console.debug(

      "[Automation Hub Lanzamientos]",

      "Datos recuperados de memoria",

      Math.round(

        performance.now() - inicio

      ) + " ms"

    );

    return;

  }


  /* CONSULTAR BACKEND */

  lanMostrarCarga();

  if ($("launchSyncStatus")) {

    $("launchSyncStatus").textContent = "";

  }

  try {

    const registros = await workspaceAPI(

      "lanzamientos.listar",

      {

        id_cliente: cliente

      }

    );


    /* VALIDAR CONTEXTO */

    if (

      !lanVigente(
        request,
        workspace,
        session
      ) ||

      context !== lanContextKey() ||

      cliente !== LAN.cliente

    ) {

      return;

    }


    /* VALIDAR RESPUESTA */

    if (

      !Array.isArray(registros) ||

      registros.some(

        r => !r.id_lanzamiento ||

          r.id_cliente !== cliente

      )

    ) {

      throw new Error(

        "Respuesta de lanzamientos inválida."

      );

    }


    /* GUARDAR EN MEMORIA */

    LAN.registros = registros;

    lanGuardarCache(

      cliente,

      registros

    );

    LAN.loading = false;


    /* ACTUALIZAR INTERFAZ */

    lanActualizarFiltros();

    lanActualizarBotonNuevo();

    renderTablaLanzamientos();

    lanMostrarSincronizacion("server");


    /* DIAGNÓSTICO */

    console.debug(

      "[Automation Hub Lanzamientos]",

      "Datos obtenidos del servidor",

      Math.round(

        performance.now() - inicio

      ) + " ms",

      {

        registros: registros.length

      }

    );

  } catch (error) {

    if (

      !lanVigente(
        request,
        workspace,
        session
      ) ||

      context !== lanContextKey() ||

      cliente !== LAN.cliente

    ) {

      return;

    }

    LAN.loading = false;

    LAN.registros = [];

    if ($("newLaunch")) {

      $("newLaunch").disabled = true;

    }

    $("launchTable").innerHTML = `

      <div class="empty-state">

        <h3>No se pudieron cargar los lanzamientos</h3>

        <p>${escapeHTML(error.message)}</p>

        <button
          class="button secondary"
          id="retryLaunches">

          Reintentar

        </button>

      </div>

    `;

    $("retryLaunches").onclick =

      () => cargarLanzamientos(true);

  }

}


/* =========================================
   INFORMACIÓN DE SINCRONIZACIÓN
========================================= */

function lanMostrarSincronizacion(origen) {

  const element = $("launchSyncStatus");

  if (!element) {

    return;

  }

  const item = LAN.cache.get(

    lanCacheKey(LAN.cliente)

  );

  const fecha = item?.timestamp

    ? new Date(item.timestamp)
        .toLocaleTimeString("es-MX")

    : "—";

  element.textContent =

    origen === "memory"

      ? "Datos en memoria · Consulta: " + fecha

      : "Sincronizado · " + fecha;

}


/* =========================================
   ACTUALIZAR FILTROS
========================================= */

function lanActualizarFiltros() {

  const select = $("launchStateFilter");

  if (!select) {

    return;

  }

  const seleccionado = select.value;

  const estados = [...new Set(

    LAN.registros

      .map(r => r.estado)

      .filter(Boolean)

  )];

  select.innerHTML = `

    <option value="">Todos los estados</option>

    ${estados.map(estado => `

      <option
        value="${escapeHTML(estado)}">

        ${escapeHTML(estado)}

      </option>

    `).join("")}

  `;

  select.value = estados.includes(seleccionado)

    ? seleccionado

    : "";

}


/* =========================================
   TABLA DE LANZAMIENTOS
   FILTROS LOCALES
========================================= */

function renderTablaLanzamientos() {

  if (

    LAN.loading ||

    !$("launchTable") ||

    !$("launchSearch") ||

    !$("launchTypeFilter") ||

    !$("launchStateFilter")

  ) {

    return;

  }

  const buscar = $("launchSearch")

    .value.trim().toLowerCase();

  const tipo = $("launchTypeFilter").value;

  const estado = $("launchStateFilter").value;

  const registros = LAN.registros.filter(l => {

    const texto = [

      l.nombre,

      l.descripcion,

      l.objetivo

    ].join(" ").toLowerCase();

    return texto.includes(buscar) &&

      (!tipo || l.id_tipo_lanzamiento === tipo) &&

      (!estado || l.estado === estado);

  });


  /* SIN RESULTADOS */

  if (!registros.length) {

    $("launchTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">↗</div>

        <h3>No hay lanzamientos para mostrar</h3>

        <p>
          Registra un lanzamiento o modifica los filtros.
        </p>

      </div>

    `;

    return;

  }


  /* ÍNDICE DE TIPOS */

  const tipos = new Map(

    LAN.tipos.map(t => [

      t.id_tipo_lanzamiento,

      t

    ])

  );


  /* TABLA */

  $("launchTable").innerHTML = `

    <div class="table-wrap">

      <table>

        <thead>

          <tr>

            <th>Lanzamiento</th>
            <th>Tipo</th>
            <th>Inicio</th>
            <th>Finalización</th>
            <th>Estado</th>
            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${registros.map(l => {

            const tipo = tipos.get(

              l.id_tipo_lanzamiento

            );

            return `

              <tr>

                <td>

                  <strong>${escapeHTML(l.nombre)}</strong>

                  ${l.descripcion ? `

                    <div class="muted launch-description">${escapeHTML(l.descripcion)}</div>

                  ` : ""}

                </td>

                <td>

                  ${escapeHTML(tipo?.nombre || "—")}

                </td>

                <td>

                  ${escapeHTML(
                    lanFecha(l.fecha_inicio) || "—"
                  )}

                </td>

                <td>

                  ${escapeHTML(
                    lanFecha(l.fecha_fin) || "—"
                  )}

                </td>

                <td>

                  ${stateBadge(l.estado)}

                </td>

                <td>

                  <button
                    class="button secondary small"
                    data-launch="${escapeHTML(l.id_lanzamiento)}">

                    ${lanPuedeEditar() ? "Editar" : "Ver"}

                  </button>

                </td>

              </tr>

            `;

          }).join("")}

        </tbody>

      </table>

    </div>

  `;

  $("launchTable")
    .querySelectorAll("[data-launch]")
    .forEach(button => {

      button.onclick = () =>

        abrirLanzamiento(

          button.dataset.launch

        );

    });

}


/* =========================================
   ABRIR LANZAMIENTO
========================================= */

async function abrirLanzamiento(id = null) {

  if (

    LAN.saving ||

    LAN.loading ||

    APP.saving ||

    APP.page !== "lanzamientos"

  ) {

    return;

  }

  const request = LAN.request;

  const dialogRequest = ++LAN.dialogRequest;

  const workspace = APP.workspaceId;

  const session = sessionVersion;

  const context = lanContextKey();

  const clienteSeleccionado = LAN.cliente;

  let lanzamiento = null;

  try {

    if (id) {

      /* BUSCAR EN MEMORIA VIGENTE */

      const cached = lanLeerCache(

        clienteSeleccionado

      );

      lanzamiento = cached?.find(

        l => l.id_lanzamiento === id

      ) || null;


      /* CONSULTA DE RESPALDO */

      if (!lanzamiento) {

        lanzamiento = await workspaceAPI(

          "lanzamientos.obtener",

          {

            id_lanzamiento: id

          }

        );

      } else {

        console.debug(

          "[Automation Hub Lanzamientos]",

          "Formulario abierto desde memoria"

        );

      }

    }


    /* VALIDAR CONTEXTO */

    if (

      !lanVigente(
        request,
        workspace,
        session
      ) ||

      dialogRequest !== LAN.dialogRequest ||

      context !== lanContextKey() ||

      clienteSeleccionado !== LAN.cliente

    ) {

      return;

    }

    if (

      id &&

      (

        !lanzamiento ||

        lanzamiento.id_lanzamiento !== id ||

        lanzamiento.id_cliente !== clienteSeleccionado

      )

    ) {

      throw new Error(

        "Lanzamiento no disponible."

      );

    }

    const editable = lanPuedeEditar();

    if (!id && !editable) {

      return;

    }

    const cliente = APP.clients.find(

      c => c.id_cliente ===

        (lanzamiento?.id_cliente || LAN.cliente)

    );

    if (!cliente) {

      throw new Error(

        "Cliente no encontrado."

      );

    }

    if (!id && cliente.estado !== "activo") {

      throw new Error(

        "El cliente debe estar activo."

      );

    }

    const tipos = LAN.tipos.filter(t =>

      t.estado === "activo" ||

      t.id_tipo_lanzamiento ===

        lanzamiento?.id_tipo_lanzamiento

    );

    if (!id && !tipos.length) {

      throw new Error(

        "No hay tipos de lanzamiento activos."

      );

    }

    if ($("launchDialog")) {

      $("launchDialog").remove();

    }


    /* CREAR FORMULARIO */

    const dialog = document.createElement("dialog");

    dialog.id = "launchDialog";

    dialog.className = "launch-dialog";

    dialog.innerHTML = `

      <form id="launchForm">

        <div class="modal-header">

          <h2>

            ${id

              ? editable

                ? "Editar lanzamiento"

                : "Detalles del lanzamiento"

              : "Nuevo lanzamiento"}

          </h2>

        </div>

        <div class="modal-body">

          <div class="field">

            <label>Cliente</label>

            <input
              value="${escapeHTML(cliente.nombre)}"
              readonly>

          </div>

          <div class="field">

            <label for="launchName">

              Nombre del lanzamiento *

            </label>

            <input
              id="launchName"
              maxlength="150"
              required
              value="${escapeHTML(lanzamiento?.nombre)}"
              placeholder="Ej. No más gritos">

          </div>

          <div class="field">

            <label for="launchType">

              Tipo de lanzamiento *

            </label>

            <select id="launchType" required>

              <option value="">

                Seleccionar tipo

              </option>

              ${lanOpciones(

                tipos,

                "id_tipo_lanzamiento",

                lanzamiento?.id_tipo_lanzamiento

              )}

            </select>

          </div>

          <div class="field">

            <label for="launchDescription">

              Descripción

            </label>

            <textarea
              id="launchDescription"
              maxlength="3000">${escapeHTML(lanzamiento?.descripcion)}</textarea>

          </div>

          <div class="field">

            <label for="launchObjective">

              Objetivo

            </label>

            <textarea
              id="launchObjective"
              maxlength="3000">${escapeHTML(lanzamiento?.objetivo)}</textarea>

          </div>

          <div class="launch-form-grid">

            <div class="field">

              <label for="launchStart">

                Fecha de inicio

              </label>

              <input
                id="launchStart"
                type="date"
                value="${escapeHTML(lanFecha(lanzamiento?.fecha_inicio))}">

            </div>

            <div class="field">

              <label for="launchEnd">

                Fecha de finalización

              </label>

              <input
                id="launchEnd"
                type="date"
                value="${escapeHTML(lanFecha(lanzamiento?.fecha_fin))}">

            </div>

          </div>

          <div class="field">

            <label for="launchState">

              Estado

            </label>

            <input
              id="launchState"
              value="${escapeHTML(lanzamiento?.estado || "borrador")}"
              readonly>

          </div>

          <div
            id="launchFormStatus"
            class="status error"
            role="alert"
            hidden>

          </div>

        </div>

        <div class="modal-footer">

          <button
            type="button"
            class="button secondary"
            id="cancelLaunch">

            ${editable ? "Cancelar" : "Cerrar"}

          </button>

          ${editable ? `

            <button
              type="submit"
              class="button primary"
              id="saveLaunch">

              Guardar lanzamiento

            </button>

          ` : ""}

        </div>

      </form>

    `;

    document.body.append(dialog);


    /* MODO SOLO LECTURA */

    if (!editable) {

      dialog.querySelectorAll(

        "input, textarea, select"

      ).forEach(element => {

        element.disabled = true;

      });

    }


    /* EVENTOS DEL FORMULARIO */

    $("cancelLaunch").onclick = () => {

      if (!LAN.saving) {

        dialog.close();

      }

    };

    dialog.addEventListener(

      "cancel",

      event => {

        if (LAN.saving) {

          event.preventDefault();

        }

      }

    );

    dialog.addEventListener(

      "close",

      () => dialog.remove()

    );

    $("launchForm").onsubmit = event => {

      event.preventDefault();

      if (editable) {

        guardarLanzamiento(

          id,

          cliente.id_cliente,

          dialog,

          workspace,

          session,

          context

        );

      }

    };

    dialog.showModal();

  } catch (error) {

    if (

      lanVigente(
        request,
        workspace,
        session
      ) &&

      dialogRequest === LAN.dialogRequest &&

      context === lanContextKey()

    ) {

      notify(error.message, true);

    }

  }

}


/* =========================================
   ACTUALIZAR REGISTRO EN MEMORIA
========================================= */

function lanActualizarRegistro(
  registro,
  cliente,
  id = null
) {

  if (

    !registro ||

    !registro.id_lanzamiento ||

    registro.id_cliente !== cliente ||

    !registro.nombre ||

    !registro.id_tipo_lanzamiento ||

    !registro.estado ||

    (id && registro.id_lanzamiento !== id)

  ) {

    return false;

  }

  const key = lanCacheKey(cliente);

  const cached = LAN.cache.get(key);

  if (!cached) {

    return false;

  }

  const registros = cached.registros.map(

    r => ({ ...r })

  );

  const index = registros.findIndex(

    r => r.id_lanzamiento ===

      registro.id_lanzamiento

  );

  if (index >= 0) {

    registros[index] = {

      ...registros[index],

      ...registro

    };

  } else {

    registros.push(registro);

  }


  /*
   * Conservar la fecha de la última consulta
   * general para no extender artificialmente
   * la vigencia de los demás registros.
   */

  lanGuardarCache(

    cliente,

    registros,

    cached.timestamp

  );

  if (LAN.cliente === cliente) {

    LAN.registros = registros;

  }

  return true;

}


/* =========================================
   GUARDAR LANZAMIENTO
   SIN RECARGAR EL WORKSPACE
========================================= */

async function guardarLanzamiento(

  id,

  cliente,

  dialog,

  workspace,

  session,

  context

) {

  if (

    LAN.saving ||

    APP.saving ||

    !lanPuedeEditar() ||

    workspace !== APP.workspaceId ||

    session !== sessionVersion ||

    context !== lanContextKey() ||

    cliente !== LAN.cliente ||

    !dialog.isConnected

  ) {

    return;

  }

  const button = dialog.querySelector(

    "#saveLaunch"

  );

  const status = dialog.querySelector(

    "#launchFormStatus"

  );

  const cancel = dialog.querySelector(

    "#cancelLaunch"

  );

  const datos = {

    id_cliente: cliente,

    nombre: $("launchName").value.trim(),

    id_tipo_lanzamiento: $("launchType").value,

    descripcion: $("launchDescription").value.trim(),

    objetivo: $("launchObjective").value.trim(),

    fecha_inicio: $("launchStart").value,

    fecha_fin: $("launchEnd").value

  };

  if (id) {

    datos.id_lanzamiento = id;

  }

  status.hidden = true;


  /* VALIDACIONES */

  if (

    !datos.nombre ||

    !datos.id_tipo_lanzamiento

  ) {

    status.textContent =

      "Completa los campos obligatorios.";

    status.hidden = false;

    return;

  }

  if (

    datos.fecha_inicio &&

    datos.fecha_fin &&

    datos.fecha_fin < datos.fecha_inicio

  ) {

    status.textContent =

      "La fecha final no puede ser anterior a la inicial.";

    status.hidden = false;

    return;

  }


  /* BLOQUEAR FORMULARIO */

  LAN.saving = true;

  button.disabled = true;

  button.textContent = "Guardando...";

  cancel.disabled = true;

  lanActualizarBotonNuevo();

  let sincronizar = false;

  let guardado = false;


  try {

    /* GUARDAR EN BACKEND */

    const result = await workspaceAPI(

      id

        ? "lanzamientos.actualizar"

        : "lanzamientos.crear",

      datos

    );


    /* VALIDAR CONTEXTO */

    if (

      session !== sessionVersion ||

      workspace !== APP.workspaceId ||

      context !== lanContextKey()

    ) {

      return;

    }

    guardado = true;


    /* RECUPERAR REGISTRO GUARDADO */

    const registro =

      result?.lanzamiento || result;


    /* ACTUALIZAR MEMORIA */

    const actualizado = lanActualizarRegistro(

      registro,

      cliente,

      id

    );


    /* =====================================
       INVALIDAR CACHÉ DE MÓDULOS RELACIONADOS
       INTEGRACIÓN BACKEND V6
    ===================================== */

    if (typeof camInvalidarCache === "function") {

      camInvalidarCache(cliente);

      console.debug(

        "[Automation Hub Lanzamientos]",

        "Caché de Campañas invalidada",

        cliente

      );

    }

    if (typeof invalidatePublicationCache === "function") {

      invalidatePublicationCache();

      console.debug(

        "[Automation Hub Lanzamientos]",

        "Caché de Publicaciones invalidada",

        cliente

      );

    }


    /* =====================================
       ACTUALIZAR MÉTRICAS DEL DASHBOARD
    ===================================== */

    if (

      !id &&

      typeof updateSummaryMetric === "function"

    ) {

      updateSummaryMetric(

        "lanzamientos",

        1

      );

    }


    /* =====================================
       ACTUALIZAR INTERFAZ
    ===================================== */

    if (actualizado) {

      lanActualizarFiltros();

      renderTablaLanzamientos();

      lanMostrarSincronizacion("memory");

    } else {

      lanInvalidarCache(cliente);

      sincronizar = true;

    }


    /* CERRAR FORMULARIO */

    if (dialog.isConnected && dialog.open) {

      dialog.close();

    }


    /* NOTIFICACIÓN */

    notify(

      id

        ? "Lanzamiento actualizado correctamente."

        : "Lanzamiento creado correctamente."

    );


  } catch (error) {

    /* VALIDAR SESIÓN ANTES DE MOSTRAR ERRORES */

    if (

      session !== sessionVersion ||

      workspace !== APP.workspaceId ||

      context !== lanContextKey()

    ) {

      return;

    }

    console.error(

      "[Automation Hub Lanzamientos]",

      error

    );


    /*
     * Si el backend ya guardó el registro,
     * evitar que el usuario repita la operación.
     */

    if (guardado) {

      lanInvalidarCache(cliente);

      sincronizar = true;

      if (dialog.isConnected && dialog.open) {

        dialog.close();

      }

      notify(

        "El lanzamiento fue guardado. Actualizando la información.",

        false

      );

    } else if (dialog.isConnected) {

      status.textContent =

        error.message ||

        "No se pudo guardar el lanzamiento.";

      status.hidden = false;

    }


  } finally {

    /* =====================================
       LIBERAR BLOQUEO DEL FORMULARIO
    ===================================== */

    if (

      session === sessionVersion &&

      workspace === APP.workspaceId &&

      context === lanContextKey()

    ) {

      LAN.saving = false;

      if (dialog.isConnected) {

        button.disabled = false;

        button.textContent = "Guardar lanzamiento";

        cancel.disabled = false;

      }

      lanActualizarBotonNuevo();


      /* SINCRONIZACIÓN DE RESPALDO */

      if (

        sincronizar &&

        APP.page === "lanzamientos" &&

        LAN.cliente === cliente

      ) {

        await cargarLanzamientos(true);

      }

    }

  }

}


/* =========================================
   FIN DE LANZAMIENTOS.JS

   AUTOMATION HUB
   ETAPA 3E
   BACKEND V6

   INTEGRACIONES:
   - Dashboard
   - Clientes
   - Campañas
   - Publicaciones

========================================= */
