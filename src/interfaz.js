export function iniciarInterfaz(app3d) {
  document.querySelectorAll("#cards [data-render]").forEach(card=>{app3d.img[card.dataset.render]=card.querySelector("img").src});
  'use strict';
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],T=THREE,el=$('#view'),modal=$('#modal'),clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
  const paths={broom:'M15 9l6-6m-8 5 4 4-3 3-4-4 3-3ZM10 11c-4 0-4 5-8 6 3 3 8 5 13 4l-1-6M7 20l2-2m2 3 1-2',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',door:'M3 21h18M5 21V3h14v18M8 21V6h8v15m-3-8h1',windowIcon:'M3 4h18v16H3ZM12 4v16M3 9h18M2 21h20',bulb:'M9 17h6m-5 4h4M9 15c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7',rotate:'M4 4v6h6M4 10a8.5 8.5 0 1 1 0 5',plan:'M3 3h18v18H3ZM3 10h8V3m4 18v-6h6M7 15v2h2',cabinet:'M4 3h16v18H4ZM12 3v18M9 10v3m6-3v3',drawers:'M3 4h18v16H3ZM3 12h18M10 8h4m-4 8h4',grip:'M7 7l-5 5 5 5m10-10 5 5-5 5M2 12h20',check:'M4 12l5 5L20 6',undo:'M9 5L3 11l6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6m5-6H10q-7 0-7 8',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',moon:'M20.5 14A9 9 0 0 1 10 3a9 9 0 1 0 10.5 11Z',shirt:'M8 3q4 6 8 0l6 3-2 5-3-1v11H7V10l-3 1-2-5Z',ruler:'M2 16L16 2l6 6-14 14Z M6 12l3 3m0-6 2 2m1-5 3 3',camera:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',plus:'M4 12h16M12 4v16',minus:'M4 12h16',front:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 8h6v8H9Z',room:'M3 20V4h18v8M4 16h5m5-5V4M12 21l1-4 6-6 3 3-6 6z',help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01',close:'M5 5l14 14M5 19 19 5',copy:'M8 8h12v13H8ZM4 16H3V3h12v1',del:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7'};
  const icon=i=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
  $$('[data-i]').forEach(b=>{b.insertAdjacentHTML('afterbegin',icon(b.dataset.i));if(b.title)b.setAttribute('aria-label',b.title)});
  $('#brand').src=app3d.img.logo;
  let darkUI=false;
  function setUI(dark,persist=true){
   darkUI=!!dark;
   const theme=darkUI?'dark':'light';
   document.body.dataset.ui=theme;
   document.documentElement.dataset.ui=theme;
   document.querySelector('meta[name="color-scheme"]')?.setAttribute('content','only '+theme);
   $('#lightTheme').setAttribute('aria-pressed',String(!darkUI));
   $('#darkTheme').setAttribute('aria-pressed',String(darkUI));
   if(persist)try{localStorage.setItem('mas-ui',theme)}catch{}
  }
  try{darkUI=localStorage.getItem('mas-ui')==='dark'}catch{}
  $('#lightTheme').onclick=()=>setUI(false);
  $('#darkTheme').onclick=()=>setUI(true);
  setUI(darkUI,false);
  let timer;function toast(s){clearTimeout(timer);$('#msg').textContent=s;$('#msg').hidden=false;timer=setTimeout(()=>$('#msg').hidden=true,2600)}

  Object.assign(app3d, { $, $$, T, el, modal, clamp, icon, toast })
}
