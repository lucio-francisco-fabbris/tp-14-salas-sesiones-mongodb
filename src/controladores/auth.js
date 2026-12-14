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

  return {
    mostrarRegistro,
    registrar,
  };
}

module.exports = crearControladorAuth;
