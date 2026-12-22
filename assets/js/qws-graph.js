/* The graph of lab/qws.html, tab 4.12, for any page: <figure data-qws-graph></figure> and this script.
   The drawing code is the same text as in lab/qws.html; a test compares the two. */
(function(){
  var fig=document.querySelector('[data-qws-graph]'); if(!fig) return;
  fig.innerHTML='<div role="group" aria-label="Graph view" style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px">'+
    '<button type="button" class="qg-btn" data-mode="curve" aria-pressed="false">The curve &middot; Shor</button>'+
    '<button type="button" class="qg-btn" data-mode="wave" aria-pressed="false">The waves &middot; QWS (TP&ndash;TT&ndash;TF)</button>'+
    '<button type="button" class="qg-btn" data-mode="bridge" aria-pressed="true">P = BQP &rarr; QWS</button>'+
    '<button type="button" class="qg-btn" data-mode="dynamics" aria-pressed="false">The sphere &middot; dynamics</button>'+
    '<button type="button" class="qg-btn" data-act="pause" aria-pressed="false">Pause</button></div>'+
    '<canvas id="qg" width="960" height="620" role="img" aria-label="Views of one idea: the elliptic curve of Shor with point addition; the QWS waves with past, present and future epochs and WEN points; a bridge that builds Shor first, then dissolves it into the WEN waves; and a sphere of seven great circles." style="width:100%;height:auto;border-radius:12px;background:#0b0f1c;display:block"></canvas>'+
    '<figcaption id="qg-cap" style="font-size:12.5px;color:var(--ink-dim,#9aa3b8);margin-top:6px"></figcaption>'+
    '<style>.qg-btn{font:inherit;font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid var(--panel-line,#2a3350);background:transparent;color:inherit;cursor:pointer}.qg-btn[aria-pressed="true"]{border-color:var(--teal,#5eeae0);color:var(--teal,#5eeae0)}</style>';
  var cvEl=document.getElementById('qg'); if(!cvEl.getContext) return;
// Shared graph core: modes 'curve' (Shor), 'wave' (QWS TP-TT-TF), 'bridge' (P=BQP -> QWS)
var cv=document.getElementById('qg'),cx=cv.getContext('2d'),W,H,SC;
function qgsetup(lw,lh,sc){W=lw;H=lh;SC=sc||1;cv.width=lw*SC;cv.height=lh*SC;cx.setTransform(SC,0,0,SC,0,0);}
var TEAL='#5eeae0',AMBER='#ffcd6e',ROSE='#ff8a8a',INK='#e8ecf5',DIM='rgba(232,236,245,.30)',FAINT='rgba(232,236,245,.14)';
function bg(){cx.fillStyle='#0b0f1c';cx.fillRect(0,0,W,H);}
function tt(t,x,y,c,s,wgt){cx.font=(wgt||'700')+' '+(s||22)+'px Inter,system-ui,sans-serif';cx.fillStyle=c;cx.fillText(t,x,y);}
// ---------- CURVE (real addition) ----------
function fR(x){return x*x*x+7;} var XMIN=-Math.cbrt(7);
var cX0=-3.2,cX1=4.2,cY0=-9,cY1=9;
function cpx(x){return (x-cX0)/(cX1-cX0)*W;} function cpy(y){return H-(y-cY0)/(cY1-cY0)*H;}
var Pp={x:-1.85},Qq={x:0};
function curveDraw(t){
  bg();
  Pp.y=Math.sqrt(fR(Pp.x));Qq.y=Math.sqrt(fR(Qq.x));
  var sl=(Qq.y-Pp.y)/(Qq.x-Pp.x),x3=sl*sl-Pp.x-Qq.x,y3=sl*(Pp.x-x3)-Pp.y,R3={x:x3,y:-y3},S={x:x3,y:y3};
  cx.strokeStyle=FAINT;cx.lineWidth=1;for(var gx=Math.ceil(cX0);gx<=cX1;gx++){cx.beginPath();cx.moveTo(cpx(gx),0);cx.lineTo(cpx(gx),H);cx.stroke();}
  for(var gy=-9;gy<=9;gy+=3){cx.beginPath();cx.moveTo(0,cpy(gy));cx.lineTo(W,cpy(gy));cx.stroke();}
  var T=t%9,fr=Math.min(1,T/1.4);
  cx.strokeStyle=TEAL;cx.lineWidth=3.5;cx.shadowColor=TEAL;cx.shadowBlur=12;var n=600,end=Math.max(2,Math.floor(n*fr));
  [1,-1].forEach(function(sg){cx.beginPath();for(var i=0;i<=end;i++){var x=XMIN+(cX1-XMIN)*Math.pow(i/n,1.6);var y=sg*Math.sqrt(Math.max(0,fR(x)));if(i===0)cx.moveTo(cpx(x),cpy(y));else cx.lineTo(cpx(x),cpy(y));}cx.stroke();});cx.shadowBlur=0;
  function dot(p,c,l,r){cx.fillStyle=c;cx.shadowColor=c;cx.shadowBlur=14;cx.beginPath();cx.arc(cpx(p.x),cpy(p.y),r||8,0,7);cx.fill();cx.shadowBlur=0;if(l){tt(l,cpx(p.x)+12,cpy(p.y)-12,c,22);}}
  if(T>1.4)dot(Pp,AMBER,'P');if(T>1.9)dot(Qq,AMBER,'Q');
  var A={x:Pp.x-0.5,y:Pp.y-0.5*sl};
  if(T>2.4){var k=Math.min(1,(T-2.4)/1.4);cx.strokeStyle='rgba(232,236,245,.6)';cx.lineWidth=2.5;cx.beginPath();cx.moveTo(cpx(A.x),cpy(A.y));cx.lineTo(cpx(A.x+(R3.x+0.4-A.x)*k),cpy(A.y+(R3.y+0.4*sl-A.y)*k));cx.stroke();}
  if(T>3.9)dot(R3,ROSE,'−(P+Q)',7);
  if(T>4.5){cx.strokeStyle=ROSE;cx.lineWidth=2.5;cx.setLineDash([7,7]);cx.beginPath();cx.moveTo(cpx(R3.x),cpy(R3.y));var k2=Math.min(1,(T-4.5)/1);cx.lineTo(cpx(R3.x),cpy(R3.y+(S.y-R3.y)*k2));cx.stroke();cx.setLineDash([]);}
  if(T>5.6)dot(S,'#fff','P + Q',10);
  tt('y² = x³ + 7',24,40,INK,26);
  tt('Shor · one rule, repeated = k·G (fast) · reversing it = the discrete log (hard)',24,H-22,'rgba(232,236,245,.65)',16,'500');
}
// ---------- FIELD (for bridge phase 1) ----------
var P97=97,PTS=[],MULT=[];
for(var x=0;x<P97;x++)for(var y=0;y<P97;y++)if((y*y-(x*x*x+7))%P97===0)PTS.push([x,y]);
function inv(a){a=((a%P97)+P97)%P97;var r=1,e=P97-2,b=a;while(e){if(e&1)r=r*b%P97;b=b*b%P97;e>>=1;}return r;}
function padd(A,B){if(!A)return B;if(!B)return A;if(A[0]===B[0]&&(A[1]+B[1])%P97===0)return null;var m=A[0]===B[0]?(3*A[0]*A[0])*inv(2*A[1])%P97:((B[1]-A[1])%P97+P97)*inv(((B[0]-A[0])%P97+P97))%P97;var x3=((m*m-A[0]-B[0])%P97+2*P97)%P97;var y3=((m*(A[0]-x3)-A[1])%P97+P97*P97)%P97;return [x3,y3];}
var Gp=PTS.filter(function(q){return q[1]!==0;})[3],cur=Gp;while(cur&&MULT.length<60){MULT.push(cur);cur=padd(cur,Gp);}
var FM=44;function fpx(x){return FM+x*(W-2*FM)/(P97-1);} function fpy(y){return H-FM-y*(H-2*FM-30)/(P97-1);}
// ---------- WAVE (QWS) ----------
function waveDraw(t,alpha,collapse){
  var CXv=W*0.40,CYv=H*0.54,RMAX=Math.min(W,H)*0.74;
  var WP=[{a:-2.5,r:0.30},{a:-1.75,r:0.52},{a:-1.05,r:0.42},{a:-0.35,r:0.62},{a:0.5,r:0.36},{a:1.15,r:0.66},{a:2.0,r:0.5},{a:2.7,r:0.6}];
  function ring(r,st,w,dash){cx.globalAlpha=alpha;cx.strokeStyle=st;cx.lineWidth=w;cx.setLineDash(dash||[]);cx.beginPath();cx.arc(CXv,CYv,r,0,7);cx.stroke();cx.setLineDash([]);cx.globalAlpha=1;}
  var EP=2.4,phase=(t/EP),settled=Math.floor(phase);
  for(var k=settled+1;k<=settled+4;k++){var r=(k-phase+1)*(RMAX/5);if(r>0&&r<RMAX*1.1)ring(r,FAINT,1,[5,7]);}
  for(var k=1;k<=settled+1;k++){var isNow=(k===settled+1);var rr=isNow?((phase-settled))*(RMAX/5)+settled*(RMAX/5):k*(RMAX/5);ring(Math.min(rr,RMAX),isNow?'rgba(94,234,224,.9)':DIM,isNow?2.5:1.3);}
  cx.globalAlpha=alpha;
  WP.forEach(function(p){var pr=p.r*RMAX,x=CXv+Math.cos(p.a)*pr,y=CYv+Math.sin(p.a)*pr,born=p.r*5;
    if(collapse){x=CXv+(x-CXv)*collapse;y=CYv+(y-CYv)*collapse;}
    if(phase>born||collapse){cx.strokeStyle='rgba(232,236,245,.18)';cx.lineWidth=1;cx.beginPath();cx.moveTo(CXv,CYv);cx.lineTo(x,y);cx.stroke();
      for(var i=0;i<3;i++){var a=p.a+Math.PI*0.5+(i-1)*0.26;cx.strokeStyle='rgba(94,234,224,.55)';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+Math.cos(a)*14,y+Math.sin(a)*14);cx.stroke();}
      cx.fillStyle=TEAL;cx.shadowColor=TEAL;cx.shadowBlur=10;cx.beginPath();cx.arc(x,y,6,0,7);cx.fill();cx.shadowBlur=0;}});
  // lemniscate
  cx.strokeStyle='rgba(94,234,224,.8)';cx.lineWidth=2.5;cx.beginPath();var Al=RMAX*0.26;
  for(var i=0;i<=120;i++){var th=i/120*2*Math.PI,d=1+Math.sin(th)*Math.sin(th),x=CXv+Al*Math.cos(th)/d,y=CYv+Al*Math.sin(th)*Math.cos(th)/d;if(i===0)cx.moveTo(x,y);else cx.lineTo(x,y);}cx.stroke();
  var th=(t*0.9)%(2*Math.PI),d=1+Math.sin(th)*Math.sin(th);cx.fillStyle=AMBER;cx.beginPath();cx.arc(CXv+Al*Math.cos(th)/d,CYv+Al*Math.sin(th)*Math.cos(th)/d,5,0,7);cx.fill();
  cx.fillStyle=INK;cx.beginPath();cx.arc(CXv,CYv,8,0,7);cx.fill();cx.globalAlpha=1;
  if(alpha>0.6){tt('TP · settled',20,H-54,'rgba(232,236,245,.75)',15,'600');tt('TT · the wave now',20,H-32,'rgba(94,234,224,.95)',15,'600');tt('TF · not yet reached',20,H-10,'rgba(232,236,245,.45)',15,'600');}
}
function waveMode(t){bg();waveDraw(t,1,0);tt('QWS · TP–TT–TF',W-230,34,AMBER,18,'700');}
// ---------- BRIDGE: field (Shor) -> collapse -> waves (QWS) ----------
function bridgeDraw(t){
  var T=t%13;
  bg();
  if(T<5){ // field jumps
    var n=Math.min(MULT.length,1+Math.floor(T*4.5));
    cx.fillStyle='rgba(232,236,245,.35)';PTS.forEach(function(q){cx.beginPath();cx.arc(fpx(q[0]),fpy(q[1]),3.5,0,7);cx.fill();});
    cx.lineWidth=2;for(var i=1;i<n;i++){cx.strokeStyle='rgba(94,234,224,'+(0.15+0.65*i/n)+')';cx.beginPath();cx.moveTo(fpx(MULT[i-1][0]),fpy(MULT[i-1][1]));cx.lineTo(fpx(MULT[i][0]),fpy(MULT[i][1]));cx.stroke();}
    for(var j=0;j<n;j++){var q=MULT[j];cx.fillStyle=j===n-1?AMBER:TEAL;cx.shadowColor=cx.fillStyle;cx.shadowBlur=j===n-1?16:6;cx.beginPath();cx.arc(fpx(q[0]),fpy(q[1]),j===n-1?9:5,0,7);cx.fill();}cx.shadowBlur=0;
    tt('Shor · k·G on the curve',24,40,INK,24);
    tt('if P = BQP, this one-way step is no longer one-way',24,H-20,'rgba(255,138,138,.9)',17,'600');
  } else if(T<6.6){ // collapse toward centre
    var c=1-(T-5)/1.6; // 1 -> 0
    var CXv=W*0.40,CYv=H*0.54;
    cx.fillStyle='rgba(232,236,245,.2)';PTS.forEach(function(q){var x=fpx(q[0]),y=fpy(q[1]);x=CXv+(x-CXv)*c;y=CYv+(y-CYv)*c;cx.beginPath();cx.arc(x,y,3,0,7);cx.fill();});
    cx.fillStyle=AMBER;cx.beginPath();cx.arc(CXv,CYv,8,0,7);cx.fill();
    tt('the curve falls — but what has no key cannot fall',24,H-20,'rgba(232,236,245,.75)',17,'600');
  } else { // waves grow (QWS)
    var tw=T-6.6, a=Math.min(1,tw/1.2);
    waveDraw(tw,a,0);
    tt('WEN · QWS — facts with no key, untouched in any world',24,44,'rgba(94,234,224,.95)',18,'700');
    tt('QWS · TP–TT–TF',W-230,34,AMBER,18,'700');
  }
}
// ---------- DYNAMICS (sphere: great circles, real intersections, conditional expansion) ----------
function cr3(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function nz3(a){var m=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/m,a[1]/m,a[2]/m];}
function dt3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function ad3(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function sc3(a,s){return[a[0]*s,a[1]*s,a[2]*s];}
function rot3(v,ax,d){return ad3(ad3(sc3(v,Math.cos(d)),sc3(cr3(ax,v),Math.sin(d))),sc3(ax,dt3(ax,v)*(1-Math.cos(d))));}
var NK3=[],BAS3=[],OM3=[0.17,0.2404,0.2252,0.19,0.3354,0.3175,0.1817];
(function(){var k,th,ph,n,a;for(k=0;k<7;k++){th=k*2*Math.PI/7;ph=0.9+0.5*Math.sin(k*1.3);NK3.push(nz3([Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)]));}
for(k=0;k<7;k++){n=NK3[k];a=Math.abs(n[1])<0.9?cr3(n,[0,1,0]):cr3(n,[1,0,0]);a=nz3(a);BAS3.push([a,nz3(cr3(n,a))]);}})();
var XS3=[];(function(){var i,j,d;for(i=0;i<7;i++)for(j=i+1;j<7;j++){d=nz3(cr3(NK3[i],NK3[j]));XS3.push(d);XS3.push(sc3(d,-1));}})();
var OCTV=[[0,1,0],[0,-1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];
var CYAN='127,212,255';
function dynamicsDraw(t){
  bg();
  var CX=W/2,CY=H*0.52,Rs=Math.min(W,H)*0.37,EE=0.52;
  function P3(v){var y1=v[1]*Math.cos(EE)-v[2]*Math.sin(EE),z1=v[1]*Math.sin(EE)+v[2]*Math.cos(EE);return[CX+v[0]*Rs,CY-y1*Rs,z1];}
  function circ(a,b,baseA,col,wd,scl){var f=1,s,tt2,u,p,al;cx.lineWidth=wd;cx.beginPath();for(s=0;s<=56;s++){tt2=s/56*2*Math.PI;u=ad3(sc3(a,Math.cos(tt2)),sc3(b,Math.sin(tt2)));if(scl)u=sc3(u,scl);p=P3(u);al=baseA*(0.45+0.5*(p[2]*0.5+0.5));cx.strokeStyle='rgba('+col+','+al.toFixed(3)+')';if(f){cx.moveTo(p[0],p[1]);f=0;}else cx.lineTo(p[0],p[1]);}cx.stroke();}
  var PU=0.5+0.5*Math.sin(t*2.0),k,m,i;
  // faint sphere wireframe (volume)
  for(m=0;m<3;m++){var thm=m*Math.PI/3;circ([Math.cos(thm),0,Math.sin(thm)],[0,1,0],0.5,CYAN,0.6,1);}
  for(var li=0;li<2;li++){var lat=li?-0.5:0.5,rr=Math.sqrt(1-lat*lat),f2=1,s2,p2;cx.lineWidth=0.6;cx.beginPath();for(s2=0;s2<=56;s2++){var a2=s2/56*2*Math.PI,pp=P3([rr*Math.cos(a2),lat,rr*Math.sin(a2)]);if(f2){cx.moveTo(pp[0],pp[1]);f2=0;}else cx.lineTo(pp[0],pp[1]);}cx.strokeStyle='rgba(232,236,245,0.05)';cx.stroke();}
  // conditional expansion: every circle pulses copies outward, tilting into other planes
  for(k=0;k<7;k++){var a=BAS3[k][0],b=BAS3[k][1];for(m=0;m<3;m++){var ph=((t/3.2)+m/3+k*0.09)%1,scl=1+ph*0.72,al=0.34*(1-ph);circ(nz3(rot3(a,a,ph*0.6)),nz3(rot3(b,a,ph*0.6)),al,CYAN,1.0,scl);}}
  // inscribed octahedron (teal) — the volume
  var E4=[2,3,4,5];cx.strokeStyle='rgba(94,234,224,0.45)';cx.lineWidth=1.6;
  for(i=0;i<4;i++){var A=P3(OCTV[E4[i]]),B=P3(OCTV[E4[(i+1)%4]]);cx.beginPath();cx.moveTo(A[0],A[1]);cx.lineTo(B[0],B[1]);cx.stroke();}
  for(var pl=0;pl<2;pl++)for(i=0;i<4;i++){var A2=P3(OCTV[pl]),B2=P3(OCTV[E4[i]]);cx.beginPath();cx.moveTo(A2[0],A2[1]);cx.lineTo(B2[0],B2[1]);cx.stroke();}
  // seven great circles
  for(k=0;k<7;k++)circ(BAS3[k][0],BAS3[k][1],0.85,CYAN,1.0,1);
  // 42 real intersection stars
  for(i=0;i<XS3.length;i++){var sp=P3(XS3[i]),fr=sp[2]>0,tw=0.4+0.6*Math.abs(Math.sin(t*1.3+i));cx.globalAlpha=(fr?0.95:0.3)*tw;cx.fillStyle='#fff';cx.beginPath();cx.arc(sp[0],sp[1],fr?1.7:1.0,0,7);cx.fill();}cx.globalAlpha=1;
  // seven points: six fan + one always along its circle; wavefront lengthening
  for(k=0;k<7;k++){var s=OM3[k]*t*6,aa=BAS3[k][0],bb=BAS3[k][1];
    var Pk=nz3(ad3(sc3(aa,Math.cos(s)),sc3(bb,Math.sin(s)))),Tg=nz3(ad3(sc3(aa,-Math.sin(s)),sc3(bb,Math.cos(s))));
    var pk=P3(Pk),front=pk[2]>0,cap=((t*0.25)%1)*Math.PI,polar=Math.acos(Pk[1]),hit=Math.max(0,1-Math.abs(polar-cap)/0.22);
    // the vector ALWAYS along its circle (geodesic arc)
    cx.strokeStyle='rgba(255,205,110,'+(0.6+0.3*hit).toFixed(2)+')';cx.lineWidth=2.0;cx.beginPath();var f3=1,q;for(q=0;q<=14;q++){var ss=s+q/14*0.8,u3=nz3(ad3(sc3(aa,Math.cos(ss)),sc3(bb,Math.sin(ss)))),p3=P3(u3);if(f3){cx.moveTo(p3[0],p3[1]);f3=0;}else cx.lineTo(p3[0],p3[1]);}cx.stroke();
    // six fan vectors in the tangent plane (pulsing)
    var u1=Tg,u2=nz3(cr3(Pk,Tg)),j;for(j=0;j<6;j++){var ang=-1.25+j*0.5,len=(0.14+0.06*Math.sin(t*(1.7+0.37*j)+k))*(1+2.4*hit),dir=nz3(ad3(sc3(u1,Math.cos(ang)),sc3(u2,Math.sin(ang)))),ev=nz3(ad3(Pk,sc3(dir,Math.max(0.05,len)))),pe=P3(ev);cx.strokeStyle=hit>0.05?('rgba(255,205,110,'+(0.4+0.5*hit).toFixed(2)+')'):'rgba(127,212,255,0.4)';cx.lineWidth=hit>0.05?1.3:0.9;cx.beginPath();cx.moveTo(pk[0],pk[1]);cx.lineTo(pe[0],pe[1]);cx.stroke();}
    cx.fillStyle=AMBER;cx.shadowColor=AMBER;cx.shadowBlur=(front?9:4)+9*hit;cx.globalAlpha=front?1:0.5;cx.beginPath();cx.arc(pk[0],pk[1],3.6+2*hit,0,7);cx.fill();cx.shadowBlur=0;cx.globalAlpha=1;}
  // energy descending the polar axis (two lines)
  var NP=P3([0,1,0]),SP=P3([0,-1,0]),dxs=[-5,5],di,mm;
  for(di=0;di<2;di++){var dx=dxs[di];cx.strokeStyle='rgba(255,178,74,0.22)';cx.lineWidth=1.3;cx.beginPath();cx.moveTo(NP[0]+dx,NP[1]);cx.lineTo(SP[0]+dx,SP[1]);cx.stroke();for(mm=0;mm<4;mm++){var php=((t*0.33)+mm/4)%1,yy=NP[1]+php*(SP[1]-NP[1]),xx=NP[0]+php*(SP[0]-NP[0]),av=Math.sin(php*Math.PI);cx.fillStyle='rgba(255,178,74,'+(0.9*av).toFixed(2)+')';cx.shadowColor='#ffb24a';cx.shadowBlur=9;cx.beginPath();cx.arc(xx+dx,yy,2.8,0,7);cx.fill();cx.shadowBlur=0;}}
  // centre value
  cx.strokeStyle='rgba(94,234,224,'+(0.55+0.35*PU).toFixed(2)+')';cx.lineWidth=2;cx.beginPath();cx.ellipse(CX,CY,20+7*PU,(20+7*PU)*0.5,0,0,7);cx.stroke();
  cx.fillStyle='#fff';cx.shadowColor='#fff';cx.shadowBlur=16+10*PU;cx.beginPath();cx.arc(CX,CY,5+1.3*PU,0,7);cx.fill();cx.shadowBlur=0;
  tt('Dynamics · the sphere · a lens',24,36,INK,20);
  tt('7 great circles · 42 real intersections · one vector always along the circle · conditional expansion',24,H-20,'rgba(232,236,245,.6)',14,'500');
}
function qgDraw(mode,t){ if(mode==='curve')curveDraw(t); else if(mode==='wave')waveMode(t); else if(mode==='dynamics')dynamicsDraw(t); else bridgeDraw(t); }

  var mode='bridge', paused=false, t0=null, raf=null;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CAP={curve:'Over the real numbers: the one rule every elliptic-curve signature is built from — a line through two points, a third point, a reflection. Forward (k·G) is cheap; reversing it is the discrete logarithm Shor solves.',
           wave:'The QWS reading: epochs of reachable knowledge spread outward and only ever widen. TP settled, TT the present edge, TF not yet reached; a WEN point rests on a settled epoch and divides into roots — a fixed fact, distributed.',
           bridge:'P = BQP → QWS. First Shor is built on the curve; if P = BQP the one-way step is no longer one-way and the curve falls. Then it dissolves into the WEN waves: facts with no key, untouched in any world. A reading, not a measurement.',
           dynamics:'Dynamics on a sphere: seven great circles, each carrying a point that fires seven vectors — one always along its own circle. The circles meet in 42 real intersections (the stars) and cut the sphere into 44 cells; all of them pulse a conditional expansion into other planes. Geometry used as a lens — it shows time, movement and growth and changes nothing in the formulas.'};
  function each(q,f){[].forEach.call(fig.querySelectorAll(q),f);}
  var pb=fig.querySelector('[data-act]');
  function frame(ts){if(t0===null)t0=ts;qgDraw(mode,(ts-t0)/1000);if(!paused&&!reduce)raf=requestAnimationFrame(frame);}
  function start(){cancelAnimationFrame(raf);qgsetup(960,620,Math.min(2,window.devicePixelRatio||1));t0=null;if(reduce)qgDraw(mode,mode==='dynamics'?2:(mode==='bridge'?9.5:(mode==='wave'?9:4)));else raf=requestAnimationFrame(frame);document.getElementById('qg-cap').textContent=CAP[mode];}
  each('.qg-btn[data-mode]',function(b){b.addEventListener('click',function(){mode=b.getAttribute('data-mode');each('.qg-btn[data-mode]',function(o){o.setAttribute('aria-pressed',o===b?'true':'false');});paused=false;pb.textContent='Pause';pb.setAttribute('aria-pressed','false');start();});});
  pb.addEventListener('click',function(){paused=!paused;pb.textContent=paused?'Play':'Pause';pb.setAttribute('aria-pressed',paused?'true':'false');if(!paused&&!reduce){t0=null;raf=requestAnimationFrame(frame);}});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!paused)start();else cancelAnimationFrame(raf);});}).observe(cvEl);
  start(); window.qwsGraphDraw=function(m,t){paused=true;cancelAnimationFrame(raf);qgDraw(m,t);}; // for stills
})();
