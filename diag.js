(function(){
  function show(msg,src,line){
    var d=document.getElementById('rk-diag');
    if(!d){d=document.createElement('div');d.id='rk-diag';
      d.style.cssText='position:fixed;z-index:9999;left:8px;right:8px;bottom:8px;background:#3a0d08;border:2px solid #e8503a;border-radius:14px;padding:14px;color:#ffd9d2;font:14px/1.5 monospace;white-space:pre-wrap;box-shadow:0 10px 30px rgba(0,0,0,.7)';
      document.body.appendChild(d);}
    d.textContent='ОШИБКА ЗАГРУЗКИ КОДА\n\n'+msg+'\n\nфайл: '+(src||'?')+'\nстрока: '+(line||'?')+'\n\n(сфотографируй это и отправь ассистенту)';
  }
  window.addEventListener('error',function(e){
    show(e.message||'неизвестная ошибка',e.filename,e.lineno);
  },true);
  window.addEventListener('unhandledrejection',function(e){
    var r=e.reason;show('async-ошибка: '+((r&&(r.message||r))||'неизвестно'),'?','?');
  });
})();
