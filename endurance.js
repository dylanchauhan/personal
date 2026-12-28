// Orbit and profile share the same static mesh and instrument-panel atlas.
// Local +Z runs along the docking axis, towards the Ranger's nose.
(() => {
  const tau = 2*Math.PI;
  const add = (a,b) => a.map((n,i)=>n+b[i]);
  const sub = (a,b) => a.map((n,i)=>n-b[i]);
  const scale = (a,k) => a.map(n=>n*k);
  const unit = a => scale(a, 1/Math.hypot(...a));
  const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
  let mesh, atlas;

  function buildAtlas(){
    const canvas = document.createElement('canvas');
    canvas.width=1024; canvas.height=1024;
    const ctx=canvas.getContext('2d');
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    let seed=437;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function panel(x,y,w,h,c){
      rect(x,y,w,h,'#414850');rect(x+1,y+1,w-2,h-2,c);
      rect(x+1,y+1,w-2,2,'#fff9');rect(x+1,y+1,2,h-2,'#fff8');
      rect(x+1,y+h-3,w-2,2,'#11213760');
    }
    for(let t=0;t<8;t++){
      ctx.setTransform(1,0,0,1,512*(t%2),256*(t>>1));
      rect(0,0,512,256,'#71767c');
      for(let x=0;x<8;x++)for(let y=0;y<4;y++){
        const c=207+41*rand();
        panel(x*64,y*64,65,65,'rgb('+c+','+c+','+(c-3)+')');
        for(let b=0;b<4;b++)rect(x*64+4+(b%2)*56,y*64+4+(b>>1)*56,2,2,'#71757b');
      }
      if(t===0||t===1){
        for(let j=0;j<2;j++){
          const y=19+j*116;
          panel(114,y,382,100,'#272c32');
          for(let i=0;i<9;i++){
            rect(119+41*i,y+4,40,92,t===1?'#637280':'#a6b2ba');
            for(let k=0;k<12;k++)rect(119+41*i,y+5+7.5*k,40,1,'#e9fbff88');
            rect(119+41*i,y+6,1,90,'#fcfeff');
          }
          if(t===1)rect(116,y+44,377,49,'#394956d9');
        }
      }
      if(t===2){
        rect(141,0,2,256,'#fff');panel(67,125,44,36,'#bcc2c7');rect(75,132,27,22,'#333a40');
        rect(81,138,8,4,'#fff');
      }
      if(t===3||t===5){
        for(let i=0;i<4;i++){
          panel(16+122*i,25,115,205,'#242a31');
          for(let j=0;j<18;j++)rect(22+i*122,32+10*j,102,4,t===3?'#596271':'#1c1f24');
        }
      }
      if(t===4){
        for(let i=0;i<5;i++){
          panel(12+99*i,16,94,224,'#19222a');
          rect(22+99*i,24,66,200,'#394854');
          for(let j=0;j<15;j++)rect(22+99*i,25+j*13,70,1,'#bed5e0');
        }
      }
      if(t===6){
        for(let i=0;i<7;i++){panel(50+60*i,20,53,74,'#20252b');panel(50+60*i,140,53,74,'#272e34')}
        rect(0,112,512,12,'#353b41');
      }
      if(t<=1||t===7){
        for(let j=0;j<2;j++)for(let k=0;k<3;k++){
          rect(19+29*j,25+35*k,23,27,'#242934');rect(20+29*j,26+35*k,20,6,'#526171');
        }
        rect(19,192,69,16,'#1e2731');rect(20,209,68,5,'#ba6828');
      }
      // Fine pressure seams, foil patches and orange access markings.
      for(let k=0;k<9;k++){
        const x=18+Math.floor(rand()*15)*31,y=12+Math.floor(rand()*7)*32;
        rect(x,y,18,6,'#2b3440a0');rect(x+1,y+1,11,2,'#e6ebed');
        rect(x,y+7,17,1,'#1b2028aa');
        if(k%3===1)rect(x+2,y-3,8,2,'#c06428');
      }
      if(t===2 || t===7){
        ctx.font='bold 17px monospace';ctx.fillStyle='#151821b0';
        ctx.fillText(t===2?'E–04':'E–12',365,213);
        panel(40,187,29,23,'#5a6067');
      }
      // Scatter small service hatches, stencils and weathering into each tile.
      for(let j=0;j<26;j++){
        const x=4+Math.floor(rand()*31)*16, y=4+Math.floor(rand()*15)*16;
        rect(x,y,1+rand()*25,1.2,'#1d223260');
        rect(x,y,1,2+rand()*14,'#090b142b');
        if(j%4===0)panel(x,y,13,9,'#727880');
      }
      for(let i=0;i<240;i++){
        const x=rand()*505,y=rand()*253;
        rect(x,y,rand()*17,rand()*4,rand()>.5?'#ffffff44':'#21252d30');
      }
    }
    const map=ctx.getImageData(0,0,1024,1024);
    for(let i=0;i<map.data.length;i+=4){
      const lum=(rand()-.5)*29;
      for(let k=0;k<3;k++)map.data[i+k]+=lum;
    }
    ctx.putImageData(map,0,0);
    return canvas;
  }

  function buildMesh(){
    const data=[];
    const pale=[1,.99,.96], grey=[.74,.75,.76], steel=[.40,.45,.50], dark=[.145,.17,.20], black=[.054,.061,.068];
    let basis=[[1,0,0],[0,1,0],[0,0,1]];
    const rotate=([x,y,z])=>[0,1,2].map(i=>x*basis[0][i]+y*basis[1][i]+z*basis[2][i]);
    const radial=a=>basis=[[Math.cos(a),Math.sin(a),0],[-Math.sin(a),Math.cos(a),0],[0,0,1]];
    // The reference center chooses the outward normal even on mirrored parts.
    function face(points,center,color,tile=-1){
      const [a,b,c]=points;
      let n=unit(cross(sub(b,a),sub(c,a)));
      if(n.some(v=>!Number.isFinite(v)))return;
      if(sub(a,center).reduce((s,v,i)=>s+v*n[i],0)<0)n=scale(n,-1);
      const normal=rotate(n);
      const coords=points.map((p,i)=>{
        const u=(tile%2)*.5+(i===1||i===2?.495:.005);
        const v=(tile>>1)*.25+(i>=2?.245:.005);
        return [...rotate(p),...normal,...color,tile<0?-1:u,v];
      });
      for(let i=1;i+1<points.length;i++) data.push(...coords[0],...coords[i],...coords[i+1]);
    }
    function loft(sections,center,color,tiles=[],cap=color){
      const count=sections[0].length;
      face(sections[0],center,cap);face(sections.at(-1),center,cap);
      for(let i=1;i<sections.length;i++){
        const a=sections[i-1],b=sections[i];
        for(let j=0;j<count;j++){
          const k=(j+1)%count;
          face([a[j],b[j],b[k],a[k]],center,color,tiles[j]);
        }
      }
    }
    function box(x,y,z,w,h,d,color,tile=-1){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const ends=[-1,1].map(s=>corners.map(([a,b])=>[x+w*.5*a,y+h*.5*b,z+d*.5*s]));
      const mid=[x,y,z];
      for(const p of ends)face(p,mid,color,tile);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        face([ends[0][j],ends[0][k],ends[1][k],ends[1][j]],mid,color);
      }
    }
    function plate(x,y,z,w,h,color,tile){
      face([[x,y-h,z-w],[x,y-h,z+w],[x,y+h,z+w],[x,y+h,z-w]],[x-.05*Math.sign(x-7.5),y,z],color,tile);
    }
    function tube(a,b,r,color,r2=r,count=10){
      const d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),v=cross(d,u);
      const ring=(origin,radius)=>Array.from({length:count},(_,i)=>add(origin,
        add(scale(u,radius*Math.cos(tau*i/count)),scale(v,radius*Math.sin(tau*i/count)))));
      loft([ring(a,r),ring(b,r2)],scale(add(a,b),.5),color);
    }
    function bevel(w,h,r){
      return [[-w+r,h],[w-r,h],[w,h-r],[w,-h+r],[w-r,-h],[-w+r,-h],[-w,-h+r],[-w,h-r]];
    }
    // Twelve pressure modules and their airlocks, in three interleaved families.
    for(let i=0;i<12;i++){
      radial(i*tau/12);
      const kind=i%3, w=[1.06,.96,.94][kind],h=[1.03,1.15,.85][kind],tip=[9.63,9.41,9.96][kind];
      const section=(x,y,z,offset=0)=>bevel(y,z,.15).map(([a,b])=>[x,a,b+offset]);
      const body=kind===1?[section(6.16,w,h),section(8.36,w,h),section(tip,w-.07,h-.12,-.29)]:
        [section(6.12,w,h),section(tip,w,h)];
      loft(body,[7.7,0,0],pale,[kind===0?0:kind===1?2:1,-1,kind===1?2:7,-1,kind===1?2:0,-1,7],grey);
      // Stepped equipment bays and thruster bells are visible at glancing angles.
      box(6.07,0,0,.2,1.6,1.43,dark);
      box(5.93,0,0,.13,1.26,1.24,steel,5);
      plate(5.85,0,0,.59,.60,steel,kind===0?5:4);
      // Recessed avionics at the inboard pressure bulkhead.
      for(const side of [-1,1]){
        for(const z of [-.46,0,.46]) {
          box(5.88,side*.70,z,.31,.18,.28,dark);
          box(5.78,side*.70,z,.14,.13,.19,steel);
        }
        const edge=side*(w-.06);
        box(6.33,edge,h+.019,.64,.12,.086,steel);
        box(6.31,edge,h+.067,.29,.085,.023,black);
        if(kind!==1){
          box(7.95,edge,h+.013,2.36,.053,.048,grey);
          box(7.95,edge,h+.041,2.35,.027,.015,pale);
          for(const x of [6.87,7.75,8.72])box(x,edge,h+.04,.046,.112,.05,steel);
        }else{
          box(7.18,side*.82,h+.012,.85,.073,.047,grey);
          box(6.92,side*.64,h+.016,.19,.19,.04,steel);
          box(6.92,side*.64,h+.04,.107,.115,.017,black);
        }
      }
      const capZ=kind===1?-.29:0;
      plate(tip+(kind===2?.13:.012),0,capZ,h-.19,w-.17,kind===2?steel:grey,kind===2?5:7);
      for(const side of [-1,1]){
        // Narrow thermal louvers, plumbing and recessed corner latches.
        const y=side*(w+.018);
        face([[6.6,y,-.51],[8.92,y,-.51],[8.92,y,.49],[6.6,y,.49]],
          [7.2,0,0],kind===1?grey:steel,kind===0?4:3);
        box(7.42,side*(w-.15),-h-.03,2.46,.056,.065,grey);
        for(const sign of [-1,1]){
          box(6.22,side*(w-.17),sign*(h-.13),.35,.25,.26,dark);
          box(6.22,side*(w-.17),sign*(h+.005),.18,.106,.025,steel);
        }
      }
      if(kind===2){
        box(tip+.06,0,0,.12,w*2,h*1.95,dark);
        for(const y of [-.44,.44]) {
          tube([7.7,y,-h],[7.7,y,-h-.22],.31,steel,.26);
          tube([7.7,y,-h-.22],[7.7,y,-h-.62],.25,dark,.4);
          tube([7.7,y,-h-.62],[7.7,y,-h-.64],.34,black);
        }
      }else if(kind===0){
        for(const s of [-1,1]){
          box(8.04,s*(w+.02),.1,2.48,.09,1.26,dark);
          box(8.06,s*(w+.105),.1,2.38,.08,1.14,steel);
          for(let k=0;k<3;k++)box(6.55+k*.21,s*.35,h+.024,.13,.20,.052,dark);
        }
      }else{
        box(7.61,0,-h-.05,2.6,1.61,.14,grey,2);
        for(const s of [-1,1])box(7.16,s*.94,.92,1.68,.046,.055,dark);
      }
      for(const s of [-1,1]){
        box(6.35,s*.86,-.07,.19,.16,1.35,steel);
        tube([6.94,s*w,0],[6.94,s*1.9,0],.345,pale);
        tube([6.94,s*1.18,0],[6.94,s*1.24,0],.383,dark);
      }
      radial((i+.5)*tau/12);
      tube([7.185,0,-.49],[7.185,0,.49],.51,grey,.51,12);
      for(const s of [-1,1]){
        tube([7.185,0,s*.49],[7.185,0,s*.56],.436,pale);
        tube([7.185,0,s*.56],[7.185,0,s*.60],.345,dark);
        box(7.185,0,s*.608,.48,.42,.03,grey,4);
        for(let k=0;k<6;k++) {
          const a=k*tau/6;
          box(7.185+.39*Math.cos(a),.39*Math.sin(a),s*.61,.062,.062,.06,steel);
        }
        box(7.51,0,s*.40,.41,.29,.28,dark);
        box(7.58,0,s*.44,.31,.205,.27,grey);
        box(6.61,0,s*.24,.47,.21,.27,steel);
        box(6.41,0,s*.245,.20,.32,.33,dark);
      }
      if(i%3===1){
        tube([7.58,0,0],[7.86,0,0],.32,steel);
        tube([7.86,0,0],[8.04,0,0],.36,pale,.3);
      }
    }
    radial(0);
    // A single structural spine, not a radial wheel of spokes.
    tube([-6.16,0,0],[2.05,0,0],.48,pale,.48,16);
    for(const x of [-5.81,-5.63,-4.2,-2.5,-2.26,-1.4,1.16,1.92])
      tube([x,0,0],[x+.14,0,0],.525,dark);
    for(const x of [-5.31,-4.92,-3.81,-3.28,-2.96,-1.9,.92,1.61])
      tube([x,0,0],[x+.035,0,0],.491,grey);
    tube([0,0,-1.64],[0,0,1.23],.78,steel,.78,16);
    for(const z of [-1.43,-1.04,.72,1.08])tube([0,0,z],[0,0,z+.19],.93,dark,.93,16);
    tube([0,0,-1.65],[0,0,-1.78],.64,grey);
    tube([0,0,-1.78],[0,0,-1.82],.48,black);
    tube([0,0,-1.82],[0,0,-1.84],.27,steel);
    for(const side of [-1,1]){
      tube([-5.87,side*.4,.29],[-1.14,side*.4,.29],.037,steel);
      box(-1.58,side*.45,.12,.82,.23,.71,steel,3);
      tube([0,0,side*.27],[0,side*1.62,side*.27],.29,grey);
    }
    // The landers have stepped, sloping shoulders and recessed docking wells.
    for(const side of [-1,1]){
      const section=(x,w,h,z)=>bevel(w,h,.085).map(([a,b])=>[x,side*(1.32+a),z+b]);
      loft([section(-2.09,.43,.32,-.59),section(-1.12,.68,.65,-.42),
            section(.88,.69,.63,-.42),section(2.02,.33,.29,-.57)],
            [0,side*1.3,-.46],grey,[7,-1,6,-1,5,-1,4],dark);
      box(0,side*1.35,.234,1.04,.79,.09,steel,6);
      for(const x of [-1.45,1.45]){
        tube([x,side*1.51,-.81],[x,side*1.51,-1.38],.23,dark,.35);
        tube([x,side*1.51,-1.386],[x,side*1.51,-1.401],.275,black);
        box(x*.72,side*1.74,.165,.49,.27,.17,steel,5);
        box(x*.72,side*1.74,.258,.38,.13,.025,black);
        tube([x*.84,side*1.94,-.38],[x*.80,side*2.18,-.38],.21,steel,.13);
      }
      for(let k=0;k<5;k++)box(-.77+.38*k,side*2.01,-.28,.23,.07,.26,black);
    }
    // Ranger fuselage, swept shoulders, heat shielding and raised cockpit.
    const hull=(z,w,h,dy)=>bevel(w,h,Math.min(h*.66,.22)).map(([x,y])=>[x,y+dy,z]);
    loft([hull(.95,1.42,.58,0),hull(2.35,1.28,.66,.09),hull(3.66,.81,.39,.06),hull(5.45,.58,.10,-.15)],
      [0,0,2.2],grey,[6,-1,7,-1,3,-1,7],dark);
    for(const s of [-1,1]){
      const wing=[[s*.54,-.21,5.45],[s*1.97,-.21,1.21],[s*.68,-.21,1.21]];
      loft([wing,wing.map(([x,y,z])=>[x,y-.22,z])],[s,-.31,2.25],dark,[],steel);
      box(s*1.18,-.22,1.18,.84,.24,.36,black);
      for(let i=0;i<3;i++) box(s*(.36+i*.25),.685,1.77,.18,.06,.57,black);
    }
    loft([hull(2.23,.78,.27,.64),hull(2.96,.74,.26,.56),hull(3.64,.42,.14,.36)],[0,.57,2.79],dark,[4,-1,5,-1,5],steel);
    // Heat shield seams, nose fairing and recessed cockpit windows.
    for(const side of [-1,1]){
      tube([side*1.84,-.18,1.27],[side*.57,-.18,5.4],.064,grey,.026,6);
      tube([side*1.24,.38,2.32],[side*.54,-.05,5.40],.042,steel,.026,6);
      box(side*1.35,-.07,1.59,.48,.3,.52,steel,6);
      for(let k=0;k<3;k++) {
        const z=2.40+.33*k;
        box(side*(.63-.055*k),.69-.11*k,z,.33,.20,.233,black);
      }
      for(let k=0;k<4;k++)box(side*(.34+.21*k),-.587,1.84,.143,.055,.61,steel);
    }
    // Faceted glazing follows the sloping foredeck.
    for(const sign of [-1,1]){
      const pane=(u,v)=>[sign*(.036+u*(.77-.31*v)),.98-.52*v,2.63+v*1.03];
      for(let j=0;j<3;j++){
        const u=j/3+.018, v=(j+1)/3-.018;
        face([pane(u,.12),pane(v,.12),pane(v,.86),pane(u,.86)],[0,0,2.76],[.075,.145,.19]);
      }
      for(let k=0;k<4;k++)tube(pane(k/3,.08),pane(k/3,.89),.023,grey,.02,5);
      for(let k=0;k<5;k++){
        const z=1.47+k*.32, x=sign*(1.77-.34*(z-1.47));
        tube([x,-.19,z],[x-sign*.48,-.19,z],.018,grey,.018,5);
      }
      tube([sign*.48,-.15,5.41],[sign*.48,-.15,5.48],.047,[1.3,1.46,1.6]);
    }
    // Recessed thruster apertures and independently fastened side plating.
    for(let i=0;i<12;i++){
      radial(i*tau/12);
      const tip=[9.63,9.41,9.96][i%3],w=[1.06,.96,.94][i%3];
      for(const side of [-1,1]){
        for(const k of [-1,1]){
          const y=side*.51,z=k*.38-(i%3===1?.29:0);
          const x=tip+(i%3===2?.13:.02);
          tube([x,y,z],[x+.084,y,z],.145,steel,.13,8);
          tube([x+.086,y,z],[x+.094,y,z],.103,black,.103,8);
        }
        tube([6.35,side*(w+.08),-.57],[8.49,side*(w+.08),-.57],.039,grey,.039,5);
        box(7.19,side*(w+.09),.62,.4,.075,.11,black);
        box(7.19,side*(w+.13),.63,.26,.035,.047,[1.08,1.25,1.43]);
      }
    }
    return new Float32Array(data);
  }
  const vertex=`#version 300 es
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 albedo;
  layout(location=3) in vec2 tex;
  uniform mat3 transform;
  out vec3 n,base,shadowPos,local;
  uniform mat3 sunBasis;
  uniform bool depthPass;
  out vec2 uv;
  void main(){
    local=point;
    vec3 p=transform*point;
    float perspective=1.-p.z*.011;
    gl_Position=vec4(p.xy*.089,-p.z*.078,perspective);
    vec3 q=sunBasis*p;
    shadowPos=q*.045+.5;
    if(depthPass)gl_Position=vec4(q*.09,1.);
    n=transform*normal;
    uv=tex;
    // Occlusion under the outer shell and around recessed collar joints.
    float cavity=(1.-smoothstep(6.3,7.7,length(point.xy)))*smoothstep(4.,5.9,length(point.xy));
    base=albedo*(1.-.33*cavity);
    base*=.97+.03*cos(dot(point,vec3(12.,43.,21.)));
  }`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 n,base,shadowPos,local;
  uniform highp sampler2DShadow shadow;
  uniform bool depthPass;
  in vec2 uv;
  uniform sampler2D panels;
  uniform vec3 light;
  out vec4 color;
  void main(){
    if(depthPass){color=vec4(1.);return;}
    vec3 paint=base;
    if(uv.x>=0.) paint*=texture(panels,uv).rgb;
    // Keep the finely divided heat-shield tiles anchored to the hull.
    vec3 tile=fract(local*vec3(4.,4.,5.));
    vec3 seam=min(tile,1.-tile);
    vec3 spacing=max(fwidth(local)*vec3(4.,4.,5.),vec3(.001));
    vec3 edge=1.-smoothstep(vec3(.0),vec3(.016)+spacing*.5,seam);
    float detail=dot(edge*max(vec3(0.),1.-spacing*1.9),smoothstep(vec3(.001),vec3(.01),spacing));
    paint*=1.-.085*detail;
    float ndl=max(0.,dot(n,light));
    vec3 lookup=shadowPos-vec3(0,0,.0015+.003*(1.-ndl));
    vec2 tap=.65/vec2(textureSize(shadow,0));
    float visibility=.25*(texture(shadow,lookup+vec3(tap,0))+texture(shadow,lookup-vec3(tap,0))
      +texture(shadow,lookup+vec3(tap.x,-tap.y,0))+texture(shadow,lookup+vec3(-tap.x,tap.y,0)));
    float glint=max(0.,dot(n,normalize(light+vec3(0,0,1))));
    float rim=pow(1.-clamp(n.z,0.,1.),3.);
    float sky=max(0.,dot(n,vec3(.11,.83,.54)));
    vec3 cold=vec3(.18,.211,.26)+vec3(.19,.20,.22)*sky;
    vec3 key=vec3(1.04,.99,.925)*pow(ndl,.78)*visibility;
    vec3 lit=paint*(cold+key+.14*rim);
    lit+=vec3(.12,.15,.20)*pow(max(0.,dot(n,normalize(vec3(-light.xy,.55)))),10.);
    lit+=.28*pow(glint,38.)*vec3(1.,.94,.81)*visibility;
    float engine=1.-smoothstep(2.2,3.7,length(local.xy));
    lit+=engine*paint*vec3(.12,.15,.19);
    if(base.b>1.12)lit+=vec3(.48,.63,.86);
    vec3 excess=max(lit-.79,vec3(0.));
    color=vec4(lit-excess+.21*(1.-exp(-excess*4.76)),1.);
  }`;

  window.createEndurance = canvas => {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
        console.warn(gl.getShaderInfoLog(shader));return null;
      }
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    mesh??=buildMesh();
    atlas??=buildAtlas();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===3?2:3,gl.FLOAT,false,44,12*i);
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(gl.getError()!==gl.NO_ERROR)return null;
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    const transform=gl.getUniformLocation(program,'transform'),light=gl.getUniformLocation(program,'light');
    // Render a light-space depth map before the visible pass. The smaller
    // map keeps the cost proportional to the on-screen spacecraft.
    const side=canvas.id==="portrait"?2048:384;
    const depthPass=gl.getUniformLocation(program,'depthPass');
    const sunBasis=gl.getUniformLocation(program,'sunBasis');
    const depthTexture=gl.createTexture(), target=gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,depthTexture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,side,side);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,'shadow'),1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthTexture,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
    const dummy=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,dummy);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,1,1);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    const sun=new Float32Array(9);
    const matrix=new Float32Array(9);
    return ({heading=0,roll=0,tilt=0,lightAngle=0})=>{
      const c=Math.cos(heading),s=Math.sin(heading),t=Math.sin(tilt),u=Math.cos(tilt);
      const a=Math.cos(roll),b=Math.sin(roll);
      matrix.set([c*u*a-s*b,-s*u*a-c*b,-t*a,c*u*b+s*a,-s*u*b+c*a,-t*b,c*t,-s*t,u]);
      const lx=Math.cos(lightAngle),ly=-Math.sin(lightAngle);
      sun.set([-ly,-.53*lx,-.848*lx,lx,-.53*ly,-.848*ly,0,.848,-.53]);
      gl.uniformMatrix3fv(sunBasis,false,sun);
      gl.uniformMatrix3fv(transform,false,matrix);
      gl.uniform1i(depthPass,1);
      gl.bindTexture(gl.TEXTURE_2D,dummy);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,side,side);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/11);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,depthTexture);
      gl.uniform1i(depthPass,0);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(transform,false,matrix);
      gl.uniform3f(light,.848*lx,.848*ly,.53);
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/11);
    };
  };
})();
