// Las mallas importadas tienen caras con orientación mixta y aristas con más de dos caras.
// Usar ejes de normales sin signo para que dos caras opuestas no se cancelen.
export function acabadoPrenda(k,n){
  if(/^Barras/.test(k)){
    if(n.includes('Jumper'))return ['lana',n.endsWith('007')?0x87674e:0xc7a989];
    if(n.includes('White'))return ['algodon',0xf0ede5];
    if(n.includes('Bird'))return ['oxford',0x728da2];
    if(n.includes('Yellow'))return ['algodon',0xb5916c];
    if(n.includes('Fabric'))return ['algodon',0x9daba8];
    if(n.includes('Clear Coat'))return ['boton',0x90705c];
  }
  if(n.startsWith('Trousers'))return ['sarga',n.includes('Black')?0x38383e:0x465972];
  if(/^Zapatero/.test(k)){
    if(/Sole|M_Heel|szpilka|Black Plastic/.test(n))return ['suela',0x332e2d];
    if(n==='M_Steel')return ['hebilla',0xa78c64];
    if(n==='stopka'||n==='Material.002')return ['forro',0xb79578];
    const piel={M_Leather:0x43332e,skora_braz:0x955934,skora_czerwona:0x763f38,skora_garbowana:0xcca780,skora_czarna:0x29282b};
    if(piel[n])return ['cuero',piel[n]];
  }
  return null;
}

const tejido=tipo=>['lana','oxford','algodon','sarga'].includes(tipo);
export function suavizar(p,idx,tipo){
  const count=p.length/3;
  const neighbors=Array.from({length:count},()=>new Set());
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    neighbors[a].add(b).add(c);neighbors[b].add(c).add(a);neighbors[c].add(a).add(b);
  }
  // Relajación acotada sólo para tela. No mover costuras de calzado, muebles ni herrajes.
  if(tejido(tipo)){
    const original=p.slice(),tmp=p.slice();
    for(let pass=0;pass<3;pass++){
      for(let i=0;i<count;i++){
        const a=3*i,ring=neighbors[i];
        if(ring.size<3)continue;
        let x=0,y=0,z=0;
        for(const j of ring){x+=p[3*j];y+=p[3*j+1];z+=p[3*j+2]}
        x=p[a]+.42*(x/ring.size-p[a])-original[a];
        y=p[a+1]+.42*(y/ring.size-p[a+1])-original[a+1];
        z=p[a+2]+.42*(z/ring.size-p[a+2])-original[a+2];
        const k=Math.min(1,.64/Math.max(.0001,Math.sqrt(x*x+y*y+z*z)));
        tmp[a]=original[a]+k*x;tmp[a+1]=original[a+1]+k*y;tmp[a+2]=original[a+2]+k*z;
      }
      p.set(tmp);
    }
  }
  let tensor=new Float32Array(count*6),next=tensor.slice();
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
    const r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2];
    const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r;
    const weight=1/Math.max(1e-6,Math.sqrt(x*x+y*y+z*z));
    for(let j=i;j<i+3;j++){
      const h=6*idx[j];
      tensor[h]+=x*x*weight;tensor[h+1]+=y*y*weight;tensor[h+2]+=z*z*weight;
      tensor[h+3]+=x*y*weight;tensor[h+4]+=x*z*weight;tensor[h+5]+=y*z*weight;
    }
  }
  for(let pass=0;pass<(tejido(tipo)?3:1);pass++){
    for(let i=0;i<count;i++){
      const a=i*6,ring=neighbors[i],k=.56/Math.max(1,ring.size);
      for(let l=0;l<6;l++)next[a+l]=.44*tensor[a+l];
      for(const j of ring)for(let l=0;l<6;l++)next[a+l]+=tensor[6*j+l]*k;
    }
    [tensor,next]=[next,tensor];
  }
  const axes=new Float32Array(p.length);
  for(let i=0;i<count;i++){
    const h=i*6,a=tensor[h],b=tensor[h+1],c=tensor[h+2],d=tensor[h+3],e=tensor[h+4],f=tensor[h+5];
    let x=a>=b&&a>=c?1:0,y=!x&&b>=c?1:0,z=1-x-y;
    for(let k=0;k<9;k++){
      const u=a*x+d*y+e*z,v=d*x+b*y+f*z,w=e*x+f*y+c*z;
      const length=Math.sqrt(u*u+v*v+w*w);if(length<1e-8)break;
      x=u/length;y=v/length;z=w/length;
    }
    axes[3*i]=x;axes[3*i+1]=y;axes[3*i+2]=z;
  }
  // Elegir signos compatibles por triángulo, conservando índices compartidos.
  const points=new Float32Array(2*p.length),normal=new Float32Array(2*p.length),uv=new Float32Array(count*4);
  points.set(p);points.set(p,p.length);normal.set(axes);
  for(let i=0;i<p.length;i++)normal[i+p.length]=-axes[i];
  const scale=tipo==='lana'?16:12;
  for(let i=0;i<2*count;i++){
    const j=i*3;
    uv[2*i]=(points[j]*.79+points[j+2]*.72)/scale;
    uv[2*i+1]=(points[j+1]+points[j+2]*.13)/scale;
  }
  const dot=(a,b)=>axes[a*3]*axes[b*3]+axes[a*3+1]*axes[b*3+1]+axes[a*3+2]*axes[b*3+2];
  const index=new Uint16Array(idx);
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2],ab=dot(a,b),ac=dot(a,c),bc=dot(b,c);
    const flipB=ab+Math.abs(ac+bc)<-ab+Math.abs(ac-bc);
    if(flipB)index[i+1]+=count;
    if(ac+(flipB?-bc:bc)<0)index[i+2]+=count;
  }
  return {points,normal,uv,index};
}

// Resolver el lado visible por píxel, incluso en las caras interiores de los pliegues.
export function sombrearPrenda(shader){
  const token='#include <normal_fragment_begin>';
  shader.fragmentShader='uniform mat4 projectionMatrix;\n'+shader.fragmentShader.replace(token,token+`
    vec3 vistaTela=projectionMatrix[2][3]==0.0?vec3(0.,0.,1.):normalize(vViewPosition);
    if(dot(normal,vistaTela)<0.)normal=-normal;
    normal=normalize(normal+vistaTela*.12);
  `);
}

export function materialesPrenda(app){
  const mapas=new Map();
  function mapa(tipo){
    if(!tejido(tipo)&&tipo!=='cuero')return null;
    if(mapas.has(tipo))return mapas.get(tipo);
    const texture=app.canvasTex(256,(ctx,n)=>{
      let seed=1357;
      const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
      const img=ctx.createImageData(n,n),d=img.data;
      const row=Array.from({length:n},()=>rnd()-.5);
      for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
        const grain=rnd()-.5;
        let v=243+grain*16;
        if(tipo==='cuero')v=246+grain*19;
        else if(tipo==='sarga')v+=6*Math.cos((x+y)*Math.PI/2)+row[y]*8;
        else if(tipo==='lana')v+=grain*16+row[y]*15+5*Math.sin(x*Math.PI/2);
        else v+=((x^y)&1?4:-4)+row[x]*7;
        if(tipo==='oxford'&&x%32<4)v-=32;
        d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;
      }
      ctx.putImageData(img,0,0);
    });
    mapas.set(tipo,texture);return texture;
  }
  return ([tipo,color])=>{
    const leather=tipo==='cuero',metal=tipo==='hebilla',cloth=tejido(tipo);
    const mat=app.material('vestir-'+tipo+'-'+color,{
      color,map:mapa(tipo),shininess:metal?48:leather?24:cloth?7:13,
      specular:metal?0x726047:leather?0x34302c:cloth?0x09090a:0x161514
    });
    mat.userData.ropa={roughness:metal?.31:leather?.46:cloth?.89:.68,metalness:metal?.62:0};
    mat.onBeforeCompile=sombrearPrenda;
    return mat;
  };
}
