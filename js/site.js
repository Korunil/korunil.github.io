// Day and night display, remembered on this device only.
(function(){
  var r=document.documentElement,b=document.querySelector('.mode');
  if(!b)return;
  function label(){b.textContent=r.dataset.mode==='night'?'Day display':'Night display';}
  label();
  b.addEventListener('click',function(){
    r.dataset.mode=r.dataset.mode==='night'?'day':'night';
    try{localStorage.setItem('mode',r.dataset.mode);}catch(e){}
    label();
  });
})();
