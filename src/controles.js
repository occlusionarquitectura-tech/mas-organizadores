export function iniciarControles(app3d) {
  let drag=null;
  app3d.points=new Map();
  let pinch = undefined;
  let drop=null;
  let skipClick=0;
  function at(e){let r=app3d.el.getBoundingClientRect();app3d.ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},app3d.cam)}
  function point(e,z=20){at(e);if(app3d.mode==='plan')return app3d.ray.ray.intersectPlane(new app3d.T.Plane(app3d.v3(0,1,0),0),app3d.v3());return app3d.ray.ray.intersectPlane(new app3d.T.Plane(app3d.v3(0,0,1),-z),app3d.v3())}
  function pick(e){at(e);for(let hit of app3d.ray.intersectObjects(app3d.frames.map(a=>a.f),true)){
   if(hit.object.material.depthWrite===false&&hit.object.geometry===app3d.plane)continue;
   let p=hit.object;while(p&&!p.userData.ref)p=p.parent;if(p)return p.userData.ref
   }}
  function distance(){let [a,b]=[...app3d.points.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
  function stopDrag(){if(drag?.moved&&drag.s){app3d.state=JSON.parse(drag.before);app3d.sel=null;app3d.refresh()}drag=null}
  app3d.el.onpointerdown=e=>{if(app3d.editing)return;
   app3d.el.setPointerCapture(e.pointerId);app3d.points.set(e.pointerId,[e.clientX,e.clientY]);if(app3d.points.size>=2){stopDrag();pinch={z:currentZoom(),len:distance()};return}
   let s=pick(e);app3d.choose(s||null);let z=s?.it?app3d.dims(s.it.k)[2]+2:2;
   drag={s,z,x:e.clientX,y:e.clientY,start:point(e,z),bx:s?.b.x,iy:s?.it?.y,a:app3d.angle,h:app3d.elev,before:JSON.stringify(app3d.state)}
  };
  app3d.el.onpointermove=e=>{
   if(!app3d.points.has(e.pointerId))return;app3d.points.set(e.pointerId,[e.clientX,e.clientY]);
   if(app3d.points.size>1){setZoom(pinch.z*distance()/Math.max(pinch.len,1));app3d.paint();return}
   if(!drag||app3d.mode==='plan'||app3d.editing)return;
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;
   if(!drag.s){if(app3d.mode==='iso')return;app3d.angle=app3d.clamp(drag.a-dx*.005,-1.14,1.14);app3d.elev=app3d.clamp(drag.h+dy*.003,-.13,.69);app3d.paint();return}
   const p=point(e,drag.z);if(!p||!drag.start)return;
   let x=drag.bx+p.x-drag.start.x,{b,it}=app3d.sel;
   if(!it){let xx=app3d.xSlot(b.w,x,b);if(xx!==undefined&&Math.abs(x-xx)<35){b.x=xx;app3d.frames.find(f=>f.b===b).f.position.x=xx;app3d.updateSel()}return}
   let dest=app3d.state.bays.find(c=>Math.abs(x-c.x)<=c.w/2&&c.w===app3d.W(it.k)),want=drag.iy+p.y-drag.start.y,y=app3d.slot(dest,it.k,want,it);
   if(y===undefined||Math.abs(y-want)>23){drag.bad=true;app3d.outlineMat.color.set(0xff552f);app3d.paint();return}
   drag.bad=false;
   if(b!==dest){b.items.splice(b.items.indexOf(it),1);dest.items.push(it);app3d.sel.b=dest;it.y=y;app3d.rebuild()}
   else{it.y=y;app3d.frames.find(f=>f.b===b).f.children.find(c=>c.userData.ref?.it===it).position.y=y;app3d.updateSel()}
  };
  app3d.el.onpointerup=e=>{app3d.points.delete(e.pointerId);if(!drag)return;
   if(drag.s&&drag.moved){if(drag.bad){stopDrag();app3d.toast('Esa posición está ocupada o el ancho no coincide.');return}
   if(drag.before!==JSON.stringify(app3d.state))app3d.checkpoint(drag.before);app3d.refresh()}
   drag=null};
  app3d.el.onpointercancel=e=>{app3d.points.delete(e.pointerId);stopDrag()};
  app3d.$('#cards').onclick=e=>{let b=e.target.closest('[data-k]');if(b&&Date.now()>skipClick)app3d.add(b.dataset.k)};
  app3d.$('#cards').onpointerdown=e=>{let b=e.target.closest('[data-k]');if(!b)return;drop={b,k:b.dataset.k,x:e.clientX,y:e.clientY,id:e.pointerId};b.setPointerCapture(e.pointerId)};
  app3d.$('#cards').onpointermove=e=>{
   if(!drop||drop.id!==e.pointerId)return;
   if(!drop.ghost&&Math.hypot(e.clientX-drop.x,e.clientY-drop.y)>9){
   let g=drop.ghost=new Image();g.src=app3d.img[drop.k];g.style.cssText='position:fixed;width:82px;height:72px;object-fit:cover;border:2px solid white;border-radius:13px;pointer-events:none;z-index:10;opacity:.86;box-shadow:0 4px 12px #0003';document.body.append(g)}
   if(drop.ghost){drop.ghost.style.left=e.clientX-41+'px';drop.ghost.style.top=e.clientY-36+'px'}
  };
  app3d.$('#cards').onpointerup=e=>{if(drop?.ghost){skipClick=Date.now()+350;drop.ghost.remove();let r=app3d.el.getBoundingClientRect();if(e.clientX<r.right&&e.clientY<r.bottom&&e.clientX>r.left&&e.clientY>r.top){let p=point(e);if(p){if(app3d.mode==='plan'&&!drop.k.startsWith('MDF')){let b=app3d.state.bays.find(b=>Math.abs(p.x-b.x)<=b.w/2&&b.w===app3d.W(drop.k));if(b){app3d.choose({b});app3d.add(drop.k)}else app3d.toast('Elige una sección con el mismo ancho.')}else app3d.add(drop.k,false,p)}}}drop=null};
  app3d.$('#cards').onpointercancel=()=>{drop?.ghost?.remove();drop=null};
  function currentZoom(){return app3d.mode==='plan'?app3d.planZoom:app3d.mode==='iso'?app3d.isoZoom:app3d.zoom}
  function setZoom(z){if(app3d.editing)return;z=app3d.clamp(z,.72,2.35);if(app3d.mode==='3d')app3d.zoom=z;else if(app3d.mode==='iso')app3d.isoZoom=z;else app3d.planZoom=z}
  function mag(f){setZoom(currentZoom()*f);app3d.paint()}
  app3d.el.onwheel=e=>{e.preventDefault();mag(Math.exp(-e.deltaY*.001))};
  app3d.$('#less').onclick=()=>mag(.88);app3d.$('#more').onclick=()=>mag(1.14);
  function front(){app3d.angle=0;app3d.elev=0;app3d.zoom=app3d.isoZoom=app3d.planZoom=1;app3d.switchView('3d')}
  app3d.$('#front').onclick=front;app3d.$('#night').onclick=()=>{app3d.night=!app3d.night;app3d.refresh()};app3d.$('#wear').onclick=()=>{app3d.clothes=!app3d.clothes;app3d.refresh()};app3d.$('#ruler').onclick=()=>{app3d.ruler=!app3d.ruler;app3d.refresh()};

  Object.assign(app3d, { point, stopDrag, front })
}
