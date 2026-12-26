'use strict';
/* заплатка: перекрывает битую renderSheet из app1.js */
function renderSheet(){const t=state.stack[state.stack.length-1];if(!t)return;
  const r=SHEETS[t.id](t.data);$('#sheetTitle').textContent=r.title;
  $('#sheetBack').classList.toggle('on',state.stack.length>1);
  $('#sheetBody').innerHTML=r.html;$('#sheet').classList.add('on');
  $('#sheetBackdrop').classList.toggle('on',!isDesk());
  if(r.mount)r.mount($('#sheetBody'));$('#sheetBody').scrollTop=0}
/* RK_FIX1_END */
