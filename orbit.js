const bioHost=document.body.dataset.page==='bio';
const inBio=()=>bioHost;
let platesReady=false;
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
uniform float clock, width, angle, dive, fade, diskOnly, shipPass;
uniform sampler2D ship;
uniform vec2 buffer, origin;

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
  // The foreground pass draws only the ship quad, so the screen position
  // comes from the fragment rather than the fullscreen triangle.
  vec2 screen = shipPass>.5
    ? origin + vec2(gl_FragCoord.x, buffer.y-gl_FragCoord.y)*448./buffer
    : uv*size;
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
  if (diskOnly>.5) {
    // The near disk sits in front, but the craft stays faintly visible through the glow.
    float glow=max(plasma.r,max(plasma.g,plasma.b));
    float upperArc=(1.-smoothstep(-.10,-.055,p.y))*smoothstep(.13,.17,r);
    float alpha=smoothstep(.008,.10,glow)*.68*upperArc;
    if (shipPass>.5) alpha*=texture(ship, uv).a;
    color=vec4(col*fade, alpha);
  } else color=vec4(col*fade,1.);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=document.createElement('img');
// Keep the entire Endurance and its docked Ranger together.
const dockedShip='endurance-flat.webp?v=6';
if (!bioHost) craft.src=dockedShip;
craft.alt='';
craft.className='craft';
craft.draggable=false;
craft.setAttribute('aria-hidden','true');
spaceCanvas.after(craft);
const foreCanvas=document.createElement('canvas');
foreCanvas.id='fore';
foreCanvas.setAttribute('aria-hidden','true');
craft.after(foreCanvas);
const grainSeed=new Uint8Array(512*512*2);
if (!bioHost) for(let i=0;i<grainSeed.length;i++) grainSeed[i]=Math.random()*256;
let holeTarget=null;
const plates={};
for (const name of ['deepfield','lens']) {
  const image=new Image();
  if (!bioHost) image.src=`${name}.jpg`;
  plates[name]=image;
}
const maskVertex = `#version 300 es
uniform vec2 viewport, shipCenter;
uniform float halfSize, scaleX, rot;
out vec2 uv;
void main() {
  vec2 corners[6] = vec2[](vec2(-1.,-1.), vec2(1.,-1.), vec2(-1.,1.), vec2(-1.,1.), vec2(1.,-1.), vec2(1.,1.));
  vec2 corner = corners[gl_VertexID];
  // v=0 is the top of the image, and local -y is the top of the ship.
  uv = vec2(corner.x*.5+.5, corner.y*.5+.5);
  float cs=cos(rot), sn=sin(rot);
  // Match the craft transform: rotate, then scaleX, then uniform scale.
  vec2 turned = vec2(cs*corner.x - sn*corner.y, sn*corner.x + cs*corner.y);
  turned.x *= scaleX;
  vec2 screen = shipCenter + turned*halfSize;
  gl_Position = vec4(screen.x/viewport.x*2.-1., 1.-screen.y/viewport.y*2., 0., 1.);
}`;
let shipPose=null;
let boostStart=-Infinity, boostOffset=0;
const exhaust=document.createElement('div');
exhaust.className='ship-exhaust';exhaust.hidden=true;
exhaust.setAttribute('aria-hidden','true');
for(let i=0;i<4;i++){const jet=document.createElement('i');jet.style.setProperty('--jet-angle',(i*90+25)+'deg');exhaust.append(jet);}
craft.after(exhaust);
function boostIntegral(t){const u=Math.max(0,Math.min(4,t));return .9*(u-u*u/8);}
function boostShip(){if(journey||inBio()||reduced)return;boostOffset+=boostIntegral(elapsed-boostStart);boostStart=elapsed;draw();}
function shipContains(x,y){if(!shipPose||craft.hidden||journey||inBio())return false;return Math.hypot((x-shipPose.x)/shipPose.scaleX,y-shipPose.y)<=shipPose.half*.92;}

// The foreground shader only needs the ship's silhouette. Keep the visible
// 4096px artwork on the compositor and upload its smaller alpha mask to WebGL.
const shipMask = new Image();
if (!bioHost) shipMask.src = 'endurance-mask.webp?v=1';

const preparedTextures = new Map();
async function prepareTexture(image) {
  if (typeof createImageBitmap !== 'function' || !image.naturalWidth) return;
  if (image === craft || image === shipMask) return;
  const bitmap = await createImageBitmap(image);
  preparedTextures.set(image, bitmap);
}

let gpu, foreGpu;
function initGPU(canvas, diskOnly) {
  const gl=canvas.getContext('webgl2',{alpha:diskOnly,antialias:false,depth:false,stencil:false,premultipliedAlpha:diskOnly});
  if (!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,diskOnly?maskVertex:vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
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
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,preparedTextures.get(image) || image);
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
  if(uploadFailed) return undefined;
  if (diskOnly) {
    // Both contexts have their own copies. Restoration can reuse the decoded images.
    for (const bitmap of preparedTextures.values()) bitmap.close();
    preparedTextures.clear();
  }
  const uniforms=['size','center','clock','width','angle','dive','fade','diskOnly'].map(uniform);
  gl.uniform1f(uniforms[7], diskOnly?1:0);
  gl.uniform1f(uniform('shipPass'), diskOnly?1:0);
  let shipUploaded='';
  if(diskOnly) {
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform('ship'),3);
  } else {
    // The shared fragment declares the ship sampler even when this pass never reads it.
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
    gl.uniform1i(uniform('ship'),3);
  }
  return (w,h,x,y,width,angle,dive,fade)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.useProgram(program);
    if(diskOnly) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(!shipPose || !craft.complete || !craft.naturalWidth) return;
      gl.activeTexture(gl.TEXTURE3);
      const shipKey=craft.currentSrc||craft.src;
      if(shipUploaded!==shipKey) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shipMask.naturalWidth ? shipMask : craft);
        shipUploaded=gl.getError()===gl.NO_ERROR ? shipKey : '';
        if(!shipUploaded) return;
      }
      const sx=gl.drawingBufferWidth/448;
      gl.uniform2f(uniform('origin'),shipPose.x-224,shipPose.y-224);
      gl.uniform2f(uniform('viewport'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(uniform('shipCenter'), 224*sx, 224*sx);
      gl.uniform1f(uniform('halfSize'), shipPose.half*sx);
      gl.uniform1f(uniform('scaleX'), shipPose.scaleX);
      gl.uniform1f(uniform('rot'), shipPose.rot);
      gl.uniform2f(uniform('buffer'), gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    gl.uniform2f(uniforms[0],w,h);
    gl.uniform2f(uniforms[1],x,y);
    gl.uniform1f(uniforms[2],elapsed);
    gl.uniform1f(uniforms[3],width);
    gl.uniform1f(uniforms[4],angle);
    gl.uniform1f(uniforms[5],dive);
    gl.uniform1f(uniforms[6],fade);
    gl.drawArrays(gl.TRIANGLES,0,diskOnly?6:3);
  };
}
spaceCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;});
spaceCanvas.addEventListener('webglcontextrestored',()=>{gpu=undefined;draw();});
foreCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();foreGpu=null;});
foreCanvas.addEventListener('webglcontextrestored',()=>{foreGpu=undefined;draw();});

function smooth(a,b,v) {
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
}

function orbitShip(w,h,x,y,width,angle,approach,capture=0) {
  // Keep the projected ellipse beyond even the outermost luminous dust.
  // Solve Kepler's equation so angular velocity peaks at the near pass.
  const narrow=w<1.42*h;
  const e=narrow?.035:.09;
  const age=elapsed-boostStart;
  const boostLevel=journey?0:Math.max(0,1-age/4);
  const mean=3.34+(elapsed+boostOffset+boostIntegral(age))*.36+approach**2*3.2+2.6*capture**2;
  let a=mean;
  for(let i=0;i<3;i++) a-=(a-e*Math.sin(a)-mean)/(1-e*Math.cos(a));
  const depth=Math.sin(a);
  const diameter=Math.min(285,Math.max(70,width*(w<h?.19:.166)))*(1+.14*depth)*.9;
  const major=Math.min(w*.405,width*.62);
  const minor=Math.min(h*.252,width*.32);
  const radius=1-capture**1.65;
  const dx=major*(Math.cos(a)-e)*radius, dy=minor*depth*radius;
  const bank=angle*.76;
  const px=x+dx*Math.cos(bank)-dy*Math.sin(bank);
  const py=y+dy*Math.cos(bank)+dx*Math.sin(bank);
  const size=.8*diameter*(1-.88*smooth(.55,1,capture));
  craft.style.opacity=(1-smooth(.76,1,capture))*(1-smooth(.02,.4,approach));
  const scaleX=.88+.11*Math.cos(a);
  const rot=elapsed*.68+capture**2*1.98+capture**3*6.75;
  craft.style.transform=`translate3d(${px}px,${py}px,0) scale(${size/256}) scaleX(${scaleX}) rotate(${rot}rad)`;
  shipPose={x:px, y:py, half:size/2, scaleX, rot};
  exhaust.style.transform=craft.style.transform;
  exhaust.style.opacity=String(Math.pow(boostLevel,1.5)*.95);
  exhaust.hidden=boostLevel<=0;
  return depth;
}


function drawOrbit(w,h,t,capture=0) {
  // naturalWidth is set before the JPEG finishes decoding. Uploading then
  // fails with INVALID_VALUE and leaves the accretion texture black.
  if(!platesReady || !plates.lens.complete || !plates.lens.naturalWidth || !plates.deepfield.complete || !plates.deepfield.naturalWidth) return;
  if(gpu===undefined) {
    gpu=initGPU(spaceCanvas,false);
    spaceCanvas.classList.toggle('fallback',gpu===null);
  }

  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=inBio();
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
  foreCanvas.hidden=craft.hidden;
  if(craft.hidden) exhaust.hidden=true;
  if(!craft.hidden) {
    const leaving=!!journey && !returning;
    const depth=orbitShip(w,h,x,y,full,angle,returning?0:t,leaving?capture:0);
    const arrival=returning?smooth(.65,.96,t):1;
    if(returning) craft.style.opacity=String(arrival);
    // The capture animation is always in front of the disk; rear occlusion applies only to idle orbit.
    const cover=leaving?0:smooth(.55,.88,-depth)*(returning?arrival:1);
    foreCanvas.style.visibility=cover>.01?'visible':'hidden';
    foreCanvas.style.opacity=String(cover);
    if(cover>.01) {
      // A 448px square fits the rotated 285px ship even at maximum magnification.
      const side=Math.ceil(448*spaceCanvas.width/w);
      if(foreCanvas.width!==side) foreCanvas.width=foreCanvas.height=side;
      foreCanvas.style.transform=`translate3d(${shipPose.x-224}px,${shipPose.y-224}px,0)`;
      if(foreGpu===undefined) foreGpu=initGPU(foreCanvas,true);
      if(foreGpu) foreGpu(w,h,x,y,width,angle,dive,fade);
    }
  } else {
    foreCanvas.style.opacity='0';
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
