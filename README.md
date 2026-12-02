# Croma v0.1
PWA estática, sin dependencias, sin backend. El audio se procesa localmente.

## Ejecutar
En esta carpeta: `python -m http.server 8000` y abrir http://localhost:8000 en el ordenador. Para el micrófono del iPhone hay que servir la web por HTTPS (localhost solo funciona en el propio dispositivo).

## Publicar
En Cloudflare Pages, crear un proyecto de subida directa y subir el contenido de esta carpeta. No requiere compilación. Abrir la URL HTTPS en Safari > Compartir > Añadir a pantalla de inicio. Activar el micrófono. La caché permite abrir la app offline tras una carga inicial satisfactoria.

## Alcance
Afinador monofónico YIN, rango aproximado 45–1500 Hz. No validado aún con instrumentos físicos ni Safari iOS. Los ajustes y afinaciones se guardan en localStorage. La biblioteca no impone notas al afinador. El bajo E1 queda fuera del rango actual del detector.
