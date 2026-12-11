
let googleToken = null;
let sessionVersion = 0;

async function api(accion, datos = {}) {

  if (!googleToken) {
    throw new Error("Debes iniciar sesión.");
  }

  const current = sessionVersion;

  const response = await fetch(CONFIG.API_URL, {

    method: "POST",

    cache: "no-store",

    headers: {

      "Content-Type": "application/json",

      "Authorization": "Bearer " + googleToken

    },

    body: JSON.stringify({
      accion,
      datos
    })

  });

  let result;

  try {

    result = await response.json();

  } catch {

    throw new Error(
      "El servidor devolvió una respuesta inválida."
    );

  }

  if (current !== sessionVersion) {

    throw new Error("La sesión ha cambiado.");

  }

  if (!response.ok || !result.ok) {

    if (
      response.status === 401 ||
      result.code === "ACCESS_DENIED"
    ) {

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


function workspaceAPI(accion, datos = {}) {

  if (!APP.workspaceId) {

    throw new Error(
      "Selecciona un espacio de trabajo."
    );

  }

  return api(accion, {

    ...datos,

    id_workspace: APP.workspaceId

  });

}
