// Light and dark display. Follows the device until the visitor chooses, then remembers the choice.
(function(){
  var root=document.documentElement,b=document.getElementById('theme'),sys=matchMedia('(prefers-color-scheme:dark)');
  if(!b)return;
  function label(){var t='Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode';b.setAttribute('aria-label',t);b.title=t;}
  b.hidden=false;label();
  b.addEventListener('click',function(){root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('theme',root.dataset.theme);}catch(e){}label();});
  sys.addEventListener('change',function(e){try{if(localStorage.getItem('theme'))return;}catch(x){}root.dataset.theme=e.matches?'dark':'light';label();});
})();
