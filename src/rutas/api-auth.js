const express = require("express");

function crearRutasApiAuth(controladorApiAuth) {
  const router = express.Router();

  router.post("/registro", controladorApiAuth.registrar);
  router.post("/login", controladorApiAuth.ingresar);
  router.get("/sesion", controladorApiAuth.sesion);
  router.post("/salir", controladorApiAuth.salir);

  return router;
}

module.exports = crearRutasApiAuth;
