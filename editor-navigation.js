
/**
 * AUTOMATION HUB
 * EDITOR NAVIGATION V1.2
 * Navegación libre, zoom y minimapa
 */

const EDNAV = {
  viewport: null,
  arrastre: null,
  espacio: false,
  bloquearClick: false,
  observer: null,
  frame: 0,
  minimoAncho: 2400,
  minimoAlto: 1800
};


/* =========================================
   ESTILOS
========================================= */

function ednavInstalarEstilos() {

  if (document.getElementById("ednavStyles")) return;

  const style = document.createElement("style");

  style.id = "ednavStyles";

  style.textContent = `

    .ed-workspace {
      position: relative;
      min-width: 0;
    }

    #edViewport {
      overflow: auto !important;
      overscroll-behavior: contain;
      cursor: grab;
      touch-action: none;
      scrollbar-width: thin;
      scrollbar-color: #94a3b8 #f1f5f9;
    }

    #edViewport.ednav-panning,
    #edViewport.ednav-panning * {
      cursor: grabbing !important;
      user-select: none !important;
    }

    #edViewport.ednav-space,
    #edViewport.ednav-space * {
      cursor: grab !important;
    }

    #edViewport::-webkit-scrollbar {
      width: 10px;
      height: 10px;
    }

    #edViewport::-webkit-scrollbar-thumb {
      background: #94a3b8;
      border: 2px solid #f1f5f9;
      border-radius: 8px;
    }

    #edViewport::-webkit-scrollbar-track {
      background: #f1f5f9;
    }

    .ednav-toolbar {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .ednav-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 30px;
      height: 30px;
      padding: 0 8px;
      background: white;
      border: 1px solid #dbe2ea;
      border-radius: 6px;
      color: #475569;
      cursor: pointer;
      font-size: 12px;
    }

    .ednav-button:hover {
      background: #eff6ff;
      color: #2563eb;
    }

    .ednav-button svg {
      width: 15px;
      height: 15px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .ednav-minimap {
      position: absolute;
      bottom: 23px;
      right: 23px;
      width: 180px;
      background: #ffffffed;
      border: 1px solid #cbd5e1;
      border-radius: 9px;
      box-shadow: 0 5px 18px #0f172a15;
      z-index: 25;
      overflow: hidden;
      user-select: none;
    }

    .ednav-minimap-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 9px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
    }

    .ednav-minimap-header button {
      border: 0;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      font-size: 15px;
      padding: 0 3px;
    }

    #ednavMap {
      display: block;
      width: 100%;
      height: 115px;
      background: #f8fafc;
      cursor: crosshair;
      touch-action: none;
    }

    .ednav-minimap.ednav-collapsed #ednavMap {
      display: none;
    }

    .ednav-help {
      padding: 6px 10px;
      font-size: 10px;
      color: #64748b;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
    }

    .ednav-minimap.ednav-collapsed .ednav-help {
      display: none;
    }

  `;

  document.head.appendChild(style);

}


/* =========================================
   DIMENSIONES DEL LIENZO
========================================= */

function ednavDimensiones() {

  const base = ednavDimensionesOriginal();

  return {

    ...base,

    ancho: Math.max(

      Number(base.ancho) || 0,

      EDNAV.minimoAncho

    ),

    alto: Math.max(

      Number(base.alto) || 0,

      EDNAV.minimoAlto

    )

  };

}


/* =========================================
   UTILIDADES
========================================= */

function ednavViewport() {

  return document.getElementById("edViewport");

}

function ednavActivo() {

  return !!ednavViewport() && edActivo();

}

function ednavEsCampo(elemento) {

  return !!elemento?.closest?.(

    "input, textarea, select, [contenteditable]"

  );

}

function ednavLimitar(valor, minimo, maximo) {

  return Math.max(minimo, Math.min(maximo, valor));

}

function ednavMoverA(x, y) {

  const viewport = ednavViewport();

  if (!viewport) return;

  viewport.scrollLeft = x;

  viewport.scrollTop = y;

  ednavSolicitarMapa();

}


/* =========================================
   ARRASTRAR EL LIENZO
========================================= */

function ednavIniciarArrastre(evento) {

  if (!ednavActivo()) return;

  if (EDC.arrastre || ED.conectando) return;

  const viewport = ednavViewport();

  const botonMedio = evento.button === 1;

  const botonIzquierdo = evento.button === 0;

  if (!botonMedio && !botonIzquierdo) return;

  const elemento = evento.target;

  const interactivo = elemento.closest?.(

    ".ed-node, .edc-connection, button, input, textarea, select"

  );

  if (

    interactivo &&

    !EDNAV.espacio &&

    !botonMedio

  ) return;

  evento.preventDefault();

  evento.stopPropagation();

  EDNAV.bloquearClick = false;

  EDNAV.arrastre = {

    pointerId: evento.pointerId,

    inicioX: evento.clientX,

    inicioY: evento.clientY,

    scrollX: viewport.scrollLeft,

    scrollY: viewport.scrollTop,

    movido: false

  };

  viewport.classList.add("ednav-panning");

  viewport.setPointerCapture(evento.pointerId);

}

function ednavArrastrar(evento) {

  const a = EDNAV.arrastre;

  if (!a || a.pointerId !== evento.pointerId) return;

  const viewport = ednavViewport();

  if (!viewport) return;

  evento.preventDefault();

  evento.stopPropagation();

  const dx = evento.clientX - a.inicioX;

  const dy = evento.clientY - a.inicioY;

  if (Math.hypot(dx, dy) > 4) {

    a.movido = true;

  }

  viewport.scrollLeft = a.scrollX - dx;

  viewport.scrollTop = a.scrollY - dy;

  ednavSolicitarMapa();

}

function ednavFinalizarArrastre(evento) {

  const a = EDNAV.arrastre;

  if (!a) return;

  if (evento && a.pointerId !== evento.pointerId) return;

  const viewport = EDNAV.viewport;

  EDNAV.bloquearClick = a.movido;

  EDNAV.arrastre = null;

  if (viewport) {

    viewport.classList.remove("ednav-panning");

    if (viewport.hasPointerCapture(a.pointerId)) {

      viewport.releasePointerCapture(a.pointerId);

    }

  }

  ednavSolicitarMapa();

}


/* =========================================
   ZOOM CENTRADO EN EL CURSOR
========================================= */

function ednavZoom(nuevoZoom, clientX, clientY) {

  const viewport = ednavViewport();

  if (!viewport) return;

  const rect = viewport.getBoundingClientRect();

  const zoomAnterior = ED.zoom;

  const x = Number.isFinite(clientX)

    ? clientX - rect.left

    : viewport.clientWidth / 2;

  const y = Number.isFinite(clientY)

    ? clientY - rect.top

    : viewport.clientHeight / 2;

  const mundoX =

    (viewport.scrollLeft + x) / zoomAnterior;

  const mundoY =

    (viewport.scrollTop + y) / zoomAnterior;

  ED.zoom = ednavLimitar(nuevoZoom, 0.4, 1.8);

  edAplicarZoom();

  viewport.scrollLeft = mundoX * ED.zoom - x;

  viewport.scrollTop = mundoY * ED.zoom - y;

  ednavSolicitarMapa();

}

function ednavRueda(evento) {

  if (!ednavActivo()) return;

  const viewport = ednavViewport();

  const factor = evento.deltaMode === 1

    ? 16

    : evento.deltaMode === 2

      ? viewport.clientHeight

      : 1;

  const dx = evento.deltaX * factor;

  const dy = evento.deltaY * factor;

  if (evento.ctrlKey || evento.metaKey) {

    evento.preventDefault();

    const nuevoZoom = ED.zoom *

      Math.exp(-dy * 0.002);

    ednavZoom(

      nuevoZoom,

      evento.clientX,

      evento.clientY

    );

    return;

  }

  if (evento.shiftKey) {

    evento.preventDefault();

    viewport.scrollLeft += dx || dy;

    ednavSolicitarMapa();

  }

}


/* =========================================
   LÍMITES DE LOS NODOS
========================================= */

function ednavLimitesNodos() {

  if (!ED.nodos.length) return null;

  const minX = Math.min(

    ...ED.nodos.map(n => Number(n.posicion_x) || 0)

  );

  const minY = Math.min(

    ...ED.nodos.map(n => Number(n.posicion_y) || 0)

  );

  const maxX = Math.max(

    ...ED.nodos.map(n =>

      (Number(n.posicion_x) || 0) + ED_NODE_WIDTH

    )

  );

  const maxY = Math.max(

    ...ED.nodos.map(n =>

      (Number(n.posicion_y) || 0) + ED_NODE_HEIGHT

    )

  );

  return {

    minX,

    minY,

    maxX,

    maxY,

    ancho: maxX - minX,

    alto: maxY - minY

  };

}


/* =========================================
   AJUSTAR DIAGRAMA A PANTALLA
========================================= */

function ednavAjustarPantalla() {

  const viewport = ednavViewport();

  if (!viewport) return;

  const limites = ednavLimitesNodos();

  if (!limites) {

    ED.zoom = 1;

    edAplicarZoom();

    ednavMoverA(0, 0);

    return;

  }

  const margen = 90;

  const zoomX =

    viewport.clientWidth / (limites.ancho + margen * 2);

  const zoomY =

    viewport.clientHeight / (limites.alto + margen * 2);

  ED.zoom = ednavLimitar(

    Math.min(zoomX, zoomY, 1),

    0.4,

    1.8

  );

  edAplicarZoom();

  const centroX =

    (limites.minX + limites.maxX) / 2;

  const centroY =

    (limites.minY + limites.maxY) / 2;

  ednavMoverA(

    centroX * ED.zoom - viewport.clientWidth / 2,

    centroY * ED.zoom - viewport.clientHeight / 2

  );

}


/* =========================================
   CENTRAR NODO SELECCIONADO
========================================= */

function ednavCentrarSeleccion() {

  const viewport = ednavViewport();

  const nodo = edNodo(ED.seleccionado);

  if (!viewport) return;

  if (!nodo) {

    logNotify("Selecciona primero un nodo.", "error");

    return;

  }

  const x = nodo.posicion_x + ED_NODE_WIDTH / 2;

  const y = nodo.posicion_y + ED_NODE_HEIGHT / 2;

  viewport.scrollTo({

    left: x * ED.zoom - viewport.clientWidth / 2,

    top: y * ED.zoom - viewport.clientHeight / 2,

    behavior: "smooth"

  });

}


/* =========================================
   MINIMAPA
========================================= */

function ednavSolicitarMapa() {

  if (EDNAV.frame) return;

  EDNAV.frame = requestAnimationFrame(() => {

    EDNAV.frame = 0;

    ednavDibujarMapa();

  });

}

function ednavDibujarMapa() {

  const mapa = document.getElementById("ednavMap");

  const viewport = ednavViewport();

  if (!mapa || !viewport) return;

  const limites = ednavLimitesNodos();

  const dimensiones = edDimensiones();

  const ancho = Math.max(

    dimensiones.ancho,

    viewport.scrollWidth / ED.zoom

  );

  const alto = Math.max(

    dimensiones.alto,

    viewport.scrollHeight / ED.zoom

  );

  mapa.setAttribute(

    "viewBox",

    `0 0 ${ancho} ${alto}`

  );

  const vx = viewport.scrollLeft / ED.zoom;

  const vy = viewport.scrollTop / ED.zoom;

  const vw = viewport.clientWidth / ED.zoom;

  const vh = viewport.clientHeight / ED.zoom;

  const grosor = Math.max(ancho, alto) / 160;

  mapa.innerHTML = `

    <rect

      width="${ancho}"

      height="${alto}"

      fill="#f8fafc"

    />

    ${ED.conexiones.map(c => {

      const origen = edNodo(c.nodo_origen);

      const destino = edNodo(c.nodo_destino);

      if (!origen || !destino) return "";

      return `

        <path

          d="${edcCurva(

            edcSalida(origen),

            edcEntrada(destino)

          )}"

          fill="none"

          stroke="#94a3b8"

          stroke-width="${grosor}"

        />

      `;

    }).join("")}

    ${ED.nodos.map(n => {

      const elemento = document.querySelector(

        '.ed-node[data-node="' +

        CSS.escape(n.id_nodo) + '"]'

      );

      const color = elemento

        ? getComputedStyle(elemento)

            .getPropertyValue("--node-color").trim()

        : "#64748b";

      return `

        <rect

          x="${Number(n.posicion_x) || 0}"

          y="${Number(n.posicion_y) || 0}"

          width="${ED_NODE_WIDTH}"

          height="${ED_NODE_HEIGHT}"

          rx="12"

          fill="${/^#[0-9a-f]{3,8}$/i.test(color)

            ? color

            : "#64748b"}"

          opacity=".65"

        />

      `;

    }).join("")}

    <rect

      x="${vx}"

      y="${vy}"

      width="${vw}"

      height="${vh}"

      fill="#2563eb"

      fill-opacity=".07"

      stroke="#2563eb"

      stroke-width="${grosor * 1.2}"

      rx="5"

    />

  `;

}

function ednavMoverDesdeMapa(evento) {

  const mapa = document.getElementById("ednavMap");

  const viewport = ednavViewport();

  if (!mapa || !viewport) return;

  const matriz = mapa.getScreenCTM();

  if (!matriz) return;

  const punto = mapa.createSVGPoint();

  punto.x = evento.clientX;

  punto.y = evento.clientY;

  const mundo = punto.matrixTransform(

    matriz.inverse()

  );

  ednavMoverA(

    mundo.x * ED.zoom - viewport.clientWidth / 2,

    mundo.y * ED.zoom - viewport.clientHeight / 2

  );

}

function ednavCrearMinimapa() {

  const workspace = document.querySelector(".ed-workspace");

  if (!workspace) return;

  workspace.querySelector(".ednav-minimap")?.remove();

  const panel = document.createElement("div");

  panel.className = "ednav-minimap";

  panel.innerHTML = `

    <div class="ednav-minimap-header">

      <span>MINIMAPA</span>

      <button

        type="button"

        id="ednavToggleMap"

        title="Mostrar u ocultar minimapa"

        aria-label="Mostrar u ocultar minimapa"

      >−</button>

    </div>

    <svg

      id="ednavMap"

      xmlns="http://www.w3.org/2000/svg"

      preserveAspectRatio="xMidYMid meet"

    ></svg>

    <div class="ednav-help">

      Haz clic o arrastra para navegar

    </div>

  `;

  workspace.appendChild(panel);

  const boton = panel.querySelector("#ednavToggleMap");

  boton.addEventListener("click", () => {

    const cerrado = panel.classList.toggle(

      "ednav-collapsed"

    );

    boton.textContent = cerrado ? "+" : "−";

    ednavSolicitarMapa();

  });

  const mapa = panel.querySelector("#ednavMap");

  mapa.addEventListener("pointerdown", evento => {

    if (evento.button !== 0) return;

    evento.preventDefault();

    evento.stopPropagation();

    mapa.setPointerCapture(evento.pointerId);

    ednavMoverDesdeMapa(evento);

  });

  mapa.addEventListener("pointermove", evento => {

    if (mapa.hasPointerCapture(evento.pointerId)) {

      ednavMoverDesdeMapa(evento);

    }

  });

  mapa.addEventListener("pointerup", evento => {

    if (mapa.hasPointerCapture(evento.pointerId)) {

      mapa.releasePointerCapture(evento.pointerId);

    }

  });

  ednavSolicitarMapa();

}


/* =========================================
   BARRA DE NAVEGACIÓN
========================================= */

function ednavCrearToolbar() {

  const toolbar = document.querySelector(".ed-toolbar");

  if (!toolbar) return;

  toolbar.querySelector(".ednav-toolbar")?.remove();

  const grupo = document.createElement("div");

  grupo.className = "ednav-toolbar";

  grupo.innerHTML = `

    <button

      type="button"

      class="ednav-button"

      title="Ajustar diagrama a pantalla"

      aria-label="Ajustar diagrama a pantalla"

      onclick="ednavAjustarPantalla()"

    >

      <svg viewBox="0 0 24 24">

        <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>

        <rect x="8" y="8" width="8" height="8" rx="1"/>

      </svg>

    </button>

    <button

      type="button"

      class="ednav-button"

      title="Centrar nodo seleccionado"

      aria-label="Centrar nodo seleccionado"

      onclick="ednavCentrarSeleccion()"

    >

      <svg viewBox="0 0 24 24">

        <circle cx="12" cy="12" r="7"/>

        <circle cx="12" cy="12" r="2"/>

        <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>

      </svg>

    </button>

  `;

  toolbar.appendChild(grupo);

}


/* =========================================
   TECLADO
========================================= */

document.addEventListener("keydown", evento => {

  if (!ednavActivo()) return;

  if (ednavEsCampo(evento.target)) return;

  if (document.querySelector("dialog[open]")) return;

  if (evento.target.closest?.("button")) return;

  if (evento.code === "Space") {

    evento.preventDefault();

    EDNAV.espacio = true;

    ednavViewport()?.classList.add("ednav-space");

  }

});

document.addEventListener("keyup", evento => {

  if (evento.code === "Space") {

    EDNAV.espacio = false;

    ednavViewport()?.classList.remove("ednav-space");

  }

});

window.addEventListener("blur", () => {

  EDNAV.espacio = false;

  ednavViewport()?.classList.remove("ednav-space");

  ednavFinalizarArrastre();

});


/* =========================================
   ACTIVAR NAVEGACIÓN
========================================= */

function ednavActivar() {

  const viewport = ednavViewport();

  if (!viewport) return;

  if (EDNAV.viewport === viewport) return;

  EDNAV.viewport = viewport;

  viewport.addEventListener(

    "pointerdown",

    ednavIniciarArrastre,

    true

  );

  viewport.addEventListener(

    "pointermove",

    ednavArrastrar,

    true

  );

  viewport.addEventListener(

    "pointerup",

    ednavFinalizarArrastre,

    true

  );

  viewport.addEventListener(

    "pointercancel",

    ednavFinalizarArrastre,

    true

  );

  viewport.addEventListener(

    "lostpointercapture",

    ednavFinalizarArrastre

  );

  viewport.addEventListener("click", evento => {

    if (EDNAV.bloquearClick) {

      evento.preventDefault();

      evento.stopImmediatePropagation();

      EDNAV.bloquearClick = false;

    }

  }, true);

  viewport.addEventListener(

    "wheel",

    ednavRueda,

    { passive: false }

  );

  viewport.addEventListener(

    "scroll",

    ednavSolicitarMapa,

    { passive: true }

  );

  viewport.addEventListener("auxclick", evento => {

    if (evento.button === 1) {

      evento.preventDefault();

    }

  });

  EDNAV.observer?.disconnect();

  if (typeof ResizeObserver !== "undefined") {

    EDNAV.observer = new ResizeObserver(

      ednavSolicitarMapa

    );

    EDNAV.observer.observe(viewport);

  }

  ednavCrearToolbar();

  ednavCrearMinimapa();

  ednavSolicitarMapa();

}


/* =========================================
   LIMPIAR NAVEGACIÓN
========================================= */

function ednavLimpiar() {

  ednavFinalizarArrastre();

  EDNAV.observer?.disconnect();

  EDNAV.observer = null;

  if (EDNAV.frame) {

    cancelAnimationFrame(EDNAV.frame);

    EDNAV.frame = 0;

  }

  EDNAV.viewport = null;

  EDNAV.espacio = false;

  EDNAV.bloquearClick = false;

}


/* =========================================
   INTEGRACIÓN CON EDITOR V1.1
========================================= */

const ednavDimensionesOriginal = edDimensiones;

const ednavRenderOriginal = edRender;

const ednavCanvasOriginal = edRenderCanvas;

const ednavZoomOriginal = edAplicarZoom;

const ednavResetOriginal = resetLogicEditor;

const ednavConexionesOriginal = edRenderConexiones;


edDimensiones = ednavDimensiones;


edRender = function () {

  ednavInstalarEstilos();

  ednavRenderOriginal();

  ednavActivar();

};


edRenderCanvas = function () {

  ednavCanvasOriginal();

  ednavSolicitarMapa();

};


edRenderConexiones = function () {

  ednavConexionesOriginal();

  ednavSolicitarMapa();

};


edAplicarZoom = function () {

  ednavZoomOriginal();

  ednavSolicitarMapa();

};


edCambiarZoom = function (incremento) {

  ednavZoom(ED.zoom + incremento);

};


edRestablecerZoom = function () {

  ednavZoom(1);

};


resetLogicEditor = function () {

  ednavLimpiar();

  ednavResetOriginal();

};


ednavInstalarEstilos();


/* =========================================
   FIN DE EDITOR-NAVIGATION.JS
   AUTOMATION HUB V1.2
========================================= */
