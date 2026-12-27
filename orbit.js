// All distances in the shader are relative to the width of the disk.
// This is an optical approximation, not a general relativity integrator.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0-p.y);
  gl_Position = vec4(p*2.0-1.0,0,1);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D sky, gas, grain;
uniform vec2 size, center;
uniform float clock, width, angle, dive, fade;

// Advect filaments along orbital paths. A bounded warp keeps
// long-running simulations from shearing out the small-scale details.
float structure(vec2 q, float footprint) {
  float lod=log2(512.*footprint);
  vec2 curl = textureLod(grain,q*vec2(.044,.26),lod-1.95).rg-.5;
  q.y+=curl.x*.0035;
  vec2 clouds=textureLod(grain,q*vec2(.123,.65),lod-.62).rg-.5;
  q.y+=clouds.x*.0013;
  vec2 wisps=textureLod(grain,q*vec2(.051,1.67),lod+.74).rg-.5;
  float threads=textureLod(grain,q*vec2(.081,3.16),lod+1.66).r-.5;
  return exp2(1.04*curl.y+1.04*clouds.y+wisps.x*1.38+threads*1.06+wisps.y*.90);
}
float gaussian(float x) {return exp2(-x*x);}


void main() {
  vec2 screen=uv*size;
  vec2 p = (screen-center)/width;
  float cosA=cos(angle), sinA=sin(angle);
  p=mat2(cosA,-sinA,sinA,cosA)*p;
  // Match the filter footprint to the actual drawing buffer on high-DPI
  // phones and while the adaptive renderer changes resolution.
  float pixel=length(dFdx(p));
  float r=max(length(p),0.0001);
  float critical=.132;
  float gap = abs(r-critical);
  // Deflect the star field toward the photon sphere, with additional
  // inverted images close to the shadow as the camera falls.
  float deflection = .011/(r*r+.004) + dive*.058/(gap+.012);
  vec2 skyUV = (screen-size*.5)/max(size.x,size.y*1.77778);
  skyUV -= (screen-center)*deflection/size.x;
  skyUV = skyUV*vec2(.92,1.635)+.5+vec2(.026*sin(clock*.056),.01*cos(clock*.12));
  vec3 stars = textureLod(sky,skyUV,0.).rgb;
  float lum = dot(stars, vec3(.30,.52,.18));
  stars = mix(vec3(lum), stars, .28);
  stars = pow(max(stars, 0.), vec3(1.55)) * .52;
  vec3 col = stars * smoothstep(.128,.135,r);
  vec2 cell=skyUV*vec2(640.,360.);
  vec2 seed=textureLod(grain,(floor(cell)+.5)/512.,0.).rg;
  vec2 delta=fract(cell)-(.28+.44*seed);
  col+=vec3(.78,.84,.92)*smoothstep(.985,1.,seed.x)*max(0.,1.-dot(delta,delta)*64.)*smoothstep(.14,.18,r)*.55;

  vec3 plasma=vec3(0.);
  float ax=abs(p.x),ay=abs(p.y);
  // Soft scattered light surrounding the image of the far side.
  float plane=.052-.15*p.x*p.x;
  float arc=r-.168+.011*p.y/r;
  float glow=.2*exp2(-abs(arc)*25.)+.072*exp2(-abs(arc)*9.);
  glow+=.20*exp2(-abs(plane-p.y)*22.-ax*4.);
  glow*=smoothstep(.025,.154,r)*(1.-smoothstep(.35,.68,r));
  if (ax<.51 && ay<.285) {
    float phase=atan(p.y+.00001,p.x)/6.283185;
    float waist=1.-smoothstep(.012,.042+.10*ax,abs(p.y-plane));
    float radial=mix(r,length(vec2(p.x*.37,(p.y-.005)*2.15)),waist);
    float speed=.076/(.4+radial*3.);
    float u=mix(phase,p.x*.78,waist);
    float eddy=sin(17.*u+radial*126.-clock*1.65);
    vec2 flow=vec2(u+clock*speed+.008*eddy,radial*1.74+.0011*eddy);
    float strands=structure(flow,pixel*1.4);
    float distort=textureLod(grain,flow*vec2(.1,.6),0.).g-.5;
    vec2 dir=mix(p/r,vec2(.6,1.),waist);
    vec2 q=p+dir*(distort*.00134+.00039*(strands-1.))*smoothstep(.001,.013,gap);
    // Compress the foreground vertically and preserve the circular photon rim.
    q.y+=.015*waist*(1.-smoothstep(.04,.19,ax));
    vec2 st=q*vec2(1.,1.777778)+.5;
    vec3 gasLight=textureLod(gas,st,max(.0,log2(3050.*pixel))).rgb;
    float taper=(1.-smoothstep(.37,.498,ax))*(1.-smoothstep(.219,.278,ay));
    float lower=smoothstep(.045,.125,p.y);
    float energy=(.93+.76*lower)*(1.-.52*p.x+.39*dive);
    float fine=clamp(.77+.23*strands,.68,1.9);
    vec3 radiance=gasLight*energy*fine;
    // Forward scattering in the thin foreground layer hides the far rim.
    float band=gaussian((p.y-.046+.12*p.x*p.x)/.019);
    radiance+=vec3(1.,.86,.64)*band*.28*(1.-smoothstep(.035,.24,ax));
    float rim=gaussian(gap/max(.00038,.64*pixel));
    radiance+=vec3(1.,.91,.72)*(.25*rim+.06*exp(-gap*280.))*(1.-waist);
    if(dive>.001) {
      float wrap=-log(max(.0002,gap));
      radiance+=textureLod(gas,vec2(phase+clock*.014,wrap*.29),0.).rgb*dive*exp(-gap*39.)*.8;
    }
    plasma=taper*(1.-exp(-pow(radiance,vec3(1.56))*vec3(3.48,2.53,2.07)));
  }
  col*=1.-.93*smoothstep(.03,.48,plasma.r);
  col+=plasma+vec3(1.,.75,.55)*glow*(1.-plasma);
  color=vec4(col*fade,1.);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=document.createElement('canvas');
craft.width=craft.height=384;
let shipRenderer;
function loadShip(){
  shipRenderer=window.createEndurance?.(craft) || null;
  craft.style.background=shipRenderer?'':'url(ship.webp) center/contain no-repeat';
}
craft.addEventListener('webglcontextlost',e=>e.preventDefault());
craft.addEventListener('webglcontextrestored',()=>{loadShip();draw()});
loadShip();
craft.className='craft';
craft.draggable=false;
craft.setAttribute('aria-hidden','true');
spaceCanvas.after(craft);
const grainSeed=new Uint8Array(512*512*2);
for(let i=0;i<grainSeed.length;i++) grainSeed[i]=Math.random()*256;
let holeTarget=null;
const plates={};
let platesReady=false;
for (const name of ['deepfield','lens']) {
  const image=new Image();
  image.src=`${name}.jpg`;
  plates[name]=image;
}
let shipPose=null;
let boostStart=-Infinity, boostOffset=0;
const exhaust=document.createElement('div');
exhaust.className='ship-exhaust';exhaust.hidden=true;
exhaust.setAttribute('aria-hidden','true');
for(let i=0;i<4;i++){const jet=document.createElement('i');jet.style.setProperty('--jet-angle',(i*90+25)+'deg');exhaust.append(jet);}
craft.after(exhaust);
function boostIntegral(t){const u=Math.max(0,Math.min(4,t));return .9*(u-u*u/8);}
function boostShip(){if(journey||location.hash==='#about'||reduced)return;boostOffset+=boostIntegral(elapsed-boostStart);boostStart=elapsed;draw();}
function shipContains(x,y){if(!shipPose||craft.hidden||journey||location.hash==='#about')return false;return Math.hypot((x-shipPose.x)/shipPose.scaleX,y-shipPose.y)<=shipPose.half*.92;}

let gpu;
function initGPU(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false});
  if (!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  function texture(index,name,image) {
    gl.activeTexture(gl.TEXTURE0+index);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(uniform(name),index);
    if(image) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      if(gl.getError()!==gl.NO_ERROR){uploadFailed=true;return;}
      if(index===1){
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
    }
    else {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,512,0,gl.RG,gl.UNSIGNED_BYTE,grainSeed);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    }
    if(gl.getError()!==gl.NO_ERROR) uploadFailed=true;
  }
  let uploadFailed=false;
  while(gl.getError()!==gl.NO_ERROR);
  texture(0,'sky',plates.deepfield);
  texture(1,'gas',plates.lens);
  texture(2,'grain');
  if(uploadFailed) return null;
  const uniforms=['size','center','clock','width','angle','dive','fade'].map(uniform);
  return (w,h,x,y,width,angle,dive,fade)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.useProgram(program);
    gl.uniform2f(uniforms[0],w,h);
    gl.uniform2f(uniforms[1],x,y);
    gl.uniform1f(uniforms[2],elapsed);
    gl.uniform1f(uniforms[3],width);
    gl.uniform1f(uniforms[4],angle);
    gl.uniform1f(uniforms[5],dive);
    gl.uniform1f(uniforms[6],fade);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}
spaceCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;});
spaceCanvas.addEventListener('webglcontextrestored',()=>{gpu=undefined;draw();});
function smooth(a,b,v) {
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
}

function orbitShip(w,h,x,y,width,angle,approach,capture=0) {
  const age=elapsed-boostStart;
  const boostLevel=journey?0:Math.max(0,1-age/4);
  const e=w<h ? .045 : .115;
  const major=Math.min(w*(w<h ? .386 : .382),width*.62);
  const minor=Math.min(h*.252,width*.324);
  // Project a Kepler ellipse with the hole at its focus. Perspective
  // magnification, apparent speed and the direction of flight share one orbit.
  const mean=3.34+(elapsed+boostOffset+boostIntegral(age))*.36+approach**2*3.2+2.6*capture**2;
  const bank=angle*.74;
  const c=Math.cos(bank),s=Math.sin(bank);
  function position(M,entry) {
    let a=M;
    for(let i=0;i<4;i++)a-=(a-e*Math.sin(a)-M)/(1-e*Math.cos(a));
    const depth=Math.sin(a);
    const magnification=1/(1-.18*depth);
    const radius=(1-entry**1.65)*magnification;
    const dx=major*(Math.cos(a)-e)*radius, dy=minor*depth*radius;
    return {x:x+dx*c-dy*s,y:y+dy*c+dx*s,depth,magnification,a};
  }
  const point=position(mean,capture);
  const {x:px,y:py,depth,magnification,a}=point;
  // Differentiate the projected trajectory, including the inward spiral.
  const next=position(mean+.001*(.36*(1+.9*boostLevel)+2.6*capture),Math.min(1,capture+(journey&&!journey.returning ? .0005 : 0)));
  const heading=Math.atan2(next.y-py,next.x-px);
  const size=Math.min(304,Math.max(62,width*.171))*magnification*(1-.88*smooth(.55,1,capture));
  const tilt=Math.acos(.82*Math.cos(a));
  const roll=elapsed*.46+capture**2*1.3;
  const lightAngle=Math.atan2(y-py,x-px);
  if(shipRenderer && capture<1)shipRenderer({heading,tilt,roll,lightAngle});
  const opacity=(1-smooth(.76,1,capture))*(1-smooth(.02,.4,approach));
  craft.style.opacity=String(opacity*(1-.10*smooth(.32,.98,-depth)));
  const placement=`translate3d(${px}px,${py}px,0) scale(${size/256})`;
  craft.style.transform=placement+(shipRenderer?'':` rotate(${heading+2.35}rad)`);
  shipPose={x:px,y:py,half:size/2,scaleX:1,heading,tilt,roll};
  exhaust.style.transform=placement+` rotate(${heading+roll}rad)`;
  exhaust.style.opacity=String(boostLevel**1.5*.95);
  exhaust.hidden=boostLevel<=0;
  return depth;
}


function drawOrbit(w,h,t,capture=0) {
  // naturalWidth is set before the JPEG finishes decoding. Uploading then
  // fails with INVALID_VALUE and leaves the accretion texture black.
  if(!platesReady || !plates.lens.complete || !plates.lens.naturalWidth || !plates.deepfield.complete || !plates.deepfield.naturalWidth) return;
  if(gpu===undefined) {
    gpu=initGPU(spaceCanvas);
    spaceCanvas.classList.toggle('fallback',gpu===null);
    if(gpu){spaceCanvas.style.removeProperty('transform');spaceCanvas.style.removeProperty('opacity');}
  }

  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=location.hash==='#about';
  // Stay on the homepage framing for the whole fall so the camera can finish inside the shadow.
  const outside=journey ? (returning?smooth(.22,.94,t):1) : Number(!inside);
  const profileY=mobile ? (82+Math.min(335,Math.max(155,innerHeight*.27)))*.55+14 : h*.49;
  const full=Math.min(w*(w<=540 && h>w ? 1.09 : mobile ? .96 : .75),h*1.08);
  const profileWidth=mobile ? Math.min(w*1.14,530) : w*.74;
  let width=profileWidth*(1-outside)+full*outside;
  let x=w*(mobile ? .5 : .76-.26*outside);
  let y=profileY*(1-outside)+h*.505*outside;
  let angle=-.31+.024*Math.sin(elapsed*.34);
  let fade=1,dive=0;
  if (returning) {
    // Tangential near miss: the bright rim sweeps across the camera.
    const sweep=Math.sin(Math.PI*smooth(.22,.94,t))**2;
    dive=.10*sweep;
    y-=h*.035*sweep;
    angle-=.12*sweep;
    width*=1+.12*sweep;
  } else if(journey && t>0) {
    // Plunge into the shadow until the disk is gone, then hold on black.
    const plunge=smooth(.02,.86,t);
    dive=plunge;
    angle+=plunge*1.08;
    width*=1+2.4*plunge+42*plunge**12;
    x+=(w*.5-x)*plunge;
    y+=(h*.5-y)*plunge;
    // Only after the frame is already black, finish the cut to pure black.
    fade=1-smooth(.80,.86,t);
  }
  if(gpu) {
    gpu(w,h,x,y,width,angle,dive,fade);
  }
  else {
    spaceCanvas.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${angle}rad) scale(${width/w})`;
    spaceCanvas.style.opacity=fade;
  }
  holeTarget = outside>.99 && !journey ? {x, y, width: full, angle} : null;
  craft.hidden=returning ? t<.65 : outside<.99;

  if(craft.hidden) exhaust.hidden=true;
  if(!craft.hidden) {
    const leaving=!!journey && !returning;
    orbitShip(w,h,x,y,full,angle,returning?0:t,leaving?capture:0);
    const arrival=returning?smooth(.65,.96,t):1;
    if(returning) craft.style.opacity=String(arrival);
  }
}

function holeContains(clientX, clientY) {
  if (!holeTarget) return false;
  const dx = clientX - holeTarget.x;
  const dy = clientY - holeTarget.y;
  const c = Math.cos(-holeTarget.angle), s = Math.sin(-holeTarget.angle);
  const px = (dx*c - dy*s) / holeTarget.width;
  const py = (dx*s + dy*c) / holeTarget.width;
  const r = Math.hypot(px, py);
  if (r <= .16) return true;
  // Match the visible shadow plus the surrounding accretion glow.
  return (px*px)/(.42*.42) + (py*py)/(.23*.23) <= 1;
}
