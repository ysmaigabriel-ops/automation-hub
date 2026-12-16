
/**
 * AUTOMATION HUB
 * EDITOR CONDITIONS V1.3
 * Condiciones dinámicas y conexiones por ruta
 */

const EDR = {
  puerto: "",
  puertoMenu: "",
  colores: [
    "#16a34a",
    "#dc2626",
    "#d97706",
    "#2563eb",
    "#9333ea",
    "#0891b2",
    "#db2777",
    "#64748b"
  ]
};


/* =========================================
   ESTILOS
========================================= */

function edrInstalarEstilos() {

  if (document.getElementById("edrStyles")) return;

  const style = document.createElement("style");

  style.id = "edrStyles";

  style.textContent = `

    .ed-node.edr-condition {
      height: auto !important;
      min-height: 104px;
      overflow: visible !important;
      padding-bottom: 12px;
    }

    .edr-condition .ed-node-summary {
      white-space: normal;
      overflow-wrap: anywhere;
      max-height: 60px;
      overflow: hidden;
    }

    .edr-routes {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-top: 12px;
    }

    .edr-route {
      position: relative;
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 34px;
      padding: 6px 8px;
      border: 1px solid #e2e8f0;
      border-left: 3px solid var(--route-color);
      border-radius: 6px;
      background: #f8fafc;
      box-sizing: border-box;
    }

    .edr-route-name {
      flex: 1;
      min-width: 0;
      font-size: 12px;
      font-weight: 600;
      color: var(--route-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .edr-route-port {
      position: absolute;
      top: calc(50% - 8px);
      right: -23px;
      width: 16px;
      height: 16px;
      border: 2px solid var(--route-color);
      border-radius: 50%;
      background: white;
      box-sizing: border-box;
      cursor: crosshair;
      touch-action: none;
      pointer-events: auto;
      z-index: 12;
    }

    .edr-route-port:hover {
      background: var(--route-color);
      box-shadow: 0 0 0 5px #94a3b833;
    }

    .edr-route-action {
      border: 0;
      background: transparent;
      color: #64748b;
      font-size: 15px;
      padding: 2px 4px;
      cursor: pointer;
      border-radius: 4px;
    }

    .edr-route-action:hover {
      background: #e2e8f0;
    }

    .edr-route-remove:hover {
      background: #fee2e2;
      color: #dc2626;
    }

    .edr-add-route {
      width: 100%;
      margin-top: 9px;
      padding: 8px;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      background: white;
      color: #64748b;
      font-size: 12px;
      cursor: pointer;
    }

    .edr-add-route:hover {
      color: #9333ea;
      border-color: #9333ea;
      background: #faf5ff;
    }

    .edr-legacy {
      border-style: dashed;
    }

    .edr-route-rule {
      font-size: 11px;
      color: #64748b;
      margin-top: 4px;
      overflow-wrap: anywhere;
    }

    .edr-inspector-route {
      border: 1px solid #e2e8f0;
      border-left: 3px solid var(--route-color);
      border-radius: 7px;
      padding: 10px;
      margin-bottom: 8px;
    }

    .edr-inspector-route strong {
      color: var(--route-color);
      font-size: 13px;
    }

    .edr-inspector-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }

    .edr-route-dialog {
      width: min(440px, calc(100vw - 32px));
    }

    .edr-route-dialog textarea {
      resize: vertical;
    }

    .edr-color-input {
      width: 100%;
      height: 38px;
      cursor: pointer;
    }

    .edr-colored-line {
      fill: none;
      stroke-width: 2.3;
      pointer-events: none;
    }

    .edc-connection:hover .edr-colored-line,
    .edc-connection.edc-selected .edr-colored-line {
      stroke-width: 3.5;
    }

    .edc-readonly .edr-route-port {
      pointer-events: none;
      cursor: default;
    }

  `;

  document.head.appendChild(style);

}


/* =========================================
   UTILIDADES
========================================= */

function edrColor(color) {

  return /^#[0-9a-f]{6}$/i.test(String(color || ""))
    ? color
    : "#94a3b8";

}

function edrConfig(nodo) {

  const config = edJson(
    nodo.configuracion_json,
    {}
  );

  if (
    !config ||
    typeof config !== "object" ||
    Array.isArray(config)
  ) {

    throw new Error(
      "La configuración del nodo no es válida."
    );

  }

  return config;

}

function edrRutasPredeterminadas() {

  return [

    {
      id: "ruta_si",
      nombre: "Sí",
      color: "#16a34a",
      regla: ""
    },

    {
      id: "ruta_no",
      nombre: "No",
      color: "#dc2626",
      regla: ""
    }

  ];

}

function edrRutas(nodo) {

  if (!nodo || nodo.tipo !== "condition") {
    return [];
  }

  try {

    const config = edrConfig(nodo);

    return Array.isArray(config.rutas)
      ? config.rutas
      : edrRutasPredeterminadas();

  } catch (error) {

    return [];

  }

}

function edrGuardarRutas(nodo, rutas) {

  nodo.configuracion_json = {

    ...edrConfig(nodo),

    rutas: rutas

  };

}

function edrRuta(nodo, puerto) {

  return edrRutas(nodo).find(
    r => r.id === puerto
  );

}

function edrPuertoConexion(conexion) {

  return conexion.puerto_origen || "salida";

}

function edrConexionesRuta(idNodo, puerto) {

  return ED.conexiones.filter(c =>

    c.nodo_origen === idNodo &&

    edrPuertoConexion(c) === puerto

  );

}

function edrConexionesAntiguas(nodo) {

  const ids = new Set(

    edrRutas(nodo).map(r => r.id)

  );

  return ED.conexiones.filter(c =>

    c.nodo_origen === nodo.id_nodo &&

    !ids.has(edrPuertoConexion(c))

  );

}

function edrElementoNodo(id) {

  return Array.from(

    document.querySelectorAll("#edNodes .ed-node")

  ).find(e => e.dataset.node === id);

}

function edrAltura(nodo) {

  const elemento = edrElementoNodo(
    nodo.id_nodo
  );

  if (elemento?.offsetHeight) {

    return elemento.offsetHeight;

  }

  if (nodo.tipo !== "condition") {

    return ED_NODE_HEIGHT;

  }

  return 150 +

    edrRutas(nodo).length * 41 +

    (edrConexionesAntiguas(nodo).length ? 41 : 0);

}

function edrCentroElemento(elemento) {

  const canvas = document.getElementById(
    "edCanvas"
  );

  if (!elemento || !canvas) return null;

  const a = elemento.getBoundingClientRect();

  const b = canvas.getBoundingClientRect();

  return {

    x: (a.left + a.width / 2 - b.left) / ED.zoom,

    y: (a.top + a.height / 2 - b.top) / ED.zoom

  };

}


/* =========================================
   DIMENSIONES DINÁMICAS
========================================= */

function edrDimensiones() {

  return {

    ancho: Math.max(

      1000,

      ...ED.nodos.map(n =>

        n.posicion_x + ED_NODE_WIDTH + 200

      )

    ),

    alto: Math.max(

      800,

      ...ED.nodos.map(n =>

        n.posicion_y + edrAltura(n) + 200

      )

    )

  };

}

function edrSalida(nodo, puerto = "salida") {

  const elemento = edrElementoNodo(
    nodo.id_nodo
  );

  if (elemento) {

    let salida;

    if (nodo.tipo === "condition") {

      salida = Array.from(

        elemento.querySelectorAll(".edr-route-port")

      ).find(e => e.dataset.port === puerto);

      if (!salida) {

        salida = elemento.querySelector(

          '[data-port="__legacy__"]'

        );

      }

    } else {

      salida = elemento.querySelector(".ed-port-out");

    }

    const punto = edrCentroElemento(salida);

    if (punto) return punto;

  }

  return {

    x: nodo.posicion_x + ED_NODE_WIDTH,

    y: nodo.posicion_y + edrAltura(nodo) / 2

  };

}

function edrEntrada(nodo) {

  const elemento = edrElementoNodo(
    nodo.id_nodo
  );

  const punto = edrCentroElemento(

    elemento?.querySelector(".ed-port-in")

  );

  return punto || {

    x: nodo.posicion_x,

    y: nodo.posicion_y + edrAltura(nodo) / 2

  };

}


/* =========================================
   EDITAR RUTAS
========================================= */

function edrCerrarDialogo() {

  const dialog = document.getElementById(
    "edrRouteDialog"
  );

  if (!dialog) return;

  if (dialog.open) dialog.close();

  dialog.remove();

}

function edrEditarRuta(idNodo, idRuta = "") {

  if (!edPuedeEditar()) return;

  const nodo = edNodo(idNodo);

  if (!nodo || nodo.tipo !== "condition") return;

  let rutas;

  try {

    edrConfig(nodo);

    rutas = edrRutas(nodo);

  } catch (error) {

    logNotify(error.message, "error");

    return;

  }

  const existente = rutas.find(
    r => r.id === idRuta
  );

  if (idRuta && !existente) return;

  if (!existente && rutas.length >= 20) {

    logNotify("Máximo de 20 rutas por condición.", "error");

    return;

  }

  const ruta = existente || {

    id: edId("RUT"),

    nombre: "Ruta " + (rutas.length + 1),

    color: EDR.colores[
      rutas.length % EDR.colores.length
    ],

    regla: ""

  };

  edrCerrarDialogo();

  const dialog = document.createElement("dialog");

  dialog.id = "edrRouteDialog";

  dialog.className = "log-dialog edr-route-dialog";

  dialog.innerHTML = `

    <div class="log-dialog-header">

      <h2>

        ${existente ? "Editar ruta" : "Agregar ruta"}

      </h2>

      <button

        type="button"

        class="log-close"

        id="edrClose"

      >×</button>

    </div>

    <form id="edrRouteForm">

      <div class="log-form-body">

        <label class="ed-field">

          <span>Nombre de la ruta</span>

          <input

            id="edrName"

            class="log-input"

            maxlength="80"

            required

            value="${edEscape(ruta.nombre)}"

          >

        </label>

        <label class="ed-field">

          <span>Color de la salida</span>

          <input

            type="color"

            id="edrColor"

            class="edr-color-input"

            value="${edrColor(ruta.color)}"

          >

        </label>

        <label class="ed-field">

          <span>Regla o condición</span>

          <textarea

            id="edrRule"

            class="log-input"

            rows="5"

            maxlength="5000"

            placeholder="Ej. El contacto tiene la etiqueta REGISTRADO."

          >${edEscape(ruta.regla || "")}</textarea>

        </label>

        <p class="ed-section-hint">

          Describe cuándo debe seguirse esta ruta.

        </p>

        <button

          type="submit"

          class="log-btn log-btn-primary"

        >

          Guardar ruta

        </button>

      </div>

    </form>

  `;

  document.body.appendChild(dialog);

  dialog.querySelector("#edrClose")

    .addEventListener("click", edrCerrarDialogo);

  dialog.addEventListener("cancel", evento => {

    evento.preventDefault();

    edrCerrarDialogo();

  });

  dialog.querySelector("#edrRouteForm")

    .addEventListener("submit", evento => {

      evento.preventDefault();

      if (!edPuedeEditar()) return;

      const actual = edNodo(idNodo);

      if (!actual) return;

      const nombre = dialog.querySelector(

        "#edrName"

      ).value.trim();

      if (!nombre) return;

      const nuevas = edrRutas(actual).map(

        r => ({ ...r })

      );

      if (nuevas.some(r =>

        r.id !== ruta.id &&

        String(r.nombre).toLowerCase() ===

          nombre.toLowerCase()

      )) {

        logNotify(

          "Ya existe una ruta con ese nombre.",

          "error"

        );

        return;

      }

      const actualizada = {

        ...ruta,

        nombre,

        color: edrColor(

          dialog.querySelector("#edrColor").value

        ),

        regla: dialog.querySelector(

          "#edrRule"

        ).value.trim()

      };

      const indice = nuevas.findIndex(

        r => r.id === ruta.id

      );

      if (indice >= 0) {

        nuevas[indice] = actualizada;

      } else {

        nuevas.push(actualizada);

      }

      try {

        edrGuardarRutas(actual, nuevas);

      } catch (error) {

        logNotify(error.message, "error");

        return;

      }

      edrConexionesRuta(idNodo, ruta.id)

        .forEach(c => {

          c.etiqueta = actualizada.nombre;

          c.condicion_json = {

            ...edJson(c.condicion_json, {}),

            regla: actualizada.regla

          };

        });

      ED.seleccionado = idNodo;

      edrCerrarDialogo();

      edMarcarCambio();

      edRenderCanvas();

      edRenderInspector();

    });

  dialog.showModal();

}


/* =========================================
   ELIMINAR RUTA
========================================= */

function edrEliminarRuta(idNodo, idRuta) {

  if (!edPuedeEditar()) return;

  const nodo = edNodo(idNodo);

  if (!nodo) return;

  const rutas = edrRutas(nodo);

  if (rutas.length <= 1) {

    logNotify(

      "La condición debe conservar al menos una ruta.",

      "error"

    );

    return;

  }

  const ruta = rutas.find(r => r.id === idRuta);

  if (!ruta) return;

  const conexiones = edrConexionesRuta(

    idNodo,

    idRuta

  );

  if (!window.confirm(

    '¿Eliminar la ruta "' + ruta.nombre + '"?' +

    (conexiones.length

      ? "\nTambién se eliminarán sus conexiones."

      : "")

  )) return;

  edrGuardarRutas(

    nodo,

    rutas.filter(r => r.id !== idRuta)

  );

  ED.conexiones = ED.conexiones.filter(c =>

    !(

      c.nodo_origen === idNodo &&

      edrPuertoConexion(c) === idRuta

    )

  );

  EDC.seleccionada = "";

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   ASIGNAR CONEXIONES ANTIGUAS
========================================= */

function edrAsignarConexion(idConexion, puerto) {

  if (!edPuedeEditar() || !puerto) return;

  const conexion = ED.conexiones.find(

    c => c.id_conexion === idConexion

  );

  if (!conexion) return;

  const nodo = edNodo(conexion.nodo_origen);

  const ruta = edrRuta(nodo, puerto);

  if (!ruta) return;

  if (ED.conexiones.some(c =>

    c.id_conexion !== idConexion &&

    c.nodo_origen === conexion.nodo_origen &&

    edrPuertoConexion(c) === puerto

  )) {

    logNotify(

      "Esta ruta ya tiene una conexión.",

      "error"

    );

    edRenderInspector();

    return;

  }

  edrGuardarRutas(nodo, edrRutas(nodo));

  conexion.puerto_origen = ruta.id;

  conexion.etiqueta = ruta.nombre;

  conexion.condicion_json = {

    ...edJson(conexion.condicion_json, {}),

    regla: ruta.regla || ""

  };

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   RENDERIZAR RUTAS DENTRO DEL NODO
========================================= */

function edrActivarNodos() {

  document.querySelectorAll("#edNodes .ed-node")

    .forEach(elemento => {

      const nodo = edNodo(elemento.dataset.node);

      if (!nodo || nodo.tipo !== "condition") return;

      elemento.classList.add("edr-condition");

      elemento.querySelector(".ed-port-out")?.remove();

      elemento.querySelector(".edr-routes")?.remove();

      const rutas = edrRutas(nodo);

      const antiguas = edrConexionesAntiguas(nodo);

      const bloque = document.createElement("div");

      bloque.className = "edr-routes";

      bloque.innerHTML = `

        ${rutas.map(ruta => `

          <div

            class="edr-route"

            style="--route-color:${edrColor(ruta.color)}"

          >

            <span

              class="edr-route-name"

              title="${edEscape(ruta.nombre)}"

            >

              ${edEscape(ruta.nombre)}

            </span>

            ${!ED.readonly ? `

              <button

                type="button"

                class="edr-route-action"

                data-edit-route="${edEscape(ruta.id)}"

                title="Editar ruta"

              >✎</button>

              <button

                type="button"

                class="edr-route-action edr-route-remove"

                data-remove-route="${edEscape(ruta.id)}"

                title="Eliminar ruta"

              >×</button>

            ` : ""}

            <div

              class="edr-route-port"

              data-port="${edEscape(ruta.id)}"

              title="Conectar: ${edEscape(ruta.nombre)}"

            ></div>

          </div>

        `).join("")}

        ${antiguas.length ? `

          <div

            class="edr-route edr-legacy"

            style="--route-color:#94a3b8"

          >

            <span class="edr-route-name">

              Sin asignar (${antiguas.length})

            </span>

            <div

              class="edr-route-port"

              data-port="__legacy__"

              style="cursor:default"

              title="Asigna estas conexiones desde el inspector"

            ></div>

          </div>

        ` : ""}

        ${!ED.readonly ? `

          <button

            type="button"

            class="edr-add-route"

            data-add-route

          >

            + Agregar ruta

          </button>

        ` : ""}

      `;

      elemento.appendChild(bloque);

      bloque.addEventListener("pointerdown", evento => {

        if (

          evento.target.closest(

            "button, .edr-route-port"

          )

        ) {

          evento.stopPropagation();

        }

      });

      bloque.addEventListener("click", evento => {

        const boton = evento.target.closest("button");

        if (!boton) return;

        evento.stopPropagation();

        if (boton.hasAttribute("data-add-route")) {

          edrEditarRuta(nodo.id_nodo);

        } else if (boton.dataset.editRoute) {

          edrEditarRuta(

            nodo.id_nodo,

            boton.dataset.editRoute

          );

        } else if (boton.dataset.removeRoute) {

          edrEliminarRuta(

            nodo.id_nodo,

            boton.dataset.removeRoute

          );

        }

      });

      bloque.querySelectorAll(".edr-route-port")

        .forEach(puerto => {

          puerto.addEventListener("click", evento => {

            evento.stopPropagation();

          });

          puerto.addEventListener("pointerdown", evento => {

            evento.stopPropagation();

            if (

              !edPuedeEditar() ||

              puerto.dataset.port === "__legacy__"

            ) return;

            edrIniciarArrastre(

              evento,

              nodo.id_nodo,

              puerto.dataset.port

            );

          });

        });

    });

}


/* =========================================
   CONEXIONES POR PUERTO
========================================= */

function edrCrearConexion(

  origen,

  destino,

  puerto = "salida"

) {

  if (!edPuedeEditar()) return false;

  const nodo = edNodo(origen);

  if (!nodo || !edNodo(destino)) return false;

  if (origen === destino) return false;

  if (ED.conexiones.length >= 300) {

    logNotify("Límite de conexiones alcanzado.", "error");

    return false;

  }

  const ruta = edrRuta(nodo, puerto);

  if (nodo.tipo === "condition" && !ruta) {

    logNotify("Selecciona una ruta válida.", "error");

    return false;

  }

  const existe = ED.conexiones.some(c =>

    c.nodo_origen === origen &&

    edrPuertoConexion(c) === puerto &&

    (

      nodo.tipo === "condition" ||

      c.nodo_destino === destino

    )

  );

  if (existe) {

    logNotify(

      ruta

        ? "Esta ruta ya tiene un destino. Elimina su conexión primero."

        : "Esta conexión ya existe.",

      "error"

    );

    return false;

  }

  if (ruta) {

    edrGuardarRutas(nodo, edrRutas(nodo));

  }

  ED.conexiones.push({

    id_conexion: edId("CON"),

    id_automatizacion: ED.id,

    nodo_origen: origen,

    nodo_destino: destino,

    puerto_origen: puerto,

    puerto_destino: "entrada",

    etiqueta: ruta?.nombre || "",

    condicion_json: ruta

      ? { regla: ruta.regla || "" }

      : {}

  });

  ED.conectando = "";

  EDC.seleccionada = "";

  edMarcarCambio();

  edActualizarConexionUI();

  edRenderCanvas();

  edRenderInspector();

  return true;

}


/* =========================================
   ARRASTRAR DESDE UNA RUTA
========================================= */

function edrIniciarArrastre(evento, id, puerto) {

  if (!edPuedeEditar() || evento.button !== 0) return;

  const nodo = edNodo(id);

  if (!nodo) return;

  if (

    nodo.tipo === "condition" &&

    edrConexionesRuta(id, puerto).length

  ) {

    logNotify(

      "Esta ruta ya está conectada. Elimina la línea para cambiar su destino.",

      "error"

    );

    return;

  }

  edrArrastreOriginal(evento, id);

  if (!EDC.arrastre) return;

  EDR.puerto = puerto;

  EDC.arrastre.puerto = puerto;

  edRenderConexiones();

}

function edrFinalizarArrastre(evento) {

  const arrastre = EDC.arrastre;

  if (

    !arrastre ||

    arrastre.pointerId !== evento.pointerId

  ) return;

  evento.preventDefault();

  evento.stopPropagation();

  const origen = EDC.origen;

  const puerto = arrastre.puerto || "salida";

  const destino = edcDestino(evento);

  const idDestino = destino?.dataset.node || "";

  const punto = edcCoordenadas(evento);

  const elemento = document.elementFromPoint(

    evento.clientX,

    evento.clientY

  );

  const canvas = document.getElementById("edCanvas");

  const dentro = !!canvas &&

    !!elemento && canvas.contains(elemento);

  const movido = arrastre.movido;

  edcCancelarArrastre();

  EDR.puerto = "";

  if (!movido || !edPuedeEditar()) {

    edRenderCanvas();

    return;

  }

  if (idDestino) {

    if (idDestino !== origen) {

      edrCrearConexion(

        origen,

        idDestino,

        puerto

      );

    }

    edRenderCanvas();

    return;

  }

  if (dentro) {

    edrAbrirMenu(

      evento.clientX,

      evento.clientY,

      punto,

      origen,

      puerto

    );

  }

  edRenderCanvas();

}


/* =========================================
   MENÚ CONTEXTUAL POR RUTA
========================================= */

function edrAbrirMenu(

  clientX,

  clientY,

  punto,

  origen = "",

  puerto = "salida"

) {

  edrMenuOriginal(

    clientX,

    clientY,

    punto,

    origen

  );

  const menu = EDC.menu;

  if (!menu) return;

  EDR.puertoMenu = puerto;

  const ruta = edrRuta(edNodo(origen), puerto);

  if (ruta) {

    const titulo = menu.querySelector(

      ".edc-menu-title"

    );

    if (titulo) {

      titulo.textContent =

        "Conectar " + ruta.nombre + " con...";

    }

  }

  /*
   * Interceptar la selección antes del manejador
   * original para conservar el puerto elegido.
   */

  menu.addEventListener("click", evento => {

    const boton = evento.target.closest("[data-type]");

    if (!boton) return;

    evento.preventDefault();

    evento.stopImmediatePropagation();

    const tipo = boton.dataset.type;

    edcCerrarMenu();

    edrCrearNodoEnPosicion(

      tipo,

      punto,

      origen,

      puerto

    );

  }, true);

}

function edrCrearNodoEnPosicion(

  tipo,

  punto,

  origen = "",

  puerto = "salida"

) {

  if (!edPuedeEditar() || !ED_TIPOS[tipo]) return;

  if (origen && !edNodo(origen)) return;

  if (origen && ED.conexiones.length >= 300) {

    logNotify("Límite de conexiones alcanzado.", "error");

    return;

  }

  const anterior = EDC.suspendido;

  const cantidad = ED.nodos.length;

  EDC.suspendido = true;

  try {

    edcAgregarOriginal(tipo);

    if (ED.nodos.length === cantidad) return;

    const nodo = edNodo(ED.seleccionado);

    if (!nodo) return;

    nodo.posicion_x = Math.max(

      20,

      Math.round(punto.x)

    );

    nodo.posicion_y = Math.max(

      45,

      Math.round(punto.y - ED_NODE_HEIGHT / 2)

    );

    if (tipo === "condition") {

      edrGuardarRutas(

        nodo,

        edrRutasPredeterminadas()

      );

    }

    if (origen) {

      edrCrearConexion(

        origen,

        nodo.id_nodo,

        puerto

      );

    }

  } finally {

    EDC.suspendido = anterior;

    edMarcarCambio();

    edRenderCanvas();

    edRenderInspector();

  }

}


/* =========================================
   DIBUJAR LÍNEAS POR RUTA
========================================= */

function edrRenderConexiones() {

  const svg = document.getElementById("edConnections");

  if (!svg) return;

  const { ancho, alto } = edDimensiones();

  svg.setAttribute("width", ancho);

  svg.setAttribute("height", alto);

  svg.setAttribute(

    "viewBox",

    `0 0 ${ancho} ${alto}`

  );

  const marcadores = new Set(["#94a3b8"]);

  ED.conexiones.forEach(c => {

    const ruta = edrRuta(

      edNodo(c.nodo_origen),

      edrPuertoConexion(c)

    );

    if (ruta) {

      marcadores.add(edrColor(ruta.color));

    }

  });

  svg.innerHTML = `

    <defs>

      ${Array.from(marcadores).map(color => `

        <marker

          id="edrArrow${color.slice(1)}"

          markerWidth="7"

          markerHeight="7"

          refX="6"

          refY="3.5"

          orient="auto"

        >

          <path

            d="M0 0 L7 3.5 L0 7 Z"

            fill="${color}"

          />

        </marker>

      `).join("")}

    </defs>

    ${ED.conexiones.map(c => {

      const origen = edNodo(c.nodo_origen);

      const destino = edNodo(c.nodo_destino);

      if (!origen || !destino) return "";

      const puerto = edrPuertoConexion(c);

      const ruta = edrRuta(origen, puerto);

      const color = edrColor(ruta?.color);

      const a = edrSalida(origen, puerto);

      const b = edrEntrada(destino);

      const curva = edcCurva(a, b);

      const mx = (a.x + b.x) / 2;

      const my = (a.y + b.y) / 2;

      const activa =

        EDC.seleccionada === c.id_conexion;

      const etiqueta = ruta?.nombre ||

        c.etiqueta ||

        (origen.tipo === "condition"

          ? "Sin asignar"

          : "");

      return `

        <g class="edc-connection ${

          activa ? "edc-selected" : ""

        }">

          <path

            class="edr-colored-line"

            d="${curva}"

            stroke="${color}"

            marker-end="url(#edrArrow${color.slice(1)})"

          />

          <path

            class="edc-line-hit"

            d="${curva}"

            data-connection="${edEscape(c.id_conexion)}"

          />

          ${etiqueta ? `

            <text

              x="${mx}"

              y="${my - 18}"

              text-anchor="middle"

              font-size="11"

              font-weight="600"

              fill="${color}"

              pointer-events="none"

            >

              ${edEscape(edTextoCorto(etiqueta, 30))}

            </text>

          ` : ""}

          ${activa && !ED.readonly ? `

            <g

              class="edc-delete-line"

              data-delete="${edEscape(c.id_conexion)}"

              transform="translate(${mx},${my})"

              role="button"

              tabindex="0"

              aria-label="Eliminar conexión"

            >

              <title>Eliminar conexión</title>

              <circle r="12"/>

              <path

                d="M-4 -4 L4 4 M4 -4 L-4 4"

                stroke="#dc2626"

                stroke-width="2"

                stroke-linecap="round"

              />

            </g>

          ` : ""}

        </g>

      `;

    }).join("")}

    ${EDC.arrastre && edNodo(EDC.origen) ? (() => {

      const nodo = edNodo(EDC.origen);

      const puerto = EDC.arrastre.puerto || "salida";

      const ruta = edrRuta(nodo, puerto);

      return `

        <path

          class="edc-preview"

          style="stroke:${edrColor(ruta?.color || "#5478b5")}"

          d="${edcCurva(

            edrSalida(nodo, puerto),

            EDC.arrastre

          )}"

        />

      `;

    })() : ""}

  `;

  svg.querySelectorAll("[data-connection]")

    .forEach(elemento => {

      elemento.addEventListener("click", evento => {

        evento.stopPropagation();

        EDC.seleccionada = elemento.dataset.connection;

        ED.seleccionado = "";

        svg.querySelectorAll(".edc-connection")

          .forEach(grupo => {

            grupo.classList.toggle(

              "edc-selected",

              grupo.contains(elemento)

            );

          });

        edRenderCanvas();

        edRenderInspector();

      });

    });

  svg.querySelectorAll("[data-delete]")

    .forEach(elemento => {

      const eliminar = evento => {

        evento.preventDefault();

        evento.stopPropagation();

        edcEliminarConexion(elemento.dataset.delete);

      };

      elemento.addEventListener("click", eliminar);

      elemento.addEventListener("keydown", evento => {

        if (

          evento.key === "Enter" ||

          evento.key === " "

        ) eliminar(evento);

      });

    });

}


/* =========================================
   INSPECTOR DE CONDICIONES
========================================= */

function edrRenderInspector() {

  edrInspectorOriginal();

  const nodo = edNodo(ED.seleccionado);

  if (!nodo || nodo.tipo !== "condition") return;

  const cuerpo = document.querySelector(

    "#edInspector .ed-inspector-body"

  );

  if (!cuerpo) return;

  const rutas = edrRutas(nodo);

  const antiguas = edrConexionesAntiguas(nodo);

  const seccion = document.createElement("section");

  seccion.className = "ed-inspector-section";

  seccion.innerHTML = `

    <h4>Rutas de la condición</h4>

    <p class="ed-section-hint">

      Cada ruta tiene su propia regla y conexión.

    </p>

    ${rutas.map(ruta => {

      const conexiones = edrConexionesRuta(

        nodo.id_nodo,

        ruta.id

      );

      return `

        <div

          class="edr-inspector-route"

          style="--route-color:${edrColor(ruta.color)}"

        >

          <strong>${edEscape(ruta.nombre)}</strong>

          <div class="edr-route-rule">

            ${edEscape(ruta.regla || "Sin regla definida")}

          </div>

          <p class="ed-section-hint">

            ${conexiones.length

              ? conexiones.map(c =>

                  edEscape(

                    edNodo(c.nodo_destino)?.titulo ||

                    "Nodo no disponible"

                  )

                ).join(", ")

              : "Sin conexión"}

          </p>

          ${!ED.readonly ? `

            <div class="edr-inspector-actions">

              <button

                class="log-action"

                data-edit-route="${edEscape(ruta.id)}"

              >Editar</button>

              <button

                class="log-action"

                data-remove-route="${edEscape(ruta.id)}"

              >Eliminar</button>

            </div>

          ` : ""}

        </div>

      `;

    }).join("")}

    ${!ED.readonly ? `

      <button

        class="log-btn log-btn-secondary"

        data-add-route

      >

        + Agregar ruta

      </button>

    ` : ""}

    ${antiguas.length ? `

      <h4>Conexiones sin asignar</h4>

      <p class="ed-section-hint">

        Asocia las conexiones existentes a una ruta.

      </p>

      ${antiguas.map(c => `

        <label class="ed-field">

          <span>

            ${edEscape(

              edNodo(c.nodo_destino)?.titulo ||

              "Nodo no disponible"

            )}

          </span>

          <select

            class="log-input"

            data-assign="${edEscape(c.id_conexion)}"

            ${ED.readonly ? "disabled" : ""}

          >

            <option value="">Seleccionar ruta</option>

            ${rutas.map(r => `

              <option value="${edEscape(r.id)}">

                ${edEscape(r.nombre)}

              </option>

            `).join("")}

          </select>

        </label>

      `).join("")}

    ` : ""}

  `;

  const primera = cuerpo.querySelector(

    ".ed-inspector-section"

  );

  if (primera) {

    primera.after(seccion);

  } else {

    cuerpo.prepend(seccion);

  }

  seccion.addEventListener("click", evento => {

    const boton = evento.target.closest("button");

    if (!boton) return;

    if (boton.hasAttribute("data-add-route")) {

      edrEditarRuta(nodo.id_nodo);

    } else if (boton.dataset.editRoute) {

      edrEditarRuta(

        nodo.id_nodo,

        boton.dataset.editRoute

      );

    } else if (boton.dataset.removeRoute) {

      edrEliminarRuta(

        nodo.id_nodo,

        boton.dataset.removeRoute

      );

    }

  });

  seccion.querySelectorAll("[data-assign]")

    .forEach(select => {

      select.addEventListener("change", () => {

        edrAsignarConexion(

          select.dataset.assign,

          select.value

        );

      });

    });

  /*
   * Evitar conexiones genéricas en condiciones.
   * Las conexiones deben salir de una ruta concreta.
   */

  cuerpo.querySelectorAll(

    ".ed-inspector-actions button"

  ).forEach(boton => {

    if (

      boton.getAttribute("onclick")

        ?.includes("edIniciarConexion")

    ) {

      boton.remove();

    }

  });

}


/* =========================================
   ORGANIZACIÓN CON ALTURAS DINÁMICAS
========================================= */

function edrOrganizarNodos() {

  if (!edPuedeEditar() || !ED.nodos.length) return;

  const niveles = new Map();

  const entrantes = new Set(

    ED.conexiones.map(c => c.nodo_destino)

  );

  function recorrer(idInicial) {

    const cola = [{ id: idInicial, nivel: 0 }];

    while (cola.length) {

      const { id, nivel } = cola.shift();

      if (niveles.has(id)) continue;

      niveles.set(id, nivel);

      ED.conexiones

        .filter(c => c.nodo_origen === id)

        .forEach(c => {

          cola.push({

            id: c.nodo_destino,

            nivel: nivel + 1

          });

        });

    }

  }

  ED.nodos

    .filter(n => !entrantes.has(n.id_nodo))

    .forEach(n => recorrer(n.id_nodo));

  ED.nodos.forEach(n => {

    if (!niveles.has(n.id_nodo)) {

      recorrer(n.id_nodo);

    }

  });

  const alturas = new Map(

    ED.nodos.map(n => [

      n.id_nodo,

      edrAltura(n)

    ])

  );

  const filas = new Map();

  ED.nodos.forEach(n => {

    const nivel = niveles.get(n.id_nodo) || 0;

    const y = filas.get(nivel) || 100;

    n.posicion_x = 60 +

      nivel * (ED_NODE_WIDTH + 150);

    n.posicion_y = y;

    filas.set(

      nivel,

      y + alturas.get(n.id_nodo) + 85

    );

  });

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   VALIDACIONES ADICIONALES
========================================= */

function edrValidarDiagrama() {

  edrValidarOriginal();

  ED.nodos

    .filter(n => n.tipo === "condition")

    .forEach(nodo => {

      const config = edrConfig(nodo);

      if (

        config.rutas !== undefined &&

        !Array.isArray(config.rutas)

      ) {

        throw new Error(

          "Rutas inválidas: " + nodo.titulo

        );

      }

      const rutas = edrRutas(nodo);

      const ids = new Set();

      const nombres = new Set();

      if (!rutas.length || rutas.length > 20) {

        throw new Error(

          "Cantidad de rutas inválida: " + nodo.titulo

        );

      }

      rutas.forEach(ruta => {

        const nombre = String(

          ruta?.nombre || ""

        ).trim().toLowerCase();

        if (

          !ruta ||

          !/^[A-Za-z0-9_-]{1,100}$/.test(

            ruta.id || ""

          ) ||

          ruta.id === "__legacy__" ||

          ruta.id === "salida" ||

          !nombre ||

          ids.has(ruta.id) ||

          nombres.has(nombre)

        ) {

          throw new Error(

            "Ruta inválida o repetida: " + nodo.titulo

          );

        }

        ids.add(ruta.id);

        nombres.add(nombre);

        if (

          edrConexionesRuta(

            nodo.id_nodo,

            ruta.id

          ).length > 1

        ) {

          throw new Error(

            "La ruta " + ruta.nombre +

            " tiene más de un destino."

          );

        }

      });

    });

}


/* =========================================
   INTEGRACIÓN CON MÓDULOS EXISTENTES
========================================= */

const edrCanvasOriginal = edRenderCanvas;

const edrInspectorOriginal = edRenderInspector;

const edrArrastreOriginal = edcIniciarArrastre;

const edrMenuOriginal = edcAbrirMenuCrear;

const edrCerrarMenuOriginal = edcCerrarMenu;

const edrValidarOriginal = edValidarDiagrama;

const edrResetOriginal = resetLogicEditor;

const edrConexionInspectorOriginal = edIniciarConexion;


edDimensiones = edrDimensiones;

edRenderConexiones = edrRenderConexiones;

edOrganizarNodos = edrOrganizarNodos;

edValidarDiagrama = edrValidarDiagrama;

edcCrearConexion = edrCrearConexion;

edcFinalizar = edrFinalizarArrastre;

edcAbrirMenuCrear = edrAbrirMenu;

edcCrearNodoEnPosicion = edrCrearNodoEnPosicion;

edRenderInspector = edrRenderInspector;


edcCerrarMenu = function () {

  edrCerrarMenuOriginal();

  EDR.puertoMenu = "";

};


edRenderCanvas = function () {

  edrCanvasOriginal();

  edrActivarNodos();

  edAplicarZoom();

  edRenderConexiones();

};


edIniciarConexion = function (id) {

  const nodo = edNodo(id);

  if (nodo?.tipo === "condition") {

    logNotify(

      "Arrastra desde el círculo de la ruta que deseas conectar.",

      "error"

    );

    return;

  }

  edrConexionInspectorOriginal(id);

};


resetLogicEditor = function () {

  edrCerrarDialogo();

  EDR.puerto = "";

  EDR.puertoMenu = "";

  edrResetOriginal();

};


edrInstalarEstilos();


/* =========================================
   FIN DE EDITOR-CONDITIONS.JS
   AUTOMATION HUB V1.3
========================================= */
