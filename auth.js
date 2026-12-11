
function statusMessage(message, type = "") {

  const element = document.getElementById(
    "loginStatus"
  );

  element.textContent = message;

  element.className = "status " + type;

}


async function handleCredential(response) {

  if (!response?.credential) {

    statusMessage(
      "Google no devolvió una credencial válida.",
      "error"
    );

    return;

  }

  const current = ++sessionVersion;

  googleToken = response.credential;

  statusMessage(
    "Verificando identidad y permisos...",
    "loading"
  );

  try {

    const user = await api("usuarios.me");

    const workspaces = await api(
      "workspaces.listar"
    );

    if (current !== sessionVersion) {
      return;
    }

    if (
      !Array.isArray(workspaces) ||
      !workspaces.length
    ) {

      throw new Error(
        "No tienes espacios de trabajo autorizados."
      );

    }

    await startApp(user, workspaces);

  } catch (error) {

    if (current !== sessionVersion) {
      return;
    }

    logout(error.message);

  }

}


function logout(message = "") {

  sessionVersion++;

  googleToken = null;

  resetApp();

  document.getElementById(
    "appScreen"
  ).hidden = true;

  document.getElementById(
    "loginScreen"
  ).hidden = false;

  if (window.google?.accounts?.id) {

    google.accounts.id.disableAutoSelect();

  }

  statusMessage(

    message ||
    "Inicia sesión con tu cuenta de Google.",

    message ? "error" : ""

  );

}


function initializeGoogle() {

  if (
    !CONFIG.GOOGLE_CLIENT_ID
      .endsWith(".apps.googleusercontent.com")
  ) {

    statusMessage(
      "Client ID de Google inválido.",
      "error"
    );

    return;

  }

  if (!window.google?.accounts?.id) {

    statusMessage(
      "No se pudo cargar Google. Recarga la página.",
      "error"
    );

    return;

  }

  google.accounts.id.initialize({

    client_id: CONFIG.GOOGLE_CLIENT_ID,

    callback: handleCredential,

    auto_select: false

  });

  google.accounts.id.renderButton(

    document.getElementById("googleButton"),

    {

      theme: "outline",

      size: "large",

      text: "signin_with",

      shape: "rectangular",

      locale: "es",

      width: Math.min(

        360,

        document.getElementById(
          "googleButton"
        ).clientWidth

      )

    }

  );

}
