// Las medidas del patrón están en cm. El primer acabado conserva los diseños anteriores.
const catalogo = [
  ['espiga','Roble en espiga',200],
  ['fresno','Fresno claro',240,'madera','#e3ceb0'],
  ['roble','Roble natural',240,'madera','#c89766'],
  ['nogal','Nogal oscuro',240,'madera','#84593f'],
  ['marfil','Porcelanato marfil',180,'baldosa','#e6dfd1',3],
  ['marmol','Mármol blanco',240,'marmol','#ecebe7',3],
  ['cemento','Microcemento',240,'cemento','#aaa69f'],
  ['pizarra','Pizarra grafito',180,'baldosa','#50555a',3],
  ['terrazo','Terrazo',180,'terrazo','#d6cec1',3],
  ['barro','Terracota',180,'baldosa','#be7253',6]
];

function dibujar(ctx,n,[id,,cm,tipo,color,filas]){
  let seed=1123;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const ruido=(a)=> (rand()-.5)*a;
  const tono=a=>a>0?'rgba(255,255,255,'+a+')':'rgba(20,12,6,'+(-a)+')';
  ctx.fillStyle=color;
  ctx.fillRect(0,0,n,n);
  if(tipo==='madera'){
    // Tablas de 120 x 20. Se copia también la parte que cruza el borde.
    const w=n/2,h=n/12;
    for(let j=0;j<12;j++)for(let k=0;k<2;k++){
      const x=(k+[0,.37,.68,.15,.55,.82][j%6])*w,y=j*h;
      const tabla=document.createElement('canvas');
      tabla.width=w;tabla.height=Math.ceil(h);
      const c=tabla.getContext('2d');
      c.fillStyle=color;c.fillRect(0,0,w,h+1);
      c.fillStyle=tono(ruido(.24));c.fillRect(0,0,w,h+1);
      const phase=rand()*6, knot=rand()*w, f=rand()*h;
      for(let i=0;i<185;i++){
        const v=rand()*(h+16)-8;
        c.beginPath();
        for(let u=0;u<=w;u+=4){
          const bend=6*Math.exp(-Math.pow((u-knot)/44,2))*Math.sin((v-f)/10);
          c.lineTo(u,v+bend+2.6*Math.sin(u/61+phase+v/25)+ruido(.7));
        }
        c.lineWidth=.3+rand()*1.2;c.strokeStyle=tono(ruido(.17));c.stroke();
      }
      c.strokeStyle='#42250d61';c.lineWidth=1.2;c.strokeRect(.5,.5,w-1,h-1);
      c.fillStyle='#fff3';c.fillRect(1,1,w-2,1);
      for(const xx of [x,x-n])ctx.drawImage(tabla,xx,y,w,h+.35);
    }
  }else{
    // Ruido periódico a varias escalas, compartido por piedra y cemento.
    const fields=[4,8,16,32,64,128].map(m=>{
      const values=Float32Array.from({length:m*m},()=>ruido(2));
      const at=(x,y)=>values[(y%m)*m+(x%m)];
      const smooth=t=>t*t*(3-2*t);
      return (x,y)=>{
        x*=m;y*=m;
        const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
        return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
      };
    });
    const img=ctx.getImageData(0,0,n,n),d=img.data,marble=tipo==='marmol';
    for(let y=0,p=0;y<n;y++)for(let x=0;x<n;x++,p+=4){
      const u=x/n,v=y/n;
      let a=0;
      for(let i=0,g=1;i<fields.length;i++,g*=.62)a+=fields[i](u,v)*g;
      let shade=a*(id==='marfil'?2:6)+ruido(id==='pizarra'?14:8);
      if(marble){
        const vein=Math.abs(Math.sin((u*3+v*2+a*.49)*Math.PI));
        shade-=34*Math.exp(-vein*31)+20*Math.exp(-vein*6);
      }
      for(let k=0;k<3;k++)d[p+k]+=shade;
    }
    ctx.putImageData(img,0,0);
    if(tipo==='terrazo'){
      const chips=['#918679','#fff8e8','#6f6963','#b56948','#b8a997','#f4e5d2'];
      for(let i=0;i<6000;i++){
        const x=rand()*n,y=rand()*n,r=.8+rand()**3*n/112;
        ctx.fillStyle=chips[Math.floor(rand()*chips.length)];
        ctx.beginPath();
        for(let j=0;j<6;j++){
          const t=(j+rand()*.6)*Math.PI/3,b=r*(.5+rand()*.65);
          ctx.lineTo(x+b*Math.cos(t),y+b*Math.sin(t));
        }
        ctx.closePath();ctx.fill();
      }
    }
    if(filas){
      const w=n/filas,junta=n*(id==='barro'?.65:.28)/cm;
      for(let y=0;y<filas;y++)for(let x=0;x<filas;x++){
        ctx.fillStyle=tono(ruido(id==='barro'?.28:.085));ctx.fillRect(x*w,y*w,w,w);
        ctx.strokeStyle=id==='barro'?'#ecdbbd':id==='pizarra'?'#292c2d':'#918b80aa';
        ctx.lineWidth=junta;ctx.strokeRect(x*w,y*w,w,w);
      }
    }
  }
}

export function iniciarPisos(app){
  const mapas=new Map([['espiga',app.oak]]);
  function mapa(spec){
    const id=spec[0];
    if(!mapas.has(id))mapas.set(id,app.canvasTex(1024,(ctx,n)=>dibujar(ctx,n,spec)));
    return mapas.get(id);
  }
  const actual=()=>catalogo.find(item=>item[0]===app.state.floorId)||catalogo[0];
  const escala=()=>Math.min(200,Math.max(50,Number(app.state.floorScale)||100));
  let plano;
  app.materialPiso=(ancho,fondo,centroZ)=>{
    const spec=actual(),tex=mapa(spec),cm=spec[2]*escala()/100;
    plano=[ancho,fondo,centroZ];
    // Primero pasar de UV a cm, después rotar. Origen en la esquina posterior izquierda.
    const ang=spec[0]==='espiga'?Math.PI/4:0,a=Math.cos(ang)/cm,b=Math.sin(ang)/cm;
    const x0=(app.state.width-ancho)/2,y0=-centroZ-fondo/2;
    tex.matrixAutoUpdate=false;
    tex.matrix.set(a*ancho,b*fondo,a*x0+b*y0,-b*ancho,a*fondo,-b*x0+a*y0,0,0,1);
    tex.userData=tex.userData||{};
    tex.userData.piso=true;
    return app.material('piso-'+spec[0],{map:tex});
  };
  let nombre,botones,rango,valor,restablecer;
  function mostrarEscala(){
    const porcentaje=escala();
    rango.value=porcentaje;valor.textContent=porcentaje+' %';
    rango.setAttribute('aria-valuetext',valor.textContent);
    restablecer.disabled=porcentaje===100;
  }
  function cambiarEscala(n){
    if(!app.editing||app.wallDrag||app.movingOp){mostrarEscala();return}
    if(n===100)delete app.state.floorScale;
    else app.state.floorScale=n;
    mostrarEscala();
    // Actualizar la matriz de la textura en el plano existente sin reconstruir muebles.
    if(plano)app.materialPiso(...plano);
    app.draw();
  }
  function marcar(){
    const [id,label]=actual();
    mostrarEscala();nombre.textContent=label;
    botones.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.piso===id)));
  }
  app.mostrarPisos=()=>{
    if(!botones){
      const panel=document.createElement('section'),head=document.createElement('div'),grid=document.createElement('div');
      panel.className='pisos';head.textContent='Piso';nombre=document.createElement('span');
      nombre.setAttribute('aria-live','polite');head.append(nombre);
      grid.setAttribute('role','group');grid.setAttribute('aria-label','Acabado del piso');
      botones=catalogo.map(spec=>{
        const [id,label]=spec,btn=document.createElement('button'),muestra=document.createElement('canvas');
        btn.type='button';btn.title=label;btn.dataset.piso=id;btn.setAttribute('aria-label',label);
        muestra.width=144;muestra.height=96;muestra.setAttribute('aria-hidden','true');
        const c=muestra.getContext('2d');
        if(id==='espiga'){
          c.translate(72,48);c.rotate(Math.PI/4);c.drawImage(app.oak.image,-96,-96,192,192);
        }else{
          const sample=document.createElement('canvas');sample.width=sample.height=384;
          dibujar(sample.getContext('2d'),384,spec);
          c.drawImage(sample,0,64,384,256,0,0,144,96);
        }
        btn.append(muestra);grid.append(btn);
        btn.onclick=()=>{
          if(!app.editing||app.wallDrag||app.movingOp||actual()[0]===id)return;
          app.state.floorId=id;marcar();app.rebuild();app.draw();
        };
        return btn;
      });
      const escalaUI=document.createElement('div'),etiqueta=document.createElement('label');
      escalaUI.className='floorScale';
      etiqueta.textContent='Escala de textura';etiqueta.htmlFor='floorScale';
      valor=document.createElement('output');valor.setAttribute('for','floorScale');
      rango=document.createElement('input');rango.type='range';rango.id='floorScale';
      rango.min=50;rango.max=200;rango.step=5;
      rango.oninput=()=>cambiarEscala(rango.valueAsNumber);
      restablecer=document.createElement('button');restablecer.type='button';
      restablecer.textContent='Restablecer';restablecer.setAttribute('aria-label','Restablecer escala del piso al 100 %');
      restablecer.onclick=()=>{cambiarEscala(100);rango.focus({preventScroll:true})};
      escalaUI.append(etiqueta,valor,rango,restablecer);
      panel.append(head,grid,escalaUI);app.$('#roomGeo').append(panel);
    }
    marcar();
  };
}
