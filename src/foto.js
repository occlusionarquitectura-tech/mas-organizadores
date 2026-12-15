// La captura y las instrucciones permanecen en el dispositivo hasta que el usuario las adjunta.
export function instruccionesFoto({night,clothes,mode,state,lightable}){
  const luz=night
    ? 'Respeta la escena nocturna, la exposición y la oscuridad exterior. Conserva el ambiente tenue sin introducir luz de día.'
    : 'Mantén la luz de día. Suaviza la luz lateral con rebotes difusos naturales, blancos neutros con detalle y transiciones suaves en las sombras.';
  const led=!state.ledMuted && state.bays.some(b=>b.items.some(it=>it.led && it.y>0 && lightable(it.k)))
    ? 'Conserva solo los LED visibles encendidos, su temperatura y ubicación. Suaviza su caída de luz sin quemar las repisas.'
    : 'Todas las tiras LED están apagadas o ausentes. No ilumines las repisas desde dentro.';
  const prendas=clothes
    ? 'Conserva cada prenda, gancho, par de zapatos y accesorio visible en su posición, cantidad, orden y color. Realza solo las fibras de la tela y las texturas ya presentes.'
    : 'Mantén los espacios vacíos. No añadas ropa, perchas, zapatos ni decoración.';
  const camara=mode==='plan'?'Mantén la vista ortográfica en planta.':mode==='iso'?'Mantén la proyección isométrica.':'Mantén el punto de vista y la distancia focal.';
  return [
    'Edita la imagen adjunta de este clóset y devuelve una sola imagen con el realismo de una fotografía de interiores. Usa la captura como base exacta. El diseño ya está aprobado.',
    'Conserva el encuadre completo, la relación de aspecto, la perspectiva y todas las líneas y proporciones. '+camara+' No recortes, endereces, amplíes ni inventes partes fuera de cuadro.',
    'Respeta exactamente el número, tamaño, espesor y posición de los módulos, puertas, divisiones, cajones, repisas, rieles, barras, herrajes y espacios vacíos. Conserva muros, techo, aberturas, zócalos y el patrón, orientación y escala del piso. No añadas, borres, muevas ni rediseñes elementos. '+prendas,
    'Mejora únicamente el aspecto de la luz, las sombras y los materiales existentes. '+luz+' '+led+' No agregues ventanas, luminarias ni reflejos de objetos inexistentes.',
    'Añade sombras suaves de contacto, reflejos sutiles y microtextura de escala real sobre los mismos acabados y colores. Evita contornos de ilustración, plástico artificial, exceso de contraste, saturación y sobreexposición. No agregues texto ni marcas de agua.',
    'Antes de entregar, compara con la captura, en especial la distribución del clóset y la cámara. Ante cualquier duda, conserva el detalle original.'
  ].join('\n\n');
}

export function prepararChatGPT(app,captura,descargar){
  const dialog=app.modal, titulo=app.$('#modalHeading'), anterior=titulo.textContent;
  const foto=instruccionesFoto(app);
  const crear=(tag,clase,contenido)=>{
    const el=document.createElement(tag);
    if(clase)el.className=clase;
    if(contenido)el.textContent=contenido;
    if(tag==='button')el.type='button';
    return el;
  };
  const boton=crear('button','fotoIA');
  boton.append(crear('strong','','Mejorar con ChatGPT'),crear('small','','Descarga la captura y copia las instrucciones'));
  const panel=crear('section','pasosFoto');
  panel.hidden=true;
  const imagen=crear('img');imagen.src=captura;imagen.alt='Captura original del diseño';
  const estado=crear('div','estadoFoto');estado.setAttribute('role','status');
  const paso=crear('p','','En ChatGPT, adjunta el PNG o arrastra la captura al chat. Pega las instrucciones y envía el mensaje.');
  const abrir=crear('a','abrirFoto','Abrir ChatGPT ↗');
  abrir.href='https://chatgpt.com/';abrir.target='_blank';abrir.rel='noopener noreferrer';
  const nota=crear('p','notaFoto','La imagen solo se comparte cuando la adjuntas. La IA puede cambiar detalles. Compara el resultado con el diseño original.');
  const detalle=crear('details'),texto=crear('textarea');
  texto.readOnly=true;texto.value=foto;texto.rows=5;texto.setAttribute('aria-label','Instrucciones para ChatGPT');
  const copiar=crear('button','black','Copiar instrucciones');
  const guardar=crear('a','guardarVista','Guardar la captura PNG');
  guardar.href=captura;guardar.download='MAZORGANIZADORES-vista.png';
  const linea=crear('div','enlaceVista');linea.append(imagen,guardar);
  const acciones=crear('div','accionesFoto');acciones.append(copiar);
  detalle.append(crear('summary','','Ver o copiar las instrucciones'),texto,acciones);
  const volver=crear('button','volverFoto','← Volver a la descarga');
  panel.append(linea,estado,paso,abrir,nota,detalle,volver);
  const pie=dialog.querySelector('.renderFooter');
  pie.after(boton,panel);
  const controles=[app.$('#previewBox'),app.$('#renderMeta'),app.$('#quality'),pie,boton];
  function mostrar(on){
    panel.hidden=!on;
    for(const el of controles)el.classList.toggle('ocultoFoto',on);
    titulo.textContent=on?'Mejorar con ChatGPT':anterior;
    dialog.scrollTop=0;(on?abrir:boton).focus({preventScroll:true});
  }
  let lote=0;
  async function copiarTexto(){
    const id=++lote;
    estado.textContent='Preparando las instrucciones…';
    try{
      await navigator.clipboard.writeText(foto);
      if(id===lote)estado.textContent='Instrucciones copiadas';
    }catch{
      if(id!==lote||panel.hidden||!panel.isConnected)return;
      estado.textContent='Copia el texto seleccionado antes de abrir ChatGPT.';
      detalle.open=true;texto.focus();texto.select();
    }
  }
  copiar.onclick=copiarTexto;
  volver.onclick=()=>{lote++;mostrar(false)};
  boton.onclick=()=>{
    detalle.open=false;mostrar(true);
    copiarTexto();
    descargar(captura,'MAZORGANIZADORES-vista');
  };
}
