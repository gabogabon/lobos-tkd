const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "lobos.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    subcategoria TEXT,
    descripcion TEXT,
    precio INTEGER NOT NULL,
    imagen TEXT,
    etiqueta TEXT,
    activo INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS tallas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    talla TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0
  );
`);

const total = db.prepare("SELECT COUNT(*) AS n FROM productos").get().n;

if (total === 0) {
  const ejemplos = [
    [
      "Dobok Lobos Competencia Master",
      "uniformes",
      "Kyorugi",
      1450,
      "WTF APROBADO",
      ["00", "0", "1", "2", "3", "4", "5"],
    ],
    [
      "Peto Reversible de Combate Kyorugi",
      "protecciones",
      "Combate",
      980,
      "BESTSELLER",
      ["CH", "M", "G", "XG"],
    ],
    [
      "Careta Oficial de Protección Shock-Absorb",
      "protecciones",
      "Seguridad",
      750,
      "WTF APROBADO",
      ["CH", "M", "G"],
    ],
    [
      "Cinta Negra Master Algodón Pesado 5cm",
      "cinturones",
      "Grados",
      480,
      "EDICIÓN MASTER",
      ["280cm", "300cm", "320cm"],
    ],
    [
      "Par de Espinilleras y Empeineras Pro Guard",
      "protecciones",
      "Miembros",
      690,
      "WTF APROBADO",
      ["S", "M", "L"],
    ],
    [
      "Guantillas de Combate Taekwondo WTF",
      "protecciones",
      "Guantes",
      520,
      "WTF APROBADO",
      ["S", "M", "L", "XL"],
    ],
    [
      "Palmeta / Raqueta Doble de Entrenamiento",
      "accesorios",
      "Pateo",
      390,
      "ENTRENAMIENTO",
      ["Estándar"],
    ],
    [
      "Mochila Maletín Táctico Dojang Pro",
      "accesorios",
      "Equipaje",
      1120,
      "NUEVO INGRESO",
      ["Única"],
    ],
  ];

  const insertarProducto = db.prepare(
    "INSERT INTO productos (nombre, categoria, subcategoria, precio, etiqueta) VALUES (?, ?, ?, ?, ?)",
  );
  const insertarTalla = db.prepare(
    "INSERT INTO tallas (producto_id, talla, stock) VALUES (?, ?, ?)",
  );

  db.transaction(() => {
    for (const [nombre, cat, sub, precio, etiqueta, tallas] of ejemplos) {
      const { lastInsertRowid } = insertarProducto.run(
        nombre,
        cat,
        sub,
        precio,
        etiqueta,
      );
      for (const t of tallas) insertarTalla.run(lastInsertRowid, t, 10);
    }
  })();

  console.log("Base de datos inicializada con productos de ejemplo");
}

module.exports = db;
