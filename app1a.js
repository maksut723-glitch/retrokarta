'use strict';
/* ============ РетроКарта — ядро A (данные, карта, слои, точки, GPS, движок окон) ============ */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const uid=()=> (crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));
const RK_TILES='rk-tiles-v1', LS_SET='rk-settings', LS_SEEN='rk-seen', LS_SEED='rk-seeded';
const MINSK=[53.90,27.56], OBLAST=[[52.65,25.4],[54.75,29.6]];
const CATS={
  coins:{n:'Монеты',hex:'#d9a13c',i:'i-coin'},
  item:{n:'Предметы',hex:'#3fbf8f',i:'i-item'},
  place:{n:'Урочища',hex:'#5b8fe8',i:'i-mound'},
  heritage:{n:'Наследие',hex:'#e8503a',i:'i-heritage'},
  note:{n:'Заметки',hex:'#c9b78d',i:'i-note'}};
// Археологические зоны запрета поиска (примеры Минской области)
const PROTECTED_ZONES = [
  {id:'pz-studzyanka', name:'Студянское городище', type:'archaeological', lat:54.3300, lng:28.6500, radius_km:1.2, legal_basis:'Решение Миноблисполкома №17 от 2020 г.'},
  {id:'pz-krichev', name:'Кричевский курган', type:'burial_mound', lat:53.9000, lng:32.1500, radius_km:0.8, legal_basis:'Перечень объектов культурного наследия Республики Беларусь'},
  {id:'pz-naroch-cemetery', name:'Нарочанское кладбище XIX в.', type:'cemetery', lat:54.7800, lng:26.6500, radius_km:0.5, legal_basis:'Закон РБ "О погребении и похоронном деле"'},
  {id:'pz-slutsk-palace', name:'Слуцкий замок (охранная зона)', type:'monument', lat:54.0900, lng:27.5300, radius_km:1.0, legal_basis:'Постановление Совета Министров РБ №144'}
];
const ERAS={'XVII':'#e8503a','XVIII':'#5b8fe8','XIX':'#d9a13c','XX':'#3fbf8f'};
const STATUS={new:{n:'Новая',hex:'#d9a13c'},ok:{n:'Проверено',hex:'#3fbf8f'},museum:{n:'Сообщить в музей',hex:'#e8503a'}};
const state={finds:[],layers:[],set:{opacity:.75,base:'osm',swipe:false,swipeX:.5,acc:true,wake:false},
  gps:{watch:null,pos:null,follow:false,heading:null},nav:null,measure:{on:false,pts:[],group:null},
  fit:null,addMode:false,filter:{q:'',cat:'all',sort:'new'},stack:[],installEvt:null,layerErr:{},lastAdded:null,pendingFormGps:false,wakeSentinel:null};

let db=null,memOnly=false;const mem={finds:new Map(),layers:new Map()};
function openDB(){return new Promise(res=>{try{const r=indexedDB.open('retrokarta',1);
  r.onupgradeneeded=e=>{const d=e.target.result;d.createObjectStore('finds',{keyPath:'id'});d.createObjectStore('layers',{keyPath:'id'});};
  r.onsuccess=e=>{db=e.target.result;res()};r.onerror=()=>{memOnly=true;res()};}catch(e){memOnly=true;res()}})}
const st=n=>memOnly?null:db.transaction(n,'readwrite').objectStore(n);
function dbAll(n){return new Promise(res=>{if(memOnly)return res([...mem[n].values()]);const r=st(n).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>res([])})}
function dbPut(n,v){return new Promise(res=>{if(memOnly){mem[n].set(v.id,v);return res()}const r=st(n).put(v);r.onsuccess=r.onerror=()=>res()})}
function dbDel(n,id){return new Promise(res=>{if(memOnly){mem[n].delete(id);return res()}const r=st(n).delete(id);r.onsuccess=r.onerror=()=>res()})}
function dbClear(n){return new Promise(res=>{if(memOnly){mem[n].clear();return res()}const r=st(n).clear();r.onsuccess=r.onerror=()=>res()})}
function saveSet(){try{localStorage.setItem(LS_SET,JSON.stringify(state.set))}catch(e){}}
function loadSet(){try{Object.assign(state.set,JSON.parse(localStorage.getItem(LS_SET)||'{}'))}catch(e){}}

const hav=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dLa=r(b.lat-a.lat),dLo=r(b.lng-a.lng),
  h=Math.sin(dLa/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const bear=(a,b)=>{const r=x=>x*Math.PI/180,y=Math.sin(r(b.lng-a.lng))*Math.cos(r(b.lat)),
  x=Math.cos(r(a.lat))*Math.sin(r(b.lat))-Math.sin(r(a.lat))*Math.cos(r(b.lat))*Math.cos(r(b.lng-a.lng));
  return (Math.atan2(y,x)*180/Math.PI+360)%360};
const fmtD=m=>m<1000?Math.round(m)+' м':(m/1000).toFixed(m<10000?2:1)+' км';
const wind=d=>['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(d/45)%8];
const fmtDate=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'2-digit'});
function toast(msg,type='info',act){const box=$('#toasts');while(box.children.length>2)box.firstChild.remove();
  const t=document.createElement('div');t.className='toast '+type;
  t.innerHTML='<span class="grow">'+msg+'</span>'+(act?'<button class="act">'+esc(act.label)+'</button>':'')+'<button class="mini-x" aria-label="Закрыть"><svg class="ic" style="width:15px;height:15px"><use href="#i-x"/></svg></button>';
  const kill=()=>{t.remove()};const tm=setTimeout(kill,act?6500:3400);
  t.querySelector('.mini-x').onclick=()=>{clearTimeout(tm);kill()};
  if(act)t.querySelector('.act').onclick=()=>{clearTimeout(tm);kill();act.fn()};
  box.appendChild(t)}
function downscale(file,max){return new Promise((res,rej)=>{const img=new Image();const u=URL.createObjectURL(file);
  img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');
    c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.85))};
  img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};img.src=u})}
function download(name,text,mime){const b=new Blob([text],{type:mime});const u=URL.createObjectURL(b);
  const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const isDesk=()=>matchMedia('(min-width:920px)').matches;
const eraSeal=e=>e?'<span class="seal" style="border-color:'+(ERAS[e]||'#d9a13c')+';color:'+(ERAS[e]||'#d9a13c')+'">'+e+'</span>':'<span class="seal" style="border-color:var(--line-strong);color:var(--paper-dim)">—</span>';

let map,histPane,baseLayers,activeBase,markers,gpsMarker,gpsAcc,navLine,swipeEl;
const quads=new Map(),xyzs=new Map();
function initMap(){
  map=L.map('map',{zoomControl:false,doubleClickZoom:true}).setView(MINSK,8);
  map.createPane('hist');histPane=map.getPane('hist');histPane.style.zIndex=350;
  histPane.style.opacity=state.set.opacity;
  const hp=map.createPane('handles');hp.style.zIndex=650;
  baseLayers={
    osm:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:20,maxNativeZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}),
    sat:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:20,maxNativeZoom:19,attribution:'© Esri World Imagery'})};
  activeBase=baseLayers[state.set.base]||baseLayers.osm;activeBase.addTo(map);
  L.control.scale({metric:true,imperial:false,position:'topleft'}).addTo(map);
  markers=L.layerGroup().addTo(map);
  // Отрисовка защитных зон
PROTECTED_ZONES.forEach(z => {
  L.circle([z.lat, z.lng], {
    radius: z.radius_km * 1000,
    color: '#e8503a',
    weight: 2,
    fillOpacity: 0.15,
    interactive: false,
    className: 'protected-zone'
  }).addTo(map);
  
  // Метка центра зоны
  L.marker([z.lat, z.lng], {
    icon: L.divIcon({
      className: '',
      html: `<div class="pin" style="background:radial-gradient(circle at 35% 30%,#e8503a,#a52a1c 55%,rgba(0,0,0,.45))"><svg class="ic"><use href="#i-warn"/></svg></div>`,
      iconSize: [34, 42],
      iconAnchor: [17, 40]
    })
  }).bindTooltip(`${z.name} (${z.type})`, {direction:'top', offset:[0,-36]}).addTo(map);
});
  navLine=L.polyline([],{color:'#e8503a',weight:3,dashArray:'6 8',opacity:.9}).addTo(map);
  state.measure.group=L.layerGroup().addTo(map);
  map.on('move',onMapMove);map.on('moveend zoomend viewreset resize',onMapSettle);
  map.on('zoomstart',()=>{histPane.style.clipPath='none';if(swipeEl)swipeEl.style.display='none'});
  map.on('zoomend',()=>{$('#zoomIn').disabled=map.getZoom()>=map.getMaxZoom();$('#zoomOut').disabled=map.getZoom()<=map.getMinZoom()});
  map.on('dragstart',()=>{if(state.gps.follow){state.gps.follow=false;syncGpsBtn()}});
  map.on('click',e=>{if(state.fit)return;if(state.measure.on)addMeasure(e.latlng)});
  map.on('contextmenu',e=>{if(state.fit||state.addMode)return;openFindForm({lat:e.latlng.lat,lng:e.latlng.lng})});
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('#map'));
  buildInMapWidgets();
}
function onMapMove(){updatePaneBox();resetQuads()}
function onMapSettle(){updatePaneBox();resetQuads()}
function updatePaneBox(){const s=map.getSize(),tl=map.containerPointToLayerPoint([0,0]);
  L.DomUtil.setPosition(histPane,tl);histPane.style.width=s.x+'px';histPane.style.height=s.y+'px';applySwipe()}
function anyHistVisible(){return state.layers.some(l=>l.visible)}
function applySwipe(){const s=map.getSize();
  if(state.set.swipe&&anyHistVisible()){const x=Math.round(state.set.swipeX*s.x);
    histPane.style.clipPath='inset(0 '+(s.x-x)+'px 0 0)';swipeEl.style.display='block';swipeEl.style.left=x+'px';}
  else{histPane.style.clipPath='none';swipeEl.style.display='none'}}
function resetQuads(){quads.forEach(q=>q._reset())}

const Quad=L.Layer.extend({
  initialize(url,corners,o){this._url=url;this._c=corners.map(c=>L.latLng(c.lat??c[0],c.lng??c[1]));this._w=0;this._h=0;this._o=o||{}},
  onAdd(m){this._map=m;const img=this._img=L.DomUtil.create('img','rk-quad');img.draggable=false;
    img.onload=()=>{this._w=img.naturalWidth;this._h=img.naturalHeight;this._reset()};
    img.onerror=()=>{if(this._o.onErr)this._o.onErr()};
    img.src=this._url;m.getPane('hist').appendChild(img);
    m.on('move moveend zoomend viewreset resize',this._reset,this);this._reset()},
  onRemove(m){m.off('move moveend zoomend viewreset resize',this._reset,this);this._img.remove()},
  setCorners(c){this._c=c.map(x=>L.latLng(x.lat??x[0],x.lng??x[1]));this._reset()},
  getCorners(){return this._c},
  _reset(){const m=this._map;if(!m||!this._w)return;
    const org=m.containerPointToLayerPoint([0,0]);
    const p=this._c.map(ll=>m.latLngToLayerPoint(ll).subtract(org));
    const M=quadMatrix(this._w,this._h,p);
    this._img.style.width=this._w+'px';this._img.style.height=this._h+'px';
    this._img.style.transform=M}
});
function quadMatrix(w,h,p){
  const x0=p[0].x,y0=p[0].y,x1=p[1].x,y1=p[1].y,x2=p[2].x,y2=p[2].y,x3=p[3].x,y3=p[3].y;
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
  let g=0,hh=0;const den=dx1*dy2-dx2*dy1;
  if(Math.abs(den)>1e-9){g=(dx3*dy2-dx2*dy3)/den;hh=(dx1*dy3-dx3*dy1)/den}
  const a=x1-x0+g*x1,b=x3-x0+hh*x3,d=y1-y0+g*y1,e=y3-y0+hh*y3;
  return 'matrix3d('+[a/w,d/w,0,g/w,b/h,e/h,0,hh/h,0,0,1,0,x0,y0,0,1].map(v=>+v.toFixed(6)).join(',')+')'}

function showLayer(l){hideLayerVisual(l);
  if(l.kind==='image'){const q=new Quad(l.data,l.corners,{onErr:()=>toast('Скан слоя «'+esc(l.name)+'» не загрузился','danger')});
    quads.set(l.id,q);if(l.visible)q.addTo(map)}
  else{const t=L.tileLayer(l.url,{tms:!!l.tms,maxZoom:20,pane:'hist',attribution:l.attr?esc(l.attr):''});
    t.on('tileerror',()=>{state.layerErr[l.id]=(state.layerErr[l.id]||0)+1;
      if(state.layerErr[l.id]===4){toast('Слой «'+esc(l.name)+'»: тайлы не грузятся — проверь ссылку','warn');refreshTopIf('layers')}});
    xyzs.set(l.id,t);if(l.visible)t.addTo(map)}
  updatePaneBox()}
function hideLayerVisual(l){const q=quads.get(l.id);if(q){map.removeLayer(q);quads.delete(l.id)}
  const t=xyzs.get(l.id);if(t){map.removeLayer(t);xyzs.delete(l.id)}}
async function toggleLayer(l){l.visible=!l.visible;await dbPut('layers',l);
  if(l.visible)showLayer(l);else hideLayerVisual(l);
  syncChrome();refreshTopIf('layers')}
async function deleteLayer(l){const i=state.layers.indexOf(l);state.layers.splice(i,1);hideLayerVisual(l);await dbDel('layers',l.id);
  syncChrome();refreshTopIf('layers');
  toast('Слой «'+esc(l.name)+'» удалён','warn',{label:'Вернуть',fn:async()=>{state.layers.splice(i,0,l);await dbPut('layers',l);showLayer(l);syncChrome();refreshTopIf('layers')}})}
function restoreLayers(){state.layers.forEach(showLayer)}

function defaultCorners(){const b=map.getBounds().pad(-0.18);
  return [b.getNorthWest(),b.getNorthEast(),b.getSouthEast(),b.getSouthWest()]}
function startFit(dataUrl,opts={}){cancelFit(true);
  const corners=opts.corners?opts.corners.map(c=>L.latLng(c[0],c[1])):defaultCorners();
  const q=new Quad(dataUrl,corners).addTo(map);
  const handles=corners.map((c,i)=>L.marker(c,{draggable:true,pane:'handles',zIndexOffset:1000,
    icon:L.divIcon({className:'',html:'<div class="corner">'+(i+1)+'</div>',iconSize:[30,30],iconAnchor:[15,15]})}).addTo(map));
  state.fit={q,handles,dataUrl,name:opts.name||'Старинная карта',era:opts.era||'XIX',layerId:opts.layerId||null};
  handles.forEach((h,i)=>{let raf=null;h.on('drag',()=>{state.fit.q.getCorners()[i]=h.getLatLng();
    if(!raf)raf=requestAnimationFrame(()=>{raf=null;state.fit&&state.fit.q._reset()})})});
  $('#fitBar').classList.add('on');$('#fitHint').classList.add('on');
  closeSheets();toast('Тяни углы ①②③④ к тем же местам на современной карте','info')}
function cancelFit(silent){if(!state.fit)return;map.removeLayer(state.fit.q);
  state.fit.handles.forEach(h=>map.removeLayer(h));state.fit=null;
  $('#fitBar').classList.remove('on');$('#fitHint').classList.remove('on');
  if(!silent)toast('Привязка отменена','info')}
function fitRotate(dir){if(!state.fit)return;let c=state.fit.q.getCorners().slice();
  c=dir>0?[c[3],c[0],c[1],c[2]]:[c[1],c[2],c[3],c[0]];
  state.fit.q.setCorners(c);state.fit.handles.forEach((h,i)=>h.setLatLng(c[i]))}
function fitToScreen(){if(!state.fit)return;const c=defaultCorners();
  state.fit.q.setCorners(c);state.fit.handles.forEach((h,i)=>h.setLatLng(c[i]))}
function fitSave(){if(!state.fit)return;openSheet('layerSave')}
async function commitLayerSave(name,era){const f=state.fit;if(!f)return;
  const corners=f.q.getCorners().map(c=>[c.lat,c.lng]);
  let l=f.layerId?state.layers.find(x=>x.id===f.layerId):null;
  if(l){Object.assign(l,{name,era,corners,data:f.dataUrl})}
  else{l={id:uid(),kind:'image',name,era,data:f.dataUrl,corners,visible:true,added:Date.now()};state.layers.push(l)}
  await dbPut('layers',l);cancelFit(true);showLayer(l);syncChrome();
  toast('Слой «'+esc(name)+'» сохранён','success');openSheet('layers')}

function findIcon(f,isNew){const c=CATS[f.cat]||CATS.note;
  return L.divIcon({className:'',iconSize:[34,42],iconAnchor:[17,40],
    html:'<div class="pin'+(isNew?' pin-new':'')+'" style="background:radial-gradient(circle at 35% 30%,'+c.hex+','+c.hex+' 55%,rgba(0,0,0,.45))"><svg class="ic"><use href="#'+c.i+'"/></svg></div>'})}
function rebuildMarkers(){markers.clearLayers();
  state.finds.forEach(f=>{const m=L.marker([f.lat,f.lng],{icon:findIcon(f,f.id===state.lastAdded)});
    m.bindTooltip(esc(f.name),{direction:'top',offset:[0,-36]});
    m.on('click',()=>openSheet('detail',{id:f.id}));markers.addLayer(m)});
  state.lastAdded=null;$('#findsCount').textContent=state.finds.length}
function filteredFinds(){let a=state.finds.slice();const q=state.filter.q.trim().toLowerCase();
  if(q)a=a.filter(f=>(f.name+' '+(f.note||'')).toLowerCase().includes(q));
  if(state.filter.cat!=='all')a=a.filter(f=>f.cat===state.filter.cat);
  const s=state.filter.sort;
  if(s==='new')a.sort((x,y)=>y.created-x.created);
  else if(s==='old')a.sort((x,y)=>x.created-y.created);
  else if(s==='name')a.sort((x,y)=>x.name.localeCompare(y.name,'ru'));
  else if(s==='dist'){if(state.gps.pos)a.sort((x,y)=>hav(state.gps.pos,x)-hav(state.gps.pos,y));else a.sort((x,y)=>y.created-x.created)}
  return a}
async function saveFind(f){const i=state.finds.findIndex(x=>x.id===f.id);
  if(i>=0)state.finds[i]=f;else state.finds.push(f);
  await dbPut('finds',f);state.lastAdded=f.id;rebuildMarkers();refreshTopIf('finds');
  if(!map.getBounds().contains([f.lat,f.lng]))map.panTo([f.lat,f.lng]);
  toast('Точка «'+esc(f.name)+'» сохранена','success')}
async function deleteFind(f){const i=state.finds.findIndex(x=>x.id===f.id);if(i<0)return;
  state.finds.splice(i,1);await dbDel('finds',f.id);rebuildMarkers();
  if(state.nav&&state.nav.id===f.id)stopNav();
  popSheet();refreshTopIf('finds');
  toast('Точка удалена','warn',{label:'Вернуть',fn:async()=>{state.finds.splice(i,0,f);await dbPut('finds',f);rebuildMarkers();refreshTopIf('finds')}})}
async function clearDemo(){const demo=state.finds.filter(f=>f.demo);if(!demo.length)return;
  state.finds=state.finds.filter(f=>!f.demo);for(const f of demo)await dbDel('finds',f.id);
  rebuildMarkers();refreshTopIf('finds');refreshTopIf('settings');
  toast('Примеры убраны','info',{label:'Вернуть',fn:async()=>{for(const f of demo){state.finds.push(f);await dbPut('finds',f)}rebuildMarkers();refreshTopIf('finds')}})}
function seedFinds(){const d=Date.now(),D=864e5;return [
  {id:uid(),name:'Монеты у костёла, россыпь',cat:'coins',era:'XIX',status:'ok',depth:12,lat:53.9667,lng:27.0500,note:'Пример записи: три полушки у старой дороги на трёхвёрстке Шуберта. Поле за костёлом, сигнал уверенный.',photo:null,created:d-2*D,demo:true},
  {id:uid(),name:'Урочище «Старый город»',cat:'place',era:'XVIII',status:'new',depth:null,lat:54.0000,lng:27.2833,note:'Пример: на карте Шуберта здесь мельница и переправа. Проверить брод по старому руслу Свислочи.',photo:null,created:d-5*D,demo:true},
  {id:uid(),name:'Фундамент корчмы у тракта',cat:'place',era:'XVIII',status:'new',depth:null,lat:54.2000,lng:27.8500,note:'Пример: на 10-вёрстке Стрельбицкого корчма на почтовом тракте. На местности — бугор и камень.',photo:null,created:d-9*D,demo:true},
  {id:uid(),name:'Межевой камень с гербом',cat:'heritage',era:'XIX',status:'museum',depth:null,lat:53.2222,lng:26.6772,note:'Пример предупреждения: предмет наследия. Не перемещать и не копать — сфотографировать и сообщить в музей.',photo:null,created:d-12*D,demo:true},
  {id:uid(),name:'Переправа через Березину, 1812',cat:'heritage',era:'XIX',status:'museum',depth:null,lat:54.3300,lng:28.6500,note:'Пример: район Студянки — охраняемая историческая зона. Только наблюдение и фото.',photo:null,created:d-15*D,demo:true},
  {id:uid(),name:'Копейки СССР, россыпь у платформы',cat:'coins',era:'XX',status:'ok',depth:8,lat:54.0250,lng:28.2100,note:'Пример: 1924–1930 гг., поле у старой платформы. Потерянное при базарной торговле.',photo:null,created:d-20*D,demo:true}]}

function syncGpsBtn(){$('#gpsBtn').setAttribute('aria-pressed',state.gps.follow?'true':'false')}
function gpsChip(){$('#gpsChip').innerHTML=state.gps.pos
  ?'<span class="dot" style="background:var(--patina);box-shadow:0 0 7px var(--patina)"></span>±'+Math.round(state.gps.pos.acc)+' м'
  :'<span class="dot" style="background:var(--paper-dim)"></span>GPS '+(state.gps.watch?'ждёт…':'выкл')}
function startWatch(){if(state.gps.watch!==null)return;
  if(!('geolocation'in navigator)){toast('Геолокация не поддерживается','danger');return}
  if(!isSecureContext){toast('GPS работает только по https — открой приложение через GitHub Pages','warn');return}
  state.gps.watch=navigator.geolocation.watchPosition(onPos,e=>{toast('GPS: '+esc(e.message),'warn')},{enableHighAccuracy:true,timeout:20000,maximumAge:2000});
  gpsChip();toast('Ищем спутники… выйди на открытое место','info')}
function stopWatch(){if(state.gps.watch!==null)navigator.geolocation.clearWatch(state.gps.watch);
  state.gps.watch=null;state.gps.pos=null;state.gps.follow=false;
  if(gpsMarker){map.removeLayer(gpsMarker);gpsMarker=null}if(gpsAcc){map.removeLayer(gpsAcc);gpsAcc=null}
  stopNav();syncGpsBtn();gpsChip()}
function onPos(p){const ll={lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy||30};
  state.gps.pos=ll;
  if(!gpsMarker){gpsMarker=L.marker(ll,{interactive:false,icon:L.divIcon({className:'',iconSize:[22,22],iconAnchor:[11,11],
      html:'<div class="gps-wrap"><div class="gps-head" id="gpsHead"></div><div class="gps-dot"></div></div>'})}).addTo(map)}
  else gpsMarker.setLatLng(ll);
  if(state.set.acc){if(!gpsAcc)gpsAcc=L.circle(ll,{radius:ll.acc,color:'#3fbf8f',weight:1,fillOpacity:.08,interactive:false}).addTo(map);
    else{gpsAcc.setLatLng(ll);gpsAcc.setRadius(ll.acc)}}
  else if(gpsAcc){map.removeLayer(gpsAcc);gpsAcc=null}
  if(state.gps.follow)map.panTo(ll,{animate:true,duration:.5});
  if(state.nav)updateNav();
  if(state.pendingFormGps){const la=$('#fLat'),lo=$('#fLng');if(la&&lo){la.value=ll.lat.toFixed(6);lo.value=ll.lng.toFixed(6);state.pendingFormGps=false;toast('Координаты по GPS подставлены','success')}}
  gpsChip();
  if(state.filter.sort==='dist'&&topId()==='finds'){const el=$('#findList');if(el)el.innerHTML=findListHtml()}}
function headingHandler(e){let h=null;
  if(typeof e.webkitCompassHeading==='number')h=e.webkitCompassHeading;
  else if(e.absolute&&typeof e.alpha==='number')h=360-e.alpha;
  if(h!==null){state.gps.heading=h;const el=$('#gpsHead');if(el)el.style.transform='rotate('+h+'deg)';
    if(state.nav)updateNav()}}
function startNav(f){state.nav=f;startWatch();closeSheets();updateNav();$('#navPill').classList.add('on');
  toast('Ведём к «'+esc(f.name)+'». Стрелка показывает направление.','info')}
function stopNav(){state.nav=null;navLine.setLatLngs([]);$('#navPill').classList.remove('on')}
function updateNav(){if(!state.nav)return;$('#navName').textContent=state.nav.name;
  if(!state.gps.pos){$('#navDist').textContent='ждём GPS…';return}
  const d=hav(state.gps.pos,state.nav),b=bear(state.gps.pos,state.nav);
  $('#navDist').textContent=fmtD(d)+' · '+wind(b);
  const rot=state.gps.heading!==null?b-state.gps.heading:b;
  $('#navNeedle').style.transform='rotate('+rot+'deg)';
  navLine.setLatLngs([state.gps.pos,state.nav]);
  if(d<15){toast('Ты на месте — осмотрись вокруг','success');stopNav()}}
function onGpsTap(){if(state.gps.watch===null){startWatch();if(state.gps.pos)map.setView(state.gps.pos,Math.max(map.getZoom(),15));
    else{const t=setInterval(()=>{if(state.gps.pos){clearInterval(t);map.setView(state.gps.pos,Math.max(map.getZoom(),15))}if(state.gps.watch===null)clearInterval(t)},500)}}
  else{state.gps.follow=!state.gps.follow;if(state.gps.follow&&state.gps.pos)map.panTo(state.gps.pos);syncGpsBtn();
    toast(state.gps.follow?'Слежение включено — карта следует за тобой':'Слежение выключено','info')}}

function setMeasure(on){state.measure.on=on;$('#measureBtn').setAttribute('aria-pressed',on?'true':'false');
  $('#measureChip').classList.toggle('on',on);
  if(!on){state.measure.pts=[];state.measure.group.clearLayers()}else renderMeasure();
  if(on)toast('Тапай по карте — измеряю расстояние по точкам','info')}
function addMeasure(ll){state.measure.pts.push(ll);renderMeasure()}
function renderMeasure(){const g=state.measure.group;g.clearLayers();const pts=state.measure.pts;
  pts.forEach(p=>g.addLayer(L.marker(p,{interactive:false,icon:L.divIcon({className:'',html:'<div class="mvertex"></div>',iconSize:[12,12],iconAnchor:[6,6]})})));
  if(pts.length>1)g.addLayer(L.polyline(pts,{color:'#3fbf8f',weight:3,dashArray:'2 7'}));
  let t=0;for(let i=1;i<pts.length;i++)t+=hav(pts[i-1],pts[i]);
  $('#measureTotal').textContent=pts.length<2?'тапни ещё точку':fmtD(t)}

function setAddMode(on){state.addMode=on;$('#crosshair').classList.toggle('on',on);
  $('#addConfirm').classList.toggle('on',on);$('#dock').style.display=on?'none':''}
function openFindForm(opts){setAddMode(false);openSheet('form',opts)}

function buildInMapWidgets(){const m=$('#map');
  m.insertAdjacentHTML('beforeend',
   '<div id="navPill" class="float"><svg id="navNeedle" class="ic"><use href="#i-needle"/></svg><span id="navDist"></span><span id="navName"></span><button class="mini-x" id="navClose" aria-label="Стоп"><svg class="ic" style="width:15px;height:15px"><use href="#i-x"/></svg></button></div>'+
   '<div id="measureChip" class="float"><svg class="ic" style="width:18px;height:18px"><use href="#i-ruler"/></svg><span id="measureTotal"></span><button class="mini-x" id="measureReset" aria-label="Сброс"><svg class="ic" style="width:15px;height:15px"><use href="#i-rotl"/></svg></button><button class="mini-x" id="measureClose" aria-label="Выйти"><svg class="ic" style="width:15px;height:15px"><use href="#i-x"/></svg></button></div>'+
   '<div id="fitBar" class="float"><button class="icon-btn" id="fitRotL" style="width:40px;height:40px" aria-label="Повернуть влево"><svg class="ic"><use href="#i-rotl"/></svg></button><button class="icon-btn" id="fitRotR" style="width:40px;height:40px" aria-label="Повернуть вправо"><svg class="ic"><use href="#i-rotr"/></svg></button><button class="btn btn-sm" id="fitScreen">По экрану</button><button class="btn btn-sm btn-primary" id="fitSave"><svg class="ic" style="width:17px;height:17px"><use href="#i-check"/></svg>Сохранить</button><button class="icon-btn" id="fitCancel" style="width:40px;height:40px" aria-label="Отмена"><svg class="ic"><use href="#i-x"/></svg></button></div>'+
   '<div id="fitHint">Тяни углы ①②③④ к тем же местам на современной карте</div>'+
   '<div id="crosshair"><svg class="ic"><use href="#i-target"/></svg></div>'+
   '<div id="swipeHandle"><div class="grip"><svg class="ic" style="width:18px;height:18px"><use href="#i-swipe"/></svg></div></div>');
  swipeEl=$('#swipeHandle');
  ['navPill','measureChip','fitBar','swipeHandle'].forEach(id=>L.DomEvent.disableClickPropagation($('#'+id)));
  $('#navClose').onclick=stopNav;
  $('#measureClose').onclick=()=>setMeasure(false);
  $('#measureReset').onclick=()=>{state.measure.pts=[];renderMeasure()};
  $('#fitRotL').onclick=()=>fitRotate(-1);$('#fitRotR').onclick=()=>fitRotate(1);
  $('#fitScreen').onclick=fitToScreen;$('#fitSave').onclick=fitSave;$('#fitCancel').onclick=()=>cancelFit();
  swipeEl.addEventListener('pointerdown',e=>{e.preventDefault();swipeEl.setPointerCapture(e.pointerId);
    const move=ev=>{const r=map.getSize().x,x=Math.min(r-8,Math.max(8,ev.clientX-$('#map').getBoundingClientRect().left));
      state.set.swipeX=x/r;applySwipe()};
    const up=()=>{swipeEl.removeEventListener('pointermove',move);swipeEl.removeEventListener('pointerup',up);saveSet()};
    swipeEl.addEventListener('pointermove',move);swipeEl.addEventListener('pointerup',up)});
  applySwipe()}

const SHEETS={};
function topId(){return state.stack.length?state.stack[state.stack.length-1].id:null}
function openSheet(id,data){state.stack.push({id,data:data||{}});renderSheet()}
function popSheet(){state.stack.pop();if(state.stack.length)renderSheet();else closeSheets()}
function closeSheets(keep){state.stack=[];$('#sheet').classList.remove('on');$('#sheetBackdrop').classList.remove('on');
  if(isDesk()&&!keep)openSheet('layers')}
function refreshTopIf(id){if(topId()===id)renderSheet()}
function renderSheet(){const t=state.stack[state.stack.length-1];if(!t)return;
  const r=SHEETS[t.id](t.data);$('#sheetTitle').textContent=r.title;
  $('#sheetBack').classList.toggle('on',state.stack.length>1);
  $('#sheetBody').innerHTML=r.html;$('#sheet').classList.add('on');
  $('#sheetBackdrop').classList.toggle('on',!isDesk());
  if(r.mount)r.mount($('#sheetBody'));$('#sheetBody').scrollTop=0}
function findListHtml(){const a=filteredFinds();
  if(!a.length)return '<div class="empty"><svg class="rose"><use href="#i-rose"/></svg><p>Ничего не найдено.<br>Добавь точку кнопкой «＋ Точка» или долгим нажатием на карту.</p></div>';
  return a.map(f=>{const c=CATS[f.cat]||CATS.note,st=STATUS[f.status]||STATUS.new;
    const dist=state.gps.pos?' · '+fmtD(hav(state.gps.pos,f)):'';
    return '<div class="fitem" data-id="'+f.id+'"><span class="fic" style="background:radial-gradient(circle at 35% 30%,'+c.hex+','+c.hex+' 60%,rgba(0,0,0,.4))"><svg class="ic"><use href="#'+c.i+'"/></svg></span><span class="grow"><b>'+esc(f.name)+'</b><small>'+c.n+(f.era?' · '+f.era:'')+' · '+fmtDate(f.created)+dist+'</small></span>'+(f.demo?'<span class="badge demo">пример</span>':'')+'<span class="dot" style="background:'+st.hex+'" title="'+st.n+'"></span><button class="mini-x nav-go" data-id="'+f.id+'" aria-label="Вести"><svg class="ic" style="width:16px;height:16px;color:var(--cinnabar)"><use href="#i-needle"/></svg></button></div>'}).join('')}
/* RK_APP1A_END */
