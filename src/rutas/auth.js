const express = require("express");

function crearRutasAuth(controladorAuth) {
  const router = express.Router();

  router.get("/registro", controladorAuth.mostrarRegistro);
  router.post("/registro", controladorAuth.registrar);

  return router;
}

module.exports = crearRutasAuth;
