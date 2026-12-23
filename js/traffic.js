/* Synthetic ships sailing seventy synthetic tracks, and one route you can move.
   Each point on your track is compared with its five nearest neighbours in the traffic,
   by position and by heading. Points beyond the 99.5th percentile of normal traffic turn magenta.
   The dark ship sails your route, joined by thin lines to the five ships nearest to it.
   It turns magenta where its route is flagged. Motion stops off screen, on Pause, and for
   visitors who ask for reduced motion.
   This sketches the idea behind NAVISIGHT; it is not the NAVISIGHT model. */
(function(){
  var svg=document.getElementById('sea');if(!svg)return;
  var NS='http://www.w3.org/2000/svg',N=110,M=70,W,H,tracks,limit,pull=-.3,at=.6;
  var lanes=document.getElementById('lanes'),mine=document.getElementById('mine'),odd=document.getElementById('odd'),
      grip=document.getElementById('grip'),say=document.getElementById('say');
  var seed;function rnd(){seed=seed*16807%2147483647;return seed/2147483647;}
  function gauss(){return Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());}
  function centre(t){return .56+.13*Math.sin(t*4.4+.5)-.05*t;}       // the lane
  function spread(t){return .034+.13*Math.pow(Math.abs(t-.5)*2,1.7);} // narrow in mid-passage
  function make(off,a,b,c){var z=[];for(var i=0;i<N;i++){var t=i/(N-1);z.push(centre(t)+spread(t)*(off+a*Math.sin(t*5+b)+.12*Math.sin(t*13+c)));}return z;}
  function slope(z,i){var a=Math.max(0,i-1),b=Math.min(N-1,i+1);return (z[b]-z[a])/(b-a);}
  function score(z,i,skip){
    var d=[],s=slope(z,i),w=spread(i/(N-1));
    for(var k=0;k<M;k++)if(k!==skip){var dy=(z[i]-tracks[k][i])/w,ds=(s-tracks[k].s[i])/.0045;d.push(dy*dy+ds*ds);}
    d.sort(function(a,b){return a-b;});var m=0;for(k=0;k<5;k++)m+=Math.sqrt(d[k]);return m/5;
  }
  function build(){
    seed=20261128;tracks=[];
    for(var k=0;k<M;k++){var z=make(gauss()*.72,.25+.2*rnd(),rnd()*6.28,rnd()*6.28);z.s=z.map(function(_,i){return slope(z,i);});tracks.push(z);}
    var all=[];tracks.forEach(function(z,k){for(var i=0;i<N;i++)all.push(score(z,i,k));});
    all.sort(function(a,b){return a-b;});limit=all[Math.floor(all.length*.995)];
  }
  function path(z,a,b){var s='';for(var i=a;i<=b;i++)s+=(i>a?'L':'M')+(i/(N-1)*W).toFixed(1)+' '+(z[i]*H).toFixed(1);return s;}
  var base,route=[],flag=[];
  function draw(){
    var z=route=base.map(function(y,i){var t=(i/(N-1)-at)/.105;return y+pull*Math.exp(-t*t/2);}),bad=0,s='',run=-1;
    for(var i=0;i<N;i++){var hit=flag[i]=score(z,i,-1)>limit;if(hit){bad++;if(run<0)run=i;}
      if(run>=0&&(!hit||i===N-1)){s+=path(z,Math.max(0,run-1),hit?i:i-1);run=-1;}}
    mine.setAttribute('d',path(z,0,N-1));odd.setAttribute('d',s);
    var gi=Math.round(at*(N-1));grip.setAttribute('transform','translate('+(gi/(N-1)*W)+' '+(z[gi]*H)+')');
    var pc=Math.round(bad/N*100),off=bad>2;
    grip.style.color=off?'var(--mark)':'var(--ink)';
    say.className=off?'hit':'';
    say.textContent=off?'Flagged. '+pc+'% of this passage is unlike normal traffic.':'Looks normal. It moves like the ships around it.';
    grip.setAttribute('aria-valuenow',Math.round(-pull*100));grip.setAttribute('aria-valuetext',say.textContent);if(ships.length)place();
  }
  function size(){
    W=svg.clientWidth;H=svg.clientHeight;svg.setAttribute('viewBox','0 0 '+W+' '+H);lanes.textContent='';
    tracks.forEach(function(z){var p=document.createElementNS(NS,'path');p.setAttribute('d',path(z,0,N-1));lanes.appendChild(p);});draw();if(fleet)crew();
  }
  function set(v){var y=base[Math.round(at*(N-1))];pull=Math.max(.07-y,Math.min(.93-y,v));draw();}
  /* ---- ships ---- */
  var fleet=document.getElementById('fleet'),links=document.getElementById('links'),own=document.getElementById('own'),
      ping=document.getElementById('ping'),btn=document.getElementById('hold'),ships=[],me=.3,was=false,pinged=-9,
      still=matchMedia('(prefers-reduced-motion:reduce)'),paused=still.matches,seen=true,frame=0,last=0,clock=0;
  function el(n,at,to){var e=document.createElementNS(NS,n);for(var k in at)e.setAttribute(k,at[k]);to.appendChild(e);return e;}
  function hull(l,w){return 'M'+l/2+' 0Q'+l*.28+' '+-w/2+' '+l*.08+' '+-w/2+'H'+-l/2+'V'+w/2+'H'+l*.08+'Q'+l*.28+' '+w/2+' '+l/2+' 0Z';}
  function where(z,t){ // position and heading at any point along a track
    var f=Math.max(0,Math.min(N-1.001,t*(N-1))),i=Math.floor(f),u=f-i,a=slope(z,i),b=slope(z,i+1);
    return {x:t*W,y:(z[i]+(z[i+1]-z[i])*u)*H,a:Math.atan2((a+(b-a)*u)*H,W/(N-1))*57.2958};
  }
  function trail(z,t,len){var s='';for(var k=0;k<=5;k++){var q=where(z,Math.max(0,t-len*k/5));s+=(k?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1);}return s;}
  function crew(){ // fewer ships on narrow screens
    var n=W<600?20:W<1000?30:42;if(ships.length===n)return place();
    fleet.textContent='';links.textContent='';ships=[];seed=77;
    for(var k=0;k<n;k++){
      var l=9+rnd()*9,o={z:tracks[Math.floor(k*M/n)],t:((k*.618)%1)*1.06-.03,v:.017+.013*rnd()};
      o.wake=el('path',{fill:'none',stroke:'var(--water)','stroke-width':1.8,opacity:.45,'stroke-linecap':'round'},fleet);
      o.el=el('path',{d:hull(l,3.4+l*.1),fill:'var(--water)'},fleet);ships.push(o);}
    for(k=0;k<5;k++)el('line',{stroke:'currentColor','stroke-width':1,opacity:.6},links);
    place();
  }
  function place(){
    var m=where(route,me),i=Math.round(Math.max(0,Math.min(1,me))*(N-1)),hot=flag[i],near=[];
    ships.forEach(function(o){var q=where(o.z,o.t);o.el.setAttribute('transform','translate('+q.x.toFixed(2)+' '+q.y.toFixed(2)+') rotate('+q.a.toFixed(2)+')');
      o.wake.setAttribute('d',trail(o.z,o.t,o.v*1.1));q.d=Math.hypot(q.x-m.x,q.y-m.y);if(q.x>0&&q.x<W)near.push(q);});
    near.sort(function(a,b){return a.d-b.d;});
    for(var k=0;k<5;k++){var c=links.childNodes[k],q=near[k];if(!q)continue;
      c.setAttribute('x1',m.x);c.setAttribute('y1',m.y);c.setAttribute('x2',q.x);c.setAttribute('y2',q.y);}
    own.setAttribute('transform','translate('+m.x.toFixed(2)+' '+m.y.toFixed(2)+') rotate('+m.a.toFixed(2)+')');
    own.style.color=links.style.color=hot?'var(--mark)':'var(--ink)';
    var edge=Math.min(1,Math.max(0,Math.min(me,1-me)/.04));links.style.opacity=edge;
    if(hot&&!was&&!paused)pinged=clock;was=hot; // one ring at the moment of the alarm
    var a=(clock-pinged)/1.3;ping.setAttribute('cx',m.x);ping.setAttribute('cy',m.y);
    ping.setAttribute('r',a<1?8+34*a:0);ping.style.opacity=a<1?1-a:0;
  }
  function tick(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;
    ships.forEach(function(o){o.t+=o.v*dt;if(o.t>1.03)o.t=-.03;});
    me+=.034*dt;if(me>1.02)me=-.02;
    place();frame=requestAnimationFrame(tick);
  }
  function go(){cancelAnimationFrame(frame);if(!paused&&seen&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}btn.textContent=paused?'Set the ships sailing':'Pause the ships';}

  build();base=make(.1,.2,1,2);size();
  btn.hidden=false;btn.addEventListener('click',function(){paused=!paused;go();});
  document.addEventListener('visibilitychange',go);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;go();}).observe(svg);
  still.addEventListener('change',function(){paused=still.matches;go();});go();
  var from=null;
  grip.addEventListener('pointerdown',function(e){from=e.clientY-pull*H;grip.setPointerCapture(e.pointerId);});
  grip.addEventListener('pointermove',function(e){if(from!==null)set((e.clientY-from)/H);});
  ['pointerup','pointercancel'].forEach(function(n){grip.addEventListener(n,function(){from=null;});});
  grip.addEventListener('keydown',function(e){var d={ArrowUp:-.02,ArrowDown:.02}[e.key];if(d){e.preventDefault();set(pull+d);}});
  addEventListener('resize',size);
})();
