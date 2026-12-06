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

// Lista de productos, con filtros opcionales: ?categoria=protecciones&q=peto
app.get("/api/productos", (req, res) => {
  const { categoria, q } = req.query;
  let sql = "SELECT * FROM productos WHERE activo = 1";
  const params = [];

  if (categoria) {
    sql += " AND categoria = ?";
    params.push(categoria);
  }
  if (q) {
    sql += " AND nombre LIKE ?";
    params.push(`%${q}%`);
  }

  const productos = db.prepare(sql).all(...params);
  res.json(productos.map((p) => ({ ...p, tallas: tallasDe.all(p.id) })));
});

// Un solo producto
app.get("/api/productos/:id", (req, res) => {
  const producto = db
    .prepare("SELECT * FROM productos WHERE id = ? AND activo = 1")
    .get(req.params.id);
  if (!producto)
    return res.status(404).json({ error: "Producto no encontrado" });
  res.json({ ...producto, tallas: tallasDe.all(producto.id) });
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});
