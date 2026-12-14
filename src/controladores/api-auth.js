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

  return {
    registrar,
  };
}

module.exports = crearControladorApiAuth;
