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
    plate.width = 64;
    plate.height = id === 'cap' ? 64 : 432;
    const g = plate.getContext('2d'), h = plate.height;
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
        rect('#111011',0,229,64,82);
        for (let j=0;j<10;j++) {
          rect(id===1 ? '#6bc983' : '#48a4bc',6,86+j*5.6,14+random()*37,2);
        }
        if (id===1) {
          g.save(); g.translate(39,222); g.rotate(-PI/2);
          g.fillStyle='#a8631d'; g.font='bold 24px monospace'; g.fillText('TARS',0,0); g.restore();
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

  function pose(t) {
    const paired = t < 4.9;
    const rolling = !paired && t < 8.8;
    const legs = [];
    let yaw = .47;
    if (rolling) {
      const s = t-4.9;
      // Outer rails lead by a quarter turn. The center pair catches
      // up after the last contact, bringing the screens back to front.
      const unfold = ease((s-.15)/.49), close = ease((s-3.17)/.53);
      const turn = (s-.64)/2.53;
      const roll = turn<=0 ? 0 : turn>=1 ? 1 :
        turn - .83*sin(tau*turn)/tau;
      const outer = -PI*(.5*unfold+3.5*roll);
      const inner = -PI*(3.5*roll+.5*close);
      const radius = a => half*abs(cos(a)) + .5*depth*abs(sin(a));
      const y = half - max(radius(outer),radius(inner));
      yaw += .23*(unfold-close);
      for (const angle of [outer,inner,inner,outer]) legs.push({angle,y,z:0});
    } else {
      const s = paired ? t : t-8.8;
      const span = paired ? 4.9 : 4.5;
      const gain = ease(s/.34)*ease((span-s)/.36);
      const cycle = s/(paired ? 1.56 : 1.42);
      yaw += gain*(paired ? -.042 : .065)*sin(tau*cycle);
      for (let i=0;i<4;i++) {
        const delay = paired ? (i===0 || i===3 ? 0 : .5) : i/4;
        legs.push(step(1+cycle-delay, paired ? .5 : .25, paired ? 1.52 : 1.23, gain));
      }
    }
    return {legs,yaw};
  }

  function draw(t) {
    const {legs,yaw} = pose(t);
    const W=canvas.width, H=canvas.height;
    const k=min(W/6.55,H/7.05);
    const cy=cos(yaw), sy=sin(yaw), sp=.19, cp=Math.sqrt(1-sp*sp);
    ctx.resetTransform();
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

  let pending, start;
  function render(now) {
    if (document.hidden || location.hash!=='#about' || !canvas.isConnected) return;
    const dpr=min(3,max(2,devicePixelRatio||1));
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
    if(location.hash!=='#about') {start=null;return;}
    pending=requestAnimationFrame(render);
  }
  window.addEventListener('hashchange',restart);
  document.addEventListener('visibilitychange',restart);
  motion.addEventListener('change',restart);
  window.addEventListener('resize',restart);
  restart();
})();
