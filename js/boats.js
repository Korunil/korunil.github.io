/* Small boats on every page. The white space is water and the content is land:
   each boat wanders at random, looks ahead, and steers around text, pictures, other boats
   and the pointer. Boats that leave the side of the page are replaced by new arrivals.
   Only boats near the visible part of the page move. They stop on Pause and stay still
   for visitors who ask for reduced motion. */
(function(){
  var NS='http://www.w3.org/2000/svg',sea=document.createElementNS(NS,'svg'),main=document.getElementById('main');
  if(!main)return;
  sea.setAttribute('class','boats');sea.setAttribute('aria-hidden','true');document.body.prepend(sea);
  var land=[],boats=[],W=0,H=0,top=0,room=22,mouse=null,frame=0,last=0,
      btn=document.getElementById('boats-hold'),still=matchMedia('(prefers-reduced-motion:reduce)'),paused=still.matches;
  try{if(localStorage.getItem('boats')==='off')paused=true;}catch(e){}

  function el(n,at,to){var e=document.createElementNS(NS,n);for(var k in at)e.setAttribute(k,at[k]);to.appendChild(e);return e;}
  function draw(l,fishing){ // a small boat seen from above
    var h=l/2,w=l*.2,g=el('g',{},sea);
    if(fishing){ // rounded stern, wheelhouse forward, open deck behind
      el('path',{d:'M'+h+' 0C'+h*.75+' '+-w*.9+' '+h*.35+' '+-w*1.05+' 0 '+-w*1.05+'H'+-h*.6+'Q'+-h+' '+-w+' '+-h+' 0Q'+-h+' '+w+' '+-h*.6+' '+w*1.05+'H0C'+h*.35+' '+w*1.05+' '+h*.75+' '+w*.9+' '+h+' 0Z',fill:'currentColor'},g);
      el('rect',{x:h*.02,y:-w*.55,width:h*.36,height:w*1.1,rx:1.2,fill:'var(--paper)'},g);
      el('rect',{x:-h*.74,y:-w*.6,width:h*.58,height:w*1.2,rx:w*.4,fill:'none',stroke:'var(--paper)','stroke-width':1.1,opacity:.8},g);
    }else{ // motor boat: square stern, windscreen and open cockpit
      el('path',{d:'M'+h+' 0C'+h*.7+' '+-w*.8+' '+h*.2+' '+-w+' '+-h*.2+' '+-w+'H'+-h+'V'+w+'H'+-h*.2+'C'+h*.2+' '+w+' '+h*.7+' '+w*.8+' '+h+' 0Z',fill:'currentColor'},g);
      el('path',{d:'M'+h*.22+' 0Q'+h*.18+' '+-w*.62+' '+-h*.02+' '+-w*.62+'V'+w*.62+'Q'+h*.18+' '+w*.62+' '+h*.22+' 0Z',fill:'var(--paper)'},g);
      el('rect',{x:-h*.78,y:-w*.55,width:h*.56,height:w*1.1,rx:1,fill:'var(--paper)',opacity:.75},g);
    }
    return g;
  }
  function chart(){ // measure the land
    sea.style.height='0';
    var r=document.body.getBoundingClientRect(),sy=r.top,nodes=document.body.querySelectorAll('header *,main *,footer *'),range=document.createRange();
    W=document.documentElement.clientWidth;H=Math.round(r.height);land=[];top=0;room=W<700?16:23;
    function add(b){if(b.width>1&&b.height>1)land.push([b.left-room,b.top-sy-room,b.right+room,b.bottom-sy+room]);}
    nodes.forEach(function(n){
      if(n.id==='sea'){top=n.getBoundingClientRect().bottom-sy;return;} // the home page keeps its big ships at the top
      if(n.closest('#sea'))return;
      if(/^(IMG|VIDEO|PRE)$/.test(n.tagName)||n.className==='dots'||n.className==='bars'||n.parentNode.className==='work'){add(n.getBoundingClientRect());return;}
      for(var c=n.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&c.data.trim()){range.selectNodeContents(n);add(range.getBoundingClientRect());return;}
    });
    if(top)top+=room;
    sea.style.height=H+'px';
  }
  function blocked(x,y,me){
    if(y<top+4||y>H-6)return true;
    for(var i=0;i<land.length;i++){var b=land[i];if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;}
    if(mouse&&Math.hypot(x-mouse[0],y-mouse[1])<60)return true;
    if(me)for(i=0;i<boats.length;i++){var o=boats[i];if(o!==me&&Math.hypot(x-o.x,y-o.y)<30)return true;}
    return false;
  }
  function clear(x,y,a,me){for(var d=8;d<=120;d+=8)if(blocked(x+Math.cos(a)*d,y+Math.sin(a)*d,me))return d-8;return 120;}
  function best(b){
    var top=-1e9,pick=b.a;
    for(var k=-8;k<=8;k++){var off=k*.39,a=b.a+off,s=clear(b.x,b.y,a,b)-14*Math.abs(off)+22*Math.cos(a-b.want);if(s>top){top=s;pick=a;}}
    return pick;
  }
  function launch(b,edge){ // find open water, anywhere or at the side of the page near the reader
    for(var n=0;n<120;n++){
      var right=Math.random()<.5,x=edge?(right?W+14:-14):Math.random()*W,
          y=edge?scrollY+(Math.random()*1.6-.3)*innerHeight:top+Math.random()*(H-top),a=edge?(right?Math.PI:0):Math.random()*6.283;
      if(blocked(x,y,b)||clear(x,y,a,b)<56)continue;
      b.x=x;b.y=y;b.a=b.goal=b.want=a;show(b);return true;
    }
    b.x=-99;b.y=-99;show(b);return false;
  }
  function show(b){b.el.setAttribute('transform','translate('+b.x.toFixed(1)+' '+b.y.toFixed(1)+') rotate('+(b.a*57.2958).toFixed(1)+')');}
  function fleet(){
    chart();
    var n=Math.max(3,Math.min(34,Math.round(W*(H-top)/(W<700?120000:190000))));
    while(boats.length>n)sea.removeChild(boats.pop().el);
    boats.forEach(function(b){if(blocked(b.x,b.y,b))launch(b);});
    while(boats.length<n){var b={v:11+Math.random()*9,n:Math.floor(Math.random()*8),x:-99,y:-99};b.el=draw((W<700?20:27)+Math.random()*7,boats.length%3===1);boats.push(b);launch(b);}
  }
  function tick(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;
    var y0=scrollY-150,y1=scrollY+innerHeight+150;
    boats.forEach(function(b){
      if(b.x<-90){if(Math.random()<dt*.5)launch(b,true);return;}
      if(b.y<y0||b.y>y1)return;
      b.want+=(Math.random()-.5)*2.4*dt*3;
      if(++b.n%8===0)b.goal=best(b);
      var d=Math.atan2(Math.sin(b.goal-b.a),Math.cos(b.goal-b.a));
      b.a+=Math.max(-1.1*dt,Math.min(1.1*dt,d));
      var pace=b.v*(1-.45*Math.min(1,Math.abs(d))),x=b.x+Math.cos(b.a)*pace*dt,y=b.y+Math.sin(b.a)*pace*dt;
      if(!blocked(x,y)){b.x=x;b.y=y;}else b.want=b.goal; // never sail onto the text: turn on the spot instead
      if(b.x<-18||b.x>W+18){if(!launch(b,true))return;}
      show(b);
    });
    frame=requestAnimationFrame(tick);
  }
  function go(){
    cancelAnimationFrame(frame);
    if(!paused&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}
    if(btn)btn.textContent=paused?'Set the boats sailing':'Pause the boats';
  }
  function hold(v){paused=v;go();}
  if(btn){btn.hidden=false;btn.addEventListener('click',function(){hold(!paused);try{localStorage.setItem('boats',paused?'off':'on');}catch(e){}});}
  addEventListener('hold',function(e){hold(e.detail);}); // the home page has one button for everything
  document.addEventListener('visibilitychange',go);
  still.addEventListener('change',function(){hold(still.matches);});
  addEventListener('pointermove',function(e){mouse=e.pointerType==='mouse'?[e.pageX,e.pageY]:null;},{passive:true});
  document.documentElement.addEventListener('pointerleave',function(){mouse=null;});
  var wait;function again(){clearTimeout(wait);wait=setTimeout(fleet,150);}
  function start(){fleet();go();if('ResizeObserver' in window)new ResizeObserver(again).observe(main);addEventListener('resize',again);}
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(start);
})();
