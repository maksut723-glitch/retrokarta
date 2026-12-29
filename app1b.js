'use strict';
/* ============ РетроКарта — экраны B1 (Меню + Точки) ============ */
SHEETS.menu=()=>({title:'Меню',html:
  '<button class="menu-item" data-nav="catalog"><svg class="ic"><use href="#i-book"/></svg>Каталог старинных карт<small>Шуберт · Стрельбицкий · 1613</small></button>'+
  '<button class="menu-item" data-nav="layers"><svg class="ic"><use href="#i-layers"/></svg>Слои и привязка</button>'+
  '<button class="menu-item" data-nav="finds"><svg class="ic"><use href="#i-target"/></svg>Мои точки<small>'+state.finds.length+'</small></button>'+
  '<button class="menu-item" data-nav="offline"><svg class="ic"><use href="#i-cloud"/></svg>Офлайн-карты<small>скачать район</small></button>'+
  '<button class="menu-item" data-nav="data"><svg class="ic"><use href="#i-download"/></svg>Экспорт и импорт</button>'+
  '<button class="menu-item" data-nav="settings"><svg class="ic"><use href="#i-gear"/></svg>Настройки</button>'+
  '<button class="menu-item" data-nav="help"><svg class="ic"><use href="#i-info"/></svg>Справка и закон</button>'+
  '<button class="menu-item" id="miInstall"><svg class="ic"><use href="#i-plus"/></svg>Установить на телефон<small>'+(state.installEvt?'готово':'через меню Chrome')+'</small></button>'+
  '<p style="font-size:11.5px;color:var(--paper-dim);margin-top:14px;text-align:center">РетроКарта 0.1 «Минская область» · данные хранятся на телефоне</p>',
  mount(el){el.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>openSheet(b.dataset.nav));
    $('#miInstall').onclick=async()=>{if(state.installEvt){state.installEvt.prompt();state.installEvt=null}
      else toast('Chrome: меню ⋮ → «Добавить на главный экран» / «Установить приложение»','info')}}});

function isInProtectedZone(lat, lng){
  for(const z of PROTECTED_ZONES){
    const d = hav({lat,lng}, {lat:z.lat, lng:z.lng});
    if(d <= z.radius_km * 1000) return z; // вернули зону, если точка внутри
  }
  return null;
}

SHEETS.finds=()=>({title:'Мои точки · '+state.finds.length,html:
  '<div class="row"><input id="findSearch" placeholder="Поиск по названию и заметке…" value="'+esc(state.filter.q)+'"><svg class="ic" style="color:var(--brass)"><use href="#i-search"/></svg></div>'+
  '<div class="chips" id="catChips"><button data-c="all" class="'+(state.filter.cat==='all'?'sel':'')+'">Все</button>'+
  Object.entries(CATS).map(([k,v])=>'<button data-c="'+k+'" class="'+(state.filter.cat===k?'sel':'')+'">'+v.n+'</button>').join('')+'</div>'+
  '<div class="row" style="margin-bottom:10px"><select id="sortSel"><option value="new">Сначала новые</option><option value="old">Сначала старые</option><option value="name">По имени</option><option value="dist">По расстоянию'+(state.gps.pos?'':' (нужен GPS)')+'</option></select></div>'+
  '<div id="findList">'+findListHtml()+'</div>'+
  (state.finds.some(f=>f.demo)?'<button class="btn btn-ghost btn-sm block" id="demoClear" style="margin-top:6px">Убрать примеры</button>':''),
  mount(el){const s=$('#findSearch');s.oninput=()=>{state.filter.q=s.value;$('#findList').innerHTML=findListHtml();bindList()};
    $('#sortSel').value=state.filter.sort;$('#sortSel').onchange=e=>{state.filter.sort=e.target.value;$('#findList').innerHTML=findListHtml();bindList()};
    $('#catChips').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.filter.cat=b.dataset.c;renderSheet()});
    const dc=$('#demoClear');if(dc)dc.onclick=clearDemo;bindList();
    function bindList(){$('#findList').querySelectorAll('.fitem').forEach(it=>{it.onclick=e=>{if(e.target.closest('.nav-go'))return;openSheet('detail',{id:it.dataset.id})}});
      $('#findList').querySelectorAll('.nav-go').forEach(b=>b.onclick=e=>{e.stopPropagation();const f=state.finds.find(x=>x.id===b.dataset.id);if(f)startNav(f)})}}});
/* RK_APP1B_END */
