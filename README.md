# Lobos TKD: muro de noticias y tienda en línea para un gimnasio de Tae Kwon Do

Aplicación web para el gimnasio **Lobos Tae Kwon Do & Pro Shop**. Muestra las noticias y eventos del gimnasio y permite consultar el catálogo de artículos deportivos (con tallas y existencias), armar un carrito y registrar pedidos con un **pago simulado** que descuenta el inventario.

> Proyecto final de _Tópicos Avanzados de Programación_ · Instituto Tecnológico de Ciudad Madero · Semestre agosto–diciembre 2026.

## 1. El problema y a quién le sirve

El gimnasio de Tae Kwon Do de mi papá tiene una pequeña tienda de uniformes (doboks), equipo protector, cinturones y accesorios. Hasta ahora la venta era solo presencial: para saber si había un artículo, en qué talla y a qué precio, el cliente tenía que ir al gimnasio o preguntar por mensaje. Las noticias del gimnasio (exámenes de cinta, torneos, avisos) se difundían de forma dispersa y no existía un lugar único para consultarlas.

**Beneficiarios:** el gimnasio y su dueño, y los alumnos y padres de familia que compran equipo o siguen las noticias.

## 2. La solución

Un sitio web con tres pantallas principales:

- **Inicio y muro de noticias:** es lo primero que ve el visitante. Incluye filtros por categoría (graduaciones, competición, dojang).
- **Tienda:** catálogo con búsqueda, filtros por categoría, orden por precio o popularidad, paginación y ficha detallada de cada artículo (galería, especificaciones, selector de talla y cantidad).
- **Carrito y pago:** carrito lateral con barra de progreso hacia el **envío gratis** (compras de $1,500 MXN o más), cupones de descuento y formulario de pago con tarjeta.

Funciones principales:

- Catálogo servido desde una base de datos SQLite.
- Existencias por talla: las tallas agotadas aparecen tachadas y no se pueden elegir.
- El **servidor recalcula el total** a partir de los precios de la base de datos; nunca confía en los precios que manda el navegador.
- Al confirmar el pedido se guarda en la base de datos y se **descuenta el inventario** en una sola transacción. Si falta stock, no se registra nada.

## 3. Capturas de pantalla

| Inicio y muro de noticias           | Tienda                              |
| ----------------------------------- | ----------------------------------- |
| ![Inicio](docs/capturas/inicio.png) | ![Tienda](docs/capturas/tienda.png) |

| Carrito                               | Pago                            |
| ------------------------------------- | ------------------------------- |
| ![Carrito](docs/capturas/carrito.png) | ![Pago](docs/capturas/pago.png) |

## 4. Tecnologías utilizadas

- **Frontend:** HTML, CSS y JavaScript sin frameworks.
- **Backend:** Node.js con Express.
- **Base de datos:** SQLite mediante `better-sqlite3`.
- **Control de versiones:** Git y GitHub.
- **Herramientas de apoyo:** Google Stitch (bocetos), Antigravity (generación del frontend) y Claude (ver la sección de IA).

## 5. Instalación y ejecución

**Requisitos:** Node.js 18.11 o superior (versión LTS recomendada) y Git.

```bash
git clone https://github.com/gabogabon/lobos-tkd.git
cd TU_REPOSITORIO
npm install
npm run dev
```

Abre **http://localhost:3000** en el navegador. Es importante entrar por esa dirección y no abriendo los archivos HTML directamente, porque el catálogo se pide al servidor.

La primera vez que arranca, el servidor crea el archivo `lobos.db` y lo llena con los productos definidos en `public/assets/js/data.js` (10 piezas de existencia por talla). Para reiniciar los datos, detén el servidor, borra `lobos.db`, `lobos.db-shm` y `lobos.db-wal`, y vuelve a ejecutar `npm run dev`.

## 6. Uso

1. En **Tienda** busca o filtra un artículo, elige talla y agrégalo al carrito.
2. Abre el carrito y pulsa **Ir a pagar**.
3. En la página de pago puedes aplicar un cupón (`LOBOS10` da 10 % y `DOJO15` da 15 %) y modificar los datos de entrega.
4. Paga con la tarjeta de prueba **4242 4242 4242 4242**, cualquier fecha futura y cualquier CVV de 3 dígitos.
5. Se muestra el folio del pedido (por ejemplo `LOBOS-2026-0001`) y el inventario del producto baja.

> Es un **pago simulado**: no se realiza ningún cargo. Los datos de la tarjeta se validan solo en el navegador y **nunca se envían al servidor**.

Endpoints disponibles:

| Método | Ruta                   | Descripción                                                       |
| ------ | ---------------------- | ----------------------------------------------------------------- |
| GET    | `/api/salud`           | Comprueba que el servidor responde                                |
| GET    | `/api/productos`       | Lista de productos con tallas y existencias                       |
| GET    | `/api/productos/:id`   | Un producto                                                       |
| POST   | `/api/pedidos/cotizar` | Calcula subtotal, descuento, envío, IVA y total desde el servidor |
| POST   | `/api/pedidos`         | Registra el pedido y descuenta el inventario                      |

## 7. Estructura del proyecto

```
.
├── public/                 # Sitio que ve el cliente
│   ├── index.html          # Inicio y muro de noticias
│   ├── tienda.html         # Catálogo de productos
│   ├── pago.html           # Resumen del pedido y pago
│   └── assets/
│       ├── css/styles.css  # Estilos
│       ├── img/            # Imágenes y logotipo
│       └── js/
│           ├── data.js     # Productos iniciales y constantes de la tienda
│           ├── app.js      # Carrito, cabecera y navegación compartida
│           ├── store.js    # Filtros, búsqueda, paginación y detalle
│           └── checkout.js # Validación y envío del pedido
├── server.js               # Servidor Express y API
├── db.js                   # Esquema de la base de datos y carga inicial
├── package.json
└── .gitignore              # Excluye node_modules, .env y lobos.db
```

Tablas de la base de datos: `productos`, `tallas` (existencias por talla), `pedidos` y `pedido_items`.

## 8. Decisiones de diseño

- **Express y SQLite en lugar de Next.js y Supabase** (lo planteado en la propuesta). Ya tenía el frontend terminado en HTML, CSS y JavaScript; migrarlo habría costado tiempo sin aportar funcionalidad. SQLite no requiere cuentas ni configuración, lo que facilita ejecutar el proyecto en cualquier equipo.
- **Pago simulado en lugar de Stripe.** Evita depender de un servicio externo durante la demostración. La parte importante, que es el cálculo en el servidor y el descuento de inventario, funciona igual que en un pago real.
- **Totales calculados en el servidor.** El navegador solo envía identificador, talla y cantidad. Así nadie puede pagar menos editando datos del carrito.
- **Transacción al registrar el pedido.** Si una talla no tiene existencias suficientes, la operación completa se deshace.
- **Frontend sin frameworks.** Menos herramientas que aprender y un diseño que ya estaba funcionando.

## 9. Uso de inteligencia artificial

- **Google Stitch:** bocetos iniciales de las pantallas.
- **Antigravity:** generación del frontend (páginas HTML, estilos y JavaScript del catálogo, carrito y pago).
- **Claude:** planeación del proyecto, redacción de la propuesta, diseño de la base de datos y de la API, conexión del frontend con el servidor, depuración de errores y redacción de esta documentación.

Las decisiones sobre el problema, los usuarios y cómo debía funcionar la solución fueron mías. Revisé y probé el código generado, y puedo explicar cada parte del proyecto.

## 10. Estado actual y trabajo futuro

**Funciona:** catálogo desde la base de datos con búsqueda, filtros, orden y paginación; ficha de producto; carrito; cupones y envío gratis; cálculo de totales en el servidor; registro de pedidos; descuento de inventario y tallas agotadas.

**Pendiente:**

- Muro de noticias administrable desde la base de datos (hoy el contenido del inicio es fijo).
- Panel de administración para que el dueño edite productos, existencias y noticias.
- Pago real con una pasarela como Stripe.
- Cuentas de usuario, historial de pedidos y aviso por correo.
- Autenticación en las rutas de administración y publicación del sitio en internet.

## 11. Autor

**Gabriel [Hernández Gallegos]** · Matrícula [26070002] · Tópicos Avanzados de Programación, Instituto Tecnológico de Ciudad Madero.
