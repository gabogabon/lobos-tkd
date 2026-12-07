const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const db = new Database(path.join(__dirname, "lobos.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS productos (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    categoria_label TEXT,
    disciplina TEXT,
    descripcion TEXT,
    precio REAL NOT NULL,
    imagen TEXT,
    galeria TEXT NOT NULL DEFAULT '[]',
    specs TEXT NOT NULL DEFAULT '[]',
    etiqueta TEXT,
    etiqueta_tipo TEXT,
    es_nuevo INTEGER NOT NULL DEFAULT 0,
    popularidad INTEGER NOT NULL DEFAULT 0,
    talla_default TEXT,
    activo INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS tallas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    producto_id TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    talla TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 10
  );
`);

// Lee los productos que ya tenías en public/assets/js/data.js
function leerProductosDeDataJs() {
  const ruta = path.join(__dirname, "public", "assets", "js", "data.js");
  const codigo = fs.readFileSync(ruta, "utf8");
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(codigo, sandbox);
  const datos = sandbox.window.LOBOS_DATA || sandbox.LOBOS_DATA;
  return datos.PRODUCTS;
}
db.exec(`
  CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    folio TEXT,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL,
    telefono TEXT,
    tipo_envio TEXT,
    direccion TEXT,
    notas TEXT,
    cupon TEXT,
    subtotal REAL NOT NULL,
    envio REAL NOT NULL,
    descuento REAL NOT NULL,
    total REAL NOT NULL,
    estado TEXT NOT NULL DEFAULT 'pendiente',
    stripe_session_id TEXT,
    creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pedido_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id TEXT NOT NULL,
    nombre TEXT NOT NULL,
    talla TEXT NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario REAL NOT NULL
  );
`);
const total = db.prepare("SELECT COUNT(*) AS n FROM productos").get().n;

if (total === 0) {
  const productos = leerProductosDeDataJs();

  const insertarProducto = db.prepare(`
    INSERT INTO productos (id, nombre, categoria, categoria_label, disciplina, descripcion,
      precio, imagen, galeria, specs, etiqueta, etiqueta_tipo, es_nuevo, popularidad, talla_default)
    VALUES (@id, @nombre, @categoria, @categoria_label, @disciplina, @descripcion,
      @precio, @imagen, @galeria, @specs, @etiqueta, @etiqueta_tipo, @es_nuevo, @popularidad, @talla_default)
  `);
  const insertarTalla = db.prepare(
    "INSERT INTO tallas (producto_id, talla, stock) VALUES (?, ?, ?)",
  );

  db.transaction(() => {
    for (const p of productos) {
      insertarProducto.run({
        id: String(p.id),
        nombre: p.name,
        categoria: p.category,
        categoria_label: p.categoryLabel ?? "",
        disciplina: p.discipline ?? "",
        descripcion: p.description ?? "",
        precio: p.price,
        imagen: p.image ?? "",
        galeria: JSON.stringify(p.gallery || [p.image]),
        specs: JSON.stringify(p.specs || []),
        etiqueta: p.badge ?? "",
        etiqueta_tipo: p.badgeType ?? "",
        es_nuevo: p.isNew ? 1 : 0,
        popularidad: p.popularity ?? 0,
        talla_default: p.defaultSize ?? null,
      });
      for (const talla of p.sizes)
        insertarTalla.run(String(p.id), String(talla), 10);
    }
  })();

  console.log(`Base de datos inicializada con ${productos.length} productos`);
}

module.exports = db;
