
/**
 * AUTOMATION HUB
 * EDITOR CONNECTIONS V1.2.1
 * Editor horizontal interactivo
 * Compatible con navegación libre V1.2
 * Corrección del cierre del menú contextual
 */

const EDC = {
  origen: "",
  seleccionada: "",
  arrastre: null,
  menu: null,
  pasado: [],
  futuro: [],
  actual: null,
  guardado: "",
  suspendido: false
};

const EDC_MAX_HISTORY = 60;


/* =========================================
   ESTILOS
========================================= */

function edcInstalarEstilos() {

  if (document.getElementById("edcStyles")) return;

  const style = document.createElement("style");

  style.id = "edcStyles";

  style.textContent = `

    .ed-nodes {
      pointer-events: none;
    }

    .ed-node {
      pointer-events: auto;
    }

    .ed-empty-canvas {
      pointer-events: none;
    }

    .ed-node-port {
      width: 16px;
      height: 16px;
      top: calc(50% - 8px);
      bottom: auto;
      border-radius: 50%;
      background: white;
      z-index: 8;
      pointer-events: auto;
      touch-action: none;
    }

    .ed-port-in {
      left: -9px;
      right: auto;
    }

    .ed-port-out {
      left: auto;
      right: -9px;
      cursor: crosshair;
    }

    .ed-port-out:hover {
      background: var(--node-color);
      box-shadow: 0 0 0 6px #5478b526;
    }

    .ed-node.edc-target {
      outline: 2px solid #22c55e;
      outline-offset: 4px;
    }

    .ed-node.edc-target .ed-port-in {
      background: #22c55e;
      border-color: #16a34a;
      box-shadow: 0 0 0 5px #22c55e26;
    }

    .ed-connections {
      pointer-events: none;
    }

    .edc-line {
      fill: none;
      stroke: #94a3b8;
      stroke-width: 2;
      pointer-events: none;
    }

    .edc-line-hit {
      fill: none;
      stroke: transparent;
      stroke-width: 18;
      pointer-events: stroke;
      cursor: pointer;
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
      stroke-dasharray: 6 4;
      pointer-events: none;
    }

    .edc-delete-line {
      cursor: pointer;
      pointer-events: all;
    }

    .edc-delete-line circle {
      fill: white;
      stroke: #fecaca;
      stroke-width: 1.5;
    }

    .edc-delete-line:hover circle {
      fill: #fee2e2;
      stroke: #dc2626;
    }

    .edc-node-actions {
      position: absolute;
      right: 0;
      top: -34px;
      display: flex;
      gap: 4px;
      padding: 4px;
      border: 1px solid #e2e8f0;
      border-radius: 7px;
      background: white;
      box-shadow: 0 4px 12px #0f172a15;
      opacity: 0;
      pointer-events: none;
      z-index: 10;
    }

    .edc-node-actions::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      top: 100%;
      height: 8px;
    }

    .ed-node:hover .edc-node-actions,
    .ed-node-selected .edc-node-actions,
    .ed-node:focus-within .edc-node-actions {
      opacity: 1;
      pointer-events: auto;
    }

    .edc-action {
      display: grid;
      place-items: center;
      width: 27px;
      height: 25px;
      padding: 0;
      border: 0;
      border-radius: 5px;
      background: white;
      color: #475569;
      cursor: pointer;
    }

    .edc-action:hover {
      background: #eaf0fa;
      color: #5478b5;
    }

    .edc-action.edc-danger:hover {
      background: #fef2f2;
      color: #dc2626;
    }

    .edc-action svg {
      width: 15px;
      height: 15px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .edc-menu {
      position: fixed;
      width: 225px;
      max-width: calc(100vw - 16px);
      max-height: min(440px, 80vh);
      overflow-y: auto;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 8px;
      box-shadow: 0 12px 35px #0f172a26;
      z-index: 1000;
    }

    .edc-menu-title {
      padding: 10px;
      font-size: 12px;
      font-weight: 700;
      color: #64748b;
    }

    .edc-menu button {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      border: 0;
      background: white;
      padding: 10px;
      font-size: 12px;
      text-align: left;
      color: #172033;
    }

    .edc-menu button:hover {
      background: #f1f5f9;
    }

    .edc-menu-icon {
      width: 22px;
      text-align: center;
      font-size: 16px;
      font-weight: 700;
    }

    .edc-history-tools {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .edc-history-tools button {
      min-width: 30px;
      font-size: 17px;
    }

    .edc-readonly .ed-node-port {
      pointer-events: none;
      cursor: default;
    }

    .edc-readonly .ed-node {
      cursor: default;
    }

  `;

  document.head.appendChild(style);

}


/* =========================================
   UTILIDADES
========================================= */

function edcClonar(valor) {

  return JSON.parse(JSON.stringify(valor));

}

function edcSnapshot() {

  return JSON.stringify({

    nodos: ED.nodos,

    conexiones: ED.conexiones,

    mensajes: ED.mensajes,

    disparadores: ED.disparadores

  });

}

function edcCoordenadas(evento) {

  const canvas = document.getElementById("edCanvas");

  if (!canvas) return { x: 60, y: 60 };

  const rect = canvas.getBoundingClientRect();

  return {

    x: (evento.clientX - rect.left) / ED.zoom,

    y: (evento.clientY - rect.top) / ED.zoom

  };

}

function edcSalida(nodo) {

  return {

    x: nodo.posicion_x + ED_NODE_WIDTH,

    y: nodo.posicion_y + ED_NODE_HEIGHT / 2

  };

}

function edcEntrada(nodo) {

  return {

    x: nodo.posicion_x,

    y: nodo.posicion_y + ED_NODE_HEIGHT / 2

  };

}

function edcCurva(a, b) {

  const curva = Math.max(

    45,

    Math.abs(b.x - a.x) * 0.45

  );

  return `M ${a.x} ${a.y}

    C ${a.x + curva} ${a.y},

      ${b.x - curva} ${b.y},

      ${b.x} ${b.y}`;

}


/* =========================================
   HISTORIAL LOCAL
========================================= */

function edcInicializarHistorial() {

  EDC.pasado = [];

  EDC.futuro = [];

  EDC.actual = edcSnapshot();

  EDC.guardado = EDC.actual;

  edcActualizarHistorialUI();

}

function edcRegistrarCambio() {

  if (EDC.suspendido) return;

  const nuevo = edcSnapshot();

  if (EDC.actual === null) {

    EDC.actual = nuevo;

    return;

  }

  if (nuevo === EDC.actual) return;

  EDC.pasado.push(EDC.actual);

  if (EDC.pasado.length > EDC_MAX_HISTORY) {

    EDC.pasado.shift();

  }

  EDC.actual = nuevo;

  EDC.futuro = [];

  ED.dirty = nuevo !== EDC.guardado;

  edActualizarEstado();

  edcActualizarHistorialUI();

}

function edcRestaurar(snapshot) {

  const datos = JSON.parse(snapshot);

  edcCancelarArrastre();

  edcCerrarMenu();

  ED.nodos = datos.nodos;

  ED.conexiones = datos.conexiones;

  ED.mensajes = datos.mensajes;

  ED.disparadores = datos.disparadores;

  ED.seleccionado = "";

  ED.conectando = "";

  EDC.seleccionada = "";

  EDC.actual = snapshot;

  ED.dirty = snapshot !== EDC.guardado;

  edActualizarConexionUI();

  edRenderCanvas();

  edRenderInspector();

  edActualizarEstado();

  edcActualizarHistorialUI();

}

function edcDeshacer() {

  if (!edPuedeEditar()) return;

  if (!EDC.pasado.length) return;

  EDC.futuro.push(edcSnapshot());

  edcRestaurar(EDC.pasado.pop());

}

function edcRehacer() {

  if (!edPuedeEditar()) return;

  if (!EDC.futuro.length) return;

  EDC.pasado.push(edcSnapshot());

  edcRestaurar(EDC.futuro.pop());

}

function edcActualizarHistorialUI() {

  const undo = document.getElementById("edcUndo");

  const redo = document.getElementById("edcRedo");

  if (undo) {

    undo.disabled =

      !edPuedeEditar() || !EDC.pasado.length;

  }

  if (redo) {

    redo.disabled =

      !edPuedeEditar() || !EDC.futuro.length;

  }

}


/* =========================================
   CREAR CONEXIÓN
========================================= */

function edcCrearConexion(origen, destino) {

  if (!edPuedeEditar()) return false;

  if (!edNodo(origen) || !edNodo(destino)) {

    return false;

  }

  if (origen === destino) return false;

  if (ED.conexiones.length >= 300) {

    logNotify("Límite de conexiones alcanzado.", "error");

    return false;

  }

  const existe = ED.conexiones.some(c =>

    c.nodo_origen === origen &&

    c.nodo_destino === destino

  );

  if (existe) {

    logNotify("Esta conexión ya existe.", "error");

    return false;

  }

  ED.conexiones.push({

    id_conexion: edId("CON"),

    id_automatizacion: ED.id,

    nodo_origen: origen,

    nodo_destino: destino,

    puerto_origen: "salida",

    puerto_destino: "entrada",

    etiqueta: "",

    condicion_json: {}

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
   ARRASTRAR DESDE EL CONECTOR DERECHO
========================================= */

function edcIniciarArrastre(evento, id) {

  if (!edPuedeEditar()) return;

  if (evento.button !== 0) return;

  if (!edNodo(id)) return;

  evento.preventDefault();

  evento.stopPropagation();

  edcCancelarArrastre();

  edcCerrarMenu();

  EDC.origen = id;

  EDC.seleccionada = "";

  ED.seleccionado = id;

  ED.conectando = id;

  const punto = edcCoordenadas(evento);

  EDC.arrastre = {

    pointerId: evento.pointerId,

    captura: evento.currentTarget,

    inicioX: evento.clientX,

    inicioY: evento.clientY,

    x: punto.x,

    y: punto.y,

    movido: false

  };

  evento.currentTarget.setPointerCapture(

    evento.pointerId

  );

  document.addEventListener(

    "pointermove", edcMover, true

  );

  document.addEventListener(

    "pointerup", edcFinalizar, true

  );

  document.addEventListener(

    "pointercancel", edcCancelarEvento, true

  );

  edActualizarConexionUI();

  edRenderInspector();

  edRenderConexiones();

}

function edcDestino(evento) {

  const elemento = document.elementFromPoint(

    evento.clientX,

    evento.clientY

  );

  return elemento?.closest(".ed-node") || null;

}

function edcMover(evento) {

  const a = EDC.arrastre;

  if (!a || a.pointerId !== evento.pointerId) return;

  if (!edPuedeEditar()) {

    edcCancelarArrastre();

    return;

  }

  evento.preventDefault();

  const punto = edcCoordenadas(evento);

  a.x = punto.x;

  a.y = punto.y;

  if (

    Math.hypot(

      evento.clientX - a.inicioX,

      evento.clientY - a.inicioY

    ) > 5

  ) {

    a.movido = true;

  }

  document.querySelectorAll(".edc-target")

    .forEach(n => n.classList.remove("edc-target"));

  const destino = edcDestino(evento);

  if (

    destino &&

    destino.dataset.node !== EDC.origen

  ) {

    destino.classList.add("edc-target");

  }

  edRenderConexiones();

}

function edcFinalizar(evento) {

  const a = EDC.arrastre;

  if (!a || a.pointerId !== evento.pointerId) return;

  evento.preventDefault();

  evento.stopPropagation();

  const origen = EDC.origen;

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

  const movido = a.movido;

  edcCancelarArrastre();

  if (!movido || !edPuedeEditar()) {

    edRenderCanvas();

    return;

  }

  if (idDestino) {

    if (idDestino !== origen) {

      edcCrearConexion(origen, idDestino);

    }

    edRenderCanvas();

    return;

  }

  if (dentro) {

    edcAbrirMenuCrear(

      evento.clientX,

      evento.clientY,

      punto,

      origen

    );

  }

  edRenderCanvas();

}

function edcCancelarEvento(evento) {

  if (

    EDC.arrastre?.pointerId === evento.pointerId

  ) {

    edcCancelarArrastre();

    edRenderCanvas();

  }

}

function edcCancelarArrastre() {

  document.removeEventListener(

    "pointermove", edcMover, true

  );

  document.removeEventListener(

    "pointerup", edcFinalizar, true

  );

  document.removeEventListener(

    "pointercancel", edcCancelarEvento, true

  );

  const a = EDC.arrastre;

  EDC.arrastre = null;

  EDC.origen = "";

  ED.conectando = "";

  if (

    a?.captura?.hasPointerCapture(a.pointerId)

  ) {

    a.captura.releasePointerCapture(a.pointerId);

  }

  document.querySelectorAll(".edc-target")

    .forEach(n => n.classList.remove("edc-target"));

  edActualizarConexionUI();

  edRenderConexiones();

}


/* =========================================
   DIBUJAR CONEXIONES HORIZONTALES
========================================= */

function edcRenderConexiones() {

  const svg = document.getElementById("edConnections");

  if (!svg) return;

  const { ancho, alto } = edDimensiones();

  svg.setAttribute("width", ancho);

  svg.setAttribute("height", alto);

  svg.setAttribute(

    "viewBox",

    `0 0 ${ancho} ${alto}`

  );

  svg.innerHTML = `

    <defs>

      <marker

        id="edcArrow"

        markerWidth="7"

        markerHeight="7"

        refX="6"

        refY="3.5"

        orient="auto"

      >

        <path

          d="M0 0 L7 3.5 L0 7 Z"

          fill="#94a3b8"

        />

      </marker>

    </defs>

    ${ED.conexiones.map(c => {

      const origen = edNodo(c.nodo_origen);

      const destino = edNodo(c.nodo_destino);

      if (!origen || !destino) return "";

      const a = edcSalida(origen);

      const b = edcEntrada(destino);

      const curva = edcCurva(a, b);

      const mx = (a.x + b.x) / 2;

      const my = (a.y + b.y) / 2;

      const activa =

        EDC.seleccionada === c.id_conexion;

      return `

        <g class="edc-connection ${

          activa ? "edc-selected" : ""

        }">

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

              y="${my - 18}"

              text-anchor="middle"

              font-size="11"

              fill="#64748b"

              pointer-events="none"

            >

              ${edEscape(edTextoCorto(c.etiqueta, 30))}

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

    ${EDC.arrastre && edNodo(EDC.origen) ? `

      <path

        class="edc-preview"

        d="${edcCurva(

          edcSalida(edNodo(EDC.origen)),

          EDC.arrastre

        )}"

      />

    ` : ""}

  `;

  svg.querySelectorAll("[data-connection]")

    .forEach(elemento => {

      elemento.addEventListener("click", evento => {

        evento.stopPropagation();

        EDC.seleccionada =

          elemento.dataset.connection;

        ED.seleccionado = "";

        edRenderCanvas();

        edRenderInspector();

      });

      elemento.addEventListener("dblclick", evento => {

        evento.stopPropagation();

        if (edPuedeEditar()) {

          edEditarConexion(elemento.dataset.connection);

        }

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
   ELIMINAR CONEXIÓN
========================================= */

function edcEliminarConexion(id) {

  if (!edPuedeEditar()) return;

  if (!ED.conexiones.some(

    c => c.id_conexion === id

  )) return;

  ED.conexiones = ED.conexiones.filter(

    c => c.id_conexion !== id

  );

  EDC.seleccionada = "";

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   MENÚ PARA CREAR NODOS
========================================= */

function edcCerrarMenu() {

  EDC.menu?.remove();

  EDC.menu = null;

}

function edcAbrirMenuCrear(

  clientX,

  clientY,

  punto,

  origen = ""

) {

  if (!edPuedeEditar()) return;

  edcCerrarMenu();

  const menu = document.createElement("div");

  menu.className = "edc-menu";

  menu.innerHTML = `

    <div class="edc-menu-title">

      ${origen ? "Conectar con..." : "Agregar componente"}

    </div>

    ${Object.entries(ED_TIPOS).map(([tipo, info]) => `

      <button type="button" data-type="${tipo}">

        <span

          class="edc-menu-icon"

          style="color:${info.color}"

        >

          ${edEscape(info.icono)}

        </span>

        ${edEscape(info.nombre)}

      </button>

    `).join("")}

  `;

  document.body.appendChild(menu);

  EDC.menu = menu;

  menu.style.left = Math.max(

    8,

    Math.min(

      clientX,

      window.innerWidth - menu.offsetWidth - 8

    )

  ) + "px";

  menu.style.top = Math.max(

    8,

    Math.min(

      clientY,

      window.innerHeight - menu.offsetHeight - 8

    )

  ) + "px";

  menu.addEventListener("click", evento => {

    evento.stopPropagation();

    const boton = evento.target.closest("[data-type]");

    if (!boton) return;

    const tipo = boton.dataset.type;

    edcCerrarMenu();

    edcCrearNodoEnPosicion(tipo, punto, origen);

  });

}


/* =========================================
   CREAR NODO EN POSICIÓN EXACTA
========================================= */

function edcCrearNodoEnPosicion(

  tipo,

  punto,

  origen = ""

) {

  if (!edPuedeEditar()) return;

  if (!ED_TIPOS[tipo]) return;

  if (origen && !edNodo(origen)) return;

  if (

    origen && ED.conexiones.length >= 300

  ) {

    logNotify("Límite de conexiones alcanzado.", "error");

    return;

  }

  const cantidad = ED.nodos.length;

  EDC.suspendido = true;

  try {

    edcAgregarOriginal(tipo);

    if (ED.nodos.length === cantidad) return;

    const nodo = edNodo(ED.seleccionado);

    if (!nodo) return;

    nodo.posicion_x = Math.max(

      20, Math.round(punto.x)

    );

    nodo.posicion_y = Math.max(

      45,

      Math.round(punto.y - ED_NODE_HEIGHT / 2)

    );

    if (origen) {

      edcCrearConexion(origen, nodo.id_nodo);

    }

  } finally {

    EDC.suspendido = false;

    edMarcarCambio();

    edRenderCanvas();

    edRenderInspector();

  }

}


/* =========================================
   AGREGAR NODOS DESDE LA PALETA
========================================= */

function edcAgregarNodo(tipo) {

  if (!edPuedeEditar()) return;

  const viewport = document.getElementById("edViewport");

  const seleccionado = edNodo(ED.seleccionado);

  let x = viewport

    ? viewport.scrollLeft / ED.zoom + 60

    : 60;

  let y = viewport

    ? viewport.scrollTop / ED.zoom + 100

    : 100;

  if (seleccionado) {

    x = seleccionado.posicion_x +

      ED_NODE_WIDTH + 100;

    y = seleccionado.posicion_y +

      ED_NODE_HEIGHT / 2;

  } else if (ED.nodos.length) {

    x = Math.max(...ED.nodos.map(n =>

      n.posicion_x + ED_NODE_WIDTH + 100

    ));

  }

  while (ED.nodos.some(n =>

    Math.abs(n.posicion_x - x) < ED_NODE_WIDTH + 20 &&

    Math.abs(n.posicion_y - (y - ED_NODE_HEIGHT / 2))

      < ED_NODE_HEIGHT + 20

  )) {

    y += ED_NODE_HEIGHT + 50;

  }

  edcCrearNodoEnPosicion(tipo, { x, y });

}


/* =========================================
   DUPLICAR NODO
========================================= */

function edcDuplicarNodo(id) {

  if (!edPuedeEditar()) return;

  const original = edNodo(id);

  if (!original) return;

  const mensajes = ED.mensajes.filter(

    m => m.id_nodo === id

  );

  const disparadores = ED.disparadores.filter(

    d => d.id_nodo === id

  );

  if (

    ED.nodos.length >= 300 ||

    ED.mensajes.length + mensajes.length > 300 ||

    ED.disparadores.length + disparadores.length > 300

  ) {

    logNotify("Límite de registros alcanzado.", "error");

    return;

  }

  const copia = edcClonar(original);

  const nuevoId = edId("NOD");

  copia.id_nodo = nuevoId;

  copia.titulo += " (copia)";

  copia.posicion_x += 40;

  copia.posicion_y += ED_NODE_HEIGHT + 45;

  delete copia.creado_en;

  delete copia.actualizado_en;

  ED.nodos.push(copia);

  mensajes.forEach(m => {

    const nuevo = edcClonar(m);

    nuevo.id_mensaje = edId("MSG");

    nuevo.id_nodo = nuevoId;

    delete nuevo.creado_en;

    delete nuevo.actualizado_en;

    ED.mensajes.push(nuevo);

  });

  disparadores.forEach(d => {

    const nuevo = edcClonar(d);

    nuevo.id_disparador = edId("DIS");

    nuevo.id_nodo = nuevoId;

    nuevo.id_publicacion = "";

    nuevo.estado = "pausado";

    delete nuevo.creado_en;

    delete nuevo.actualizado_en;

    ED.disparadores.push(nuevo);

  });

  ED.seleccionado = nuevoId;

  EDC.seleccionada = "";

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

  logNotify("Nodo duplicado correctamente.");

}


/* =========================================
   ELIMINAR NODO DIRECTAMENTE
========================================= */

function edcEliminarNodo(id) {

  if (!edPuedeEditar()) return;

  if (!edNodo(id)) return;

  ED.nodos = ED.nodos.filter(

    n => n.id_nodo !== id

  );

  ED.conexiones = ED.conexiones.filter(c =>

    c.nodo_origen !== id &&

    c.nodo_destino !== id

  );

  ED.mensajes = ED.mensajes.filter(

    m => m.id_nodo !== id

  );

  ED.disparadores = ED.disparadores.filter(

    d => d.id_nodo !== id

  );

  ED.seleccionado = "";

  ED.conectando = "";

  EDC.seleccionada = "";

  edMarcarCambio();

  edActualizarConexionUI();

  edRenderCanvas();

  edRenderInspector();

  logNotify("Nodo eliminado. Ctrl + Z para deshacer.");

}


/* =========================================
   ICONOS DE ACCIONES
========================================= */

const EDC_ICONOS = {

  duplicar: `

    <svg viewBox="0 0 24 24">

      <rect x="8" y="8" width="12" height="12" rx="2"/>

      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>

    </svg>

  `,

  eliminar: `

    <svg viewBox="0 0 24 24">

      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>

    </svg>

  `

};

function edcActivarNodos() {

  const contenedor = document.getElementById("edNodes");

  if (!contenedor || ED.readonly) return;

  contenedor.querySelectorAll(".ed-node")

    .forEach(elemento => {

      const id = elemento.dataset.node;

      const salida = elemento.querySelector(".ed-port-out");

      const entrada = elemento.querySelector(".ed-port-in");

      if (entrada) {

        entrada.title = "Entrada de conexión";

        entrada.addEventListener("pointerdown", evento => {

          evento.stopPropagation();

        });

      }

      if (salida) {

        salida.title = "Arrastra para conectar";

        salida.addEventListener("pointerdown", evento => {

          edcIniciarArrastre(evento, id);

        });

        salida.addEventListener("click", evento => {

          evento.stopPropagation();

        });

      }

      const acciones = document.createElement("div");

      acciones.className = "edc-node-actions";

      acciones.innerHTML = `

        <button

          type="button"

          class="edc-action"

          data-action="duplicar"

          title="Duplicar nodo"

          aria-label="Duplicar nodo"

        >

          ${EDC_ICONOS.duplicar}

        </button>

        <button

          type="button"

          class="edc-action edc-danger"

          data-action="eliminar"

          title="Eliminar nodo"

          aria-label="Eliminar nodo"

        >

          ${EDC_ICONOS.eliminar}

        </button>

      `;

      acciones.addEventListener("pointerdown", evento => {

        evento.stopPropagation();

      });

      acciones.addEventListener("click", evento => {

        evento.stopPropagation();

        const boton = evento.target.closest("[data-action]");

        if (!boton) return;

        if (boton.dataset.action === "duplicar") {

          edcDuplicarNodo(id);

        }

        if (boton.dataset.action === "eliminar") {

          edcEliminarNodo(id);

        }

      });

      elemento.appendChild(acciones);

    });

}


/* =========================================
   ORGANIZACIÓN HORIZONTAL AUTOMÁTICA
========================================= */

function edcOrganizarNodos() {

  if (!edPuedeEditar() || !ED.nodos.length) return;

  const niveles = new Map();

  const entrantes = new Set(

    ED.conexiones.map(c => c.nodo_destino)

  );

  function recorrer(raiz) {

    const cola = [{ id: raiz, nivel: 0 }];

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

  const filas = new Map();

  ED.nodos.forEach(n => {

    const nivel = niveles.get(n.id_nodo) || 0;

    const fila = filas.get(nivel) || 0;

    n.posicion_x = 60 +

      nivel * (ED_NODE_WIDTH + 120);

    n.posicion_y = 100 +

      fila * (ED_NODE_HEIGHT + 85);

    filas.set(nivel, fila + 1);

  });

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   ATAJOS DE TECLADO
========================================= */

document.addEventListener("keydown", evento => {

  if (!edActivo()) return;

  const elemento = evento.target;

  if (document.querySelector("dialog[open]")) return;

  if (evento.key === "Escape") {

    edcCerrarMenu();

    edcCancelarArrastre();

    EDC.seleccionada = "";

    edRenderCanvas();

    return;

  }

  if (

    elemento?.closest?.(

      "input, textarea, select, [contenteditable]"

    )

  ) return;

  if (!edPuedeEditar()) return;

  const ctrl = evento.ctrlKey || evento.metaKey;

  const tecla = evento.key.toLowerCase();

  if (ctrl && tecla === "z") {

    evento.preventDefault();

    if (evento.shiftKey) {

      edcRehacer();

    } else {

      edcDeshacer();

    }

    return;

  }

  if (ctrl && tecla === "y") {

    evento.preventDefault();

    edcRehacer();

    return;

  }

  if (evento.key === "Delete") {

    if (EDC.seleccionada) {

      evento.preventDefault();

      edcEliminarConexion(EDC.seleccionada);

    } else if (ED.seleccionado) {

      evento.preventDefault();

      edcEliminarNodo(ED.seleccionado);

    }

  }

});


/* =========================================
   CERRAR MENÚ AL HACER CLIC FUERA
   CORRECCIÓN V1.2.1
========================================= */

/*
 * El evento se ejecuta en fase de captura.
 * Esto permite cerrar el menú antes de que
 * editor-navigation.js intercepte pointerdown.
 */

document.addEventListener("pointerdown", evento => {

  if (

    EDC.menu &&

    !EDC.menu.contains(evento.target)

  ) {

    edcCerrarMenu();

  }

}, true);


/* =========================================
   INTEGRACIÓN CON EDITOR.JS
========================================= */

const edcRenderCanvasOriginal = edRenderCanvas;

const edcRenderOriginal = edRender;

const edcResetOriginal = resetLogicEditor;

const edcAgregarOriginal = edAgregarNodo;

const edcCambioOriginal = edMarcarCambio;

const edcGuardarOriginal = edGuardar;

const edcSeleccionarOriginal = edSeleccionarNodo;

const edcEstadoOriginal = edActualizarEstado;


edRenderConexiones = edcRenderConexiones;

edOrganizarNodos = edcOrganizarNodos;

edAgregarNodo = edcAgregarNodo;


edMarcarCambio = function () {

  edcCambioOriginal();

  edcRegistrarCambio();

};


edActualizarEstado = function () {

  edcEstadoOriginal();

  edcActualizarHistorialUI();

};


edSeleccionarNodo = function (id) {

  EDC.seleccionada = "";

  edcSeleccionarOriginal(id);

};


edRenderCanvas = function () {

  edcRenderCanvasOriginal();

  edcActivarNodos();

};


resetLogicEditor = function () {

  edcCancelarArrastre();

  edcCerrarMenu();

  EDC.seleccionada = "";

  EDC.pasado = [];

  EDC.futuro = [];

  EDC.actual = null;

  EDC.guardado = "";

  EDC.suspendido = false;

  edcResetOriginal();

};


edGuardar = async function () {

  const id = ED.id;

  const requestId = ED.requestId;

  const version = ED.version;

  await edcGuardarOriginal();

  if (

    ED.id === id &&

    ED.requestId === requestId &&

    ED.version > version &&

    !ED.dirty

  ) {

    EDC.guardado = edcSnapshot();

    EDC.actual = EDC.guardado;

  }

  edcActualizarHistorialUI();

};


edRender = function () {

  edcInstalarEstilos();

  edcRenderOriginal();

  edcInicializarHistorial();

  const modulo = document.querySelector(".ed-module");

  modulo?.classList.toggle("edc-readonly", ED.readonly);

  const ayuda = document.querySelector(".ed-palette-help");

  if (ayuda) {

    ayuda.innerHTML = `

      <strong>Conectar nodos</strong>

      <p>

        Arrastra el círculo derecho hasta otro nodo

        o suelta en un espacio vacío para crear uno.

      </p>

      <br>

      <strong>Acciones rápidas</strong>

      <p>

        Pasa el cursor sobre un nodo para duplicarlo

        o eliminarlo.

      </p>

      <br>

      <strong>Atajos</strong>

      <p>

        Ctrl + Z: deshacer<br>

        Ctrl + Shift + Z: rehacer<br>

        Delete: eliminar<br>

        Escape: cancelar

      </p>

    `;

  }

  const toolbar = document.querySelector(".ed-toolbar");

  if (toolbar && !ED.readonly) {

    const grupo = document.createElement("div");

    grupo.className = "edc-history-tools";

    grupo.innerHTML = `

      <button

        class="log-btn log-btn-secondary"

        id="edcUndo"

        title="Deshacer (Ctrl + Z)"

        aria-label="Deshacer"

        onclick="edcDeshacer()"

        disabled

      >↶</button>

      <button

        class="log-btn log-btn-secondary"

        id="edcRedo"

        title="Rehacer (Ctrl + Shift + Z)"

        aria-label="Rehacer"

        onclick="edcRehacer()"

        disabled

      >↷</button>

    `;

    toolbar.prepend(grupo);

  }

  const viewport = document.getElementById("edViewport");

  if (viewport) {

    viewport.addEventListener("dblclick", evento => {

      if (!edPuedeEditar()) return;

      if (

        evento.target.closest(

          ".ed-node, .edc-connection"

        )

      ) return;

      const canvas = document.getElementById("edCanvas");

      if (!canvas?.contains(evento.target)) return;

      evento.preventDefault();

      edcAbrirMenuCrear(

        evento.clientX,

        evento.clientY,

        edcCoordenadas(evento)

      );

    });

    viewport.addEventListener("click", evento => {

      if (

        !evento.target.closest(

          ".ed-node, .edc-connection"

        )

      ) {

        EDC.seleccionada = "";

        edRenderConexiones();

      }

    });

  }

  const aviso = document.getElementById("edConnectionHint");

  if (aviso) {

    aviso.textContent =

      "Conecta con otro nodo o crea uno nuevo.";

  }

  edcActualizarHistorialUI();

};

window.addEventListener("blur", () => {

  if (EDC.arrastre) {

    edcCancelarArrastre();

    edRenderCanvas();

  }

  edcCerrarMenu();

});

edcInstalarEstilos();


/* =========================================
   FIN DE EDITOR-CONNECTIONS.JS
   AUTOMATION HUB V1.2.1
========================================= */
