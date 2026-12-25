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
  if (abs(p.x)<.65 && abs(p.y)<.39) {
    float band = p.y-.026;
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
    plasma*=edge*doppler*(.74+detail*1.13+.42*dive);
    plasma*=1.+.09*sin(clock*3.8+radial*32.-phase*9.);
    plasma*=mix(vec3(1.05,.96,.88),vec3(1.05,1.08,1.15),dive);
    // Broad lensed upper and lower images of the disk, with a narrow photon rim.
    float upper = 1.-smoothstep(-.025,.035,p.y);
    float arcRadius = length(vec2(p.x, (p.y-.008)/mix(1.12,1.36,upper)));
    float arcDist = arcRadius-.166;
    float arcWidth = mix(.017,.025,upper);
    float arc = exp(-pow(arcDist/arcWidth,2.));
    float arcLanes = .78+.22*sin(arcDist*470.+detail*2.5+phase*7.);
    float arcMask = smoothstep(.131,.145,r);
    vec3 hot = vec3(1.,.84,.64);
    plasma += hot*arc*arcLanes*arcMask*mix(.62,.98,upper)*doppler;
    // Edge-on foreground disk: bright central seam and tapered, turbulent wings.
    float wing = abs(p.x);
    float diskWidth = .010+.021*exp(-wing*5.)+.010*wing;
    float diskEdge = 1.-smoothstep(.25,.59,wing);
    float diskCore = exp(-pow(band/diskWidth,2.));
    float diskLanes = .77+.23*sin(band*680.+detail*5.+wing*31.);
    plasma += hot*diskCore*diskEdge*diskLanes*(.48+.72*exp(-wing*6.))*doppler;
    // Soft cinematic scattering, kept warm to match the existing palette.
    float halo = exp(-pow(arcDist/.065,2.))*arcMask*.115;
    halo += exp(-pow(band/.055,2.))*diskEdge*.09;
    plasma += vec3(1.,.78,.54)*halo;
    float ring = abs(length(p-vec2(0,.003))-.133);
    float sharp = max(.00023,.82/width);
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
    float upperArc=(1.-smoothstep(-.10,-.055,p.y))*smoothstep(.13,.17,r);
    float alpha=smoothstep(.008,.10,glow)*.68*upperArc;
    if (shipPass>.5) alpha*=texture(ship, uv).a;
    color=vec4(col*fade, alpha);
  } else color=vec4(col*fade,1.);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=document.createElement('img');
// Keep the entire Endurance and its docked Ranger together.
const dockedShip='ship.webp?v=dock1';
craft.src=dockedShip;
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
let boostStart=-Infinity, boostOffset=0;
const exhaust=document.createElement('div');
exhaust.className='ship-exhaust';exhaust.hidden=true;
exhaust.setAttribute('aria-hidden','true');
for(let i=0;i<4;i++){const jet=document.createElement('i');jet.style.setProperty('--jet-angle',(i*90+25)+'deg');exhaust.append(jet);}
craft.after(exhaust);
function boostIntegral(t){const u=Math.max(0,Math.min(4,t));return .9*(u-u*u/8);}
function boostShip(){if(journey||location.hash==='#about'||reduced)return;boostOffset+=boostIntegral(elapsed-boostStart);boostStart=elapsed;draw();}
function shipContains(x,y){if(!shipPose||craft.hidden||journey||location.hash==='#about')return false;return Math.hypot((x-shipPose.x)/shipPose.scaleX,y-shipPose.y)<=shipPose.half*.92;}

let gpu, foreGpu;
function initGPU(canvas, diskOnly) {
  const gl=canvas.getContext('webgl2',{alpha:diskOnly,antialias:false,depth:false,stencil:false,premultipliedAlpha:diskOnly});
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
  const diameter=Math.min(285,Math.max(50,width*.146))*(1+.14*depth)*.9;
  const major=Math.min(w*.405,width*.62);
  const minor=Math.min(h*.252,width*.32);
  const radius=1-capture**1.65;
  const dx=major*(Math.cos(a)-e)*radius, dy=minor*depth*radius;
  const bank=angle*.76;
  const px=x+dx*Math.cos(bank)-dy*Math.sin(bank);
  const py=y+dy*Math.cos(bank)+dx*Math.sin(bank);
  const size=diameter*(1-.88*smooth(.55,1,capture));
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
  const outside=journey ? (returning?smooth(.22,.94,t):1) : Number(!inside);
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
  if(gpu) gpu(w,h,x,y,width,angle,dive,fade);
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
    foreCanvas.style.opacity=String(cover);
    if(foreGpu && cover>.01) foreGpu(w,h,x,y,width,angle,dive,fade);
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
