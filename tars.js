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
let start=null;
function render(now){
 if(!canvas.isConnected)return;
 requestAnimationFrame(render);
 if(location.hash!=='#about') {start=null;return;}
 if(start===null)start=now;
 const dpr=Math.min(3,devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const time=reduced?0:((now-start)/1000)%12;
 // Two locomotion clips and a four-arm tumbling clip, blended at neutral endpoints.
 const mode=Math.floor(time/4),p=(time%4)/4,blend=ease(p/.16)*ease((1-p)/.16);
 const phase=p*4*pi, swing=Math.sin(phase)*blend;
 const spin=mode===2?2*pi*ease(p):0;
 const open=mode===2?Math.sin(pi*p)**2:0;
 const yaw=.30;
 const global=v=>ry(rx(rz(v,spin),.12),yaw);
 const polys=[];
 let front=null;
 const project=v=>{const k=Math.min(w/5.5,h/7.1)*12/(12-v[2]);return [w/2+v[0]*k,h/2+v[1]*k]};
 function poly(points,color,detail=false){
  const v=points.map(global),n=normalize(cross(sub(v[1],v[0]),sub(v[2],v[0])));
  if(n[2]<=0)return;
  const shade=detail?1:.34+.58*Math.max(0,dot(n,light))+.22*Math.pow(Math.max(0,dot(n,normalize([-1,-2,5]))),8);
  const item={v,z:v.reduce((s,q)=>s+q[2],0)/v.length,color:color.map(x=>Math.min(255,Math.round(x*shade))),detail,decals:[]};
  if(detail){if(front)front.decals.push(item);return;}
  polys.push(item);return item;
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.82;
  const amp=mode===0?[.58,.58,-.58,-.58][i]:mode===1?[.78,-.42,-.42,.78][i]:0;
  const a=amp*swing;
  // Four independent rigid links with center hinges; tumble opens into a radial cross.
  const radial=mode===2?(i-1.5)*pi/2*open:0;
  const center=[x*(1-open),-Math.abs(a)*.17,mode===2?(i-1.5)*.76*open:0];
  const local=v=>add(rz(rx(v,a),radial),center);
  const X=.395,Y=2.65,Z=.36;
  const verts=[[-X,-Y,-Z],[X,-Y,-Z],[X,Y,-Z],[-X,Y,-Z],[-X,-Y,Z],[X,-Y,Z],[X,Y,Z],[-X,Y,Z]].map(local);
  front=null;
  faces.forEach((f,j)=>{const face=poly(f.map(k=>verts[k]),j===1?[194,195,197]:[139,141,145]);if(j===1)front=face;});
  const panel=(x0,y0,x1,y1,color,z=.366)=>poly([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]].map(local),color,true);
  for(const y of [-1.95,-1.12,.2,1.32,2.05])panel(-X,y,X,y+.018,[95,99,105]);
  for(let j=0;j<18;j++){const xx=-.37+j*.041;panel(xx,-2.63,xx+.006,2.63,[155+(j%4)*8,157+(j%4)*8,160+(j%4)*8],.361);}
  panel(-.39,-2.63,-.365,2.63,[215,216,218],.363);
  if(i===1||i===2){
   panel(-.37,-1.88,.37,-.91,[89,91,94]);
   panel(-.33,-1.83,.33,-.96,[18,24,29],.371);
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
 if(f.decals.length){ctx.save();ctx.clip();for(const d of f.decals){ctx.beginPath();d.v.forEach((v,i)=>{const q=project(v);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();ctx.fillStyle='rgb('+d.color.join(',')+')';ctx.fill();}ctx.restore();}
 }
}
requestAnimationFrame(render);
})();