const express = require("express");
const { exigirSesionWeb } = require("../middlewares/autenticacion");

function crearRouterReservas(controladorReservas, validarReserva) {
  const router = express.Router();

  router.use((req, res, next) => {
    res.locals.seccion = "Reservas de salas";
    next();
  });

  router.get("/", controladorReservas.listar);

  router.get("/nueva", exigirSesionWeb, controladorReservas.mostrarNueva);

  router.get("/:id/editar", exigirSesionWeb, controladorReservas.mostrarEditar);

  router.get("/:id/estado", exigirSesionWeb, controladorReservas.mostrarEstado);

  router.get(
    "/:id/eliminar",
    exigirSesionWeb,
    controladorReservas.mostrarEliminar,
  );

  router.get("/:id", controladorReservas.mostrarDetalle);

  router.post("/", exigirSesionWeb, validarReserva, controladorReservas.crear);

  router.post("/:id/editar", exigirSesionWeb, controladorReservas.editar);

  router.post(
    "/:id/estado",
    exigirSesionWeb,
    controladorReservas.cambiarEstado,
  );

  router.post("/:id/eliminar", exigirSesionWeb, controladorReservas.eliminar);

  return router;
}

module.exports = crearRouterReservas;
