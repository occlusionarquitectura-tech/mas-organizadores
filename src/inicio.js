export function iniciarInicio(app3d) {
  window.addEventListener('keydown',e=>{if(app3d.modal.open)return;if(app3d.editing){if(e.key==='Escape'){if(app3d.movingOp)app3d.endOp({pointerId:app3d.movingOp.id},true);else if(app3d.wallDrag)app3d.endWall({pointerId:app3d.wallDrag.id},true);else app3d.finishRoom(false)}if(e.key==='Enter'&&e.target.tagName==='INPUT'){if(app3d.openingMode)app3d.opInput(e.target.id);app3d.finishRoom(true)}return}
   if(e.key==='Escape'){if(app3d.sel)app3d.choose(null);else if(app3d.mode!=='3d')app3d.switchView('3d')}if(e.key==='Delete')app3d.action('del');if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();app3d.$('#undo').click()}});
  new ResizeObserver(app3d.size).observe(app3d.el);app3d.size();app3d.catalog();app3d.refresh();app3d.draw();app3d.$('#loading').hidden=true;
}
