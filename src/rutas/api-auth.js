const express = require("express");

function crearRutasApiAuth(controladorApiAuth) {
  const router = express.Router();

  router.post("/registro", controladorApiAuth.registrar);

  return router;
}

module.exports = crearRutasApiAuth;
