
/**
 * AUTOMATION HUB
 * Módulo de lanzamientos
 */

const LAN = {
  tipos: [],
  registros: [],
  cliente: "",
  request: 0,
  saving: false
};


function lanPuedeEditar() {

  return ["owner", "admin", "editor"]
    .includes(APP.summary?.rol);

}


function lanOpciones(lista, campoId, seleccionado = "") {

  return lista.map(item => `

    <option
      value="${escapeHTML(item[campoId])}"
      ${item[campoId] === seleccionado ? "selected" : ""}>

      ${escapeHTML(item.nombre)}

    </option>

  `).join("");

}


function lanFecha(valor) {

  return valor
    ? String(valor).slice(0, 10)
    : "";

}


function lanVigente(request, workspace, session) {

  return request === LAN.request &&
    workspace === APP.workspaceId &&
    session === sessionVersion &&
    APP.page === "lanzamientos";

}


async function renderLanzamientos() {

  const request = ++LAN.request;
  const workspace = APP.workspaceId;
  const session = sessionVersion;

  LAN.tipos = [];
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

      <div id="launchTable">

        Cargando lanzamientos...

      </div>

    </div>

  `;

  $("launchClient").onchange = event => {

    LAN.cliente = event.target.value;

    cargarLanzamientos();

  };

  $("launchSearch").oninput =
    renderTablaLanzamientos;

  $("launchTypeFilter").onchange =
    renderTablaLanzamientos;

  $("launchStateFilter").onchange =
    renderTablaLanzamientos;

  $("refreshLaunches").onclick =
    renderLanzamientos;

  if ($("newLaunch")) {

    $("newLaunch").onclick =
      () => abrirLanzamiento();

  }

  if (!APP.clients.length) {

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

  try {

    const tipos = await workspaceAPI(
      "tipos_lanzamiento.listar"
    );

    if (!lanVigente(request, workspace, session)) {
      return;
    }

    if (!Array.isArray(tipos)) {

      throw new Error(
        "Respuesta de tipos inválida."
      );

    }

    LAN.tipos = tipos;

    $("launchTypeFilter").innerHTML = `

      <option value="">Todos los tipos</option>

      ${lanOpciones(
        LAN.tipos,
        "id_tipo_lanzamiento"
      )}

    `;

    await cargarLanzamientos();

  } catch (error) {

    if (!lanVigente(request, workspace, session)) {
      return;
    }

    $("launchTable").textContent =
      error.message;

  }

}


async function cargarLanzamientos() {

  const request = ++LAN.request;
  const workspace = APP.workspaceId;
  const session = sessionVersion;

  LAN.registros = [];

  if ($("newLaunch")) {
    $("newLaunch").disabled = true;
  }

  $("launchTable").textContent =
    "Cargando lanzamientos...";

  try {

    const registros = await workspaceAPI(

      "lanzamientos.listar",

      {
        id_cliente: LAN.cliente
      }

    );

    if (!lanVigente(request, workspace, session)) {
      return;
    }

    if (!Array.isArray(registros)) {

      throw new Error(
        "Respuesta de lanzamientos inválida."
      );

    }

    LAN.registros = registros;

    const estados = [...new Set(

      registros.map(r => r.estado)
        .filter(Boolean)

    )];

    $("launchStateFilter").innerHTML = `

      <option value="">Todos los estados</option>

      ${estados.map(estado => `

        <option value="${escapeHTML(estado)}">

          ${escapeHTML(estado)}

        </option>

      `).join("")}

    `;

    if ($("newLaunch")) {

      const cliente = APP.clients.find(
        c => c.id_cliente === LAN.cliente
      );

      $("newLaunch").disabled =
        cliente?.estado !== "activo" ||
        !LAN.tipos.some(t => t.estado === "activo");

    }

    renderTablaLanzamientos();

  } catch (error) {

    if (!lanVigente(request, workspace, session)) {
      return;
    }

    $("launchTable").textContent =
      error.message;

  }

}


function renderTablaLanzamientos() {

  if (!$("launchTable")) return;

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

            const tipo = LAN.tipos.find(
              t => t.id_tipo_lanzamiento ===
                l.id_tipo_lanzamiento
            );

            return `

              <tr>

                <td>

                  <strong>
                    ${escapeHTML(l.nombre)}
                  </strong>

                  <div class="muted launch-description">

                    ${escapeHTML(l.descripcion || "")}

                  </div>

                </td>

                <td>
                  ${escapeHTML(tipo?.nombre || "—")}
                </td>

                <td>
                  ${escapeHTML(lanFecha(l.fecha_inicio) || "—")}
                </td>

                <td>
                  ${escapeHTML(lanFecha(l.fecha_fin) || "—")}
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
        abrirLanzamiento(button.dataset.launch);

    });

}


async function abrirLanzamiento(id = null) {

  if (LAN.saving) return;

  const request = LAN.request;
  const workspace = APP.workspaceId;
  const session = sessionVersion;

  let lanzamiento = null;

  try {

    if (id) {

      lanzamiento = await workspaceAPI(

        "lanzamientos.obtener",

        {
          id_lanzamiento: id
        }

      );

    }

    if (!lanVigente(request, workspace, session)) {
      return;
    }

    const editable = lanPuedeEditar();

    if (!id && !editable) return;

    const cliente = APP.clients.find(
      c => c.id_cliente ===
        (lanzamiento?.id_cliente || LAN.cliente)
    );

    if (!cliente) {

      throw new Error("Cliente no encontrado.");

    }

    const tipos = LAN.tipos.filter(t =>

      t.estado === "activo" ||

      t.id_tipo_lanzamiento ===
        lanzamiento?.id_tipo_lanzamiento

    );

    if ($("launchDialog")) {
      $("launchDialog").remove();
    }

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

              <option value="">Seleccionar tipo</option>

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

            <label for="launchState">Estado</label>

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

    if (!editable) {

      dialog.querySelectorAll(
        "input, textarea, select"
      ).forEach(element => {

        element.disabled = true;

      });

    }

    $("cancelLaunch").onclick = () => {

      if (!LAN.saving) dialog.close();

    };

    dialog.addEventListener("cancel", event => {

      if (LAN.saving) event.preventDefault();

    });

    dialog.addEventListener("close", () => {

      dialog.remove();

    });

    $("launchForm").onsubmit = event => {

      event.preventDefault();

      if (editable) {

        guardarLanzamiento(

          id,
          cliente.id_cliente,
          dialog,
          workspace,
          session

        );

      }

    };

    dialog.showModal();

  } catch (error) {

    if (lanVigente(request, workspace, session)) {

      notify(error.message, true);

    }

  }

}


async function guardarLanzamiento(
  id,
  cliente,
  dialog,
  workspace,
  session
) {

  if (
    LAN.saving ||
    !lanPuedeEditar() ||
    workspace !== APP.workspaceId ||
    session !== sessionVersion
  ) return;

  const button = $("saveLaunch");
  const status = $("launchFormStatus");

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

  if (!datos.nombre || !datos.id_tipo_lanzamiento) {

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

  LAN.saving = true;

  button.disabled = true;
  button.textContent = "Guardando...";

  $("cancelLaunch").disabled = true;

  try {

    await workspaceAPI(

      id
        ? "lanzamientos.actualizar"
        : "lanzamientos.crear",

      datos

    );

    if (
      session !== sessionVersion ||
      workspace !== APP.workspaceId
    ) return;

    if (dialog.open) dialog.close();

    notify(

      id
        ? "Lanzamiento actualizado correctamente."
        : "Lanzamiento registrado correctamente."

    );

    APP.page = "lanzamientos";

    await loadWorkspace();

  } catch (error) {

    if (
      session === sessionVersion &&
      workspace === APP.workspaceId &&
      dialog.isConnected
    ) {

      status.textContent = error.message;
      status.hidden = false;

    }

  } finally {

    LAN.saving = false;

    if (dialog.isConnected) {

      button.disabled = false;
      button.textContent = "Guardar lanzamiento";

      $("cancelLaunch").disabled = false;

    }

  }

}
