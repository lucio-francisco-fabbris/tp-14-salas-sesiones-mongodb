const configuracion = require("../config/entorno");

function regenerarSesion(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function guardarSesion(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function destruirSesion(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function crearControladorAuth(servicioAuth) {
  function mostrarRegistro(req, res) {
    res.render("auth/registro", {
      title: "Crear cuenta",
      titulo: "Crear cuenta",
      error: null,
      emailIngresado: "",
      registrado: null,
    });
  }

  async function registrar(req, res, next) {
    const emailIngresado =
      typeof req.body?.email === "string" ? req.body.email.trim() : "";

    try {
      const usuario = await servicioAuth.registrar(req.body);
      return res.status(201).render("auth/registro", {
        title: "Crear cuenta",
        titulo: "Crear cuenta",
        error: null,
        emailIngresado: "",
        registrado: usuario,
      });
    } catch (error) {
      if (error.status === 400 || error.status === 409) {
        return res.status(error.status).render("auth/registro", {
          title: "Crear cuenta",
          titulo: "Crear cuenta",
          error: error.message,
          emailIngresado,
          registrado: null,
        });
      }
      next(error);
    }
  }

  function mostrarLogin(req, res) {
    res.render("auth/login", {
      title: "Iniciar sesión",
      titulo: "Iniciar sesión",
      error: null,
      emailIngresado: "",
    });
  }

  async function ingresar(req, res, next) {
    const emailIngresado =
      typeof req.body?.email === "string" ? req.body.email.trim() : "";

    try {
      const usuario = await servicioAuth.autenticar(req.body);
      await regenerarSesion(req);
      req.session.usuario = usuario;
      await guardarSesion(req);

      return res.redirect(303, "/reservas");
    } catch (error) {
      if (error.status === 400 || error.status === 401) {
        return res.status(error.status).render("auth/login", {
          title: "Iniciar sesión",
          titulo: "Iniciar sesión",
          error: error.message,
          emailIngresado,
        });
      }
      next(error);
    }
  }

  async function salir(req, res, next) {
    try {
      if (req.session) {
        await destruirSesion(req);
      }

      res.clearCookie("reservas.sid", {
        httpOnly: true,
        sameSite: "lax",
        secure: configuracion.entorno === "production",
      });

      return res.redirect(303, "/reservas");
    } catch (error) {
      next(error);
    }
  }

  return {
    mostrarRegistro,
    registrar,
    mostrarLogin,
    ingresar,
    salir,
  };
}

module.exports = crearControladorAuth;
