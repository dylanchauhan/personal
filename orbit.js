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
uniform sampler2D sky, gas, grain, hull, horizon, eclipse;
uniform vec2 size, center;
uniform float clock, width, angle, dive, fade, descent;
mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }

// The two close views share a photon ring. Track it through the turn,
// bending the foreground plane more quickly than the distant rim.
vec3 crossing(vec2 film,float t) {
  float approach=smoothstep(.28,.66,t);
  vec2 q=turn(.1-.32*approach)*film/(1.1+.68*approach*approach);
  q.y+=.23*approach*approach;
  q.x+=.06*sin(approach*4.);
  vec2 st=q*vec2(.546,1.)+.5;
  float nearPlane=smoothstep(.367,.63,st.y);
  st.x+=nearPlane*.002*sin(36.*st.y+clock*2.);
  vec3 rim=mix(textureLod(horizon,st,0.).rgb,textureLod(eclipse,st,0.).rgb,approach);
  float line=abs(st.y-.367);
  rim+=vec3(1.,.5,.16)*(.31*exp(-line*250.)+.1*exp(-line*28.));
  return rim*(1.-smoothstep(.475,.67,t));
}

void main() {
  if(descent>.675 && descent<.92) {color=vec4(0,0,0,1);return;}
  vec2 film=(uv-.5)*size/max(size.y,size.x*.546);
  if(descent>.36 && descent<=.675) {
    color=vec4(crossing(film,descent),1.);
    return;
  }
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
  vec3 col = stars * smoothstep(.129,.139,r) * .62;
  // Subpixel stars visible on a native UHD monitor.
  vec2 cell=skyUV*vec2(920.,540.);
  vec2 seed=textureLod(grain,(floor(cell)+.5)/512.,0.).rg;
  vec2 delta=fract(cell)-(.24+.52*seed);
  col+=vec3(.74,.85,1.)*smoothstep(.966,1.,seed.x)*max(0.,1.-dot(delta,delta)*51.)*smoothstep(.14,.18,r);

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
    plasma*=mix(vec3(1.18,1.01,.84),vec3(1.14,1.04,.91),dive);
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
  float halo=exp(-abs(r-.166)*23.);
  col+=vec3(.33,.19,.12)*halo+vec3(.042,.064,.095)*exp(-r*r*4.)*smoothstep(.095,.24,r);
  col+=vec3(.25,.115,.05)*exp(-abs(p.y-.054)*76.-abs(p.x)*3.);
  if(descent>0. && descent<=.36) {
    float t=descent;
    if(t>.28) col=mix(col,crossing(film,t),smoothstep(.28,.36,t));
    float pass=smoothstep(.09,.355,t);
    if(pass>0.) {
      vec2 st=turn(.26-pass*.49)*film*vec2(.554,1.)/(1.38+.72*pass)+vec2(.48,.46);
      vec4 ship=textureLod(hull,clamp(st,.002,.998),0.);
      vec3 reflection=vec3(1.,.58,.27)*exp(-length(st-vec2(.61,.59))*6.)*.31;
      col=mix(col,ship.rgb+reflection,ship.a*smoothstep(.09,.16,t)*(1.-smoothstep(.265,.35,t)));
    }
  }
  color=vec4(col*fade,1.);
}`;

// A perspective field of tumbling, faceted fragments. Each point follows
// its own trajectory past the camera instead of stretching into a line.
const dustVertex=`#version 300 es
uniform float t;
uniform vec2 viewport;
out vec4 params;
float rand(float id) {return fract(sin(id*12.9898)*43758.5453);}
void main() {
  float id=float(gl_VertexID)+1.;
  float depth=fract(rand(id+51.)-.81*t);
  vec2 xy=vec2(rand(id),rand(id+9.))-.5;
  float rarity=rand(id+84.);
  vec2 p=xy*1.8/max(.015,depth);
  p.x*=viewport.y/viewport.x;
  float theta=t*.32;
  p=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p;
  gl_Position=vec4(p,0,1);
  gl_PointSize=clamp(viewport.y*(.0015+.019*pow(rarity,17.))/max(depth,.02),1.,230.);
  float light=smoothstep(.0,.26,t)*(1.-smoothstep(.57,1.,t));
  params=vec4(id+rand(id+23.)*t*6.,light*(1.-depth)*(.38+.85*rand(id+13.)),rand(id+65.),depth);
}`;
const dustFragment=`#version 300 es
precision highp float;
in vec4 params;
uniform sampler2D grain;
out vec4 color;
void main() {
  float a=params.x;
  vec2 local=(gl_PointCoord-.5)*2.;
  vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*local;
  p.x*=1.15+params.z*2.3;
  vec2 uv=p/512.+params.z;
  vec2 rock=textureLod(grain,uv*3.,0.).rg;
  vec2 chips=textureLod(grain,uv*15.,0.).rg;
  float edge=length(p)+.16*(rock.x-.5)+.09*(chips.y-.5);
  float d=max(edge,abs(p.x+.45*p.y)+.22*params.z);
  float blur=.06+.22*(1.-smoothstep(.06,.32,params.w));
  float light=clamp(.29-.32*local.y+.13*local.x+.48*(rock.y-.5)+.25*(chips.x-.5),.045,.95);
  float alpha=(1.-smoothstep(.69-blur,.69+blur,d))*params.y*(1.-smoothstep(.78,.98,length(local)));
  color=vec4(vec3(.87,.89,.93)*light,alpha);
}`;

const spaceCanvas=document.querySelector('#space');
const craft=document.createElement('img');
craft.src='ship.webp';
craft.alt='';
craft.className='craft';
spaceCanvas.after(craft);
const plates={};
for (const name of ['deepfield','lens','hull','horizon','eclipse']) {
  const image=new Image();
  image.src=`${name}.${['deepfield','lens'].includes(name)?'jpg':'webp'}`;
  plates[name]=image;
}
let gpu;
function link(gl,vs,fs) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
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
  return program;
}
function initGPU() {
  const gl=spaceCanvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  if (!gl) return null;
  const program=link(gl,vertex,fragment);
  const dust=link(gl,dustVertex,dustFragment);
  if(!program || !dust) return null;
  const dustTime=gl.getUniformLocation(dust,'t');
  const viewport=gl.getUniformLocation(dust,'viewport');
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(dust);
  gl.uniform1i(gl.getUniformLocation(dust,'grain'),2);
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
  texture(3,'hull',plates.hull);
  texture(4,'horizon',plates.horizon);
  texture(5,'eclipse',plates.eclipse);
  // Prime the second pipeline before a visitor starts the approach.
  gl.useProgram(dust);
  gl.uniform2f(viewport,1,1);
  gl.enable(gl.BLEND);
  gl.drawArrays(gl.POINTS,0,1);
  gl.disable(gl.BLEND);
  gl.useProgram(program);
  const uniforms=['size','center','clock','width','angle','dive','fade','descent'].map(uniform);
  return (w,h,x,y,width,angle,dive,fade,descent)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform2f(uniforms[0],w,h);
    gl.uniform2f(uniforms[1],x,y);
    gl.uniform1f(uniforms[2],elapsed);
    gl.uniform1f(uniforms[3],width);
    gl.uniform1f(uniforms[4],angle);
    gl.uniform1f(uniforms[5],dive);
    gl.uniform1f(uniforms[6],fade);
    gl.uniform1f(uniforms[7],descent);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(descent>.51 && descent<.85) {
      gl.useProgram(dust);
      gl.uniform1f(dustTime,(descent-.51)/.34);
      gl.uniform2f(viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.enable(gl.BLEND);
      gl.drawArrays(gl.POINTS,0,4600);
      gl.disable(gl.BLEND);
      gl.useProgram(program);
    }
  };
}
spaceCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;});
spaceCanvas.addEventListener('webglcontextrestored',()=>{gpu=undefined;draw();});

function smooth(a,b,v) {
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
}

function orbitShip(w,h,x,y,width,angle,approach) {
  // Keep the projected ellipse beyond even the outermost luminous dust.
  // Solve Kepler's equation so angular velocity peaks at the near pass.
  const narrow=w<1.42*h;
  const e=narrow?.035:.09;
  const mean=3.34+elapsed*.235+approach**2*3.2;
  let a=mean;
  for(let i=0;i<3;i++) a-=(a-e*Math.sin(a)-mean)/(1-e*Math.cos(a));
  const depth=Math.sin(a);
  const rush=journey?.returning ? 0 : smooth(0,.19,approach);
  const diameter=Math.min(285,Math.max(50,width*.146))*(1+.14*depth)*(1+2.8*rush);
  const major=Math.min(w*.405,width*.62);
  const minor=Math.min(h*.252,width*.32);
  const dx=major*(Math.cos(a)-e)*(1+.4*rush), dy=minor*depth*(1+.75*rush);
  const bank=angle*.76;
  const px=x+dx*Math.cos(bank)-dy*Math.sin(bank);
  const py=y+dy*Math.cos(bank)+dx*Math.sin(bank);
  craft.style.opacity=1-smooth(.015,.15,approach);
  craft.style.transform=`translate3d(${px}px,${py}px,0) scale(${diameter/256}) scaleX(${.88+.11*Math.cos(a)}) rotate(${elapsed*.49}rad)`;
}

function drawOrbit(w,h,t) {
  if(Object.values(plates).some(image=>!image.complete)) return;
  if(gpu===undefined) {
    gpu=Object.values(plates).every(image=>image.naturalWidth)?initGPU():null;
    spaceCanvas.classList.toggle('fallback',!gpu);
  }
  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=location.hash==='#about';
  const outside=journey ? (returning?smooth(.14,.82,t):1-smooth(.74,.94,t)) : Number(!inside);
  const profileY=mobile ? (82+Math.min(335,Math.max(155,innerHeight*.27)))*.55+14 : h*.49;
  const full=Math.min(w*.83,h*1.06);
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
    dive=smooth(0,.39,t)*(1-smooth(.77,.91,t));
    angle+=dive*.24;
    width*=1+3.6*dive**2;
    x+=Math.sin(dive*Math.PI)*.12*w;
    y+=Math.sin(dive*Math.PI)*.1*h;
    fade=smooth(.92,1,t);
    if(t<.68) fade=1;
  }
  if(gpu) gpu(w,h,x,y,width,angle,dive,fade,returning?0:t);
  else {
    spaceCanvas.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${angle}rad) scale(${width/w})`;
    spaceCanvas.style.opacity=fade;
  }
  craft.hidden=outside<.99;
  if(!craft.hidden) orbitShip(w,h,x,y,full,angle,returning?1-t:t);
}
