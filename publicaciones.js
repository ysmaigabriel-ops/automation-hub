
/**
 * AUTOMATION HUB
 * PUBLICACIONES V2
 * Etapa 3E.5
 * Compatible con Backend V6
 *
 * Registro manual
 * Carga agrupada
 * Filtros locales
 * Caché por workspace y cliente
 * Corrección de permisos de edición
 */

const PUB = {
  records: [],
  campaigns: [],
  launches: [],
  platforms: [],
  states: [],

  clientId: "",
  editing: null,

  loading: false,
  saving: false,
  ready: false,

  requestId: 0,
  dialogRequest: 0,

  cache: new Map(),

  TTL: 5 * 60 * 1000,

  filters: {
    search: "",
    launch: "",
    campaign: "",
    platform: "",
    state: ""
  }
};


/* =========================================
   UTILIDADES
========================================= */

function pubEscape(value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

}


function pubElement(id) {

  return document.getElementById(id);

}


function pubDate(value) {

  const date = String(value || "").slice(0, 10);

  return /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? date
    : "";

}


function pubFormatDate(value) {

  const date = pubDate(value);

  if (!date) return "—";

  const [year, month, day] = date.split("-");

  return `${day}/${month}/${year}`;

}


function pubSafeUrl(value) {

  try {

    const url = new URL(String(value || ""));

    return url.protocol === "https:"
      ? url.href
      : "";

  } catch {

    return "";

  }

}


function pubNormalize(value) {

  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

}


function pubContext() {

  return {
    session: sessionVersion,
    workspace: APP.workspaceId,
    generation: APP.workspaceGeneration
  };

}


function pubContextValid(context) {

  return (

    context.session === sessionVersion &&

    context.workspace === APP.workspaceId &&

    context.generation === APP.workspaceGeneration

  );

}


function pubNotify(message, error = false) {

  const previous = pubElement("pub-notification");

  if (previous) previous.remove();

  const notice = document.createElement("div");

  notice.id = "pub-notification";

  notice.className = error
    ? "pub-notification pub-notification-error"
    : "pub-notification";

  notice.setAttribute(
    "role",
    error ? "alert" : "status"
  );

  notice.textContent = message;

  document.body.appendChild(notice);

  setTimeout(() => notice.remove(), 4500);

}


/* =========================================
   CACHÉ
========================================= */

function pubCacheKey(clientId) {

  return JSON.stringify([

    sessionVersion,

    APP.workspaceId,

    APP.workspaceGeneration,

    APP.loadedAt,

    clientId

  ]);

}


function pubGetCache(clientId) {

  const key = pubCacheKey(clientId);

  const cached = PUB.cache.get(key);

  if (!cached) return null;

  if (Date.now() - cached.timestamp > PUB.TTL) {

    PUB.cache.delete(key);

    return null;

  }

  return JSON.parse(
    JSON.stringify(cached.data)
  );

}


function pubSaveCache() {

  if (!PUB.clientId || !PUB.ready) return;

  const data = {

    id_workspace: APP.workspaceId,

    id_cliente: PUB.clientId,

    publicaciones: PUB.records,

    campanas: PUB.campaigns,

    lanzamientos: PUB.launches,

    plataformas: PUB.platforms,

    estados: PUB.states

  };

  PUB.cache.set(

    pubCacheKey(PUB.clientId),

    {

      timestamp: Date.now(),

      data: JSON.parse(JSON.stringify(data))

    }

  );

}


function invalidatePublicationCache() {

  PUB.cache.clear();

  PUB.ready = false;

  PUB.requestId++;

  PUB.loading = false;

}


function resetPublicationModule() {

  PUB.requestId++;

  PUB.dialogRequest++;

  PUB.cache.clear();

  PUB.records = [];

  PUB.campaigns = [];

  PUB.launches = [];

  PUB.platforms = [];

  PUB.states = [];

  PUB.clientId = "";

  PUB.editing = null;

  PUB.loading = false;

  PUB.saving = false;

  PUB.ready = false;

  PUB.filters = {

    search: "",

    launch: "",

    campaign: "",

    platform: "",

    state: ""

  };

  pubElement("pub-dialog")?.remove();

}


/* =========================================
   PERMISOS
   CORRECCIÓN V6

   Utiliza el mismo criterio que
   Lanzamientos y Campañas.
========================================= */

function pubCanEdit() {

  return ["owner", "admin", "editor"]
    .includes(APP.summary?.rol);

}


/* =========================================
   RELACIONES
========================================= */

function pubCampaign(id) {

  return PUB.campaigns.find(

    c => c.id_campana === id

  ) || null;

}


function pubLaunch(id) {

  return PUB.launches.find(

    l => l.id_lanzamiento === id

  ) || null;

}


function pubCampaignName(id) {

  return pubCampaign(id)?.nombre || "Sin campaña";

}


function pubLaunchName(campaignId) {

  const campaign = pubCampaign(campaignId);

  return pubLaunch(
    campaign?.id_lanzamiento
  )?.nombre || "—";

}


/* =========================================
   CARGA AGRUPADA
========================================= */

function pubApplyData(data) {

  if (

    !data ||

    data.id_workspace !== APP.workspaceId ||

    data.id_cliente !== PUB.clientId ||

    !Array.isArray(data.publicaciones) ||

    !Array.isArray(data.campanas) ||

    !Array.isArray(data.lanzamientos)

  ) {

    throw new Error(
      "Respuesta de publicaciones incompatible."
    );

  }

  const invalidRecord = data.publicaciones.some(

    p => p.id_cliente !== PUB.clientId

  );

  const invalidCampaign = data.campanas.some(

    c => c.id_cliente !== PUB.clientId

  );

  const invalidLaunch = data.lanzamientos.some(

    l => l.id_cliente !== PUB.clientId

  );

  if (

    invalidRecord ||

    invalidCampaign ||

    invalidLaunch

  ) {

    throw new Error(
      "Los datos no pertenecen al cliente seleccionado."
    );

  }

  PUB.records = data.publicaciones;

  PUB.campaigns = data.campanas;

  PUB.launches = data.lanzamientos;

  PUB.platforms = Array.isArray(data.plataformas)

    ? data.plataformas

    : ["Instagram", "Facebook"];

  PUB.states = Array.isArray(data.estados)

    ? data.estados

    : [

      "activo",

      "inactivo",

      "borrador",

      "pausado",

      "archivado"

    ];

  PUB.ready = true;

}


async function loadPublicaciones(force = false) {

  if (PUB.saving || !PUB.clientId) return;

  const context = pubContext();

  const clientId = PUB.clientId;

  const request = ++PUB.requestId;

  const valid = () =>

    pubContextValid(context) &&

    request === PUB.requestId &&

    clientId === PUB.clientId &&

    APP.page === "publicaciones";

  if (!force) {

    const cached = pubGetCache(clientId);

    if (cached) {

      try {

        pubApplyData(cached);

        PUB.loading = false;

        renderPublicationContent();

        pubSetSource("Datos en memoria");

        return;

      } catch {

        PUB.cache.delete(
          pubCacheKey(clientId)
        );

      }

    }

  }

  PUB.loading = true;

  PUB.ready = false;

  pubSetSource("Actualizando...");

  renderPublicationContent();

  try {

    const data = await workspaceAPI(

      "publicaciones.cargar",

      {

        id_cliente: clientId

      }

    );

    if (!valid()) return;

    pubApplyData(data);

    pubSaveCache();

    PUB.loading = false;

    renderPublicationContent();

    pubSetSource("Datos actualizados");

  } catch (error) {

    if (!valid()) return;

    PUB.loading = false;

    PUB.ready = false;

    const content = pubElement("pub-content");

    if (content) {

      content.innerHTML = `

        <div class="pub-empty">

          <strong>No se pudieron cargar las publicaciones.</strong>

          <p>${pubEscape(error.message)}</p>

          <button id="pub-retry"
            class="pub-button">

            Reintentar

          </button>

        </div>

      `;

      pubElement("pub-retry")?.addEventListener(

        "click",

        () => loadPublicaciones(true)

      );

    }

    pubSetSource("Error de carga");

  }

}


function pubSetSource(value) {

  const element = pubElement("pub-source");

  if (element) element.textContent = value;

}


/* =========================================
   INTERFAZ PRINCIPAL
========================================= */

function renderPublicaciones(container) {

  if (PUB.saving) return;

  const root = typeof container === "string"

    ? document.querySelector(container)

    : container;

  if (!root) {

    throw new Error(
      "Contenedor de Publicaciones no disponible."
    );

  }

  const clients = APP.clients.filter(

    c => c.estado === "activo"

  );

  if (

    !PUB.clientId ||

    !clients.some(
      c => c.id_cliente === PUB.clientId
    )

  ) {

    PUB.clientId = clients[0]?.id_cliente || "";

  }

  root.innerHTML = `

    <section class="pub-page">

      <div class="pub-heading">

        <div>

          <h1>Publicaciones</h1>

          <p>
            Registra y organiza las publicaciones
            de tus campañas.
          </p>

        </div>

        <button
          id="pub-new"
          class="pub-button pub-button-primary"
          ${!pubCanEdit() || !PUB.clientId
            ? "disabled"
            : ""}>

          + Nueva publicación

        </button>

      </div>

      <div class="pub-context">

        <div class="pub-field">

          <label for="pub-client">Cliente</label>

          <select id="pub-client">

            ${clients.map(c => `

              <option
                value="${pubEscape(c.id_cliente)}"
                ${c.id_cliente === PUB.clientId
                  ? "selected"
                  : ""}>

                ${pubEscape(c.nombre)}

              </option>

            `).join("")}

          </select>

        </div>

        <div class="pub-refresh">

          <span id="pub-source"></span>

          <button
            id="pub-refresh"
            class="pub-button"
            ${!PUB.clientId ? "disabled" : ""}>

            Actualizar

          </button>

        </div>

      </div>

      <div id="pub-content"></div>

    </section>

  `;

  pubElement("pub-new")?.addEventListener(

    "click",

    () => openPublicationDialog()

  );

  pubElement("pub-refresh")?.addEventListener(

    "click",

    () => loadPublicaciones(true)

  );

  pubElement("pub-client")?.addEventListener(

    "change",

    event => {

      if (PUB.saving) {

        event.target.value = PUB.clientId;

        return;

      }

      PUB.clientId = event.target.value;

      PUB.dialogRequest++;

      PUB.filters = {

        search: "",

        launch: "",

        campaign: "",

        platform: "",

        state: ""

      };

      loadPublicaciones();

    }

  );

  if (!PUB.clientId) {

    pubElement("pub-content").innerHTML = `

      <div class="pub-empty">

        No hay clientes activos disponibles.

      </div>

    `;

    return;

  }

  loadPublicaciones();

}


/* =========================================
   FILTROS LOCALES
========================================= */

function pubFilteredRecords() {

  const search = pubNormalize(
    PUB.filters.search
  );

  return PUB.records.filter(p => {

    const campaign = pubCampaign(
      p.id_campana
    );

    const text = pubNormalize([

      p.titulo,

      p.tipo,

      p.plataforma,

      p.url_publicacion,

      pubCampaignName(p.id_campana),

      pubLaunchName(p.id_campana)

    ].join(" "));

    return (

      (!search || text.includes(search)) &&

      (

        !PUB.filters.launch ||

        campaign?.id_lanzamiento ===
          PUB.filters.launch

      ) &&

      (

        !PUB.filters.campaign ||

        p.id_campana === PUB.filters.campaign

      ) &&

      (

        !PUB.filters.platform ||

        p.plataforma === PUB.filters.platform

      ) &&

      (

        !PUB.filters.state ||

        p.estado === PUB.filters.state

      )

    );

  }).sort((a, b) =>

    String(b.fecha_publicacion || b.creado_en || "")

      .localeCompare(

        String(a.fecha_publicacion || a.creado_en || "")

      )

  );

}


function pubOptions(items, selected) {

  return items.map(item => `

    <option
      value="${pubEscape(item.value)}"
      ${item.value === selected ? "selected" : ""}>

      ${pubEscape(item.label)}

    </option>

  `).join("");

}


function pubCampaignOptions() {

  return PUB.campaigns.filter(c =>

    !PUB.filters.launch ||

    c.id_lanzamiento === PUB.filters.launch

  ).map(c => ({

    value: c.id_campana,

    label: c.nombre

  }));

}


function pubStateLabel(state) {

  const labels = {

    activo: "Activo",

    inactivo: "Inactivo",

    borrador: "Borrador",

    pausado: "Pausado",

    archivado: "Archivado"

  };

  return labels[state] || state;

}


/* =========================================
   CONTENIDO Y CONTADORES
========================================= */

function renderPublicationContent() {

  const content = pubElement("pub-content");

  if (!content) return;

  const newButton = pubElement("pub-new");

  if (newButton) {

    newButton.disabled =

      PUB.loading ||

      PUB.saving ||

      !PUB.ready ||

      !pubCanEdit();

  }

  if (PUB.loading) {

    content.innerHTML = `

      <div class="pub-empty">

        Cargando publicaciones...

      </div>

    `;

    return;

  }

  if (!PUB.ready) return;

  const active = PUB.records.filter(

    p => p.estado === "activo"

  ).length;

  const archived = PUB.records.filter(

    p => p.estado === "archivado"

  ).length;

  content.innerHTML = `

    <div class="pub-metrics">

      <div class="pub-metric">

        <span>Total de publicaciones</span>

        <strong>${PUB.records.length}</strong>

      </div>

      <div class="pub-metric">

        <span>Activas</span>

        <strong>${active}</strong>

      </div>

      <div class="pub-metric">

        <span>Archivadas</span>

        <strong>${archived}</strong>

      </div>

    </div>

    <div class="pub-panel">

      <div class="pub-filters">

        <input
          id="pub-search"
          type="search"
          placeholder="Buscar publicación..."
          value="${pubEscape(PUB.filters.search)}">

        <select id="pub-filter-launch">

          <option value="">
            Todos los lanzamientos
          </option>

          ${pubOptions(

            PUB.launches.map(l => ({

              value: l.id_lanzamiento,

              label: l.nombre

            })),

            PUB.filters.launch

          )}

        </select>

        <select id="pub-filter-campaign">

          <option value="">
            Todas las campañas
          </option>

          ${pubOptions(

            pubCampaignOptions(),

            PUB.filters.campaign

          )}

        </select>

        <select id="pub-filter-platform">

          <option value="">
            Todas las plataformas
          </option>

          ${pubOptions(

            PUB.platforms.map(p => ({

              value: p,

              label: p

            })),

            PUB.filters.platform

          )}

        </select>

        <select id="pub-filter-state">

          <option value="">
            Todos los estados
          </option>

          ${pubOptions(

            PUB.states.map(s => ({

              value: s,

              label: pubStateLabel(s)

            })),

            PUB.filters.state

          )}

        </select>

      </div>

      <div id="pub-table-content"></div>

    </div>

  `;

  pubElement("pub-search")?.addEventListener(

    "input",

    event => {

      PUB.filters.search = event.target.value;

      renderPublicationTable();

    }

  );

  pubElement("pub-filter-launch")?.addEventListener(

    "change",

    event => {

      PUB.filters.launch = event.target.value;

      PUB.filters.campaign = "";

      const select = pubElement(
        "pub-filter-campaign"
      );

      select.innerHTML = `

        <option value="">Todas las campañas</option>

        ${pubOptions(pubCampaignOptions(), "")}

      `;

      renderPublicationTable();

    }

  );

  [

    ["pub-filter-campaign", "campaign"],

    ["pub-filter-platform", "platform"],

    ["pub-filter-state", "state"]

  ].forEach(([id, key]) => {

    pubElement(id)?.addEventListener(

      "change",

      event => {

        PUB.filters[key] = event.target.value;

        renderPublicationTable();

      }

    );

  });

  renderPublicationTable();

}


/* =========================================
   TABLA
========================================= */

function renderPublicationTable() {

  const content = pubElement(
    "pub-table-content"
  );

  if (!content) return;

  const records = pubFilteredRecords();

  if (!records.length) {

    content.innerHTML = `

      <div class="pub-empty">

        <strong>

          ${PUB.records.length

            ? "No hay resultados para estos filtros."

            : "No hay publicaciones registradas."}

        </strong>

        <p>

          ${PUB.records.length

            ? "Prueba con otros criterios."

            : "Registra tu primera publicación."}

        </p>

      </div>

    `;

    return;

  }

  content.innerHTML = `

    <div class="pub-table-scroll">

      <table class="pub-table">

        <thead>

          <tr>

            <th>Publicación</th>

            <th>Plataforma</th>

            <th>Tipo</th>

            <th>Campaña</th>

            <th>Fecha</th>

            <th>Estado</th>

            <th>Acciones</th>

          </tr>

        </thead>

        <tbody>

          ${records.map(p => {

            const url = pubSafeUrl(
              p.url_publicacion
            );

            const id = pubEscape(
              p.id_publicacion
            );

            const state = PUB.states.includes(p.estado)

              ? p.estado

              : "inactivo";

            return `

              <tr>

                <td>

                  <strong>
                    ${pubEscape(p.titulo)}
                  </strong>

                  ${url ? `

                    <a
                      class="pub-link"
                      href="${pubEscape(url)}"
                      target="_blank"
                      rel="noopener noreferrer">

                      Ver publicación ↗

                    </a>

                  ` : ""}

                </td>

                <td>

                  <span class="pub-platform">

                    ${pubEscape(p.plataforma)}

                  </span>

                </td>

                <td>${pubEscape(p.tipo)}</td>

                <td>

                  ${pubEscape(

                    pubCampaignName(p.id_campana)

                  )}

                  <small class="pub-secondary">

                    ${pubEscape(

                      pubLaunchName(p.id_campana)

                    )}

                  </small>

                </td>

                <td>

                  ${pubFormatDate(p.fecha_publicacion)}

                </td>

                <td>

                  <span class="pub-state pub-state-${state}">

                    ${pubEscape(pubStateLabel(p.estado))}

                  </span>

                </td>

                <td>

                  <div class="pub-actions">

                    <button
                      class="pub-button"
                      data-pub-edit="${id}">

                      ${pubCanEdit() ? "Editar" : "Ver"}

                    </button>

                    ${pubCanEdit() ? `

                      <button
                        class="pub-button"
                        data-pub-state="${id}"
                        ${PUB.saving ? "disabled" : ""}>

                        ${p.estado === "archivado"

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

    <div class="pub-table-footer">

      ${records.length} de
      ${PUB.records.length} publicaciones

    </div>

  `;

  content.querySelectorAll("[data-pub-edit]")

    .forEach(button => {

      button.addEventListener(

        "click",

        () => openPublicationDialog(
          button.dataset.pubEdit
        )

      );

    });

  content.querySelectorAll("[data-pub-state]")

    .forEach(button => {

      button.addEventListener(

        "click",

        () => changePublicationState(
          button.dataset.pubState
        )

      );

    });

}


/* =========================================
   FORMULARIO
========================================= */

async function openPublicationDialog(id = "") {

  if (PUB.saving || !PUB.ready) return;

  if (!id && !pubCanEdit()) return;

  const context = pubContext();

  const request = ++PUB.dialogRequest;

  const clientId = PUB.clientId;

  let record = null;

  if (id) {

    record = PUB.records.find(

      p => p.id_publicacion === id

    );

    if (!record || !pubGetCache(clientId)) {

      try {

        record = await workspaceAPI(

          "publicaciones.obtener",

          {

            id_cliente: clientId,

            id_publicacion: id

          }

        );

      } catch (error) {

        if (

          pubContextValid(context) &&

          request === PUB.dialogRequest

        ) {

          pubNotify(error.message, true);

        }

        return;

      }

    }

  }

  if (

    !pubContextValid(context) ||

    request !== PUB.dialogRequest ||

    clientId !== PUB.clientId ||

    APP.page !== "publicaciones"

  ) return;

  if (record && record.id_cliente !== clientId) {

    pubNotify("Cliente incompatible.", true);

    return;

  }

  PUB.editing = record;

  renderPublicationDialog(record);

}


function renderPublicationDialog(record) {

  pubElement("pub-dialog")?.remove();

  const canEdit = pubCanEdit();

  const editing = !!record;

  const campaignOptions = PUB.campaigns.filter(c =>

    c.estado !== "archivado" ||

    c.id_campana === record?.id_campana

  );

  const dialog = document.createElement("dialog");

  dialog.id = "pub-dialog";

  dialog.className = "pub-dialog";

  dialog.innerHTML = `

    <form id="pub-form">

      <div class="pub-dialog-header">

        <h2>

          ${editing

            ? "Editar publicación"

            : "Nueva publicación"}

        </h2>

        <button
          type="button"
          id="pub-close"
          class="pub-button"
          aria-label="Cerrar">

          ×

        </button>

      </div>

      <div class="pub-dialog-body">

        <fieldset ${canEdit ? "" : "disabled"}>

          <div class="pub-field">

            <label for="pub-title">Título *</label>

            <input
              id="pub-title"
              name="titulo"
              required
              value="${pubEscape(record?.titulo || "")}">

          </div>

          <div class="pub-form-grid">

            <div class="pub-field">

              <label for="pub-platform">Plataforma *</label>

              <select
                id="pub-platform"
                name="plataforma"
                required>

                ${pubOptions(

                  PUB.platforms.map(p => ({

                    value: p,

                    label: p

                  })),

                  record?.plataforma || "Instagram"

                )}

              </select>

            </div>

            <div class="pub-field">

              <label for="pub-type">Tipo de contenido *</label>

              <input
                id="pub-type"
                name="tipo"
                list="pub-content-types"
                required
                value="${pubEscape(record?.tipo || "")}"
                placeholder="Reel, Story, Carrusel...">

              <datalist id="pub-content-types">

                <option value="Reel">

                <option value="Story">

                <option value="Carrusel">

                <option value="Imagen">

                <option value="Video">

                <option value="Live">

                <option value="Post">

                <option value="Otro">

              </datalist>

            </div>

          </div>

          <div class="pub-field">

            <label for="pub-campaign">Campaña</label>

            <select
              id="pub-campaign"
              name="id_campana">

              <option value="">Sin campaña</option>

              ${pubOptions(

                campaignOptions.map(c => ({

                  value: c.id_campana,

                  label: c.nombre

                })),

                record?.id_campana || ""

              )}

            </select>

          </div>

          <div class="pub-field">

            <label for="pub-url">
              URL de la publicación *
            </label>

            <input
              id="pub-url"
              name="url_publicacion"
              type="url"
              required
              placeholder="https://..."
              value="${pubEscape(record?.url_publicacion || "")}">

          </div>

          <div class="pub-field">

            <label for="pub-thumbnail">
              URL de miniatura (opcional)
            </label>

            <input
              id="pub-thumbnail"
              name="url_miniatura"
              type="url"
              placeholder="https://..."
              value="${pubEscape(record?.url_miniatura || "")}">

          </div>

          <div class="pub-form-grid">

            <div class="pub-field">

              <label for="pub-date">
                Fecha de publicación
              </label>

              <input
                id="pub-date"
                name="fecha_publicacion"
                type="date"
                value="${pubDate(record?.fecha_publicacion)}">

            </div>

            <div class="pub-field">

              <label for="pub-state">Estado</label>

              <select
                id="pub-state"
                name="estado">

                ${pubOptions(

                  PUB.states.map(s => ({

                    value: s,

                    label: pubStateLabel(s)

                  })),

                  record?.estado || "activo"

                )}

              </select>

            </div>

          </div>

          <div class="pub-field">

            <label for="pub-external">
              Identificador externo (opcional)
            </label>

            <input
              id="pub-external"
              name="id_externo"
              value="${pubEscape(record?.id_externo || "")}">

          </div>

        </fieldset>

        <div id="pub-form-error"
          class="pub-form-error"
          role="alert"></div>

      </div>

      <div class="pub-dialog-footer">

        <button
          type="button"
          id="pub-cancel"
          class="pub-button">

          ${canEdit ? "Cancelar" : "Cerrar"}

        </button>

        ${canEdit ? `

          <button
            id="pub-save"
            type="submit"
            class="pub-button pub-button-primary">

            Guardar publicación

          </button>

        ` : ""}

      </div>

    </form>

  `;

  document.body.appendChild(dialog);

  dialog.addEventListener("cancel", event => {

    event.preventDefault();

    closePublicationDialog();

  });

  pubElement("pub-close").addEventListener(

    "click",

    closePublicationDialog

  );

  pubElement("pub-cancel").addEventListener(

    "click",

    closePublicationDialog

  );

  pubElement("pub-form").addEventListener(

    "submit",

    event => {

      event.preventDefault();

      savePublication(event.target);

    }

  );

  dialog.showModal();

}


function closePublicationDialog() {

  if (PUB.saving) return;

  PUB.dialogRequest++;

  PUB.editing = null;

  pubElement("pub-dialog")?.remove();

}


/* =========================================
   ACTUALIZACIÓN EN MEMORIA
========================================= */

function pubUpsert(record) {

  if (

    !record?.id_publicacion ||

    record.id_cliente !== PUB.clientId

  ) {

    throw new Error(
      "Respuesta de publicación incompatible."
    );

  }

  const index = PUB.records.findIndex(

    p => p.id_publicacion === record.id_publicacion

  );

  if (index === -1) {

    PUB.records.push(record);

  } else {

    PUB.records[index] = record;

  }

  pubSaveCache();

}


/* =========================================
   GUARDAR PUBLICACIÓN
========================================= */

async function savePublication(form) {

  if (PUB.saving || !pubCanEdit()) return;

  if (!form.reportValidity()) return;

  const context = pubContext();

  const clientId = PUB.clientId;

  const editing = PUB.editing;

  const errorBox = pubElement("pub-form-error");

  const button = pubElement("pub-save");

  const data = Object.fromEntries(

    new FormData(form).entries()

  );

  data.id_cliente = clientId;

  if (editing) {

    data.id_publicacion = editing.id_publicacion;

  }

  if (!pubSafeUrl(data.url_publicacion)) {

    errorBox.textContent =
      "Introduce una URL HTTPS válida.";

    return;

  }

  if (

    data.url_miniatura &&

    !pubSafeUrl(data.url_miniatura)

  ) {

    errorBox.textContent =
      "La miniatura debe utilizar una URL HTTPS.";

    return;

  }

  PUB.saving = true;

  errorBox.textContent = "";

  button.disabled = true;

  button.textContent = "Guardando...";

  form.querySelector("fieldset").disabled = true;

  let saved = false;

  try {

    const record = await workspaceAPI(

      editing

        ? "publicaciones.actualizar"

        : "publicaciones.crear",

      data

    );

    if (

      !pubContextValid(context) ||

      clientId !== PUB.clientId

    ) return;

    saved = true;

    pubUpsert(record);

    if (

      !editing &&

      typeof updateSummaryMetric === "function"

    ) {

      updateSummaryMetric("publicaciones", 1);

    }

    PUB.saving = false;

    closePublicationDialog();

    renderPublicationContent();

    pubSetSource("Datos actualizados");

    pubNotify(

      editing

        ? "Publicación actualizada."

        : "Publicación registrada."

    );

  } catch (error) {

    if (!pubContextValid(context)) return;

    if (saved) {

      PUB.saving = false;

      closePublicationDialog();

      pubNotify(

        "Registro guardado. Actualizando listado."

      );

      await loadPublicaciones(true);

    } else if (errorBox.isConnected) {

      errorBox.textContent = error.message;

    }

  } finally {

    if (pubContextValid(context)) {

      PUB.saving = false;

      if (button.isConnected) {

        button.disabled = false;

        button.textContent = "Guardar publicación";

        form.querySelector("fieldset").disabled = false;

      }

    }

  }

}


/* =========================================
   ARCHIVAR Y REACTIVAR
========================================= */

async function changePublicationState(id) {

  if (PUB.saving || !pubCanEdit()) return;

  const record = PUB.records.find(

    p => p.id_publicacion === id

  );

  if (!record) return;

  const reactivate = record.estado === "archivado";

  const confirmed = window.confirm(

    reactivate

      ? `¿Reactivar "${record.titulo}"?`

      : `¿Archivar "${record.titulo}"?`

  );

  if (!confirmed) return;

  const context = pubContext();

  const clientId = PUB.clientId;

  PUB.saving = true;

  renderPublicationTable();

  try {

    const updated = await workspaceAPI(

      reactivate

        ? "publicaciones.reactivar"

        : "publicaciones.archivar",

      {

        id_cliente: clientId,

        id_publicacion: id

      }

    );

    if (

      !pubContextValid(context) ||

      clientId !== PUB.clientId

    ) return;

    pubUpsert(updated);

    pubSetSource("Datos actualizados");

    pubNotify(

      reactivate

        ? "Publicación reactivada."

        : "Publicación archivada."

    );

  } catch (error) {

    if (pubContextValid(context)) {

      pubNotify(error.message, true);

    }

  } finally {

    if (pubContextValid(context)) {

      PUB.saving = false;

      renderPublicationContent();

    }

  }

}


/* =========================================
   FIN DE PUBLICACIONES.JS

   AUTOMATION HUB
   ETAPA 3E.5
   BACKEND V6

   PERMISOS UNIFICADOS
   - Lanzamientos
   - Campañas
   - Publicaciones
========================================= */
