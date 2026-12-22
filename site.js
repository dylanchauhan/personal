const body = document.body;
const links = [...document.querySelectorAll('nav a')];
const motion = document.querySelector('#motion');
const note = document.querySelector('#note');
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit'
});
function tick() {
  document.querySelector('time').textContent = clock.format(new Date());
}
tick();
setInterval(tick, 10000);

for (const stop of document.querySelectorAll('.stop')) {
  stop.onclick = () => {
    note.textContent = stop.dataset.note;
    note.showPopover();
  };
}

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const path = document.querySelector('#route');
const walker = document.querySelector('#walker');
const particles = Array.from({length: 480}, () => ({
  x: Math.random(), y: Math.random(), speed: 0.4 + Math.random()
}));
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene, elapsed = paused ? 9 : 0, last, frame;
const art = new Image();
art.src = 'orbit.jpg';
const fall = document.querySelector('#fall');
let fallingAt = null;
let target = 0, tilt = 0;
window.addEventListener('pointermove', e => target = (e.clientY/innerHeight-.5)*.22);
document.addEventListener('pointerleave', () => target = 0);
fall.onclick = () => {
  if (paused) location.hash = 'about';
  else if (fallingAt === null) {
    fallingAt = elapsed;
    body.classList.add('falling');
  }
};

function astronaut(x,y,size,spin) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(spin);
  ctx.scale(size,size);
  ctx.lineJoin = ctx.lineCap = 'round';
  function limb(points) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.strokeStyle = '#45404a';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#fff3dd';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  limb([[-5,5],[-12,14],[-11,22]]);
  limb([[5,6],[8,15],[17,17]]);
  limb([[-7,-4],[-17,0],[-22,-5]]);
  limb([[7,-4],[16,-9],[17,-17+2*Math.sin(elapsed*3)]]);
  ctx.fillStyle='#c5bdba';
  ctx.fillRect(-13,-9,25,17);
  ctx.fillStyle='#fff6e0';
  ctx.fillRect(-9,-9,18,20);
  ctx.fillStyle='#e76f34';
  ctx.fillRect(-9,5,18,3);
  ctx.fillStyle='#46414a';
  ctx.fillRect(-5,-4,10,7);
  ctx.fillStyle='#fff6e0';
  ctx.beginPath();
  ctx.arc(0,-17,13,0,Math.PI*2);
  ctx.fill();
  const visor=ctx.createLinearGradient(0,-24,0,-10);
  ['#ffc055','#6e361a','#211d2a'].forEach((c,i)=>visor.addColorStop(i/2,c));
  ctx.fillStyle=visor;
  ctx.beginPath();
  ctx.ellipse(2,-17,10,8,-.15,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='#fff3db';
  ctx.fillRect(4,-23,4,2);
  ctx.restore();
}

function blackHole(cx,cy,w,zoom) {
  if (!art.naturalWidth) return;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(-.14+tilt+.055*Math.sin(elapsed*.46)+zoom*.65);
  ctx.scale(w/1024,w/1024);
  ctx.fillStyle='#000';
  ctx.beginPath();
  ctx.arc(0,0,111,0,Math.PI*2);
  ctx.fill();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.9;
  ctx.drawImage(art,-512,-288,1024,576);
  ctx.globalCompositeOperation='lighter';
  ctx.rotate(-.033);
  // Fast inner arcs surround the shadow. Slower streams cross its foreground.
  for (const {x,y,speed} of particles) {
    const ring = y<.24;
    const r = ring ? 111+x*39 : 155+x*300;
    const a = y*76 + elapsed*(1+speed*.6)*(150/r)**1.5;
    const ry = ring ? r : 22+x*44;
    const px = Math.cos(a)*r, py = Math.sin(a)*ry;
    if (!ring && py<0 && Math.abs(px)<157) continue;
    ctx.globalAlpha=(1-x)*(.5+.45*Math.sin(a*3+x*21))*(ring ? .42 : .75);
    ctx.strokeStyle=x<.4?'#ffdb95':'#ff9945';
    ctx.lineWidth=.5+speed*.75;
    ctx.beginPath();
    ctx.ellipse(0,0,r,ry,0,a,a+.03+speed*.14);
    ctx.stroke();
    if (speed>1.16) {
      ctx.fillStyle='#fff4cd';
      ctx.fillRect(px,py,2,2);
    }
  }
  for(let i=0;i<3;i++){
    const a=elapsed*1.3+i*2.1;
    const x=Math.cos(a)*122, y=Math.sin(a)*122;
    const glow=ctx.createRadialGradient(x,y,0,x,y,68);
    glow.addColorStop(0,'#ffbd69');
    glow.addColorStop(1,'#ff822000');
    ctx.globalAlpha=.25+.15*Math.sin(a*3);
    ctx.fillStyle=glow;
    ctx.fillRect(x-68,y-68,136,136);
  }
  ctx.restore();
}

function space(w,h) {
  const inside = location.hash === '#about';
  const mobile = matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const cx = inside && !mobile ? w*.76 : w/2;
  const cy = inside && mobile ? document.querySelector('article').offsetTop*.56+15 : h*.49;
  const size = inside ? (mobile ? Math.min(w*1.25,620) : w*.76) : Math.min(w*1.55,h*1.17);
  const t = fallingAt === null ? 0 : Math.min(1,(elapsed-fallingAt)/2.65);
  if (!paused) tilt += (target-tilt)*.065;
  const zoom = Math.min(1,Math.max(0,(t-.23)*1.85));
  if (zoom<1) blackHole(cx,cy,size*(1+zoom**4*17),zoom);
  if (!inside && t<.5) {
    const remaining = 1-(t*2)**2;
    const radius = Math.min(w*.32,size*.28)*remaining;
    const angle = 2.56+.12*Math.sin(elapsed*.83)-t*4.6;
    astronaut(cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)*.8,
      Math.min(1.45,w/480)*remaining,-.47+.14*Math.sin(elapsed)+t*9);
  }
  if (t>.42) {
    const u = (t-.42)/.58;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.globalAlpha=Math.sin(Math.PI*u);
    for(const {x,y,speed} of particles) {
      const a=x*6.283+u*.8;
      const d=((y+u*speed*1.6)%1)**2;
      const r=(.014+d)*Math.max(w,h);
      ctx.strokeStyle=speed>1?'#fcaf55':'#fff3ce';
      ctx.lineWidth=.4+d*2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
      ctx.lineTo(Math.cos(a+.03)*r*1.32,Math.sin(a+.03)*r*1.32);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (t===1) location.hash='about';
}

function birds(box) {
  ctx.save();
  ctx.translate(box.left,box.top-canvas.getBoundingClientRect().top);
  ctx.scale(box.width/1024,box.height/576);
  const t = elapsed*.22;
  for(let i=0;i<6;i++) {
    const x=563+74*Math.sin(t)+i*14;
    const y=97+32*Math.cos(t)+Math.abs(i-2)*9+5*Math.sin(i+t*4);
    const wing=2+3*Math.sin(elapsed*5+i);
    ctx.strokeStyle='#28304baf';
    ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.moveTo(x-5,y-wing);
    ctx.lineTo(x,y);
    ctx.lineTo(x+5,y-wing);
    ctx.stroke();
  }
  ctx.restore();
}

function resize() {
  canvas.width = body.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
}

function draw() {
  const {width, height} = canvas;
  ctx.clearRect(0, 0, width, height);
  if (scene === 'alpine') {
    const progress = Math.min(1, elapsed / 9);
    // Stop at the end of the first three curves, the Berkeley waypoint.
    const {x,y} = path.getPointAtLength(progress * checkpoint);
    const box = path.ownerSVGElement.getBoundingClientRect();
    birds(box);
    const size = Math.min(1.7, Math.max(1, box.width / 1024));
    walker.setAttribute('transform', `translate(${x} ${y}) scale(${1024*size/box.width} ${576*size/box.height})`);
    walker.classList.toggle('rest', progress === 1);
  }
  for (const {x,y,speed} of particles) {
    const snow = scene === 'alpine';
    const px = (x*width+elapsed*speed*(snow?12:1.5)+15*Math.sin(elapsed*.6+y*6)+width)%width;
    const py = snow ? (y * height + elapsed * speed * 32) % height : y * height;
    if (snow && py < height * .45 || !snow && width<600 && speed>1) continue;
    ctx.fillStyle = `rgba(255,250,225,${.52+.43*Math.sin(elapsed*speed*2+x*90)})`;
    const size = speed*(snow ? 2.1 : 1.4);
    ctx.fillRect(Math.round(px), Math.round(py), size,size);
  }
  if (scene==='orbit') space(width,height);
}

const firstSection = path.cloneNode();
firstSection.setAttribute('d', path.getAttribute('d').split(' T692')[0]);
const checkpoint = firstSection.getTotalLength();

function animate(now) {
  if (now - last >= 32) {
    elapsed += Math.min(100, now - last) / 1000;
    last = now;
    draw();
  }
  frame = requestAnimationFrame(animate);
}

function update() {
  cancelAnimationFrame(frame);
  note.hidePopover();
  const current = location.hash==='#about' ? links[1] : links.find(a => a.hash === location.hash) || links[0];
  scene = current.hash.slice(1);
  for (const a of links) {
    if (a === current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  body.className = scene;
  body.classList.toggle('outside',location.hash==='#orbit');
  body.classList.toggle('paused', paused);
  motion.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
  motion.querySelector('path').setAttribute('d', paused ? 'M8 6 17 12 8 18Z' : 'M9 6v12m6-12v12');
  last = performance.now();
  resize();
  if (!paused) frame = requestAnimationFrame(animate);
}
motion.onclick = () => {
  paused = !paused;
  if (fallingAt!==null) {
    fallingAt=null;
    location.hash='about';
    return;
  }
  update();
};
window.onhashchange = () => {
  fallingAt=null;
  elapsed = paused ? 9 : 0;
  update();
  window.scrollTo(0,0);
  if (location.hash==='#about') document.querySelector('h1').focus({preventScroll:true});
};
window.onresize = resize;
art.onload = draw;
update();
