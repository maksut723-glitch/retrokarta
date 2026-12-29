'use strict';
/* ============ РетроКарта 0.1 — экраны и запуск ============ */
SHEETS.layers=()=>({title:'Слои',html:
  '<div class="row" style="margin-bottom:4px"><span class="lab" style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--paper-dim)">Прозрачность</span><input type="range" id="opRange2" min="0" max="100" value="'+Math.round(state.set.opacity*100)+'"><span class="mono" id="opVal2">'+Math.round(state.set.opacity*100)+'%</span></div>'+
  '<div class="tgl-row"><span class="grow">Шторка «тогда / сейчас»<small>двигай монету по экрану</small></span><button class="switch" id="swipeTgl2" aria-pressed="'+state.set.swipe+'"></button></div>'+
  '<div id="layerList" style="margin-top:10px">'+(state.layers.length?state.layers.map(l=>
    '<div class="card"><div class="row">'+eraSeal(l.era)+'<span class="grow" style="flex:1;min-width:0"><h4 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(l.name)+'</h4><p>'+(l.kind==='image'?'скан · привязан 4 углами':'тайлы XYZ/TMS')+(state.layerErr[l.id]>=4?' · <span style="color:var(--warn)">⚠ не грузится</span>':'')+'</p></span>'+
    '<button class="mini-x l-eye" data-id="'+l.id+'" aria-label="Видимость"><svg class="ic" style="width:18px;height:18px;color:'+(l.visible?'var(--patina)':'var(--paper-dim)')+'"><use href="#'+(l.visible?'i-eye':'i-eye-off')+'"/></svg></button>'+
    (l.kind==='image'?'<button class="mini-x l-fit" data-id="'+l.id+'" aria-label="Править углы"><svg class="ic" style="width:18px;height:18px"><use href="#i-fit"/></svg></button>':'')+
    '<button class="mini-x l-del" data-id="'+l.id+'" aria-label="Удалить"><svg class="ic" style="width:18px;height:18px;color:var(--cinnabar)"><use href="#i-trash"/></svg></button></div></div>').join('')
    :'<div class="empty"><svg class="rose"><use href="#i-rose"/></svg><p>Старинных слоёв пока нет.<br>Открой каталог или загрузи скан — привяжешь его прямо на карте.</p></div>')+'</div>'+
  '<div class="grid2" style="margin-top:8px"><button class="btn btn-primary" id="addScanBtn"><svg class="ic"><use href="#i-upload"/></svg>Скан с телефона</button><button class="btn" id="addXyzBtn"><svg class="ic"><use href="#i-layers"/></svg>XYZ-ссылка</button></div>'+
  '<button class="btn block" id="catBtn" style="margin-top:8px"><svg class="ic"><use href="#i-book"/></svg>Каталог карт Минской области</button>',
  mount(){$('#opRange2').oninput=e=>setOpacity(e.target.value/100,true);
    $('#swipeTgl2').onclick=()=>toggleSwipe();
    $('#addScanBtn').onclick=()=>$('#fileScan').click();
    $('#addXyzBtn').onclick=()=>openSheet('xyz');
    $('#catBtn').onclick=()=>openSheet('catalog');
    document.querySelectorAll('.l-eye').forEach(b=>b.onclick=()=>{const l=state.layers.find(x=>x.id===b.dataset.id);if(l)toggleLayer(l)});
    document.querySelectorAll('.l-del').forEach(b=>b.onclick=()=>{const l=state.layers.find(x=>x.id===b.dataset.id);if(l)deleteLayer(l)});
    document.querySelectorAll('.l-fit').forEach(b=>b.onclick=()=>{const l=state.layers.find(x=>x.id===b.dataset.id);
      if(l)startFit(l.data,{corners:l.corners,name:l.name,era:l.era,layerId:l.id})})}});

SHEETS.xyz=()=>({title:'Слой по ссылке',html:
  '<p style="font-size:13px;color:var(--paper-dim);line-height:1.5">Вставь адрес тайлов привязанной карты (например, экспорт MapWarper). Формат: <span class="mono">…/{z}/{x}/{y}.png</span></p>'+
  '<label class="f">Название *</label><input id="xName" placeholder="Шуберт, лист Минской губернии">'+
  '<label class="f">URL тайлов *</label><input id="xUrl" class="mono" placeholder="https://…/{z}/{x}/{y}.png">'+
  '<div class="tgl-row"><span class="grow">TMS (ось Y снизу)<small>включи, если карта «перевёрнута»</small></span><button class="switch" id="xTms" aria-pressed="false"></button></div>'+
  '<div class="grid2"><div><label class="f">Эпоха</label><select id="xEra">'+Object.keys(ERAS).map(e=>'<option '+(e==='XIX'?'selected':'')+'>'+e+'</option>').join('')+'</select></div>'+
  '<div><label class="f">Атрибуция</label><input id="xAttr" placeholder="Источник карты"></div></div>'+
  '<button class="btn btn-primary block" id="xAdd" style="margin-top:14px"><svg class="ic"><use href="#i-check"/></svg>Добавить слой</button>',
  mount(){$('#xTms').onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')};
    $('#xAdd').onclick=async()=>{const name=$('#xName').value.trim(),url=$('#xUrl').value.trim();
      if(!name||!url.includes('{z}')||!url.includes('{x}')||!(url.includes('{y}')||url.includes('{-y}'))){toast('Нужны название и URL с {z}/{x}/{y}','warn');return}
      const l={id:uid(),kind:'xyz',name,era:$('#xEra').value,url,tms:$('#xTms').getAttribute('aria-pressed')==='true',attr:$('#xAttr').value.trim(),visible:true,added:Date.now()};
      state.layers.push(l);await dbPut('layers',l);showLayer(l);syncChrome();popSheet();toast('Слой «'+esc(name)+'» добавлен','success')}}});

SHEETS.layerSave=()=>{const f=state.fit;return{title:'Сохранить слой',html:
  '<label class="f">Название карты *</label><input id="lName" value="'+esc(f?f.name:'Старинная карта')+'">'+
  '<label class="f">Эпоха</label><select id="lEra">'+Object.keys(ERAS).map(e=>'<option '+(f&&f.era===e?'selected':'')+'>'+e+'</option>').join('')+'</select>'+
  '<p style="font-size:12.5px;color:var(--paper-dim);margin-top:10px;line-height:1.5">Привязка 4 углами — черновая: точность зависит от того, насколько аккуратно совмещены углы. Для точной привязки по многим точкам используй MapWarper (см. «Справка»).</p>'+
  '<button class="btn btn-primary block" id="lSave" style="margin-top:12px"><svg class="ic"><use href="#i-check"/></svg>Сохранить слой</button>',
  mount(){$('#lSave').onclick=()=>{const n=$('#lName').value.trim();if(!n){toast('Дай слою название','warn');return}commitLayerSave(n,$('#lEra').value)}}}};

const CATALOG=[
  {era:'XIX',t:'Шуберт · 3-вёрстка',y:'1846–1863',d:'Военно-топографическая карта западных губерний: деревни, хутора, корчмы, мельницы, старые дороги Минской губернии. Главная карта кладоискателя.',links:[['etomesto.ru','https://etomesto.ru'],['Викисклад: листы','https://commons.wikimedia.org/w/index.php?search=Schubert+Minsk&title=Special:MediaSearch&type=image']]},
  {era:'XIX',t:'Стрельбицкий · 10-вёрстка',y:'1865–1871',d:'Специальная карта Европейской России. Обзорнее Шуберта: удобна для поиска исчезнувших сёл и трактов по всей области.',links:[['etomesto.ru','https://etomesto.ru'],['retromap.ru','http://retromap.ru']]},
  {era:'XVII',t:'Карта ВКЛ Радзивилла',y:'1613',d:'Гравюра Маковского — подробнейшая карта наших земель XVII века. Привязка приблизительная: эпоха «на глаз», погрешность километры.',links:[['Викисклад','https://commons.wikimedia.org/w/index.php?search=Radziwill+map+1613&title=Special:MediaSearch&type=image'],['Polona','https://polona.pl']],load:true},
  {era:'XX',t:'Польские WIG 1:100k',y:'1920–1930-е',d:'Западная Беларусь в составе Польши: хутора, окопы ПМВ, узкоколейки. Сканы бесплатны, многие уже привязаны.',links:[['mapywig.org','https://mapywig.org']]},
  {era:'XX',t:'Двухвёрстка и ранние РККА',y:'1890–1930-е',d:'Двухвёрстка Европейской России и ранние советские листы — мост между империей и современностью.',links:[['etomesto.ru','https://etomesto.ru'],['loadmap.net','https://loadmap.net']]},
  {era:'XVII',t:'Атласы Блау и Янссониуса',y:'1630–1660-е',d:'«Великий атлас» Амстердама: Литва и Московия. Красивы и историчны, но схематичны — только как ориентир эпохи.',links:[['Викисклад','https://commons.wikimedia.org/w/index.php?search=Blaeu+Lithuania&title=Special:MediaSearch&type=image'],['Polona','https://polona.pl']]}];
SHEETS.catalog=()=>({title:'Каталог карт',html:
  '<p style="font-size:13px;color:var(--paper-dim);line-height:1.5;margin-bottom:10px">Реальные архивы по Минской области. Скачай скан листа в телефон → «Скан с телефона» в Слоях → привяжи 4 углами. Часть функций etomesto платная — смотри условия архива.</p>'+
  CATALOG.map((c,i)=>'<div class="card"><div class="row">'+eraSeal(c.era)+'<span style="flex:1"><h4>'+c.t+'</h4><p style="font-family:var(--fm);font-size:11px;color:var(--brass)">'+c.y+'</p></span></div><p style="margin:7px 0 9px">'+c.d+'</p><div class="chips">'+c.links.map(l=>'<a class="btn btn-sm" href="'+l[1]+'" target="_blank" rel="noopener">'+l[0]+' <svg class="ic" style="width:14px;height:14px"><use href="#i-ext"/></svg></a>').join('')+(c.load?'<button class="btn btn-sm btn-primary" id="loadRadz"><svg class="ic" style="width:15px;height:15px"><use href="#i-download"/></svg>Загрузить в приложение</button>':'')+'</div></div>').join('')+
  '<button class="btn block" id="howTie"><svg class="ic"><use href="#i-fit"/></svg>Как привязать карту точно?</button>',
  mount(){$('#howTie').onclick=()=>openSheet('help');
    const b=$('#loadRadz');if(b)b.onclick=loadRadziwill}});

const RADZ_FILES=['Radziwill map 1613.jpg','Radziwill-map-1613.jpg','Map of the Grand Duchy of Lithuania (1613).jpg','Magni Ducatus Lithuaniae, et Regionum Adiacentium exacta Descriptio.jpg'];
async function loadRadziwill(){toast('Ищу карту 1613 года на Викискладе…','info');
  for(const name of RADZ_FILES){const url='https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(name)+'?width=2200';
    try{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),12000);
      const r=await fetch(url,{signal:ctl.signal});clearTimeout(tm);
      if(!r.ok)continue;const blob=await r.blob();if(!blob.type.startsWith('image'))continue;
      const data=await downscale(new File([blob],'radz.jpg',{type:blob.type}),2200);
      startFit(data,{name:'Карта ВКЛ Радзивилла, 1613',era:'XVII'});
      toast('Карта загружена. Совмести углы: Вильно, Минск, Слуцк — с современными городами.','success');return}
    catch(e){}}
  toast('Автозагрузка не удалась (сеть или имя файла). Открой Викисклад, сохрани скан и загрузи через «Скан с телефона».','warn');
  openSheet('catalog')}

SHEETS.offline=()=>({title:'Офлайн-карты',html:
  '<p style="font-size:13px;color:var(--paper-dim);line-height:1.5">Скачай тайлы видимого района заранее (дома по Wi-Fi) — в поле карта откроется без сети. Скачивается текущая подложка.</p>'+
  '<label class="f">Глубина проработки</label><select id="offDepth"><option value="1">+1 уровень (быстро)</option><option value="2" selected>+2 уровня (рекомендую)</option><option value="3">+3 уровня (детально, дольше)</option></select>'+
  '<div class="row" style="margin:10px 0"><span class="grow" style="flex:1;font-size:13.5px">Район: <span class="mono" id="offEst">…</span></span><button class="btn btn-sm" id="offCalc">По текущему экрану</button></div>'+
  '<div class="prog"><i id="offBar"></i></div><div class="row"><span class="mono" id="offPct" style="flex:1">—</span></div>'+
  '<div class="grid2" style="margin-top:10px"><button class="btn btn-primary" id="offStart"><svg class="ic"><use href="#i-cloud"/></svg>Скачать</button><button class="btn btn-ghost" id="offCancel" disabled>Отмена</button></div>'+
  '<hr class="dash"><div class="row"><span class="grow" style="flex:1;font-size:13px;color:var(--paper-dim)" id="offStore">…</span><button class="btn btn-sm btn-danger" id="offClear">Очистить кэш карт</button></div>'+
  (!isSecureContext?'<div class="law"><b>Нужен https.</b> Офлайн и GPS работают, когда приложение открыто по адресу GitHub Pages, а не как локальный файл.</div>':''),
  mount(){let cancel=false,running=false;
    const calc=()=>{const z=map.getZoom(),d=parseInt($('#offDepth').value);let n=0;
      for(let k=0;k<=d;k++)n+=tileCount(map.getBounds(),z+k);
      n=Math.min(n,600);$('#offEst').textContent='≈ '+n+' тайлов';return n};
    calc();$('#offCalc').onclick=calc;$('#offDepth').onchange=calc;
    if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{$('#offStore').textContent='Занято: '+((e.usage||0)/1048576).toFixed(1)+' МБ из '+((e.quota||0)/1073741824).toFixed(1)+' ГБ'});
    $('#offStart').onclick=async()=>{if(running)return;running=true;cancel=false;
      $('#offStart').disabled=true;$('#offCancel').disabled=false;
      const z=map.getZoom(),d=parseInt($('#offDepth').value);let urls=[];
      for(let k=0;k<=d;k++)urls=urls.concat(tileUrls(map.getBounds(),z+k));
      urls=urls.slice(0,600);const total=urls.length;let done=0,err=0;
      const cache=await caches.open(RK_TILES);
      for(let i=0;i<urls.length;i+=6){if(cancel)break;
        await Promise.all(urls.slice(i,i+6).map(async u=>{try{const r=await fetch(u,{mode:'cors'});if(r.ok)await cache.put(u,r);else err++}catch(e){err++}done++}));
        $('#offBar').style.width=Math.round(done/total*100)+'%';
        $('#offPct').textContent=done+' / '+total+(err?' · ошибок: '+err:'')}
      running=false;$('#offStart').disabled=false;$('#offCancel').disabled=true;
      toast(cancel?'Загрузка остановлена ('+done+' тайлов)':'Район скачан: '+done+' тайлов'+(err?', ошибок '+err:''),cancel?'warn':'success')};
    $('#offCancel').onclick=()=>{cancel=true};
    $('#offClear').onclick=async()=>{await caches.delete(RK_TILES);toast('Кэш карт очищен','info')}}});
function tileXY(b,z){const n=2**z,cl=lat=>Math.max(-85.05,Math.min(85.05,lat));
  const x=lng=>Math.floor((lng+180)/360*n);
  const y=lat=>{const r=cl(lat)*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)};
  return {x0:Math.max(0,x(b.getWest())),x1:Math.min(n-1,x(b.getEast())),y0:Math.max(0,y(b.getNorth())),y1:Math.min(n-1,y(b.getSouth()))}}
function tileCount(b,z){if(z>19)z=19;const t=tileXY(b,z);return Math.max(0,t.x1-t.x0+1)*Math.max(0,t.y1-t.y0+1)}
function tileUrls(b,z){if(z>19)return [];const t=tileXY(b,z),out=[];
  const tpl=state.set.base==='sat'?'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}':'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  for(let x=t.x0;x<=t.x1;x++)for(let y=t.y0;y<=t.y1;y++)out.push(tpl.replace('{z}',z).replace('{x}',x).replace('{y}',y));
  return out}

SHEETS.data=()=>({title:'Экспорт и импорт',html:
  '<p style="font-size:13px;color:var(--paper-dim);line-height:1.5">Точки хранятся только на этом телефоне. Делай резервную копию перед чисткой браузера. GPX откроется в любом навигаторе.</p>'+
  '<div class="grid2" style="margin-top:12px"><button class="btn btn-primary" id="expJson"><svg class="ic"><use href="#i-download"/></svg>Копия JSON</button><button class="btn" id="expGpx"><svg class="ic"><use href="#i-download"/></svg>Для навигатора GPX</button></div>'+
  '<hr class="dash"><button class="btn block" id="impBtn"><svg class="ic"><use href="#i-upload"/></svg>Импорт из JSON-копии</button>'+
  '<p style="font-size:12px;color:var(--paper-dim);margin-top:10px">Сканы слоёв в копию не входят (они крупные) — сохраняй исходные файлы отдельно.</p>',
  mount(){$('#expJson').onclick=()=>{download('retrokarta-backup.json',JSON.stringify({app:'retrokarta',v:1,finds:state.finds},null,1),'application/json');toast('Копия сохранена в Загрузки','success')};
    $('#expGpx').onclick=()=>{const w=state.finds.map(f=>' <wpt lat="'+f.lat.toFixed(6)+'" lon="'+f.lng.toFixed(6)+'"><name>'+esc(f.name)+'</name><desc>'+esc((CATS[f.cat]||{}).n+' | '+(f.note||''))+'</desc></wpt>').join('\n');
      download('retrokarta-points.gpx','<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RetroKarta" xmlns="http://www.topografix.com/GPX/1/1">\n'+w+'\n</gpx>','application/gpx+xml');toast('GPX сохранён в Загрузки','success')};
    $('#impBtn').onclick=()=>$('#fileImport').click()}});

SHEETS.settings=()=>({title:'Настройки',html:
  '<div class="tgl-row"><span class="grow">Круг точности GPS<small>показывать погрешность вокруг метки</small></span><button class="switch" id="setAcc" aria-pressed="'+state.set.acc+'"></button></div>'+
  '<div class="tgl-row"><span class="grow">Не гасить экран<small>пока приложение открыто (для поля)</small></span><button class="switch" id="setWake" aria-pressed="'+state.set.wake+'"></button></div>'+
  '<div class="tgl-row"><span class="grow">Подложка по умолчанию<small>сейчас: '+(state.set.base==='sat'?'спутник':'схема')+'</small></span><button class="btn btn-sm" id="setBase">Сменить</button></div>'+
  '<hr class="dash">'+
  '<button class="btn block" id="setDemo" '+(state.finds.some(f=>f.demo)?'':'disabled')+'>Убрать примеры точек</button>'+
  '<button class="btn btn-danger block" id="setReset" style="margin-top:8px"><svg class="ic"><use href="#i-trash"/></svg>Сбросить всё приложение</button>'+
  '<div class="law"><b>Помни:</b> поиск археологических предметов с металлодетектором в Беларуси без разрешения запрещён. Уважай наследие — наблюдай, фиксируй, сообщай в музей.</div>'+
  '<p style="font-size:11.5px;color:var(--paper-dim);text-align:center;margin-top:8px">РетроКарта 0.1 «Минская область» · сделано для поля</p>',
  mount(){$('#setAcc').onclick=e=>{state.set.acc=!state.set.acc;e.currentTarget.setAttribute('aria-pressed',state.set.acc);saveSet();
      if(state.gps.pos)onPos({coords:{latitude:state.gps.pos.lat,longitude:state.gps.pos.lng,accuracy:state.gps.pos.acc}})};
    $('#setWake').onclick=async e=>{const on=!state.set.wake;
      if(on){try{state.wakeSentinel=await navigator.wakeLock.request('screen');state.set.wake=true}catch(err){toast('Экран-контроль не поддерживается этим браузером','warn');return}}
      else{if(state.wakeSentinel){state.wakeSentinel.release();state.wakeSentinel=null}state.set.wake=false}
      e.currentTarget.setAttribute('aria-pressed',state.set.wake);saveSet()};
    $('#setBase').onclick=()=>{toggleBase();renderSheet()};
    $('#setDemo').onclick=clearDemo;
    $('#setReset').onclick=()=>{if(confirm('Удалить ВСЕ точки, слои и настройки? Это нельзя отменить.')){(async()=>{await dbClear('finds');await dbClear('layers');localStorage.clear();await caches.delete(RK_TILES);location.reload()})()}}}});

SHEETS.help=()=>({title:'Справка и закон',html:
  '<div class="card"><h4>Жесты</h4><p>Долгое нажатие на карту → новая точка. Кнопка ⇹ → шторка «тогда/сейчас»: двигай монету. Ползунок → прозрачность старинного слоя. 📏 → тапай точки, меряю расстояние.</p></div>'+
  '<div class="card"><h4>Точная привязка скана (MapWarper)</h4><p>1) В Chrome открой <a href="https://mapwarper.net" target="_blank" rel="noopener">mapwarper.net</a> (включи «Версия для ПК» в меню), зарегистрируйся. 2) Upload — загрузи скан. 3) Rectify — расставь 6–10 одинаковых точек на старой и новой карте (церкви, мосты, перекрёстки), Save. 4) Export → Tiles: получишь ссылку вида <span class="mono">…/maps/tile/ID/{z}/{x}/{y}.png</span> — вставь её в «Слои → XYZ-ссылка». Так привязка идёт по многим точкам и карта «вытягивается» точно.</p></div>'+
  '<div class="card"><h4>Честная точность</h4><p>Шуберт и Стрельбицкий после хорошей привязки дают десятки–сотни метров. Карты XVII–XVIII веков рисовались без геодезии — только ориентир, погрешность километры. Копай головой, а не лопатой: старая карта — подсказка, не гарантия.</p></div>'+
  '<div class="law"><b>Закон Беларуси.</b> Поиск археологических предметов с металлодетектором без разрешения (открытого листа) запрещён и наказуем. Археологические памятники и их охранные зоны трогать нельзя. Случайную находку-наследие не перемещай — зафиксируй координаты и сообщи в музей или Институт истории НАН. Слой охранных зон появится в следующей версии.</div>'+
  '<div class="card"><h4>Источники</h4><p>Подложки: OpenStreetMap, Esri World Imagery. Архивы: etomesto.ru, retromap.ru, mapywig.org, Polona, Викисклад. Уважай условия архивов.</p></div>'});

/* ---------- chrome sync ---------- */

SHEETS.blocked=d=>{
  const {zone, lat, lng} = d;
  return {
    title: '🔒 Доступ ограничен',
    html: `
      <div class="law" style="border-left-color:#e8503a;background:rgba(232,80,58,.1)">
        <b>${esc(zone.name)}</b><br>
        Тип: ${zone.type}<br>
        Основание: ${esc(zone.legal_basis)}<br>
        Радиус защиты: ${zone.radius_km} км<br>
        Твои координаты: ${lat.toFixed(6)}, ${lng.toFixed(6)}
      </div>
      
      <p style="margin:12px 0;font-size:14px;line-height:1.5">
        На этой территории <strong>категорически запрещён поиск археологических предметов</strong> 
        без специального разрешения (открытого листа). Нарушение грозит конфискацией оборудования, штрафом и уголовной ответственностью.
      </p>
      
      <div class="card">
        <h4>Что можно сделать?</h4>
        <ul style="padding-left:18px;margin:8px 0;font-size:13.5px;color:var(--paper-dim)">
          <li>Зафиксируй объект визуально (фото, описание)</li>
          <li>Не перемещай и не раскапывай ничего</li>
          <li>Сообщи находку в ближайший музей или Институт истории НАН Беларуси</li>
        </ul>
      </div>
      
      <button class="btn btn-primary block" id="reportMuseum" style="margin-top:12px">
        <svg class="ic"><use href="#i-book"/></svg> Сообщить в музей
      </button>
      
      <button class="btn btn-ghost block" id="goBack" style="margin-top:8px">Вернуться к карте</button>
    `,
    mount(){
      $('#reportMuseum').onclick=()=>{
        // Здесь можно открыть форму обратной связи или email
        toast('Спасибо за ответственность! Мы поможем связаться с музеем.','success');
        popSheet();
      };
      $('#goBack').onclick=popSheet;
    }
  };
};
function setOpacity(v,fromSheet){state.set.opacity=v;histPane.style.opacity=v;saveSet();
  const pct=Math.round(v*100)+'%';
  if(!fromSheet)$('#opacityRange').value=Math.round(v*100);
  $('#opacityVal').textContent=pct;
  const r2=$('#opRange2');if(r2&&!fromSheet)r2.value=Math.round(v*100);
  const v2=$('#opVal2');if(v2)v2.textContent=pct}
function toggleSwipe(){state.set.swipe=!state.set.swipe;saveSet();applySwipe();syncChrome();refreshTopIf('layers');
  if(state.set.swipe&&!anyHistVisible())toast('Сначала добавь и включи старинный слой','info')}
function toggleBase(){state.set.base=state.set.base==='sat'?'osm':'sat';saveSet();
  map.removeLayer(activeBase);activeBase=baseLayers[state.set.base];activeBase.addTo(map);activeBase.bringToBack();syncChrome()}
function syncChrome(){const has=state.layers.length>0;
  $('#noLayerCta').style.display=has?'none':'';
  ['#opLab','#opacityRange','#opacityVal','#swipeBtn'].forEach(s=>$(s).style.display=has?'':'none');
  $('#swipeBtn').setAttribute('aria-pressed',state.set.swipe?'true':'false');
  $('#baseIc').innerHTML='<use href="#'+(state.set.base==='sat'?'i-map':'i-sat')+'"/>';
  $('#findsCount').textContent=state.finds.length;
  $('#opacityRange').value=Math.round(state.set.opacity*100);
  $('#opacityVal').textContent=Math.round(state.set.opacity*100)+'%';
  gpsChip();syncGpsBtn()}

/* ---------- global bindings ---------- */
function bindUI(){
  $('#zoomIn').onclick=()=>map.zoomIn();$('#zoomOut').onclick=()=>map.zoomOut();
  $('#gpsBtn').onclick=onGpsTap;
  $('#homeBtn').onclick=()=>map.fitBounds(OBLAST);
  $('#menuBtn').onclick=()=>openSheet('menu');
  $('#layersBtn').onclick=()=>openSheet('layers');
  $('#baseBtn').onclick=toggleBase;
  $('#findsBtn').onclick=()=>openSheet('finds');
  $('#measureBtn').onclick=()=>setMeasure(!state.measure.on);
  $('#swipeBtn').onclick=toggleSwipe;
  $('#noLayerCta').onclick=()=>openSheet('catalog');
  $('#opacityRange').oninput=e=>setOpacity(e.target.value/100,false);
  $('#addBtn').onclick=()=>{closeSheets();setAddMode(true);toast('Наведи центр карты на место и жми «Здесь»','info')};
  $('#addHere').onclick=()=>{const c=map.getCenter();openFindForm({lat:c.lat,lng:c.lng})};
  $('#addGps').onclick=()=>{if(state.gps.pos)openFindForm({lat:state.gps.pos.lat,lng:state.gps.pos.lng});
    else{state.pendingFormGps=true;startWatch();const c=map.getCenter();openFindForm({lat:c.lat,lng:c.lng});toast('Ждём GPS — координаты подставятся сами','info')}};
  $('#addCancel').onclick=()=>setAddMode(false);
  $('#sheetClose').onclick=()=>closeSheets();
  $('#sheetBack').onclick=popSheet;
  $('#sheetBackdrop').onclick=()=>closeSheets();
  $('#fileScan').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const data=await downscale(f,2200);startFit(data,{name:f.name.replace(/\.[^.]+$/,'').slice(0,60)||'Старинная карта'})}
    catch(err){toast('Не удалось прочитать изображение','danger')}};
  $('#fileImport').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const j=JSON.parse(await f.text());if(!Array.isArray(j.finds))throw 0;let n=0;
      for(const r of j.finds){if(!r||typeof r.lat!=='number'||typeof r.lng!=='number'||!r.name)continue;
        const rec={id:r.id||uid(),name:String(r.name).slice(0,80),cat:CATS[r.cat]?r.cat:'note',era:ERAS[r.era]?r.era:'',
          status:STATUS[r.status]?r.status:'new',depth:r.depth||null,note:String(r.note||'').slice(0,1200),
          photo:typeof r.photo==='string'&&r.photo.startsWith('data:image')?r.photo:null,
          lat:r.lat,lng:r.lng,created:r.created||Date.now(),demo:!!r.demo};
        if(!state.finds.some(x=>x.id===rec.id)){state.finds.push(rec);await dbPut('finds',rec);n++}}
      rebuildMarkers();refreshTopIf('finds');toast('Импортировано точек: '+n,'success')}
    catch(err){toast('Файл не похож на копию РетроКарты','danger')}};
  $('#onboardStart').onclick=()=>{$('#onboard').classList.remove('on');try{localStorage.setItem(LS_SEEN,'1')}catch(e){}};
  $('#onboardCatalog').onclick=()=>{$('#onboardStart').click();openSheet('catalog')};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(state.fit)cancelFit();else if(state.addMode)setAddMode(false);else if(state.stack.length)popSheet()}});
  window.addEventListener('online',()=>{$('#netDot').classList.remove('off');toast('Сеть появилась','success')});
  window.addEventListener('offline',()=>{$('#netDot').classList.add('off');toast('Нет сети — работаю из кэша','warn')});
  window.addEventListener('deviceorientationabsolute',headingHandler);
  window.addEventListener('deviceorientation',headingHandler);
  document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&state.set.wake){try{state.wakeSentinel=await navigator.wakeLock.request('screen')}catch(e){}}});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();state.installEvt=e});
  window.addEventListener('appinstalled',()=>toast('РетроКарта установлена на телефон','success'));
  matchMedia('(min-width:920px)').addEventListener('change',()=>{map.invalidateSize();if(isDesk()&&!state.stack.length)openSheet('layers');$('#sheetBackdrop').classList.toggle('on',!isDesk()&&state.stack.length>0)});
  if(!navigator.onLine)$('#netDot').classList.add('off');
}
function onGpsTap(){if(state.gps.watch===null){startWatch();if(state.gps.pos)map.setView(state.gps.pos,Math.max(map.getZoom(),15));
    else{const t=setInterval(()=>{if(state.gps.pos){clearInterval(t);map.setView(state.gps.pos,Math.max(map.getZoom(),15))}if(state.gps.watch===null)clearInterval(t)},500)}}
  else{state.gps.follow=!state.gps.follow;if(state.gps.follow&&state.gps.pos)map.panTo(state.gps.pos);syncGpsBtn();
    toast(state.gps.follow?'Слежение включено — карта следует за тобой':'Слежение выключено','info')}}

/* ---------- PWA plumbing ---------- */
function makeIcon(sz){const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');
  const g=x.createRadialGradient(sz*.4,sz*.35,sz*.1,sz*.5,sz*.5,sz*.7);g.addColorStop(0,'#352a17');g.addColorStop(1,'#171208');
  x.fillStyle=g;x.fillRect(0,0,sz,sz);
  x.strokeStyle='#d9a13c';x.lineWidth=sz*.03;x.beginPath();x.arc(sz/2,sz/2,sz*.36,0,7);x.stroke();
  const R=sz*.34,r=sz*.09;
  for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,len=i%2?r*1.9:R;
    x.fillStyle=i%2?'#8a6a2a':'#f2c14e';x.beginPath();
    x.moveTo(sz/2+Math.cos(a)*len,sz/2+Math.sin(a)*len);
    x.lineTo(sz/2+Math.cos(a+.35)*r,sz/2+Math.sin(a+.35)*r);
    x.lineTo(sz/2+Math.cos(a-.35)*r,sz/2+Math.sin(a-.35)*r);x.closePath();x.fill()}
  x.fillStyle='#e8503a';x.beginPath();x.arc(sz/2,sz/2,sz*.055,0,7);x.fill();
  return c.toDataURL('image/png')}
function injectManifest(){const i192=makeIcon(192),i512=makeIcon(512);
  const base=location.href.split('#')[0].split('?')[0];const dir=base.endsWith('/')?base:base.replace(/[^/]*$/,'');
  const man={name:'РетроКарта — старинные карты Беларуси',short_name:'РетроКарта',lang:'ru',id:dir,
    start_url:base,scope:dir,display:'standalone',orientation:'any',background_color:'#171208',theme_color:'#171208',
    icons:[{src:i192,sizes:'192x192',type:'image/png',purpose:'any'},{src:i512,sizes:'512x512',type:'image/png',purpose:'any maskable'}]};
  const l=document.createElement('link');l.rel='manifest';l.href='data:application/manifest+json,'+encodeURIComponent(JSON.stringify(man));document.head.appendChild(l);
  const a=document.createElement('link');a.rel='apple-touch-icon';a.href=i192;document.head.appendChild(a)}
function regSW(){if(!('serviceWorker'in navigator)||!isSecureContext)return;
  navigator.serviceWorker.register('sw.js').then(reg=>{
    reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;
      w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)
        toast('Готова новая версия','info',{label:'Обновить',fn:()=>w.postMessage('SKIP_WAITING')})})})}).catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!reloaded){reloaded=true;location.reload()}})}

/* ---------- boot ---------- */
(async function boot(){
  if(!window.L){$('#bootError').classList.add('on');return}
  loadSet();await openDB();
  if(memOnly)toast('Хранилище браузера ограничено — данные могут не сохраниться между сессиями','warn');
  state.finds=await dbAll('finds');state.layers=await dbAll('layers');
  let seeded=false;try{seeded=localStorage.getItem(LS_SEED)==='1'}catch(e){}
  if(!seeded&&!state.finds.length){state.finds=seedFinds();for(const f of state.finds)await dbPut('finds',f);
    try{localStorage.setItem(LS_SEED,'1')}catch(e){}}
  initMap();restoreLayers();rebuildMarkers();bindUI();syncChrome();updatePaneBox();
  injectManifest();regSW();
  let seen=false;try{seen=localStorage.getItem(LS_SEEN)==='1'}catch(e){}
  if(!seen)$('#onboard').classList.add('on');
  else if(isDesk())openSheet('layers');
  if(!isSecureContext)setTimeout(()=>toast('Открой приложение по https-адресу GitHub Pages — тогда заработают GPS и офлайн','warn'),1200);
})();
/* ===== конец app2.js ===== */
