
/**
 * AUTOMATION HUB
 * EDITOR MESSAGES V1.4
 * Mensajes visuales y botones interactivos
 * Compatible con Conditions V1.3
 */

const EDM = {
  color: "#2563eb",
  maxBotones: 20,
  tipos: {
    url: "Abrir enlace",
    flujo: "Continuar flujo",
    respuesta_rapida: "Respuesta rápida",
    accion: "Ejecutar acción"
  }
};


/* =========================================
   ESTILOS
========================================= */

function edmInstalarEstilos() {

  if (document.getElementById("edmStyles")) return;

  const style = document.createElement("style");

  style.id = "edmStyles";

  style.textContent = `

    .ed-node.edm-message {
      height: auto !important;
      min-height: 104px;
      overflow: visible !important;
      padding-bottom: 12px;
    }

    .edm-message .ed-node-summary {
      display: none;
    }

    .edm-copy {
      margin-top: 12px;
      padding: 12px;
      border-radius: 8px;
      background: #f1f5f9;
      color: #334155;
      font-size: 12px;
      line-height: 1.6;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      cursor: text;
      max-height: 280px;
      overflow-y: auto;
    }

    .edm-copy-empty {
      color: #94a3b8;
      font-style: italic;
    }

    .edm-buttons {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-top: 10px;
    }

    .edm-button-row {
      position: relative;
      border: 1px solid #bfdbfe;
      border-radius: 7px;
      background: #eff6ff;
      padding: 9px 8px;
      color: #2563eb;
    }

    .edm-button-text {
      text-align: center;
      font-size: 12px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .edm-button-type {
      text-align: center;
      color: #64748b;
      font-size: 10px;
      margin-top: 4px;
    }

    .edm-button-actions {
      display: flex;
      justify-content: center;
      gap: 5px;
      margin-top: 5px;
    }

    .edm-action {
      border: 0;
      border-radius: 4px;
      padding: 3px 6px;
      background: transparent;
      color: #64748b;
      font-size: 13px;
      cursor: pointer;
    }

    .edm-action:hover {
      background: #dbeafe;
      color: #2563eb;
    }

    .edm-action-danger:hover {
      background: #fee2e2;
      color: #dc2626;
    }

    .edm-action:disabled {
      opacity: .3;
      cursor: default;
    }

    .edm-port {
      position: absolute;
      right: -23px;
      top: calc(50% - 8px);
      width: 16px;
      height: 16px;
      box-sizing: border-box;
      border: 2px solid #2563eb;
      border-radius: 50%;
      background: white;
      cursor: crosshair;
      touch-action: none;
      pointer-events: auto;
      z-index: 12;
    }

    .edm-port:hover {
      background: #2563eb;
      box-shadow: 0 0 0 5px #2563eb26;
    }

    .edm-port-connected {
      background: #2563eb;
    }

    .edm-add {
      width: 100%;
      border: 1px dashed #cbd5e1;
      background: white;
      color: #64748b;
      padding: 9px;
      border-radius: 6px;
      font-size: 12px;
      cursor: pointer;
    }

    .edm-add:hover {
      background: #eff6ff;
      border-color: #2563eb;
      color: #2563eb;
    }

    .edm-general-output {
      position: relative;
      margin-top: 12px;
      padding: 8px 0 3px;
      border-top: 1px solid #e2e8f0;
      text-align: right;
      font-size: 11px;
      color: #64748b;
    }

    .edm-general-output .edm-port {
      border-color: #94a3b8;
    }

    .edm-dialog {
      width: min(480px, calc(100vw - 32px));
    }

    .edm-dialog textarea {
      resize: vertical;
    }

    .edm-inspector-button {
      border: 1px solid #e2e8f0;
      border-left: 3px solid #2563eb;
      border-radius: 7px;
      padding: 10px;
      margin-bottom: 8px;
    }

    .edm-inspector-button strong {
      color: #2563eb;
      overflow-wrap: anywhere;
    }

    .edm-inspector-url {
      font-size: 11px;
      color: #64748b;
      overflow-wrap: anywhere;
      margin-top: 6px;
    }

    .edc-readonly .edm-port {
      pointer-events: none;
      cursor: default;
    }

  `;

  document.head.appendChild(style);

}


/* =========================================
   UTILIDADES Y DATOS
========================================= */

function edmMensaje(idNodo) {

  return ED.mensajes.find(
    m => m.id_nodo === idNodo
  );

}

function edmTipo(tipo) {

  const valor = String(tipo || "url");

  const equivalencias = {
    link: "url",
    enlace: "url",
    flow: "flujo",
    quick_reply: "respuesta_rapida",
    action: "accion"
  };

  return equivalencias[valor] || valor;

}

function edmBotones(idNodo) {

  const mensaje = edmMensaje(idNodo);

  if (!mensaje) return [];

  try {

    const lista = edJson(
      mensaje.botones_json,
      []
    );

    if (!Array.isArray(lista)) return [];

    return lista.map((boton, indice) => ({

      ...boton,

      id: boton.id || "",

      texto: String(boton.texto || ""),

      tipo: edmTipo(boton.tipo),

      url: String(boton.url || ""),

      indice

    }));

  } catch (error) {

    return [];

  }

}

function edmPuedeConectar(boton) {

  return [

    "flujo",

    "respuesta_rapida",

    "accion"

  ].includes(boton?.tipo);

}

function edmBoton(idNodo, idBoton) {

  if (!idBoton) return null;

  return edmBotones(idNodo).find(

    b => b.id === idBoton

  ) || null;

}

function edmConexiones(idNodo, idBoton) {

  if (!idBoton) return [];

  return ED.conexiones.filter(c =>

    c.nodo_origen === idNodo &&

    c.puerto_origen === idBoton

  );

}

function edmGuardarBotones(idNodo, botones) {

  const mensaje = edmMensaje(idNodo);

  if (!mensaje) {

    throw new Error(
      "El nodo no tiene un mensaje asociado."
    );

  }

  mensaje.botones_json = botones.map(boton => {

    const { indice, ...datos } = boton;

    return {

      ...datos,

      id: datos.id || edId("BTN"),

      tipo: edmTipo(datos.tipo)

    };

  });

}

function edmListaEditable(idNodo) {

  const mensaje = edmMensaje(idNodo);

  if (!mensaje) {

    throw new Error(
      "El nodo no tiene un mensaje asociado."
    );

  }

  const lista = edJson(
    mensaje.botones_json,
    []
  );

  if (!Array.isArray(lista)) {

    throw new Error(
      "La lista de botones no es válida."
    );

  }

  return edmBotones(idNodo);

}

function edmActualizar(idNodo) {

  ED.seleccionado = idNodo;

  EDC.seleccionada = "";

  edMarcarCambio();

  edRenderCanvas();

  edRenderInspector();

}

function edmUrlValida(valor) {

  try {

    const url = new URL(valor);

    return ["https:", "http:"].includes(
      url.protocol
    );

  } catch (error) {

    return false;

  }

}


/* =========================================
   DIÁLOGOS
========================================= */

function edmCerrarDialogo() {

  const dialog = document.getElementById(
    "edmDialog"
  );

  if (!dialog) return;

  if (dialog.open) dialog.close();

  dialog.remove();

}

function edmCrearDialogo(titulo, contenido) {

  edmCerrarDialogo();

  const dialog = document.createElement(
    "dialog"
  );

  dialog.id = "edmDialog";

  dialog.className = "log-dialog edm-dialog";

  dialog.innerHTML = `

    <div class="log-dialog-header">

      <h2>${edEscape(titulo)}</h2>

      <button

        type="button"

        class="log-close"

        data-edm-close

      >×</button>

    </div>

    <form id="edmForm">

      <div class="log-form-body">

        ${contenido}

        <button

          type="submit"

          class="log-btn log-btn-primary"

        >Guardar</button>

      </div>

    </form>

  `;

  document.body.appendChild(dialog);

  dialog.querySelector("[data-edm-close]")

    .addEventListener(
      "click",
      edmCerrarDialogo
    );

  dialog.addEventListener("cancel", evento => {

    evento.preventDefault();

    edmCerrarDialogo();

  });

  return dialog;

}


/* =========================================
   EDITAR COPY DESDE EL NODO
========================================= */

function edmEditarCopy(idNodo) {

  if (!edPuedeEditar()) return;

  const mensaje = edmMensaje(idNodo);

  const nodo = edNodo(idNodo);

  if (!mensaje || !nodo) return;

  const dialog = edmCrearDialogo(

    "Editar mensaje",

    `

      <label class="ed-field">

        <span>Copy completo</span>

        <textarea

          id="edmCopy"

          class="log-input"

          rows="12"

          maxlength="45000"

          placeholder="Escribe el mensaje..."

        >${edEscape(mensaje.contenido || "")}</textarea>

      </label>

      <p class="ed-section-hint">

        La estructura estratégica del copy

        se conserva en el inspector.

      </p>

    `

  );

  dialog.querySelector("#edmForm")

    .addEventListener("submit", evento => {

      evento.preventDefault();

      if (!edPuedeEditar()) return;

      const actual = edmMensaje(idNodo);

      const nodoActual = edNodo(idNodo);

      if (!actual || !nodoActual) return;

      const copy = dialog.querySelector(

        "#edmCopy"

      ).value;

      actual.contenido = copy;

      nodoActual.contenido = copy;

      edmCerrarDialogo();

      edmActualizar(idNodo);

    });

  dialog.showModal();

}


/* =========================================
   CREAR Y EDITAR BOTONES
========================================= */

function edmEditarBoton(idNodo, indice = -1) {

  if (!edPuedeEditar()) return;

  let botones;

  try {

    botones = edmListaEditable(idNodo);

  } catch (error) {

    logNotify(error.message, "error");

    return;

  }

  const existente = indice >= 0

    ? botones[indice]

    : null;

  if (indice >= 0 && !existente) return;

  if (

    !existente &&

    botones.length >= EDM.maxBotones

  ) {

    logNotify(

      "Máximo de 20 botones por mensaje.",

      "error"

    );

    return;

  }

  const boton = existente || {

    id: edId("BTN"),

    texto: "",

    tipo: "flujo",

    url: ""

  };

  const tipos = { ...EDM.tipos };

  if (!tipos[boton.tipo]) {

    tipos[boton.tipo] = boton.tipo;

  }

  const dialog = edmCrearDialogo(

    existente ? "Editar botón" : "Agregar botón",

    `

      <label class="ed-field">

        <span>Texto del botón</span>

        <input

          id="edmButtonText"

          class="log-input"

          maxlength="100"

          required

          value="${edEscape(boton.texto)}"

          placeholder="Ej. Quiero registrarme"

        >

      </label>

      <label class="ed-field">

        <span>Tipo de botón</span>

        <select

          id="edmButtonType"

          class="log-input"

        >

          ${Object.entries(tipos).map(([tipo, nombre]) => `

            <option

              value="${edEscape(tipo)}"

              ${boton.tipo === tipo ? "selected" : ""}

            >

              ${edEscape(nombre)}

            </option>

          `).join("")}

        </select>

      </label>

      <label

        class="ed-field"

        id="edmUrlField"

      >

        <span>URL de destino</span>

        <input

          id="edmButtonUrl"

          class="log-input"

          type="url"

          maxlength="2000"

          placeholder="https://"

          value="${edEscape(boton.url)}"

        >

      </label>

      <p

        id="edmButtonHint"

        class="ed-section-hint"

      ></p>

    `

  );

  const tipoInput = dialog.querySelector(
    "#edmButtonType"
  );

  const urlInput = dialog.querySelector(
    "#edmButtonUrl"
  );

  function actualizarCampos() {

    const esUrl = tipoInput.value === "url";

    dialog.querySelector(

      "#edmUrlField"

    ).hidden = !esUrl;

    urlInput.disabled = !esUrl;

    urlInput.required = esUrl;

    dialog.querySelector(

      "#edmButtonHint"

    ).textContent = esUrl

      ? "Este botón documenta un enlace externo."

      : "Arrastra su conector lateral para definir el siguiente nodo.";

  }

  tipoInput.addEventListener(

    "change",

    actualizarCampos

  );

  actualizarCampos();

  dialog.querySelector("#edmForm")

    .addEventListener("submit", evento => {

      evento.preventDefault();

      if (!edPuedeEditar()) return;

      const texto = dialog.querySelector(

        "#edmButtonText"

      ).value.trim();

      const tipo = tipoInput.value;

      const url = tipo === "url"

        ? urlInput.value.trim()

        : "";

      if (!texto) return;

      if (

        tipo === "url" &&

        !edmUrlValida(url)

      ) {

        logNotify(

          "Introduce una URL HTTP o HTTPS válida.",

          "error"

        );

        return;

      }

      let lista;

      try {

        lista = edmListaEditable(idNodo);

      } catch (error) {

        logNotify(error.message, "error");

        return;

      }

      const actualizado = {

        ...boton,

        id: boton.id || edId("BTN"),

        texto,

        tipo,

        url

      };

      const conexiones = edmConexiones(

        idNodo,

        boton.id

      );

      if (

        conexiones.length &&

        !edmPuedeConectar(actualizado)

      ) {

        if (!window.confirm(

          "Este cambio eliminará la conexión del botón. ¿Continuar?"

        )) return;

        ED.conexiones = ED.conexiones.filter(c =>

          !(

            c.nodo_origen === idNodo &&

            c.puerto_origen === boton.id

          )

        );

      }

      if (indice >= 0) {

        lista[indice] = actualizado;

      } else {

        lista.push(actualizado);

      }

      edmGuardarBotones(idNodo, lista);

      edmConexiones(

        idNodo,

        actualizado.id

      ).forEach(c => {

        c.etiqueta = actualizado.texto;

        c.condicion_json = {

          ...edJson(c.condicion_json, {}),

          tipo_boton: actualizado.tipo

        };

      });

      edmCerrarDialogo();

      edmActualizar(idNodo);

    });

  dialog.showModal();

}


/* =========================================
   ELIMINAR Y REORDENAR BOTONES
========================================= */

function edmEliminarBoton(idNodo, indice) {

  if (!edPuedeEditar()) return;

  const botones = edmListaEditable(idNodo);

  const boton = botones[indice];

  if (!boton) return;

  const conexiones = edmConexiones(

    idNodo,

    boton.id

  );

  if (!window.confirm(

    '¿Eliminar el botón "' + boton.texto + '"?' +

    (conexiones.length

      ? "\nTambién se eliminará su conexión."

      : "")

  )) return;

  botones.splice(indice, 1);

  edmGuardarBotones(idNodo, botones);

  if (boton.id) {

    ED.conexiones = ED.conexiones.filter(c =>

      !(

        c.nodo_origen === idNodo &&

        c.puerto_origen === boton.id

      )

    );

  }

  edmActualizar(idNodo);

}

function edmMoverBoton(idNodo, indice, direccion) {

  if (!edPuedeEditar()) return;

  const botones = edmListaEditable(idNodo);

  const destino = indice + direccion;

  if (

    destino < 0 ||

    destino >= botones.length ||

    !botones[indice]

  ) return;

  [botones[indice], botones[destino]] = [

    botones[destino],

    botones[indice]

  ];

  edmGuardarBotones(idNodo, botones);

  edmActualizar(idNodo);

}


/* =========================================
   CONEXIONES DE BOTONES
========================================= */

function edmCrearConexion(

  origen,

  destino,

  puerto = "salida"

) {

  const nodo = edNodo(origen);

  if (

    nodo?.tipo !== "message" ||

    puerto === "salida"

  ) {

    return edmConexionOriginal(

      origen,

      destino,

      puerto

    );

  }

  if (!edPuedeEditar()) return false;

  if (!edNodo(destino)) return false;

  if (origen === destino) return false;

  const boton = edmBoton(origen, puerto);

  if (!edmPuedeConectar(boton)) {

    logNotify(

      "Este botón no admite conexiones.",

      "error"

    );

    return false;

  }

  if (ED.conexiones.length >= 300) {

    logNotify(

      "Límite de conexiones alcanzado.",

      "error"

    );

    return false;

  }

  if (edmConexiones(origen, puerto).length) {

    logNotify(

      "El botón ya tiene un destino. Elimina su conexión primero.",

      "error"

    );

    return false;

  }

  ED.conexiones.push({

    id_conexion: edId("CON"),

    id_automatizacion: ED.id,

    nodo_origen: origen,

    nodo_destino: destino,

    puerto_origen: puerto,

    puerto_destino: "entrada",

    etiqueta: boton.texto,

    condicion_json: {

      tipo_boton: boton.tipo

    }

  });

  ED.conectando = "";

  EDC.seleccionada = "";

  edMarcarCambio();

  edActualizarConexionUI();

  edRenderCanvas();

  edRenderInspector();

  return true;

}

function edmIniciarConexion(

  evento,

  idNodo,

  indice

) {

  evento.stopPropagation();

  if (

    !edPuedeEditar() ||

    evento.button !== 0

  ) return;

  const botones = edmBotones(idNodo);

  const boton = botones[indice];

  if (!edmPuedeConectar(boton)) return;

  if (!boton.id) {

    /*
     * Los botones anteriores a V1.4 pueden
     * no tener identificador permanente.
     */

    edmGuardarBotones(idNodo, botones);

    edMarcarCambio();

  }

  const actual = edmBotones(idNodo)[indice];

  if (edmConexiones(idNodo, actual.id).length) {

    logNotify(

      "Elimina la conexión actual para cambiar su destino.",

      "error"

    );

    return;

  }

  edrIniciarArrastre(

    evento,

    idNodo,

    actual.id

  );

}


/* =========================================
   PUERTOS Y GEOMETRÍA
========================================= */

function edmSalida(nodo, puerto = "salida") {

  if (nodo.tipo !== "message") {

    return edmSalidaOriginal(nodo, puerto);

  }

  const elemento = edrElementoNodo(

    nodo.id_nodo

  );

  if (elemento) {

    const salida = Array.from(

      elemento.querySelectorAll(".edm-port")

    ).find(e => e.dataset.port === puerto);

    const punto = edrCentroElemento(salida);

    if (punto) return punto;

  }

  return edmSalidaOriginal(nodo, puerto);

}

function edmRuta(nodo, puerto) {

  if (nodo?.tipo !== "message") {

    return edmRutaOriginal(nodo, puerto);

  }

  const boton = edmBoton(

    nodo.id_nodo,

    puerto

  );

  if (!boton) return undefined;

  return {

    id: boton.id,

    nombre: boton.texto,

    color: EDM.color,

    regla: "",

    tipo: boton.tipo

  };

}


/* =========================================
   COMPONENTES VISUALES
========================================= */

function edmAccionesBoton(indice, cantidad) {

  if (ED.readonly) return "";

  return `

    <div class="edm-button-actions">

      <button

        type="button"

        class="edm-action"

        data-edm-action="subir"

        data-index="${indice}"

        title="Subir botón"

        ${indice === 0 ? "disabled" : ""}

      >↑</button>

      <button

        type="button"

        class="edm-action"

        data-edm-action="bajar"

        data-index="${indice}"

        title="Bajar botón"

        ${indice === cantidad - 1 ? "disabled" : ""}

      >↓</button>

      <button

        type="button"

        class="edm-action"

        data-edm-action="editar"

        data-index="${indice}"

        title="Editar botón"

      >✎</button>

      <button

        type="button"

        class="edm-action edm-action-danger"

        data-edm-action="eliminar"

        data-index="${indice}"

        title="Eliminar botón"

      >×</button>

    </div>

  `;

}

function edmProcesarAccion(evento, idNodo) {

  const boton = evento.target.closest(

    "[data-edm-action]"

  );

  if (!boton) return;

  evento.preventDefault();

  evento.stopPropagation();

  if (!edPuedeEditar()) return;

  const indice = Number(boton.dataset.index);

  try {

    switch (boton.dataset.edmAction) {

      case "agregar":

        edmEditarBoton(idNodo);

        break;

      case "editar":

        edmEditarBoton(idNodo, indice);

        break;

      case "eliminar":

        edmEliminarBoton(idNodo, indice);

        break;

      case "subir":

        edmMoverBoton(idNodo, indice, -1);

        break;

      case "bajar":

        edmMoverBoton(idNodo, indice, 1);

        break;

      case "copy":

        edmEditarCopy(idNodo);

        break;

    }

  } catch (error) {

    logNotify(error.message, "error");

  }

}


/* =========================================
   RENDERIZAR NODOS DE MENSAJE
========================================= */

function edmActivarNodos() {

  document.querySelectorAll("#edNodes .ed-node")

    .forEach(elemento => {

      const nodo = edNodo(elemento.dataset.node);

      if (nodo?.tipo !== "message") return;

      const mensaje = edmMensaje(nodo.id_nodo);

      if (!mensaje) return;

      elemento.classList.add("edm-message");

      elemento.querySelector(".ed-port-out")

        ?.remove();

      elemento.querySelector(".edm-content")

        ?.remove();

      const botones = edmBotones(nodo.id_nodo);

      const copy = String(

        mensaje.contenido || ""

      );

      const bloque = document.createElement("div");

      bloque.className = "edm-content";

      bloque.innerHTML = `

        <div

          class="edm-copy ${

            copy ? "" : "edm-copy-empty"

          }"

          title="Doble clic para editar el mensaje"

        >${edEscape(copy || "Escribe tu mensaje...")}</div>

        ${!ED.readonly ? `

          <button

            type="button"

            class="edm-action"

            data-edm-action="copy"

          >✎ Editar mensaje</button>

        ` : ""}

        <div class="edm-buttons">

          ${botones.map((boton, indice) => `

            <div class="edm-button-row">

              <div class="edm-button-text">

                ${edEscape(boton.texto || "Sin texto")}

              </div>

              <div class="edm-button-type">

                ${edEscape(

                  EDM.tipos[boton.tipo] || boton.tipo

                )}

              </div>

              ${edmAccionesBoton(

                indice,

                botones.length

              )}

              ${edmPuedeConectar(boton) ? `

                <div

                  class="edm-port ${

                    edmConexiones(

                      nodo.id_nodo,

                      boton.id

                    ).length

                      ? "edm-port-connected"

                      : ""

                  }"

                  data-port="${edEscape(boton.id)}"

                  data-button-index="${indice}"

                  title="Arrastra para conectar"

                ></div>

              ` : ""}

            </div>

          `).join("")}

          ${!ED.readonly ? `

            <button

              type="button"

              class="edm-add"

              data-edm-action="agregar"

            >+ Agregar botón</button>

          ` : ""}

        </div>

        <div class="edm-general-output">

          Siguiente paso

          <div

            class="edm-port"

            data-port="salida"

            title="Salida general del mensaje"

          ></div>

        </div>

      `;

      elemento.appendChild(bloque);

      bloque.addEventListener("pointerdown", evento => {

        if (

          evento.target.closest(

            "button, .edm-port, .edm-copy"

          )

        ) {

          evento.stopPropagation();

        }

      });

      bloque.addEventListener("click", evento => {

        edmProcesarAccion(

          evento,

          nodo.id_nodo

        );

      });

      bloque.querySelector(".edm-copy")

        ?.addEventListener("dblclick", evento => {

          evento.stopPropagation();

          edmEditarCopy(nodo.id_nodo);

        });

      bloque.querySelector(".edm-copy")

        ?.addEventListener("wheel", evento => {

          const copyBox = evento.currentTarget;

          if (

            !evento.ctrlKey &&

            !evento.metaKey &&

            copyBox.scrollHeight > copyBox.clientHeight

          ) {

            evento.stopPropagation();

          }

        });

      bloque.querySelectorAll(".edm-port")

        .forEach(puerto => {

          puerto.addEventListener("click", evento => {

            evento.stopPropagation();

          });

          puerto.addEventListener("pointerdown", evento => {

            evento.stopPropagation();

            if (!edPuedeEditar()) return;

            if (puerto.dataset.port === "salida") {

              edrIniciarArrastre(

                evento,

                nodo.id_nodo,

                "salida"

              );

              return;

            }

            const indice = Number(

              puerto.dataset.buttonIndex

            );

            edmIniciarConexion(

              evento,

              nodo.id_nodo,

              indice

            );

            const actual = edmBotones(

              nodo.id_nodo

            )[indice];

            if (actual?.id) {

              puerto.dataset.port = actual.id;

            }

          });

        });

    });

}


/* =========================================
   INSPECTOR DE MENSAJES
========================================= */

function edmRenderInspector() {

  edmInspectorOriginal();

  const nodo = edNodo(ED.seleccionado);

  if (nodo?.tipo !== "message") return;

  const mensaje = edmMensaje(nodo.id_nodo);

  if (!mensaje) return;

  const cuerpo = document.querySelector(

    "#edInspector .ed-inspector-body"

  );

  if (!cuerpo) return;

  /*
   * Ocultar el formulario anterior de botones
   * para evitar editar la misma lista mediante
   * dos interfaces distintas.
   */

  cuerpo.querySelectorAll("[data-list]")

    .forEach(campo => {

      const lista = String(

        campo.dataset.list || ""

      ).toLowerCase();

      if (lista.includes("boton")) {

        const item = campo.closest(

          ".ed-list-item"

        );

        if (item) {

          item.hidden = true;

        } else {

          campo.hidden = true;

        }

      }

    });

  cuerpo.querySelectorAll("button")

    .forEach(boton => {

      const accion = boton.getAttribute(

        "onclick"

      ) || "";

      if (

        accion.includes("edAgregarItemMensaje") &&

        accion.toLowerCase().includes("boton")

      ) {

        boton.hidden = true;

      }

    });

  const botones = edmBotones(nodo.id_nodo);

  const seccion = document.createElement("section");

  seccion.className = "ed-inspector-section";

  seccion.innerHTML = `

    <h4>Botones interactivos</h4>

    <p class="ed-section-hint">

      Cada botón puede tener su propia acción.

    </p>

    ${botones.map((boton, indice) => {

      const conexiones = edmConexiones(

        nodo.id_nodo,

        boton.id

      );

      return `

        <div class="edm-inspector-button">

          <strong>

            ${edEscape(boton.texto || "Sin texto")}

          </strong>

          <p class="ed-section-hint">

            ${edEscape(

              EDM.tipos[boton.tipo] || boton.tipo

            )}

          </p>

          ${boton.tipo === "url" ? `

            <div class="edm-inspector-url">

              ${edEscape(boton.url || "Sin URL")}

            </div>

          ` : `

            <p class="ed-section-hint">

              ${conexiones.length

                ? "Destino: " + conexiones.map(c =>

                    edEscape(

                      edNodo(c.nodo_destino)?.titulo ||

                      "Nodo no disponible"

                    )

                  ).join(", ")

                : "Sin conexión"}

            </p>

          `}

          ${edmAccionesBoton(

            indice,

            botones.length

          )}

        </div>

      `;

    }).join("")}

    ${!ED.readonly ? `

      <button

        type="button"

        class="log-btn log-btn-secondary"

        data-edm-action="agregar"

      >+ Agregar botón</button>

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

    edmProcesarAccion(

      evento,

      nodo.id_nodo

    );

  });

}


/* =========================================
   VALIDACIÓN DE BOTONES Y CONEXIONES
========================================= */

function edmValidarDiagrama() {

  edmValidarOriginal();

  ED.nodos

    .filter(n => n.tipo === "message")

    .forEach(nodo => {

      const mensaje = edmMensaje(nodo.id_nodo);

      if (!mensaje) return;

      const lista = edJson(

        mensaje.botones_json,

        []

      );

      if (!Array.isArray(lista)) {

        throw new Error(

          "Botones inválidos: " + nodo.titulo

        );

      }

      const botones = edmBotones(nodo.id_nodo);

      const ids = new Set();

      botones.forEach(boton => {

        /*
         * Compatibilidad con botones antiguos
         * que todavía no tienen identificador.
         */

        if (!boton.id) return;

        if (

          !/^[A-Za-z0-9_-]{1,100}$/.test(boton.id) ||

          boton.id === "salida" ||

          ids.has(boton.id)

        ) {

          throw new Error(

            "Identificador de botón inválido: " +

            nodo.titulo

          );

        }

        ids.add(boton.id);

        const conexiones = edmConexiones(

          nodo.id_nodo,

          boton.id

        );

        if (conexiones.length > 1) {

          throw new Error(

            "El botón tiene más de un destino: " +

            boton.texto

          );

        }

        if (

          conexiones.length &&

          !edmPuedeConectar(boton)

        ) {

          throw new Error(

            "El botón no admite conexiones: " +

            boton.texto

          );

        }

      });

      ED.conexiones

        .filter(c =>

          c.nodo_origen === nodo.id_nodo &&

          String(c.puerto_origen || "")

            .startsWith("BTN_")

        )

        .forEach(c => {

          if (!ids.has(c.puerto_origen)) {

            throw new Error(

              "Existe una conexión sin botón asociado: " +

              nodo.titulo

            );

          }

        });

    });

}


/* =========================================
   INTEGRACIÓN CON CONDITIONS V1.3
========================================= */

const edmCanvasOriginal = edRenderCanvas;

const edmInspectorOriginal = edRenderInspector;

const edmConexionOriginal = edrCrearConexion;

const edmSalidaOriginal = edrSalida;

const edmRutaOriginal = edrRuta;

const edmValidarOriginal = edValidarDiagrama;

const edmResetOriginal = resetLogicEditor;


/*
 * Reutilizamos el renderizador de condiciones.
 * Ahora reconoce también los puertos de botones.
 */

edrRuta = edmRuta;

edrSalida = edmSalida;

edrCrearConexion = edmCrearConexion;

edcCrearConexion = edmCrearConexion;

edValidarDiagrama = edmValidarDiagrama;

edRenderInspector = edmRenderInspector;


edRenderCanvas = function () {

  edmCanvasOriginal();

  edmActivarNodos();

  edAplicarZoom();

  edRenderConexiones();

};


resetLogicEditor = function () {

  edmCerrarDialogo();

  edmResetOriginal();

};


edmInstalarEstilos();


/* =========================================
   FIN DE EDITOR-MESSAGES.JS
   AUTOMATION HUB V1.4
========================================= */
