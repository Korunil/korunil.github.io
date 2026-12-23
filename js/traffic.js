/* Synthetic ships sailing seventy synthetic tracks, and one route you can move.
   Each point on your track is compared with its five nearest neighbours in the traffic,
   by position and by heading. Points beyond the 99.5th percentile of normal traffic turn magenta.
   The dark ship sails your route and
   turns magenta where its route is flagged. Motion stops off screen, on Pause, and for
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
  var sea=0; // the whole picture rides one slow swell, so the comparison between tracks is untouched
  function lift(x){return H*(.02*Math.sin(x*.0052-sea*1.15)+.011*Math.sin(x*.0117-sea*1.75+1));}
  function path(z,a,b,step){var s='';step=step||1;for(var i=a;i<=b;i=i<b?Math.min(b,i+step):b+1){var x=i/(N-1)*W;s+=(i>a?'L':'M')+x.toFixed(1)+' '+(z[i]*H+lift(x)).toFixed(1);}return s;}
  var base,route=[],flag=[];
  var runs=[],lines=[];
  function ride(){ // put every line, and the handle, on the swell
    lines.forEach(function(p,k){p.setAttribute('d',path(tracks[k],0,N-1,3));});
    mine.setAttribute('d',path(route,0,N-1));odd.setAttribute('d',runs.map(function(q){return path(route,q[0],q[1]);}).join(''));
    var gx=Math.round(at*(N-1))/(N-1)*W;grip.setAttribute('transform','translate('+gx+' '+(route[Math.round(at*(N-1))]*H+lift(gx))+')');
  }
  function draw(){
    var z=route=base.map(function(y,i){var t=(i/(N-1)-at)/.105;return y+pull*Math.exp(-t*t/2);}),bad=0,run=-1;runs=[];
    for(var i=0;i<N;i++){var hit=flag[i]=score(z,i,-1)>limit;if(hit){bad++;if(run<0)run=i;}
      if(run>=0&&(!hit||i===N-1)){runs.push([Math.max(0,run-1),hit?i:i-1]);run=-1;}}
    ride();
    var pc=Math.round(bad/N*100),off=bad>2;
    grip.style.color=off?'var(--mark)':'var(--ink)';
    say.className=off?'hit':'';
    say.textContent=off?'Flagged. '+pc+'% of this passage is unlike normal traffic.':'Looks normal. It moves like the ships around it.';
    grip.setAttribute('aria-valuenow',Math.round(-pull*100));grip.setAttribute('aria-valuetext',say.textContent);if(ships.length)place();
  }
  function size(){
    W=svg.clientWidth;H=svg.clientHeight;svg.setAttribute('viewBox','0 0 '+W+' '+H);lanes.textContent='';lines=tracks.map(function(){return lanes.appendChild(document.createElementNS(NS,'path'));});draw();if(fleet)crew();
  }
  function set(v){var y=base[Math.round(at*(N-1))];pull=Math.max(.07-y,Math.min(.93-y,v));draw();}
  /* ---- ships ---- */
  var fleet=document.getElementById('fleet'),own=document.getElementById('own'),
      ping=document.getElementById('ping'),btn=document.getElementById('hold'),ships=[],me=.3,was=false,pinged=-9,
      still=matchMedia('(prefers-reduced-motion:reduce)'),paused=still.matches||kept(),seen=true,frame=0,last=0,clock=0;
  function kept(){try{return localStorage.getItem('motion')==='off';}catch(e){return false;}}
  function tell(){try{localStorage.setItem('motion',paused?'off':'on');}catch(e){}}
  function el(n,at,to){var e=document.createElementNS(NS,n);for(var k in at)e.setAttribute(k,at[k]);to.appendChild(e);return e;}
  // a ship seen from above: tapered stern, pointed bow, bridge aft, then hatches or a tanker's deck pipe
  function ship(l,kind,to){
    var w=l*.235,h=l/2,g=el('g',{},to),ink={fill:'var(--paper)'};
    el('path',{d:'M'+h+' 0C'+h*.86+' '+-w*.3+' '+h*.68+' '+-w/2+' '+h*.42+' '+-w/2+'H'+-h*.86+'Q'+-h+' '+-w/2+' '+-h+' '+-w*.28+'V'+w*.28+'Q'+-h+' '+w/2+' '+-h*.86+' '+w/2+'H'+h*.42+'C'+h*.68+' '+w/2+' '+h*.86+' '+w*.3+' '+h+' 0Z',fill:'currentColor',stroke:'var(--paper)','stroke-width':2,'paint-order':'stroke'},g);
    el('rect',{x:-h*.8,y:-w*.29,width:l*.085,height:w*.58,rx:.6,fill:'var(--paper)'},g);
    if(kind===0)for(var k=0;k<4;k++)el('rect',{x:-h*.5+k*l*.15,y:-w*.27,width:l*.11,height:w*.54,fill:'var(--paper)',opacity:.55},g);
    if(kind===1)el('rect',{x:-h*.46,y:-w*.07,width:l*.56,height:w*.14,fill:'var(--paper)',opacity:.6},g);
    return g;
  }
  function where(z,t){ // position and heading at any point along a track
    var f=Math.max(0,Math.min(N-1.001,t*(N-1))),i=Math.floor(f),u=f-i,a=slope(z,i),b=slope(z,i+1);
    var x=t*W;return {x:x,y:(z[i]+(z[i+1]-z[i])*u)*H+lift(x),a:Math.atan2((a+(b-a)*u)*H+(lift(x+8)-lift(x-8))/16*W/(N-1),W/(N-1))*57.2958};
  }
  function crew(){ // fewer ships on narrow screens
    var n=W<600?6:W<1000?8:11;if(ships.length===n)return place();
    fleet.textContent='';own.textContent='';ships=[];seed=77;
    for(var k=0;k<n;k++){
      var size=(W<600?28:46)+rnd()*(W<600?10:24),o={z:tracks[(k*29+11)%M],t:((k*.618)%1)*1.12-.06,v:(.034+.012*rnd())*Math.min(1.5,Math.max(.8,1100/W))};
      o.el=ship(size,k%3,fleet);ships.push(o);}
    ship(W<600?44:78,0,own);
    place();
  }
  function place(){
    var m=where(route,me),i=Math.round(Math.max(0,Math.min(1,me))*(N-1)),hot=flag[i];
    ships.forEach(function(o){var q=where(o.z,o.t);o.el.setAttribute('transform','translate('+q.x.toFixed(2)+' '+q.y.toFixed(2)+') rotate('+q.a.toFixed(2)+')');});
    own.setAttribute('transform','translate('+m.x.toFixed(2)+' '+m.y.toFixed(2)+') rotate('+m.a.toFixed(2)+')');
    own.style.color=hot?'var(--mark)':'var(--ink)';
    if(hot&&!was&&!paused)pinged=clock;was=hot; // one ring at the moment of the alarm
    var a=(clock-pinged)/1.3;ping.setAttribute('cx',m.x);ping.setAttribute('cy',m.y);
    ping.setAttribute('r',a<1?(W<600?30:46)+34*a:0);ping.style.opacity=a<1?1-a:0;
  }
  function tick(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;sea+=dt;
    ships.forEach(function(o){o.t+=o.v*dt;if(o.t>1.06)o.t=-.06;});
    me+=.05*dt*Math.min(1.5,Math.max(.8,1100/W));if(me>1.05)me=-.05;
    ride();place();frame=requestAnimationFrame(tick);
  }
  function go(){cancelAnimationFrame(frame);if(!paused&&seen&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}btn.textContent=paused?'Set the ships sailing':'Pause the ships';}

  build();base=make(.1,.2,1,2);size();
  btn.hidden=false;btn.addEventListener('click',function(){paused=!paused;go();tell();});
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
