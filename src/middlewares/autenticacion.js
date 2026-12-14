function exigirSesionWeb(req, res, next) {
  if (!req.session?.usuario) {
    return res.redirect(303, "/auth/login");
  }
  return next();
}

function exigirSesionApi(req, res, next) {
  if (!req.session?.usuario) {
    return res.status(401).json({ error: "No autenticado." });
  }
  return next();
}

module.exports = {
  exigirSesionWeb,
  exigirSesionApi,
};
