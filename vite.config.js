import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// El catálogo usa rutas relativas dinámicas. Conservamos los nombres originales.
export default defineConfig({
  base: './',
  publicDir: false,
  build: { assetsInlineLimit: 0 },
  plugins: [{
    name: 'recursos-del-catalogo',
    apply: 'build',
    writeBundle(options) {
      for (const ruta of ['assets', 'vendor', 'catalogo.json']) {
        cpSync(resolve(ruta), resolve(options.dir, ruta), { recursive: true })
      }
    }
  }]
})
