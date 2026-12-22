// All distances in the shader are relative to the width of the disk.
// This is an optical approximation, not a general relativity integrator.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0-p.y);
  gl_Position = vec4(p*2.0-1.0,0,1);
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
const plates={};
for (const name of ['deepfield','plasma','hull','lander','near']) {
  const image=new Image();
  image.src=`${name}.${name==='deepfield'?'jpg':'webp'}`;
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
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,image?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name),index);
    if(image) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
    } else {
      const data=new Uint8Array(512*512*2);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,512,0,gl.RG,gl.UNSIGNED_BYTE,data);
    }
  }
  texture(0,'sky',plates.deepfield);
  texture(1,'gas',plates.plasma);
  texture(2,'grain');
  texture(3,'hull',plates.hull);
  texture(4,'lander',plates.lander);
  texture(6,'nearHull',plates.near);
  gl.activeTexture(gl.TEXTURE5);
  const trace=createRayTable(gl);
  gl.uniform1i(uniform('rays'),5);
  // Prime the second pipeline before a visitor starts the approach.
  gl.useProgram(dust);
  gl.uniform2f(viewport,1,1);
  gl.enable(gl.BLEND);
  gl.drawArrays(gl.POINTS,0,1);
  gl.disable(gl.BLEND);
  gl.useProgram(program);
  const uniforms=['size','center','clock','width','angle','dive','fade','descent','onboard','radius','closeup'].map(uniform);
  return (w,h,x,y,width,angle,dive,fade,descent,onboard,radius,closeup)=>{
    trace(radius);
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform2f(uniforms[0],w,h);
    gl.uniform2f(uniforms[1],x,y);
    gl.uniform1f(uniforms[2],elapsed);
    gl.uniform1f(uniforms[3],width);
    gl.uniform1f(uniforms[4],angle);
    gl.uniform1f(uniforms[5],dive);
    gl.uniform1f(uniforms[6],fade);
    gl.uniform1f(uniforms[7],descent);
    gl.uniform1f(uniforms[8],onboard);
    gl.uniform1f(uniforms[9],radius);
    gl.uniform1f(uniforms[10],closeup||0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(descent>.57 && descent<.865) {
      gl.useProgram(dust);
      gl.uniform1f(dustTime,(descent-.57)/.295);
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
  const phase=elapsed*.115;
  const full=Math.min(w*.50,h*.74);
  const profileWidth=mobile ? Math.min(w*1.14,530) : w*.74;
  let width=profileWidth*(1-outside)+full*outside;
  let x=w*(mobile ? .5 : .76-.26*outside);
  let y=profileY*(1-outside)+h*.505*outside;
  // Mounted camera: the black hole drifts within the aperture as the
  // station banks. No re-framing cut when the visitor starts the dive.
  let angle=.08+.045*Math.sin(phase+.3);
  let fade=1,dive=0,onboard=outside,closeup=0;
  let radius=18;
  // The mount is on the station, so the hole only drifts inside the aperture.
  x+=Math.sin(phase)*.018*w*outside;
  y+=Math.sin(phase*1.7)*.012*h*outside;
  width*=1+.03*Math.cos(phase)*outside;
  if (returning) {
    dive=Math.sin(Math.PI*t)**2;
    radius=18-14.6*dive;
    closeup=dive;
    angle+=.2*dive;
  } else if(journey) {
    dive=smooth(0,.8,t);
    // Hold outside the photon sphere while the horizon fills the frame.
    // Going closer than that puts the whole view inside the shadow.
    radius=18*Math.pow(3.55/18,smooth(0,.64,t));
    angle+=.16*dive;
    closeup=smooth(.40,.52,t);
    onboard=outside*(1-smooth(.78,.88,t));
    fade=1-smooth(.8,.9,t)+smooth(.94,1,t);
  }
  if(gpu) gpu(w,h,x,y,width,angle,dive,fade,returning?0:t,onboard,radius,closeup);
  else {
    spaceCanvas.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${angle}rad) scale(${width/w})`;
    spaceCanvas.style.opacity=fade;
  }
}
