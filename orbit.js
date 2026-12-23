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

void main() {
  vec2 screen = uv*size;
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

  if (abs(p.x)<.51 && abs(p.y)<.29) {
    float band = p.y-.042;
    float plane = 1.-smoothstep(.007,.036+abs(p.x)*.14,abs(band));
    float radial = mix(r,length(vec2(p.x*.38,band*2.7)),plane);
    float phase = atan(p.y+.00001,p.x)/6.283185;
    float speed=clock*.064/(.36+radial*3.);
    vec2 flow=vec2(mix(phase,p.x*.56,plane)+speed, radial*3.);
    vec2 turbulence=textureLod(grain,flow*vec2(.17,.74),0.).rg-.5;
    float filament=textureLod(grain,vec2(flow.x*.038,radial*1.9+turbulence.x*.001),0.).r;
    float detail=(filament-.5)*.23 + turbulence.x*.1;
    vec2 offset=normalize(p+vec2(.0001))*(detail*.003);
    offset=mix(offset,vec2(.005*turbulence.y,.002*detail),plane);
    // The approaching disk brightens and shifts toward white.
    vec2 st=(p+offset)*vec2(1.,1.777778)+.5;
    vec3 plasma=textureLod(gas,st,0.).rgb;
    float edge=(1.-smoothstep(.335,.454,abs(p.x)))*(1.-smoothstep(.213,.254,abs(p.y)));
    float doppler=1.-.46*p.x+.095*sin(phase*6.283+clock*1.5);
    plasma*=edge*doppler*(1.+detail+.42*dive);
    plasma*=mix(vec3(1.05,.96,.88),vec3(1.05,1.08,1.15),dive);
    float ring = abs(length(p-vec2(0,.003))-.133);
    float sharp = max(.00023,.62/width);
    plasma+=vec3(1.,.84,.58)*(.48*exp(-ring/sharp)+.12*exp(-ring*240.));
    if(dive>.001) {
      float wrap = -log(max(.0002,gap));
      vec2 image=vec2(phase+clock*.014,wrap*.29);
      plasma+=textureLod(gas,image,0.).rgb*dive*exp(-gap*39.)*.8;
    }
    col+=plasma;
  }
  color=vec4(col*fade,1.);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=new Image();
craft.src='ship.webp';
const craftLayer=document.createElement('canvas');
craftLayer.className='craft-layer';
craftLayer.setAttribute('aria-hidden','true');
spaceCanvas.after(craftLayer);
const craftCtx=craftLayer.getContext('2d');
let holeTarget=null;
const plates={};
for (const name of ['deepfield','lens']) {
  const image=new Image();
  image.src=`${name}.jpg`;
  plates[name]=image;
}
let gpu;
function initGPU() {
  const gl=spaceCanvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  if (!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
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
    else {
      const data=new Uint8Array(512*512*2);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,512,0,gl.RG,gl.UNSIGNED_BYTE,data);
    }
  }
  texture(0,'sky',plates.deepfield);
  texture(1,'gas',plates.lens);
  texture(2,'grain');
  const uniforms=['size','center','clock','width','angle','dive','fade'].map(uniform);
  return (w,h,x,y,width,angle,dive,fade)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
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

function orbitShip(w,h,x,y,width,angle,approach) {
  // Inclined ellipse with the hole near one focus, so the far pass
  // carries the ship behind the disk and the near pass brings it forward.
  const narrow=w<1.42*h;
  const e=narrow?.18:.28;
  const mean=2.4+elapsed*.20+approach**2*2.4;
  let a=mean;
  for(let i=0;i<4;i++) a-=(a-e*Math.sin(a)-mean)/(1-e*Math.cos(a));
  const depth=Math.sin(a);
  const diameter=Math.min(210,Math.max(42,width*.118))*(.78+.28*(depth+1)/2);
  const major=Math.min(w*.34,width*.46);
  const minor=Math.min(h*.20,width*.22);
  const dx=major*(Math.cos(a)-e), dy=minor*depth;
  const bank=angle*.82;
  const px=x+dx*Math.cos(bank)-dy*Math.sin(bank);
  const py=y+dy*Math.cos(bank)+dx*Math.sin(bank);
  const vx=-major*Math.sin(a), vy=minor*Math.cos(a);
  const heading=Math.atan2(vy*Math.cos(bank)+vx*Math.sin(bank), vx*Math.cos(bank)-vy*Math.sin(bank));
  const fade=1-smooth(.02,.4,approach);
  const scale=craftLayer.width/Math.max(1,w);
  craftCtx.setTransform(scale,0,0,scale,0,0);
  craftCtx.imageSmoothingEnabled=true;
  craftCtx.imageSmoothingQuality='high';
  craftCtx.clearRect(0,0,w,h);
  if(!craft.naturalWidth || fade<=0) return;
  craftCtx.save();
  craftCtx.globalAlpha=fade*(depth<0?.82:1);
  craftCtx.translate(px,py);
  craftCtx.rotate(heading+Math.PI/2);
  craftCtx.drawImage(craft,-diameter/2,-diameter/2,diameter,diameter);
  craftCtx.restore();
  if(depth<0) {
    craftCtx.save();
    craftCtx.globalCompositeOperation='destination-out';
    craftCtx.translate(x,y);
    craftCtx.rotate(angle);
    craftCtx.beginPath();
    craftCtx.ellipse(0,0,width*.46,width*.24,0,0,Math.PI*2);
    craftCtx.fill();
    craftCtx.beginPath();
    craftCtx.arc(0,0,width*.15,0,Math.PI*2);
    craftCtx.fill();
    craftCtx.restore();
  }
}

function drawOrbit(w,h,t) {
  if(!plates.lens.naturalWidth || !plates.deepfield.naturalWidth) return;
  if(gpu===undefined) {
    gpu=initGPU();
    spaceCanvas.classList.toggle('fallback',!gpu);
  }
  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=location.hash==='#about';
  const outside=journey ? (returning?smooth(.14,.82,t):1-smooth(.74,.94,t)) : Number(!inside);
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
  } else if(journey) {
    // Spiral toward a point above the foreground disk, eclipse, reveal the bio.
    dive=smooth(.04,.82,t)*(1-smooth(.81,.94,t));
    const roll=dive*1.16;
    angle+=roll;
    width*=1+1.85*dive+11*dive**5;
    x+=Math.sin(dive*Math.PI)*.18*w;
    y+=Math.sin(dive*Math.PI)*.12*h;
    fade=1-smooth(.68,.8,t)+smooth(.9,1,t);
  }
  if(gpu) gpu(w,h,x,y,width,angle,dive,fade);
  else {
    spaceCanvas.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${angle}rad) scale(${width/w})`;
    spaceCanvas.style.opacity=fade;
  }
  holeTarget = outside>.99 && !journey ? {x, y, r: full*.42} : null;
  const scale=Math.max(1, spaceCanvas.width/Math.max(1,w));
  if(craftLayer.width!==Math.round(w*scale) || craftLayer.height!==Math.round(h*scale)) {
    craftLayer.width=Math.round(w*scale);
    craftLayer.height=Math.round(h*scale);
  }
  if(outside>.99) orbitShip(w,h,x,y,full,angle,returning?1-t:t);
  else craftCtx.clearRect(0,0,craftLayer.width,craftLayer.height);
}
