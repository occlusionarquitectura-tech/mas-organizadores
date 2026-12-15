export function iniciarSeleccion(app3d) {
  const same=(s,b,it)=>s&&s.b===b&&s.it===it;
  const outlineGeo=new app3d.T.EdgesGeometry(app3d.boxGeo),outlineMat=new app3d.T.LineBasicMaterial({color:0xc4131a,depthTest:false,transparent:true});
  function updateSel(bad=false){
   if(app3d.border)app3d.scene.remove(app3d.border);app3d.border=null;
   app3d.syncFinish();app3d.$('.viewTabs').hidden=app3d.mode==='3d'||!!app3d.sel||!!app3d.editing;
   const a=app3d.$('#actions');a.hidden=!app3d.sel;if(app3d.sel){
   const {b,it}=app3d.sel,[w,h,d]=app3d.boxSize(app3d.sel);
   app3d.border=new app3d.T.LineSegments(outlineGeo,outlineMat);outlineMat.color.set(bad?0xfa302a:0xab1019);app3d.border.renderOrder=10;
   app3d.border.scale.set(b.w+.3,h+.6,d+1);app3d.border.position.set(b.x,(it?it.y:0)+h/2,d/2+(it?2.6:0));app3d.scene.add(app3d.border);
   a.innerHTML='<div class="row"><b>'+(it?app3d.title(it.k):'Sección completa')+'</b><div>'+[...(it?['cabinet','down','up']:[]),'copy','del','close'].map(i=>'<button class="icon" title="'+({cabinet:'Seleccionar sección completa',down:'Bajar',up:'Subir',copy:'Duplicar',del:'Eliminar',close:'Deseleccionar'})[i]+'" data-act="'+i+'">'+app3d.icon(i)+'</button>').join('')+'</div></div><div class="triplet"><span>Ancho <strong>'+w+' cm</strong></span><span>Alto <strong>'+h+' cm</strong></span><span>Fondo <strong>'+d+' cm</strong></span></div>';
   if(it&&app3d.lightable(it.k))a.innerHTML+='<button class="led" data-act="led" aria-pressed="'+!!it.led+'">'+app3d.icon('bulb')+(app3d.state.ledMuted?(it.led?'Quitar del grupo LED':'Añadir al grupo LED'):(it.led?'Apagar LED':'Encender LED'))+'</button>';
   }
   app3d.paint()
  }
  function accessoryCount(){return app3d.state.bays.reduce((n,b)=>n+b.items.length,0)}
  function selectedLeds(){return app3d.state.bays.flatMap(b=>b.items).filter(it=>it.led&&app3d.lightable(it.k))}
  function countLabel(n){return n===1?'accesorio':'accesorios'}
  function updateMaster(){
   const n=selectedLeds().length,button=app3d.$('#ledMaster');
   const caption=app3d.state.ledMuted?'Restaurar LED ('+n+')':n?'Apagar todos los LED ('+n+')':'Sin LED seleccionados';
   button.dataset.muted=String(!!app3d.state.ledMuted);button.dataset.tip=caption;
   button.title=caption;button.setAttribute('aria-label',caption);
   button.setAttribute('aria-pressed',String(!app3d.state.ledMuted&&n>0))
  }
  app3d.$('#ledMaster').onclick=()=>{
   if(app3d.editing)return;
   const n=selectedLeds().length;
   if(!n&&!app3d.state.ledMuted)return app3d.toast('Selecciona un entrepaño y pulsa Encender LED.');
   app3d.checkpoint();app3d.state.ledMuted=!app3d.state.ledMuted;refresh();
   app3d.toast(app3d.state.ledMuted?'LED apagados. Se conserva tu selección.':n?'LED restaurados · '+n:'Control LED activo. Sin tiras seleccionadas.')
  };
  function refresh(){app3d.save();app3d.$('#undo').disabled=!app3d.historyBack.length;app3d.$('#redo').disabled=!app3d.historyNext.length;const count=accessoryCount();app3d.$('#accNumber').textContent=String(count);app3d.$('#accNoun').textContent=countLabel(count);updateMaster();
   app3d.syncFinish();
   for(let [s,v] of [['wear',app3d.clothes],['ruler',app3d.ruler],['night',app3d.night]])app3d.$('#'+s).setAttribute('aria-pressed',v);
   app3d.rebuild()}
  function choose(s){app3d.sel=s;updateSel()}

  Object.assign(app3d, { outlineMat, updateSel, accessoryCount, selectedLeds, countLabel, refresh, choose })
}
