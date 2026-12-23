/* Seventy synthetic vessel tracks and one you can move.
   Each point on your track is compared with its five nearest neighbours in the traffic,
   by position and by heading. Points beyond the 99.5th percentile of normal traffic turn magenta.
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
  var base;
  function draw(){
    var z=base.map(function(y,i){var t=(i/(N-1)-at)/.105;return y+pull*Math.exp(-t*t/2);}),bad=0,s='',run=-1;
    for(var i=0;i<N;i++){var hit=score(z,i,-1)>limit;if(hit){bad++;if(run<0)run=i;}
      if(run>=0&&(!hit||i===N-1)){s+=path(z,Math.max(0,run-1),hit?i:i-1);run=-1;}}
    mine.setAttribute('d',path(z,0,N-1));odd.setAttribute('d',s);
    var gi=Math.round(at*(N-1));grip.setAttribute('transform','translate('+(gi/(N-1)*W)+' '+(z[gi]*H)+')');
    var pc=Math.round(bad/N*100),off=bad>2;
    grip.style.color=off?'var(--mark)':'var(--ink)';
    say.className=off?'hit':'';
    say.textContent=off?'Flagged. '+pc+'% of this passage is unlike normal traffic.':'Looks normal. It moves like the ships around it.';
    grip.setAttribute('aria-valuenow',Math.round(-pull*100));grip.setAttribute('aria-valuetext',say.textContent);
  }
  function size(){
    W=svg.clientWidth;H=svg.clientHeight;svg.setAttribute('viewBox','0 0 '+W+' '+H);lanes.textContent='';
    tracks.forEach(function(z){var p=document.createElementNS(NS,'path');p.setAttribute('d',path(z,0,N-1));lanes.appendChild(p);});draw();
  }
  function set(v){var y=base[Math.round(at*(N-1))];pull=Math.max(.07-y,Math.min(.93-y,v));draw();}
  build();base=make(.1,.2,1,2);size();
  var from=null;
  grip.addEventListener('pointerdown',function(e){from=e.clientY-pull*H;grip.setPointerCapture(e.pointerId);});
  grip.addEventListener('pointermove',function(e){if(from!==null)set((e.clientY-from)/H);});
  ['pointerup','pointercancel'].forEach(function(n){grip.addEventListener(n,function(){from=null;});});
  grip.addEventListener('keydown',function(e){var d={ArrowUp:-.02,ArrowDown:.02}[e.key];if(d){e.preventDefault();set(pull+d);}});
  addEventListener('resize',size);
})();
