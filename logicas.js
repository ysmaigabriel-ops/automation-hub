
/**
 * AUTOMATION HUB
 * LÓGICAS DE AUTOMATIZACIÓN V2.1
 *
 * Etapa 3F.8.1
 * Gestión de la biblioteca de lógicas
 */

const LOG = {

  registros: [],

  lanzamientos: [],

  campanas: [],

  publicaciones: [],

  herramientas: [],

  canales: [],

  estados: [],

  tiposNodo: [],

  categorias: [],

  clienteId: "",

  workspaceId: "",

  ready: false,

  loading: false,

  saving: false,

  loadedAt: 0,

  requestId: 0,

  editingId: "",

  filtros: {

    busqueda: "",

    herramienta: "",

    canal: "",

    categoria: "",

    estado: "",

    campana: ""

  }

};

const LOG_CACHE_TTL = 300000;


/* =========================================
   UTILIDADES
========================================= */

function logEscape(valor) {

  return String(valor ?? "")

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&#39;");

}


function logCanEdit() {

  return ["owner", "admin", "editor"]

    .includes(APP.summary?.rol);

}


function logCanArchive() {

  return ["owner", "admin"]

    .includes(APP.summary?.rol);

}


function logCliente() {

  return APP.clients.find(c =>

    c.estado === "activo"

  ) || null;

}


function logContext() {

  return {

    workspace: APP.workspaceId,

    generation: APP.workspaceGeneration,

    cliente: logCliente()?.id_cliente || ""

  };

}


function logContextValid(contexto) {

  return (

    contexto.workspace === APP.workspaceId &&

    contexto.generation === APP.workspaceGeneration &&

    contexto.cliente ===

      (logCliente()?.id_cliente || "")

  );

}


function logAPI(accion, datos = {}) {

  const cliente = logCliente();

  if (!cliente) {

    throw new Error(
      "No existe un cliente activo."
    );

  }

  return workspaceAPI(

    accion,

    {

      ...datos,

      id_cliente: cliente.id_cliente

    }

  );

}


function logFecha(valor) {

  if (!valor) return "—";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) {

    return "—";

  }

  return fecha.toLocaleDateString("es-ES");

}


function logCampanaNombre(id) {

  if (!id) return "Sin campaña";

  return LOG.campanas.find(c =>

    c.id_campana === id

  )?.nombre || "Campaña no disponible";

}


function logOpciones(lista, seleccionado) {

  return lista.map(valor => `

    <option

      value="${logEscape(valor)}"

      ${valor === seleccionado ? "selected" : ""}

    >

      ${logEscape(valor)}

    </option>

  `).join("");

}


function logEstadoBadge(estado) {

  const clases = {

    activo: "log-state-active",

    borrador: "log-state-draft",

    pausado: "log-state-paused",

    archivado: "log-state-archived",

    inactivo: "log-state-inactive"

  };

  return `

    <span class="log-state ${clases[estado] || ""}">

      ${logEscape(estado)}

    </span>

  `;

}


/* =========================================
   NOTIFICACIONES
========================================= */

function logNotify(mensaje, tipo = "success") {

  document.getElementById(
    "logNotification"
  )?.remove();

  const aviso = document.createElement("div");

  aviso.id = "logNotification";

  aviso.className =

    "log-notification log-notification-" + tipo;

  aviso.setAttribute("role", "status");

  aviso.textContent = mensaje;

  document.body.appendChild(aviso);

  setTimeout(() => {

    aviso.remove();

  }, 4500);

}


/* =========================================
   MEMORIA Y CACHÉ
========================================= */

function invalidateLogicCache() {

  LOG.loadedAt = 0;

  LOG.ready = false;

}


function resetLogicModule() {

  LOG.requestId++;

  LOG.registros = [];

  LOG.lanzamientos = [];

  LOG.campanas = [];

  LOG.publicaciones = [];

  LOG.herramientas = [];

  LOG.canales = [];

  LOG.estados = [];

  LOG.tiposNodo = [];

  LOG.categorias = [];

  LOG.clienteId = "";

  LOG.workspaceId = "";

  LOG.ready = false;

  LOG.loading = false;

  LOG.saving = false;

  LOG.loadedAt = 0;

  LOG.editingId = "";

  LOG.filtros = {

    busqueda: "",

    herramienta: "",

    canal: "",

    categoria: "",

    estado: "",

    campana: ""

  };

  logCloseDialog(true);

  document.getElementById(
    "logNotification"
  )?.remove();

}


function logCacheValid() {

  return (

    LOG.ready &&

    LOG.workspaceId === APP.workspaceId &&

    LOG.clienteId === logCliente()?.id_cliente &&

    Date.now() - LOG.loadedAt < LOG_CACHE_TTL

  );

}


function logActualizarCategorias() {

  LOG.categorias = Array.from(

    new Set(

      LOG.registros

        .map(a => String(a.categoria || "").trim())

        .filter(Boolean)

    )

  ).sort((a, b) => a.localeCompare(b));

}


function logActualizarRegistro(registro) {

  if (!registro?.id_automatizacion) {

    throw new Error(
      "Registro de lógica inválido."
    );

  }

  const indice = LOG.registros.findIndex(a =>

    a.id_automatizacion ===

      registro.id_automatizacion

  );

  if (indice >= 0) {

    LOG.registros[indice] = registro;

  } else {

    LOG.registros.unshift(registro);

    if (typeof updateSummaryMetric === "function") {

      updateSummaryMetric("automatizaciones", 1);

    }

  }

  logActualizarCategorias();

}


/* =========================================
   CARGA AGRUPADA
========================================= */

async function logCargar(force = false) {

  if (!force && logCacheValid()) {

    return true;

  }

  const cliente = logCliente();

  if (!cliente) {

    throw new Error(
      "No existe un cliente activo."
    );

  }

  const contexto = logContext();

  const requestId = ++LOG.requestId;

  LOG.loading = true;

  try {

    const resultado = await logAPI(

      "automatizaciones.cargar"

    );

    if (

      requestId !== LOG.requestId ||

      !logContextValid(contexto)

    ) {

      return false;

    }

    const listas = [

      "automatizaciones",

      "lanzamientos",

      "campanas",

      "publicaciones",

      "herramientas",

      "canales",

      "estados",

      "tipos_nodo",

      "categorias"

    ];

    if (

      !resultado ||

      listas.some(campo =>

        !Array.isArray(resultado[campo])

      ) ||

      resultado.id_cliente !== cliente.id_cliente ||

      resultado.id_workspace !== APP.workspaceId

    ) {

      throw new Error(
        "Respuesta de lógicas inválida."
      );

    }

    LOG.registros = resultado.automatizaciones;

    LOG.lanzamientos = resultado.lanzamientos;

    LOG.campanas = resultado.campanas;

    LOG.publicaciones = resultado.publicaciones;

    LOG.herramientas = resultado.herramientas;

    LOG.canales = resultado.canales;

    LOG.estados = resultado.estados;

    LOG.tiposNodo = resultado.tipos_nodo;

    LOG.categorias = resultado.categorias;

    LOG.clienteId = cliente.id_cliente;

    LOG.workspaceId = APP.workspaceId;

    LOG.loadedAt = Date.now();

    LOG.ready = true;

    return true;

  } finally {

    if (requestId === LOG.requestId) {

      LOG.loading = false;

    }

  }

}


/* =========================================
   FILTROS LOCALES
========================================= */

function logFiltrados() {

  const f = LOG.filtros;

  const busqueda = f.busqueda

    .trim()

    .toLowerCase();

  return LOG.registros.filter(a => {

    const texto = [

      a.nombre,

      a.descripcion,

      a.objetivo,

      a.categoria,

      a.estrategia,

      a.requisitos,

      a.herramienta,

      a.canal

    ].join(" ").toLowerCase();

    return (

      (!busqueda || texto.includes(busqueda)) &&

      (!f.herramienta ||

        a.herramienta === f.herramienta) &&

      (!f.canal ||

        a.canal === f.canal) &&

      (!f.categoria ||

        a.categoria === f.categoria) &&

      (!f.estado ||

        a.estado === f.estado) &&

      (!f.campana ||

        a.id_campana === f.campana)

    );

  }).sort((a, b) =>

    String(b.actualizado_en || "")

      .localeCompare(

        String(a.actualizado_en || "")

      )

  );

}


function logCambiarFiltro(campo, valor) {

  if (!(campo in LOG.filtros)) return;

  LOG.filtros[campo] = valor;

  logRenderTabla();

}


function logLimpiarFiltros() {

  Object.keys(LOG.filtros).forEach(campo => {

    LOG.filtros[campo] = "";

  });

  logRenderContenido();

}


/* =========================================
   RENDER PRINCIPAL
========================================= */

async function renderLogicas(contenedor) {

  if (!contenedor) return;

  const cliente = logCliente();

  if (!cliente) {

    contenedor.innerHTML = `

      <div class="log-empty">

        <h3>No hay un cliente activo</h3>

        <p>

          Activa un cliente para gestionar

          las lógicas de automatización.

        </p>

      </div>

    `;

    return;

  }

  const contexto = logContext();

  if (logCacheValid()) {

    logRenderContenido(contenedor);

    return;

  }

  contenedor.innerHTML = `

    <div class="log-loading">

      <div class="log-spinner"></div>

      <p>Cargando lógicas de automatización...</p>

    </div>

  `;

  try {

    const cargado = await logCargar();

    if (

      !cargado ||

      !logContextValid(contexto) ||

      APP.page !== "automatizaciones"

    ) return;

    logRenderContenido(contenedor);

  } catch (error) {

    if (

      !logContextValid(contexto) ||

      APP.page !== "automatizaciones"

    ) return;

    contenedor.innerHTML = `

      <div class="log-empty">

        <h3>No se pudieron cargar las lógicas</h3>

        <p>${logEscape(error.message)}</p>

        <button

          class="log-btn log-btn-primary"

          onclick="logRecargar()"

        >

          Reintentar

        </button>

      </div>

    `;

  }

}


/* =========================================
   ACTUALIZACIÓN MANUAL
========================================= */

async function logRecargar() {

  if (LOG.loading || LOG.saving) return;

  invalidateLogicCache();

  await renderLogicas(

    document.getElementById("pageContent")

  );

}


/* =========================================
   CONTENIDO DEL MÓDULO
========================================= */

function logRenderContenido(contenedor) {

  contenedor = contenedor ||

    document.getElementById("pageContent");

  if (!contenedor) return;

  if (APP.page !== "automatizaciones") return;

  const f = LOG.filtros;

  const total = LOG.registros.length;

  const activas = LOG.registros.filter(a =>

    a.estado === "activo"

  ).length;

  const borradores = LOG.registros.filter(a =>

    a.estado === "borrador"

  ).length;

  const archivadas = LOG.registros.filter(a =>

    a.estado === "archivado"

  ).length;

  contenedor.innerHTML = `

    <section class="log-module">

      <header class="log-header">

        <div>

          <div class="log-eyebrow">

            Biblioteca de conocimiento

          </div>

          <h1>Lógicas de automatización</h1>

          <p>

            Documenta, organiza y reutiliza

            las estrategias de automatización

            de tu equipo.

          </p>

        </div>

        <div class="log-header-actions">

          <button

            class="log-btn log-btn-secondary"

            onclick="logRecargar()"

            ${LOG.saving ? "disabled" : ""}

          >

            Actualizar

          </button>

          <button

            class="log-btn log-btn-primary"

            onclick="logAbrirFormulario()"

            ${!logCanEdit() || LOG.saving

              ? "disabled"

              : ""}

          >

            + Nueva lógica

          </button>

        </div>

      </header>


      <div class="log-metrics">

        <article class="log-metric">

          <span>Total de lógicas</span>

          <strong>${total}</strong>

        </article>

        <article class="log-metric">

          <span>Activas</span>

          <strong>${activas}</strong>

        </article>

        <article class="log-metric">

          <span>Borradores</span>

          <strong>${borradores}</strong>

        </article>

        <article class="log-metric">

          <span>Archivadas</span>

          <strong>${archivadas}</strong>

        </article>

      </div>


      <div class="log-filter-panel">

        <div class="log-filter-heading">

          <strong>Biblioteca de lógicas</strong>

          <span class="log-cache-label">

            Datos en memoria

          </span>

        </div>

        <div class="log-filters">

          <input

            type="search"

            class="log-input log-search"

            placeholder="Buscar lógica..."

            value="${logEscape(f.busqueda)}"

            oninput="logCambiarFiltro(

              'busqueda',

              this.value

            )"

          >


          <select

            class="log-input"

            onchange="logCambiarFiltro(

              'herramienta',

              this.value

            )"

          >

            <option value="">

              Todas las herramientas

            </option>

            ${logOpciones(

              LOG.herramientas,

              f.herramienta

            )}

          </select>


          <select

            class="log-input"

            onchange="logCambiarFiltro(

              'canal',

              this.value

            )"

          >

            <option value="">

              Todos los canales

            </option>

            ${logOpciones(

              LOG.canales,

              f.canal

            )}

          </select>


          <select

            class="log-input"

            onchange="logCambiarFiltro(

              'categoria',

              this.value

            )"

          >

            <option value="">

              Todas las categorías

            </option>

            ${logOpciones(

              LOG.categorias,

              f.categoria

            )}

          </select>


          <select

            class="log-input"

            onchange="logCambiarFiltro(

              'estado',

              this.value

            )"

          >

            <option value="">

              Todos los estados

            </option>

            ${logOpciones(

              LOG.estados,

              f.estado

            )}

          </select>


          <select

            class="log-input"

            onchange="logCambiarFiltro(

              'campana',

              this.value

            )"

          >

            <option value="">

              Todas las campañas

            </option>

            ${LOG.campanas.map(c => `

              <option

                value="${logEscape(c.id_campana)}"

                ${f.campana === c.id_campana

                  ? "selected"

                  : ""}

              >

                ${logEscape(c.nombre)}

              </option>

            `).join("")}

          </select>


          <button

            class="log-btn log-btn-secondary"

            onclick="logLimpiarFiltros()"

          >

            Limpiar filtros

          </button>

        </div>

      </div>


      <div id="logTableContainer"></div>

    </section>

  `;

  logRenderTabla();

}


/* =========================================
   TABLA DE LÓGICAS
========================================= */

function logRenderTabla() {

  const contenedor = document.getElementById(

    "logTableContainer"

  );

  if (!contenedor) return;

  const registros = logFiltrados();

  if (!registros.length) {

    contenedor.innerHTML = `

      <div class="log-empty">

        <h3>

          ${LOG.registros.length

            ? "No hay resultados"

            : "Tu biblioteca está vacía"}

        </h3>

        <p>

          ${LOG.registros.length

            ? "Prueba con otros filtros."

            : "Crea tu primera lógica de automatización."}

        </p>

        ${

          !LOG.registros.length && logCanEdit()

            ? `

              <button

                class="log-btn log-btn-primary"

                onclick="logAbrirFormulario()"

              >

                + Crear primera lógica

              </button>

            `

            : ""

        }

      </div>

    `;

    return;

  }

  contenedor.innerHTML = `

    <div class="log-result-count">

      ${registros.length} de

      ${LOG.registros.length} lógicas

    </div>

    <div class="log-table-wrapper">

      <table class="log-table">

        <thead>

          <tr>

            <th>Lógica</th>

            <th>Herramienta</th>

            <th>Canal</th>

            <th>Categoría</th>

            <th>Campaña</th>

            <th>Versión</th>

            <th>Estado</th>

            <th>Actualización</th>

            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${registros.map(a => {

            const id = logEscape(

              a.id_automatizacion

            );

            const archivada =

              a.estado === "archivado";

            const puedeEditar =

              logCanEdit() &&

              !archivada &&

              !LOG.saving;

            return `

              <tr>

                <td>

                  <strong class="log-name">

                    ${logEscape(a.nombre)}

                  </strong>

                  <small class="log-description">

                    ${logEscape(a.descripcion || "")}

                  </small>

                </td>

                <td>

                  <span class="log-tool-badge">

                    ${logEscape(a.herramienta)}

                  </span>

                </td>

                <td>${logEscape(a.canal)}</td>

                <td>

                  ${logEscape(

                    a.categoria || "Sin categoría"

                  )}

                </td>

                <td>

                  ${logEscape(

                    logCampanaNombre(a.id_campana)

                  )}

                </td>

                <td>

                  V${Number(a.version_actual) || 0}

                </td>

                <td>

                  ${logEstadoBadge(a.estado)}

                </td>

                <td>

                  ${logFecha(a.actualizado_en)}

                </td>

                <td>

                  <div class="log-row-actions">

                    <button

                      class="log-action log-action-primary"

                      data-id="${id}"

                      onclick="logAbrirEditor(this.dataset.id)"

                    >

                      Abrir lógica

                    </button>

                    <button

                      class="log-action"

                      data-id="${id}"

                      onclick="logAbrirFormulario(this.dataset.id)"

                      ${!puedeEditar ? "disabled" : ""}

                    >

                      Editar

                    </button>

                    <button

                      class="log-action"

                      data-id="${id}"

                      onclick="logDuplicar(this.dataset.id)"

                      ${!logCanEdit() || LOG.saving

                        ? "disabled"

                        : ""}

                    >

                      Duplicar

                    </button>

                    <button

                      class="log-action"

                      data-id="${id}"

                      onclick="logCambiarEstado(this.dataset.id)"

                      ${!logCanArchive() || LOG.saving

                        ? "disabled"

                        : ""}

                    >

                      ${archivada

                        ? "Reactivar"

                        : "Archivar"}

                    </button>

                  </div>

                </td>

              </tr>

            `;

          }).join("")}

        </tbody>

      </table>

    </div>

  `;

}


/* =========================================
   FORMULARIO DE CREACIÓN Y EDICIÓN
========================================= */

function logAbrirFormulario(id = "") {

  if (!logCanEdit() || LOG.saving) return;

  const registro = id

    ? LOG.registros.find(a =>

        a.id_automatizacion === id

      )

    : null;

  if (id && !registro) {

    logNotify(

      "Lógica no encontrada.",

      "error"

    );

    return;

  }

  if (registro?.estado === "archivado") {

    logNotify(

      "Reactiva la lógica antes de editarla.",

      "error"

    );

    return;

  }

  logCloseDialog(true);

  LOG.editingId = id;

  const dialog = document.createElement("dialog");

  dialog.id = "logDialog";

  dialog.className = "log-dialog";

  const r = registro || {};

  dialog.innerHTML = `

    <form id="logForm" class="log-form">

      <div class="log-dialog-header">

        <div>

          <h2>

            ${id

              ? "Editar lógica"

              : "Nueva lógica de automatización"}

          </h2>

          <p>

            Define la información estratégica

            de esta automatización.

          </p>

        </div>

        <button

          type="button"

          class="log-close"

          onclick="logCloseDialog()"

          aria-label="Cerrar"

        >

          ×

        </button>

      </div>


      <div class="log-form-body">

        <div class="log-form-section">

          <h3>Información general</h3>

          <label>

            Nombre de la lógica *

            <input

              name="nombre"

              class="log-input"

              required

              maxlength="200"

              placeholder="Ej. Captación por comentario"

              value="${logEscape(r.nombre || "")}"

            >

          </label>

          <label>

            Descripción

            <textarea

              name="descripcion"

              class="log-input"

              rows="3"

              placeholder="¿En qué consiste esta lógica?"

            >${logEscape(r.descripcion || "")}</textarea>

          </label>


          <div class="log-form-grid">

            <label>

              Herramienta *

              <select

                name="herramienta"

                class="log-input"

                required

              >

                ${logOpciones(

                  LOG.herramientas,

                  r.herramienta || "ManyChat"

                )}

              </select>

            </label>

            <label>

              Canal *

              <select

                name="canal"

                class="log-input"

                required

              >

                ${logOpciones(

                  LOG.canales,

                  r.canal || "Instagram"

                )}

              </select>

            </label>

          </div>


          <label>

            Categoría

            <input

              name="categoria"

              class="log-input"

              list="logCategorias"

              maxlength="150"

              placeholder="Ej. Captación, ventas, seguimiento"

              value="${logEscape(r.categoria || "")}"

            >

            <datalist id="logCategorias">

              ${LOG.categorias.map(c => `

                <option value="${logEscape(c)}">

              `).join("")}

            </datalist>

          </label>

        </div>


        <div class="log-form-section">

          <h3>Documentación estratégica</h3>

          <label>

            Objetivo de la lógica

            <textarea

              name="objetivo"

              class="log-input"

              rows="3"

              placeholder="¿Qué resultado buscamos conseguir?"

            >${logEscape(r.objetivo || "")}</textarea>

          </label>

          <label>

            Estrategia

            <textarea

              name="estrategia"

              class="log-input"

              rows="5"

              placeholder="Explica el razonamiento detrás de esta lógica."

            >${logEscape(r.estrategia || "")}</textarea>

          </label>

          <label>

            Requisitos

            <textarea

              name="requisitos"

              class="log-input"

              rows="4"

              placeholder="Palabras clave, etiquetas, páginas, recursos y condiciones necesarias."

            >${logEscape(r.requisitos || "")}</textarea>

          </label>

        </div>


        <div class="log-form-section">

          <h3>Referencias opcionales</h3>

          <label>

            Campaña asociada

            <select

              name="id_campana"

              class="log-input"

            >

              <option value="">

                Sin campaña asociada

              </option>

              ${LOG.campanas.filter(c =>

                c.estado !== "archivado" ||

                c.id_campana === r.id_campana

              ).map(c => `

                <option

                  value="${logEscape(c.id_campana)}"

                  ${r.id_campana === c.id_campana

                    ? "selected"

                    : ""}

                >

                  ${logEscape(c.nombre)}

                </option>

              `).join("")}

            </select>

          </label>

          <label>

            Enlace al flujo original

            <input

              name="url_flujo_original"

              class="log-input"

              type="url"

              placeholder="https://..."

              value="${logEscape(

                r.url_flujo_original || ""

              )}"

            >

          </label>

          ${id ? `

            <label>

              Estado

              <select

                name="estado"

                class="log-input"

              >

                ${logOpciones(

                  LOG.estados.filter(e =>

                    e !== "archivado"

                  ),

                  r.estado

                )}

              </select>

            </label>

          ` : `

            <p class="log-form-hint">

              La nueva lógica se guardará

              como borrador.

            </p>

          `}

        </div>

        <div

          id="logFormError"

          class="log-form-error"

          role="alert"

          hidden

        ></div>

      </div>


      <div class="log-dialog-footer">

        <button

          type="button"

          class="log-btn log-btn-secondary"

          onclick="logCloseDialog()"

        >

          Cancelar

        </button>

        <button

          type="submit"

          id="logSubmitButton"

          class="log-btn log-btn-primary"

        >

          ${id

            ? "Guardar cambios"

            : "Crear lógica"}

        </button>

      </div>

    </form>

  `;

  document.body.appendChild(dialog);

  dialog.addEventListener("cancel", evento => {

    evento.preventDefault();

    logCloseDialog();

  });

  dialog.querySelector("form")

    .addEventListener("submit", logGuardar);

  dialog.showModal();

}


/* =========================================
   CERRAR FORMULARIO
========================================= */

function logCloseDialog(force = false) {

  if (LOG.saving && !force) return;

  const dialog = document.getElementById(

    "logDialog"

  );

  if (dialog) {

    if (dialog.open) dialog.close();

    dialog.remove();

  }

  LOG.editingId = "";

}


/* =========================================
   GUARDAR LÓGICA
========================================= */

async function logGuardar(evento) {

  evento.preventDefault();

  if (!logCanEdit() || LOG.saving) return;

  const form = evento.currentTarget;

  const datos = Object.fromEntries(

    new FormData(form).entries()

  );

  const id = LOG.editingId;

  const contexto = logContext();

  const errorBox = document.getElementById(

    "logFormError"

  );

  const boton = document.getElementById(

    "logSubmitButton"

  );

  const textoOriginal = boton.textContent;

  LOG.saving = true;

  boton.disabled = true;

  boton.textContent = "Guardando...";

  errorBox.hidden = true;

  try {

    const accion = id

      ? "automatizaciones.actualizar"

      : "automatizaciones.crear";

    if (id) {

      datos.id_automatizacion = id;

    }

    const registro = await logAPI(

      accion,

      datos

    );

    if (!logContextValid(contexto)) return;

    logActualizarRegistro(registro);

    logCloseDialog(true);

    logNotify(

      id

        ? "Lógica actualizada correctamente."

        : "Lógica creada correctamente."

    );

  } catch (error) {

    if (logContextValid(contexto)) {

      errorBox.textContent = error.message;

      errorBox.hidden = false;

    }

  } finally {

    if (logContextValid(contexto)) {

      LOG.saving = false;

      boton.disabled = false;

      boton.textContent = textoOriginal;

      if (

        !document.getElementById("logDialog") &&

        APP.page === "automatizaciones"

      ) {

        logRenderContenido();

      }

    }

  }

}


/* =========================================
   DUPLICAR LÓGICA
========================================= */

async function logDuplicar(id) {

  if (!logCanEdit() || LOG.saving) return;

  const registro = LOG.registros.find(a =>

    a.id_automatizacion === id

  );

  if (!registro) return;

  const nombre = window.prompt(

    "Nombre de la nueva lógica:",

    registro.nombre + " (copia)"

  );

  if (!nombre?.trim()) return;

  const contexto = logContext();

  LOG.saving = true;

  logRenderContenido();

  try {

    const resultado = await logAPI(

      "automatizaciones.duplicar",

      {

        id_automatizacion: id,

        nombre: nombre.trim()

      }

    );

    if (!logContextValid(contexto)) return;

    if (!resultado?.id_automatizacion) {

      throw new Error(

        "No se recibió el ID de la copia."

      );

    }

    const detalle = await logAPI(

      "automatizaciones.obtener",

      {

        id_automatizacion:

          resultado.id_automatizacion

      }

    );

    if (!logContextValid(contexto)) return;

    logActualizarRegistro(

      detalle.automatizacion

    );

    logNotify(

      "Lógica duplicada correctamente."

    );

  } catch (error) {

    if (logContextValid(contexto)) {

      invalidateLogicCache();

      logNotify(error.message, "error");

    }

  } finally {

    if (logContextValid(contexto)) {

      LOG.saving = false;

      if (APP.page === "automatizaciones") {

        logRenderContenido();

      }

    }

  }

}


/* =========================================
   ARCHIVAR Y REACTIVAR
========================================= */

async function logCambiarEstado(id) {

  if (!logCanArchive() || LOG.saving) return;

  const registro = LOG.registros.find(a =>

    a.id_automatizacion === id

  );

  if (!registro) return;

  const reactivar =

    registro.estado === "archivado";

  const mensaje = reactivar

    ? "¿Reactivar esta lógica como borrador?"

    : "¿Archivar esta lógica? Su documentación e historial se conservarán.";

  if (!window.confirm(mensaje)) return;

  const contexto = logContext();

  LOG.saving = true;

  logRenderContenido();

  try {

    const resultado = await logAPI(

      reactivar

        ? "automatizaciones.reactivar"

        : "automatizaciones.archivar",

      {

        id_automatizacion: id

      }

    );

    if (!logContextValid(contexto)) return;

    logActualizarRegistro(resultado);

    logNotify(

      reactivar

        ? "Lógica reactivada como borrador."

        : "Lógica archivada correctamente."

    );

  } catch (error) {

    if (logContextValid(contexto)) {

      logNotify(error.message, "error");

    }

  } finally {

    if (logContextValid(contexto)) {

      LOG.saving = false;

      if (APP.page === "automatizaciones") {

        logRenderContenido();

      }

    }

  }

}


/* =========================================
   ABRIR EDITOR VISUAL
========================================= */

function logAbrirEditor(id) {

  if (LOG.saving) return;

  if (typeof renderLogicEditor !== "function") {

    logNotify(

      "El editor visual todavía no está disponible.",

      "error"

    );

    return;

  }

  const registro = LOG.registros.find(a =>

    a.id_automatizacion === id

  );

  if (!registro) return;

  renderLogicEditor(

    document.getElementById("pageContent"),

    id

  );

}


/* =========================================
   FIN DE LOGICAS.JS
   AUTOMATION HUB V2.1
========================================= */
