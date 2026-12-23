/* One drawing per page, on slow water. The band's data-draw attribute picks the drawing.
   The water stops off screen, on Pause, and for visitors who ask for reduced motion. */
(function(){
  var cv=document.getElementById('band');if(!cv)return;
  var c=cv.getContext('2d'),kind=cv.dataset.draw,btn=document.getElementById('motion-hold'),
      still=matchMedia('(prefers-reduced-motion:reduce)'),paused=still.matches,seen=true,frame=0,last=0,t=8,W,H,s,X;
  var LINE='#6fa9cb',PALE='#f4fafd',DEEP='#0e3550',MARK='#ff8cc8';
  try{if(localStorage.getItem('motion')==='off')paused=true;}catch(e){}
  function swell(x,y){return s*(5*Math.sin(x*.0055+t*.42+y*.013)+3*Math.sin(x*.0125-t*.3+y*.03));}
  function stroke(col,w,a){c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=a==null?1:a;c.stroke();c.globalAlpha=1;}
  function curve(f,a,b){c.beginPath();for(var x=a;x<=b+6;x+=6)x===a?c.moveTo(x,f(x)):c.lineTo(x,f(x));}
  function water(from){curve(function(x){return from+swell(x,from)*.7;},0,W);c.lineTo(W+6,H);c.lineTo(0,H);c.closePath();solid(DEEP);curve(function(x){return from+swell(x,from)*.7;},0,W);stroke(LINE,1.3,.8);}
  function sea(from,n,gap){ // lines of water, fainter towards the horizon
    for(var i=0;i<n;i++){var y=from+gap*i*(1+i*.05);if(y>H+20)break;(function(y){curve(function(x){return y+swell(x,y)*(.35+.65*i/n);},0,W);})(y);stroke(LINE,1.1,.28+.5*i/n);}
  }
  function at(x,y,a,f){c.save();c.translate(x,y);c.rotate(a||0);f();c.restore();}
  function poly(p,close){c.beginPath();p.forEach(function(q,i){i?c.lineTo(q[0]*s,q[1]*s):c.moveTo(q[0]*s,q[1]*s);});if(close)c.closePath();}
  function box(x,y,w,h){c.beginPath();c.rect(x*s,y*s,w*s,h*s);}
  function hull(L){poly([[-L,-30],[-L+8,16],[L-34,16],[L-6,-34],[L-40,-34],[L-52,-26],[-L+70,-26],[-L+70,-30]],true);}
  function solid(col){c.fillStyle=col;c.fill();}
  function shipSide(L,cargo){ // side view, sitting in the water
    hull(L);solid(PALE);
    box(-L+10,-66,36,37);solid(PALE);box(-L+6,-74,46,9);solid(PALE);box(-L+22,-92,11,19);solid(PALE);
    for(var k=0;k<4;k++){box(-L+13+k*8,-59,4.5,5);solid(DEEP);}
    if(cargo)for(var i=0;i<7;i++)for(var j=0;j<(i%3===1?2:3)&&i<Math.floor((2*L-150)/26);j++){box(-L+80+i*26,-39-j*13,24,11);c.globalAlpha=.62+.12*((i+j)%3);solid(PALE);c.globalAlpha=1;}
  }
  function shipTop(L){poly([[-L,-.17*L],[-L*.9,-.22*L],[.45*L,-.22*L],[.8*L,-.13*L],[L,0],[.8*L,.13*L],[.45*L,.22*L],[-L*.9,.22*L],[-L,.17*L]],true);solid(PALE);box(-L*.8,-.15*L,L*.16,.3*L);solid(DEEP);for(var k=0;k<4;k++){box(-L*.5+k*L*.24,-.13*L,L*.17,.26*L);c.globalAlpha=.3;solid(DEEP);c.globalAlpha=1;}}
  function afloat(y,f){at(X,y+swell(X,y)*.7,.012*Math.sin(t*.5),f);}
  function pointers(list){list.forEach(function(q){c.beginPath();c.arc(q[0]*s,q[1]*s,3.6*s+1,0,7);c.fillStyle=DEEP;c.fill();stroke(PALE,1.6);c.beginPath();c.moveTo(q[0]*s,(q[1]-5)*s);c.lineTo(q[0]*s,q[2]*s);stroke(PALE,1.2,.8);poly([[q[0]-5,q[2]-8],[q[0]-1,q[2]-3.5],[q[0]+7,q[2]-14]]);stroke(PALE,2);});}

  var draw={
    navisight:function(){
      function lane(x,k){var u=x/W;return H*(.66-.22*Math.sin(u*3+.2)*u)+(k-7)*s*(4+22*Math.pow(Math.abs(u-.5)*2,1.6))+swell(x,k*9)*.5;}
      for(var k=0;k<15;k++){(function(k){curve(function(x){return lane(x,k);},0,W);})(k);stroke(LINE,1.1,.65);}
      function own(x){var d=(x-X)/(W*.1);return lane(x,6)-H*.33*Math.exp(-d*d/2);}
      curve(own,0,W);stroke(PALE,1.8);curve(own,X-W*.2,X+W*.2);stroke(MARK,2.8);
      var a=Math.atan2(own(X+3)-own(X-3),6);at(X,own(X),a,function(){shipTop(30);});
    },
    fides:function(){afloat(H*.69,function(){shipSide(150,true);pointers([[-122,-70,-122],[-18,-56,-122],[112,-20,-122]]);});water(H*.73);sea(H*.79,5,H*.06);},
    marivision:function(){
      var hz=H*.4;c.beginPath();c.moveTo(0,hz);c.lineTo(W,hz);stroke(LINE,1.2,.7);sea(hz+H*.05,10,H*.052);
      function buoy(x,y,k){var b=y+swell(x,y)*.6;at(x,b,.1*Math.sin(t*.9+x),function(){
        poly([[-9*k,2*k],[-10*k,-5*k],[10*k,-5*k],[9*k,2*k]],true);solid(PALE);
        poly([[-6.5*k,-5*k],[-2*k,-24*k],[2*k,-24*k],[6.5*k,-5*k]]);stroke(PALE,1.9*k*s);poly([[-5*k,-11*k],[3.4*k,-18*k]]);stroke(PALE,1.3*k*s);poly([[5*k,-11*k],[-3.4*k,-18*k]]);stroke(PALE,1.3*k*s);
        box(-3*k,-31*k,6*k,7*k);solid(PALE);});return b;}
      buoy(X-W*.27,H*.6,.95);buoy(X+W*.21,H*.52,.6);
      var y=buoy(X,H*.74,1.9),q=50*s,r=14*s;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(d){var cx=X+d[0]*q,cy=y-28*s+d[1]*q;c.beginPath();c.moveTo(cx-d[0]*r,cy);c.lineTo(cx,cy);c.lineTo(cx,cy-d[1]*r);stroke(MARK,2.6);});
    },
    scre:function(){
      sea(H*.08,16,H*.045);
      var A=[X-80*s,H*.6],B=[X+72*s,H*.52],a=-.12,b=Math.PI+.42;
      function dom(p,r){c.beginPath();c.ellipse(p[0],p[1],118*s,66*s,r,0,7);}
      c.save();dom(A,a);c.clip();dom(B,b);c.globalAlpha=.85;solid(MARK);c.globalAlpha=1;c.restore();
      dom(A,a);stroke(PALE,1.6);dom(B,b);stroke(PALE,1.6);
      at(A[0],A[1],a,function(){shipTop(40);});at(B[0],B[1],b,function(){shipTop(40);});
    },
    stackfix:function(){ // one stream, a decision, two routes
      var fx=X-W*.12;
      for(var k=0;k<14;k++){(function(k){var up=k<9;curve(function(x){var u=Math.max(0,(x-fx)/(W-fx)),e=u*u*(3-2*u);return H*.52+(k-6.5)*6*s+swell(x,k*8)*.6+(up?-1:1)*e*H*.3;},0,W);stroke(up?LINE:PALE,up?1.2:1.7,up?.75:.95);})(k);}
      c.beginPath();c.arc(fx,H*.52+12*s+swell(fx,68)*.6,14*s,0,7);solid(DEEP);stroke(PALE,2.2);
    },
    chatpdf:function(){
      sea(H*.12,14,H*.05);
      at(X,H*.5,0,function(){box(-82,-112,164,224);solid(PALE);
        for(var i=0;i<11;i++){var hit=i===6;box(-60,-88+i*16,i%4===3?78:120,hit?9:5);c.globalAlpha=hit?1:.32;solid(hit?'#1b6c9c':DEEP);c.globalAlpha=1;}
        c.beginPath();c.moveTo(82*s,12*s);c.lineTo(150*s,12*s);stroke(PALE,1.6);c.beginPath();c.arc(164*s,12*s,14*s,0,7);solid(DEEP);stroke(PALE,1.8);c.fillStyle=PALE;c.font='600 '+15*s+'px Schibsted,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('1',164*s,13*s);});
    },
    assurance:function(){ // the load line mark, on a hull at the waterline
      at(X-30*s,H*.5,0,function(){
        function bar(x,y,w,h){c.beginPath();c.rect(x*s,y*s,w*s,h*s);solid(PALE);}
        bar(-60,-100,120,8);c.beginPath();c.arc(0,4*s,52*s,0,7);stroke(PALE,8*s);bar(-82,0,164,8);
        bar(150,-46,5,92);[-46,-24].forEach(function(y){bar(112,y,40,5);});[-23,0,21,41].forEach(function(y){bar(152,y,42,5);});});
      sea(H*.8,6,H*.05);
    },
    about:function(){ // a hull with its frames showing
      afloat(H*.71,function(){shipSide(150,false);c.save();hull(150);c.clip();for(var x=-140;x<150;x+=13){c.beginPath();c.moveTo(x*s,-40*s);c.lineTo(x*s,20*s);stroke(DEEP,1.6,.75);}c.beginPath();c.moveTo(-150*s,-7*s);c.lineTo(150*s,-7*s);stroke(DEEP,1.6,.75);c.restore();});water(H*.75);sea(H*.81,5,H*.06);
    },
    research:function(){afloat(H*.59,function(){shipSide(150,true);});water(H*.63);sea(H*.69,7,H*.06);}
  };
  function paint(){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.lineJoin=c.lineCap='round';(draw[kind]||draw.research)();}
  var dpr=1;
  function size(){dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;s=Math.min(H/280,W/440);X=W*(W<700?.5:.64);paint();}
  function tick(now){t+=Math.min(.05,(now-last)/1000);last=now;paint();frame=requestAnimationFrame(tick);}
  function go(){cancelAnimationFrame(frame);if(!paused&&seen&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}if(btn)btn.textContent=paused?'Start the water':'Pause the water';}
  size();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);
  if(btn){btn.hidden=false;btn.addEventListener('click',function(){paused=!paused;try{localStorage.setItem('motion',paused?'off':'on');}catch(e){}go();});}
  addEventListener('resize',size);document.addEventListener('visibilitychange',go);
  still.addEventListener('change',function(){paused=still.matches;go();});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;go();}).observe(cv);
  go();
})();
