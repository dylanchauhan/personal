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
uniform vec2 buffer;

void main() {
  // The foreground pass draws only the ship quad, so the screen position
  // comes from the fragment rather than the fullscreen triangle.
  vec2 screen = shipPass>.5
    ? vec2(gl_FragCoord.x, buffer.y-gl_FragCoord.y)*size/buffer
    : uv*size;
  vec2 p = (screen-center)/width;
  float cosA=cos(angle), sinA=sin(angle);
  p=mat2(cosA,-sinA,sinA,cosA)*p;
  float r=max(length(p),0.0001);
  float critical=.133;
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
  vec3 col = stars * smoothstep(.129,.139,r);
  vec2 cell=skyUV*vec2(640.,360.);
  vec2 seed=textureLod(grain,(floor(cell)+.5)/512.,0.).rg;
  vec2 delta=fract(cell)-(.28+.44*seed);
  col+=vec3(.78,.84,.92)*smoothstep(.985,1.,seed.x)*max(0.,1.-dot(delta,delta)*64.)*smoothstep(.14,.18,r)*.55;

  vec3 plasma=vec3(0.);
  if (abs(p.x)<.54 && abs(p.y)<.32) {
    float band = p.y-.042;
    float plane = 1.-smoothstep(.007,.036+abs(p.x)*.14,abs(band));
    float radial = mix(r,length(vec2(p.x*.38,band*2.7)),plane);
    float phase = atan(p.y+.00001,p.x)/6.283185;
    float speed=clock*.103/(.336+radial*2.80);
    vec2 flow=vec2(mix(phase,p.x*.56,plane)+speed, radial*3.);
    vec2 turbulence=textureLod(grain,flow*vec2(.172,.764),0.).rg-.5;
    float filament=textureLod(grain,vec2(flow.x*.0392,radial*1.975+turbulence.x*.0024),0.).r;
    float filament2=textureLod(grain,vec2(flow.x*.044+clock*.009, radial*2.73),0.).r;
    float streaks=textureLod(grain,vec2(flow.x*.062, radial*2.8),0.).r;
    float lanes=.5+.5*sin((radial*16.4+filament*2.1+flow.x*1.05)*6.283185);
    float detail=(filament-.5)*.424+(filament2-.5)*.168+(streaks-.5)*.071+turbulence.x*.14+(lanes-.5)*.075;
    vec2 offset=normalize(p+vec2(.0001))*(detail*.0034);
    offset=mix(offset,vec2(.0062*turbulence.y,.0023*detail),plane);
    // The approaching disk brightens and shifts toward white.
    vec2 st=(p+offset)*vec2(1.,1.777778)+.5;
    plasma=textureLod(gas,st,0.).rgb;
    float edge=(1.-smoothstep(.335,.456,abs(p.x)))*(1.-smoothstep(.213,.257,abs(p.y)));
    float doppler=1.-.46*p.x+.099*sin(phase*6.283+clock*1.56);
    plasma*=edge*doppler*(.972+detail*1.13+.42*dive);
    plasma*=mix(vec3(1.05,.96,.88),vec3(1.05,1.08,1.15),dive);
    float ring = abs(length(p-vec2(0,.003))-.133);
    float sharp = max(.00023,.62/width);
    float ringFlow=.96+.064*sin(phase*14.7+clock*1.24)+.029*(filament-.5);
    plasma+=vec3(1.,.84,.58)*ringFlow*(.492*exp(-ring/sharp)+.126*exp(-ring*240.));
    if(dive>.001) {
      float wrap = -log(max(.0002,gap));
      vec2 image=vec2(phase+clock*.014,wrap*.29);
      plasma+=textureLod(gas,image,0.).rgb*dive*exp(-gap*39.)*.8;
    }
    col+=plasma;
  }
  if (diskOnly>.5) {
    // The near disk sits in front, but the craft stays faintly visible through the glow.
    float glow=max(plasma.r,max(plasma.g,plasma.b));
    float alpha=smoothstep(.006,.045,glow)*.62;
    if (shipPass>.5) alpha*=texture(ship, uv).a;
    color=vec4(col*fade, alpha);
  } else color=vec4(col*fade,1.);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=document.createElement('img');
// The orbiting Endurance stays whole. The ranger is part of that image
// until the click removes that same piece and flies it into the hole.
const dockedShip='ship.webp?v=dock1';
const openShip='ship-orbit.webp?v=hub6';
craft.src=dockedShip;
craft.alt='';
craft.className='craft';
spaceCanvas.after(craft);
const foreCanvas=document.createElement('canvas');
foreCanvas.id='fore';
foreCanvas.setAttribute('aria-hidden','true');
craft.after(foreCanvas);
const ranger=document.createElement('img');
ranger.src='ranger.webp?v=cut4';
ranger.alt='';
ranger.className='ranger';
ranger.hidden=true;
foreCanvas.after(ranger);
const dockedPlate=new Image();
dockedPlate.src=dockedShip;
const openPlate=new Image();
openPlate.src=openShip;
const grainSeed=new Uint8Array(512*512*2);
for(let i=0;i<grainSeed.length;i++) grainSeed[i]=Math.random()*256;
let holeTarget=null;
const plates={};
for (const name of ['deepfield','lens']) {
  const image=new Image();
  image.src=`${name}.jpg`;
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
let gpu, foreGpu;
function initGPU(canvas, diskOnly) {
  const gl=canvas.getContext('webgl2',{alpha:diskOnly,antialias:false,depth:false,stencil:false,premultipliedAlpha:false});
  if (!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,diskOnly?maskVertex:vertex],[gl.FRAGMENT_SHADER,fragment]]) {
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
    if(image) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,512,0,gl.RG,gl.UNSIGNED_BYTE,grainSeed);
    if(gl.getError()!==gl.NO_ERROR) uploadFailed=true;
  }
  let uploadFailed=false;
  while(gl.getError()!==gl.NO_ERROR);
  texture(0,'sky',plates.deepfield);
  texture(1,'gas',plates.lens);
  texture(2,'grain');
  if(uploadFailed) return undefined;
  const uniforms=['size','center','clock','width','angle','dive','fade','diskOnly'].map(uniform);
  gl.uniform1f(uniforms[7], diskOnly?1:0);
  gl.uniform1f(uniform('shipPass'), diskOnly?1:0);
  let shipUploaded='';
  if(diskOnly) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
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
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,craft);
        shipUploaded=gl.getError()===gl.NO_ERROR ? shipKey : '';
        if(!shipUploaded) return;
      }
      const sx=gl.drawingBufferWidth/w, sy=gl.drawingBufferHeight/h;
      gl.uniform2f(uniform('viewport'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(uniform('shipCenter'), shipPose.x*sx, shipPose.y*sy);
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

function orbitShip(w,h,x,y,width,angle,approach) {
  // Keep the projected ellipse beyond even the outermost luminous dust.
  // Solve Kepler's equation so angular velocity peaks at the near pass.
  const narrow=w<1.42*h;
  const e=narrow?.035:.09;
  const mean=3.34+elapsed*.36+approach**2*3.2;
  let a=mean;
  for(let i=0;i<3;i++) a-=(a-e*Math.sin(a)-mean)/(1-e*Math.cos(a));
  const depth=Math.sin(a);
  const diameter=Math.min(285,Math.max(50,width*.146))*(1+.14*depth)*.9;
  const major=Math.min(w*.405,width*.62);
  const minor=Math.min(h*.252,width*.32);
  const dx=major*(Math.cos(a)-e), dy=minor*depth;
  const bank=angle*.76;
  const px=x+dx*Math.cos(bank)-dy*Math.sin(bank);
  const py=y+dy*Math.cos(bank)+dx*Math.sin(bank);
  craft.style.opacity=1-smooth(.02,.4,approach);
  const scaleX=.88+.11*Math.cos(a);
  const rot=elapsed*.68;
  craft.style.transform=`translate3d(${px}px,${py}px,0) scale(${diameter/256}) scaleX(${scaleX}) rotate(${rot}rad)`;
  shipPose={x:px, y:py, half:diameter/2, scaleX, rot};
  return depth;
}

function shipLocal(imgX, imgY) {
  // ship-orbit.webp is 2048px and the craft element is drawn at 256px.
  // Match the craft transform: rotate in the ship plane, then squash X.
  const lx=(imgX-1024)*(256/2048);
  const ly=(imgY-1024)*(256/2048);
  const scale=shipPose.half*2/256;
  const c=Math.cos(shipPose.rot), s=Math.sin(shipPose.rot);
  const rx=lx*c-ly*s;
  const ry=lx*s+ly*c;
  return {x:shipPose.x+rx*scale*shipPose.scaleX, y:shipPose.y+ry*scale};
}

function showCraft(open) {
  const plate=open ? openPlate : dockedPlate;
  const file=open ? openShip : dockedShip;
  if(!plate.complete || !plate.naturalWidth) return false;
  if(!(craft.currentSrc||craft.src).includes(file)) craft.src=file;
  return craft.complete && craft.naturalWidth>0 && (craft.currentSrc||craft.src).includes(file);
}

function placeRanger(holeX, holeY, detach, plunge) {
  if(!shipPose || craft.hidden || !ranger.complete || !ranger.naturalWidth) {
    ranger.hidden=true;
    return;
  }
  ranger.hidden=false;
  const ease=detach*detach*(3-2*detach);
  // ranger.webp is the lander cut from ship.webp at crop (657,839) 402x237, nose pointing left.
  const hub=shipLocal(858, 957.5);
  const unit=(shipPose.half*2)/2048;
  const dockW=402*unit;
  const dockH=237*unit;
  const flight=Math.max(2.8, 46/Math.max(dockH, 1));
  const grow=1+(flight-1)*ease;
  const shrink=1-.55*plunge;
  const wide=dockW*grow*shrink;
  const tall=dockH*grow*shrink;
  const x=hub.x+(holeX-hub.x)*ease;
  const y=hub.y+(holeY-hub.y)*ease;
  const dockRot=shipPose.rot;
  // At rotation 0 the cutout nose points left, which is angle PI.
  const heading=Math.atan2(holeY-hub.y, holeX-hub.x)-Math.PI;
  let turn=heading-dockRot;
  while(turn>Math.PI) turn-=Math.PI*2;
  while(turn<-Math.PI) turn+=Math.PI*2;
  const rot=dockRot+turn*ease;
  const squash=shipPose.scaleX+(1-shipPose.scaleX)*ease;
  // The docked lander stays part of the ship. The foreground disk pass
  // already covers both of them when the craft is on the far side.
  const fade=plunge>.42 ? 1-smooth(.42,.78,plunge) : 1;
  ranger.style.opacity=String(fade);
  ranger.style.zIndex=detach>0 ? '3' : '1';
  ranger.style.width=wide+'px';
  ranger.style.height=tall+'px';
  // Match the craft: rotate in the ship plane, then squash horizontally.
  ranger.style.transform=`translate3d(${x-wide/2}px,${y-tall/2}px,0) scaleX(${squash}) rotate(${rot}rad)`;
}

function drawOrbit(w,h,t,detach=0) {
  // naturalWidth is set before the JPEG finishes decoding. Uploading then
  // fails with INVALID_VALUE and leaves the accretion texture black.
  if(!plates.lens.complete || !plates.lens.naturalWidth || !plates.deepfield.complete || !plates.deepfield.naturalWidth) return;
  if(gpu===undefined) {
    gpu=initGPU(spaceCanvas,false);
    spaceCanvas.classList.toggle('fallback',gpu===null);
  }
  if(foreGpu===undefined) foreGpu=initGPU(foreCanvas,true);
  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=location.hash==='#about';
  // Stay on the homepage framing for the whole fall so the camera can finish inside the shadow.
  const outside=journey ? (returning?smooth(.14,.82,t):1) : Number(!inside);
  const profileY=mobile ? (82+Math.min(335,Math.max(155,innerHeight*.27)))*.55+14 : h*.49;
  const full=Math.min(w*.75,h*.99);
  const profileWidth=mobile ? Math.min(w*1.14,530) : w*.74;
  let width=profileWidth*(1-outside)+full*outside;
  let x=w*(mobile ? .5 : .76-.26*outside);
  let y=profileY*(1-outside)+h*.505*outside;
  let angle=-.21+.038*Math.sin(elapsed*.34);
  let fade=1,dive=0;
  if (returning) {
    // Tangential near miss: the bright rim sweeps across the camera.
    dive=Math.sin(Math.PI*t)**2;
    x+=w*.52*dive;
    y-=h*.26*dive;
    angle-=1.48*dive;
    width*=1+3.8*dive;
  } else if(journey && t>0) {
    // Plunge into the shadow until the disk is gone, then hold on black.
    const plunge=smooth(.02,.78,t);
    dive=plunge;
    angle+=plunge*1.08;
    width*=1+2.4*plunge+42*plunge**5;
    x+=(w*.5-x)*plunge;
    y+=(h*.5-y)*plunge;
    // Only after the frame is already black, finish the cut to pure black.
    fade=1-smooth(.90,.97,t);
  }
  if(gpu) gpu(w,h,x,y,width,angle,dive,fade);
  else {
    spaceCanvas.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${angle}rad) scale(${width/w})`;
    spaceCanvas.style.opacity=fade;
  }
  holeTarget = outside>.99 && !journey ? {x, y, width: full, angle} : null;
  craft.hidden=outside<.99;
  foreCanvas.hidden=craft.hidden;
  if(!craft.hidden) {
    // Keep the ranger inside the Endurance image until the plunge removes it.
    const leaving=!!journey && !returning;
    const opened=leaving && showCraft(true);
    if(!leaving) showCraft(false);
    const depth=orbitShip(w,h,x,y,full,angle,returning?1-t:t);
    // Far side of the orbit: redraw the disk over the ship so the near glow
    // covers the craft while the ship stays in frame above the hole.
    const cover=smooth(-.16,.04,-depth);
    foreCanvas.style.opacity=String(cover);
    if(foreGpu && cover>.01) foreGpu(w,h,x,y,width,angle,dive,fade);
    if(opened) placeRanger(x,y,detach,t);
    else ranger.hidden=true;
  } else {
    foreCanvas.style.opacity='0';
    ranger.hidden=true;
    showCraft(false);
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
