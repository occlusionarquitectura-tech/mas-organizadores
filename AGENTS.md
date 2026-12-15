# Más Organizadores 3D

- Mantener fuera del chat el HTML, sus vistas previas, los recursos binarios y cualquier bloque codificado en base64. Antes de traer HTML al chat o de generar una salida extensa, detenerse y pedir autorización a Papoman.
- No imprimir archivos completos. Limitar diagnósticos a contadores, nombres, hashes y mensajes de error breves. Procesar los datos fuera de la conversación.
- Editar únicamente los módulos afectados. La limpieza de la habitación está en src/limpiar.js, el historial en src/estado.js y la exportación en src/render.js.
- Conservar la clave de guardado mas-casa-3d-v1 y las rutas relativas de GitHub Pages. Mantener el mismo enlace público.
- Probar los cambios en una sesión aislada. Para la limpieza, comprobar cancelar, confirmar, medidas, puertas y ventanas, deshacer y rehacer. Nunca borrar un proyecto real para probar.
- Registrar los cambios en Git, verificar el despliegue de Pages y distinguir siempre las pruebas locales de las públicas.
