const bcrypt = require("bcryptjs");
const { Buffer } = require("node:buffer");

const COSTO_BCRYPT = 12;

function validarEmail(valor) {
  if (typeof valor !== "string") {
    const error = new Error("El email debe ser un texto válido.");
    error.status = 400;
    throw error;
  }

  const normalizado = valor.trim().toLowerCase();
  if (normalizado === "" || normalizado.length > 120) {
    const error = new Error(
      "El email es obligatorio y no puede superar 120 caracteres.",
    );
    error.status = 400;
    throw error;
  }

  const formatoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizado);
  if (!formatoValido) {
    const error = new Error("El formato del email no es válido.");
    error.status = 400;
    throw error;
  }

  return normalizado;
}

function validarClave(valor) {
  if (typeof valor !== "string") {
    const error = new Error("La contraseña debe ser un texto válido.");
    error.status = 400;
    throw error;
  }

  if (valor.length < 12) {
    const error = new Error("La contraseña debe tener al menos 12 caracteres.");
    error.status = 400;
    throw error;
  }

  if (Buffer.byteLength(valor, "utf8") > 72) {
    const error = new Error("La contraseña no puede superar los 72 bytes.");
    error.status = 400;
    throw error;
  }

  return valor;
}

function crearServicioAuth(Usuario) {
  async function registrar(datos = {}) {
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      const error = new Error("Los datos de registro no son válidos.");
      error.status = 400;
      throw error;
    }

    const email = validarEmail(datos.email);
    const clave = validarClave(datos.clave);

    const existente = await Usuario.findOne({ email });
    if (existente) {
      const error = new Error("Ya existe una cuenta registrada con ese email.");
      error.status = 409;
      throw error;
    }

    const claveHash = await bcrypt.hash(clave, COSTO_BCRYPT);

    try {
      const creado = await Usuario.create({ email, claveHash });
      return {
        id: creado._id.toString(),
        email: creado.email,
      };
    } catch (error) {
      if (error && error.code === 11000) {
        const duplicado = new Error(
          "Ya existe una cuenta registrada con ese email.",
        );
        duplicado.status = 409;
        throw duplicado;
      }
      throw error;
    }
  }

  async function autenticar(datos = {}) {
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      const error = new Error("Los datos de ingreso no son válidos.");
      error.status = 400;
      throw error;
    }

    const email = validarEmail(datos.email);
    const clave = validarClave(datos.clave);

    const usuario = await Usuario.findOne({ email }).select("+claveHash");
    if (!usuario) {
      const error = new Error("Credenciales inválidas.");
      error.status = 401;
      throw error;
    }

    const coincide = await bcrypt.compare(clave, usuario.claveHash);
    if (!coincide) {
      const error = new Error("Credenciales inválidas.");
      error.status = 401;
      throw error;
    }

    return {
      id: usuario._id.toString(),
      email: usuario.email,
    };
  }

  return {
    registrar,
    autenticar,
  };
}

module.exports = {
  crearServicioAuth,
  validarEmail,
  validarClave,
};
