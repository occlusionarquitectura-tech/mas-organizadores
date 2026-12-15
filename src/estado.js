export function iniciarEstado(app3d) {
  const names={Cajon:'Cajón',Entrepano:'Entrepaño',Barras:'Barra con ropa',ZapateroFijo:'Zapatero fijo',Gabinete:'Gabinete',PantaloneroMetalico:'Pantalonero metálico',CajonVidrio:'Cajón de vidrio',CarcasaDivisiones:'Carcasa dividida',Carcasa:'Carcasa',Minikits:'Minikit',CajonDobleTransparente:'Cajón doble transparente',CajonPantalones:'Cajón pantalonero',EntrepanoDoble:'Entrepaño doble',EntrepanoRuedas:'Entrepaño con ruedas',GabineteRuedas:'Gabinete con ruedas',ZapateroRuedas:'Zapatero con ruedas',Perchero:'Perchero',Closet:'Clóset cerrado',MDF:'Panel MDF',BackVertical:'Perfil vertical'};
  const finishes=['Blanco Hilado','Lino Chiaro','Seda Giorno','Seda Notte'],family=k=>k.replace(/[0-9-]+$/,''),title=k=>names[family(k)],dims=k=>app3d.models[k][0],H=k=>dims(k)[1],W=k=>dims(k)[0];
  const seed=()=>({width:400,depth:400,height:265,openings:[],ledMuted:false,high:240,mat:1,bays:[[75,-100],[50,-37.5],[75,25],[50,87.5]].map(([w,x],i)=>({w,x:x+12.5,items:[
  [['Gabinete75',0],['Cajon75',42],['Barras75',95],['Entrepano75',205]],
  [['ZapateroFijo50',0],['ZapateroFijo50',36],['Cajon50',75],['Cajon50',91],['Entrepano50',130],['CarcasaDivisiones50',165],['Entrepano50',205]],
  [['ZapateroRuedas75',0],['PantaloneroMetalico75',40],['Barras75',99],['Entrepano75',205]],
  [['GabineteRuedas50',0],['Cajon50',45],['Cajon50',61],['Carcasa50',110],['Entrepano50',145],['Entrepano50',175],['Entrepano50',205]]
  ][i].map(([k,y])=>({k,y}))}))});
  app3d.state=seed();
  app3d.sel=null;
  app3d.night=false;
  app3d.clothes=true;
  app3d.ruler=true;
  app3d.angle=.13;
  app3d.elev=.065;
  app3d.zoom=1;
  app3d.width=0;
  app3d.structures=false;
  app3d.historyBack=[];
  app3d.historyNext=[];
  app3d.saved=false;
  const storeKey='mas-casa-3d-v1';
  try{const x=JSON.parse(localStorage.getItem(storeKey));if(x&&x.bays&&x.bays.every(b=>b.items.every(i=>app3d.models[i.k])))app3d.state=x}catch{}
  if(!app3d.state.depth)app3d.state.depth=400;
  if(!Array.isArray(app3d.state.openings))app3d.state.openings=[];
  app3d.state.ledMuted=app3d.state.ledMuted===true;
  app3d.isoCorner=0;
  app3d.mode='3d';
  app3d.editing=null;
  app3d.wallDrag=null;
  app3d.planZoom=1;
  app3d.isoZoom=1;
  app3d.orthoScale=1;
  function save(){if(app3d.editing)return;try{localStorage.setItem(storeKey,JSON.stringify(app3d.state));app3d.saved=true}catch{app3d.saved=false}}
  function checkpoint(old=JSON.stringify(app3d.state)){app3d.historyBack.push(old);if(app3d.historyBack.length>60)app3d.historyBack.shift();app3d.historyNext=[]}
  function step(a,b){if(app3d.editing||!a.length)return;b.push(JSON.stringify(app3d.state));app3d.state=JSON.parse(a.pop());app3d.sel=null;app3d.refresh()}
  app3d.$('#undo').onclick=()=>step(app3d.historyBack,app3d.historyNext);app3d.$('#redo').onclick=()=>step(app3d.historyNext,app3d.historyBack);

  Object.assign(app3d, { finishes, family, title, dims, H, W, seed, save, checkpoint })
}
