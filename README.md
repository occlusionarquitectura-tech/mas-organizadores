# Más Organizadores 3D

[Abrir el diseñador](https://occlusionarquitectura-tech.github.io/mas-organizadores/)

GitHub Pages sirve la raíz de main. Los módulos ES funcionan directamente desde un servidor HTTP. Se conserva Three.js r101 para mantener la compatibilidad con el visor y el render HD. No se necesitan pasos de compilación para publicar la raíz.

Para desarrollo con Vite, instalar Node 22.12 o superior y ejecutar npm install y npm run dev. El comando npm run build genera dist y npm run preview permite revisarlo.

## Mantenimiento

- src/main.js carga el catálogo y las geometrías. Los módulos reciben el estado compartido en app3d.
- src/limpiar.js controla el cuadro de confirmación. src/estado.js conserva el diseño y el historial.
- src/habitacion.js gestiona las medidas y aberturas. src/muebles.js gestiona el catálogo y las piezas.
- src/motor.js y src/escena.js reconstruyen los modelos. src/render.js genera las imágenes.
- catalogo.json contiene los nombres de las superficies y pares [posición en bytes, cantidad de elementos] para assets/geometria.bin. Coordenadas Int16 en centésimas de unidad e índices Uint16, little-endian. Actualizar siempre ambos archivos juntos.
- El respaldo anterior a la migración está en la rama respaldo/antes-migracion-20261215-5cc0a13. La copia original v4 conserva el SHA-256 6930152c1d9d4d5698e3d7e79b6077d38c524a964eba6737c29b86e4d6f06ae9.

## Prueba de la habitación

Instalar Chromium con npx playwright install chromium. Ejecutar npm run test:limpiar con el servidor local de Vite activo o npm run test:limpiar -- https://occlusionarquitectura-tech.github.io/mas-organizadores/ para probar Pages en una sesión temporal.
