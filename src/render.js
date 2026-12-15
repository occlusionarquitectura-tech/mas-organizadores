import { prepararChatGPT } from './foto.js?v=foto2'
import { sombrearPrenda } from './vestuario.js?v=sastreria1';

// Comprimir las altas luces antes de escribir en la textura de 8 bits.
// Aplicar una sola ganancia al RGB conserva el tono de la madera y las telas.
function curvaFoto(shader){
  const salida='#include <tonemapping_fragment>';
  shader.fragmentShader=shader.fragmentShader.replace(salida,`
    float pico=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
    float altas=max(pico-.61,0.);
    float nivel=min(pico,.61)+.37*(1.-exp(-altas/.37));
    gl_FragColor.rgb*=nivel/max(.00001,pico);
  `+salida);
}
function curvaPrenda(shader){sombrearPrenda(shader);curvaFoto(shader)}

export function iniciarRender(app3d) {
  let activeJob=null;
  function cancelExport(){
   if(!activeJob)return;
   activeJob.stop=true;
   if(activeJob.url)URL.revokeObjectURL(activeJob.url);
   activeJob=null;app3d.modal.classList.remove('exporting')
  }
  app3d.modal.onclose=()=>{if(!app3d.modal.open)cancelExport()};
  const tickHD=()=>new Promise(done=>requestAnimationFrame(done));
  function pngSize(side,ratio){
   return ratio>=1?[side,Math.max(1,Math.round(side/ratio))]:[Math.max(1,Math.round(side*ratio)),side]
  }
  function pngLink(url,name){
   const a=document.createElement('a');a.href=url;a.download=name+'.png';document.body.append(a);a.click();a.remove()
  }
  function photo(){
   app3d.draw();
   const old=app3d.border?.visible;
   if(app3d.border)app3d.border.visible=false;
   let snapshot;
   try{app3d.renderer.render(app3d.scene,app3d.cam);snapshot=app3d.el.toDataURL('image/png')}
   catch{app3d.toast('No se pudo capturar la vista. Inténtalo de nuevo.');return}
   finally{if(app3d.border)app3d.border.visible=old;app3d.paint()}
   app3d.dialog('Render HD','<div class="renderPreview busy" id="previewBox"><img id="renderImg" alt="Vista previa del diseño"><div role="status" id="renderState"><span id="renderLabel">Preparando la escena…</span><progress id="renderProgress" max="100" value="0"></progress></div></div>'+
   '<p id="renderMeta" aria-live="polite"></p><div id="quality" role="group" aria-label="Resolución de la imagen">'+
   [[1920,'HD'],[2560,'2K'],[3840,'4K']].map(([s,t])=>'<button type="button" data-size="'+s+'">'+t+'<small>'+s+' px</small></button>').join('')+
   '</div><div class="renderFooter"><button type="button" id="fastPng" class="black">Captura rápida</button><button type="button" id="savePng" class="red" disabled>'+app3d.icon('camera')+'Guardar PNG</button></div>');
   app3d.modal.classList.add('exporting');
   const preview=app3d.$('#renderImg'),box=app3d.$('#previewBox'),meta=app3d.$('#renderMeta'),status=app3d.$('#renderState'),save=app3d.$('#savePng'),buttons=app3d.$$('#quality button'),ratio=app3d.el.clientWidth/app3d.el.clientHeight,view=app3d.cam.clone();
   preview.src=snapshot;
   prepararChatGPT(app3d,snapshot,pngLink);
   const levels=[1920,2560,3840];
   app3d.$('#fastPng').onclick=()=>pngLink(snapshot,'MAZORGANIZADORES-vista');
   async function start(side){
    if(activeJob?.side===side&&!activeJob.failed)return;
    if(activeJob){activeJob.stop=true;if(activeJob.url){preview.src=snapshot;URL.revokeObjectURL(activeJob.url)}}
    const job=activeJob={side,stop:false},[w,h]=pngSize(side,ratio),sizes=w+' × '+h+' px';
    for(const b of buttons)b.setAttribute('aria-pressed',Number(b.dataset.size)===side);
    save.disabled=true;box.classList.add('busy');status.hidden=false;
    meta.textContent=sizes+' · PNG sin medidas ni controles';
    const progress=(p,msg)=>{if(job.stop)return;app3d.$('#renderLabel').textContent=msg||'Renderizando · '+p+' %';app3d.$('#renderProgress').value=p};
    progress(1,'Preparando la escena…');
    try{
     await tickHD();await tickHD();if(job.stop)return;
     const blob=await renderStudio(view,w,h,job,progress);
     if(job.stop)return;
     if(!blob||!blob.size)throw Error('PNG vacío');
     job.url=URL.createObjectURL(blob);preview.src=job.url;
     if(preview.decode)await preview.decode();
     if(job.stop)return;
     save.onclick=()=>pngLink(job.url,'MAZORGANIZADORES-'+w+'x'+h);
     save.disabled=false;meta.textContent=sizes+' · PNG listo para guardar';
    }catch(e){
     if(job.stop)return;
     console.warn('Render HD:',e);job.failed=true;preview.src=snapshot;
     meta.textContent=side>1920?'No se pudo generar esta resolución. Prueba HD o Captura rápida.':'No se pudo generar el render. Reintenta en HD o usa Captura rápida.'
    }finally{if(!job.stop){status.hidden=true;box.classList.remove('busy')}}
   }
   buttons.forEach((b,i)=>b.onclick=()=>start(levels[i]));
   start(1920)
  }
  // A tiny RGBE studio panorama. Bright softboxes are reflected by the hardware.
  function studioHDR(){
   const w=256,h=128,bytes=new Uint8Array(w*h*4);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,a=(u-.65)*10,b=(v-.6)*6,c=(u-.26)*14;
    const intensity=(.11+.26*v+2.7*Math.exp(-(a*a*a*a+b*b*b*b))+1.25*Math.exp(-(c*c+b*b)))*(app3d.night?.26:1);
    const k=Math.ceil(Math.log2(intensity)),p=4*(y*w+x),val=255*intensity/2**k;
    bytes[p]=val;bytes[p+1]=val*.98;bytes[p+2]=val*.94;bytes[p+3]=k+128
   }
   const tex=new app3d.T.DataTexture(bytes,w,h,app3d.T.RGBAFormat,app3d.T.UnsignedByteType);
   tex.mapping=app3d.T.EquirectangularReflectionMapping;tex.encoding=app3d.T.RGBEEncoding;
   tex.minFilter=tex.magFilter=app3d.T.LinearFilter;tex.needsUpdate=true;return tex
  }
  function studioScene(own){
   const studio=own(new app3d.T.Scene()),env=own(studioHDR()),mapped=new Map();
   studio.background=app3d.scene.background.clone();
   const key=new app3d.T.DirectionalLight(app3d.night?0xffc997:0xfff8f0,app3d.night?.24:.46);
   const sky=new app3d.T.HemisphereLight(app3d.night?0xb4c9fb:0xfffefd,app3d.night?0xab816f:0xe8d9ce,app3d.night?.355:.59);
   const bounce=new app3d.T.DirectionalLight(app3d.night?0xa1caff:0xe2efff,app3d.night?.05:.088);
   bounce.position.set(380,130,320);key.target.position.set(0,app3d.state.high*.49,15);
   studio.add(sky,key,key.target,bounce);
   key.castShadow=true;
   const dist=Math.max(255,app3d.state.width*.55,app3d.state.high*.84);
   const res=Math.min(app3d.renderer.capabilities.maxTextureSize,2048);
   key.shadow.mapSize.set(res,res);key.shadow.bias=-.00022;
   Object.assign(key.shadow.camera,{left:-dist,right:dist,bottom:-dist,top:dist,near:5,far:2200});
   key.shadow.camera.updateProjectionMatrix();
   function upgrade(m){
    if(mapped.has(m))return mapped.get(m);
    if(!m.isMeshPhongMaterial)return m;
    const metal=m===app3d.matCache.steel||m===app3d.matCache.hardware||m===app3d.matCache.alu||m===app3d.matCache.ledrail;
    const panel=app3d.finishes3d.includes(m.map),floor=!!m.map?.userData?.piso;
    const ropa=m.userData?.ropa;
    const p=own(new app3d.T.MeshStandardMaterial({color:m.color,map:m.map,side:m.side,emissive:m.emissive,
     roughness:ropa?.roughness??(metal?.36:panel?.68:floor?.62:m.transparent?.25:.91),
     metalness:ropa?.metalness??(metal?.48:0),
     opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,
     envMap:metal||floor||panel||m.transparent||ropa?.roughness<.5?env:null,envMapIntensity:metal?.75:ropa?.32:.38,
     bumpMap:panel||floor?m.map:null,bumpScale:floor?.12:.08}));
    p.onBeforeCompile=ropa?curvaPrenda:curvaFoto;
    if(m===app3d.matCache.side)p.emissive.setHex(app3d.night?0x030304:0x090909);
    mapped.set(m,p);return p
   }
   // Share only the existing immutable meshes and texture data. No measurement or selection overlays.
   app3d.group.traverseVisible(m=>{
    if(m.isSpotLight){
     const src=m.clone();src.position.setFromMatrixPosition(m.matrixWorld);
     src.target.position.setFromMatrixPosition(m.target.matrixWorld);src.intensity*=.60;studio.add(src,src.target);return
    }
    if(!m.isMesh&&!m.isLine)return;
    const node=m.isLine?new app3d.T.Line(m.geometry,m.material):new app3d.T.Mesh(m.geometry,upgrade(m.material));
    if(m.userData.spill){node.material=own(m.material.clone());node.material.opacity=.24}
    // Evitar superponer las sombras pintadas de la vista rápida a las sombras reales.
    else if(m.material.isMeshBasicMaterial&&m.material.transparent&&m.geometry===app3d.plane){
      node.material=own(m.material.clone());node.material.opacity*=.32;
    }
    node.matrixAutoUpdate=false;node.matrix.copy(m.matrixWorld);node.renderOrder=m.renderOrder;
    node.castShadow=m.castShadow&&!m.material.transparent;node.receiveShadow=m.receiveShadow;
    studio.add(node);
   });
   return {studio,key}
  }


  // Export in padded tiles. Independent accumulators avoid floating-point framebuffer requirements.
  async function renderStudio(original,w,h,job,progress){
   const gl=app3d.renderer.getContext(),resources=[],own=o=>(resources.push(o),o);
   const out=document.createElement('canvas');out.width=w;out.height=h;
   const dest=out.getContext('2d',{alpha:false});
   if(!dest||gl.isContextLost())throw Error('No hay memoria gráfica suficiente');
   let key;
   try{
    const setup=studioScene(own),studio=setup.studio;key=setup.key;
    const camera=original.clone(),orthoView=!!camera.isOrthographicCamera;
    const pad=40,cap=Math.min(app3d.renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),1460)-2*pad;
    if(cap<256)throw Error('Tamaño de textura insuficiente');
    const nx=Math.ceil(w/cap),ny=Math.ceil(h/cap),tw=Math.ceil(w/nx),th=Math.ceil(h/ny),W=tw+2*pad,H=th+2*pad;
    const frame=(depth=false,linear=false)=>own(new app3d.T.WebGLRenderTarget(W,H,{minFilter:linear?app3d.T.LinearFilter:app3d.T.NearestFilter,magFilter:linear?app3d.T.LinearFilter:app3d.T.NearestFilter,depthBuffer:depth,stencilBuffer:false,generateMipmaps:false}));
    const color=frame(true),depth=frame(true),acc=[frame(false,true),frame(false,true)];
    const screen=own(new app3d.T.Scene()),eye=new app3d.T.OrthographicCamera(-1,1,1,-1,0,2);
    const pass=(uniforms,fragmentShader)=>own(new app3d.T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:
     'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader}));
    const mixPass=pass({last:{value:null},src:{value:color.texture},weight:{value:1}},
     'varying vec2 tex; uniform sampler2D last,src;uniform float weight;void main(){gl_FragColor=mix(texture2D(last,tex),texture2D(src,tex),weight);}');
    const quad=new app3d.T.Mesh(own(new app3d.T.PlaneBufferGeometry(2,2)),mixPass);quad.frustumCulled=false;screen.add(quad);
    const zPass=own(new app3d.T.ShaderMaterial({side:app3d.T.DoubleSide,vertexShader:`
     varying vec3 N;varying float z;
     void main(){vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;N=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
     fragmentShader:`
     varying vec3 N;varying float z;
     void main(){
     vec3 n=normalize(N);if(n.z<0.)n=-n;
      float d=z*(255./4096.);
      gl_FragColor=vec4(floor(d)/255.,fract(d),.5+.5*n.xy);
     }`}));
    const perPixel=orthoView?(camera.top-camera.bottom)/h:2*Math.tan(camera.fov*Math.PI/360)/h;
    const finish=pass({beauty:{value:null},distances:{value:depth.texture},pixel:{value:new app3d.T.Vector2(1/W,1/H)},
      span:{value:new app3d.T.Vector2(w,h)},origin:{value:new app3d.T.Vector2()},pitch:{value:perPixel},flatView:{value:orthoView?1:0},hasLED:{value:!app3d.state.ledMuted&&app3d.selectedLeds().length?1:0}},
     `varying vec2 tex;uniform sampler2D beauty,distances;
      uniform vec2 pixel,span,origin;uniform float pitch,flatView,hasLED;
      float readZ(vec4 s){return dot(s.rg,vec2(4096.,4096./255.));}
      void main(){
       vec2 atPx=tex/pixel+origin,rel=atPx-.5*span;
       vec4 data=texture2D(distances,tex);float z=readZ(data);
       vec2 nXY=data.ba*2.-1.;vec3 n=vec3(nXY,sqrt(max(0.,1.-dot(nXY,nXY))));
       vec3 src=texture2D(beauty,tex).rgb;
      float occ=0.;vec3 glow=vec3(0.),indirecta=vec3(0.);
       float scale=pitch*mix(z,1.,flatView);
      float radius=clamp(12./max(scale,.001),5.,37.);
       float angle=6.2831853*fract(52.982*fract(dot(atPx,vec2(.06711,.005837))));
       vec2 axis=vec2(cos(angle),sin(angle));
      for(int i=0;i<32;i++){
        axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
       float f=(float(i)+.5)/32.;
        vec2 disp=floor(axis*(1.4+f*f*radius)+.5);
       vec2 coord=tex+disp*pixel;
       vec4 muestra=texture2D(distances,coord);
       float other=readZ(muestra);
        vec3 delta=vec3(disp*scale+(1.-flatView)*(other-z)*pitch*(rel+disp),z-other);
        float lengthD=length(delta);
        float facing=max(0.,dot(delta,n)-.12)/max(.001,lengthD);
       float peso=facing*(1.-smoothstep(2.,24.,lengthD));
       occ+=peso;
       // Un rebote difuso local. Sólo superficies visibles que se miran entre sí.
       vec2 xy=muestra.ba*2.-1.;
       vec3 n2=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
       float emite=max(0.,-dot(n2,delta))/max(.001,lengthD);
       vec3 luz=texture2D(beauty,coord).rgb;
       indirecta+=luz*luz*(peso*emite);
        if(hasLED>.5){
         vec3 l=texture2D(beauty,tex+axis*pixel*(1.+f*f*19.)).rgb;
         glow+=l*smoothstep(.895,1.,l.r)*smoothstep(.08,.28,l.r-l.b);
        }
       }
      float ao=(z<4095.)?clamp(occ*.043,0.,.43):0.;
      vec3 rebote=clamp(indirecta*.033,0.,.15);
      vec3 c=src*(1.-ao)+rebote*sqrt(src)*(1.-src)+glow*.004;
      c=max(vec3(0.),(c-.40)*1.025+.397);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.018);
       vec2 edge=rel/span;
      c*=1.-.08*dot(edge,edge);
       gl_FragColor=vec4(clamp(c,.0,1.),1.);
      }`);
    const pixels=new Uint8Array(tw*th*4),image=dest.createImageData(tw,th);
   const samples=16,steps=nx*ny*samples;
    let done=0;
    const translucent=studio.children.filter(m=>m.material?.transparent);
    for(let row=0;row<ny;row++)for(let col=0;col<nx;col++){
     const X=col*tw,Y=row*th;
     camera.setViewOffset(w,h,X-pad,Y-pad,W,H);
     const bg=studio.background;studio.background=new app3d.T.Color(0xffffff);
     studio.overrideMaterial=zPass;
     translucent.forEach(m=>m.visible=false);key.castShadow=false;
     app3d.renderer.render(studio,camera,depth,true);
     translucent.forEach(m=>m.visible=true);key.castShadow=true;
     studio.overrideMaterial=null;studio.background=bg;quad.material=mixPass;
     for(let k=0;k<samples;k++){
      if(job.stop)return;
      const a=k*2.399963,r=Math.sqrt((k+.5)/samples);
     camera.setViewOffset(w,h,X-pad+((k*7)%samples+.5)/samples-.5,Y-pad+(k+.5)/samples-.5,W,H);
     key.position.set(-330+160*r*Math.cos(a),635+132*r*Math.sin(a),680);
      app3d.renderer.render(studio,camera,color,true);
      mixPass.uniforms.last.value=acc[1-k%2].texture;mixPass.uniforms.weight.value=1/(k+1);
      app3d.renderer.render(screen,eye,acc[k%2],true);app3d.renderer.setRenderTarget(null);
      progress(3+Math.floor(90*(++done)/steps));
      if(k%2===1)await tickHD()
     }
     if(job.stop)return;
     if(gl.isContextLost())throw Error('WebGL no disponible');
     quad.material=finish;finish.uniforms.beauty.value=acc[(samples-1)%2].texture;
     finish.uniforms.origin.value.set(X-pad,h-Y-th-pad);
     app3d.renderer.render(screen,eye,color,true);
     app3d.renderer.readRenderTargetPixels(color,pad,pad,tw,th,pixels);
     app3d.renderer.setRenderTarget(null);
     if(!pixels[3])throw Error('No se pudo leer el render');
     for(let i=0;i<th;i++)image.data.set(pixels.subarray((th-i-1)*tw*4,(th-i)*tw*4),i*tw*4);
     dest.putImageData(image,X,Y);
    }
    progress(96,'Preparando el PNG…');
    return await new Promise(resolve=>out.toBlob(resolve,'image/png'));
   }finally{
    app3d.renderer.setRenderTarget(null);
    key?.shadow.map?.dispose();
    for(const o of resources.reverse())o.dispose();
    out.width=out.height=1;app3d.paint()
   }
  }

  app3d.$('#camera').onclick=photo;

  Object.assign(app3d, { cancelExport, photo })
}
