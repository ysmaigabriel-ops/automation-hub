
/**
 * AUTOMATION HUB
 * CAMPANAS.JS
 *
 * Etapa 3D
 * Gestión de campañas
 * Compatible con Backend V5
 */


/* =========================================
   ESTADO DEL MÓDULO
========================================= */

const CAM = {

  lanzamientos: [],
  registros: [],
  cliente: "",
  lanzamiento: "",

  request: 0,
  dialogRequest: 0,

  saving: false,
  loading: false,
  ready: false,

  cache: new Map(),
  cacheContext: "",
  cacheTTL: 5 * 60 * 1000,

  estados: [
    "borrador",
    "activo",
    "pausado",
    "inactivo",
    "archivado"
  ]

};


/* =========================================
   PERMISOS
========================================= */

function camPuedeEditar() {

  return ["owner", "admin", "editor"]
    .includes(APP.summary?.rol);

}


/* =========================================
   UTILIDADES
========================================= */

function camFecha(valor) {

  return valor
    ? String(valor).slice(0, 10)
    : "";

}


function camOpciones(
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


function camOpcionesEstados(
  seleccionado = ""
) {

  return CAM.estados.map(estado => `

    <option
      value="${escapeHTML(estado)}"
      ${estado === seleccionado
        ? "selected"
        : ""}>

      ${escapeHTML(
        estado.charAt(0).toUpperCase() +
        estado.slice(1)
      )}

    </option>

  `).join("");

}


/* =========================================
   CONTEXTO DE SEGURIDAD
========================================= */

function camContextKey() {

  return JSON.stringify([

    sessionVersion,
    APP.workspaceId,
    APP.workspaceGeneration,
    APP.loadedAt

  ]);

}


function camVigente(
  request,
  context,
  cliente
) {

  return (

    request === CAM.request &&

    context === camContextKey() &&

    cliente === CAM.cliente &&

    APP.page === "campanas" &&

    !APP.loading

  );

}


function resetCampaignModule() {

  CAM.request++;
  CAM.dialogRequest++;

  CAM.lanzamientos = [];
  CAM.registros = [];

  CAM.cliente = "";
  CAM.lanzamiento = "";

  CAM.loading = false;
  CAM.saving = false;
  CAM.ready = false;

  CAM.cache.clear();
  CAM.cacheContext = "";

  if ($("campaignDialog")) {

    $("campaignDialog").remove();

  }

}


function camPrepararMemoria() {

  const context = camContextKey();

  if (CAM.cacheContext !== context) {

    CAM.cache.clear();

    CAM.registros = [];
    CAM.lanzamientos = [];

    CAM.ready = false;

    CAM.cacheContext = context;

    CAM.dialogRequest++;

  }

}


/* =========================================
   CACHÉ TEMPORAL
========================================= */

function camCacheKey(cliente) {

  return JSON.stringify([

    camContextKey(),

    cliente

  ]);

}


function camLeerCache(cliente) {

  const key = camCacheKey(cliente);

  const item = CAM.cache.get(key);

  if (!item) return null;

  if (

    Date.now() - item.timestamp >

    CAM.cacheTTL

  ) {

    CAM.cache.delete(key);

    return null;

  }

  return {

    lanzamientos: item.lanzamientos.map(
      l => ({ ...l })
    ),

    registros: item.registros.map(
      c => ({ ...c })
    ),

    timestamp: item.timestamp

  };

}


function camGuardarCache(
  cliente,
  lanzamientos,
  registros,
  timestamp = Date.now()
) {

  CAM.cache.set(

    camCacheKey(cliente),

    {

      lanzamientos: lanzamientos.map(
        l => ({ ...l })
      ),

      registros: registros.map(
        c => ({ ...c })
      ),

      timestamp

    }

  );

}


function camInvalidarCache(cliente = null) {

  if (cliente) {

    CAM.cache.delete(
      camCacheKey(cliente)
    );

  } else {

    CAM.cache.clear();

  }

}


/* =========================================
   ESTADOS DE INTERFAZ
========================================= */

function camMostrarCarga() {

  CAM.loading = true;
  CAM.ready = false;

  camActualizarBotones();

  if ($("campaignTable")) {

    $("campaignTable").innerHTML = `

      <div class="loading-state">

        <div class="loading-spinner"></div>

        <p>Cargando campañas...</p>

      </div>

    `;

  }

}


function camActualizarBotones() {

  const cliente = APP.clients.find(

    c => c.id_cliente === CAM.cliente

  );

  const disponibles = CAM.lanzamientos.some(

    l => l.estado !== "archivado"

  );

  if ($("newCampaign")) {

    $("newCampaign").disabled = (

      CAM.loading ||

      CAM.saving ||

      !CAM.ready ||

      !camPuedeEditar() ||

      cliente?.estado !== "activo" ||

      !disponibles

    );

  }

  if ($("refreshCampaigns")) {

    $("refreshCampaigns").disabled = (

      CAM.loading ||

      CAM.saving ||

      !CAM.cliente

    );

  }

  if ($("campaignClient")) {

    $("campaignClient").disabled = (

      CAM.saving ||

      APP.clients.length <= 1

    );

  }

}


/* =========================================
   RENDERIZAR MÓDULO
========================================= */

async function renderCampanas() {

  if (

    !APP.summary ||

    APP.loading ||

    CAM.saving

  ) return;

  CAM.request++;
  CAM.dialogRequest++;

  CAM.loading = false;
  CAM.ready = false;

  camPrepararMemoria();

  CAM.registros = [];
  CAM.lanzamientos = [];

  const clienteActual = APP.clients.find(

    c => c.id_cliente === CAM.cliente

  );

  CAM.cliente = clienteActual

    ? clienteActual.id_cliente

    : APP.clients[0]?.id_cliente || "";


  $("pageContent").innerHTML = `

    <div class="page-heading">

      <div>

        <h1>Campañas</h1>

        <p>
          Organiza las campañas de cada lanzamiento.
        </p>

      </div>

      ${camPuedeEditar() ? `

        <button
          class="button primary"
          id="newCampaign"
          disabled>

          + Nueva campaña

        </button>

      ` : ""}

    </div>

    <div class="panel">

      <div class="toolbar">

        <select
          id="campaignClient"
          ${APP.clients.length <= 1
            ? "disabled"
            : ""}>

          ${APP.clients.length

            ? camOpciones(
                APP.clients,
                "id_cliente",
                CAM.cliente
              )

            : '<option value="">Sin clientes</option>'}

        </select>

        <select id="campaignLaunchFilter">

          <option value="">
            Todos los lanzamientos
          </option>

        </select>

        <input
          id="campaignSearch"
          class="search"
          type="search"
          placeholder="Buscar campaña...">

        <select id="campaignStateFilter">

          <option value="">
            Todos los estados
          </option>

          ${camOpcionesEstados()}

        </select>

        <button
          class="button secondary"
          id="refreshCampaigns">

          Actualizar

        </button>

      </div>

      <div
        id="campaignSyncStatus"
        class="muted launch-sync-status">

      </div>

      <div id="campaignTable"></div>

    </div>

  `;


  /* EVENTOS */

  $("campaignClient").onchange = event => {

    if (CAM.saving) {

      event.target.value = CAM.cliente;

      return;

    }

    CAM.cliente = event.target.value;

    CAM.lanzamiento = "";

    CAM.dialogRequest++;

    $("campaignSearch").value = "";

    $("campaignStateFilter").value = "";

    cargarCampanas();

  };


  $("campaignLaunchFilter").onchange = event => {

    CAM.lanzamiento = event.target.value;

    renderTablaCampanas();

  };


  $("campaignSearch").oninput =

    renderTablaCampanas;


  $("campaignStateFilter").onchange =

    renderTablaCampanas;


  $("refreshCampaigns").onclick = () => {

    if (!CAM.saving) {

      cargarCampanas(true);

    }

  };


  if ($("newCampaign")) {

    $("newCampaign").onclick =

      () => abrirCampana();

  }


  /* SIN CLIENTES */

  if (!CAM.cliente) {

    camActualizarBotones();

    $("campaignTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">↗</div>

        <h3>No hay clientes registrados</h3>

        <p>
          Cada campaña debe pertenecer a un lanzamiento.
        </p>

        <button
          class="button secondary"
          id="campaignGoClients">

          Ir a clientes

        </button>

      </div>

    `;

    $("campaignGoClients").onclick =

      () => navigate("clientes");

    return;

  }


  await cargarCampanas();

}


/* =========================================
   VALIDAR RESPUESTA AGRUPADA
========================================= */

function camValidarRespuesta(
  resultado,
  cliente
) {

  if (

    !resultado ||

    resultado.id_workspace !== APP.workspaceId ||

    resultado.id_cliente !== cliente ||

    !Array.isArray(resultado.lanzamientos) ||

    !Array.isArray(resultado.campanas)

  ) {

    return false;

  }

  if (

    resultado.lanzamientos.some(l =>

      !l.id_lanzamiento ||

      l.id_cliente !== cliente

    )

  ) {

    return false;

  }

  const ids = new Set(

    resultado.lanzamientos.map(

      l => l.id_lanzamiento

    )

  );

  return resultado.campanas.every(c =>

    !!c.id_campana &&

    c.id_cliente === cliente &&

    ids.has(c.id_lanzamiento)

  );

}


/* =========================================
   CARGA AGRUPADA DE CAMPAÑAS
========================================= */

async function cargarCampanas(force = false) {

  if (

    !CAM.cliente ||

    CAM.saving ||

    APP.page !== "campanas" ||

    !$("campaignTable")

  ) return;

  camPrepararMemoria();

  const request = ++CAM.request;

  const context = camContextKey();

  const cliente = CAM.cliente;

  const inicio = performance.now();

  CAM.dialogRequest++;

  CAM.ready = false;

  CAM.registros = [];
  CAM.lanzamientos = [];

  if (!APP.clients.some(

    c => c.id_cliente === cliente

  )) {

    CAM.loading = false;

    camActualizarBotones();

    $("campaignTable").textContent =

      "Cliente no disponible.";

    return;

  }


  /* ACTUALIZACIÓN FORZADA */

  if (force) {

    camInvalidarCache(cliente);

  }


  /* RECUPERAR DESDE MEMORIA */

  const cached = force

    ? null

    : camLeerCache(cliente);

  if (cached) {

    CAM.lanzamientos = cached.lanzamientos;

    CAM.registros = cached.registros;

    CAM.loading = false;

    CAM.ready = true;

    camActualizarFiltros();

    camActualizarBotones();

    renderTablaCampanas();

    camMostrarSincronizacion("memory");

    console.debug(

      "[Automation Hub Campañas]",

      "Datos recuperados de memoria",

      Math.round(
        performance.now() - inicio
      ) + " ms"

    );

    return;

  }


  /* CONSULTA ÚNICA AL BACKEND */

  camMostrarCarga();

  $("campaignSyncStatus").textContent = "";

  try {

    const resultado = await workspaceAPI(

      "campanas.cargar",

      {

        id_cliente: cliente

      }

    );

    if (!camVigente(

      request,

      context,

      cliente

    )) return;


    if (!camValidarRespuesta(

      resultado,

      cliente

    )) {

      throw new Error(

        "Respuesta de campañas inválida."

      );

    }


    CAM.lanzamientos = resultado.lanzamientos;

    CAM.registros = resultado.campanas;

    CAM.loading = false;

    CAM.ready = true;


    camGuardarCache(

      cliente,

      CAM.lanzamientos,

      CAM.registros

    );


    camActualizarFiltros();

    camActualizarBotones();

    renderTablaCampanas();

    camMostrarSincronizacion("server");


    console.debug(

      "[Automation Hub Campañas]",

      "Carga agrupada desde servidor",

      Math.round(
        performance.now() - inicio
      ) + " ms",

      {

        lanzamientos: CAM.lanzamientos.length,

        campanas: CAM.registros.length

      }

    );


  } catch (error) {

    if (!camVigente(

      request,

      context,

      cliente

    )) return;

    CAM.loading = false;

    CAM.ready = false;

    CAM.registros = [];

    CAM.lanzamientos = [];

    camActualizarBotones();

    $("campaignTable").innerHTML = `

      <div class="empty-state">

        <h3>No se pudieron cargar las campañas</h3>

        <p>${escapeHTML(error.message)}</p>

        <button
          class="button secondary"
          id="retryCampaigns">

          Reintentar

        </button>

      </div>

    `;

    $("retryCampaigns").onclick =

      () => cargarCampanas(true);

  }

}


/* =========================================
   INFORMACIÓN DE SINCRONIZACIÓN
========================================= */

function camMostrarSincronizacion(origen) {

  const element = $("campaignSyncStatus");

  if (!element) return;

  const item = CAM.cache.get(

    camCacheKey(CAM.cliente)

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
   FILTROS LOCALES
========================================= */

function camActualizarFiltros() {

  const select = $("campaignLaunchFilter");

  if (!select) return;

  select.innerHTML = `

    <option value="">

      Todos los lanzamientos

    </option>

    ${camOpciones(

      CAM.lanzamientos,

      "id_lanzamiento",

      CAM.lanzamiento

    )}

  `;

  if (!CAM.lanzamientos.some(

    l => l.id_lanzamiento === CAM.lanzamiento

  )) {

    CAM.lanzamiento = "";

  }

  select.value = CAM.lanzamiento;

}


/* =========================================
   TABLA DE CAMPAÑAS
========================================= */

function renderTablaCampanas() {

  if (

    CAM.loading ||

    !CAM.ready ||

    !$("campaignTable") ||

    !$("campaignSearch") ||

    !$("campaignLaunchFilter") ||

    !$("campaignStateFilter")

  ) return;


  /* SIN LANZAMIENTOS */

  if (!CAM.lanzamientos.length) {

    $("campaignTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">↗</div>

        <h3>Primero registra un lanzamiento</h3>

        <p>

          Las campañas deben estar vinculadas
          a un lanzamiento.

        </p>

        <button
          class="button secondary"
          id="campaignGoLaunches">

          Ir a lanzamientos

        </button>

      </div>

    `;

    $("campaignGoLaunches").onclick = () => {

      LAN.cliente = CAM.cliente;

      navigate("lanzamientos");

    };

    return;

  }


  /* FILTRAR REGISTROS */

  const buscar = $("campaignSearch")

    .value.trim().toLowerCase();

  const lanzamiento =

    $("campaignLaunchFilter").value;

  const estado =

    $("campaignStateFilter").value;

  const registros = CAM.registros.filter(c => {

    const texto = [

      c.nombre,

      c.descripcion,

      c.objetivo

    ].join(" ").toLowerCase();

    return texto.includes(buscar) &&

      (!lanzamiento ||

        c.id_lanzamiento === lanzamiento) &&

      (!estado ||

        c.estado === estado);

  });


  /* SIN RESULTADOS */

  if (!registros.length) {

    $("campaignTable").innerHTML = `

      <div class="empty-state">

        <div class="empty-icon">↗</div>

        <h3>No hay campañas para mostrar</h3>

        <p>

          Registra una campaña o modifica los filtros.

        </p>

      </div>

    `;

    return;

  }


  /* ÍNDICE DE LANZAMIENTOS */

  const lanzamientos = new Map(

    CAM.lanzamientos.map(l => [

      l.id_lanzamiento,

      l

    ])

  );


  $("campaignTable").innerHTML = `

    <div class="table-wrap">

      <table>

        <thead>

          <tr>

            <th>Campaña</th>

            <th>Lanzamiento</th>

            <th>Inicio</th>

            <th>Finalización</th>

            <th>Estado</th>

            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${registros.map(c => {

            const lanzamiento = lanzamientos.get(

              c.id_lanzamiento

            );

            return `

              <tr>

                <td>

                  <strong>${escapeHTML(c.nombre)}</strong>

                  ${c.descripcion ? `

                    <div class="muted launch-description">${escapeHTML(c.descripcion)}</div>

                  ` : ""}

                </td>

                <td>

                  ${escapeHTML(
                    lanzamiento?.nombre || "—"
                  )}

                </td>

                <td>

                  ${escapeHTML(
                    camFecha(c.fecha_inicio) || "—"
                  )}

                </td>

                <td>

                  ${escapeHTML(
                    camFecha(c.fecha_fin) || "—"
                  )}

                </td>

                <td>

                  ${stateBadge(c.estado)}

                </td>

                <td>

                  <div class="campaign-actions">

                    <button
                      class="button secondary small"
                      data-campaign="${escapeHTML(c.id_campana)}">

                      ${camPuedeEditar()
                        ? "Editar"
                        : "Ver"}

                    </button>

                    ${camPuedeEditar() ? `

                      <button
                        class="button secondary small"
                        data-campaign-state="${escapeHTML(c.id_campana)}"
                        ${CAM.saving ? "disabled" : ""}>

                        ${c.estado === "archivado"

                          ? "Reactivar"

                          : "Archivar"}

                      </button>

                    ` : ""}

                  </div>

                </td>

              </tr>

            `;

          }).join("")}

        </tbody>

      </table>

    </div>

  `;


  $("campaignTable")

    .querySelectorAll("[data-campaign]")

    .forEach(button => {

      button.onclick = () =>

        abrirCampana(

          button.dataset.campaign

        );

    });


  $("campaignTable")

    .querySelectorAll("[data-campaign-state]")

    .forEach(button => {

      button.onclick = () =>

        cambiarEstadoCampana(

          button.dataset.campaignState

        );

    });

}


/* =========================================
   ABRIR FORMULARIO
========================================= */

async function abrirCampana(id = null) {

  if (

    CAM.saving ||

    CAM.loading ||

    !CAM.ready ||

    APP.saving ||

    APP.page !== "campanas"

  ) return;

  const request = CAM.request;

  const dialogRequest = ++CAM.dialogRequest;

  const context = camContextKey();

  const clienteId = CAM.cliente;

  let campana = null;

  try {

    if (id) {

      const cached = camLeerCache(clienteId);

      campana = cached?.registros.find(

        c => c.id_campana === id

      ) || null;

      if (!campana) {

        campana = await workspaceAPI(

          "campanas.obtener",

          {

            id_cliente: clienteId,

            id_campana: id

          }

        );

      } else {

        console.debug(

          "[Automation Hub Campañas]",

          "Formulario abierto desde memoria"

        );

      }

    }


    /* VALIDAR CONTEXTO */

    if (

      !camVigente(

        request,

        context,

        clienteId

      ) ||

      dialogRequest !== CAM.dialogRequest

    ) return;


    if (

      id &&

      (

        !campana ||

        campana.id_campana !== id ||

        campana.id_cliente !== clienteId

      )

    ) {

      throw new Error(

        "Campaña no disponible."

      );

    }


    const editable = camPuedeEditar();

    if (!id && !editable) return;

    const cliente = APP.clients.find(

      c => c.id_cliente === clienteId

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


    /* LANZAMIENTOS DISPONIBLES */

    const lanzamientos = CAM.lanzamientos.filter(

      l => l.estado !== "archivado" ||

        l.id_lanzamiento === campana?.id_lanzamiento

    );

    if (!id && !lanzamientos.length) {

      throw new Error(

        "No hay lanzamientos disponibles."

      );

    }


    const seleccionado =

      campana?.id_lanzamiento ||

      (

        lanzamientos.some(l =>

          l.id_lanzamiento === CAM.lanzamiento

        )

          ? CAM.lanzamiento

          : lanzamientos.length === 1

            ? lanzamientos[0].id_lanzamiento

            : ""

      );


    if ($("campaignDialog")) {

      $("campaignDialog").remove();

    }


    const dialog = document.createElement("dialog");

    dialog.id = "campaignDialog";

    dialog.className = "launch-dialog campaign-dialog";


    dialog.innerHTML = `

      <form id="campaignForm">

        <div class="modal-header">

          <h2>

            ${id

              ? editable

                ? "Editar campaña"

                : "Detalles de la campaña"

              : "Nueva campaña"}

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

            <label for="campaignLaunch">

              Lanzamiento *

            </label>

            <select id="campaignLaunch" required>

              <option value="">

                Seleccionar lanzamiento

              </option>

              ${camOpciones(

                lanzamientos,

                "id_lanzamiento",

                seleccionado

              )}

            </select>

          </div>

          <div class="field">

            <label for="campaignName">

              Nombre de la campaña *

            </label>

            <input
              id="campaignName"
              maxlength="150"
              required
              value="${escapeHTML(campana?.nombre || "")}"
              placeholder="Ej. Captación de leads">

          </div>

          <div class="field">

            <label for="campaignDescription">

              Descripción

            </label>

            <textarea
              id="campaignDescription"
              maxlength="3000">${escapeHTML(campana?.descripcion || "")}</textarea>

          </div>

          <div class="field">

            <label for="campaignObjective">

              Objetivo

            </label>

            <textarea
              id="campaignObjective"
              maxlength="3000">${escapeHTML(campana?.objetivo || "")}</textarea>

          </div>

          <div class="launch-form-grid">

            <div class="field">

              <label for="campaignStart">

                Fecha de inicio

              </label>

              <input
                id="campaignStart"
                type="date"
                value="${escapeHTML(
                  camFecha(campana?.fecha_inicio)
                )}">

            </div>

            <div class="field">

              <label for="campaignEnd">

                Fecha de finalización

              </label>

              <input
                id="campaignEnd"
                type="date"
                value="${escapeHTML(
                  camFecha(campana?.fecha_fin)
                )}">

            </div>

          </div>

          <div class="field">

            <label for="campaignState">

              Estado

            </label>

            ${id ? `

              <select id="campaignState">

                ${camOpcionesEstados(
                  campana?.estado
                )}

              </select>

            ` : `

              <input
                id="campaignState"
                value="borrador"
                readonly>

            `}

          </div>

          <div
            id="campaignFormStatus"
            class="status error"
            role="alert"
            hidden>

          </div>

        </div>

        <div class="modal-footer">

          <button
            type="button"
            class="button secondary"
            id="cancelCampaign">

            ${editable ? "Cancelar" : "Cerrar"}

          </button>

          ${editable ? `

            <button
              type="submit"
              class="button primary"
              id="saveCampaign">

              Guardar campaña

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


    /* EVENTOS */

    $("cancelCampaign").onclick = () => {

      if (!CAM.saving) dialog.close();

    };


    dialog.addEventListener(

      "cancel",

      event => {

        if (CAM.saving) {

          event.preventDefault();

        }

      }

    );


    dialog.addEventListener(

      "close",

      () => dialog.remove()

    );


    $("campaignForm").onsubmit = event => {

      event.preventDefault();

      if (editable) {

        guardarCampana(

          id,

          clienteId,

          dialog,

          context

        );

      }

    };


    dialog.showModal();


  } catch (error) {

    if (

      camVigente(

        request,

        context,

        clienteId

      ) &&

      dialogRequest === CAM.dialogRequest

    ) {

      notify(error.message, true);

    }

  }

}


/* =========================================
   ACTUALIZAR MEMORIA LOCAL
========================================= */


function camActualizarRegistro(
  registro,
  cliente,
  id = null
) {

  /* INVALIDAR CACHÉ DE PUBLICACIONES */

  if (

    typeof invalidatePublicationCache === "function"

  ) {

    invalidatePublicationCache();

  }


  /* VALIDAR REGISTRO */

  if (

    !registro ||

    !registro.id_campana ||

    registro.id_cliente !== cliente ||

    !registro.id_lanzamiento ||

    !registro.nombre ||

    !CAM.estados.includes(registro.estado) ||

    (id && registro.id_campana !== id)

  ) {

    return false;

  }

  const cached = CAM.cache.get(

    camCacheKey(cliente)

  );

  if (!cached) return false;

  if (!cached.lanzamientos.some(

    l => l.id_lanzamiento === registro.id_lanzamiento

  )) {

    return false;

  }


  const registros = cached.registros.map(

    c => ({ ...c })

  );

  const index = registros.findIndex(

    c => c.id_campana === registro.id_campana

  );

  if (index >= 0) {

    registros[index] = {

      ...registros[index],

      ...registro

    };

  } else {

    registros.push(registro);

  }


  /* CONSERVAR VIGENCIA DE LA CONSULTA */

  camGuardarCache(

    cliente,

    cached.lanzamientos,

    registros,

    cached.timestamp

  );

  if (CAM.cliente === cliente) {

    CAM.registros = registros;

  }

  return true;

}

/* =========================================
   GUARDAR CAMPAÑA
========================================= */

async function guardarCampana(
  id,
  cliente,
  dialog,
  context
) {

  if (

    CAM.saving ||

    APP.saving ||

    !camPuedeEditar() ||

    context !== camContextKey() ||

    cliente !== CAM.cliente ||

    APP.page !== "campanas" ||

    !dialog.isConnected

  ) return;


  const button = dialog.querySelector(

    "#saveCampaign"

  );

  const cancel = dialog.querySelector(

    "#cancelCampaign"

  );

  const status = dialog.querySelector(

    "#campaignFormStatus"

  );


  const datos = {

    id_cliente: cliente,

    id_lanzamiento: $("campaignLaunch").value,

    nombre: $("campaignName").value.trim(),

    descripcion:

      $("campaignDescription").value.trim(),

    objetivo:

      $("campaignObjective").value.trim(),

    fecha_inicio: $("campaignStart").value,

    fecha_fin: $("campaignEnd").value

  };

  if (id) {

    datos.id_campana = id;

    datos.estado = $("campaignState").value;

  }

  status.hidden = true;


  /* VALIDACIONES */

  if (

    !datos.nombre ||

    !datos.id_lanzamiento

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

  CAM.saving = true;

  button.disabled = true;

  button.textContent = "Guardando...";

  cancel.disabled = true;

  camActualizarBotones();

  let sincronizar = false;


  try {

    const result = await workspaceAPI(

      id

        ? "campanas.actualizar"

        : "campanas.crear",

      datos

    );


    if (context !== camContextKey()) return;


    const registro = result?.campana || result;

    const actualizado = camActualizarRegistro(

      registro,

      cliente,

      id

    );


    /* ACTUALIZAR CONTADOR */

    if (!id) {

      updateSummaryMetric(

        "campanas",

        1

      );

    }


    if (dialog.open) dialog.close();


    notify(

      id

        ? "Campaña actualizada correctamente."

        : "Campaña registrada correctamente."

    );


    if (actualizado) {

      console.debug(

        "[Automation Hub Campañas]",

        "Registro actualizado en memoria",

        "Sin recargar workspace"

      );

    } else {

      camInvalidarCache(cliente);

      CAM.ready = false;

      sincronizar = true;

    }


  } catch (error) {

    if (

      context === camContextKey() &&

      dialog.isConnected

    ) {

      status.textContent = error.message;

      status.hidden = false;

    }


  } finally {

    if (context === camContextKey()) {

      CAM.saving = false;

      if (dialog.isConnected) {

        button.disabled = false;

        button.textContent = "Guardar campaña";

        cancel.disabled = false;

      }

      camActualizarBotones();

      if (

        APP.page === "campanas" &&

        CAM.cliente === cliente

      ) {

        renderTablaCampanas();

      }

    }

  }


  /* CONSULTA DE RESPALDO */

  if (

    sincronizar &&

    context === camContextKey() &&

    APP.page === "campanas" &&

    CAM.cliente === cliente

  ) {

    await cargarCampanas(true);

  }

}


/* =========================================
   ARCHIVAR Y REACTIVAR
========================================= */

async function cambiarEstadoCampana(id) {

  if (

    CAM.saving ||

    CAM.loading ||

    !CAM.ready ||

    APP.saving ||

    !camPuedeEditar() ||

    APP.page !== "campanas"

  ) return;


  const registro = CAM.registros.find(

    c => c.id_campana === id

  );

  if (!registro) return;

  const cliente = CAM.cliente;

  const context = camContextKey();

  const reactivar = registro.estado === "archivado";

  const confirmado = window.confirm(

    reactivar

      ? `¿Reactivar la campaña "${registro.nombre}"?`

      : `¿Archivar la campaña "${registro.nombre}"?`

  );

  if (!confirmado) return;


  CAM.saving = true;

  camActualizarBotones();

  renderTablaCampanas();

  let sincronizar = false;


  try {

    const result = await workspaceAPI(

      reactivar

        ? "campanas.actualizar"

        : "campanas.archivar",

      {

        id_cliente: cliente,

        id_campana: id,

        ...(reactivar

          ? { estado: "activo" }

          : {})

      }

    );


    if (context !== camContextKey()) return;


    const actualizado = camActualizarRegistro(

      result?.campana || result,

      cliente,

      id

    );


    notify(

      reactivar

        ? "Campaña reactivada correctamente."

        : "Campaña archivada correctamente."

    );


    if (!actualizado) {

      camInvalidarCache(cliente);

      CAM.ready = false;

      sincronizar = true;

    }


  } catch (error) {

    if (context === camContextKey()) {

      notify(error.message, true);

    }


  } finally {

    if (context === camContextKey()) {

      CAM.saving = false;

      camActualizarBotones();

      if (

        APP.page === "campanas" &&

        CAM.cliente === cliente

      ) {

        renderTablaCampanas();

      }

    }

  }


  if (

    sincronizar &&

    context === camContextKey() &&

    APP.page === "campanas" &&

    CAM.cliente === cliente

  ) {

    await cargarCampanas(true);

  }

}


/* =========================================
   FIN DE CAMPANAS.JS
   AUTOMATION HUB
   ETAPA 3D
========================================= */
