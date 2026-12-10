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
// ---------- Pedidos ----------
const UMBRAL_ENVIO_GRATIS = 1500;
const COSTO_ENVIO = 150; // AJUSTA: debe ser igual a STANDARD_SHIPPING_COST de data.js
const COUPONS = {
  LOBOS10: {
    rate: 0.1,
    label: "Cupón LOBOS10 verificado (10% descuento de matrícula aplicado)",
  },
  DOJO15: {
    rate: 0.15,
    label: "Cupón DOJO15 verificado (15% descuento selección aplicada)",
  },
};

function cotizar(itemsEntrada, cupon) {
  if (!Array.isArray(itemsEntrada) || itemsEntrada.length === 0) {
    throw new Error("El carrito está vacío");
  }
  const buscarProducto = db.prepare(
    "SELECT * FROM productos WHERE id = ? AND activo = 1",
  );
  const buscarTalla = db.prepare(
    "SELECT stock FROM tallas WHERE producto_id = ? AND talla = ?",
  );

  const items = itemsEntrada.map((it) => {
    const qty = Number(it.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20)
      throw new Error("Cantidad inválida");
    const prod = buscarProducto.get(String(it.id));
    if (!prod) throw new Error(`Producto no disponible: ${it.id}`);
    const talla = buscarTalla.get(prod.id, String(it.size));
    if (!talla)
      throw new Error(`Talla no disponible para ${prod.nombre}: ${it.size}`);
    if (talla.stock < qty)
      throw new Error(
        `Sin existencias suficientes de ${prod.nombre} (talla ${it.size})`,
      );
    return {
      id: prod.id,
      nombre: prod.nombre,
      talla: String(it.size),
      qty,
      precio: prod.precio,
      importe: prod.precio * qty,
    };
  });

  const subtotal = items.reduce((acc, i) => acc + i.importe, 0);
  const codigo = String(cupon || "")
    .trim()
    .toUpperCase();
  const porcentaje = COUPONS[codigo]?.rate || 0;
  const descuento = Math.round(subtotal * porcentaje * 100) / 100;
  const envio = subtotal >= UMBRAL_ENVIO_GRATIS ? 0 : COSTO_ENVIO;
  const total = Math.round((subtotal - descuento + envio) * 100) / 100;
  const iva = Math.round((total - total / 1.16) * 100) / 100; // IVA incluido en el precio

  return {
    items,
    subtotal,
    descuento,
    envio,
    total,
    iva,
    cupon: porcentaje ? codigo : null,
  };
}

// Calcula el total real a partir del carrito (no guarda nada)
app.post("/api/pedidos/cotizar", (req, res) => {
  try {
    res.json(cotizar(req.body.items, req.body.cupon));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Registra el pedido como "pendiente"
app.post("/api/pedidos", (req, res) => {
  try {
    const { items, cupon, cliente = {} } = req.body;
    const c = {
      nombre: String(cliente.nombre || "").trim(),
      correo: String(cliente.correo || "").trim(),
      telefono: String(cliente.telefono || "").trim(),
      tipo: String(cliente.tipo || "").trim(),
      direccion: String(cliente.direccion || "").trim(),
      notas: String(cliente.notas || "").trim(),
    };
    if (!c.nombre) throw new Error("Falta el nombre");
    if (!c.correo.includes("@")) throw new Error("Correo inválido");
    if (c.tipo !== "Recoger en Dojang Central" && !c.direccion)
      throw new Error("Falta la dirección");

    const cot = cotizar(items, cupon);

    const registrar = db.transaction(() => {
      const { lastInsertRowid } = db
        .prepare(
          `
        INSERT INTO pedidos (nombre, correo, telefono, tipo_envio, direccion, notas, cupon, subtotal, envio, descuento, total, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pagado')
      `,
        )
        .run(
          c.nombre,
          c.correo,
          c.telefono,
          c.tipo,
          c.direccion,
          c.notas,
          cot.cupon,
          cot.subtotal,
          cot.envio,
          cot.descuento,
          cot.total,
        );

      const folio = `LOBOS-${new Date().getFullYear()}-${String(lastInsertRowid).padStart(4, "0")}`;
      db.prepare("UPDATE pedidos SET folio = ? WHERE id = ?").run(
        folio,
        lastInsertRowid,
      );

      const insertarItem = db.prepare(`
        INSERT INTO pedido_items (pedido_id, producto_id, nombre, talla, cantidad, precio_unitario)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      // Solo descuenta si todavía hay existencias suficientes
      const descontar = db.prepare(
        "UPDATE tallas SET stock = stock - ? WHERE producto_id = ? AND talla = ? AND stock >= ?",
      );

      for (const i of cot.items) {
        insertarItem.run(
          lastInsertRowid,
          i.id,
          i.nombre,
          i.talla,
          i.qty,
          i.precio,
        );
        const r = descontar.run(i.qty, i.id, i.talla, i.qty);
        if (r.changes !== 1) {
          // Al lanzar el error, SQLite deshace todo el pedido
          throw new Error(
            `Sin existencias suficientes de ${i.nombre} (talla ${i.talla})`,
          );
        }
      }
      return folio;
    });

    const folio = registrar();
    res.status(201).json({
      folio,
      estado: "pagado",
      total: cot.total,
      subtotal: cot.subtotal,
      descuento: cot.descuento,
      envio: cot.envio,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});
