// Standalone articulated mesh renderer. No external dependencies.
(()=>{
const canvas=document.querySelector('#tars-model'),ctx=canvas.getContext('2d');
if(!ctx)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pi=Math.PI, mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const rx=(p,a)=>[p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];
const ry=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const rz=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const normalize=a=>a.map(v=>v/(Math.hypot(...a)||1));
const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const light=normalize([-3,-5,8]);
const grain=document.createElement('canvas');grain.width=128;grain.height=128;const gc=grain.getContext('2d');let seed=73;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};for(let x=0;x<128;x++){const a=rand();gc.fillStyle=a>.5?'rgba(255,255,255,'+((a-.5)*.20)+')':'rgba(0,0,0,'+((.5-a)*.20)+')';gc.fillRect(x,0,1,128);}for(let j=0;j<3500;j++){gc.fillStyle=rand()>.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)';gc.fillRect(rand()*128,rand()*128,1,1+rand()*5);}
let start=null;
function render(now){
 if(!canvas.isConnected)return;
 if(location.hash!=='#about') {start=null;return;}
 if(!reduced)pending=requestAnimationFrame(render);
 if(start===null)start=now;
 const dpr=Math.min(3,devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const time=reduced?0:((now-start)/1000)%12;
 // Two locomotion clips and a four-arm tumbling clip, blended at neutral endpoints.
 const mode=Math.floor(time/4),p=(time%4)/4,blend=ease(p/.16)*ease((1-p)/.16);
 const phase=p*4*pi, swing=Math.sin(phase)*blend;
 const stride=Math.sin(phase), lift=Math.abs(stride)*blend;
 const spin=mode===2?2*pi*(p-Math.sin(2*pi*p)/(2*pi)):0;
 const open=mode===2?Math.sin(pi*p)**2:0;
 const yaw=0;
 const global=v=>rx(v,.12-spin);
 const polys=[];
 let front=null;
 const project=v=>{const advance=0;const k=Math.min(w/5.5,h/7.1)*12/(12-v[2]-advance);return [w/2+v[0]*k,h/2+v[1]*k]};
 function poly(points,color,detail=false){
  const v=points.map(global),n=normalize(cross(sub(v[1],v[0]),sub(v[2],v[0])));
  if(!detail && n[2]<=0)return;
  const shade=detail?1:.34+.58*Math.max(0,dot(n,light))+.22*Math.pow(Math.max(0,dot(n,normalize([-1,-2,5]))),8);
  const item={v,z:v.reduce((s,q)=>s+q[2],0)/v.length,color:color.map(x=>Math.min(255,Math.round(x*shade))),detail,decals:[]};
  if(detail){if(front)front.decals.push(item);return;}
  polys.push(item);return item;
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.82;
  const outer=i===0||i===3;
  // Paired gait: outer pair advances together, then inner pair.
  // Sequential gait: each of the four columns advances a quarter-cycle apart.
  const gaitPhase=(mode===1?phase*1.5:phase)-(mode===0?(outer?0:pi):i*pi/2);
  const strideAngle=Math.sin(gaitPhase)*blend;
  const a=mode===2?0:mode===1?.37*Math.sin(gaitPhase)*blend:.64*strideAngle;
  const step=mode===2?0:Math.max(0,Math.cos(gaitPhase))*blend;
  const radial=mode===2?[1.32,-.68,.68,-1.32][i]*open:0;
  const center=[x,mode===2?0:mode===1?2.65*(1-Math.cos(a))-step*.12:-lift*.10-step*.20,mode===2?[.24,-.38,.38,-.24][i]*open:mode===1?2.65*Math.sin(a):Math.sin(a)*.48];
  const local=v=>add(rx(v,a+radial),center);
  const X=.395,Y=2.65,Z=.36;
  const verts=[[-X,-Y,-Z],[X,-Y,-Z],[X,Y,-Z],[-X,Y,-Z],[-X,-Y,Z],[X,-Y,Z],[X,Y,Z],[-X,Y,Z]].map(local);
  front=null;
  faces.forEach((f,j)=>{const face=poly(f.map(k=>verts[k]),j===1?[194,195,197]:[139,141,145]);if(j===1)front=face;});
  const panel=(x0,y0,x1,y1,color,z=.366)=>poly([[x0,y0,Z],[x1,y0,Z],[x1,y1,Z],[x0,y1,Z]].map(local),color,true);
  for(const y of [-1.95,-1.12,.2,1.32,2.05])panel(-X,y,X,y+.018,[95,99,105]);
  for(let j=0;j<36;j++){const xx=-.37+j*.0205;const k=145+Math.round(26*(.5+.5*Math.sin(j*17.1)));panel(xx,-2.63,xx+.003,2.63,[k,k+2,k+4],.361);}
  panel(-.395,-2.65,-.375,2.65,[208,211,214],.363);
  panel(.375,-2.65,.395,2.65,[85,89,94]);
  panel(-.375,-2.65,.375,-2.62,[224,225,227]);
  panel(-.375,2.62,.375,2.65,[77,80,84]);
  if(i===1||i===2){
   panel(-.37,-1.88,.37,-.91,[89,91,94]);
   panel(-.35,-1.86,.35,-.93,[40,43,46]);
   panel(-.33,-1.83,.33,-.96,[9,16,20],.371);
   panel(-.32,-1.82,.32,-1.80,[79,91,98]);
   panel(-.32,-.99,.32,-.97,[32,45,49]);
   for(let j=0;j<5;j++)panel(-.27,-1.70+j*.12,-.27+(.26+.15*Math.sin(j*2+i)),-1.66+j*.12,i===1?[53,149,190]:[61,170,132],.374);
   panel(-.34,1.37,.34,2.02,[48,51,56]);
   panel(-.28,1.43,.28,1.96,[29,32,36],.374);
  }
  if(i===1){
   // Gold stencil lettering as mesh decals.
   const letters=[[[0,0,3,0],[1,0,1,4]],[[0,4,0,0],[0,0,3,0],[3,0,3,4],[0,2,3,2]],[[0,4,0,0],[0,0,3,0],[3,0,3,2],[0,2,3,2],[1,2,3,4]],[[0,0,3,0],[0,0,0,2],[0,2,3,2],[3,2,3,4],[0,4,3,4]]];
   letters.forEach((lines,j)=>lines.forEach(([a,b,c,d])=>{const k=.095,x0=-.26,y0=-.65+j*.43;const dx=c-a,dy=d-b,len=Math.hypot(dx,dy)||1,ox=-dy/len*.027,oy=dx/len*.027;poly([[x0+a*k+ox,y0+b*k+oy,.375],[x0+c*k+ox,y0+d*k+oy,.375],[x0+c*k-ox,y0+d*k-oy,.375],[x0+a*k-ox,y0+b*k-oy,.375]].reverse().map(local),[172,134,77],true)}));
  }
 }
 polys.sort((a,b)=>a.z-b.z);
 for(const f of polys){ctx.beginPath();f.v.forEach((v,i)=>{const q=project(v);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();if(f.detail){ctx.fillStyle='rgb('+f.color.join(',')+')';}else{const q=f.v.map(project),xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);const g=ctx.createLinearGradient(Math.min(...xs),Math.min(...ys),Math.max(...xs)+.01,Math.max(...ys)+.01);for(const [at,k] of [[0,.72],[.18,1.16],[.42,.91],[.65,1.24],[1,.75]])g.addColorStop(at,'rgb('+f.color.map(v=>Math.min(255,Math.round(v*k))).join(',')+')');ctx.fillStyle=g;}ctx.fill();
 if(!f.detail){ctx.save();ctx.clip();const pattern=ctx.createPattern(grain,'repeat');if(pattern){ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);}ctx.restore();}
 if(f.decals.length){ctx.save();ctx.clip();for(const d of f.decals){ctx.beginPath();d.v.forEach((v,i)=>{const q=project(v);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();ctx.fillStyle='rgb('+d.color.join(',')+')';ctx.fill();}ctx.restore();}
 }
}
let pending;
function restart(){
 cancelAnimationFrame(pending);
 pending=requestAnimationFrame(render);
}
window.addEventListener('hashchange',restart);
if(reduced)window.addEventListener('resize',restart);
restart();
})();