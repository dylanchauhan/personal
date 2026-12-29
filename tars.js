// Four rigid columns, drawn back-to-front with an orthographic camera.
// Bake material details once; each visible face then needs one affine blit.
(() => {
  const canvas = document.querySelector('#tars-model');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI, abs, max, min} = Math;
  const tau = 2 * PI;
  const ease = x => (x = max(0, min(1, x)), x*x*(3 - 2*x));
  const rail = .82, width = .804, height = 5.42, depth = .75;
  const half = height / 2;

  function material(id) {
    const plate = document.createElement('canvas');
    const resolution=6;
    plate.width = 64*resolution;
    const h=id==='cap'?64:432;
    plate.height=h*resolution;
    const g = plate.getContext('2d');
    g.scale(resolution,resolution);
    let seed = 247 + (Number(id) || 0);
    const random = () => (seed = (seed*1664525 + 1013904223) >>> 0) / 4294967296;
    const rect = (color, ...args) => {g.fillStyle = color; g.fillRect(...args);};
    const gradient = g.createLinearGradient(0, 0, 78, h * .025);
    ['#babbbf','#e9e5df','#9f9d9d','#b4b3b5','#dedbd6','#888990'].forEach(
      (color,i) => gradient.addColorStop(i/5,color));
    rect(gradient,0,0,64,h);
    for (let i=0; i<1300; i++) {
      rect(random()>.48 ? '#fff2' : '#12172827', random()*64, random()*h-28, .7, random()*100);
    }
    if (id !== 'cap') {
      for (const y of [39,76,150,228,312,356,394]) {
        rect('#24232799',0,y,64,1.6);
        rect('#fff9',0,y+1.6,64,1);
      }
      if (id === 'side') {
        for(const x of [12,51]) rect('#20212588',x,0,1.4,h);
        for(const y of [116,216]) {
          g.fillStyle='#68686a'; g.beginPath(); g.arc(32,y,15,0,tau); g.fill();
          g.fillStyle='#a7a5a6'; g.beginPath(); g.arc(32,y,11,0,tau); g.fill();
        }
      }
      if (id===1 || id===2) {
        rect('#0d1014',0,78,64,71);
        rect('#111011',0,331,64,47);
        for (let j=0;j<10;j++) {
          rect(id===1 ? '#48a4bc' : '#6bc983',6,86+j*5.6,14+random()*37,2);
        }
        if (id===1) {
          // The letters read upward. The adjacent copper dots follow the reference.
          g.fillStyle='#8e4829';
          g.save();
          g.translate(17,232);
          g.rotate(-PI/2);
          g.font='bold 39px Arial';
          g.textAlign='center';
          g.fillText('TARS',0,14,130);
          g.restore();
          const dots=[[0],[1,2],[1],[0,1,2],[0],[0,1],[1,2]];
          const rows=[177,189,207,218,247,266,278];
          dots.forEach((columns,row)=>{
            for(const col of columns){
              g.beginPath();
              g.arc(38+9*col,rows[row],2.9,0,tau);
              g.fill();
            }
          });
        }
      }
    }
    rect('#fff9',0,0,2,h); rect('#444247',62,0,2,h);
    rect('#fffc',0,0,64,2); rect('#4b4948',0,h-2,64,2);
    return plate;
  }
  const panels = [0,1,2,3].map(material);
  const back = material('back'), edge = material('side'), cap = material('cap');

  // The camera follows the chassis. A planted foot travels backwards
  // relative to it; only the swinging foot rises and advances.
  function step(phase, swing, reach, gain) {
    const u = phase % 1, passing = u < swing;
    const progress = passing ? ease(u/swing) : 1-(u-swing)/(1-swing);
    const lift = passing ? sin(PI*u/swing)**2 : 0;
    const axle = -1.58;
    const angle = Math.asin((2*progress-1)*reach*gain/(half-axle));
    return {
      angle, z: -axle*sin(angle),
      y: half*(1-cos(angle)) - depth*.5*abs(sin(angle)) - .36*lift*gain
    };
  }

  // The spin in the reference advances three revolutions, but not as a
  // single wheel. Angles are unwrapped degrees, sampled at 100 ms intervals
  // from 11.50 s. Each display rail takes its own turn carrying the load.
  const outside = [0, 3, 10, 24, 42, 72, 113, 150, 181, 211, 265,
    330, 359, 435, 491, 530, 568, 621, 685, 726, 765, 830,
    885, 916, 945, 990, 1035, 1061, 1074, 1080, 1080];
  const green = [0, 0, 0, 0, 4, 15, 32, 51, 83, 125, 168,
    190, 230, 315, 348, 379, 450, 515, 542, 589, 656, 714,
    744, 790, 850, 890, 914, 945, 992, 1030, 1063, 1074, 1080, 1080];
  const cyan = [0, 0, 0, 0, 0, 0, 0, 4, 17, 40, 69,
    105, 146, 193, 222, 270, 311, 353, 414, 461, 507, 567,
    624, 678, 721, 808, 848, 871, 900, 945, 988, 1021, 1047, 1073, 1080, 1080];

  function angleAt(keys, sample) {
    if (sample<=0) return 0;
    if (sample>=keys.length-1) return -3*tau;
    // Monotone cubic interpolation preserves the planted pauses and
    // avoids introducing backwards rotation between measured poses.
    const i=Math.floor(sample), u=sample-i;
    const a=keys[i], b=keys[i+1], d=b-a;
    const before=a-(keys[i-1] ?? a), after=(keys[i+2] ?? b)-b;
    const m0=before ? 2*d*before/(d+before) : 0;
    const m1=after ? 2*d*after/(d+after) : 0;
    return -(a+d*u*u*(3-2*u)+u*(1-u)*((1-u)*m0-u*m1))*PI/180;
  }

  function rollPose(s) {
    const time=(s-.18)*10;
    const pair=angleAt(outside,time);
    const angles=[pair,angleAt(green,time),angleAt(cyan,time),pair];
    const legs=[];
    let reach=0;
    // The rails share a shaft but the two inner blocks pivot slightly
    // off-center. Their tips therefore trace different contact arcs.
    const axle=[0,-.095,.095,0];
    for (let i=0;i<4;i++) {
      const angle=angles[i], c=cos(angle), a=sin(angle);
      const y=axle[i]*(1-c), z=-axle[i]*a;
      legs.push({angle,y,z});
      reach=max(reach,y+half*abs(c)+depth*.5*abs(a));
    }
    // Follow the rolling contact point, allowing a brief airborne
    // interval as each planted end hands off to the next.
    const spread=ease((s-.18)/.72)*ease((3.72-s)/.7);
    const lift=spread*.18*sin(pair)**2;
    for(const leg of legs) leg.y+=min(.20,half-reach)-lift;
    return {legs,yaw:.47+.19*spread};
  }

  function pose(t) {
    const paired = t < 4.9;
    const rolling = !paired && t < 8.8;
    const legs = [];
    let yaw = .47;
    if (rolling) return rollPose(t-4.9);
    const s = paired ? t : t-8.8;
    const span = paired ? 4.9 : 4.5;
    const gain = ease(s/.34)*ease((span-s)/.36);
    const cycle = s/1.56;
    yaw += gain*(paired ? -.042 : .065)*sin(tau*cycle);
    for (let i=0;i<4;i++) {
      const delay = paired ? (i===0 || i===3 ? 0 : .5) : i/4;
      legs.push(step(1+cycle-delay, paired ? .5 : .25, paired ? 1.52 : 1.47, gain));
    }
    return {legs,yaw};
  }

  function draw(t) {
    const {legs,yaw} = pose(t);
    const W=canvas.width, H=canvas.height;
    const k=min(W/6.55,H/7.05);
    const cy=cos(yaw), sy=sin(yaw), sp=.19, cp=Math.sqrt(1-sp*sp);
    ctx.resetTransform();
    ctx.imageSmoothingQuality="high";
    ctx.clearRect(0,0,W,H);
    // x, y and z are the projected basis vectors. Their third component
    // is view depth and determines which cap and broad face are visible.
    const X=[cy,-sy*sp,-sy*cp];
    for (let i=3;i>=0;i--) {
      const {angle,y,z} = legs[i], x=(i-1.5)*rail;
      const c=cos(angle), s=sin(angle);
      const Y=[sy*s,cp*c+sp*cy*s,cp*cy*s-sp*c];
      const Z=[sy*c,-cp*s+sp*cy*c,cp*cy*c+sp*s];
      const cx=W*.5+k*(cy*x+sy*z);
      const dy=H*.49+k*(cp*y+sp*(cy*z-sy*x));
      function face(texture, axis, offset, across, u, along, v, light) {
        const a=across[0]*u*k, b=across[1]*u*k;
        const c=along[0]*v*k, d=along[1]*v*k;
        if(abs(a*d-b*c)<.1) return;
        ctx.setTransform(a,b,c,d,cx+axis[0]*offset*k,dy+axis[1]*offset*k);
        ctx.drawImage(texture,-.5,-.5,1,1);
        ctx.fillStyle=light>1 ? '#fff9ee' : '#07090e';
        ctx.globalAlpha=min(.8,abs(1-light));
        ctx.fillRect(-.5,-.5,1,1);
        ctx.globalAlpha=1;
      }
      const front=Z[2]>=0;
      const sheen=.48+.44*abs(Z[2])+.26*Math.pow(max(0,cos(angle-.27)),35);
      face(edge,X,-width/2,Z,depth,Y,height,.47+.1*abs(s));
      face(front ? panels[i] : back,Z,front ? depth/2 : -depth/2,X,width,Y,height,sheen);
      face(cap,Y,Y[2]>0 ? half : -half,X,width,Z,depth,.56+.54*abs(c));
    }
  }

  const opener = canvas.closest('.tars-view');
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'TARS close-up');
  viewer.innerHTML = `<button class="close-view" type="button" aria-label="Close TARS close-up">
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg>
  </button>`;
  if (opener) {
    document.body.append(viewer);
    opener.addEventListener('click', () => {
      viewer.append(canvas);
      viewer.showModal();
      restart();
    });
    viewer.addEventListener('click', () => viewer.close());
    viewer.addEventListener('close', () => {
      opener.append(canvas);
      opener.focus({preventScroll:true});
      restart();
    });
  }

  let pending, start;
  function render(now) {
    if (document.hidden || !canvas.isConnected) return;
    // Keep small panel text sharp on Retina screens and during pinch zoom.
    const density = (devicePixelRatio || 1) * (window.visualViewport?.scale || 1);
    const dpr = viewer.open
      ? min(4096 / max(1,canvas.clientWidth), max(2,density))
      : min(12,max(7.5,1.5*density));
    const w=Math.round(canvas.clientWidth*dpr), h=Math.round(canvas.clientHeight*dpr);
    if (w && h) {
      if (canvas.width!==w || canvas.height!==h) {canvas.width=w; canvas.height=h;}
      if (start==null) start=now;
      draw(motion.matches ? 0 : ((now-start)/1000)%13.3);
    }
    if (!motion.matches) pending=requestAnimationFrame(render);
  }
  function restart() {
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(render);
  }
  window.addEventListener('hashchange',restart);
  document.addEventListener('visibilitychange',restart);
  motion.addEventListener('change',restart);
  window.addEventListener('resize',restart);
  restart();
})();


// Warm only public, same-site documents. Native links preserve Back and new tabs.
(() => {
  const links = document.querySelectorAll('.sections a:not([aria-current]), .escape, footer > a');
  function clearPending() {
    for (const link of links) link.classList.remove('opening');
  }
  window.addEventListener('pageshow', clearPending);
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      clearPending();
      link.classList.add('opening');
      setTimeout(clearPending, 2500);
    });
  }
  const connection = navigator.connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType || '')) return;
  const urls = Array.from(links, link => link.href);
  if ('prerendering' in document && HTMLScriptElement.supports?.('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({prefetch:[{source:'list', urls}]});
    document.head.append(rules);
  } else if (document.createElement('link').relList.supports('prefetch')) {
    for (const href of urls) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.append(link);
    }
  }
})();
