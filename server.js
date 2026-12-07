const express = require("express");
const path = require("path");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/salud", (req, res) => {
  res.json({ ok: true, mensaje: "Servidor de Lobos TKD funcionando" });
});

const tallasDe = db.prepare(
  "SELECT talla, stock FROM tallas WHERE producto_id = ? ORDER BY id",
);

// Convierte una fila de la base de datos a la forma que usa store.js
function aProducto(fila) {
  const tallas = tallasDe.all(fila.id);
  return {
    id: fila.id,
    name: fila.nombre,
    category: fila.categoria,
    categoryLabel: fila.categoria_label ?? "",
    discipline: fila.disciplina ?? "",
    description: fila.descripcion ?? "",
    price: fila.precio,
    image: fila.imagen,
    gallery: JSON.parse(fila.galeria),
    specs: JSON.parse(fila.specs),
    badge: fila.etiqueta ?? "",
    badgeType: fila.etiqueta_tipo ?? "",
    isNew: Boolean(fila.es_nuevo),
    popularity: fila.popularidad,
    defaultSize: fila.talla_default,
    sizes: tallas.map((t) => t.talla),
    stock: Object.fromEntries(tallas.map((t) => [t.talla, t.stock])),
  };
}

app.get("/api/productos", (req, res) => {
  const filas = db.prepare("SELECT * FROM productos WHERE activo = 1").all();
  res.json(filas.map(aProducto));
});

app.get("/api/productos/:id", (req, res) => {
  const fila = db
    .prepare("SELECT * FROM productos WHERE id = ? AND activo = 1")
    .get(req.params.id);
  if (!fila) return res.status(404).json({ error: "Producto no encontrado" });
  res.json(aProducto(fila));
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});
