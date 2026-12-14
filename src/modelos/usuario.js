const mongoose = require("mongoose");

const esquemaUsuario = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    claveHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

const Usuario = mongoose.model("usuario", esquemaUsuario);

module.exports = Usuario;
