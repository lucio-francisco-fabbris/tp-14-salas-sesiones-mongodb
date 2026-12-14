const { Router } = require("express");
const { exigirSesionApi } = require("../middlewares/autenticacion");

function crearRouterApiReservas(controladorApi) {
  const router = Router();

  router.get("/", controladorApi.listar);
  router.get("/consulta", controladorApi.consultar);
  router.get("/:id", controladorApi.obtenerPorId);
  router.post("/", exigirSesionApi, controladorApi.crear);

  router.put("/:id", exigirSesionApi, controladorApi.reemplazar);
  router.patch("/:id", exigirSesionApi, controladorApi.modificar);
  router.delete("/:id", exigirSesionApi, controladorApi.eliminar);
  return router;
}

module.exports = crearRouterApiReservas;
