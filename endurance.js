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

  function buildAtlas(canvasForExport){
    const scale = canvasForExport ? 4 : 2;
    const size = 1024 * scale;
    const canvas = typeof document === 'undefined'
      ? new OffscreenCanvas(size, size)
      : document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    let seed=437;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function panel(x,y,w,h,c){
      rect(x,y,w,h,'#8a8e90');rect(x+1,y+1,w-2,h-2,c);
      rect(x+1,y+1,w-2,2,'#fff9');rect(x+1,y+1,2,h-2,'#fff8');
      rect(x+1,y+h-3,w-2,2,'#11213760');
    }
    for(let t=0;t<8;t++){
      ctx.setTransform(scale,0,0,scale,512*scale*(t%2),256*scale*(t>>1));
      rect(0,0,512,256,'#71767c');
      for(let x=0;x<8;x++)for(let y=0;y<4;y++){
        const c=226+22*rand();
        panel(x*64,y*64,65,65,'rgb('+c+','+c+','+(c-3)+')');
        for(let b=0;b<4;b++)rect(x*64+4+(b%2)*56,y*64+4+(b>>1)*56,2,2,'#71757b');
      }
      if(t===0||t===1){
        for(let j=0;j<2;j++){
          const y=19+j*116;
          panel(114,y,382,100,'#272c32');
          for(let i=0;i<9;i++){
            rect(119+41*i,y+4,40,92,t===1?'#8d9eaa':'#bac6cf');
            for(let k=0;k<12;k++)rect(119+41*i,y+5+7.5*k,40,1,'#e9fbff88');
            rect(119+41*i,y+6,1,90,'#fcfeff');
          }
          if(t===1){
            rect(116,y+44,377,49,'#526573bd');
            rect(116,y+47,377,2,'#d9e4e6');
          }
          for(const x of [119,489])rect(x,y+5,3,89,'#b5bbc1');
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
      // Foil creases and faint grime collect at panel boundaries.
      if(t===2 || t===7){
        for(let k=0;k<135;k++){
          const x=rand()*512,y=rand()*256;
          ctx.beginPath();
          ctx.moveTo(x,y);
          ctx.lineTo(x+rand()*14,y+rand()*9);
          ctx.lineTo(x+rand()*20,y-3);
          ctx.fillStyle=k%2?'#3337310c':'#ffffff34';
          ctx.fill();
        }
        for(let x=64;x<512;x+=64){
          const stain=ctx.createLinearGradient(x-9,0,x+5,0);
          stain.addColorStop(0,'#30363b00');
          stain.addColorStop(.65,'#30363b16');
          stain.addColorStop(1,'#30363b00');
          rect(x-9,0,14,256,stain);
        }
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
    // Add patina in strips so a 4K atlas never needs a second full CPU copy.
    for(let top=0;top<canvas.height;top+=128){
      const map=ctx.getImageData(0,top,canvas.width,128);
      for(let i=0;i<map.data.length;i+=4){
        const lum=(rand()-.5)*18;
        for(let k=0;k<3;k++)map.data[i+k]+=lum;
      }
      ctx.putImageData(map,0,top);
    }
    return canvas;
  }

  function buildMesh(flat=false){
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
          box(7.18,side*.82,h+.016,.85,.073,.047,grey);
          box(6.92,side*.64,h+.016,.19,.19,.04,steel);
          box(6.92,side*.64,h+.04,.107,.115,.017,black);
        }
      }
      // Layered docking collars, service conduits and radiator hinges.
      for(const sign of [-1,1]){
        const z=sign*.43;
        tube([6.14,w+.012,z],[6.83,w+.012,z],.042,steel,.042,8);
        tube([6.14,w+.012,z],[5.94,w-.15,z],.042,steel,.042,8);
        for(const y of [sign*1.31,sign*1.61]){
          tube([6.94,y-.026,0],[6.94,y+.026,0],.368,grey,.368,12);
        }
        if(kind!==1){
          for(const x of [7.13,8.33,tip-.21]){
            box(x,sign*(w-.13),h+.06,.095,.115,.055,dark);
            box(x,sign*(w-.13),h+.093,.063,.085,.019,pale);
          }
        }
      }
      const capZ=kind===1?-.29:0;
      plate(tip+(kind===2?.126:.012),0,capZ,h-.19,w-.17,kind===2?steel:grey,kind===2?5:7);
      for(const side of [-1,1]){
        // Narrow thermal louvers, plumbing and recessed corner latches.
        const y=side*(w+.018);
        face([[6.6,y,-.51],[8.92,y,-.51],[8.92,y,.49],[6.6,y,.49]],
          [7.2,0,0],kind===1?grey:steel,kind===0?4:3);
        box(7.42,side*(w-.15),-h-.03,2.46,.056,.065,grey);
        for(const sign of [-1,1]){
          // Inset the bracket so its face never shares depth with the hull.
          box(6.22,side*(w-.17),sign*(h-.143),.35,.25,.26,dark);
          box(6.22,side*(w-.17),sign*(h+.005),.18,.106,.025,steel);
        }
      }
      if(kind===2){
        box(tip+.055,0,0,.13,w*1.986,h*1.95,dark);
        for(const y of [-.44,.44]) {
          tube([7.7,y,-h+.01],[7.7,y,-h-.22],.31,steel,.26);
          tube([7.7,y,-h-.21],[7.7,y,-h-.62],.25,dark,.4);
          tube([7.7,y,-h-.61],[7.7,y,-h-.64],.34,black);
        }
      }else if(kind===0){
        for(const s of [-1,1]){
          box(8.04,s*(w+.02),.1,2.48,.09,1.26,dark);
          box(8.06,s*(w+.098),.1,2.38,.08,1.14,steel);
          for(let k=0;k<3;k++)box(6.55+k*.21,s*.35,h+.024,.13,.20,.052,dark);
        }
      }else{
        box(7.62,0,-h-.058,2.6,1.61,.14,grey,2);
        for(const s of [-1,1])box(7.16,s*.94,.92,1.68,.046,.055,dark);
      }
      for(const s of [-1,1]){
        box(6.35,s*.86,-.07,.19,.146,1.35,steel);
        tube([6.94,s*(w-.01),0],[6.94,s*1.88,0],.345+.002*kind,pale);
        tube([6.94,s*1.18,0],[6.94,s*1.24,0],.383,dark);
      }
      radial((i+.5)*tau/12);
      tube([7.185,0,-.49],[7.185,0,.49],.51,grey,.51,12);
      for(const s of [-1,1]){
        tube([7.185,0,s*.48],[7.185,0,s*.56],.436,pale);
        tube([7.185,0,s*.55],[7.185,0,s*.60],.345,dark);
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
        tube([7.85,0,0],[8.04,0,0],.36,pale,.3);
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
    tube([0,0,-1.77],[0,0,-1.82],.48,black);
    tube([0,0,-1.81],[0,0,-1.84],.27,steel);
    for(const side of [-1,1]){
      tube([-5.87,side*.4,.29],[-1.14,side*.4,.29],.037,steel);
      box(-1.58,side*.45,.12,.82,.23,.71,steel,3);
      tube([0,-side*.01,side*.27],[0,side*1.62,side*.27],.29,grey);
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
    // Ranger. Local +Y is the flight deck and +Z is the forward axis.
    const rangerStart=data.length;
    // Compensate for the fixed view's blue shadow on the ceramic upper hull.
    const shell=flat?[1.34,1.23,1.08]:[.64,.665,.67];
    const carbon=[.095,.105,.128];
    const deck=(z,w,y,b)=>[
      [-w*.76,y,z],[w*.76,y,z],[w,y-.17,z],[w-.04,b+.13,z],
      [w*.78,b,z],[-w*.78,b,z],[-w+.04,b+.13,z],[-w,y-.17,z]
    ];
    const cabin=[0,0,2.5];
    const fuselage=[deck(.94,1.23,.53,-.56),deck(1.4,1.62,.76,-.58),
      deck(2.14,1.56,.84,-.55),deck(3.12,1.32,.69,-.49),
      deck(5.17,.68,.085,-.34),deck(5.38,.49,.022,-.23)];
    // Carry the heat shield up the flanks, with a narrow flush ceramic chine.
    face(fuselage[0],cabin,carbon);
    face(fuselage.at(-1),cabin,carbon);
    for(let i=1;i<fuselage.length;i++){
      const a=fuselage[i-1],b=fuselage[i];
      for(let j=0;j<8;j++){
        const k=(j+1)%8,upper=j<2||j===7;
        face([a[j],b[j],b[k],a[k]],cabin,upper?shell:carbon,[-1,2,7,-1,4,-1,7,2][j]);
      }
      for(const j of [2,7]){
        const lower=p=>[p[0],p[1]-.07,p[2]];
        face([a[j],b[j],lower(b[j]),lower(a[j])],cabin,steel);
      }
    }
    // Swept dark belly, ceramic leading edges and inset trailing vents.
    for(const sign of [-1,1]){
      const wing=[[sign*.58,-.17,5.2],[sign*2.04,-.17,1.16],[sign*.91,-.17,1.13]];
      loft([wing,wing.map(([x,y,z])=>[x,y-.235,z])],[sign*1.15,-.29,2],carbon,[],dark);
      tube(wing[1],wing[0],.048,steel,.024,8);
      const aft=fuselage[1][sign>0?2:7];
      const lip=[sign*1.953,-.17,1.4];
      face([aft,lip,wing[1],[sign*1.41,.24,1.16]],cabin,carbon);
      face([[sign*1.41,.24,1.16],wing[1],wing[2]],cabin,dark);
      // Swept shoulder panels join the wing to the cabin along the full length.
      for(let i=2;i<=4;i++){
        const edge=p=>[sign*(.58+1.46*(5.2-p[2])/4.04),-.17,p[2]];
        const j=sign>0?2:7,a=fuselage[i-1][j],b=fuselage[i][j];
        face([a,b,edge(b),edge(a)],cabin,carbon,7);
      }
      box(sign*1.32,-.24,1.09,.98,.28,.32,black);
      for(let k=0;k<7;k++)box(sign*(.92+k*.126),-.24,.92,.041,.23,.044,grey);
      for(let k=0;k<4;k++)box(sign*(.38+.21*k),-.581,1.77,.15,.047,.58,steel);
      // Recessed lights and the chamfered nose bumper.
      tube([sign*.32,-.115,5.375],[sign*.32,-.115,5.402],.066,steel,.053,10);
      tube([sign*.32,-.115,5.403],[sign*.32,-.115,5.41],.029,[1.3,1.46,1.6]);
      for(const z of [1.62,1.83,2.04]){
        const x=sign*(1.62-(z-1.4)*.06/.74);
        box(x,.28,z,.045,.21,.122,black);
      }
    }
    // Project each bevelled cockpit pane onto the actual slope of its hull panel.
    const roof=z=>z<2.14?.76+(z-1.4)*.08/.74:
      z<3.12?.84-(z-2.14)*.15/.98:.69-(z-3.12)*.605/2.05;
    function inset(x,z,w,h,slant,paint,offset){
      const pts=bevel(w,h,Math.min(.045,w*.32,h*.32)).map(([a,b])=>
        [x+a+slant*b,roof(z+b)+offset,z+b]);
      face(pts,cabin,paint);
    }
    for(const sign of [-1,1]){
      // Paired trapezoidal windshields and the smaller outboard quarter lights.
      for(const [x,z,w,h,rake] of [
        [.32,1.87,.145,.095,.18],[.81,1.89,.085,.074,.31],
        [.26,2.48,.168,.216,.30],[.69,2.45,.106,.159,.41],
        [1.025,2.37,.063,.098,.44],[.92,2.78,.069,.091,.36],
        [.207,2.93,.136,.082,.12],[.58,2.91,.095,.088,.26],
        [.213,3.38,.138,.186,.29],[.62,3.32,.068,.108,.39]
      ]){
        const skew=-sign*rake;
        // A sloped metallic reveal surrounds each recessed, smoked pane.
        const frame=(extra,lift)=>bevel(w+extra,h+extra,.035).map(([u,v])=>
          [sign*x+u+skew*v,roof(z+v)+lift,z+v]);
        const outer=frame(.024,.008),inner=frame(.001,.026);
        for(let k=0;k<8;k++){
          const next=(k+1)%8;
          face([outer[k],outer[next],inner[next],inner[k]],cabin,k<4?steel:grey);
        }
        inset(sign*x,z,w+.005,h+.005,skew,[.052,.092,.115],.019);
        inset(sign*x+skew*h*.66,z+h*.66,w*.79,.009,skew,[.23,.31,.35],.023);
      }
      inset(sign*.87,1.69,.181,.093,.06*sign,carbon,.012);
      for(let k=0;k<4;k++)inset(sign*(.745+.082*k),1.69,.009,.082,0,grey,.019);
      for(let k=0;k<6;k++)inset(sign*(.78+.05*k),1.531,.013,.055,0,dark,.012);
      for(const z of [3.91,4.07,4.61,4.79]){
        for(const x of [.11,.36]) inset(sign*x,z,.012,.012,0,steel,.011);
      }
      inset(sign*.31,4.12,.055,.096,0,grey,.009);
      inset(sign*.31,4.12,.042,.08,0,shell,.014);
      for(const z of [3.78,4.45,4.91]){
        const x=sign*(.82-(z-3.12)*.235);
        inset(x,z,.041,.065,-sign*.23,steel,.012);
        inset(x,z,.028,.051,-sign*.23,grey,.016);
      }
      for(const z of [3.16,3.69,4.43,5.02]){
        const w=(1.32-(z-3.12)*.64/2.05)*.76;
        tube([sign*.004,roof(z)+.004,z],[sign*w,roof(z)+.004,z],.009,steel,.009,5);
      }
      for(const x of [.16,.79]){
        const a=sign*x;
        tube([a,roof(3.69)+.005,3.69],[a*.66,roof(5.15)+.005,5.15],.008,steel,.008,5);
      }
    }
    inset(0,1.515,.34,.082,0,dark,.012);
    for(let i=-4;i<=4;i++)inset(i*.07,1.515,.012,.072,0,grey,.017);
    // The homepage is a single baked exposure. Present the cockpit to the camera.
    if(flat)for(let i=rangerStart;i<data.length;i+=11){
      for(const j of [i,i+3]){
        const y=data[j+1],z=data[j+2];
        data[j+1]=.8*y-.6*z;
        data[j+2]=.6*y+.8*z+(j===i?1.1:0);
      }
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
    if(uv.x>=0.) paint*=texture(panels,uv,.45).rgb;
    if(local.z>.93 && local.z<5.4 && abs(local.x)<2.1 && uv.x<0. && base.r>.55){
      vec2 panelUV=local.xz*vec2(.037,.056);
      paint*=mix(vec3(1.),texture(panels,vec2(.24,.27)+panelUV*vec2(1.,.65),.5).rgb,.34);
    }
    // Panel seams use the mipmapped atlas. Procedural subpixel lines alias as the hull turns.
    float ndl=max(0.,dot(n,light));
    vec3 lookup=shadowPos-vec3(0,0,.0015+.003*(1.-ndl));
    vec2 tap=.65/vec2(textureSize(shadow,0));
    float visibility=.25*(texture(shadow,lookup+vec3(tap,0))+texture(shadow,lookup-vec3(tap,0))
      +texture(shadow,lookup+vec3(tap.x,-tap.y,0))+texture(shadow,lookup+vec3(-tap.x,tap.y,0)));
    float glint=max(0.,dot(n,normalize(light+vec3(0,0,1))));
    float rim=pow(1.-clamp(n.z,0.,1.),3.);
    float sky=max(0.,dot(n,vec3(.11,.83,.54)));
    vec3 cold=vec3(.135,.158,.18)+vec3(.21,.235,.25)*sky;
    vec3 key=vec3(1.16,1.13,1.045)*pow(ndl,.78)*visibility;
    vec3 lit=paint*(cold+key+.14*rim);
    lit+=vec3(.12,.15,.20)*pow(max(0.,dot(n,normalize(vec3(-light.xy,.55)))),10.);
    lit+=.28*pow(glint,38.)*vec3(1.,.94,.81)*visibility;
    // Grazing reflection from the cockpit glass and reflected light from the ring.
    if(base.b<.13 && base.g>base.r*1.45){
      float fresnel=pow(1.-max(0.,n.z),3.);
      lit+=vec3(.18,.28,.32)*(.14+fresnel)*sky;
    }
    float engine=1.-smoothstep(2.2,3.7,length(local.xy));
    lit+=engine*paint*vec3(.105,.122,.128);
    if(base.b>1.12)lit+=vec3(.48,.63,.86);
    vec3 excess=max(lit-.79,vec3(0.));
    color=vec4(lit-excess+.21*(1.-exp(-excess*4.76)),1.);
  }`;

  // Build the mesh and seeded texture away from navigation and input handling.
  if (typeof document === 'undefined') {
    self.onmessage = ({data:large}) => {
      const geometry = buildMesh();
      const texture = buildAtlas(large).transferToImageBitmap();
      self.postMessage({geometry, texture}, [geometry.buffer, texture]);
    };
    return;
  }

  if (document.querySelector('#portrait') && window.Worker && window.OffscreenCanvas) {
    window.enduranceReady = new Promise(resolve => {
      const worker = new Worker(document.currentScript.src);
      function finish() {
        worker.terminate();
        resolve();
      }
      worker.onmessage = ({data}) => {
        mesh = data.geometry;
        atlas = data.texture;
        finish();
      };
      worker.onerror = worker.onmessageerror = finish;
      worker.postMessage(innerWidth >= 900);
    }).catch(() => {}); // The synchronous path also supports restricted browsers.
  }

  window.createEndurance = (canvas,flat=false) => {
    // The live canvas supersamples at display scale. Reserve MSAA for the offline bake.
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:flat,depth:true,stencil:false});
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
    mesh??=buildMesh(flat);
    atlas??=buildAtlas(flat || innerWidth >= 900);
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
    const side=flat?4096:2048;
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
