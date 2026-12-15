
/**
 * AUTOMATION HUB
 * API CLIENT
 *
 * Etapa 3F
 * Optimización de rendimiento
 * Compatible con Backend V7
 * Esquema V2.1
 *
 * Módulos:
 * Clientes
 * Lanzamientos
 * Campañas
 * Publicaciones
 * Lógicas de automatización
 * Editor visual
 * Historial de versiones
 */


/* =========================================
   SESIÓN
========================================= */

let googleToken = null;

let sessionVersion = 0;


/* =========================================
   SOLICITUDES EN CURSO
========================================= */

const API_PENDING = new Map();


/* =========================================
   OPERACIONES DE SOLO LECTURA
========================================= */

const API_READ_ACTIONS = new Set([

  "usuarios.me",

  "workspaces.listar",

  "workspaces.obtener",

  "workspaces.resumen",

  "workspaces.cargar",

  "workspaces.miembros",

  "clientes.listar",

  "tipos_lanzamiento.listar",

  "lanzamientos.listar",

  "lanzamientos.obtener",

  "campanas.listar",

  "campanas.cargar",

  "campanas.obtener",

  "publicaciones.listar",

  "publicaciones.cargar",

  "publicaciones.obtener",

  "automatizaciones.listar",

  "automatizaciones.cargar",

  "automatizaciones.obtener",

  "versiones.listar",

  "versiones.obtener"

]);


/* =========================================
   NORMALIZAR PARÁMETROS
========================================= */

function apiNormalizar(valor) {

  if (Array.isArray(valor)) {

    return valor.map(apiNormalizar);

  }

  if (

    valor !== null &&

    typeof valor === "object" &&

    Object.getPrototypeOf(valor) === Object.prototype

  ) {

    return Object.fromEntries(

      Object.keys(valor)

        .sort()

        .map(clave => [

          clave,

          apiNormalizar(valor[clave])

        ])

    );

  }

  return valor;

}


/* =========================================
   IDENTIFICADOR DE SOLICITUD
========================================= */

function apiRequestKey(accion, datos) {

  return JSON.stringify({

    sesion: sessionVersion,

    accion: accion,

    datos: apiNormalizar(datos)

  });

}


/* =========================================
   LIMPIAR SOLICITUDES PENDIENTES
========================================= */

function apiClearPending() {

  API_PENDING.clear();

}


/* =========================================
   EJECUTAR SOLICITUD AL BACKEND
========================================= */

async function apiRequest(accion, datos = {}) {

  if (!googleToken) {

    throw new Error(

      "Debes iniciar sesión."

    );

  }

  const current = sessionVersion;

  const token = googleToken;

  const inicio = performance.now();

  let response;


  /* ---------------------------------------
     COMUNICACIÓN CON CLOUDFLARE
  --------------------------------------- */

  try {

    response = await fetch(CONFIG.API_URL, {

      method: "POST",

      cache: "no-store",

      headers: {

        "Content-Type": "application/json",

        "Authorization": "Bearer " + token

      },

      body: JSON.stringify({

        accion,

        datos

      })

    });

  } catch (error) {

    if (current !== sessionVersion) {

      throw new Error(

        "La sesión ha cambiado."

      );

    }

    throw new Error(

      "No se pudo conectar con el servidor."

    );

  }


  /* ---------------------------------------
     VALIDAR SESIÓN
  --------------------------------------- */

  if (current !== sessionVersion) {

    throw new Error(

      "La sesión ha cambiado."

    );

  }


  /* ---------------------------------------
     PROCESAR RESPUESTA
  --------------------------------------- */

  let result;

  try {

    result = await response.json();

  } catch {

    if (current !== sessionVersion) {

      throw new Error(

        "La sesión ha cambiado."

      );

    }

    if (response.status === 401) {

      apiClearPending();

      logout(

        "Tu sesión expiró o no tienes acceso."

      );

    }

    throw new Error(

      "El servidor devolvió una respuesta inválida."

    );

  }


  /* ---------------------------------------
     COMPROBAR SESIÓN NUEVAMENTE
  --------------------------------------- */

  if (current !== sessionVersion) {

    throw new Error(

      "La sesión ha cambiado."

    );

  }


  /* ---------------------------------------
     MEDIR RENDIMIENTO
  --------------------------------------- */

  const tiempo = Math.round(

    performance.now() - inicio

  );

  console.debug(

    "[Automation Hub API]",

    accion,

    tiempo + " ms",

    "HTTP " + response.status

  );


  /* ---------------------------------------
     VALIDAR FORMATO
  --------------------------------------- */

  if (

    !result ||

    typeof result !== "object"

  ) {

    throw new Error(

      "Respuesta inválida del servidor."

    );

  }


  /* ---------------------------------------
     GESTIONAR ERRORES Y PERMISOS
  --------------------------------------- */

  if (!response.ok || !result.ok) {

    if (

      response.status === 401 ||

      result.code === "ACCESS_DENIED"

    ) {

      apiClearPending();

      logout(

        "Tu sesión expiró o no tienes acceso."

      );

    }

    throw new Error(

      result.error ||

      "No se pudo completar la operación."

    );

  }

  return result.data;

}


/* =========================================
   API PRINCIPAL
========================================= */

async function api(accion, datos = {}) {

  if (!googleToken) {

    throw new Error(

      "Debes iniciar sesión."

    );

  }


  /* ---------------------------------------
     OPERACIONES DE ESCRITURA

     No reutilizar solicitudes de escritura.
     Invalidar referencias a lecturas pendientes.
  --------------------------------------- */

  if (!API_READ_ACTIONS.has(accion)) {

    apiClearPending();

    try {

      return await apiRequest(

        accion,

        datos

      );

    } finally {

      apiClearPending();

    }

  }


  /* ---------------------------------------
     OPERACIONES DE LECTURA
  --------------------------------------- */

  const key = apiRequestKey(

    accion,

    datos

  );


  /* ---------------------------------------
     EVITAR SOLICITUDES SIMULTÁNEAS DUPLICADAS
  --------------------------------------- */

  if (API_PENDING.has(key)) {

    console.debug(

      "[Automation Hub API]",

      accion,

      "Solicitud reutilizada"

    );

    return API_PENDING.get(key);

  }


  /* ---------------------------------------
     CREAR SOLICITUD
  --------------------------------------- */

  const solicitud = apiRequest(

    accion,

    datos

  );

  API_PENDING.set(

    key,

    solicitud

  );

  try {

    return await solicitud;

  } finally {

    if (API_PENDING.get(key) === solicitud) {

      API_PENDING.delete(key);

    }

  }

}


/* =========================================
   API DEL WORKSPACE ACTIVO
========================================= */

async function workspaceAPI(accion, datos = {}) {

  if (!APP.workspaceId) {

    throw new Error(

      "Selecciona un espacio de trabajo."

    );

  }

  const workspace = APP.workspaceId;

  const current = sessionVersion;

  const resultado = await api(

    accion,

    {

      ...datos,

      id_workspace: workspace

    }

  );


  /* ---------------------------------------
     EVITAR RESPUESTAS DE OTRO WORKSPACE
  --------------------------------------- */

  if (

    current !== sessionVersion ||

    workspace !== APP.workspaceId

  ) {

    throw new Error(

      "El espacio de trabajo ha cambiado."

    );

  }

  return resultado;

}


/* =========================================
   CARGA UNIFICADA DEL WORKSPACE
========================================= */

async function apiCargarWorkspace() {

  return workspaceAPI(

    "workspaces.cargar"

  );

}


/* =========================================
   FIN DE API.JS
   AUTOMATION HUB
   ETAPA 3F
   BACKEND V7
   ESQUEMA V2.1
========================================= */
