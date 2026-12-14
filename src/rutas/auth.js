const express = require("express");

function crearRutasAuth(controladorAuth) {
  const router = express.Router();

  router.get("/registro", controladorAuth.mostrarRegistro);
  router.post("/registro", controladorAuth.registrar);
  router.get("/login", controladorAuth.mostrarLogin);
  router.post("/login", controladorAuth.ingresar);
  router.post("/salir", controladorAuth.salir);

  return router;
}

module.exports = crearRutasAuth;
