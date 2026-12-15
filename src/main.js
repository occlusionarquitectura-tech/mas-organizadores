import { leerPrendas } from './prendas.js?v=sastreria1'
import { iniciarInterfaz } from './interfaz.js'
import { iniciarEstado } from './estado.js'
import { iniciarMotor } from './motor.js?v=sastreria1'
import { iniciarEscena } from './escena.js?v=sastreria1'
import { iniciarCamara } from './camara.js'
import { iniciarSeleccion } from './seleccion.js'
import { iniciarMuebles } from './muebles.js?v=tejidos1'
import { iniciarControles } from './controles.js'
import { iniciarLimpiar } from './limpiar.js'
import { iniciarRender } from './render.js?v=sastreria1'
import { iniciarDialogos } from './dialogos.js'
import { iniciarHabitacion } from './habitacion.js'
import { iniciarInicio } from './inicio.js'

async function recurso(ruta) {
  const respuesta = await fetch(new URL(ruta, document.baseURI))
  if (!respuesta.ok) throw new Error(ruta + ' (' + respuesta.status + ')')
  return respuesta
}

async function iniciar() {
  const [{ models, images }, buffer, prendas] = await Promise.all([
    recurso('catalogo.json').then(r => r.json()),
    recurso('assets/geometria.bin').then(r => r.arrayBuffer()),
    recurso('assets/prendas.bin?v=sastreria1').then(r=>r.arrayBuffer()).then(leerPrendas).catch(e=>{console.warn('Sin colección de prendas',e);return null})
  ])
  const app3d = { models, img: images, buffer, prendas }
  iniciarInterfaz(app3d)
  iniciarEstado(app3d)
  iniciarMotor(app3d)
  iniciarEscena(app3d)
  iniciarCamara(app3d)
  iniciarSeleccion(app3d)
  iniciarMuebles(app3d)
  iniciarControles(app3d)
  iniciarLimpiar(app3d)
  iniciarRender(app3d)
  iniciarDialogos(app3d)
  iniciarHabitacion(app3d)
  iniciarInicio(app3d)
}

iniciar().catch(error => {
  console.error(error)
  const aviso = document.querySelector('#loading')
  aviso.textContent = 'No se pudo iniciar el diseñador. Recarga la página para volver a intentarlo.'
  aviso.hidden = false
})
