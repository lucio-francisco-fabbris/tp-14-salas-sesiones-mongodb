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

function crearControladorApiAuth(servicioAuth) {
  async function registrar(req, res, next) {
    try {
      const usuario = await servicioAuth.registrar(req.body);
      return res.status(201).json(usuario);
    } catch (error) {
      if (error.status === 400 || error.status === 409) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  async function ingresar(req, res, next) {
    try {
      const usuario = await servicioAuth.autenticar(req.body);
      await regenerarSesion(req);
      req.session.usuario = usuario;
      await guardarSesion(req);

      return res.status(200).json({ usuario });
    } catch (error) {
      if (error.status === 400 || error.status === 401) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  function sesion(req, res) {
    if (!req.session?.usuario) {
      return res.status(401).json({ error: "No autenticado." });
    }

    return res.status(200).json({ usuario: req.session.usuario });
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

      return res.status(204).end();
    } catch (error) {
      next(error);
    }
  }

  return {
    registrar,
    ingresar,
    sesion,
    salir,
  };
}

module.exports = crearControladorApiAuth;
