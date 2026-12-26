'use strict';
/* ============ РетроКарта — экран C (Детали точки) ============ */
SHEETS.detail=d=>{const f=state.finds.find(x=>x.id===d.id);if(!f)return{title:'Точка',html:'<p>Точка удалена.</p>'};
  const c=CATS[f.cat]||CATS.note,st=STATUS[f.status]||STATUS.new;
  return{title:'Точка',html:
  (f.photo?'<img class="detail-photo" src="'+f.photo+'" alt="">':'<div class="detail-ph"><svg class="ic"><use href="#'+c.i+'"/></svg></div>')+
  '<div class="row" style="margin:10px 0 4px"><span class="fic" style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:'+c.hex+';color:#1d1509"><svg class="ic"><use href="#'+c.i+'"/></svg></span><h3 style="font-family:var(--fd);font-size:19px;flex:1">'+esc(f.name)+'</h3>'+(f.demo?'<span class="badge demo">пример</span>':'')+'</div>'+
  '<div class="chips"><span class="badge">'+c.n+'</span>'+(f.era?'<span class="badge" style="border-color:'+(ERAS[f.era]||'var(--line)')+';color:'+(ERAS[f.era]||'var(--paper-dim)')+'">'+f.era+' век</span>':'')+'<span class="badge" style="border-color:'+st.hex+';color:'+st.hex+'">● '+st.n+'</span>'+(f.depth?'<span class="badge">глубина '+f.depth+' см</span>':'')+'</div>'+
  (f.note?'<p style="font-size:14px;line-height:1.55;margin:8px 0">'+esc(f.note)+'</p>':'')+
  '<div class="row" style="margin:10px 0"><span class="mono" id="dCoords">'+f.lat.toFixed(6)+', '+f.lng.toFixed(6)+'</span><button class="mini-x" id="dCopy" aria-label="Копировать"><svg class="ic" style="width:16px;height:16px"><use href="#i-copy"/></svg></button><span class="spacer"></span><small style="color:var(--paper-dim)">'+fmtDate(f.created)+'</small></div>'+
  (f.status==='museum'?'<div class="law"><b>Наследие.</b> Не копай и не перемещай. Сфотографируй, запомни координаты и сообщи в ближайший музей или Институт истории НАН Беларуси.</div>':'')+
  '<div class="grid2" style="margin-top:10px"><button class="btn btn-primary" id="dNav"><svg class="ic"><use href="#i-needle"/></svg>Вести</button><button class="btn" id="dShow"><svg class="ic"><use href="#i-target"/></svg>Показать</button><button class="btn" id="dEdit"><svg class="ic"><use href="#i-edit"/></svg>Править</button><button class="btn btn-danger" id="dDel"><svg class="ic"><use href="#i-trash"/></svg>Удалить</button></div>',
  mount(){$('#dNav').onclick=()=>startNav(f);
    $('#dShow').onclick=()=>{closeSheets();map.flyTo([f.lat,f.lng],Math.max(map.getZoom(),15))};
    $('#dEdit').onclick=()=>openSheet('form',{id:f.id});
    $('#dDel').onclick=()=>deleteFind(f);
    $('#dCopy').onclick=async()=>{try{await navigator.clipboard.writeText(f.lat.toFixed(6)+', '+f.lng.toFixed(6));toast('Координаты скопированы','success')}catch(e){toast('Не удалось скопировать','warn')}}}}};
/* RK_APP1C_END */
