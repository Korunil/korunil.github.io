/* One living scene per page. The canvas's data-draw attribute picks the scene.
   Side views share one layered sea; views from above share one moving water surface.
   Everything is illustrative. Motion stops off screen, on Pause, and for reduced motion. */
(function(){
  var cv=document.getElementById('band');if(!cv)return;
  var c=cv.getContext('2d'),kind=cv.dataset.draw,btn=document.getElementById('motion-hold'),slider=document.getElementById('sea-state'),
      still=matchMedia('(prefers-reduced-motion:reduce)'),paused=still.matches,seen=true,frame=0,last=0,t=0,dt=0,W,H,s,X,dpr=1;
  var PALE='#f6fbfd',INK='#0a2436',MID='#8fc1da',MARK='#ff86c4',FONT='Schibsted,"Helvetica Neue",Arial,sans-serif';
  try{if(localStorage.getItem('motion')==='off')paused=true;}catch(e){}

  /* ---------- small helpers ---------- */
  var sin=Math.sin,cos=Math.cos,PI=Math.PI;
  function clamp(v,a,b){return v<a?a:v>b?b:v;}
  function ease(v){v=clamp(v,0,1);return v*v*(3-2*v);}
  function span(v,a,b){return ease((v-a)/(b-a));}          // 0 before a, 1 after b
  function hash(n){var v=sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);}
  function mix(a,b,u){u=clamp(u,0,1);return 'rgb('+[0,1,2].map(function(i){return Math.round(a[i]+(b[i]-a[i])*u);}).join()+')';}
  function fill(col,a){c.globalAlpha=a==null?1:a;c.fillStyle=col;c.fill();c.globalAlpha=1;}
  function stroke(col,w,a){c.globalAlpha=a==null?1:a;c.strokeStyle=col;c.lineWidth=w;c.stroke();c.globalAlpha=1;}
  function shape(d,col,a){c.globalAlpha=a==null?1:a;c.fillStyle=col;c.fill(new Path2D(d));c.globalAlpha=1;}
  function rect(x,y,w,h,col,a){c.globalAlpha=a==null?1:a;c.fillStyle=col;c.fillRect(x,y,w,h);c.globalAlpha=1;}
  function round(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function at(x,y,a,k,f){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);f();c.restore();}
  function text(str,x,y,size,col,align,weight,a){c.globalAlpha=a==null?1:a;c.font=(weight||600)+' '+size+'px '+FONT;c.fillStyle=col;c.textAlign=align||'left';c.textBaseline='middle';c.fillText(str,x,y);c.globalAlpha=1;}
  function small(){return W<700?13:16;}
  function chip(str,x,y,col,ink,a){ // a label that stays readable at any size
    var z=small();c.font='600 '+z+'px '+FONT;var w=c.measureText(str).width+z*1.5,h=z*2;x=clamp(x,w/2+8,W-w/2-8);
    c.globalAlpha=a==null?1:a;round(x-w/2,y-h/2,w,h,4);c.fillStyle=col;c.fill();c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y+1);c.globalAlpha=1;
  }

  /* ---------- the sea from the side ---------- */
  var rough=1,cam=0,WAVES=[ // from the horizon to the reader
    {b:.52,a:3,k:.019,p:.16,w:.5,col:[58,125,160]},{b:.565,a:5,k:.0145,p:.3,w:.6,col:[43,106,142]},{b:.62,a:8,k:.0105,p:.52,w:.75,col:[32,86,120]},
    {b:.69,a:11,k:.0082,p:1,w:.95,col:[22,67,98]},{b:.79,a:14,k:.0068,p:1.45,w:1.1,col:[15,50,76]},{b:.9,a:17,k:.0056,p:2,w:1.25,col:[10,36,56]}];
  function wave(i,x){var o=WAVES[i],q=(x+cam*o.p)*o.k/s+t*o.w+i*1.9,r=(x+cam*o.p)*o.k*.43/s-t*o.w*.4+i;
    return o.b*H-o.a*s*rough*(sin(q)+.24*cos(2*q)+.55*sin(r));}
  function layer(i,al){
    c.beginPath();c.moveTo(-4,H+4);for(var x=-4;x<=W+8;x+=7)c.lineTo(x,wave(i,x));c.lineTo(W+8,H+4);c.closePath();
    var o=WAVES[i],g=c.createLinearGradient(0,o.b*H-o.a*2*s,0,o.b*H+H*.2);g.addColorStop(0,'rgb('+o.col.map(function(v){return Math.min(255,v+20);})+')');g.addColorStop(1,'rgb('+o.col+')');
    c.globalAlpha=al==null?1:al;c.fillStyle=g;c.fill();c.globalAlpha=1;
    // light catches the crests, and the crests break when the sea is up
    var step=5,from=null;for(x=-4;x<=W+8;x+=step){var y=wave(i,x),h=(o.b*H-y)/(o.a*s*rough),up=h>.62;if(up&&from===null){c.beginPath();c.moveTo(x,y);from=x;}else if(up)c.lineTo(x,y);else if(from!==null){stroke('#e9f6fc',(.8+i*.35)*s*Math.min(2,rough),.16+.07*i+(rough>1.4?.18:0));from=null;}}
    if(from!==null)stroke('#e9f6fc',(.8+i*.35)*s,.3);
  }
  function sky(storm){
    var g=c.createLinearGradient(0,0,0,H*.56);storm=storm||0;
    g.addColorStop(0,mix([9,38,60],[8,24,36],storm));g.addColorStop(.62,mix([31,93,128],[33,62,80],storm));g.addColorStop(1,mix([126,184,207],[84,117,133],storm));
    c.fillStyle=g;c.fillRect(0,0,W,H);
    var lx=W*(W<700?.2:.2),ly=H*.33,r=c.createRadialGradient(lx,ly,0,lx,ly,H*.6);r.addColorStop(0,'rgba(255,244,222,'+(.5-.42*storm)+')');r.addColorStop(1,'rgba(255,244,222,0)');c.fillStyle=r;c.fillRect(0,0,W,H*.6);
    c.beginPath();c.arc(lx,ly,H*.047,0,7);fill('#fff8e8',.95-.75*storm);
    c.beginPath();c.moveTo(0,H*.54); // distant coast, sliding past slowly
    for(var x=0;x<=W+10;x+=10){var u=(x+cam*.05)/s;c.lineTo(x,H*.5-Math.max(0,sin(u*.0062)*20+sin(u*.017+1)*8+sin(u*.041)*3-4)*s);}
    c.lineTo(W+10,H*.54);c.closePath();fill(mix([72,138,168],[58,88,104],storm),.75);
  }
  function shimmer(){for(var i=0;i<16;i++){var y=H*(.525+i*.017),w=(10+i*4+8*sin(t*2.1+i*2))*s,x=W*.2+sin(t*1.3+i*1.7)*6*s;rect(x-w/2,y,w,1.6*s,'#fff3d6',.34-i*.017);}}

  /* ---------- foam ---------- */
  var foam=[];
  function spray(x,y,n,up,sp){if(paused&&dt===0)return;for(var i=0;i<n;i++)foam.push({x:x+(Math.random()-.5)*14*s,y:y,vx:(-(sp||60)+Math.random()*40-10)*s,vy:-(up*(.3+Math.random()))*s,r:(1.2+Math.random()*3.2)*s,l:1});if(foam.length>260)foam.splice(0,foam.length-260);}
  function drops(i){foam=foam.filter(function(f){return f.l>0;});foam.forEach(function(f){f.vy+=120*s*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;var y=wave(i,f.x);if(f.y>y){f.y=y;f.vy=0;}f.l-=dt*.75;c.beginPath();c.arc(f.x,f.y,f.r*(1.3-f.l*.3),0,7);fill('#ffffff',Math.max(0,f.l)*.7);});}

  /* ---------- ships from the side: water line at 0, up is negative, bow to the right ---------- */
  function windows(x,y,n,gap,w,h,col){for(var i=0;i<n;i++)rect(x+i*gap,y,w,h,col);}
  var STACK=['#dfeef6','#a9cfe2','#7fb4d0','#c4dfec','#5f9cbd','#eef6fa'];
  var VESSEL={
    container:function(){
      shape('M-178 -36L-172 26H146C158 4 166 -20 184 -50L150 -47L140 -36Z','#f6fbfd');shape('M-174 6L-172 26H146Q153 15 158 6Z','#c33f7d',.0);shape('M-175 4L-172 26H147Q153 15 158 4Z','#8fb9cd');
      for(var b=0;b<9;b++){var n=[3,4,4,3,4,4,3,3,2][b];for(var k=0;k<n;k++){rect(-108+b*27,-50-k*14,25,13,STACK[(b*2+k*3)%6]);rect(-108+b*27,-50-k*14,25,1.6,'#ffffff',.5);rect(-108+b*27+8,-50-k*14,.8,13,INK,.18);rect(-108+b*27+16,-50-k*14,.8,13,INK,.18);}}
      rect(-164,-104,40,70,'#ffffff');rect(-168,-116,48,13,'#ffffff');windows(-165,-113,9,5,3.6,6,INK);for(var r=0;r<4;r++)windows(-159,-94+r*14,5,7,3.6,5,'#2e6a8c');
      rect(-160,-142,17,27,'#8fb9cd');rect(-160,-138,17,6,INK);rect(-131,-140,2,25,'#ffffff');rect(-138,-134,16,2,'#ffffff');rect(158,-74,2.4,26,'#ffffff');
    },
    passenger:function(){
      shape('M-172 -30Q-176 8 -160 26H142C160 0 170 -22 186 -46L120 -42Z','#f6fbfd');shape('M-170 5Q-168 18 -160 26H142Q151 15 158 5Z','#8fb9cd');
      [[-160,-52,296,24],[-152,-74,268,22],[-140,-95,232,21],[-118,-114,176,19]].forEach(function(d,i){round(d[0],d[1],d[2],d[3]+1,3);fill(i%2?'#ffffff':'#e8f3f9');windows(d[0]+9,d[1]+8,Math.floor((d[2]-16)/9),9,5.4,6.5,'#2e6a8c');});
      windows(-164,-19,34,9,3.6,3.6,'#2e6a8c');shape('M-70 -114L-62 -146H-34L-30 -114Z','#5f9cbd');rect(-63,-139,29,6,'#ffffff');for(var i=0;i<6;i++){round(-126+i*38,-61,26,8,4);fill('#ffb36b');}rect(56,-142,2.4,28,'#ffffff');rect(48,-134,18,2,'#ffffff');
    },
    fishing:function(){
      shape('M-92 -26Q-96 8 -82 22H70C86 0 96 -24 112 -62Q70 -40 30 -34L-20 -26Z','#f6fbfd');shape('M-91 4Q-89 16 -82 22H70Q78 12 83 4Z','#8fb9cd');
      rect(8,-78,42,46,'#ffffff');rect(3,-84,54,7,'#5f9cbd');windows(12,-73,4,10,7,11,INK);windows(14,-52,3,12,6,6,'#2e6a8c');
      c.lineCap='round';c.beginPath();c.moveTo(-80,-26);c.lineTo(-66,-92);c.lineTo(-52,-26);c.moveTo(-74,-58);c.lineTo(-58,-58);c.moveTo(-66,-92);c.lineTo(28,-84);stroke('#ffffff',3.4);
      c.beginPath();c.moveTo(28,-84);c.lineTo(28,-122);c.moveTo(18,-110);c.lineTo(38,-110);stroke('#ffffff',2.4);c.beginPath();c.moveTo(-66,-88);c.quadraticCurveTo(-100,-52,-98,-14);stroke('#d5e8f1',1.4,.8);
      c.beginPath();c.arc(-24,-34,12,0,7);fill('#5f9cbd');c.beginPath();c.arc(-24,-34,5,0,7);fill('#ffffff');rect(-4,-38,10,10,'#ffb36b');
    }
  };
  function sail(name,x,size,i){ // sit a ship on wave i, heaving and pitching with it
    var k=s*size,L=(name==='fishing'?90:165)*k,a=wave(i,x-L*.8),b=wave(i,x),d=wave(i,x+L*.8),y=(a+b*1.4+d)/3.4,p=Math.atan2(d-a,L*1.6)*(name==='fishing'?1:.85);
    at(x,y-2*k,p,k,VESSEL[name]);return {x:x,y:y,p:p,k:k,L:L};
  }
  function place(b,u,v){return [b.x+(u*cos(b.p)-v*sin(b.p))*b.k,b.y+(u*sin(b.p)+v*cos(b.p))*b.k];} // ship point to screen
  function wake(b,i,sp){if(Math.random()<dt*46){var q=place(b,.97*b.L/b.k,0);spray(q[0],wave(i,q[0]),2,26*rough,sp);q=place(b,-b.L*1.02/b.k,0);spray(q[0],wave(i,q[0]),2,10,sp*.8);}}

  /* ---------- the sea from above ---------- */
  function above(vx,vy){
    var g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1d5e84');g.addColorStop(.55,'#154b6d');g.addColorStop(1,'#0e3752');c.fillStyle=g;c.fillRect(0,0,W,H);
    c.lineCap='round';var n=Math.round(W*H/5200);
    for(var i=0;i<n;i++){var w=W+160,h=H+80,d=.6+.7*hash(i+.3),x=((hash(i)*w+vx*d)%w+w)%w-80,y=((hash(i+50)*h+vy*d)%h+h)%h-40,l=(10+26*hash(i+9))*s,b=3*s*sin(t*1.7+i);
      c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y-4*s-b,x+l,y);stroke('#bfe0ef',1.3*s,.1+.2*hash(i+4)*(.6+.4*sin(t*1.4+i*3)));}
  }
  function trail(x,y,a,L,al){ // a soft spreading wake, widest far behind the ship
    at(x,y,a,1,function(){var g=c.createLinearGradient(-L*.9,0,-L*3.6,0);g.addColorStop(0,'rgba(255,255,255,'+(al||.42)+')');g.addColorStop(1,'rgba(255,255,255,0)');
      c.beginPath();c.moveTo(-L*.85,-L*.12);c.quadraticCurveTo(-L*2,-L*.3,-L*3.6,-L*.62);c.lineTo(-L*3.6,L*.62);c.quadraticCurveTo(-L*2,L*.3,-L*.85,L*.12);c.closePath();c.fillStyle=g;c.fill();
      c.beginPath();c.moveTo(L*1.04,0);c.quadraticCurveTo(L*.5,-L*.36,-L*.7,-L*.5);c.moveTo(L*1.04,0);c.quadraticCurveTo(L*.5,L*.36,-L*.7,L*.5);stroke('#ffffff',L*.035,.35);});
  }
  function plan(x,y,a,L,col,style){ // a ship from above
    at(x+L*.05,y+L*.09,a,L/100,function(){shape('M-100 -17Q-98 -21 -90 -21H42Q82 -17 100 0Q82 17 42 21H-90Q-98 21 -100 17Z','#04141f',.3);});
    at(x,y,a,L/100,function(){shape('M-100 -17Q-98 -21 -90 -21H42Q82 -17 100 0Q82 17 42 21H-90Q-98 21 -100 17Z',col);
      if(style===1){rect(-52,-2,108,4,INK,.28);for(var k=0;k<5;k++)rect(-46+k*22,-13,3,26,INK,.22);}
      else for(k=0;k<6;k++)for(var j=0;j<3;j++)rect(-56+k*19,-15+j*10.3,17,9.3,INK,.1+.16*hash(k*3+j+L));
      rect(-87,-17,19,34,'#ffffff');rect(-72,-17,5,34,INK,.75);c.beginPath();c.arc(-93,0,3,0,7);fill(INK,.5);});
  }

  /* ---------- the scenes ---------- */
  var scene={
    navisight:function(){ // the view follows one ship along busy lanes; now and then it leaves them
      cam=t*120*s;var loop=2300*s,yc=H*.6;above(-cam,0);
      function bend(w){return 30*s*sin(w*.0021/s)+16*s*sin(w*.0047/s+1);}
      function away(w){var u=((w%loop)+loop)%loop/loop;return span(u,.2,.42)*(1-span(u,.66,.86));}
      function mine(w){return yc+bend(w)*.6-away(w)*H*.4;}
      for(var k=-6;k<=6;k++){c.beginPath();for(var x=-10;x<=W+10;x+=10){var y=yc+bend(x+cam)*(.6+k*.03)+k*13*s;x<0?c.moveTo(x,y):c.lineTo(x,y);}stroke('#a8d4e8',1.2,.42);}
      c.setLineDash([10*s,9*s]);c.beginPath();for(x=-10;x<=W+10;x+=8){y=mine(x+cam);x<0?c.moveTo(x,y):c.lineTo(x,y);}stroke('#ffffff',1.8*s,.7);c.setLineDash([]);
      for(k=0;k<8;k++){var w=W+700*s,v=(hash(k+2)-.5)*50*s,px=((hash(k+1)*w*.2+k*w/8+v*t)%w+w)%w-350*s,ln=[-5,3,-2,6,-6,1,5,-3][k];if(Math.abs(px-X)<150*s&&Math.abs(ln)<4)ln=ln<0?-6:6;
        var py=yc+bend(px+cam)*(.6+ln*.03)+ln*13*s,pa=Math.atan2(bend(px+cam+20)-bend(px+cam-20),66);trail(px,py,pa,34*s);plan(px,py,pa,(30+8*hash(k))*s,k%2?'#a9cfe2':'#cfe4ef',k%2);}
      var o=away(X+cam),my=mine(X+cam),ma=Math.atan2(mine(X+cam+16*s)-mine(X+cam-16*s),32*s),hot=o>.3;
      trail(X,my,ma,58*s,.6);
      if(hot)for(k=0;k<2;k++){var q=(t*.55+k*.5)%1;c.beginPath();c.arc(X,my,(62+80*q)*s,0,7);stroke(MARK,2.6*s,(1-q)*.9);}
      plan(X,my,ma,58*s,hot?MARK:PALE,0);
      chip(hot?'Unlike the others':'Moving like the others',X,hot?my+86*s:my-62*s,hot?MARK:PALE,INK);
    },
    fides:function(){ // three ships pass; the features are ticked first, then the answer
      var T=8.5,n=Math.floor(t/T)%3,u=(t%T)/T,set=[['container','Container ship',[[-144,-122,'Bridge at the stern'],[0,-106,'Containers in bays'],[112,-20,'Long box-like hull']]],
        ['fishing','Fishing boat',[[-66,-96,'Fishing gear'],[30,-88,'Wheelhouse forward'],[88,-40,'Small craft']]],['passenger','Passenger ship',[[-120,-98,'Several decks'],[0,-118,'Long superstructure'],[104,-64,'Rows of windows']]]][n];
      cam=t*75*s;sky();for(var i=0;i<3;i++)layer(i);shimmer();
      var x=X-(1-span(u,-.12,.2))*(W*.5+X*.6)+span(u,.86,1.14)*(W-X+W*.5),b=sail(set[0],x,n===1?1.25:1,3),lh=small()*2.35,narrow=W<700;
      wake(b,3,80);layer(3);drops(3);layer(4);layer(5);
      var gone=1-span(u,.83,.88),sw=span(u,.2,.52);
      if(u>.19&&u<.54){var p=place(b,-190+380*sw*(n===1?.62:1)+(n===1?72:0),0);var g=c.createLinearGradient(p[0]-60*s,0,p[0],0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,.38)');c.fillStyle=g;c.fillRect(p[0]-60*s,b.y-160*s,60*s,185*s);rect(p[0],b.y-160*s,2*s,185*s,'#ffffff',.9);}
      set[2].forEach(function(f,k){var on=span(u,.27+k*.09,.31+k*.09)*gone;if(on<=0)return;var q=place(b,f[0],f[1]),lx=narrow?W*.5:X+(k-1)*225*s*(n===1?.86:1),ly=narrow?24+k*lh*.98:H*.13;
        if(!narrow){c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(lx,ly+small());stroke('#ffffff',1.5,.8*on);}
        c.beginPath();c.arc(q[0],q[1],4.6*s+1,0,7);fill(PALE,on);c.beginPath();c.arc(q[0],q[1],9*s+1,0,7);stroke('#ffffff',1.4,.7*on);chip('\u2713  '+f[2],lx,ly,PALE,INK,on);});
      var ans=span(u,.58,.63)*gone;if(ans>0){var z=W<700?22:34;text(set[1],X,H*.9,z,'#ffffff','center',600,ans);}
    },
    marivision:function(){ // a close-up window steps across the frame; the lens shows what it sees
      cam=t*16*s;var things=[[.13,1,'Buoy'],[.36,2,'Debris'],[.55,1,'Small boat'],[.27,0,'Seabird']],T=3.4,n=Math.floor(t/T)%4,u=(t%T)/T,pv=things[(n+3)%4],nx=things[n],m=span(u,0,.24);
      function pos(o){var x=o[0]*W*(W<700?1.35:1);return [x,wave(o[1],x)];}
      function thing(k){var o=things[k],p=pos(o),a=Math.atan2(wave(o[1],p[0]+8)-wave(o[1],p[0]-8),16);at(p[0],p[1],a+.08*sin(t*1.6+k),s*.3,function(){
        if(k===0){shape('M-22 6L-24 -10H24L22 6Z','#ffb36b');c.beginPath();c.moveTo(-15,-10);c.lineTo(-5,-52);c.lineTo(5,-52);c.lineTo(15,-10);c.moveTo(-12,-24);c.lineTo(8,-40);c.moveTo(12,-24);c.lineTo(-8,-40);stroke('#ffb36b',4);rect(-7,-66,14,14,'#ffffff');}
        if(k===1){shape('M-40 4L-34 -12L6 -15L40 -9L36 5Z','#c99a6b');rect(-28,-9,56,2,'#7d5a3a',.7);rect(-18,-3,44,2,'#7d5a3a',.7);shape('M-6 -14L2 -26L16 -13Z','#a97b4f');}
        if(k===2){shape('M-46 -12Q-46 6 -34 8H28Q42 0 54 -20Z','#ffffff');rect(-12,-32,28,20,'#a9cfe2');rect(-7,-28,8,9,INK);rect(5,-28,8,9,INK);rect(-34,-24,3,13,'#ffffff');}
        if(k===3){shape('M-20 0Q-8 -16 10 -12Q14 -24 22 -22Q28 -20 34 -16L24 -14Q22 2 4 6Q-12 7 -20 0Z','#ffffff');shape('M-20 0Q-6 -9 8 -5Q-4 4 -26 -3Z','#8fb9cd');c.beginPath();c.arc(22,-18,1.8,0,7);fill(INK);}});}
      function frameit(){sky();for(var i=0;i<6;i++){layer(i);things.forEach(function(o,k){if(o[1]===i)thing(k);});}}
      frameit();
      var a=pos(pv),b=pos(nx),wx=a[0]+(b[0]-a[0])*m,wy=a[1]+(b[1]-a[1])*m-7*s,hw=36*s,zoom=W<700?3.1:4.3,R=hw*zoom,lx=W<700?W-R-14:W*.78,ly=W<700?R+14:H*.5,found=span(u,.42,.52)*(1-span(u,.95,1));
      if(W<700){R=Math.min(R,W*.27);lx=W-R-14;ly=R+14;}
      c.beginPath();c.moveTo(wx+hw,wy-hw);c.lineTo(lx-R,ly-R);c.moveTo(wx+hw,wy+hw);c.lineTo(lx-R,ly+R);stroke('#ffffff',1.2,.5);
      c.beginPath();c.rect(wx-hw,wy-hw,2*hw,2*hw);stroke('#ffffff',2);
      c.save();c.beginPath();c.rect(lx-R,ly-R,2*R,2*R);c.clip();c.translate(lx,ly);c.scale(R/hw,R/hw);c.translate(-wx,-wy);frameit();c.restore();
      c.beginPath();c.rect(lx-R,ly-R,2*R,2*R);stroke('#ffffff',3);
      if(found>0){var q=R*(.66+.3*(1-found)),r=R*.2;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(d){c.beginPath();c.moveTo(lx+d[0]*(q-r),ly+d[1]*q);c.lineTo(lx+d[0]*q,ly+d[1]*q);c.lineTo(lx+d[0]*q,ly+d[1]*(q-r));stroke(MARK,3.4,found);});chip(nx[2],lx,ly+R-small()*1.5,MARK,INK,found);}
    },
    scre:function(){ // two ships close in, the wind grows, one gives way and passes astern
      var T=13,u=(t%T)/T,wind=.25+.75*span(u,.05,.45),A={},B={};above(-t*(20+90*wind)*s,t*(10+34*wind)*s);
      c.lineCap='round';for(var i=0;i<26;i++){var w=W+300,q=((hash(i+70)*w-t*(170+260*wind)*(.7+.5*hash(i))*s)%w+w)%w-150,y=((hash(i+31)*H+t*50*s*wind)%H+H)%H,l=(40+80*wind)*s;c.beginPath();c.moveTo(q,y);c.lineTo(q+l,y-l*.32);stroke('#ffffff',1.5*s,.09+.24*wind);}
      function pa(v){return [X+(v-.52)*1180*s,H*.4+H*.34*span(v,.26,.46)*(1-span(v,.62,.86))];}
      function pb(v){return [X+(70-60*(v-.5))*s,H*1.32-v*H*1.75];}
      function head(f){var a=f(u-.004),b=f(u+.004);return Math.atan2(b[1]-a[1],b[0]-a[0]);}
      A.p=pa(u);B.p=pb(u);A.a=head(pa);B.a=head(pb);var gr=.75+.5*wind,near=0;
      function zone(o){c.beginPath();c.ellipse(o.p[0]+cos(o.a)*18*s,o.p[1]+sin(o.a)*18*s,128*s*gr,70*s*gr,o.a,0,7);}
      [A,B].forEach(function(o){zone(o);fill('#ffffff',.09);});
      c.save();zone(A);c.clip();zone(B);fill(MARK,.85);c.restore();
      [A,B].forEach(function(o){zone(o);stroke('#ffffff',1.6,.75);});
      trail(A.p[0],A.p[1],A.a,62*s,.55);trail(B.p[0],B.p[1],B.a,62*s,.55);plan(A.p[0],A.p[1],A.a,62*s,PALE,0);plan(B.p[0],B.p[1],B.a,62*s,'#a9cfe2',1);
      near=clamp(1.25-Math.hypot(A.p[0]-B.p[0],A.p[1]-B.p[1])/(330*s),0,1)*(.6+.4*wind);
      var gx=W<700?18:W*.087,gy=W<700?H-24:H*.84,gw=W<700?W*.5:230*s;text('Collision risk',gx,gy-small()*1.35,small(),'#ffffff');round(gx,gy-5,gw,10,5);fill('#ffffff',.25);round(gx,gy-5,Math.max(10,gw*near),10,5);fill(near>.45?MARK:PALE);
    },
    stackfix:function(){ // questions arrive as barges; strong matches go one way, weak ones the other
      c.fillStyle='#0c3049';c.fillRect(0,0,W,H);var fx=W<700?W*.3:W*.4,y0=H*.5,w=W<700?78*s:104*s,end=W+260*s,rise=H*.27;
      function river(up,x){return y0+(up?-1:1)*rise*span(x,fx,fx+W*.3);}
      function course(up,from){c.beginPath();for(var x=from;x<=end;x+=12)x===from?c.moveTo(x,river(up,x)):c.lineTo(x,river(up,x));}
      for(var i=0;i<46;i++){var hx=hash(i+7)*W,hy=hash(i+77)*H;c.beginPath();c.moveTo(hx-26*s,hy);c.quadraticCurveTo(hx,hy-6*s,hx+26*s,hy);stroke('#5f9cbd',1.2,.13);}
      [0,1].forEach(function(up){course(up,-40);stroke('#5f9cbd',w+9*s,.45);});[0,1].forEach(function(up){course(up,-40);stroke('#1f648b',w);});
      c.lineCap='round';[0,1].forEach(function(up){for(var k=-2;k<=2;k++){c.save();c.translate(0,k*w*.17);c.setLineDash([34*s,(70+20*hash(k+5))*s]);c.lineDashOffset=-t*105*s-k*37*s;course(up,-40);stroke('#cbe7f3',1.7*s,.32);c.restore();}});c.setLineDash([]);
      var names=[['TypeError',1],['New release',0],['KeyError',1],['ImportError',1],['Rare error',0]],gap=(W<700?330:400)*s,tot=gap*5,run=t*(W<700?92:118)*s,L=(W<700?92:104)*s,glow=0,to=1;
      if(tot<end+L*2){tot=Math.ceil((end+L*2)/gap)*gap;}
      for(i=0;i<Math.round(tot/gap);i++){var n=names[i%5],x=((i*gap+run)%tot)-L*1.2,y=river(n[1],x),a=Math.atan2(river(n[1],x+10)-river(n[1],x-10),20),k0=span(x,fx-95*s,fx-15*s),d=1-Math.min(1,Math.abs(x-fx)/(110*s));if(d>glow){glow=d;to=n[1];}
        trail(x,y,a,L*.62,.3);at(x,y,a,1,(function(n,k0){return function(){round(-L*.72,-22*s,L*1.36,44*s,9*s);fill('#04141f',.25);round(-L*.75,-24*s,L*1.4,46*s,9*s);fill(n[1]?PALE:'#ffc98f',1);if(k0<1){round(-L*.75,-24*s,L*1.4,46*s,9*s);fill('#a9cfe2',1-k0);}
          text(n[0],-L*.05,1,Math.max(11.5,15*s),INK,'center',600);};})(n,k0));}
      c.beginPath();c.arc(fx,y0,w*.62,0,7);stroke('#ffffff',2.2,.35+.6*glow);if(glow>.05){c.beginPath();c.arc(fx,y0,w*(.62+.4*(1-glow)),0,7);stroke(to?'#ffffff':'#ffc98f',3,glow);}
      if(glow>.35)chip(to?'Strong match':'Weak match',fx,y0-w*.62-small()*1.6,to?PALE:'#ffc98f',INK,span(glow,.35,.6));
      chip('Its own archive',W-90,river(1,W)-w*.5-small()*1.25,'#0c3049','#ffffff');chip('Live web search',W-90,river(0,W)+w*.5+small()*1.25,'#0c3049','#ffc98f');
    },
    chatpdf:function(){ // pages stream past, one is chosen, the line is found and cited
      var T=9,u=(t%T)/T,go=span(u,0,.34),out=span(u,.88,1),n=Math.floor(t/T);cam=(t*20+go*220+n*300)*s;sky();for(var i=0;i<3;i++)layer(i);shimmer();
      var ph=H*(W<700?.7:.8),pw=ph*.72,gap=pw*1.22,sh=(1-go)*9*gap+-out*3*gap,base=H*.47;
      for(var k=-9;k<=12;k++){var x=X+k*gap+sh-(1-go)*0,me=k===0;if(x<-pw||x>W+pw)continue;var lift=me?span(u,.34,.42)*(1-out):0,z=(me?1:.86)+.0*lift,dy=me?-lift*H*.025:Math.abs(k)*3*s,tilt=(sin(t*1.1+k)*.012)*(1-lift);
        c.globalAlpha=me?1:.5+.5*(1-go)-(.0);at(x,base+dy+sin(t*1.2+k*.9)*4*s*(1-lift),tilt,z,(function(me,k){return function(){
          round(-pw/2+5*s,-ph/2+8*s,pw,ph,4*s);fill('#04141f',.28*c.globalAlpha);round(-pw/2,-ph/2,pw,ph,4*s);c.fillStyle=me?'#ffffff':'#d9eaf3';c.fill();
          var m=pw*.12,lh=ph*.062;rect(-pw/2+m,-ph/2+ph*.085,pw*.42,ph*.026,INK,.8);
          for(var r=0;r<12;r++){if(r===7)continue;rect(-pw/2+m,-ph/2+ph*.17+r*lh,(pw-2*m)*(r%5===4?.55:.88+.12*hash(r+k*7)),ph*.015,INK,.26);}
          var hl=me?span(u,.46,.6)*(1-out):0,ly=-ph/2+ph*.17+7*lh;rect(-pw/2+m-4*s,ly-ph*.02,(pw-2*m+8*s)*hl,ph*.054,'#ffd27d');rect(-pw/2+m,ly,(pw-2*m)*.93,ph*.015,INK,.3+.6*hl);
          c.font='600 '+ph*.034+'px '+FONT;c.fillStyle='rgba(10,36,54,.55)';c.textAlign='center';c.textBaseline='middle';c.fillText('Page '+(17+k),0,ph/2-ph*.055);};})(me,k));c.globalAlpha=1;}
      if(u>.34&&u<.47){var sy=base-ph/2+ph*span(u,.34,.47)*.62;rect(X-pw/2,sy,pw,2.4*s,'#1b6c9c',.8);}
      layer(4);layer(5);
      var on=span(u,.62,.68)*(1-out);if(on>0){var yy=base-H*.025-ph/2+ph*.17+7*ph*.062+ph*.008,ex=X+pw/2,cx=W<700?X:ex+130*s;if(W>=700){c.beginPath();c.moveTo(ex-pw*.12,yy);c.lineTo(cx,yy);stroke('#ffffff',1.8,on);chip('Answer found on page 17',cx+60*s,yy,'#ffd27d',INK,on);}else chip('Answer found on page 17',X,H-small()*1.6,'#ffd27d',INK,on);}
    },
    assurance:function(){ // the same ship, tested in a rising sea
      var auto=.5-.5*cos(t*2*PI/22),v=slider&&slider.dataset.used?slider.value/100:auto;if(slider&&!slider.dataset.used)slider.value=v*100;
      seaNow+=((.55+v*2.5)-seaNow)*Math.min(1,dt*1.6);rough=seaNow;var storm=clamp((rough-1.1)/1.7,0,1);cam=dist+=dt*(70+30*storm)*s;sky(storm);for(var i=0;i<3;i++)layer(i);if(storm<.5)shimmer();
      var b=sail('container',X,1,3),bow=place(b,176,-6),wy=wave(3,bow[0]);wake(b,3,90);
      if(wy<bow[1]+4*s&&rough>1.4&&Math.random()<dt*22)spray(bow[0],bow[1],9,150*Math.min(1.5,rough/2),110);
      layer(3);drops(3);layer(4);layer(5);
      if(storm>.05){c.lineCap='round';c.beginPath();for(i=0;i<130*storm;i++){var x=((hash(i)*(W+200)-t*520*s*(.8+.4*hash(i+2)))%(W+200)+W+200)%(W+200)-100,y=((hash(i+40)*H+t*900*s*(.8+.4*hash(i+2)))%H+H)%H;c.moveTo(x,y);c.lineTo(x-8*s,y+17*s);}stroke('#dcedf5',1.1,.4*storm);}
    },
    about:function(){ // built block by block in a dry dock; the dock floods, the gate drops, she sails out
      var T=19,u=(t%T)/T,m=W<700,x0=W*(m?.47:.31),k=s*(m?.82:1),lev=WAVES[3].b*H,floor=lev+60*k,quay=lev-20*k,xl=x0-198*k,gx=x0+206*k,beam=H*.115,
          flood=Math.max(span(u,.55,.66),1-span(u,.012,.05)),open=Math.max(span(u,.66,.71),1-span(u,0,.014)),rel=clamp((u-.71)/.29,0,1),i;cam=t*24*s;
      sky();for(i=0;i<3;i++)layer(i);shimmer();
      // tower crane on the far quay
      var col='#ffb36b';rect(x0-6*k,beam,12*k,quay-beam,col);for(i=0;i<9;i++){var cy=beam+18*k+i*(quay-beam-18*k)/9;c.beginPath();c.moveTo(x0-6*k,cy);c.lineTo(x0+6*k,cy+(quay-beam)/11);stroke('#b8733a',1.8*k);}
      rect(x0-190*k,beam-8*k,392*k,11*k,col);for(i=0;i<19;i++)rect(x0-184*k+i*20.4*k,beam-5*k,11*k,5*k,'#c9803e',.6);rect(x0-198*k,beam-9*k,24*k,26*k,'#c9803e');
      c.beginPath();c.moveTo(x0-160*k,beam-8*k);c.lineTo(x0,beam-40*k);c.lineTo(x0+168*k,beam-8*k);stroke(col,2.2*k);rect(x0-4*k,beam-42*k,8*k,36*k,col);rect(x0-15*k,beam+5*k,20*k,17*k,'#ffffff');rect(x0-12*k,beam+8*k,14*k,8*k,INK,.8);
      // the dock, cut away
      rect(xl,quay,gx-xl,floor-quay,'#1b3b4e');for(i=1;i<6;i++)rect(xl,quay+i*(floor-quay)/6,gx-xl,1.2*k,'#7fa2b3',.25);rect(-10,quay-5*k,gx+10,6*k,'#9fb9c6');
      for(i=0;i<9;i++)rect(x0+(-150+i*35)*k,floor-9*k,13*k,9*k,'#a57a52');
      var water=floor-(floor-lev)*flood,rest=floor-35*k,x=x0+Math.pow(rel,1.8)*(W+230*k-x0),L=165*k,wa=wave(3,x-L*.8),wb=wave(3,x),wd=wave(3,x+L*.8),out=span(rel,.1,.5),
          fy=water+2*k+((wa+wb*1.4+wd)/3.4-2*k-lev)*out+sin(t*1.5)*1.6*k*flood,y=u<.54?rest:Math.min(rest,fy),p=Math.atan2(wd-wa,L*1.6)*.85*out,ship={x:x,y:y,p:p,k:k,L:L};
      function hull(){shape('M-178 -36L-172 26H146C158 4 166 -20 184 -50L150 -47L140 -36Z','#f6fbfd');shape('M-175 4L-172 26H147Q153 15 158 4Z','#8fb9cd');rect(-120,-41,250,6,'#a9cfe2');for(var h=0;h<6;h++)rect(-112+h*40,-47,31,7,'#5f9cbd');rect(158,-74,2.4,26,'#ffffff');}
      function house(){rect(-164,-104,40,70,'#ffffff');rect(-168,-116,48,13,'#ffffff');windows(-165,-113,9,5,3.6,6,INK);for(var q=0;q<4;q++)windows(-159,-94+q*14,5,7,3.6,5,'#2e6a8c');rect(-160,-142,17,27,'#8fb9cd');rect(-160,-138,17,6,INK);rect(-131,-140,2,25,'#ffffff');rect(-138,-134,16,2,'#ffffff');}
      var step=.074,parts=[[-60,0],[0,60],[-120,-60],[60,120],[-182,-120],[120,190],null],hook=x0-144*k,hookY=beam+34*k,sparks=[];
      if(u<step*7||rel>=0)parts.forEach(function(g,n){var v=(u-n*step)/step;if(v<=0)return;var down=ease(clamp(v/.72,0,1)),mid=g?(g[0]+g[1])/2:-144,top=place(ship,mid,g?-46:-140),dy=(1-down)*(beam+(g?62:44)*k-top[1]);
        if(v<1){hook=top[0];hookY=down<1?top[1]+dy:top[1]-ease((v-.72)/.28)*(top[1]-beam-34*k);}
        c.save();c.translate(0,dy);c.translate(x,y);c.rotate(p);c.scale(k,k);if(g){if(u<step*7){c.beginPath();c.rect(g[0]-.4,-90,g[1]-g[0]+.8,130);c.clip();hull();}else if(n===0)hull();}else house();c.restore();
        if(v<1&&down<1){c.beginPath();c.moveTo(hook-14*k,hookY+2*k);c.lineTo(hook,hookY-16*k);c.lineTo(hook+14*k,hookY+2*k);stroke('#ffffff',1.6*s,.9);}
        if(g&&v>.74&&v<3.2&&u<.54&&hash(Math.floor(t*16)+n*7)>.35)sparks.push(place(ship,g[n%2?0:1],-30+50*hash(Math.floor(t*3)+n)));});
      sparks.forEach(function(q){var r=17*k,g=c.createRadialGradient(q[0],q[1],0,q[0],q[1],r);g.addColorStop(0,'rgba(255,247,214,.95)');g.addColorStop(.25,'rgba(255,200,110,.6)');g.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=g;c.fillRect(q[0]-r,q[1]-r,2*r,2*r);});
      rect(hook-11*k,beam,22*k,9*k,'#ffffff');c.beginPath();c.moveTo(hook,beam+8*k);c.lineTo(hook,hookY-16*k);stroke('#ffffff',1.6*s,.9);
      // water in the dock, then the open sea beyond the gate
      if(flood>0){c.beginPath();c.moveTo(xl,floor);for(i=xl;i<gx;i+=6)c.lineTo(i,water+(1.8*sin(i*.05/s+t*3)*(1-open)*k)+(wave(3,i)-lev)*open*.6);c.lineTo(gx,floor);c.closePath();fill('#2f7da6',.62);}
      c.save();c.beginPath();c.rect(gx,0,W-gx+10,H);c.clip();if(rel>.12&&rel<1)wake(ship,3,50);layer(3);drops(3);layer(4);layer(5);c.restore();
      var gt=quay-12*k+(floor-quay+14*k)*open;rect(gx-5*k,gt,11*k,Math.max(0,floor-gt),col);
      c.fillStyle='#17303f';c.fillRect(-10,floor,gx+16*k,H-floor);c.fillRect(-10,quay,xl+10,H-quay);rect(-10,floor,gx+16*k,2*k,'#9fb9c6',.6);rect(-10,quay-5*k,xl+10,6*k,'#9fb9c6');
    },
    research:function(){ // a voyage past the papers
      cam=t*92*s;sky();layer(0);layer(1);shimmer();
      var marks=[['2022','Welds under fatigue'],['2024','AI in shipping, a review'],['2025','Collision risk'],['2026','Unusual ship behaviour']],gap=Math.max(W<700?300:430*s,W*.36),par=WAVES[2].p,tot=gap*4;
      for(var i=0;i<4;i++){var x=((i*gap+W*.62-cam*par)%tot+tot)%tot;if(x>tot-160)x-=tot;if(x>W+170)continue;var y=wave(2,x),z=small(),ty=H*.12;
        at(x,y,sin(t*1.1+i)*.03,s*.95,function(){shape('M-15 8L-7 -92H7L15 8Z','#ffffff');shape('M-12.4 -24L-10.2 -48H10.2L12.4 -24Z','#e8739f');shape('M-8.6 -70L-7.6 -84H7.6L8.6 -70Z','#e8739f');rect(-10,-97,20,5,INK);rect(-6,-110,12,13,'#fff1c4');shape('M-9 -110L0 -119L9 -110Z',INK);});
        var bl=.35+.65*Math.max(0,sin(t*2.2+i*1.6)),lx=x,lyy=y-104*s;var g=c.createRadialGradient(lx,lyy,0,lx,lyy,46*s);g.addColorStop(0,'rgba(255,241,196,'+.75*bl+')');g.addColorStop(1,'rgba(255,241,196,0)');c.fillStyle=g;c.fillRect(lx-50*s,lyy-50*s,100*s,100*s);
        text(marks[i][0],x,ty,W<700?22:30*Math.min(1,s),'#ffffff','center',600);text(marks[i][1],x,ty+(W<700?22:30),z,'#ffffff','center',400,.92);}
      layer(2);var b=sail('container',W<700?X:W*.42,.82,3);wake(b,3,100);layer(3);drops(3);layer(4);layer(5);
    }
  };
  var seaNow=.55,dist=0,START={navisight:8,fides:4.6,marivision:2.2,scre:5.6,stackfix:6,chatpdf:6.6,assurance:7,about:5.6,research:4};
  function paint(){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.lineJoin='round';rough=1;c.save();(scene[kind]||scene.research)();c.restore();}
  function size(){dpr=Math.min(W<700?2:1.75,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);s=Math.min(H/420,W/470);X=W*(W<700?.5:.56);foam=[];paint();}
  function tick(now){dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;paint();dt=0;frame=requestAnimationFrame(tick);}
  function go(){cancelAnimationFrame(frame);if(!paused&&seen&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}if(btn)btn.textContent=paused?'Play the scene':'Pause the scene';}
  t=START[kind]||0;if(kind==='assurance')seaNow=1.6;size();if(document.fonts&&document.fonts.load)document.fonts.load('600 16px Schibsted').then(paint,function(){});
  if(btn){btn.hidden=false;btn.addEventListener('click',function(){paused=!paused;try{localStorage.setItem('motion',paused?'off':'on');}catch(e){}go();});}
  if(slider)slider.addEventListener('input',function(){slider.dataset.used='1';if(paused){seaNow=.55+slider.value/100*2.5;paint();}});
  var was=0;addEventListener('resize',function(){if(cv.clientWidth!==was){was=cv.clientWidth;size();}});document.addEventListener('visibilitychange',go);
  still.addEventListener('change',function(){paused=still.matches;go();});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;go();}).observe(cv);
  go();
})();
