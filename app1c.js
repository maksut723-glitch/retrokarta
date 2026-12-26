'use strict';
/* ============ РетроКарта — экраны B2 (Детали точки + Форма) ============ */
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
    $('#dCopy').onclick=async()=>{try{await navigator.clipboard.writeText(f.lat.toFixed(6)+', '+f.lng.toFixed(6));toast('Координаты скопированы','success')}catch(e){toast('Не удалось скопировать','warn')}}}};

SHEETS.form=d=>{const f=d.id?state.finds.find(x=>x.id===d.id):null;
  const lat=d.lat??(f?f.lat:map.getCenter().lat),lng=d.lng??(f?f.lng:map.getCenter().lng);
  const cat=f?f.cat:'coins';
  return{title:f?'Правка точки':'Новая точка',html:
  '<label class="f">Название *</label><input id="fName" maxlength="80" placeholder="Напр.: Монеты у старой мельницы" value="'+esc(f?f.name:'')+'">'+
  '<label class="f">Категория</label><div class="chips" id="fCat">'+Object.entries(CATS).map(([k,v])=>'<button data-c="'+k+'" class="'+(k===cat?'sel':'')+'">'+v.n+'</button>').join('')+'</div>'+
  '<div class="grid2"><div><label class="f">Эпоха</label><select id="fEra"><option value="">—</option>'+Object.keys(ERAS).map(e=>'<option '+(f&&f.era===e?'selected':'')+'>'+e+'</option>').join('')+'</select></div>'+
  '<div><label class="f">Статус</label><select id="fStatus">'+Object.entries(STATUS).map(([k,v])=>'<option value="'+k+'" '+(f&&f.status===k?'selected':'')+'>'+v.n+'</option>').join('')+'</select></div></div>'+
  '<label class="f">Глубина, см (необязательно)</label><input id="fDepth" type="number" inputmode="numeric" min="0" max="500" value="'+(f&&f.depth?f.depth:'')+'">'+
  '<label class="f">Заметка</label><textarea id="fNote" maxlength="1200" placeholder="Что видно на старинной карте, ориентиры, сигнал…">'+esc(f?f.note||'':'')+'</textarea>'+
  '<label class="f">Фото</label><div class="row"><button class="btn btn-sm" id="fPhoto"><svg class="ic" style="width:17px;height:17px"><use href="#i-camera"/></svg>Снять / выбрать</button><button class="btn btn-sm btn-ghost" id="fPhotoDel" style="'+(f&&f.photo?'':'display:none')+'">Убрать фото</button></div><div id="fPrev">'+(f&&f.photo?'<img class="photo-prev" src="'+f.photo+'" alt="">':'')+'</div>'+
  '<label class="f">Координаты</label><div class="row"><input id="fLat" class="mono" value="'+lat.toFixed(6)+'"><input id="fLng" class="mono" value="'+lng.toFixed(6)+'"><button class="btn btn-sm" id="fGps" title="По GPS"><svg class="ic" style="width:17px;height:17px"><use href="#i-gps"/></svg></button></div>'+
  '<div class="grid2" style="margin-top:14px"><button class="btn btn-primary" id="fSave"><svg class="ic"><use href="#i-check"/></svg>Сохранить</button><button class="btn btn-ghost" id="fCancel">Отмена</button></div>',
  mount(){let curCat=cat,photo=f?f.photo:null;
    $('#fCat').querySelectorAll('button').forEach(b=>b.onclick=()=>{curCat=b.dataset.c;$('#fCat').querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b))});
    $('#fPhoto').onclick=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
      inp.onchange=async()=>{if(!inp.files[0])return;try{photo=await downscale(inp.files[0],900);$('#fPrev').innerHTML='<img class="photo-prev" src="'+photo+'" alt="">';$('#fPhotoDel').style.display=''}catch(e){toast('Не удалось прочитать фото','danger')}};inp.click()};
    $('#fPhotoDel').onclick=()=>{photo=null;$('#fPrev').innerHTML='';$('#fPhotoDel').style.display='none'};
    $('#fGps').onclick=()=>{if(state.gps.pos){$('#fLat').value=state.gps.pos.lat.toFixed(6);$('#fLng').value=state.gps.pos.lng.toFixed(6);toast('Координаты по GPS подставлены','success')}else{state.pendingFormGps=true;startWatch();toast('Ждём сигнал GPS — координаты подставятся сами','info')}};
    $('#fCancel').onclick=popSheet;
    $('#fSave').onclick=async()=>{const name=$('#fName').value.trim();
      if(!name){toast('Дай точке название','warn');$('#fName').focus();return}
      const la=parseFloat($('#fLat').value),lo=parseFloat($('#fLng').value);
      if(!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180){toast('Координаты неверные','warn');return}
      const rec={id:f?f.id:uid(),name,cat:curCat,era:$('#fEra').value,status:$('#fStatus').value,
        depth:parseInt($('#fDepth').value)||null,note:$('#fNote').value.trim(),photo,lat:la,lng:lo,
        created:f?f.created:Date.now(),demo:false};
      await saveFind(rec);popSheet()}}}};
/* RK_APP1C_END */
