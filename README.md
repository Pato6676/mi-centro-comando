# Mi Centro de Comando

Panel personal **modular** y 100 % estático (HTML + CSS + JavaScript vanilla). Sin servidores, sin librerías, sin cuentas. Funciona en GitHub Pages y se instala como PWA en iPhone, iPad y escritorio.

## Personalización total
- **+ Agregar sección**: catálogo de 15 secciones; puedes agregar varias del mismo tipo (dos listas de tareas, dos cuentas regresivas…).
- **Organizar**: muestra controles en cada tarjeta (mover, ancho, renombrar, ocultar, quitar).
- **Personalizar**: gestor con pestañas *Secciones* (reordenar con arrastre o flechas, ocultar, quitar), *Catálogo*, *Apariencia* y *Datos*.
- **Plantillas** (pestaña con vista previa): Rosa Cuarzo, Rubí Noche, Lila & Lavanda, Menta & Salvia, Coral & Durazno, Minimalista Blanco, Carbón Monocromo, Nocturno Gaming y Arcade Fuego, más temas base (Medianoche, Grafito, Atardecer, Bosque, Claro, Arena). Al aplicar una puedes elegir *solo estilo* o *estilo + distribución sugerida*.
- **Estilo propio**: paleta personalizada (fondo, brillos, tarjetas, texto, borde), color de acento libre, tarjetas cristal/sólidas, esquinas, tipografía, densidad y columnas. Puedes **guardarlo como tu plantilla** (hasta 12).
- Además: nombre para el saludo, zona horaria y moneda.

## Catálogo
Saludo y reloj · Accesos rápidos (logos reales con respaldo a monograma e imagen propia) · Tareas del día (etiquetas editables, traspaso de pendientes) · Notas rápidas · Temporizador y cronómetro · Gastos rápidos · Checklist mensual · Cuenta regresiva · Lista de compras · Hábitos diarios · Enlaces guardados · Bloc de ideas · Meta del día · Buscador (web o filtro del panel) · Respaldo y datos.

## Datos y respaldo
Todo se guarda en `localStorage` (`centroComando.v2`). **Exportar / Importar JSON** sincroniza entre dispositivos. Los datos de la versión 1 se migran automáticamente.

## Publicar y usar como app
- GitHub Pages: Settings → Pages → rama `main`, carpeta `/ (root)`.
- iPhone/iPad: abre el enlace en Safari → Compartir → *Agregar a pantalla de inicio*.
- Los logos de los accesos se descargan de servicios de favicons (requieren internet); sin conexión se muestra un monograma.

## Archivos
`index.html` · `styles.css` · `core.js` (utilidades, estado, fechas, audio) · `themes.js` (plantillas y paletas) · `widgets.js` (catálogo) · `app.js` (tablero y gestor) · `manifest.json` · `sw.js` · `icons/`
