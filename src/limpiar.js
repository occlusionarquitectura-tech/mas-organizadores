export function iniciarLimpiar(app3d) {
  app3d.$('#cleanRoom').onclick=()=>{
   if(app3d.editing||app3d.wallDrag||app3d.movingOp)return;
   app3d.stopDrag();app3d.points.clear();
   const n=app3d.state.openings.length;
   if(!app3d.state.bays.length&&!n){app3d.toast('La habitación ya está vacía.');return}
   app3d.dialog('¿Limpiar la habitación?','<p>Se quitarán todas las estructuras, los accesorios y las tiras LED. Las medidas de la habitación se conservarán.</p>'+
   (n?'<label class="cleanOption"><input type="checkbox" id="cleanOpenings" checked>Quitar también puertas y ventanas ('+n+')</label>':'')+
   '<small>Puedes recuperar el diseño completo con Deshacer.</small><div class="renderFooter"><button class="cancel" id="keepRoom">Cancelar</button><button class="red" id="confirmClean">Limpiar habitación</button></div>');
   app3d.$('#keepRoom').onclick=app3d.closePanel;
   app3d.$('#keepRoom').focus({preventScroll:true});
   app3d.$('#confirmClean').onclick=()=>{
    const reset=n>0&&app3d.$('#cleanOpenings').checked;
    app3d.closePanel();
    if(!reset&&!app3d.state.bays.length){app3d.toast('Se conservaron las puertas y ventanas.');return}
    app3d.checkpoint();app3d.state.bays=[];app3d.state.ledMuted=false;if(reset)app3d.state.openings=[];
    app3d.sel=null;app3d.structures=true;app3d.width=0;app3d.$('#filter').selectedIndex=0;app3d.catalog();app3d.refresh();app3d.draw();
    app3d.toast('Habitación limpia. Usa Deshacer para recuperarla.')
   }
  };
}
