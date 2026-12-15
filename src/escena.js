import { iniciarPisos } from './pisos.js?v=sastreria1';
export function iniciarEscena(app3d) {
  iniciarPisos(app3d);
  const esquinas=[],geometriasMuro=[];
  let usados=0;
  // Mantener el grano de la pared continuo a través de puertas y ventanas.
  function muroUV(x,b,base,top,len){
    const geo=geometriasMuro[usados]||(geometriasMuro[usados]=app3d.boxGeo.clone());
    usados++;
    const {position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,(x+len/2+b*p.getX(i))/160,(base+(top-base)*(p.getY(i)+.5))/160);
    uv.needsUpdate=true;
    return geo;
  }
  function cerrarEsquinas(w,d,h,flat,material){
    const t=flat?6:10;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const pieza=app3d.place(app3d.boxGeo,material,sx*(w+t)/2,flat?1:h/2,sz<0?-t/2:d+t/2,t,flat?2:h,t);
      esquinas.push([pieza,sx<0?'left':'right',sz<0?'back':'front']);
    }
  }
  const frames=[],targets=[];app3d.border=null;
  const wallGroups={},arcGeometry=new app3d.T.BufferGeometry().setFromPoints(Array.from({length:41},(_,i)=>app3d.v3(Math.cos(i*Math.PI/80),0,Math.sin(i*Math.PI/80))));
  const arcMaterial=new app3d.T.LineBasicMaterial({color:0x733220});
  const glassView=app3d.canvasTex(256,(ctx,n)=>{const sky=ctx.createLinearGradient(0,0,16,n);sky.addColorStop(0,'#97c7db');sky.addColorStop(.65,'#e4f3f5');sky.addColorStop(1,'#b1c9bf');ctx.fillStyle=sky;ctx.fillRect(0,0,n,n);ctx.fillStyle='#ffffff26';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(160,0);ctx.lineTo(0,210);ctx.fill()});
  const grain=app3d.canvasTex(256,(ctx,n)=>{ctx.fillStyle='#b38362';ctx.fillRect(0,0,n,n);for(let i=0;i<300;i++){ctx.fillStyle=i%2?'#83523418':'#ffe9cd17';ctx.fillRect(app3d.rnd()*n,0,app3d.rnd()*4,n)}});
  function architecture(side,w,d,h,flat,wallMat,trim,planEdge){
   const parent=new app3d.T.Group();app3d.group.add(parent);wallGroups[side]=parent;
   const horizontal=side==='back'||side==='front',reverse=side==='front'||side==='left',len=horizontal?w:d;
   parent.position.set(horizontal?0:side==='left'?-w/2:w/2,0,horizontal?(side==='back'?0:d):d/2);
   parent.rotation.y={back:0,right:-Math.PI/2,front:Math.PI,left:Math.PI/2}[side];
   const list=(app3d.state.openings||[]).filter(o=>o.side===side).map(o=>({...o,u:(o.start+o.w/2-len/2)*(reverse?-1:1)})).sort((a,b)=>a.u-b.u);
   const box=(m,x,y,z,b,a,c)=>app3d.place(app3d.boxGeo,m,x,y,z,b,a,c,parent);
   function chunk(x,b,base,top){
   if(b<=0||top<=base)return;
   if(flat){if(!base)box(planEdge,x,1,-3,b,2,6);return}
      app3d.place(muroUV(x,b,base,top,len),wallMat,x,(top+base)/2,-5,b,top-base,10,parent);
      if(base===0){
        const izq=!horizontal&&Math.abs(x-b/2+len/2)<.001?.7:0;
        const der=!horizontal&&Math.abs(x+b/2-len/2)<.001?.7:0;
        if(b>izq+der)box(trim,x+(izq-der)/2,3,.35,b-izq-der,6,.7);
      }
   }
   let edge=-len/2;
   const wood=app3d.material('oakleaf',{map:grain,color:0xffead7}),jamb=app3d.material('jamb',{color:0x764f38}),brass=app3d.material('hardware',{color:0xcdad6c,specular:0xd9ba7f,shininess:60}),metal=app3d.material('alu',{color:0x33383d,specular:0x888888,shininess:35}),glass=app3d.material('skyView',{map:glassView,emissive:0x52656b});
   for(const o of list){
   let x=o.u,a=o.h,b=o.w,p=o.sill,door=o.kind==='door',sign=o.flip?-1:1;
   chunk((edge+x-b/2)/2,x-b/2-edge,0,h);edge=x+b/2;
   if(flat){
   if(door){
   let hinge=x-sign*b/2;box(jamb,hinge,3,b/2,3,3,b);let arc=new app3d.T.Line(arcGeometry,arcMaterial);arc.position.set(hinge,4,0);arc.scale.set(sign*b,1,b);parent.add(arc);
   for(let q of [-1,1])box(jamb,x+q*(b/2-1.5),3,-3,3,4,9)
   }else{box(metal,x,2,-3,b,4,10);box(glass,x,5,-3,b-6,2,6);box(metal,x,6,-3,2,1,9)}
   continue
   }
   chunk(x,b,0,p);chunk(x,b,p+a,h);
   if(door){
   for(let q of [-1,1])box(jamb,x+q*(b/2-1.7),a/2,-2,3.4,a,9);
   box(jamb,x,a-1.8,-2,b,3.6,9);box(wood,x,(a-4)/2,-1.5,b-7,a-4,4);
   for(let y of [.26,.49,.72])box(jamb,x,a*y,.56,b-8,.35,.2);
   let knob=x+sign*(b/2-10);box(metal,knob,a*.49,1,3.5,10,2);box(brass,knob,a*.49,3,2,2,4);box(brass,knob-sign*4,a*.49,5,10,1.6,1.7)
   }else{
   box(glass,x,p+a/2,-5,b-3,a-3,1);
   for(let q of [-1,1]){box(metal,x+q*(b/2-1.6),p+a/2,-2,3.2,a,8);box(metal,x,p+a/2+q*(a/2-1.6),-2,b,3.2,8)}
   box(metal,x,p+a/2,-1,4,a,7);box(trim,x,p+1,1,b+3,2.4,14);box(metal,x+b/2-5,p+a/2,3,1.5,12,2)
   }
   }
   chunk((edge+len/2)/2,len/2-edge,0,h)
  }
  function wallsVisibility(w,d){
   const x=app3d.cam.position.x,z=app3d.cam.position.z;
   for(let key in wallGroups){
   let visible=app3d.mode==='plan'||(app3d.mode==='iso'?({left:x>0,right:x<0,back:z>d/2,front:z<d/2})[key]:({back:true,front:false,left:x>-w/2,right:x<w/2})[key]);
   wallGroups[key].visible=visible
   }
    for(const [m,a,b] of esquinas)m.visible=wallGroups[a].visible&&wallGroups[b].visible;
  }
  const lightable=k=>/^(Entrepano|Cajon|Carcasa|Gabinete|Minikits)/.test(k);
  const glowMap=app3d.canvasTex(128,(c,n)=>{let g=c.createLinearGradient(0,0,0,n);g.addColorStop(0,'#fff3c7ee');g.addColorStop(.22,'#ffbd7588');g.addColorStop(.68,'#ffae5033');g.addColorStop(1,'#ffba5000');c.fillStyle=g;c.fillRect(0,0,n,n);let edge=c.createLinearGradient(0,0,n,0);edge.addColorStop(0,'#0000');edge.addColorStop(.19,'#000');edge.addColorStop(.81,'#000');edge.addColorStop(1,'#0000');c.globalCompositeOperation='destination-in';c.fillStyle=edge;c.fillRect(0,0,n,n)});
  const stripMaterial=new app3d.T.MeshBasicMaterial({color:0xfff4c7}),spillMaterial=new app3d.T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:.85,blending:app3d.T.AdditiveBlending,depthWrite:false,side:app3d.T.DoubleSide});
  function strip(b,it,g){
   const w=app3d.W(it.k)-5,d=app3d.dims(it.k)[2],z=d-3.8,reach=Math.max(0,it.y-Math.max(0,...b.items.filter(j=>j!==it&&j.y+app3d.H(j.k)<=it.y).map(j=>j.y+app3d.H(j.k))));
   app3d.place(app3d.boxGeo,app3d.material('ledrail',{color:0x847a6b}),0,-.32,z,w+1,.65,1.7,g);
   app3d.place(app3d.boxGeo,stripMaterial,0,-.79,z,w,.42,1.4,g);
   if(reach<1)return;
   let wash=Math.min(reach,66);
   const add=(x,y,z,w,h,rx)=>{let p=app3d.place(app3d.plane,spillMaterial,x,y,z,w,h,1,g);p.rotation.x=rx;p.receiveShadow=false;p.userData.spill=true};
   add(0,-wash/2,-1.89,w*1.18,wash,0);
   add(0,-Math.min(4,reach)/2,z+.8,w*1.12,Math.min(4,reach),0);
   if(reach<65)add(0,-reach+.45,z/2,w*1.1,z,Math.PI/2);
   if(ledCount<4&&app3d.mode!=='plan'){
   let src=new app3d.T.SpotLight(0xffcf8b,1.02,Math.min(91,reach+32),1.05,.62,1);
   src.position.set(0,-1.5,z-4);src.target.position.set(0,-Math.max(13,Math.min(36,reach)),4);g.add(src,src.target);ledCount++
   }
  }
  let ledCount=0;

  function rebuild(){ledCount=0;
   while(app3d.group.children.length)app3d.group.remove(app3d.group.children[0]);frames.length=targets.length=0;
    usados=0;esquinas.length=0;
   const w=app3d.state.width,h=app3d.state.height,bh=app3d.state.high;
   const wall=app3d.material('wall',{map:app3d.walltex}),side=app3d.material('side',{color:0xebe9e5}),trim=app3d.material('trim',{color:0xf1efea});
   const dep=app3d.state.depth,flat=app3d.mode==='plan',planEdge=app3d.material('planEdge',{color:0x34343b});
   for(const key of ['back','left','right','front'])architecture(key,w,dep,h,flat,key==='back'?wall:side,trim,planEdge);
    cerrarEsquinas(w,dep,h,flat,flat?planEdge:side);
   if(app3d.mode==='3d')app3d.place(app3d.plane,side,0,h,dep/2,w,dep).rotation.x=Math.PI/2;
   const floorW=app3d.mode==='3d'?1600:w,floorD=app3d.mode==='3d'?1600:dep;
    const centroZ=app3d.mode==='3d'?280:dep/2;
    const wFloor=app3d.materialPiso(floorW,floorD,centroZ);
    app3d.place(app3d.plane,wFloor,0,0,centroZ,floorW,floorD).rotation.x=-Math.PI/2;
   if(app3d.mode==='iso'){
   for(let dir of [-1,1])app3d.place(app3d.boxGeo,planEdge,dir*(w/2+3),1,dep/2,6,2,dep+12);
   for(let p of [-3,dep+3])app3d.place(app3d.boxGeo,planEdge,0,1,p,w,2,6);
   }
   app3d.shadow(app3d.group,0,1,-.74,w,16,.18);app3d.shadow(app3d.group,0,.01,2,w,20,.22,true);
   for(const b of app3d.state.bays){
   let f=new app3d.T.Group();f.position.x=b.x;app3d.group.add(f);frames.push({b,f});f.userData.ref={b};
   app3d.model('MDF'+b.w+'-'+bh,f,0,0,0);app3d.shadow(f,0,.03,3,b.w,22,.26,true);
   for(const s of [-1,1]){let x=s*(b.w/2-2.5);app3d.model('BackVertical'+bh,f,x,0,.55);app3d.shadow(f,x,bh/2,.59,11,bh*1.25,.21)}
   for(const it of b.items){
   let g=new app3d.T.Group();g.userData.ref={b,it};f.add(g);g.position.set(0,it.y,2.6);app3d.model(it.k,g,0,0,0);if(!app3d.state.ledMuted&&it.led&&lightable(it.k)&&it.y>0)strip(b,it,g);
   const hh=app3d.H(it.k),d=app3d.dims(it.k)[2];let thin=/Barras|Pantalonero/.test(it.k);
   app3d.shadow(g,0,thin?hh-5:hh*.45-4,-1.94,b.w*1.08,thin?20:hh+16,.36);
   if(it.y<25)app3d.shadow(g,0,-it.y+.22,d*.5,b.w+7,d+9,.35,true);
   }
   }
   app3d.updateSel();lighting()
  }
  function lighting(){app3d.hemi.intensity=app3d.night?.38:.64;app3d.sun.intensity=app3d.night?.29:.39;app3d.fill.intensity=app3d.night?.045:.095;app3d.sun.color.set(app3d.night?0xffbd7b:0xfff6eb);app3d.hemi.color.set(app3d.night?0xbecbee:0xfffdfb);app3d.scene.background=new app3d.T.Color(app3d.night?0x525155:app3d.mode==='3d'?0xdddcd9:0xf1f1f3);app3d.paint()}

  Object.assign(app3d, { frames, wallsVisibility, lightable, rebuild })
}
