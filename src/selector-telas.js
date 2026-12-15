import { telas } from './vestuario.js?v=tejidos1';

export function selectorTelas(app){
  const panel=document.createElement('section'),fila=document.createElement('div');
  panel.id='telas';panel.hidden=true;panel.setAttribute('aria-label','Telas de la ropa');
  const titulo=document.createElement('strong'),elegida=document.createElement('span');
  elegida.setAttribute('aria-live','polite');
  const todas=document.createElement('button');
  todas.type='button';todas.className='todas';todas.textContent='Aplicar a todas';
  todas.title='Usar la tela seleccionada en todas las barras de ropa';
  fila.append(titulo,elegida,todas);
  const lista=document.createElement('div');
  lista.setAttribute('role','group');lista.setAttribute('aria-label','Elegir tela');
  const esBarra=it=>it?.k.startsWith('Barras');
  const esPantalon=it=>/^(Pantalonero|CajonPantalones)/.test(it?.k||'');
  const actual=it=>it.tela||'original';
  function aplicar(id,todo){
    const it=app.sel?.it;
    if(app.editing||!(esBarra(it)||esPantalon(it)))return;
    const destinos=todo?app.state.bays.flatMap(b=>b.items.filter(esBarra)):[it];
    if(destinos.some(item=>actual(item)!==id)){
      app.checkpoint();
      for(const item of destinos){
        if(id==='original')delete item.tela;
        else item.tela=id;
      }
    }
    app.clothes=true;app.refresh();
    if(todo)app.toast('Tela aplicada a '+destinos.length+' barras');
  }
  todas.onclick=()=>{if(esBarra(app.sel?.it))aplicar(actual(app.sel.it),true)};
  const botones=telas.map(([id,nombre],i)=>{
    const b=document.createElement('button');b.type='button';b.title=nombre;
    b.setAttribute('aria-label',nombre);
    if(i===0)b.className='mezcla';
    else{
      const thumb=document.createElement('span');
      thumb.className='muestrario';
      thumb.style.backgroundPosition=['0% 0%','50% 0%','100% 0%','0% 100%','50% 100%'][i-1];
      b.append(thumb);
    }
    b.onclick=()=>aplicar(id,false);lista.append(b);return b;
  });
  panel.append(fila,lista);app.$('#materials').after(panel);
  return ()=>{
    const it=app.sel?.it;
    panel.hidden=!!app.editing||!(esBarra(it)||esPantalon(it));
    if(panel.hidden)return;
    titulo.textContent=esBarra(it)?'Tela de camisas':'Tela de pantalón';
    todas.hidden=!esBarra(it)||app.state.bays.reduce((n,b)=>n+b.items.filter(esBarra).length,0)<2;
    const i=Math.max(0,telas.findIndex(([id])=>id===actual(it)));
    elegida.textContent=i?telas[i][1]:'Original';
    botones.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  };
}
