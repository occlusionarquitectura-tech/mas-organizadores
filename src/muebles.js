import { selectorTelas } from './selector-telas.js?v=tejidos1';
export function iniciarMuebles(app3d) {
  const free=(b,k,y,except)=>app3d.W(k)===b.w&&y>=0&&y+app3d.H(k)<=app3d.state.high&&b.items.every(it=>it===except||y+app3d.H(k)<=it.y||y>=it.y+app3d.H(it.k));
  function slot(b,k,y,except){if(!b||app3d.W(k)!==b.w||app3d.state.openings.some(o=>app3d.blocks(o,{...b,items:[...b.items,{k}]},app3d.state)))return;let options=[0,app3d.state.high-app3d.H(k),app3d.clamp(Math.round(y/5)*5,0,app3d.state.high-app3d.H(k))];for(let i of b.items)if(i!==except)options.push(i.y+app3d.H(i.k),i.y-app3d.H(k));return options.filter(v=>free(b,k,v,except)).sort((a,c)=>Math.abs(a-y)-Math.abs(c-y))[0]}
  function xSlot(w,x,except){
   const min=(w-app3d.state.width)/2,max=-min;let o=[Math.round(x/5)*5,min,max];
   for(let b of app3d.state.bays)if(b!==except)o.push(b.x+(b.w+w)/2,b.x-(b.w+w)/2);
   for(const a of app3d.state.openings)if(a.side==='back')o.push(min+a.start+a.w+2,min+a.start-w-2);
   if(app3d.state.openings.length)for(let p=Math.ceil(min);p<=max;p+=5)o.push(p);
   return o.filter(v=>v>=min&&v<=max&&!app3d.state.openings.some(a=>app3d.blocks(a,{x:v,w,items:except?.items||[]},app3d.state))&&app3d.state.bays.every(b=>b===except||Math.abs(v-b.x)>=(b.w+w)/2)).sort((a,b)=>Math.abs(x-a)-Math.abs(x-b))[0]
  }
  function newBay(w,source,x){
   if(x===undefined)x=xSlot(w,app3d.state.bays.length?app3d.bounds()[1]+w/2:0);
   if(x===undefined||app3d.state.openings.some(o=>app3d.blocks(o,{w,x,items:source?.items||[]},app3d.state)))return app3d.toast('Falta espacio libre en la pared para esta sección.');
   app3d.checkpoint();let b={w,x,mat:source?.mat,items:source?JSON.parse(JSON.stringify(source.items)):[]};app3d.state.bays.push(b);app3d.sel={b};app3d.refresh()
  }
  function add(k,copy=false,point){
   if(k.startsWith('MDF'))return newBay(app3d.W(k),null,point?xSlot(app3d.W(k),point.x):undefined);
   if(k.startsWith("Closet")&&!point&&!app3d.state.bays.some(b=>b.w===app3d.W(k)&&!b.items.length)){
   if(app3d.state.high<app3d.H(k))return app3d.toast("El clóset requiere una sección de 240 cm.");return newBay(app3d.W(k),{items:[{k,y:0}]})}
   let order=app3d.state.bays.slice().sort((a,b)=>point?Math.abs(a.x-point.x)-Math.abs(b.x-point.x):Number(app3d.sel?.b===b)-Number(app3d.sel?.b===a)||a.x-b.x);
   let type=app3d.family(k),ideal=copy?app3d.sel.it.y+app3d.H(k):type==='Barras'?app3d.state.high-app3d.H(k)-32: /Zapatero|Gabinete|Ruedas|Closet/.test(type)?0:type==='Entrepano'?155:65;
   let result;
   for(let b of order){
   if(point&&Math.abs(b.x-point.x)>b.w*.5+3)continue;
   let target=point?point.y-app3d.H(k)/2:ideal,y=slot(b,k,target);
   if(y!==undefined&&(!point||Math.abs(y-target)<32)){result={b,y};break}
   }
   if(!result)return app3d.toast('Busca un espacio libre de '+app3d.W(k)+' cm o añade otra sección.');
   app3d.checkpoint();let {b,y}=result,it={k,y,mat:copy?app3d.sel.it.mat:undefined,tela:copy?app3d.sel.it.tela:undefined,led:copy?!!app3d.sel.it.led:false};b.items.push(it);app3d.sel={b,it};app3d.refresh()
  }
  function action(a){
   if(!app3d.sel)return;const {b,it}=app3d.sel;
   if(a==='led'&&it&&app3d.lightable(it.k)){app3d.checkpoint();it.led=!it.led;app3d.refresh();if(app3d.state.ledMuted)app3d.toast(it.led?'Este LED se encenderá al restaurar el grupo.':'Este LED seguirá apagado al restaurar el grupo.');else if(it.led&&it.y===0)app3d.toast('Sube la pieza para ver la luz debajo.');return}
   if(a==='close')return app3d.choose(null);
   if(a==='cabinet')return app3d.choose({b});
   if(a==='copy')return it?add(it.k,true):newBay(b.w,b);
   if(a==='del'){
   app3d.checkpoint();if(it)b.items.splice(b.items.indexOf(it),1);else app3d.state.bays.splice(app3d.state.bays.indexOf(b),1);app3d.sel=null;
   }else if(it){let y=it.y+(a==='up'?5:-5);if(!free(b,it.k,y,it))return app3d.toast('No hay espacio en esa posición.');app3d.checkpoint();it.y=y}
   app3d.refresh()
  }
  app3d.$('#actions').onclick=e=>action(e.target.closest('button')?.dataset.act||'close');
  const cats=[null,/^Cajon|^Minikits/,/^Entrepano|^Carcasa/,/^Barras|^Pantalonero|^Perchero/,/^Zapatero/,/^Gabinete|^Closet/];
  function showKey(k){
   const test=cats[app3d.$('#filter').selectedIndex];
   if(k.startsWith('BackVertical'))return app3d.structures&&app3d.H(k)===app3d.state.high;
   if(app3d.width&&app3d.W(k)!==app3d.width)return false;
   if(app3d.structures)return k.startsWith('MDF')?app3d.H(k)===app3d.state.high:k.startsWith('Closet');
   return !k.startsWith('MDF')&&(!test||test.test(k))
  }
  function catalog(){
   app3d.$('#frame').classList.toggle('current',app3d.structures);app3d.$('#pieces').classList.toggle('current',!app3d.structures);app3d.$('#filter').hidden=app3d.structures;app3d.$('#widthTitle').hidden=!app3d.structures;
   app3d.$$('#widths button').forEach(b=>{const active=+b.dataset.w===app3d.width;b.classList.toggle('current',active);b.setAttribute('aria-pressed',active)});
   app3d.$$('#cards [data-render]').forEach(b=>{b.hidden=!showKey(b.dataset.render)});
   app3d.$('#cards').scrollTop=0
  }
  app3d.$('#filter').onchange=()=>{if(!app3d.$('#filter').selectedIndex)app3d.width=0;catalog()};
  app3d.$('#pieces').onclick=()=>{app3d.structures=false;catalog()};app3d.$('#frame').onclick=()=>{app3d.structures=true;catalog()};
  app3d.$$('#widths button').forEach(b=>b.onclick=()=>{app3d.width=+b.dataset.w;catalog()});
  function selectedPart(){return app3d.sel&&(app3d.sel.it||app3d.sel.b)}
  const actualizarTelas=selectorTelas(app3d);
  function syncFinish(){
   actualizarTelas();
   const target=selectedPart(),isMetal=app3d.sel?.it&&!app3d.models[app3d.sel.it.k][1].some(p=>p[0].includes('Seda')),active=target?(target.mat??(isMetal?-1:app3d.state.mat)):-2;
   app3d.$('#matName').textContent=!target?'Elige una pieza':(app3d.finishes[active]||'Metal');
   app3d.$$('#finish button').forEach((b,i)=>{b.classList.toggle('chosen',active===i);b.setAttribute('aria-pressed',active===i)})
  }
  function applyFinish(i){if(app3d.editing)return;let target=selectedPart();if(!target)return app3d.toast('Selecciona primero una pieza del clóset.');
   if(target.mat===i)return;app3d.checkpoint();target.mat=i;app3d.refresh();app3d.toast((app3d.sel.it?app3d.title(app3d.sel.it.k):'Panel')+' · '+app3d.finishes[i])}
  app3d.finishes.forEach((s,i)=>{let b=document.createElement('button');b.title=s;b.setAttribute('aria-label',s);b.style.backgroundImage='url('+app3d.img['tex'+i]+')';b.onclick=()=>applyFinish(i);app3d.$('#finish').append(b)});

  Object.assign(app3d, { slot, xSlot, add, action, catalog, syncFinish })
}
