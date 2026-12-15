export function iniciarHabitacion(app3d) {
  const PASO=5;
  const superior=cm=>Math.ceil(cm/PASO)*PASO;
  const medidas=[
    ['#rw','width','ancho'],
    ['#rd','depth','fondo'],
    ['#rh','height','altura']
  ];
  // Adaptar diseños anteriores sin reducir el espacio ni desplazar el clóset
  // respecto al muro izquierdo y las aberturas del fondo.
  function prepararMedidas(){
    const sala=app3d.state,anchoAnterior=sala.width;
    for(const [selector,clave] of medidas){
      const campo=app3d.$(selector);
      campo.step=String(PASO);
      campo.title='En pasos de 5 cm';
      sala[clave]=superior(sala[clave]);
    }
    const extra=sala.width-anchoAnterior;
    if(extra)for(const modulo of sala.bays)modulo.x-=extra/2;
    const ayuda=app3d.$('#roomGeo p');
    if(ayuda)ayuda.textContent='Arrastra los muros rojos o escribe el ancho, el fondo y la altura en múltiplos de 5 cm.';
  }
  prepararMedidas();

  function validarPaso(){
    for(const [selector,,nombre] of medidas){
      const campo=app3d.$(selector),cm=campo.valueAsNumber;
      if(!Number.isFinite(cm))return 'Completa la medida de '+nombre+' en centímetros.';
      if(cm>=+campo.min&&cm<=+campo.max&&cm%PASO!==0){
        const alto=superior(cm);
        return 'Usa múltiplos de 5 cm para '+(nombre==='altura'?'la ':'el ')+nombre+'. Prueba con '+(alto-PASO)+' o '+alto+' cm.';
      }
    }
    return '';
  }
  const sides={left:'izquierdo',right:'derecho',back:'del fondo',front:'del frente'};
  const areaText=()=>Number(app3d.state.width*app3d.state.depth/10000).toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})+' m²';
  app3d.openingMode=false;
  let opIndex=-1;
  app3d.movingOp=null;
  const presets={door:[[70,200],[80,200],[90,200]],window:[[100,100],[120,100]]},wallNames={back:'Fondo',front:'Frente',left:'Izquierdo',right:'Derecho'};
  function opLabel(o){return o.kind==='door'?'Puerta':'Ventana'}
  function lengthOf(side,r=app3d.state){return side==='back'||side==='front'?r.width:r.depth}
  function blocks(o,b,r){
   if(o.sill>=r.high)return false;
   if(o.side==='back')return o.start<b.x+b.w/2+r.width/2+2&&o.start+o.w>b.x-b.w/2+r.width/2-2;
   const depth=Math.max(6,...b.items.map(i=>app3d.dims(i.k)[2]+3));
   if(o.side==='front')return false;
   let clearance=o.side==='left'?r.width/2+b.x-b.w/2:r.width/2-b.x-b.w/2;
   return clearance<6&&o.start<depth
  }
  function opError(o,except,r=app3d.state){
   if(![o.w,o.h,o.sill,o.start].every(Number.isInteger)||o.w<30||o.h<30||o.sill<0||o.w>600)return 'Revisa las medidas en centímetros enteros.';
   if(o.sill+o.h>r.height)return 'La pieza supera la altura del techo.';
   if(o.start<3||o.start+o.w>lengthOf(o.side,r)-3)return 'Deja 3 cm entre la abertura y cada esquina.';
   if((r.openings||[]).some(j=>j!==except&&j.side===o.side&&o.start<j.start+j.w+4&&o.start+o.w+4>j.start))return 'Otra abertura ocupa ese espacio.';
   if(r.bays.some(b=>blocks(o,b,r)))return 'Esa posición coincide con el clóset.';
   return ''
  }
  function roomConflict(r=app3d.state){return (r.openings||[]).map(o=>opError(o,o,r)).find(Boolean)||''}
  function nearest(o,idx,preferred){
   let size=lengthOf(o.side),max=size-o.w-3;if(max<3)return null;
   let raw=app3d.clamp(Math.round(preferred),3,max);
   for(let step=0;step<=size;step++)for(let p of [raw+step,raw-step]){
   if(p<3||p>max)continue;let cand={...o,start:p};if(!opError(cand,app3d.state.openings[idx]))return cand
   }
   return null
  }
  function opFields(){
   const o=app3d.state.openings[opIndex];
   app3d.$('#openingList').innerHTML=app3d.state.openings.map((a,i)=>'<button class="'+(opIndex===i?'current':'')+'" data-open="'+i+'">'+opLabel(a)+' '+(i+1)+'</button>').join('');
   app3d.$('#objectForm').hidden=!o;if(!o)return;
   app3d.$('#opName').textContent=opLabel(o)+' '+(opIndex+1);
   app3d.$('#opSize').innerHTML=presets[o.kind].map(([w,h])=>'<option value="'+w+'x'+h+'">'+w+' × '+h+'</option>').join('')+'<option value="free">Personalizada</option>';
   for(const [id,val] of Object.entries({opSide:o.side,opW:o.w,opH:o.h,opSill:o.sill,opStart:o.start,opFlip:o.flip?1:0}))app3d.$('#'+id).value=val;
   app3d.$('#opSize').value=presets[o.kind].some(([w,h])=>w===o.w&&h===o.h)?o.w+'x'+o.h:'free';
   app3d.$('#sillLabel').hidden=o.kind==='door';app3d.$('#hingeLabel').hidden=o.kind!=='door';
   app3d.$('#opOrigin').textContent=(o.side==='left'||o.side==='right'?'Desde fondo':'Desde izq.')+' (cm)'
  }
  function updatePins(){
   if(!app3d.openingMode||!app3d.editing)return;
   const pins=app3d.$$('#pins button');
   app3d.state.openings.forEach((o,i)=>{
   const mid=o.start+o.w/2,horiz=['back','front'].includes(o.side),[x,y]=app3d.project(horiz?mid-app3d.state.width/2:o.side==='left'?-app3d.state.width/2:app3d.state.width/2,0,horiz?o.side==='back'?0:app3d.state.depth:mid);
   if(pins[i]){pins[i].style.left=x+'px';pins[i].style.top=y+'px';pins[i].classList.toggle('active',i===opIndex)}
   })
  }
  function makePins(){
   app3d.$('#pins').innerHTML=app3d.state.openings.map((o,i)=>'<button class="pin" aria-label="Mover '+opLabel(o)+' '+(i+1)+'" data-idx="'+i+'">'+app3d.icon(o.kind==='door'?'door':'windowIcon')+(i+1)+'</button>').join('');updatePins()
  }
  function setRoomTab(on){
   if(app3d.wallDrag||app3d.movingOp)return;
   if(on&&app3d.$('#apply').disabled&&!app3d.openingMode)return;
   app3d.openingMode=on;app3d.$('#roomGeo').hidden=on;app3d.$('#openingEditor').hidden=!on;app3d.$('#pins').hidden=!on;app3d.$('#walls').hidden=on;
   app3d.$('#geometryTab').classList.toggle('current',!on);app3d.$('#openingsTab').classList.toggle('current',on);
   if(on){opIndex=app3d.state.openings.length-1;opFields();makePins()}
   setError(on?'':validarPaso());app3d.paint()
  }
  function addOpening(kind){
   if(!app3d.editing||app3d.movingOp)return;
   let door=kind==='door',o={kind,w:door?80:120,h:door?200:100,sill:door?0:Math.min(100,app3d.state.height-100),flip:false};
   for(let side of (door?['left','right','front','back']:['right','left','back','front'])){
   const c=nearest({...o,side},-1,(lengthOf(side)-o.w)/2);
   if(!c)continue;opIndex=app3d.state.openings.push(c)-1;setError();opFields();makePins();app3d.rebuild();return
   }
   app3d.toast('No hay espacio libre para esa medida.')
  }
  function opInput(id){
   let o=app3d.state.openings[opIndex];if(!o||app3d.movingOp)return;
   const a={...o,w:+app3d.$('#opW').value,h:+app3d.$('#opH').value,sill:o.kind==='door'?0:+app3d.$('#opSill').value,start:+app3d.$('#opStart').value,side:app3d.$('#opSide').value,flip:app3d.$('#opFlip').value==='1'};
   if(id==='opSize'){
   if(app3d.$('#opSize').value==='free'){app3d.$('#opW').focus();return}
   ;[a.w,a.h]=app3d.$('#opSize').value.split('x').map(Number)
   }
   if(id==='opSide'||id==='opSize'){
   const fit=nearest(a,opIndex,o.start+(o.w-a.w)/2);
   if(!fit){opFields();setError();return app3d.toast('No cabe en ese muro. Prueba otra posición o medida.')}
   a.start=fit.start
   }
   const msg=opError(a,o);setError(msg);if(msg)return;
   Object.assign(o,a);opFields();app3d.rebuild()
  }
  function beginOpDrag(i,e,target){
   if(!app3d.openingMode||!app3d.editing||app3d.movingOp)return;
   let o=app3d.state.openings[i];if(!o)return;opIndex=i;opFields();setError();updatePins();
   app3d.movingOp={i,original:{...o},id:e.pointerId,x:e.clientX,y:e.clientY};
   target.setPointerCapture(e.pointerId)
  }
  function moveOp(e){
   if(!app3d.movingOp||app3d.movingOp.id!==e.pointerId)return;
   if(Math.hypot(e.clientX-app3d.movingOp.x,e.clientY-app3d.movingOp.y)<3)return;
   const p=app3d.point(e);if(!p)return;
   const w=app3d.state.width/2,d=app3d.state.depth,o=app3d.state.openings[opIndex],dist={back:Math.abs(p.z),front:Math.abs(d-p.z),left:Math.abs(p.x+w),right:Math.abs(p.x-w)};
   let side=Object.keys(dist).sort((a,b)=>dist[a]-dist[b])[0];if(dist[o.side]<dist[side]+6)side=o.side;
   const candidate=nearest({...o,side},opIndex,(side==='front'||side==='back'?p.x+w:p.z)-o.w/2);
   if(!candidate){app3d.$('#warn').textContent='No hay espacio libre en ese muro.';return}
   setError();Object.assign(o,candidate);app3d.$('#opStart').value=o.start;app3d.$('#opSide').value=o.side;app3d.rebuild()
  }
  function endOp(e,cancel=false){
   if(!app3d.movingOp||app3d.movingOp.id!==e.pointerId)return;if(cancel)app3d.state.openings[app3d.movingOp.i]=app3d.movingOp.original;
   app3d.movingOp=null;opFields();setError();app3d.rebuild()
  }
  app3d.$('#pins').onpointerdown=e=>{let b=e.target.closest('button');if(b)beginOpDrag(+b.dataset.idx,e,b)};
  app3d.$('#pins').onpointermove=moveOp;app3d.$('#pins').onpointerup=e=>endOp(e);app3d.$('#pins').onpointercancel=e=>endOp(e,true);app3d.$('#pins').onlostpointercapture=e=>endOp(e);
  app3d.$('#geometryTab').onclick=()=>setRoomTab(false);app3d.$('#openingsTab').onclick=()=>setRoomTab(true);
  app3d.$('#addDoor').onclick=()=>addOpening('door');app3d.$('#addWindow').onclick=()=>addOpening('window');
  app3d.$('#removeOpen').onclick=()=>{if(app3d.movingOp||opIndex<0)return;app3d.state.openings.splice(opIndex,1);opIndex=app3d.state.openings.length-1;opFields();setError();makePins();app3d.rebuild()};
  app3d.$('#openingList').onclick=e=>{let b=e.target.closest('button');if(b&&!app3d.movingOp){opIndex=+b.dataset.open;opFields();setError();updatePins()}};
  for(const id of ['opSide','opW','opH','opStart','opSill','opFlip','opSize'])app3d.$('#'+id).onchange=()=>opInput(id);

  function showWalls(){
   let [x,z]=app3d.project(-app3d.state.width/2,0,0),[r,b]=app3d.project(app3d.state.width/2,0,app3d.state.depth);
   for(let key in sides){
   const h=key==='front'||key==='back',line=app3d.$('#wall-'+key);
   let midX=h?(x+r)/2:key==='left'?x:r,midY=h?key==='front'?b:z:(z+b)/2;
   Object.assign(line.style,{width:(h?r-x:44)+'px',height:(h?44:b-z)+'px',left:midX+'px',top:midY+'px'})
   }
   app3d.$('#sqm').textContent=app3d.$('#areaGuide').textContent=areaText();
   Object.assign(app3d.$('#areaGuide').style,{left:((x+r)/2)+'px',top:(z+(b-z)*.56)+'px'});
   app3d.$('#areaGuide').hidden=b-z<110||r-x<165
  }
  function inputs(){for(let [id,v] of Object.entries({rw:app3d.state.width,rd:app3d.state.depth,rh:app3d.state.height,mh:app3d.state.high}))app3d.$('#'+id).value=v}
  function setError(msg=''){app3d.$('#warn').textContent=msg;app3d.$('#apply').disabled=!!msg}
  function roomInput(){
   if(!app3d.editing||app3d.wallDrag)return;
   let w=+app3d.$('#rw').value,d=+app3d.$('#rd').value,h=+app3d.$('#rh').value,high=+app3d.$('#mh').value,[l,r]=app3d.bounds();
   const err=validarPaso()||(w<150||w>650?'El ancho debe estar entre 150 y 650 cm.':d<100||d>650?'El fondo debe estar entre 100 y 650 cm.':h<200||h>420?'La altura debe estar entre 200 y 420 cm.':high>h?'El techo queda por debajo de los paneles.':r-l>w?'El conjunto necesita al menos '+superior(r-l)+' cm de ancho.':app3d.state.bays.some(b=>b.items.some(it=>it.y+app3d.H(it.k)>high))?'Baja los accesorios que superan la altura de las secciones.':'');
   setError(err);if(err)return;
   let off=l< -w/2?-w/2-l:r>w/2?w/2-r:0;
   let error=roomConflict({...app3d.state,width:w,depth:d,height:h,high,bays:app3d.state.bays.map(b=>({...b,x:b.x+off}))});if(error){setError(error+' Ajusta las aberturas antes de cambiar el tamaño.');return}
   app3d.state.bays.forEach(b=>b.x+=off);Object.assign(app3d.state,{width:w,depth:d,height:h,high});app3d.rebuild()
  }
  function origenMuro(side){
    const {width:w,depth:d,bays,openings}=app3d.state;
    return {side,w,d,xs:bays.map(b=>b.x),bounds:app3d.bounds(),openStarts:openings.map(o=>o.start),scale:app3d.orthoScale,cx:0,cz:d/2};
  }
  function startWall(side,e){
   if(!app3d.editing||app3d.openingMode||app3d.mode!=='plan'||app3d.wallDrag)return;
   e.preventDefault();let btn=app3d.$('#wall-'+side);btn.setPointerCapture(e.pointerId);btn.classList.add('pulled');
   app3d.wallDrag={...origenMuro(side),id:e.pointerId,x:e.clientX,y:e.clientY};
   inputs();setError()
  }
  function moveWall(e){
   let t=app3d.wallDrag;if(!t||t.id!==e.pointerId||!app3d.editing||app3d.mode!=='plan')return;
   const horizontal=t.side==='left'||t.side==='right';
   const cm=(horizontal?e.clientX-t.x:e.clientY-t.y)/t.scale;
   ajustarMuro(t,Math.sign(cm)*Math.round(Math.abs(cm)/PASO)*PASO);
  }
  function ajustarMuro(t,desplazamiento){
   const prev=[app3d.state.width,app3d.state.depth,t.cx,t.cz],xs=app3d.state.bays.map(b=>b.x),starts=app3d.state.openings.map(o=>o.start);
   let horizontal=t.side==='left'||t.side==='right',inverted=t.side==='left'||t.side==='back';
   const diff=desplazamiento*(inverted?-1:1);
   let limit=false;
   if(horizontal){
   let need=superior(t.w/2+(inverted?-t.bounds[0]:t.bounds[1])),w=app3d.clamp(t.w+diff,Math.max(150,need),650);
   limit=w!==t.w+diff;app3d.state.width=w;t.cx=(inverted?1:-1)*(w-t.w)/2;
   app3d.state.bays.forEach((b,i)=>b.x=t.xs[i]+t.cx)
   }else{
   let d=app3d.clamp(t.d+diff,100,650);limit=d!==t.d+diff;app3d.state.depth=d;t.cz=t.d/2+(inverted?d-t.d:0)
   }
   app3d.state.openings.forEach((o,i)=>{let hx=o.side==='back'||o.side==='front';o.start=t.openStarts[i]+(inverted&&horizontal===hx?(horizontal?app3d.state.width-t.w:app3d.state.depth-t.d):0)});
   const error=roomConflict();if(error){[app3d.state.width,app3d.state.depth,t.cx,t.cz]=prev;app3d.state.bays.forEach((b,i)=>b.x=xs[i]);app3d.state.openings.forEach((o,i)=>o.start=starts[i]);app3d.$('#warn').textContent=error;return}
   setError();app3d.$('#warn').textContent=limit?(horizontal&&diff<0&&app3d.state.width>150?'El muro llegó al clóset.':'Llegaste al límite de la habitación.'):'';
   inputs();app3d.rebuild()
  }
  function endWall(e,canceled=false){
   const t=app3d.wallDrag;if(!t||t.id!==e.pointerId)return;
   if(canceled){app3d.state.openings.forEach((o,i)=>o.start=t.openStarts[i]);app3d.state.width=t.w;app3d.state.depth=t.d;app3d.state.bays.forEach((b,i)=>b.x=t.xs[i])}
   app3d.$('#wall-'+t.side).classList.remove('pulled');app3d.wallDrag=null;inputs();setError();app3d.rebuild();app3d.draw()
  }
  for(let key in sides){
   let b=document.createElement('button');b.className='wall'+(['back','front'].includes(key)?' horizontal':'');b.id='wall-'+key;b.title='Mover muro '+sides[key];b.setAttribute('aria-label',b.title);b.innerHTML='<b>'+app3d.icon('grip')+'</b>';app3d.$('#walls').append(b);
   b.onpointerdown=e=>startWall(key,e);b.onpointermove=moveWall;b.onpointerup=e=>endWall(e);b.onpointercancel=e=>endWall(e,true);b.onlostpointercapture=e=>endWall(e);
   b.onkeydown=e=>{
    if(!app3d.editing||app3d.openingMode||app3d.wallDrag||app3d.mode!=='plan')return;
    const horizontal=key==='left'||key==='right';
    const direccion=horizontal?{ArrowLeft:-1,ArrowRight:1}:{ArrowUp:-1,ArrowDown:1};
    const delta=direccion[e.key];
    if(!delta)return;
    e.preventDefault();
    if(app3d.$('#apply').disabled)return;
    ajustarMuro(origenMuro(key),delta*PASO);
   }
  }
  function roomUI(open){app3d.$('#shop').hidden=open;app3d.$('#roomPanel').hidden=!open;app3d.$('#walls').hidden=!open;app3d.$('#areaGuide').hidden=!open;document.body.classList.toggle('editing',open)}
  app3d.$('#edit').onclick=()=>{
   if(app3d.editing)return;app3d.stopDrag();app3d.points.clear();app3d.editing={original:JSON.stringify(app3d.state),from:app3d.mode};roomUI(true);inputs();setError();setRoomTab(false);app3d.mostrarPisos();app3d.switchView('plan')
  };
  function finishRoom(commit,override){
   if(!app3d.editing||app3d.wallDrag||app3d.movingOp)return;
   if(commit&&!override){if(app3d.openingMode&&app3d.$('#apply').disabled)return;roomInput();if(app3d.$('#apply').disabled)return}
   let {original,from}=app3d.editing;
   if(!commit)app3d.state=JSON.parse(original);else if(JSON.stringify(app3d.state)!==original)app3d.checkpoint(original);
   app3d.editing=null;app3d.openingMode=false;app3d.$('#pins').hidden=true;roomUI(false);app3d.catalog();app3d.switchView(from);app3d.refresh()
  }
  app3d.$('#rw').oninput=app3d.$('#rd').oninput=app3d.$('#rh').oninput=app3d.$('#mh').onchange=roomInput;
  app3d.$('#apply').onclick=()=>finishRoom(true);app3d.$('#cancel').onclick=app3d.$('#exitRoom').onclick=()=>finishRoom(false);
  app3d.$('#clear').onclick=()=>{if(app3d.wallDrag)return;app3d.state.bays=[];app3d.structures=true;finishRoom(true,true);app3d.front();app3d.toast('Toca una sección para empezar.')};
  app3d.$('#example').onclick=()=>{if(app3d.wallDrag)return;app3d.state=app3d.seed();app3d.structures=false;finishRoom(true,true);app3d.front()};

  Object.assign(app3d, { areaText, wallNames, opLabel, blocks, updatePins, opInput, endOp, showWalls, endWall, finishRoom })
}
