'use strict';
(function(){
  var box=null;
  function ensure(){
    if(box)return box;
    box=document.getElementById('rk-diag');
    if(!box){box=document.createElement('div');box.id='rk-diag';
      box.style.cssText='position:fixed;z-index:9999;left:8px;right:8px;bottom:8px;max-height:62vh;overflow:auto;background:#0d1a12;border:2px solid #3fbf8f;border-radius:14px;padding:12px;color:#d9ffef;font:12px/1.45 monospace;white-space:pre-wrap;box-shadow:0 10px 30px rgba(0,0,0,.7)';
      document.body.appendChild(box);}
    return box;
  }
  function line(t){var b=ensure();b.textContent+=(b.textContent?'\n':'')+t;}
  function showErr(msg,src,lno){var b=ensure();b.style.borderColor='#e8503a';b.style.background='#3a0d08';b.style.color='#ffd9d2';line('ОШИБКА: '+msg+'  [файл:'+(src||'?')+' строка:'+(lno||'?')+']');}
  window.addEventListener('error',function(e){try{showErr(e.message||'?',e.filename,e.lineno);}catch(_){}},true);
  window.addEventListener('unhandledrejection',function(e){try{var r=e.reason;showErr('async: '+((r&&(r.message||r))||'?'),'?','?');}catch(_){}});
  function inspect(){
    try{
      line('=== ДАТЧИК ===');
      var sc=document.querySelectorAll('script[src]');
      line('Скриптов в DOM: '+sc.length);
      for(var i=0;i<sc.length;i++){line('  '+(i+1)+') '+sc[i].getAttribute('src'));}
      line('CATS='+typeof CATS+' hav='+typeof hav+' initMap='+typeof initMap+' SHEETS='+typeof SHEETS);
      line('=== конец ===');
      line('(сфотографируй весь этот блок и пришли ассистенту)');
    }catch(err){line('сбой датчика: '+err.message);}
  }
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',inspect);}else{setTimeout(inspect,0);}
})();
/* RK_DIAG_END */
