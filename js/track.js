/* Track check demo for the home page.
   Synthetic coast, synthetic traffic, two real calculations run in the browser:
   1. Reports: does the change in position match the reported speed and course?
   2. Peers:   how far is this vessel from its nearest neighbours in normal traffic?
   Both alarm limits are the 99.5th percentile of normal traffic.
   This illustrates the idea behind NAVISIGHT. It is not the NAVISIGHT model. */
(function(){
  var map=document.getElementById('map');if(!map)return;
  var NS='http://www.w3.org/2000/svg',N=60,PX=40/60; // pixels per knot-minute: 40 px = 1 nautical mile
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  function g(){return Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.28318*rnd());}
  var $=function(id){return document.getElementById(id);};

  // course made good along the lane, in degrees (0 = north), with one gentle bend
  function laneCourse(i){return 82-34/(1+Math.exp(-(i-32)/5));}
  function sail(o){
    var x=o.x,y=o.y,pts=[],bias=o.bias,v=o.v;
    for(var i=0;i<N;i++){
      var c=laneCourse(i)+bias+g()*1.2,s=v+g()*0.25;
      if(o.act){var a=o.act(i,c,s);c=a[0];s=a[1];}
      var r=c*Math.PI/180;
      x+=Math.sin(r)*s*PX;y-=Math.cos(r)*s*PX;
      var sh=o.shift?o.shift(i):[0,0];
      pts.push({x:x+sh[0]+g()*0.35,y:y+sh[1]+g()*0.35,s:Math.max(0,s+g()*0.12),c:c+g()*0.8});
    }
    return pts;
  }
  function gap(t,i){ // pixels between where it says it is and where its own speed and course put it
    var k=Math.min(8,i),sx=0,sy=0;if(k<1)return 0;
    for(var j=i-k+1;j<=i;j++){var r=t[j].c*Math.PI/180;sx+=Math.sin(r)*t[j].s*PX;sy-=Math.cos(r)*t[j].s*PX;}
    return Math.hypot(t[i].x-t[i-k].x-sx,t[i].y-t[i-k].y-sy);
  }
  function far(p,skip){ // mean distance to the 5 nearest normal reports, in position, speed and course
    var best=[9e9,9e9,9e9,9e9,9e9];
    for(var a=0;a<peers.length;a++){if(a===skip)continue;
      for(var j=0;j<N;j++){var q=peers[a][j],dx=(p.x-q.x)/16,dy=(p.y-q.y)/16;
        var d=dx*dx+dy*dy;if(d>=best[4])continue;
        var dc=((p.c-q.c+540)%360-180)/14,ds=(p.s-q.s)/1.6;d+=dc*dc+ds*ds;
        if(d<best[4]){best[4]=d;best.sort(function(m,n){return m-n;});}}}
    return best.reduce(function(m,n){return m+Math.sqrt(n);},0)/5;
  }
  var peers=[];
  for(var a=0;a<30;a++)peers.push(sail({x:112+g()*7,y:447+g()*13,bias:g()*1.5,v:12+g()*0.7}));
  function limit(f){var z=[];peers.forEach(function(t,a){for(var i=0;i<N;i++)z.push(f(t,i,a));});z.sort(function(m,n){return m-n;});return z[Math.floor(z.length*.995)];}
  var L1=limit(gap),L2=limit(function(t,i,a){return far(t[i],a);});

  var kinds={
    normal:function(){return{};},
    drift:function(k){return{shift:function(i){var d=Math.max(0,i-22)*k*2.6;return[d*.35,d*.8];}};},
    loiter:function(k){return{act:function(i,c,s){return i>24&&i<24+34*k?[c+(i-24)*31,s*(1-.55*k)]:[c,s];}};},
    creep:function(k){return{act:function(i,c,s){return i>14&&i<46?[c-30*k,s]:[c,s];}};}
  };
  function el(n,at,to){var e=document.createElementNS(NS,n);for(var k in at)e.setAttribute(k,at[k]);to.appendChild(e);return e;}
  function line(t,n){return t.slice(0,n).map(function(p,i){return(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1);}).join('');}
  peers.forEach(function(t){el('path',{d:line(t,N),fill:'none',stroke:'var(--sea)','stroke-width':1,opacity:.2},$('peers'));});

  function strip(id,z,lim,n){
    var s=$(id);s.textContent='';
    for(var i=0;i<n;i++){var h=Math.min(38,z[i]/lim*19);el('rect',{x:i*5,y:40-h,width:3.6,height:h,fill:z[i]>lim?'var(--mark)':'var(--bar)'},s);}
    el('path',{d:'M0 21H300',stroke:'var(--ink)','stroke-width':1,'stroke-dasharray':'4 3',fill:'none'},s);
  }
  var kind='drift',timer=0,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function run(play){
    cancelAnimationFrame(timer);
    var k=$('sev').value/100,o=kinds[kind](k);seed=4242;
    o.x=113;o.y=448;o.bias=0;o.v=12;
    var t=sail(o),z1=t.map(function(_,i){return gap(t,i);}),z2=t.map(function(p){return far(p,-1);});
    function alarm(z,l){for(var i=1;i<N;i++)if(z[i]>l&&z[i-1]>l)return i;return -1;} // two reports in a row
    var h1=alarm(z1,L1),h2=alarm(z2,L2);
    $('sevrow').hidden=kind==='normal';
    function draw(n){
      $('trk').setAttribute('d',line(t,n));
      var f=$('flags');f.textContent='';
      t.slice(0,n).forEach(function(p,i){
        var hit=(h1>=0&&i>=h1-1&&z1[i]>L1)||(h2>=0&&i>=h2-1&&z2[i]>L2);
        el('circle',{cx:p.x,cy:p.y,r:hit?3.4:1.7,fill:hit?'var(--mark)':'var(--ink)'},f);});
      var p=t[n-1];$('ship').setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+p.c+')');
      strip('z1',z1,L1,n);strip('z2',z2,L2,n);
    }
    function out(id,h){var e=$(id);e.className=h<0?'':'hit';e.textContent=h<0?'No alarm':'Alarm at minute '+(h+1);}
    function done(){
      out('o1',h1);out('o2',h2);
      $('say').textContent=
        kind==='normal'?'An ordinary passage. Both checks stay quiet, as they should.':
        h1<0&&h2<0?'Something is wrong with this track and neither check noticed. Small anomalies hide inside normal variation, which is why a missed-alarm rate matters as much as a headline score.':
        h1>=0&&h2>=0?'The positions stop matching the vessel\u2019s own speed and course, so arithmetic is enough to catch it. The peer comparison agrees once the track has slid out of the lane.':
        h1>=0?'The positions no longer match the vessel\u2019s own speed and course. The track still looks like normal traffic, so only the arithmetic catches it.':
        'Every report is consistent with the last, so the arithmetic finds nothing. Only a comparison with how similar vessels behave raises the alarm. Learning that comparison from data is what NAVISIGHT does.';
    }
    if(!play||still){draw(N);done();return;}
    $('o1').textContent=$('o2').textContent='Checking';$('o1').className=$('o2').className='';
    var t0=performance.now();
    (function step(now){var n=Math.min(N,2+Math.floor(Math.max(0,now-t0)/32));draw(n);if(n<N)timer=requestAnimationFrame(step);else done();})(t0);
  }
  document.querySelectorAll('input[name=kind]').forEach(function(r){r.addEventListener('change',function(){kind=r.value;run(true);});if(r.checked)kind=r.value;});
  $('sev').addEventListener('input',function(){run(false);});
  $('demo').hidden=false;run(true);
})();
