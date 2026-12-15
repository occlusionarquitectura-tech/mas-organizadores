export function iniciarCamara(app3d) {
  let pending=false;
  function paint(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;draw()})}
  function size(){if(!app3d.el.clientHeight||!app3d.el.clientWidth)return;app3d.renderer.setSize(app3d.el.clientWidth,app3d.el.clientHeight,false);app3d.perspective.aspect=app3d.el.clientWidth/app3d.el.clientHeight;app3d.perspective.updateProjectionMatrix();paint()}
  function bounds(){return [Math.min(...app3d.state.bays.map(b=>b.x-b.w/2)),Math.max(...app3d.state.bays.map(b=>b.x+b.w/2))]}
  function switchView(next){
   if(app3d.editing&&next!=='plan')return;
   app3d.mode=next;app3d.cam=app3d.mode==='3d'?app3d.perspective:app3d.ortho;
   app3d.$('#plan').setAttribute('aria-pressed',app3d.mode!=='3d');app3d.$('#plan').title=app3d.mode==='3d'?'Vista superior ortográfica':'Volver a 3D';app3d.$('#plan').setAttribute('aria-label',app3d.$('#plan').title);app3d.$('#plan').dataset.tip=app3d.mode==='3d'?'Vista superior':'Volver a 3D';
   app3d.$('#rotateIso').hidden=app3d.mode!=='iso';app3d.$('#topCam').classList.toggle('current',app3d.mode==='plan');app3d.$('#isoCam').classList.toggle('current',app3d.mode==='iso');
   document.body.classList.toggle('planView',app3d.mode==='plan');
   app3d.choose(null);app3d.rebuild();size();draw()
  }
  app3d.$('#rotateIso').onclick=()=>{app3d.isoCorner=(app3d.isoCorner+1)%4;paint()};
  app3d.$('#plan').onclick=()=>switchView(app3d.mode==='3d'?'plan':'3d');app3d.$('#persp').onclick=()=>switchView('3d');app3d.$('#topCam').onclick=()=>switchView('plan');app3d.$('#isoCam').onclick=()=>switchView('iso');
  function draw(){
   const [l,r]=bounds(),bh=app3d.state.high,mid=app3d.state.bays.length?(r+l)*.5:0;
   const cw=app3d.el.clientWidth,ch=app3d.el.clientHeight,w=app3d.state.width,d=app3d.state.depth;
   if(!cw||!ch)return;
   if(app3d.mode==='3d'){
   const viewH=Math.max(ch<565?376:336,Math.min(app3d.state.width+80,Math.max(320,(r-l||0)+155))/app3d.cam.aspect),dist=viewH/(2*Math.tan(app3d.cam.fov*Math.PI/360))/app3d.zoom;
   let to=app3d.v3(mid,bh*.49,20);
   app3d.cam.position.set(mid+Math.sin(app3d.angle)*dist*Math.cos(app3d.elev),to.y+dist*Math.sin(app3d.elev),to.z+Math.cos(app3d.angle)*dist*Math.cos(app3d.elev));app3d.cam.lookAt(to);
   }else{
   let x=0,z=d/2,y=0,scale;
   if(app3d.mode==='plan'){
   const padX=app3d.editing?Math.min(165,cw*.37):Math.min(205,cw*.4),padY=app3d.editing?Math.min(170,ch*.41):Math.min(185,ch*.4);
   scale=Math.min((cw-padX)/w,(ch-padY)/d)*(app3d.editing?1:app3d.planZoom);
   if(app3d.wallDrag){scale=app3d.wallDrag.scale;x=app3d.wallDrag.cx;z=app3d.wallDrag.cz}
   app3d.cam.up.set(0,0,-1);app3d.cam.position.set(x,1500,z);
   }else{
   let span=(w+d)/Math.SQRT2,hh=(w+d)/Math.sqrt(6)+app3d.state.height*Math.sqrt(2/3);y=app3d.state.height*.50;
   scale=Math.min((cw-Math.min(146,cw*.32))/span,(ch-Math.min(165,ch*.35))/hh)*app3d.isoZoom;
   app3d.cam.up.set(0,1,0);app3d.cam.position.set([1,-1,-1,1][app3d.isoCorner]*1050,y+1050,z+[1,1,-1,-1][app3d.isoCorner]*1050)
   }
   app3d.orthoScale=scale;app3d.cam.left=-cw/(2*scale);app3d.cam.right=-app3d.cam.left;app3d.cam.top=ch/(2*scale);app3d.cam.bottom=-app3d.cam.top;app3d.cam.updateProjectionMatrix();app3d.cam.lookAt(app3d.v3(x,y,z));
   }
   app3d.group.children.forEach(m=>{if(m.geometry!==app3d.plane)return;if(Math.abs(m.rotation.y)>1)m.visible=app3d.mode!=='plan'&&(Math.abs(app3d.cam.position.x)<app3d.state.width/2||m.position.x*app3d.cam.position.x<0);if(m.rotation.x>1)m.visible=app3d.mode==='3d'&&app3d.cam.position.y<app3d.state.height});
   app3d.wallsVisibility(w,d);app3d.renderer.render(app3d.scene,app3d.cam);measure();if(app3d.editing){app3d.showWalls();app3d.updatePins()}
  }
  function project(x,y,z){const v=app3d.v3(x,y,z).project(app3d.cam);return [(1+v.x)*app3d.el.clientWidth/2,(1-v.y)*app3d.el.clientHeight/2]}
  function boxSize(s){
   let {b,it}=s;
   if(it)return [app3d.W(it.k),app3d.H(it.k),app3d.dims(it.k)[2]];
   return [b.w,app3d.state.high,Math.max(5,...b.items.map(i=>Math.ceil(app3d.dims(i.k)[2]+2.6)))]
  }
  function measure(){
   let html='',cw=app3d.el.clientWidth,ch=app3d.el.clientHeight;
   function line(a,b,t,cls='',offX=0,offY=0){
   let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<8)return;
   let x=(a[0]+b[0])/2+offX,y=(a[1]+b[1])/2+offY;
   html+='<i class="'+cls+'" style="top:'+a[1]+'px;left:'+a[0]+'px;width:'+len+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)"></i>';
   if(len>32&&x>12&&x<cw-12&&y>8&&y<ch-8)html+='<span class="'+cls+'" style="left:'+app3d.clamp(x,28,cw-28)+'px;top:'+app3d.clamp(y,14,ch-14)+'px">'+t+' cm</span>'
   }
   if(app3d.sel){
   const [w,h,d]=boxSize(app3d.sel),l=app3d.sel.b.x-w/2,r=l+w,y=app3d.sel.it?.y||0,z=app3d.sel.it?2.6:0,red='selectedDim';
   const a=project(l,y+h,z+d),b=project(r,y+h,z+d),v=project(r,y,z+d),end=project(l,y+h,z);
   line(a,b,w,red,0,app3d.mode==='plan'?14:-13);
   if(app3d.mode!=='plan')line(b,v,h,red,23,0);
   if(Math.hypot(end[0]-a[0],end[1]-a[1])>34)line(a,end,d,red,-18,0)
   }else if(app3d.mode==='plan'&&(app3d.ruler||app3d.editing)){
   let half=app3d.state.width/2,dep=app3d.state.depth,ax=project(-half,0,0),bx=project(half,0,0),by=project(half,0,dep),gap=app3d.editing?37:18;
   line([ax[0],ax[1]-gap],[bx[0],bx[1]-gap],app3d.state.width);
   line([bx[0]+gap,bx[1]],[by[0]+gap,by[1]],dep)
   }else if(app3d.ruler&&app3d.state.bays.length){let [l,r]=bounds(),h=app3d.state.high;
   line(project(l,h+10,4),project(r,h+10,4),Math.round(r-l));line(project(r+22,0,18),project(r+22,h,18),h)
   }app3d.$('#dims').innerHTML=html
  }

  Object.assign(app3d, { paint, size, bounds, switchView, draw, project, boxSize })
}
