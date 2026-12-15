
/**
 * AUTOMATION HUB
 * EDITOR CONNECTIONS V1.0
 * Etapa 3F.9
 */

const EDC = {
  origen: "",
  seleccionada: "",
  pointerId: null,
  captura: null,
  x: 0,
  y: 0,
  movido: false
};

/* =========================================
   ESTILOS DEL COMPONENTE
========================================= */

function edcInstalarEstilos() {

  if (document.getElementById("edcStyles")) return;

  const style = document.createElement("style");

  style.id = "edcStyles";

  style.textContent = `

    .ed-node-port {
      width: 15px;
      height: 15px;
      left: calc(50% - 7.5px);
      pointer-events: auto;
      z-index: 6;
      transition: background-color .15s;
    }

    .ed-port-in {
      top: -8px;
    }

    .ed-port-out {
      bottom: -8px;
      cursor: crosshair;
      touch-action: none;
    }

    .ed-port-out:hover {
      background: var(--node-color);
      box-shadow: 0 0 0 5px #5478b526;
    }

    .ed-node.edc-target .ed-port-in {
      background: #22c55e;
      border-color: #16a34a;
      box-shadow: 0 0 0 6px #22c55e26;
    }

    .ed-node.edc-target {
      outline: 2px solid #22c55e;
      outline-offset: 3px;
    }

    .ed-connections {
      pointer-events: none;
    }

    .ed-nodes {
      pointer-events: none;
    }

    .ed-node,
    .ed-empty-canvas {
      pointer-events: auto;
    }

    .edc-line-hit {
      fill: none;
      stroke: transparent;
      stroke-width: 18;
      pointer-events: stroke;
      cursor: pointer;
    }

    .edc-line {
      fill: none;
      stroke: #94a3b8;
      stroke-width: 2;
      pointer-events: none;
    }

    .edc-connection:hover .edc-line,
    .edc-connection.edc-selected .edc-line {
      stroke: #5478b5;
      stroke-width: 3;
    }

    .edc-preview {
      fill: none;
      stroke: #5478b5;
      stroke-width: 2.5;
      stroke-dasharray: 7 4;
      pointer-events: none;
    }

    .edc-delete-connection {
      cursor: pointer;
      pointer-events: all;
    }

    .edc-delete-connection circle {
      fill: white;
      stroke: #fecaca;
      stroke-width: 1.5;
    }

    .edc-delete-connection:hover circle {
      fill: #fee2e2;
      stroke: #ef4444;
    }

    .edc-node-menu {
      position: absolute;
      top: 7px;
      right: 7px;
      width: 25px;
      height: 24px;
      padding: 0;
      display: grid;
      place-items: center;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      color: #475569;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      z-index: 7;
    }

    .ed-node-header {
      padding-right: 25px;
    }

    .edc-node-menu:hover {
      background: #e2e8f0;
    }

    .edc-menu {
      position: fixed;
      min-width: 180px;
      padding: 5px;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      background: white;
      box-shadow: 0 8px 25px #0f172a26;
      z-index: 1000;
    }

    .edc-menu button {
      display: block;
      width: 100%;
      padding: 10px 12px;
      border: 0;
      background: white;
      text-align: left;
      font-size: 12px;
      color: #172033;
    }

    .edc-menu button:hover {
      background: #f1f5f9;
    }

    .edc-menu button.edc-danger {
      color: #b91c1c;
    }

    .edc-menu button.edc-danger:hover {
      background: #fef2f2;
    }

  `;

  document.head.appendChild(style);

}


/* =========================================
   COORDENADAS DEL LIENZO
========================================= */

function edcCoordenadas(evento) {

  const canvas = document.getElementById("edCanvas");

  if (!canvas) return { x: 0, y: 0 };

  const rect = canvas.getBoundingClientRect();

  return {

    x: (evento.clientX - rect.left) / ED.zoom,

    y: (evento.clientY - rect.top) / ED.zoom

  };

}

function edcSalida(nodo) {

  return {

    x: nodo.posicion_x + ED_NODE_WIDTH / 2,

    y: nodo.posicion_y + ED_NODE_HEIGHT

  };

}

function edcEntrada(nodo) {

  return {

    x: nodo.posicion_x + ED_NODE_WIDTH / 2,

    y: nodo.posicion_y

  };

}

function edcCurva(origen, destino) {

  const distancia = Math.max(

    50,

    Math.abs(destino.y - origen.y) / 2

  );

  return `

    M ${origen.x} ${origen.y}

    C ${origen.x} ${origen.y + distancia},

      ${destino.x} ${destino.y - distancia},

      ${destino.x} ${destino.y}

  `;

}


/* =========================================
   ARRASTRAR CONEXIONES
========================================= */

function edcIniciarArrastre(evento, id) {

  if (!edPuedeEditar()) return;

  if (evento.button !== 0) return;

  if (!edNodo(id)) return;

  evento.preventDefault();

  evento.stopPropagation();

  edcCancelar();

  edcCerrarMenu();

  EDC.origen = id;

  EDC.seleccionada = "";

  EDC.pointerId = evento.pointerId;

  EDC.captura = evento.currentTarget;

  EDC.movido = false;

  const punto = edcCoordenadas(evento);

  EDC.x = punto.x;

  EDC.y = punto.y;

  ED.conectando = id;

  ED.seleccionado = id;

  EDC.captura.setPointerCapture(evento.pointerId);

  document.addEventListener(

    "pointermove",

    edcMover,

    true

  );

  document.addEventListener(

    "pointerup",

    edcFinalizar,

    true

  );

  document.addEventListener(

    "pointercancel",

    edcCancelarEvento,

    true

  );

  edActualizarConexionUI();

  edRenderInspector();

  edRenderConexiones();

}

function edcDetectarDestino(evento) {

  const elemento = document.elementFromPoint(

    evento.clientX,

    evento.clientY

  );

  const nodo = elemento?.closest(".ed-node");

  if (!nodo) return null;

  const id = nodo.dataset.node;

  if (!id || id === EDC.origen) return null;

  return nodo;

}

function edcMover(evento) {

  if (!EDC.origen) return;

  if (evento.pointerId !== EDC.pointerId) return;

  if (!edPuedeEditar()) {

    edcCancelar();

    return;

  }

  evento.preventDefault();

  const punto = edcCoordenadas(evento);

  EDC.x = punto.x;

  EDC.y = punto.y;

  EDC.movido = true;

  document.querySelectorAll(".edc-target")

    .forEach(n => n.classList.remove("edc-target"));

  const destino = edcDetectarDestino(evento);

  if (destino) {

    destino.classList.add("edc-target");

  }

  edRenderConexiones();

}

function edcFinalizar(evento) {

  if (!EDC.origen) return;

  if (evento.pointerId !== EDC.pointerId) return;

  evento.preventDefault();

  evento.stopPropagation();

  const origen = EDC.origen;

  const destino = edcDetectarDestino(evento);

  const idDestino = destino?.dataset.node || "";

  const movido = EDC.movido;

  edcLimpiarArrastre();

  if (

    movido &&

    idDestino &&

    idDestino !== origen &&

    edPuedeEditar()

  ) {

    ED.conectando = origen;

    edCompletarConexion(idDestino);

    if (ED.conectando) {

      edCancelarConexion();

    }

  } else {

    edCancelarConexion();

  }

}

function edcCancelarEvento(evento) {

  if (evento.pointerId === EDC.pointerId) {

    edcCancelar();

  }

}

function edcLimpiarArrastre() {

  document.removeEventListener(

    "pointermove",

    edcMover,

    true

  );

  document.removeEventListener(

    "pointerup",

    edcFinalizar,

    true

  );

  document.removeEventListener(

    "pointercancel",

    edcCancelarEvento,

    true

  );

  if (

    EDC.captura &&

    EDC.pointerId !== null &&

    EDC.captura.hasPointerCapture(EDC.pointerId)

  ) {

    EDC.captura.releasePointerCapture(

      EDC.pointerId

    );

  }

  EDC.origen = "";

  EDC.pointerId = null;

  EDC.captura = null;

  EDC.movido = false;

  document.querySelectorAll(".edc-target")

    .forEach(n => n.classList.remove("edc-target"));

}

function edcCancelar() {

  edcLimpiarArrastre();

  ED.conectando = "";

  edActualizarConexionUI();

  edRenderConexiones();

}


/* =========================================
   SELECCIONAR Y ELIMINAR CONEXIONES
========================================= */

function edcSeleccionarConexion(id) {

  if (!edActivo()) return;

  if (!ED.conexiones.some(

    c => c.id_conexion === id

  )) return;

  EDC.seleccionada =

    EDC.seleccionada === id ? "" : id;

  ED.seleccionado = "";

  edRenderCanvas();

  edRenderInspector();

}

function edcEliminarConexion(id) {

  if (!edPuedeEditar()) return;

  EDC.seleccionada = "";

  edEliminarConexion(id);

}


/* =========================================
   RENDERIZADO INTERACTIVO DE CONEXIONES
========================================= */

function edcRenderConexiones() {

  const svg = document.getElementById(

    "edConnections"

  );

  if (!svg) return;

  const { ancho, alto } = edDimensiones();

  svg.setAttribute("width", ancho);

  svg.setAttribute("height", alto);

  svg.setAttribute(

    "viewBox",

    `0 0 ${ancho} ${alto}`

  );

  const conexiones = ED.conexiones.map(c => {

    const origen = edNodo(c.nodo_origen);

    const destino = edNodo(c.nodo_destino);

    if (!origen || !destino) return "";

    const a = edcSalida(origen);

    const b = edcEntrada(destino);

    const curva = edcCurva(a, b);

    const mx = (a.x + b.x) / 2;

    const my = (a.y + b.y) / 2;

    const seleccionada =

      EDC.seleccionada === c.id_conexion;

    return `

      <g

        class="edc-connection ${

          seleccionada ? "edc-selected" : ""

        }"

      >

        <path

          class="edc-line"

          d="${curva}"

          marker-end="url(#edcArrow)"

        />

        <path

          class="edc-line-hit"

          d="${curva}"

          data-connection="${edEscape(c.id_conexion)}"

        />

        ${c.etiqueta ? `

          <text

            x="${mx}"

            y="${my - 17}"

            text-anchor="middle"

            font-size="11"

            fill="#64748b"

            pointer-events="none"

          >

            ${edEscape(edTextoCorto(c.etiqueta, 30))}

          </text>

        ` : ""}

        ${seleccionada && !ED.readonly ? `

          <g

            class="edc-delete-connection"

            data-delete="${edEscape(c.id_conexion)}"

            transform="translate(${mx},${my})"

            role="button"

            tabindex="0"

            aria-label="Eliminar conexión"

          >

            <title>Eliminar conexión</title>

            <circle r="12"/>

            <path

              d="M -4 -4 L 4 4 M 4 -4 L -4 4"

              stroke="#dc2626"

              stroke-width="2"

              stroke-linecap="round"

            />

          </g>

        ` : ""}

      </g>

    `;

  }).join("");

  let preview = "";

  if (EDC.origen) {

    const nodo = edNodo(EDC.origen);

    if (nodo) {

      preview = `

        <path

          class="edc-preview"

          d="${edcCurva(

            edcSalida(nodo),

            { x: EDC.x, y: EDC.y }

          )}"

        />

      `;

    }

  }

  svg.innerHTML = `

    <defs>

      <marker

        id="edcArrow"

        markerWidth="8"

        markerHeight="8"

        refX="7"

        refY="4"

        orient="auto"

      >

        <path

          d="M0,0 L8,4 L0,8 Z"

          fill="#94a3b8"

        />

      </marker>

    </defs>

    ${conexiones}

    ${preview}

  `;

  svg.querySelectorAll("[data-connection]")

    .forEach(elemento => {

      elemento.addEventListener("click", evento => {

        evento.stopPropagation();

        edcSeleccionarConexion(

          elemento.dataset.connection

        );

      });

    });

  svg.querySelectorAll("[data-delete]")

    .forEach(elemento => {

      function eliminar(evento) {

        evento.preventDefault();

        evento.stopPropagation();

        edcEliminarConexion(elemento.dataset.delete);

      }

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
   MENÚ DE ACCIONES DEL NODO
========================================= */

function edcCerrarMenu() {

  document.getElementById("edcNodeMenu")?.remove();

}

function edcAbrirMenu(evento, id) {

  evento.preventDefault();

  evento.stopPropagation();

  if (!edPuedeEditar()) return;

  if (!edNodo(id)) return;

  edcCerrarMenu();

  const rect = evento.currentTarget

    .getBoundingClientRect();

  const menu = document.createElement("div");

  menu.id = "edcNodeMenu";

  menu.className = "edc-menu";

  menu.innerHTML = `

    <button data-action="editar">

      Editar propiedades

    </button>

    <button data-action="conectar">

      Conectar con otro nodo

    </button>

    <button

      data-action="eliminar"

      class="edc-danger"

    >

      Eliminar nodo

    </button>

  `;

  document.body.appendChild(menu);

  menu.style.left = Math.max(

    8,

    Math.min(

      rect.right - menu.offsetWidth,

      window.innerWidth - menu.offsetWidth - 8

    )

  ) + "px";

  menu.style.top = Math.max(

    8,

    Math.min(

      rect.bottom + 5,

      window.innerHeight - menu.offsetHeight - 8

    )

  ) + "px";

  menu.querySelectorAll("button")

    .forEach(boton => {

      boton.addEventListener("click", e => {

        e.stopPropagation();

        const accion = boton.dataset.action;

        edcCerrarMenu();

        if (!edPuedeEditar()) return;

        if (accion === "editar") {

          ED.conectando = "";

          edSeleccionarNodo(id);

          edActualizarConexionUI();

        }

        if (accion === "conectar") {

          ED.seleccionado = id;

          edIniciarConexion(id);

          edRenderInspector();

        }

        if (accion === "eliminar") {

          edEliminarNodo(id);

        }

      });

    });

}


/* =========================================
   ACTIVAR PUERTOS Y MENÚS
========================================= */

function edcActivarNodos() {

  const contenedor = document.getElementById(

    "edNodes"

  );

  if (!contenedor || ED.readonly) return;

  contenedor.querySelectorAll(".ed-node")

    .forEach(elemento => {

      const id = elemento.dataset.node;

      const salida = elemento.querySelector(

        ".ed-port-out"

      );

      const entrada = elemento.querySelector(

        ".ed-port-in"

      );

      if (entrada) {

        entrada.title = "Entrada del nodo";

      }

      if (salida) {

        salida.title =

          "Arrastra para conectar con otro nodo";

        salida.addEventListener(

          "pointerdown",

          evento => edcIniciarArrastre(evento, id)

        );

        salida.addEventListener("click", evento => {

          evento.stopPropagation();

        });

      }

      const boton = document.createElement("button");

      boton.type = "button";

      boton.className = "edc-node-menu";

      boton.textContent = "⋯";

      boton.title = "Acciones del nodo";

      boton.setAttribute(

        "aria-label",

        "Acciones del nodo"

      );

      boton.addEventListener(

        "pointerdown",

        evento => evento.stopPropagation()

      );

      boton.addEventListener(

        "click",

        evento => edcAbrirMenu(evento, id)

      );

      elemento.appendChild(boton);

    });

}


/* =========================================
   ATAJOS DE TECLADO
========================================= */

document.addEventListener("keydown", evento => {

  if (!edActivo()) return;

  if (evento.key === "Escape") {

    edcCerrarMenu();

    if (EDC.origen || ED.conectando) {

      edcCancelar();

      edRenderCanvas();

    } else if (EDC.seleccionada) {

      EDC.seleccionada = "";

      edRenderConexiones();

    }

    return;

  }

  const elemento = evento.target;

  if (

    elemento?.matches?.("input, textarea, select") ||

    elemento?.isContentEditable ||

    elemento?.closest?.("dialog[open]")

  ) return;

  if (

    evento.key === "Delete" &&

    edPuedeEditar()

  ) {

    if (EDC.seleccionada) {

      evento.preventDefault();

      edcEliminarConexion(EDC.seleccionada);

    } else if (ED.seleccionado) {

      evento.preventDefault();

      edEliminarNodo(ED.seleccionado);

    }

  }

});

document.addEventListener("click", evento => {

  if (!evento.target.closest?.(".edc-menu")) {

    edcCerrarMenu();

  }

});


/* =========================================
   INTEGRACIÓN CON EL EDITOR ORIGINAL
========================================= */

const edcRenderCanvasOriginal = edRenderCanvas;

const edcResetOriginal = resetLogicEditor;

const edcRenderOriginal = edRender;

const edcCancelarOriginal = edCancelarConexion;

edRenderConexiones = edcRenderConexiones;

edRenderCanvas = function () {

  edcRenderCanvasOriginal();

  edcActivarNodos();

};

resetLogicEditor = function () {

  edcLimpiarArrastre();

  edcCerrarMenu();

  EDC.seleccionada = "";

  edcResetOriginal();

};

edCancelarConexion = function () {

  edcLimpiarArrastre();

  edcCancelarOriginal();

};

edRender = function () {

  edcInstalarEstilos();

  edcRenderOriginal();

  const ayuda = document.querySelector(

    ".ed-palette-help"

  );

  if (ayuda) {

    ayuda.innerHTML = `

      <strong>Cómo conectar</strong>

      <p>

        Arrastra el círculo inferior de un nodo

        hasta el nodo de destino.

      </p>

      <br>

      <strong>Cómo eliminar</strong>

      <p>

        Selecciona una línea y pulsa la X.

        Usa los tres puntos para eliminar nodos.

      </p>

    `;

  }

  const aviso = document.getElementById(

    "edConnectionHint"

  );

  if (aviso) {

    aviso.textContent =

      "Elige el nodo de destino. Escape para cancelar.";

  }

};

edcInstalarEstilos();

/* =========================================
   FIN DE EDITOR-CONNECTIONS.JS
   AUTOMATION HUB V1.0
========================================= */
