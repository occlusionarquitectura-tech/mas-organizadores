// Los modelos se comparten entre soportes. Las posiciones se expresan en cm.
const barras={
  Barras50:[-20.46,-12.81,-5.34,3.25,10.97,18.47],
  Barras75:[-34.28,-25.36,-17.62,-8.71,-2.57,6.57,15.49,23.22,32.13]
};
const pantaloneros={
  PantaloneroMetalico50:{x:[-16.82,-6.99,2.62,12.48],y:41.5,z:22.5},
  PantaloneroMetalico75:{x:[-29.4,-20.02,-10.62,-1.22,8.21,17.57,27],y:40.65,z:22.8},
  CajonPantalones75:{x:[-27.5,-19.55,-11.54,-3.52,4.46,12.5,20.52,28.49],y:42.67,z:32.6}
};
const camisas=[
  [4,'lino',0xf4f0e6],[3,'lana',0xc9a683],[0,'oxford',0x6584ac],
  [1,'lino',0x9aafa8],[2,'lana',0xb28b69],[4,'lino',0xeee9df],
  [2,'espiga',0x595858],[0,'oxford',0x67839e],[1,'lino',0xd1c6b4]
];
const pantalones=[[6,'espiga',0x454449],[5,'sarga',0x465972],[7,'lino',0xb7a48d],[5,'sarga',0x364765]];
export const tienePrendas=k=>!!(barras[k]||pantaloneros[k]);

// Retener los herrajes y los cuerpos de percha del catálogo. Los botones antiguos
// compartían material con algunas perchas y con el bastidor del pantalonero de 50.
export function esRecambio(k,n){
  if(barras[k])return !/^(M_|Hanger Metal|Metal Chrome|Plastic Clear Coat\.014)/.test(n);
  return !!pantaloneros[k]&&n.startsWith('Trousers');
}
function giro(i){return i===0?.013:.057+.012*Math.sin(i*1.4)}
function ajustarPerchas(k,n,p){
  const ejes=barras[k];
  if(!ejes||!(n.startsWith('Hanger Metal')||n==='Plastic Clear Coat.014'))return;
  // Los soportes anteriores estaban inclinados lateralmente. Centrar los brazos
  // dentro de los hombros siguiendo el giro de cada camisa, sin mover el arco.
  const base=k==='Barras50'?82.75:87.8;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    if(y>=base||y<65)continue;
    let i=0;
    while(i+1<ejes.length && x>(ejes[i]+ejes[i+1])/2)i++;
    const d=(z-32.25)*.86;
    p[j]=ejes[i]+d*Math.sin(giro(i))+(x-ejes[i])*.10;
    if(n.startsWith('Hanger Metal'))p[j+1]-=.22*Math.abs(d);
    p[j+2]=32.25+d*Math.cos(giro(i));
  }
}
export function filtrarHerrajes(k,n,p,indices){
  ajustarPerchas(k,n,p);
  const minimo=barras[k]&&n==='Plastic Clear Coat.014'?65:
    k==='PantaloneroMetalico50'&&n==='M_SedaGiornio'?34:0;
  if(!minimo)return indices;
  const limpios=[];
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(Math.min(p[a*3+1],p[b*3+1],p[c*3+1])>=minimo)limpios.push(a,b,c);
  }
  return new Uint16Array(limpios);
}

export function leerPrendas(buf){
  const head=new DataView(buf).getUint32(0,true),base=head+4;
  const items=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,head)));
  if(items.length!==8)throw Error('Colección incompleta');
  return items.map(({at,count,indices,groups,name})=>{
    const offset=base+at,view=new DataView(buf,offset,count*14);
    const position=new Float32Array(3*count),normal=new Float32Array(3*count),uv=new Float32Array(2*count);
    for(let i=0;i<count;i++){
      const p=i*14;
      for(let j=0;j<3;j++){
        position[3*i+j]=view.getInt16(p+2*j,true)*.01;
        normal[3*i+j]=view.getInt8(p+6+j)/127;
      }
      for(let j=0;j<2;j++)uv[2*i+j]=view.getUint16(p+10+j*2,true)/65535;
    }
    const index=new Uint16Array(buf,offset+14*count,indices);
    if(index.some(v=>v>=count))throw Error('Índice inválido en '+name);
    return {name,position,normal,uv,index,groups};
  });
}

export function crearGuardarropa(app,vestir,material,place){
  const T=app.T,cache=new Map(),perchas=new Map(),costuras=new Map();
  function geometria(id){
    if(cache.has(id))return cache.get(id);
    const p=app.prendas[id],attrs={
      position:new T.BufferAttribute(p.position,3),normal:new T.BufferAttribute(p.normal,3),uv:new T.BufferAttribute(p.uv,2)
    };
    const parts=p.groups.map(([part,start,count])=>{
      const geo=new T.BufferGeometry();
      for(const key in attrs)geo.addAttribute(key,attrs[key]);
      geo.setIndex(new T.BufferAttribute(p.index.subarray(start,start+count),1));
      return {part,geo};
    });
    cache.set(id,parts);return parts;
  }
  function acabado(part,tela){
    if(part===0)return tela;
    if(part===1){
      if(!costuras.has(tela)){
        const m=tela.clone();m.color.multiplyScalar(.84);m.onBeforeCompile=tela.onBeforeCompile;
        costuras.set(tela,m);
      }
      return costuras.get(tela);
    }
    return material('detalle-ropa-'+part,{color:[0,0,0xe6dac5,0x403833,0xac8655,0x524c47][part],
      specular:part===4?0x8e7653:0x202020,shininess:part===4?48:17});
  }
  function prenda(parent,x,y,z,ang,[id,tipo,color],tela){
    const m=vestir([tipo,color],tela);
    for(const {part,geo} of geometria(id)){
      const node=place(geo,acabado(part,m),x,y,z,1,1,1,parent);
      node.rotation.y=ang;node.castShadow=true;
    }
  }
  function completarGancho(parent,x,y,z,alto){
    // Completar el arco de alambre donde la malla original perdió caras.
    if(!perchas.has(alto)){
      const pts=[[0,-.08],[0,1.25],[1.2,2.7],[2.02,alto-2.1],[1.8,alto-.92],[.88,alto-.18],[-.3,alto],[-1.45,alto-.66],[-1.8,alto-1.9]];
      const ruta=new T.CatmullRomCurve3(pts.map(([d,h])=>new T.Vector3(0,h,d)));
      perchas.set(alto,new T.TubeBufferGeometry(ruta,24,.17,7,false));
    }
    place(perchas.get(alto),material('alambre',{color:0xa19c91,shininess:50,specular:0x696969}),x,y,z,1,1,1,parent);
  }
  return (k,parent,x,y,z)=>{
    if(!app.clothes||!tienePrendas(k))return;
    const tela=parent.userData.ref?.it?.tela;
    if(barras[k]){
      const small=k==='Barras50',base=small?82.75:87.8;
      barras[k].forEach((pos,i)=>{
        const look=camisas[small?[0,1,4,3,2,5][i]:i];
        completarGancho(parent,x+pos,y+base,z+32.25,small?6.75:6.82);
        const ang=giro(i);
        prenda(parent,x+pos+(!small&&i===0?.22:0),y+base,z+31.85,ang,look,tela);
      });
    }else{
      const rack=pantaloneros[k];
      rack.x.forEach((pos,i)=>prenda(parent,x+pos,y+rack.y,z+rack.z,0,pantalones[i%4],tela));
    }
  };
}
