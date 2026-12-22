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
let journey = null;
const fall = document.querySelector('#fall');
function travel(destination) {
  if (paused) {
    location.hash = destination;
    return;
  }
  if (journey) return;
  const returning = destination === '#orbit';
  journey = {destination, returning, start: elapsed, duration: returning ? 2.4 : 3.8};
  body.classList.add(returning ? 'returning' : 'falling');
}
fall.onclick = () => travel('#about');
for (const link of [links[1],document.querySelector('.escape')]) {
  link.onclick = e => {
    if (location.hash !== '#about' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    travel('#orbit');
  };
}

const legs = [document.querySelector('#rear-leg'), document.querySelector('#front-leg')];
const jacket = document.querySelector('#jacket');
const arm = document.querySelector('#arm');
const sleeve = document.querySelector('#sleeve');
const pole = document.querySelector('#pole');

function climb(box) {
  const size = Math.min(1.9, Math.max(1.08, box.width / 960));
  const sx = box.width / (1024*size), sy = box.height / (576*size);
  const steps = Math.round(checkpoint*Math.hypot(.9*sx,.43*sy)/12);
  const stride = checkpoint / steps;
  const progress = Math.min(1,elapsed/9);
  const distance = progress * checkpoint;
  const {x,y} = path.getPointAtLength(distance);
  walker.setAttribute('transform', `translate(${x} ${y}) scale(${1/sx} ${1/sy})`);
  const cycle = progress*steps;
  const bob = 1.3*Math.cos(2*Math.PI*cycle);
  const swing = Math.cos(Math.PI*cycle);
  jacket.setAttribute('transform',`translate(0 ${bob})`);
  // Each planted foot stays at the same distance along the trail for half a cycle.
  legs.forEach((leg,i) => {
    const phase = (cycle+i)%2;
    const lift = Math.max(0,phase-1);
    const advance = lift*lift*(3-2*lift);
    const point = path.getPointAtLength(distance+stride*(.5-phase+2*advance));
    const fx = (point.x-x)*sx-2;
    const fy = (point.y-y)*sy-1-4*Math.sin(lift*Math.PI);
    const hip = -12+bob;
    const knee = Math.sqrt(Math.max(0, 46-((fy-hip)**2+(fx+3)**2)/4));
    leg.setAttribute('d',`M-3 ${hip} L${(fx-3)/2+knee} ${(fy+hip)/2-2*lift} L${fx} ${fy} h2`);
  });
  const hand = 6+4*swing;
  arm.setAttribute('d',`M-3 ${bob-20} l${-4+4*swing} 5 3 3`);
  sleeve.setAttribute('d',`M-2 ${bob-20} Q0 ${bob-12} ${hand} ${bob-18}`);
  pole.setAttribute('d',`M${hand+1} ${bob-21} L${hand+3*swing} ${-4-2*swing}`);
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
  const ratio = Math.min(devicePixelRatio || 1, 2, 2304/body.clientWidth);
  canvas.width = Math.round(body.clientWidth*ratio);
  canvas.height = Math.round(canvas.clientHeight*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.imageSmoothingQuality='high';
  draw();
}

function draw() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);
  if (scene === 'orbit') {
    const t = journey ? Math.min(1,(elapsed-journey.start)/journey.duration) : 0;
    drawOrbit(width,height,t);
    if (t===1) location.hash=journey.destination;
    return;
  }
  const box = path.ownerSVGElement.getBoundingClientRect();
  birds(box);
  climb(box);
  for (const {x,y,speed} of particles) {
    const px = (x*width+elapsed*speed*12+15*Math.sin(elapsed*.6+y*6)+width)%width;
    const py = (y * height + elapsed * speed * 32) % height;
    if (py < height * .45) continue;
    ctx.fillStyle = `rgba(255,250,225,${.52+.43*Math.sin(elapsed*speed*2+x*90)})`;
    const size = speed*2.1;
    ctx.fillRect(Math.round(px), Math.round(py), size,size);
  }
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
  if (journey) {
    location.hash=journey.destination;
    return;
  }
  update();
};
window.onhashchange = () => {
  const returning = journey?.returning;
  if (!journey) elapsed = paused ? 9 : 0;
  journey=null;
  update();
  window.scrollTo(0,0);
  if (location.hash==='#about') document.querySelector('h1').focus({preventScroll:true});
  else if (returning) fall.focus({preventScroll:true});
};
window.onresize = resize;
for (const image of Object.values(plates)) image.onload = draw;
update();
