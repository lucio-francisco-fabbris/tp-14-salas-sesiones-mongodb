function escaparRegexLiteral(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function leerEnteroEnRango(valor, nombre, predeterminado, minimo, maximo) {
  if (valor === undefined) {
    return predeterminado;
  }

  if (typeof valor !== "string") {
    const error = new Error(
      `El parámetro ${nombre} debe ser un único valor de texto.`,
    );
    error.status = 400;
    throw error;
  }

  const limpio = valor.trim();
  if (limpio === "") {
    const error = new Error(`El parámetro ${nombre} no puede estar vacío.`);
    error.status = 400;
    throw error;
  }

  const numero = Number(limpio);
  if (
    !Number.isFinite(numero) ||
    !Number.isInteger(numero) ||
    numero < minimo ||
    numero > maximo
  ) {
    const error = new Error(
      `El parámetro ${nombre} debe ser un entero entre ${minimo} y ${maximo}.`,
    );
    error.status = 400;
    throw error;
  }

  return numero;
}

function leerCriterios(query = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    const error = new Error("Los parámetros de consulta no son válidos.");
    error.status = 400;
    throw error;
  }

  const permitidos = ["q", "sala", "orden", "pagina", "limite"];
  const recibidos = Object.keys(query);
  const desconocidos = recibidos.filter((clave) => !permitidos.includes(clave));

  if (desconocidos.length > 0) {
    const error = new Error(
      `Parámetros de consulta desconocidos: ${desconocidos.join(", ")}.`,
    );
    error.status = 400;
    throw error;
  }

  let q = "";
  if (query.q !== undefined) {
    if (typeof query.q !== "string") {
      const error = new Error(
        "El parámetro q debe ser un único valor de texto.",
      );
      error.status = 400;
      throw error;
    }
    q = query.q.trim();
    if (q.length > 60) {
      const error = new Error(
        "El parámetro q no puede superar los 60 caracteres.",
      );
      error.status = 400;
      throw error;
    }
  }

  let sala = "";
  if (query.sala !== undefined) {
    if (typeof query.sala !== "string") {
      const error = new Error(
        "El parámetro sala debe ser un único valor de texto.",
      );
      error.status = 400;
      throw error;
    }
    sala = query.sala.trim();
    if (sala.length > 80) {
      const error = new Error(
        "El parámetro sala no puede superar los 80 caracteres.",
      );
      error.status = 400;
      throw error;
    }
  }

  let orden = "estudiante";
  if (query.orden !== undefined) {
    if (typeof query.orden !== "string") {
      const error = new Error(
        "El parámetro orden debe ser un único valor de texto.",
      );
      error.status = 400;
      throw error;
    }
    const ordenLimpio = query.orden.trim();
    const ordenesValidos = ["estudiante", "personas-asc", "personas-desc"];
    if (!ordenesValidos.includes(ordenLimpio)) {
      const error = new Error(
        "El parámetro orden debe ser estudiante, personas-asc o personas-desc.",
      );
      error.status = 400;
      throw error;
    }
    orden = ordenLimpio;
  }

  const pagina = leerEnteroEnRango(query.pagina, "pagina", 1, 1, 1000);
  const limite = leerEnteroEnRango(query.limite, "limite", 2, 1, 20);

  return {
    q,
    qRegex: q ? new RegExp(escaparRegexLiteral(q), "i") : null,
    sala,
    orden,
    pagina,
    limite,
  };
}

module.exports = {
  leerCriterios,
  escaparRegexLiteral,
};
