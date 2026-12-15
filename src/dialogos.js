export function iniciarDialogos(app3d) {
  function closePanel(){
   app3d.cancelExport();
   if(app3d.modal.open&&typeof app3d.modal.close==='function')app3d.modal.close();
   else app3d.modal.removeAttribute('open');
   app3d.modal.classList.remove('fallback')
  }
  function dialog(title,html){
   app3d.cancelExport();
   app3d.modal.innerHTML='<div class="row"><h2 id="modalHeading">'+title+'</h2><button type="button" class="icon" title="Cerrar" aria-label="Cerrar" id="exit">'+app3d.icon('close')+'</button></div>'+html;
   app3d.$('#exit').onclick=closePanel;
   if(!app3d.modal.open){
    try{app3d.modal.showModal()}catch{app3d.modal.classList.add('fallback');app3d.modal.setAttribute('open','')}
   }
   app3d.modal.scrollTop=0;
   app3d.$('#exit').focus({preventScroll:true})
  }
  app3d.modal.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closePanel()}};
  function help(){dialog('Cómo diseñar','<p><b>Organiza.</b> Toca una pieza del catálogo para agregarla en el primer espacio compatible o arrástrala a la altura deseada. Las medidas indican ancho × fondo × alto.</p><p><b>Ajusta.</b> Arrastra una pieza en el clóset. Para mover una sección completa, arrastra el panel del fondo. Las flechas suben o bajan la pieza 5 cm.</p><p><b>Explora.</b> Arrastra la pared para girar. Usa dos dedos para acercar. El botón de la luna en la barra izquierda cambia la luz de la habitación. Claro y Oscuro cambian la interfaz. La camiseta oculta la ropa.</p><p>Selecciona una pieza para ver ancho, alto y fondo. Toca el icono de armario en la ficha para seleccionar toda la sección. El acabado solo cambia esa pieza. Pulsa Planta para ver desde arriba o en isométrica. En Editar habitación puedes arrastrar cada muro rojo y luego aplicar o cancelar los cambios.</p><small>Usa la cámara para crear un render HD sin medidas. Limpiar permite vaciar la habitación y Deshacer recupera el diseño. El botón LED de la izquierda apaga todas las tiras y recuerda cuáles restaurar. Puedes modificar la selección desde cada pieza. Usa Puertas y ventanas en Editar habitación y arrastra los marcadores. En vista isométrica puedes girar la habitación para ver cada muro. Las medidas son nominales. Verifica holguras y fijaciones antes de fabricar.</small>')}
  app3d.$('#help').onclick=help;
  function summary(){
   let counts={},total=0;function inc(k,finish){let key=k+'|'+finish;if(!counts[key])counts[key]={k,finish,n:0};counts[key].n++;total++}
   for(let b of app3d.state.bays){inc('MDF'+b.w+'-'+app3d.state.high,b.mat??app3d.state.mat);inc('BackVertical'+app3d.state.high,-1);inc('BackVertical'+app3d.state.high,-1);b.items.forEach(i=>inc(i.k,i.mat??(app3d.models[i.k][1].some(p=>p[0].includes('Seda'))?app3d.state.mat:-1)))}
   let extra=app3d.state.openings.map(o=>'<div class="item">'+app3d.icon(o.kind==='door'?'door':'windowIcon')+app3d.opLabel(o)+' · '+app3d.wallNames[o.side]+'<b>'+o.w+' × '+o.h+' cm</b></div>').join('');
   const lamps=app3d.selectedLeds(),lit=app3d.state.ledMuted?0:lamps.filter(it=>it.y>0).length;
   if(lamps.length)extra+='<div class="item">'+app3d.icon('bulb')+(app3d.state.ledMuted?'LED apagados en grupo':'Tiras LED encendidas')+'<b>'+lit+' de '+lamps.length+'</b></div>';
   const accessories=app3d.accessoryCount();
   let [l,r]=app3d.bounds();dialog('Resumen del diseño','<p class="totalLine"><b>'+accessories+' '+app3d.countLabel(accessories)+'</b><span>'+total+' piezas en total</span></p><p>'+app3d.areaText()+' · '+app3d.state.bays.length+(app3d.state.bays.length===1?' sección':' secciones')+'</p><p>Habitación de '+app3d.state.width+' cm de ancho, '+app3d.state.depth+' cm de fondo y '+app3d.state.height+' cm de alto. '+(total?'El conjunto ocupa '+Math.round(r-l)+' cm de ancho.':'')+'</p><small>'+(app3d.saved?'Cambios guardados en este navegador.':'El guardado local no está disponible.')+'</small><button class="wide black" id="snap">'+app3d.icon('camera')+'Descargar imagen</button>'+extra+Object.values(counts).map(({k,finish,n})=>'<div class="item"><img src="'+app3d.img[k]+'" alt=""><div>'+app3d.title(k)+'<br><small>'+app3d.W(k)+' × '+app3d.dims(k)[2]+' × '+app3d.H(k)+' cm · '+(app3d.finishes[finish]||'Metal')+'</small></div><b>× '+n+'</b></div>').join('')+'<button class="wide" id="guide">Cómo usar el planificador</button>');app3d.$('#snap').onclick=app3d.photo;app3d.$('#guide').onclick=help
  }
  app3d.$('#list').onclick=summary;

  Object.assign(app3d, { closePanel, dialog })
}
