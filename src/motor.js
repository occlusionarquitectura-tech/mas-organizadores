import { crearGuardarropa, esRecambio, filtrarHerrajes } from './prendas.js?v=sastreria1';
import { acabadoPrenda, suavizar, materialesPrenda } from './vestuario.js?v=sastreria1';
export function iniciarMotor(app3d) {
  app3d.renderer = undefined;
  try{app3d.renderer=new app3d.T.WebGLRenderer({canvas:app3d.el,antialias:true,preserveDrawingBuffer:true,alpha:false})}catch(e){app3d.$('#loading').innerText='Activa la aceleración gráfica o abre el planificador en Chrome, Edge o Safari con WebGL.';throw e}
  app3d.renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));app3d.renderer.shadowMap.enabled=true;app3d.renderer.shadowMap.type=app3d.T.PCFSoftShadowMap;
  const scene=new app3d.T.Scene(),perspective=new app3d.T.PerspectiveCamera(37,1,1,3000),ortho=new app3d.T.OrthographicCamera(-300,300,300,-300,1,4000),sun=new app3d.T.DirectionalLight(0xfff4e1,.56),hemi=new app3d.T.HemisphereLight(0xfffdfa,0xe3d5cc,.82),fill=new app3d.T.DirectionalLight(0xe4efff,.2),group=new app3d.T.Group(),ray=new app3d.T.Raycaster(),v3=(...a)=>new app3d.T.Vector3(...a);
  app3d.cam=perspective;
  sun.position.set(185,455,510);sun.target.position.set(0,110,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-315,right:315,top:255,bottom:-255,near:5,far:1100});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00028;sun.shadow.radius=3;fill.position.set(-240,180,300);scene.add(hemi,sun,sun.target,fill,group);
  function canvasTex(n,draw){let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new app3d.T.CanvasTexture(c);t.wrapS=t.wrapT=app3d.T.RepeatWrapping;t.anisotropy=4;return t}
  let num=99;function rnd(){num=(num*16807)%2147483647;return num/2147483647}
  const oak=canvasTex(1024,(c,n)=>{
   c.fillStyle='#d6b593';c.fillRect(0,0,n,n);
   function plank(x,y,r){c.save();c.translate(x,y);c.rotate(r);let a=rnd()*16-8;c.fillStyle='rgb('+(211+a)+','+(183+a)+','+(149+a)+')';c.fillRect(0,0,256,64);
   for(let j=0;j<125;j++){let v=rnd()*62+1;c.strokeStyle=rnd()<.5?'rgba(104,57,15,.062)':'rgba(255,250,221,.135)';c.lineWidth=rnd()*2;c.beginPath();c.moveTo(0,v);c.bezierCurveTo(112,v+rnd()*4-2,130,v+rnd()*5-3,256,v);c.stroke()}
   c.strokeStyle='#74532a33';c.strokeRect(.5,.5,255,63);c.restore()}
   for(let i=-40;i<40;i++)for(let j=-10;j<11;j++){let x=i*64+j*256,y=i*64-j*256;if(x<-511||x>1024||y<-300||y>1300)continue;plank(x,y,0);plank(x+320,y-192,Math.PI/2)}
  });
  const walltex=canvasTex(512,(c,n)=>{
    c.fillStyle='#e8e5df';c.fillRect(0,0,n,n);
    for(let j=0;j<45000;j++){c.fillStyle='#44423a09';c.fillRect(rnd()*n,rnd()*n,1,1)}
  });
  const shadeTex=canvasTex(128,c=>{c.filter='blur(9px)';c.fillStyle='#20180f';c.fillRect(20,18,88,92)});
  const finishes3d=app3d.finishes.map((f,i)=>{let t=new app3d.T.TextureLoader().load(app3d.img['tex'+i],()=>app3d.paint());t.wrapS=t.wrapT=app3d.T.RepeatWrapping;t.anisotropy=4;return t});
  const boxGeo=new app3d.T.BoxBufferGeometry(1,1,1),plane=new app3d.T.PlaneBufferGeometry(1,1),matCache={},meshCache={};
  function material(id,props){return matCache[id]||(matCache[id]=new app3d.T.MeshPhongMaterial({side:app3d.T.DoubleSide,shininess:8,specular:0x0d0d0d,...props}))}
  function place(geo,mat,x,y,z,w=1,h=1,d=1,parent=group){const m=new app3d.T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;parent.add(m);return m}
  function shadow(parent,x,y,z,w,h,opacity,floor=false){let id='a'+opacity;const mat=matCache[id]||(matCache[id]=new app3d.T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,opacity}));let m=place(plane,mat,x,y,z,w*1.42,h*1.42,1,parent);m.receiveShadow=false;if(floor)m.rotation.x=-Math.PI/2}
  const vestir=materialesPrenda(app3d);
  const vestirSoporte=crearGuardarropa(app3d,vestir,material,place);
  function decode([offset, count], ArrayType) { return new ArrayType(app3d.buffer, offset, count) }
  function geometry(k,i){const id=k+'_'+i;if(meshCache[id])return meshCache[id];
   const [name,vs,fs]=app3d.models[k][1][i],pos=Float32Array.from(decode(vs,Int16Array),v=>v*.01),indices=decode(fs,Uint16Array);
   const index=app3d.prendas?filtrarHerrajes(k,name,pos,indices):indices;
   const spec=acabadoPrenda(k,name);
   if(spec){
     const data=suavizar(pos,index,spec[0]),geo=new app3d.T.BufferGeometry();
     for(const [attr,array,size] of [['position',data.points,3],['normal',data.normal,3],['uv',data.uv,2]])
       geo.addAttribute(attr,new app3d.T.BufferAttribute(array,size));
     geo.setIndex(new app3d.T.BufferAttribute(data.index,1));
     return meshCache[id]=geo;
   }
   let g=new app3d.T.BufferGeometry();g.addAttribute('position',new app3d.T.BufferAttribute(pos,3));g.setIndex(new app3d.T.BufferAttribute(index,1));
   if(name.startsWith('M_')||name.includes('Glass'))g=g.toNonIndexed();
   g.computeVertexNormals();let p=g.attributes.position.array,n=g.attributes.normal.array,uv=new Float32Array(p.length/3*2);
   for(let a=0,b=0;a<p.length;a+=3,b+=2){let x=Math.abs(n[a]),y=Math.abs(n[a+1]),z=Math.abs(n[a+2]);uv[b]=(x>y&&x>z?p[a+2]:p[a])/68;uv[b+1]=(y>x&&y>z?p[a+2]:p[a+1])/68}
   g.addAttribute('uv',new app3d.T.BufferAttribute(uv,2));meshCache[id]=g;return g}
  function surface(n,i,k,finish,tela){
   const spec=acabadoPrenda(k,n);if(spec)return vestir(spec,tela);
   const hasPanel=app3d.models[k][1].some(p=>p[0].includes('Seda'));
   if(finish!=null&&!hasPanel&&n.startsWith('M_Metal')&&!k.startsWith('Back'))return material('tex'+finish,{map:finishes3d[finish],color:0xfafafa});
   const active=finish??app3d.state.mat;
   if(n.includes('Seda'))return material('tex'+active,{map:finishes3d[active],color:0xfafafa});
   if(n.includes('Glass'))return material('glass',{color:0x9eafb1,opacity:.41,transparent:true,depthWrite:false,specular:0xbbbbbb,shininess:64});
   if(n.startsWith('M_Metal')||n.includes('Chrome')||n.includes('Hanger'))return material('steel',{color:0x969490,shininess:38,specular:0x696969});
   let color=/Black|black|czarna|Sole/.test(n)?0x323035:/Trousers/.test(n)?0x5a606b:/White/.test(n)?0xfaf7f0:[0x3a3435,0xe3d2bb,0xbac5c8,0x454950,0xaaa6a1,0xede8df,0x896454,0xbaa082,0x56443c,0x7f8c9d,0xcebeab][i%11];
   return material('c'+color,{color})}
  function model(k,parent,x,y,z){
   app3d.models[k][1].forEach(([n],i)=>{if(app3d.prendas&&esRecambio(k,n))return;
   if(!app3d.clothes&&(acabadoPrenda(k,n)||(!n.startsWith('M_')&&!/Glass|Chrome/.test(n))))return;
   let m=place(geometry(k,i),surface(n,i,k,parent.userData.ref?.it?parent.userData.ref.it.mat:parent.userData.ref?.b.mat,parent.userData.ref?.it?.tela),x,y,z,1,1,1,parent);m.castShadow=true})
   if(app3d.prendas)vestirSoporte(k,parent,x,y,z);
  }

  Object.assign(app3d, { scene, perspective, ortho, sun, hemi, fill, group, ray, v3, canvasTex, rnd, oak, walltex, finishes3d, boxGeo, plane, matCache, material, place, shadow, model })
}
