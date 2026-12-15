
/**
 * AUTOMATION HUB
 * EDITOR VISUAL V2.1
 * Etapa 3F.8.2
 */

const ED = {
  id: "",
  registro: null,
  nodos: [],
  conexiones: [],
  mensajes: [],
  disparadores: [],
  version: 0,
  seleccionado: "",
  conectando: "",
  dirty: false,
  saving: false,
  loading: false,
  requestId: 0,
  zoom: 1,
  readonly: true,
  contexto: null,
  contenedor: null
};

const ED_TIPOS = {
  trigger: {
    nombre: "Disparador",
    icono: "⚡",
    color: "#16a34a"
  },
  message: {
    nombre: "Mensaje",
    icono: "✉",
    color: "#2563eb"
  },
  condition: {
    nombre: "Condición",
    icono: "◇",
    color: "#9333ea"
  },
  delay: {
    nombre: "Espera",
    icono: "◷",
    color: "#d97706"
  },
  tag: {
    nombre: "Etiqueta",
    icono: "#",
    color: "#0891b2"
  },
  field: {
    nombre: "Campo",
    icono: "{}",
    color: "#0d9488"
  },
  action: {
    nombre: "Acción",
    icono: "⚙",
    color: "#475569"
  },
  link: {
    nombre: "Enlace",
    icono: "↗",
    color: "#ea580c"
  },
  flow: {
    nombre: "Otro flujo",
    icono: "⇄",
    color: "#7c3aed"
  },
  webhook: {
    nombre: "Webhook",
    icono: "⌘",
    color: "#db2777"
  },
  note: {
    nombre: "Nota",
    icono: "▤",
    color: "#ca8a04"
  },
  end: {
    nombre: "Fin",
    icono: "■",
    color: "#64748b"
  }
};

const ED_NODE_WIDTH = 240;
const ED_NODE_HEIGHT = 104;


/* =========================================
   UTILIDADES
========================================= */

function edId(prefijo) {
  return prefijo + "_" + crypto.randomUUID();
}

function edEscape(valor) {
  return logEscape(valor);
}

function edJson(valor, defecto) {

  if (valor === "" || valor == null) {
    return defecto;
  }

  return typeof valor === "string"
    ? JSON.parse(valor)
    : valor;
}

function edJsonText(valor, defecto) {

  try {
    return JSON.stringify(
      edJson(valor, defecto),
      null,
      2
    );
  } catch (error) {
    return String(valor || "");
  }

}

function edActivo() {

  return !!ED.id &&
    !!ED.contexto &&
    logContextValid(ED.contexto) &&
    APP.page === "automatizaciones";

}

function edPuedeEditar() {

  return edActivo() &&
    !ED.readonly &&
    !ED.saving &&
    !ED.loading;

}

function edNodo(id) {

  return ED.nodos.find(n =>
    n.id_nodo === id
  );

}

function edMensaje(idNodo) {

  return ED.mensajes.find(m =>
    m.id_nodo === idNodo
  );

}

function edDisparador(idNodo) {

  return ED.disparadores.find(d =>
    d.id_nodo === idNodo
  );

}

function edTipo(tipo) {

  return ED_TIPOS[tipo] || {
    nombre: tipo,
    icono: "•",
    color: "#64748b"
  };

}

function edTextoCorto(texto, maximo = 75) {

  texto = String(texto || "");

  return texto.length > maximo
    ? texto.slice(0, maximo) + "..."
    : texto;

}


/* =========================================
   CAMBIOS SIN GUARDAR
========================================= */

function edMarcarCambio() {

  ED.dirty = true;

  edActualizarEstado();

}

function edActualizarEstado() {

  const estado = document.getElementById(
    "edSaveStatus"
  );

  const guardar = document.getElementById(
    "edSaveButton"
  );

  if (estado) {

    estado.textContent = ED.saving
      ? "Guardando..."
      : ED.readonly
        ? "Solo lectura"
        : ED.dirty
          ? "Cambios sin guardar"
          : "Sin cambios pendientes";

    estado.classList.toggle(
      "ed-unsaved",
      ED.dirty
    );

  }

  if (guardar) {

    guardar.disabled =
      ED.readonly ||
      ED.saving ||
      !ED.dirty;

  }

}

function editorCanLeave() {

  if (ED.saving) {

    logNotify(
      "Espera a que termine el guardado.",
      "error"
    );

    return false;

  }

  if (!ED.dirty) return true;

  return window.confirm(
    "Hay cambios sin guardar. ¿Deseas salir y descartarlos?"
  );

}

window.addEventListener(
  "beforeunload",
  evento => {

    if (ED.id && (ED.dirty || ED.saving)) {

      evento.preventDefault();

      evento.returnValue = "";

    }

  }
);


/* =========================================
   REINICIAR EDITOR
========================================= */

function resetLogicEditor() {

  ED.requestId++;

  ED.id = "";
  ED.registro = null;
  ED.nodos = [];
  ED.conexiones = [];
  ED.mensajes = [];
  ED.disparadores = [];
  ED.version = 0;
  ED.seleccionado = "";
  ED.conectando = "";
  ED.dirty = false;
  ED.saving = false;
  ED.loading = false;
  ED.zoom = 1;
  ED.readonly = true;
  ED.contexto = null;
  ED.contenedor = null;

  edCerrarHistorial();

}


/* =========================================
   CARGAR EDITOR
========================================= */

async function renderLogicEditor(
  contenedor,
  id
) {

  if (!contenedor || !id) return;

  if (!editorCanLeave()) return;

  resetLogicEditor();

  ED.id = id;
  ED.contenedor = contenedor;
  ED.contexto = logContext();
  ED.loading = true;

  const requestId = ++ED.requestId;

  contenedor.innerHTML = `

    <div class="log-loading">

      <div class="log-spinner"></div>

      <p>Cargando editor visual...</p>

    </div>

  `;

  try {

    const resultado = await logAPI(

      "automatizaciones.obtener",

      {
        id_automatizacion: id
      }

    );

    if (
      requestId !== ED.requestId ||
      !edActivo()
    ) return;

    if (

      resultado?.automatizacion
        ?.id_automatizacion !== id ||

      !Array.isArray(resultado.nodos) ||

      !Array.isArray(resultado.conexiones) ||

      !Array.isArray(resultado.mensajes) ||

      !Array.isArray(resultado.disparadores)

    ) {

      throw new Error(
        "El diagrama recibido no es válido."
      );

    }

    ED.registro = resultado.automatizacion;

    ED.nodos = resultado.nodos.map(n => ({

      ...n,

      posicion_x: Number(n.posicion_x) || 0,

      posicion_y: Number(n.posicion_y) || 0

    }));

    ED.conexiones = resultado.conexiones;

    ED.mensajes = resultado.mensajes;

    ED.disparadores = resultado.disparadores;

    ED.version =
      Number(ED.registro.version_actual) || 0;

    ED.readonly =

      !logCanEdit() ||

      ED.registro.estado === "archivado";

    ED.loading = false;

    edRender();

  } catch (error) {

    if (
      requestId !== ED.requestId ||
      !edActivo()
    ) return;

    ED.loading = false;

    contenedor.innerHTML = `

      <div class="log-empty">

        <h3>No se pudo cargar el editor</h3>

        <p>${edEscape(error.message)}</p>

        <button

          class="log-btn log-btn-secondary"

          onclick="edVolver()"

        >

          Volver a la biblioteca

        </button>

      </div>

    `;

  }

}


/* =========================================
   VOLVER A LA BIBLIOTECA
========================================= */

function edVolver() {

  if (!editorCanLeave()) return;

  const contenedor = ED.contenedor ||
    document.getElementById("pageContent");

  resetLogicEditor();

  renderLogicas(contenedor);

}


/* =========================================
   ESTRUCTURA DEL EDITOR
========================================= */

function edRender() {

  if (!edActivo()) return;

  const r = ED.registro;

  ED.contenedor.innerHTML = `

    <section class="ed-module">

      <header class="ed-header">

        <div class="ed-header-main">

          <button

            class="log-btn log-btn-secondary"

            onclick="edVolver()"

          >

            ← Biblioteca

          </button>

          <div>

            <h1>${edEscape(r.nombre)}</h1>

            <p>

              ${edEscape(r.herramienta)}

              · ${edEscape(r.canal)}

              · ${edEscape(r.categoria || "Sin categoría")}

            </p>

          </div>

        </div>

        <div class="ed-header-actions">

          <span id="edVersion">

            V${ED.version}

          </span>

          ${logEstadoBadge(r.estado)}

          <button

            class="log-btn log-btn-secondary"

            onclick="edAbrirHistorial()"

          >

            Historial

          </button>

          <button

            class="log-btn log-btn-primary"

            id="edSaveButton"

            onclick="edGuardar()"

            disabled

          >

            Guardar versión

          </button>

        </div>

      </header>


      <div class="ed-status-bar">

        <span id="edSaveStatus"></span>

        <span id="edNodeCount"></span>

      </div>


      ${ED.readonly ? `

        <div class="ed-readonly-banner">

          Esta lógica está disponible

          en modo de lectura.

        </div>

      ` : ""}


      <div class="ed-layout">


        <aside class="ed-palette">

          <h3>Componentes</h3>

          <p>Agrega nodos al diagrama.</p>

          ${Object.entries(ED_TIPOS)

            .map(([tipo, info]) => `

              <button

                class="ed-palette-item"

                data-type="${tipo}"

                onclick="edAgregarNodo(this.dataset.type)"

                ${ED.readonly ? "disabled" : ""}

              >

                <span

                  class="ed-type-icon"

                  style="color:${info.color}"

                >

                  ${edEscape(info.icono)}

                </span>

                ${edEscape(info.nombre)}

              </button>

            `).join("")}


          <div class="ed-palette-help">

            <strong>Cómo conectar</strong>

            <p>

              Selecciona un nodo, presiona

              Conectar y elige el nodo destino.

            </p>

          </div>

        </aside>


        <main class="ed-workspace">

          <div class="ed-toolbar">

            <div class="ed-toolbar-group">

              <button

                class="log-btn log-btn-secondary"

                onclick="edCambiarZoom(-0.1)"

              >−</button>

              <span id="edZoomLabel">100%</span>

              <button

                class="log-btn log-btn-secondary"

                onclick="edCambiarZoom(0.1)"

              >+</button>

              <button

                class="log-btn log-btn-secondary"

                onclick="edRestablecerZoom()"

              >

                100%

              </button>

            </div>

            <div class="ed-toolbar-group">

              <button

                class="log-btn log-btn-secondary"

                onclick="edOrganizarNodos()"

                ${ED.readonly ? "disabled" : ""}

              >

                Organizar

              </button>

              <button

                class="log-btn log-btn-secondary"

                id="edCancelConnection"

                onclick="edCancelarConexion()"

                hidden

              >

                Cancelar conexión

              </button>

            </div>

          </div>

          <div

            class="ed-connection-hint"

            id="edConnectionHint"

            hidden

          >

            Selecciona el nodo de destino.

          </div>

          <div

            id="edViewport"

            class="ed-viewport"

          >

            <div

              id="edCanvasSizer"

              class="ed-canvas-sizer"

            >

              <div

                id="edCanvas"

                class="ed-canvas"

              >

                <svg

                  id="edConnections"

                  class="ed-connections"

                  xmlns="http://www.w3.org/2000/svg"

                ></svg>

                <div

                  id="edNodes"

                  class="ed-nodes"

                ></div>

              </div>

            </div>

          </div>

        </main>


        <aside

          id="edInspector"

          class="ed-inspector"

        ></aside>

      </div>

    </section>

  `;

  document.getElementById("edViewport")

    .addEventListener("click", evento => {

      if (

        evento.target.id === "edCanvas" ||

        evento.target.id === "edNodes" ||

        evento.target.id === "edViewport"

      ) {

        if (!ED.conectando) {

          ED.seleccionado = "";

          edRenderCanvas();

          edRenderInspector();

        }

      }

    });

  edRenderCanvas();

  edRenderInspector();

  edActualizarEstado();

}


/* =========================================
   LIENZO Y DIMENSIONES
========================================= */

function edDimensiones() {

  const ancho = Math.max(

    1000,

    ...ED.nodos.map(n =>

      n.posicion_x + ED_NODE_WIDTH + 200

    )

  );

  const alto = Math.max(

    800,

    ...ED.nodos.map(n =>

      n.posicion_y + ED_NODE_HEIGHT + 200

    )

  );

  return { ancho, alto };

}

function edAplicarZoom() {

  const canvas = document.getElementById(
    "edCanvas"
  );

  const sizer = document.getElementById(
    "edCanvasSizer"
  );

  if (!canvas || !sizer) return;

  const { ancho, alto } = edDimensiones();

  canvas.style.width = ancho + "px";

  canvas.style.height = alto + "px";

  canvas.style.transform =
    `scale(${ED.zoom})`;

  canvas.style.transformOrigin = "0 0";

  sizer.style.width =
    ancho * ED.zoom + "px";

  sizer.style.height =
    alto * ED.zoom + "px";

  const label = document.getElementById(
    "edZoomLabel"
  );

  if (label) {

    label.textContent =
      Math.round(ED.zoom * 100) + "%";

  }

}

function edCambiarZoom(delta) {

  ED.zoom = Math.max(

    0.4,

    Math.min(

      1.8,

      Math.round(
        (ED.zoom + delta) * 100
      ) / 100

    )

  );

  edAplicarZoom();

}

function edRestablecerZoom() {

  ED.zoom = 1;

  edAplicarZoom();

}


/* =========================================
   RENDERIZAR NODOS
========================================= */

function edRenderCanvas() {

  const contenedor = document.getElementById(
    "edNodes"
  );

  if (!contenedor) return;

  edAplicarZoom();

  contenedor.innerHTML = ED.nodos.map(n => {

    const tipo = edTipo(n.tipo);

    const mensaje = edMensaje(n.id_nodo);

    const disparador = edDisparador(n.id_nodo);

    let resumen = n.contenido || "";

    if (n.tipo === "message" && mensaje) {

      resumen = mensaje.contenido;

    }

    if (n.tipo === "trigger" && disparador) {

      resumen = disparador.palabra_clave

        ? "Palabra clave: " +
          disparador.palabra_clave

        : disparador.tipo_disparador;

    }

    return `

      <article

        class="ed-node

          ${ED.seleccionado === n.id_nodo

            ? "ed-node-selected"

            : ""}

          ${ED.conectando === n.id_nodo

            ? "ed-node-connecting"

            : ""}"

        data-node="${edEscape(n.id_nodo)}"

        style="

          left:${n.posicion_x}px;

          top:${n.posicion_y}px;

          width:${ED_NODE_WIDTH}px;

          height:${ED_NODE_HEIGHT}px;

          --node-color:${tipo.color};

        "

      >

        <div class="ed-node-port ed-port-in"></div>

        <div class="ed-node-header">

          <span>${edEscape(tipo.icono)}</span>

          ${edEscape(tipo.nombre)}

        </div>

        <div class="ed-node-title">

          ${edEscape(edTextoCorto(n.titulo, 45))}

        </div>

        <div class="ed-node-summary">

          ${edEscape(edTextoCorto(resumen))}

        </div>

        <div class="ed-node-port ed-port-out"></div>

      </article>

    `;

  }).join("");

  if (!ED.nodos.length) {

    contenedor.innerHTML = `

      <div class="ed-empty-canvas">

        <h3>Comienza tu diagrama</h3>

        <p>

          Agrega un disparador o cualquier

          componente del panel izquierdo.

        </p>

      </div>

    `;

  }

  contenedor.querySelectorAll(".ed-node")

    .forEach(elemento => {

      elemento.addEventListener(

        "pointerdown",

        edIniciarArrastre

      );

      elemento.addEventListener(

        "click",

        evento => {

          evento.stopPropagation();

          if (elemento.dataset.dragged === "1") {

            elemento.dataset.dragged = "0";

            return;

          }

          edSeleccionarNodo(

            elemento.dataset.node

          );

        }

      );

    });

  edRenderConexiones();

  const contador = document.getElementById(
    "edNodeCount"
  );

  if (contador) {

    contador.textContent =

      ED.nodos.length + " nodos · " +

      ED.conexiones.length + " conexiones";

  }

}


/* =========================================
   ARRASTRAR NODOS
========================================= */

function edIniciarArrastre(evento) {

  if (
    !edPuedeEditar() ||
    ED.conectando ||
    evento.button !== 0
  ) return;

  const elemento = evento.currentTarget;

  const nodo = edNodo(
    elemento.dataset.node
  );

  if (!nodo) return;

  const inicioX = evento.clientX;

  const inicioY = evento.clientY;

  const origenX = nodo.posicion_x;

  const origenY = nodo.posicion_y;

  let movido = false;

  elemento.dataset.dragged = "0";

  elemento.setPointerCapture(
    evento.pointerId
  );

  function mover(e) {

    if (!edPuedeEditar()) return;

    const dx =

      (e.clientX - inicioX) / ED.zoom;

    const dy =

      (e.clientY - inicioY) / ED.zoom;

    if (

      Math.abs(dx) > 4 ||

      Math.abs(dy) > 4

    ) {

      movido = true;

    }

    if (!movido) return;

    nodo.posicion_x = Math.max(

      10,

      Math.round(origenX + dx)

    );

    nodo.posicion_y = Math.max(

      10,

      Math.round(origenY + dy)

    );

    elemento.style.left =

      nodo.posicion_x + "px";

    elemento.style.top =

      nodo.posicion_y + "px";

    edAplicarZoom();

    edRenderConexiones();

  }

  function finalizar() {

    elemento.removeEventListener(
      "pointermove",
      mover
    );

    elemento.removeEventListener(
      "pointerup",
      finalizar
    );

    elemento.removeEventListener(
      "pointercancel",
      finalizar
    );

    if (movido) {

      elemento.dataset.dragged = "1";

      edMarcarCambio();

    }

  }

  elemento.addEventListener(
    "pointermove",
    mover
  );

  elemento.addEventListener(
    "pointerup",
    finalizar
  );

  elemento.addEventListener(
    "pointercancel",
    finalizar
  );

}


/* =========================================
   AGREGAR NODOS
========================================= */

function edAgregarNodo(tipo) {

  if (!edPuedeEditar()) return;

  if (!ED_TIPOS[tipo]) return;

  if (ED.nodos.length >= 300) {

    logNotify(
      "Se alcanzó el límite de 300 nodos.",
      "error"
    );

    return;

  }

  const id = edId("NOD");

  const viewport = document.getElementById(
    "edViewport"
  );

  const x = viewport

    ? viewport.scrollLeft / ED.zoom + 60

    : 60;

  const y = viewport

    ? viewport.scrollTop / ED.zoom + 60

    : 60;

  const desplazamiento =
    (ED.nodos.length % 6) * 25;

  const nodo = {

    id_nodo: id,

    id_automatizacion: ED.id,

    tipo,

    titulo: edTipo(tipo).nombre,

    contenido: "",

    posicion_x: Math.round(
      x + desplazamiento
    ),

    posicion_y: Math.round(
      y + desplazamiento
    ),

    configuracion_json: {},

    objetivo: "",

    justificacion: "",

    notas: ""

  };

  ED.nodos.push(nodo);

  if (tipo === "message") {

    ED.mensajes.push({

      id_mensaje: edId("MSG"),

      id_nodo: id,

      id_automatizacion: ED.id,

      id_cliente: ED.registro.id_cliente,

      canal: ED.registro.canal,

      nombre: "Nuevo mensaje",

      contenido: "",

      botones_json: [],

      media_url: "",

      estado: "activo",

      objetivo_mensaje: "",

      estructura_copy_json: [],

      plantilla_copy: "",

      justificacion: "",

      variables_json: []

    });

  }

  if (tipo === "trigger") {

    ED.disparadores.push({

      id_disparador: edId("DIS"),

      id_automatizacion: ED.id,

      id_nodo: id,

      id_publicacion: "",

      tipo_disparador: "comentario",

      palabra_clave: "",

      tipo_coincidencia: "exacta",

      configuracion_json: {},

      estado: "activo"

    });

  }

  ED.seleccionado = id;

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   SELECCIONAR NODO
========================================= */

function edSeleccionarNodo(id) {

  if (!edNodo(id)) return;

  if (ED.conectando) {

    edCompletarConexion(id);

    return;

  }

  ED.seleccionado = id;

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   ELIMINAR NODO
========================================= */

function edEliminarNodo(id) {

  if (!edPuedeEditar()) return;

  const nodo = edNodo(id);

  if (!nodo) return;

  if (!window.confirm(

    "¿Eliminar este nodo y sus conexiones? " +

    "El historial de versiones se conservará."

  )) return;

  ED.nodos = ED.nodos.filter(n =>

    n.id_nodo !== id

  );

  ED.conexiones = ED.conexiones.filter(c =>

    c.nodo_origen !== id &&

    c.nodo_destino !== id

  );

  ED.mensajes = ED.mensajes.filter(m =>

    m.id_nodo !== id

  );

  ED.disparadores = ED.disparadores.filter(d =>

    d.id_nodo !== id

  );

  ED.seleccionado = "";

  ED.conectando = "";

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

  edActualizarConexionUI();

}


/* =========================================
   CONEXIONES ENTRE NODOS
========================================= */

function edIniciarConexion(id) {

  if (!edPuedeEditar()) return;

  if (!edNodo(id)) return;

  ED.conectando = id;

  edActualizarConexionUI();

  edRenderCanvas();

}

function edCancelarConexion() {

  ED.conectando = "";

  edActualizarConexionUI();

  edRenderCanvas();

}

function edActualizarConexionUI() {

  const aviso = document.getElementById(
    "edConnectionHint"
  );

  const boton = document.getElementById(
    "edCancelConnection"
  );

  if (aviso) {

    aviso.hidden = !ED.conectando;

  }

  if (boton) {

    boton.hidden = !ED.conectando;

  }

}

function edCompletarConexion(destino) {

  if (!edPuedeEditar()) return;

  const origen = ED.conectando;

  if (!origen || !edNodo(destino)) return;

  if (origen === destino) {

    logNotify(

      "Selecciona otro nodo como destino.",

      "error"

    );

    return;

  }

  if (ED.conexiones.length >= 300) {

    logNotify(

      "Se alcanzó el límite de conexiones.",

      "error"

    );

    return;

  }

  const existe = ED.conexiones.some(c =>

    c.nodo_origen === origen &&

    c.nodo_destino === destino

  );

  if (existe) {

    logNotify(

      "Esta conexión ya existe.",

      "error"

    );

    edCancelarConexion();

    return;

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

  ED.seleccionado = origen;

  edMarcarCambio();

  edActualizarConexionUI();

  edRenderCanvas();

  edRenderInspector();

}


/* =========================================
   DIBUJAR CONEXIONES SVG
========================================= */

function edRenderConexiones() {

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

  svg.innerHTML = `

    <defs>

      <marker

        id="edArrow"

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

    ${ED.conexiones.map(c => {

      const origen = edNodo(c.nodo_origen);

      const destino = edNodo(c.nodo_destino);

      if (!origen || !destino) return "";

      const x1 = origen.posicion_x +
        ED_NODE_WIDTH / 2;

      const y1 = origen.posicion_y +
        ED_NODE_HEIGHT;

      const x2 = destino.posicion_x +
        ED_NODE_WIDTH / 2;

      const y2 = destino.posicion_y;

      const curva = Math.max(

        50,

        Math.abs(y2 - y1) / 2

      );

      return `

        <path

          d="M ${x1} ${y1}

             C ${x1} ${y1 + curva},

               ${x2} ${y2 - curva},

               ${x2} ${y2}"

          fill="none"

          stroke="#94a3b8"

          stroke-width="2"

          marker-end="url(#edArrow)"

        />

        ${c.etiqueta ? `

          <text

            x="${(x1 + x2) / 2}"

            y="${(y1 + y2) / 2 - 8}"

            text-anchor="middle"

            font-size="11"

            fill="#64748b"

          >

            ${edEscape(

              edTextoCorto(c.etiqueta, 30)

            )}

          </text>

        ` : ""}

      `;

    }).join("")}

  `;

}


/* =========================================
   EDITAR CONEXIONES
========================================= */

function edEditarConexion(id) {

  if (!edPuedeEditar()) return;

  const conexion = ED.conexiones.find(c =>

    c.id_conexion === id

  );

  if (!conexion) return;

  const etiqueta = window.prompt(

    "Nombre o condición de la conexión:",

    conexion.etiqueta || ""

  );

  if (etiqueta === null) return;

  const condicion = window.prompt(

    "Configuración de la condición (JSON):",

    edJsonText(conexion.condicion_json, {})

  );

  if (condicion === null) return;

  try {

    const datos = JSON.parse(
      condicion || "{}"
    );

    if (

      !datos ||

      typeof datos !== "object" ||

      Array.isArray(datos)

    ) {

      throw new Error(
        "La condición debe ser un objeto JSON."
      );

    }

    conexion.etiqueta = etiqueta;

    conexion.condicion_json = datos;

    edMarcarCambio();

    edRenderConexiones();

    edRenderInspector();

  } catch (error) {

    logNotify(error.message, "error");

  }

}

function edEliminarConexion(id) {

  if (!edPuedeEditar()) return;

  if (!window.confirm(

    "¿Eliminar esta conexión?"

  )) return;

  ED.conexiones = ED.conexiones.filter(c =>

    c.id_conexion !== id

  );

  edMarcarCambio();

  edRenderConexiones();

  edRenderInspector();

}


/* =========================================
   ORGANIZACIÓN AUTOMÁTICA
========================================= */

function edOrganizarNodos() {

  if (!edPuedeEditar()) return;

  if (!ED.nodos.length) return;

  if (!window.confirm(

    "¿Reorganizar los nodos automáticamente?"

  )) return;

  const niveles = new Map();

  const visitados = new Set();

  const entrantes = new Set(

    ED.conexiones.map(c => c.nodo_destino)

  );

  const raices = ED.nodos.filter(n =>

    !entrantes.has(n.id_nodo)

  );

  function visitar(id, nivel) {

    if (visitados.has(id)) return;

    visitados.add(id);

    niveles.set(id, nivel);

    ED.conexiones

      .filter(c => c.nodo_origen === id)

      .forEach(c =>

        visitar(c.nodo_destino, nivel + 1)

      );

  }

  raices.forEach(n =>

    visitar(n.id_nodo, 0)

  );

  ED.nodos.forEach(n => {

    if (!visitados.has(n.id_nodo)) {

      visitar(n.id_nodo, 0);

    }

  });

  const columnas = new Map();

  ED.nodos.forEach(n => {

    const nivel = niveles.get(n.id_nodo) || 0;

    const columna = columnas.get(nivel) || 0;

    n.posicion_x = 60 + columna * 300;

    n.posicion_y = 60 + nivel * 180;

    columnas.set(nivel, columna + 1);

  });

  edMarcarCambio();

  edRenderCanvas();

}


/* =========================================
   CAMPOS DEL INSPECTOR
========================================= */

function edCampoTexto(
  etiqueta,
  grupo,
  campo,
  valor,
  multilinea = false,
  placeholder = ""
) {

  const disabled = ED.readonly
    ? "disabled"
    : "";

  const atributos = `

    class="log-input"

    data-group="${grupo}"

    data-field="${campo}"

    placeholder="${edEscape(placeholder)}"

    oninput="edActualizarCampo(this)"

    ${disabled}

  `;

  return `

    <label class="ed-field">

      <span>${edEscape(etiqueta)}</span>

      ${multilinea ? `

        <textarea

          ${atributos}

          rows="4"

        >${edEscape(valor ?? "")}</textarea>

      ` : `

        <input

          ${atributos}

          value="${edEscape(valor ?? "")}"

        >

      `}

    </label>

  `;

}

function edCampoSelect(
  etiqueta,
  grupo,
  campo,
  valor,
  opciones
) {

  return `

    <label class="ed-field">

      <span>${edEscape(etiqueta)}</span>

      <select

        class="log-input"

        data-group="${grupo}"

        data-field="${campo}"

        onchange="edActualizarCampo(this)"

        ${ED.readonly ? "disabled" : ""}

      >

        ${opciones.map(opcion => {

          const v = typeof opcion === "string"

            ? opcion

            : opcion.valor;

          const nombre =

            typeof opcion === "string"

              ? opcion

              : opcion.nombre;

          return `

            <option

              value="${edEscape(v)}"

              ${valor === v ? "selected" : ""}

            >

              ${edEscape(nombre)}

            </option>

          `;

        }).join("")}

      </select>

    </label>

  `;

}

function edCampoJson(
  etiqueta,
  grupo,
  campo,
  valor,
  defecto
) {

  return `

    <label class="ed-field">

      <span>${edEscape(etiqueta)}</span>

      <textarea

        class="log-input ed-json-input"

        data-group="${grupo}"

        data-field="${campo}"

        data-json-type="${

          Array.isArray(defecto)

            ? "array"

            : "object"

        }"

        oninput="edActualizarCampo(this)"

        rows="5"

        spellcheck="false"

        ${ED.readonly ? "disabled" : ""}

      >${edEscape(

        edJsonText(valor, defecto)

      )}</textarea>

      <small class="ed-json-error" hidden></small>

    </label>

  `;

}


/* =========================================
   INSPECTOR DE NODOS
========================================= */

function edRenderInspector() {

  const inspector = document.getElementById(
    "edInspector"
  );

  if (!inspector) return;

  const nodo = edNodo(ED.seleccionado);

  if (!nodo) {

    inspector.innerHTML = `

      <div class="ed-inspector-empty">

        <h3>Documentación de la lógica</h3>

        <p>

          Selecciona un nodo para editar

          su contenido y configuración.

        </p>

        <hr>

        <h4>Objetivo</h4>

        <p>${edEscape(

          ED.registro.objetivo || "Sin definir"

        )}</p>

        <h4>Estrategia</h4>

        <p>${edEscape(

          ED.registro.estrategia || "Sin definir"

        )}</p>

        <h4>Requisitos</h4>

        <p>${edEscape(

          ED.registro.requisitos || "Sin definir"

        )}</p>

      </div>

    `;

    return;

  }

  const tipo = edTipo(nodo.tipo);

  inspector.innerHTML = `

    <div class="ed-inspector-header">

      <span

        class="ed-inspector-type"

        style="color:${tipo.color}"

      >

        ${edEscape(tipo.icono)}

        ${edEscape(tipo.nombre)}

      </span>

      <h3>Propiedades del nodo</h3>

    </div>

    <div class="ed-inspector-body">

      <section class="ed-inspector-section">

        <h4>Información general</h4>

        ${edCampoTexto(

          "Título del nodo",

          "nodo",

          "titulo",

          nodo.titulo

        )}

        ${nodo.tipo !== "message" ? edCampoTexto(

          "Contenido o descripción",

          "nodo",

          "contenido",

          nodo.contenido,

          true

        ) : ""}

      </section>


      ${nodo.tipo === "message"

        ? edRenderMensaje(nodo)

        : ""}


      ${nodo.tipo === "trigger"

        ? edRenderDisparador(nodo)

        : ""}


      <section class="ed-inspector-section">

        <h4>Documentación estratégica</h4>

        ${edCampoTexto(

          "Objetivo del nodo",

          "nodo",

          "objetivo",

          nodo.objetivo,

          true,

          "¿Qué debe conseguir este paso?"

        )}

        ${edCampoTexto(

          "Justificación",

          "nodo",

          "justificacion",

          nodo.justificacion,

          true,

          "¿Por qué existe este paso?"

        )}

        ${edCampoTexto(

          "Notas adicionales",

          "nodo",

          "notas",

          nodo.notas,

          true

        )}

      </section>


      <details class="ed-inspector-section">

        <summary>Configuración técnica</summary>

        ${edCampoJson(

          "Configuración del nodo",

          "nodo",

          "configuracion_json",

          nodo.configuracion_json,

          {}

        )}

      </details>


      ${edRenderListaConexiones(nodo.id_nodo)}


      ${!ED.readonly ? `

        <div class="ed-inspector-actions">

          <button

            class="log-btn log-btn-primary"

            onclick="edIniciarConexion(ED.seleccionado)"

          >

            Conectar con otro nodo

          </button>

          <button

            class="log-btn ed-btn-danger"

            onclick="edEliminarNodo(ED.seleccionado)"

          >

            Eliminar nodo

          </button>

        </div>

      ` : ""}

    </div>

  `;

}


/* =========================================
   DOCUMENTACIÓN DE MENSAJES
========================================= */

function edRenderMensaje(nodo) {

  const mensaje = edMensaje(nodo.id_nodo);

  if (!mensaje) {

    return `

      <section class="ed-inspector-section">

        <p>Este nodo no tiene mensaje asociado.</p>

        ${!ED.readonly ? `

          <button

            class="log-btn log-btn-secondary"

            onclick="edCrearMensajeAsociado()"

          >

            Agregar mensaje

          </button>

        ` : ""}

      </section>

    `;

  }

  return `

    <section class="ed-inspector-section">

      <h4>Mensaje y copy</h4>

      ${edCampoTexto(

        "Nombre del mensaje",

        "mensaje",

        "nombre",

        mensaje.nombre

      )}

      ${edCampoSelect(

        "Canal",

        "mensaje",

        "canal",

        mensaje.canal,

        LOG.canales

      )}

      ${edCampoTexto(

        "Copy completo",

        "mensaje",

        "contenido",

        mensaje.contenido,

        true,

        "Escribe el mensaje exacto."

      )}

      ${edCampoTexto(

        "Objetivo del mensaje",

        "mensaje",

        "objetivo_mensaje",

        mensaje.objetivo_mensaje,

        true

      )}

    </section>


    <section class="ed-inspector-section">

      <h4>Estructura del copy</h4>

      <p class="ed-section-hint">

        Documenta los bloques que componen

        el mensaje y su función.

      </p>

      <div id="edCopyStructure">

        ${edRenderListaMensaje(

          "estructura_copy_json"

        )}

      </div>

      ${!ED.readonly ? `

        <button

          class="log-btn log-btn-secondary"

          onclick="edAgregarItemMensaje('estructura_copy_json')"

        >

          + Agregar bloque

        </button>

      ` : ""}

      ${edCampoTexto(

        "Plantilla reutilizable",

        "mensaje",

        "plantilla_copy",

        mensaje.plantilla_copy,

        true,

        "Ej. Hola [NOMBRE], descubre [BENEFICIO]."

      )}

      ${edCampoTexto(

        "Justificación del copy",

        "mensaje",

        "justificacion",

        mensaje.justificacion,

        true

      )}

    </section>


    <section class="ed-inspector-section">

      <h4>Variables dinámicas</h4>

      <div id="edVariables">

        ${edRenderListaMensaje(

          "variables_json"

        )}

      </div>

      ${!ED.readonly ? `

        <button

          class="log-btn log-btn-secondary"

          onclick="edAgregarItemMensaje('variables_json')"

        >

          + Agregar variable

        </button>

      ` : ""}

    </section>


    <section class="ed-inspector-section">

      <h4>Botones y acciones</h4>

      <div id="edButtons">

        ${edRenderListaMensaje(

          "botones_json"

        )}

      </div>

      ${!ED.readonly ? `

        <button

          class="log-btn log-btn-secondary"

          onclick="edAgregarItemMensaje('botones_json')"

        >

          + Agregar botón

        </button>

      ` : ""}

      ${edCampoTexto(

        "URL de recurso multimedia",

        "mensaje",

        "media_url",

        mensaje.media_url,

        false,

        "https://..."

      )}

    </section>

  `;

}

function edCrearMensajeAsociado() {

  if (!edPuedeEditar()) return;

  const nodo = edNodo(ED.seleccionado);

  if (

    !nodo ||

    nodo.tipo !== "message" ||

    edMensaje(nodo.id_nodo)

  ) return;

  ED.mensajes.push({

    id_mensaje: edId("MSG"),

    id_nodo: nodo.id_nodo,

    id_automatizacion: ED.id,

    id_cliente: ED.registro.id_cliente,

    canal: ED.registro.canal,

    nombre: nodo.titulo,

    contenido: nodo.contenido || "",

    botones_json: [],

    media_url: "",

    estado: "activo",

    objetivo_mensaje: "",

    estructura_copy_json: [],

    plantilla_copy: "",

    justificacion: "",

    variables_json: []

  });

  edMarcarCambio();

  edRenderInspector();

}


/* =========================================
   ESTRUCTURAS, VARIABLES Y BOTONES
========================================= */

const ED_LISTAS_MENSAJE = {

  estructura_copy_json: {

    campos: [

      ["tipo", "Bloque del copy"],

      ["objetivo", "Función del bloque"],

      ["contenido", "Fragmento del mensaje"]

    ],

    nuevo: {

      tipo: "",

      objetivo: "",

      contenido: ""

    }

  },

  variables_json: {

    campos: [

      ["nombre", "Nombre de la variable"],

      ["descripcion", "Descripción"],

      ["ejemplo", "Ejemplo"]

    ],

    nuevo: {

      nombre: "",

      descripcion: "",

      ejemplo: ""

    }

  },

  botones_json: {

    campos: [

      ["texto", "Texto del botón"],

      ["tipo", "Tipo de acción"],

      ["url", "URL o destino"]

    ],

    nuevo: {

      texto: "",

      tipo: "url",

      url: ""

    }

  }

};

function edObtenerListaMensaje(campo) {

  const mensaje = edMensaje(ED.seleccionado);

  if (!mensaje || !ED_LISTAS_MENSAJE[campo]) {

    return [];

  }

  const lista = edJson(

    mensaje[campo],

    []

  );

  if (!Array.isArray(lista)) {

    throw new Error(

      "La lista " + campo + " no es válida."

    );

  }

  return lista;

}

function edRenderListaMensaje(campo) {

  const config = ED_LISTAS_MENSAJE[campo];

  let lista;

  try {

    lista = edObtenerListaMensaje(campo);

  } catch (error) {

    return `<p>${edEscape(error.message)}</p>`;

  }

  if (!lista.length) {

    return `

      <p class="ed-list-empty">

        No hay elementos registrados.

      </p>

    `;

  }

  return lista.map((item, indice) => `

    <div class="ed-list-item">

      <div class="ed-list-item-header">

        <strong>Elemento ${indice + 1}</strong>

        ${!ED.readonly ? `

          <button

            class="ed-remove-item"

            onclick="edEliminarItemMensaje(

              '${campo}',

              ${indice}

            )"

          >

            ×

          </button>

        ` : ""}

      </div>

      ${config.campos.map(([clave, etiqueta]) => `

        <label class="ed-field">

          <span>${edEscape(etiqueta)}</span>

          <textarea

            class="log-input"

            rows="2"

            data-list="${campo}"

            data-index="${indice}"

            data-key="${clave}"

            oninput="edActualizarItemMensaje(this)"

            ${ED.readonly ? "disabled" : ""}

          >${edEscape(item?.[clave] ?? "")}</textarea>

        </label>

      `).join("")}

    </div>

  `).join("");

}

function edAgregarItemMensaje(campo) {

  if (!edPuedeEditar()) return;

  const mensaje = edMensaje(ED.seleccionado);

  const config = ED_LISTAS_MENSAJE[campo];

  if (!mensaje || !config) return;

  const lista = edObtenerListaMensaje(campo);

  if (lista.length >= 300) {

    logNotify(

      "Se alcanzó el límite de elementos.",

      "error"

    );

    return;

  }

  const nuevo = { ...config.nuevo };

  if (campo === "estructura_copy_json") {

    nuevo.orden = lista.length + 1;

  }

  lista.push(nuevo);

  mensaje[campo] = lista;

  edMarcarCambio();

  edRenderInspector();

}

function edActualizarItemMensaje(elemento) {

  if (!edPuedeEditar()) return;

  const campo = elemento.dataset.list;

  const indice = Number(elemento.dataset.index);

  const clave = elemento.dataset.key;

  const config = ED_LISTAS_MENSAJE[campo];

  if (!config?.campos.some(c => c[0] === clave)) {

    return;

  }

  const mensaje = edMensaje(ED.seleccionado);

  if (!mensaje) return;

  const lista = edObtenerListaMensaje(campo);

  if (!lista[indice]) return;

  lista[indice] = {

    ...lista[indice],

    [clave]: elemento.value

  };

  mensaje[campo] = lista;

  edMarcarCambio();

}

function edEliminarItemMensaje(campo, indice) {

  if (!edPuedeEditar()) return;

  const mensaje = edMensaje(ED.seleccionado);

  if (!mensaje) return;

  const lista = edObtenerListaMensaje(campo);

  lista.splice(indice, 1);

  if (campo === "estructura_copy_json") {

    lista.forEach((item, i) => {

      item.orden = i + 1;

    });

  }

  mensaje[campo] = lista;

  edMarcarCambio();

  edRenderInspector();

}


/* =========================================
   DOCUMENTACIÓN DE DISPARADORES
========================================= */

function edRenderDisparador(nodo) {

  const disparador = edDisparador(nodo.id_nodo);

  if (!disparador) {

    return `

      <section class="ed-inspector-section">

        <p>No hay disparador asociado.</p>

        ${!ED.readonly ? `

          <button

            class="log-btn log-btn-secondary"

            onclick="edCrearDisparadorAsociado()"

          >

            Agregar disparador

          </button>

        ` : ""}

      </section>

    `;

  }

  const tipos = [

    "comentario",

    "mensaje_directo",

    "nuevo_seguidor",

    "palabra_clave",

    "enlace",

    "formulario",

    "webhook",

    "manual",

    "otro"

  ];

  if (!tipos.includes(disparador.tipo_disparador)) {

    tipos.push(disparador.tipo_disparador);

  }

  const publicaciones = [

    {

      valor: "",

      nombre: "Sin publicación asociada"

    },

    ...LOG.publicaciones.map(p => ({

      valor: p.id_publicacion,

      nombre: p.titulo

    }))

  ];

  if (

    disparador.id_publicacion &&

    !publicaciones.some(p =>

      p.valor === disparador.id_publicacion

    )

  ) {

    publicaciones.push({

      valor: disparador.id_publicacion,

      nombre: "Publicación no disponible"

    });

  }

  return `

    <section class="ed-inspector-section">

      <h4>Configuración del disparador</h4>

      ${edCampoSelect(

        "Tipo de disparador",

        "disparador",

        "tipo_disparador",

        disparador.tipo_disparador,

        tipos

      )}

      ${edCampoTexto(

        "Palabra clave",

        "disparador",

        "palabra_clave",

        disparador.palabra_clave,

        false,

        "Ej. GRITOS"

      )}

      ${edCampoSelect(

        "Tipo de coincidencia",

        "disparador",

        "tipo_coincidencia",

        disparador.tipo_coincidencia,

        [

          ...new Set([

            "exacta",

            "contiene",

            "cualquiera",

            disparador.tipo_coincidencia

          ].filter(Boolean))

        ]

      )}

      ${edCampoSelect(

        "Publicación asociada",

        "disparador",

        "id_publicacion",

        disparador.id_publicacion || "",

        publicaciones

      )}

      ${edCampoSelect(

        "Estado",

        "disparador",

        "estado",

        disparador.estado,

        ["activo", "pausado"]

      )}

      ${edCampoJson(

        "Configuración adicional",

        "disparador",

        "configuracion_json",

        disparador.configuracion_json,

        {}

      )}

    </section>

  `;

}

function edCrearDisparadorAsociado() {

  if (!edPuedeEditar()) return;

  const nodo = edNodo(ED.seleccionado);

  if (

    !nodo ||

    nodo.tipo !== "trigger" ||

    edDisparador(nodo.id_nodo)

  ) return;

  ED.disparadores.push({

    id_disparador: edId("DIS"),

    id_nodo: nodo.id_nodo,

    id_automatizacion: ED.id,

    id_publicacion: "",

    tipo_disparador: "comentario",

    palabra_clave: "",

    tipo_coincidencia: "exacta",

    configuracion_json: {},

    estado: "activo"

  });

  edMarcarCambio();

  edRenderInspector();

}


/* =========================================
   LISTADO DE CONEXIONES DEL NODO
========================================= */

function edRenderListaConexiones(id) {

  const conexiones = ED.conexiones.filter(c =>

    c.nodo_origen === id ||

    c.nodo_destino === id

  );

  return `

    <section class="ed-inspector-section">

      <h4>Conexiones</h4>

      ${!conexiones.length

        ? "<p>No hay conexiones.</p>"

        : conexiones.map(c => {

          const salida = c.nodo_origen === id;

          const otro = edNodo(

            salida

              ? c.nodo_destino

              : c.nodo_origen

          );

          return `

            <div class="ed-connection-item">

              <div>

                <small>

                  ${salida ? "Salida" : "Entrada"}

                </small>

                <strong>

                  ${edEscape(

                    otro?.titulo || "Nodo no disponible"

                  )}

                </strong>

                <span>

                  ${edEscape(c.etiqueta || "")}

                </span>

              </div>

              ${!ED.readonly ? `

                <div class="ed-connection-actions">

                  <button

                    class="log-action"

                    data-id="${edEscape(c.id_conexion)}"

                    onclick="edEditarConexion(this.dataset.id)"

                  >

                    Editar

                  </button>

                  <button

                    class="log-action"

                    data-id="${edEscape(c.id_conexion)}"

                    onclick="edEliminarConexion(this.dataset.id)"

                  >

                    Quitar

                  </button>

                </div>

              ` : ""}

            </div>

          `;

        }).join("")}

    </section>

  `;

}


/* =========================================
   ACTUALIZAR PROPIEDADES
========================================= */

function edActualizarCampo(elemento) {

  if (!edPuedeEditar()) return;

  const grupo = elemento.dataset.group;

  const campo = elemento.dataset.field;

  let registro = null;

  if (grupo === "nodo") {

    registro = edNodo(ED.seleccionado);

  }

  if (grupo === "mensaje") {

    registro = edMensaje(ED.seleccionado);

  }

  if (grupo === "disparador") {

    registro = edDisparador(ED.seleccionado);

  }

  if (!registro || !campo) return;

  let valor = elemento.value;

  if (elemento.dataset.jsonType) {

    const errorBox = elemento.parentElement

      .querySelector(".ed-json-error");

    try {

      const parsed = JSON.parse(valor);

      const esArray =

        elemento.dataset.jsonType === "array";

      if (

        esArray

          ? !Array.isArray(parsed)

          : !parsed ||

            typeof parsed !== "object" ||

            Array.isArray(parsed)

      ) {

        throw new Error(

          "Formato JSON incorrecto."

        );

      }

      valor = parsed;

      elemento.classList.remove("ed-invalid");

      if (errorBox) errorBox.hidden = true;

    } catch (error) {

      elemento.classList.add("ed-invalid");

      if (errorBox) {

        errorBox.textContent =

          "JSON inválido. Corrige este campo.";

        errorBox.hidden = false;

      }

      // Conserva el texto inválido para impedir
      // que se guarde accidentalmente.

      registro[campo] = elemento.value;

      edMarcarCambio();

      return;

    }

  }

  registro[campo] = valor;

  if (

    grupo === "mensaje" &&

    campo === "contenido"

  ) {

    const nodo = edNodo(ED.seleccionado);

    if (nodo) nodo.contenido = valor;

  }

  edMarcarCambio();

  edRenderCanvas();

}


/* =========================================
   VALIDACIONES ANTES DEL GUARDADO
========================================= */

function edValidarDiagrama() {

  if (ED.nodos.length > 300) {

    throw new Error("Demasiados nodos.");

  }

  const ids = new Set(

    ED.nodos.map(n => n.id_nodo)

  );

  ED.nodos.forEach(n => {

    if (!String(n.titulo || "").trim()) {

      throw new Error(

        "Todos los nodos necesitan un título."

      );

    }

    const config = edJson(

      n.configuracion_json,

      {}

    );

    if (

      !config ||

      typeof config !== "object" ||

      Array.isArray(config)

    ) {

      throw new Error(

        "Configuración inválida: " + n.titulo

      );

    }

  });

  ED.conexiones.forEach(c => {

    if (

      !ids.has(c.nodo_origen) ||

      !ids.has(c.nodo_destino)

    ) {

      throw new Error(

        "Existe una conexión sin nodo válido."

      );

    }

    edJson(c.condicion_json, {});

  });

  ED.mensajes.forEach(m => {

    if (!ids.has(m.id_nodo)) {

      throw new Error(

        "Existe un mensaje sin nodo."

      );

    }

    if (!String(m.nombre || "").trim()) {

      throw new Error(

        "Todos los mensajes necesitan un nombre."

      );

    }

    [

      "estructura_copy_json",

      "variables_json",

      "botones_json"

    ].forEach(campo => {

      if (!Array.isArray(

        edJson(m[campo], [])

      )) {

        throw new Error(

          "Lista inválida: " + campo

        );

      }

    });

  });

  ED.disparadores.forEach(d => {

    if (

      edNodo(d.id_nodo)?.tipo !== "trigger"

    ) {

      throw new Error(

        "Disparador sin nodo válido."

      );

    }

    if (!String(

      d.tipo_disparador || ""

    ).trim()) {

      throw new Error(

        "Define el tipo de disparador."

      );

    }

    const config = edJson(

      d.configuracion_json,

      {}

    );

    if (

      !config ||

      typeof config !== "object" ||

      Array.isArray(config)

    ) {

      throw new Error(

        "Configuración de disparador inválida."

      );

    }

  });

  if (

    ED.conexiones.length > 300 ||

    ED.mensajes.length > 300 ||

    ED.disparadores.length > 300

  ) {

    throw new Error(

      "Se superó el límite de registros."

    );

  }

}


/* =========================================
   GUARDAR NUEVA VERSIÓN
========================================= */

async function edGuardar() {

  if (!edPuedeEditar() || !ED.dirty) return;

  try {

    edValidarDiagrama();

  } catch (error) {

    logNotify(

      "Revisa el diagrama: " + error.message,

      "error"

    );

    return;

  }

  const descripcion = window.prompt(

    "Describe los cambios de esta versión:",

    ED.version === 0

      ? "Primera versión del diagrama"

      : "Actualización del diagrama"

  );

  if (descripcion === null) return;

  const requestId = ED.requestId;

  const id = ED.id;

  ED.saving = true;

  edActualizarEstado();

  const payload = {

    id_automatizacion: id,

    version_esperada: ED.version,

    descripcion_cambio:

      descripcion.trim() || "Guardado de diagrama",

    nodos: ED.nodos,

    conexiones: ED.conexiones,

    mensajes: ED.mensajes,

    disparadores: ED.disparadores

  };

  try {

    const resultado = await logAPI(

      "automatizaciones.guardar",

      payload

    );

    if (

      requestId !== ED.requestId ||

      !edActivo()

    ) return;

    if (

      resultado?.id_automatizacion !== id ||

      Number(resultado.version_actual) !==

        ED.version + 1

    ) {

      throw new Error(

        "Respuesta de guardado inesperada. " +

        "Verifica el historial antes de reintentar."

      );

    }

    ED.version = Number(

      resultado.version_actual

    );

    ED.registro.version_actual = ED.version;

    ED.registro.actualizado_en =

      new Date().toISOString();

    logActualizarRegistro({

      ...ED.registro

    });

    ED.dirty = false;

    const version = document.getElementById(

      "edVersion"

    );

    if (version) {

      version.textContent = "V" + ED.version;

    }

    logNotify(

      "Versión " + ED.version +

      " guardada correctamente."

    );

  } catch (error) {

    if (

      requestId !== ED.requestId ||

      !edActivo()

    ) return;

    if (

      /CONFLICTO_VERSION/i.test(error.message)

    ) {

      logNotify(

        "Otra versión fue guardada. " +

        "Tus cambios locales se conservaron. " +

        "Revisa el historial antes de continuar.",

        "error"

      );

    } else {

      logNotify(error.message, "error");

    }

  } finally {

    if (requestId === ED.requestId) {

      ED.saving = false;

      edActualizarEstado();

    }

  }

}


/* =========================================
   HISTORIAL DE VERSIONES
========================================= */

async function edAbrirHistorial() {

  if (!edActivo() || ED.saving) return;

  edCerrarHistorial();

  const requestId = ED.requestId;

  const dialog = document.createElement(
    "dialog"
  );

  dialog.id = "edHistoryDialog";

  dialog.className = "log-dialog ed-history-dialog";

  dialog.innerHTML = `

    <div class="log-dialog-header">

      <div>

        <h2>Historial de versiones</h2>

        <p>${edEscape(ED.registro.nombre)}</p>

      </div>

      <button

        class="log-close"

        onclick="edCerrarHistorial()"

      >×</button>

    </div>

    <div

      id="edHistoryBody"

      class="log-form-body"

    >

      <p>Cargando historial...</p>

    </div>

  `;

  document.body.appendChild(dialog);

  dialog.addEventListener(

    "cancel",

    evento => {

      evento.preventDefault();

      edCerrarHistorial();

    }

  );

  dialog.showModal();

  try {

    const versiones = await logAPI(

      "versiones.listar",

      {

        id_automatizacion: ED.id

      }

    );

    if (

      requestId !== ED.requestId ||

      !dialog.isConnected ||

      !edActivo()

    ) return;

    if (!Array.isArray(versiones)) {

      throw new Error(

        "Historial no disponible."

      );

    }

    const cuerpo = dialog.querySelector(

      "#edHistoryBody"

    );

    cuerpo.innerHTML = versiones.length

      ? versiones.map(v => `

        <article class="ed-version-item">

          <div>

            <strong>

              Versión ${Number(v.numero_version)}

            </strong>

            <p>

              ${edEscape(v.descripcion_cambio || "")}

            </p>

            <small>

              ${edEscape(

                logFecha(v.creado_en)

              )}

            </small>

          </div>

          <button

            class="log-btn log-btn-secondary"

            data-id="${edEscape(v.id_version)}"

            onclick="edVerVersion(this.dataset.id)"

          >

            Ver versión

          </button>

        </article>

      `).join("")

      : "<p>Todavía no hay versiones guardadas.</p>";

  } catch (error) {

    if (dialog.isConnected) {

      dialog.querySelector(

        "#edHistoryBody"

      ).textContent = error.message;

    }

  }

}

function edCerrarHistorial() {

  const dialog = document.getElementById(

    "edHistoryDialog"

  );

  if (!dialog) return;

  if (dialog.open) dialog.close();

  dialog.remove();

}


/* =========================================
   CONSULTAR SNAPSHOT HISTÓRICO
========================================= */

async function edVerVersion(idVersion) {

  if (!edActivo()) return;

  const dialog = document.getElementById(

    "edHistoryDialog"

  );

  if (!dialog) return;

  const requestId = ED.requestId;

  const cuerpo = dialog.querySelector(

    "#edHistoryBody"

  );

  cuerpo.textContent = "Cargando versión...";

  try {

    const resultado = await logAPI(

      "versiones.obtener",

      {

        id_automatizacion: ED.id,

        id_version: idVersion

      }

    );

    if (

      requestId !== ED.requestId ||

      !dialog.isConnected ||

      !edActivo()

    ) return;

    const snapshot = resultado.snapshot;

    if (!snapshot) {

      throw new Error(

        "No se encontró la información histórica."

      );

    }

    cuerpo.innerHTML = `

      <button

        class="log-btn log-btn-secondary"

        onclick="edAbrirHistorial()"

      >

        ← Volver al historial

      </button>

      <h3>

        Versión ${Number(resultado.numero_version)}

      </h3>

      <p>

        ${edEscape(resultado.descripcion_cambio || "")}

      </p>

      <div class="ed-history-metrics">

        <span>

          ${(snapshot.nodos || []).length} nodos

        </span>

        <span>

          ${(snapshot.conexiones || []).length}

          conexiones

        </span>

        <span>

          ${(snapshot.mensajes || []).length}

          mensajes

        </span>

      </div>

      <h4>Información estratégica</h4>

      <p>${edEscape(

        snapshot.automatizacion?.objetivo || ""

      )}</p>

      <p>${edEscape(

        snapshot.automatizacion?.estrategia || ""

      )}</p>

      <h4>Nodos documentados</h4>

      ${(snapshot.nodos || []).map(n => `

        <details class="ed-history-node">

          <summary>

            ${edEscape(edTipo(n.tipo).nombre)}

            · ${edEscape(n.titulo)}

          </summary>

          <p>${edEscape(n.contenido || "")}</p>

          <p>${edEscape(n.objetivo || "")}</p>

          <p>${edEscape(n.justificacion || "")}</p>

          <p>${edEscape(n.notas || "")}</p>

        </details>

      `).join("")}

      <h4>Mensajes documentados</h4>

      ${(snapshot.mensajes || []).map(m => `

        <details class="ed-history-node">

          <summary>

            ${edEscape(m.nombre)}

          </summary>

          <h5>Copy completo</h5>

          <pre>${edEscape(m.contenido || "")}</pre>

          <h5>Objetivo</h5>

          <p>${edEscape(m.objetivo_mensaje || "")}</p>

          <h5>Estructura del copy</h5>

          <pre>${edEscape(

            edJsonText(m.estructura_copy_json, [])

          )}</pre>

          <h5>Plantilla reutilizable</h5>

          <pre>${edEscape(m.plantilla_copy || "")}</pre>

          <h5>Justificación</h5>

          <p>${edEscape(m.justificacion || "")}</p>

          <h5>Variables</h5>

          <pre>${edEscape(

            edJsonText(m.variables_json, [])

          )}</pre>

          <h5>Botones</h5>

          <pre>${edEscape(

            edJsonText(m.botones_json, [])

          )}</pre>

        </details>

      `).join("")}

      <details class="ed-history-node">

        <summary>Snapshot técnico completo</summary>

        <pre>${edEscape(

          JSON.stringify(snapshot, null, 2)

        )}</pre>

      </details>

    `;

  } catch (error) {

    if (dialog.isConnected) {

      cuerpo.textContent = error.message;

    }

  }

}


/* =========================================
   FIN DE EDITOR.JS
   AUTOMATION HUB V2.1
========================================= */
