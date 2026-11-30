# Mi Centro de Comando

Dashboard personal 100% autocontenido (HTML + CSS + JavaScript vanilla). Sin servidor, sin dependencias, sin red.

## Incluye
- Saludo según la hora, reloj, fecha y frase del día
- Accesos rápidos editables (clic en **Editar**, luego en un icono; **+** para agregar)
- Tareas del día por categoría (Universidad, Trabajo, Proyectos, Casa) con barra de progreso
- Notas con autoguardado y botón de copiar
- Pomodoro 25/5 con campanita suave (Web Audio API)
- Gastos en MXN (total de hoy y de la semana, lunes a domingo)
- Checklist mensual con botón **Reiniciar mes**
- Exportar / importar todo en JSON para sincronizar entre dispositivos

## Publicar en GitHub Pages
Settings → Pages → Deploy from a branch → rama `main`, carpeta `/ (root)`.

## Datos
Se guardan en `localStorage` del navegador (cada dispositivo tiene los suyos). Usa **Exportar JSON** en uno e **Importar JSON** en el otro.
Si "Portal Universitario" no tiene enlace, toca **Editar** y pega la URL.
