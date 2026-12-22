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
const particles = Array.from({length: 100}, () => ({
  x: Math.random(), y: Math.random(), speed: 0.4 + Math.random()
}));
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene, elapsed = paused ? 9 : 0, last, frame;

function resize() {
  canvas.width = body.clientWidth;
  canvas.height = body.clientHeight;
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
    const size = Math.min(1.7, Math.max(1, box.width / 1024));
    walker.setAttribute('transform', `translate(${x} ${y}) scale(${1024*size/box.width} ${576*size/box.height})`);
    walker.classList.toggle('rest', progress === 1);
  }
  for (const {x,y,speed} of particles) {
    const snow = scene === 'alpine';
    const px = x * width + (snow ? Math.sin(elapsed * speed) * 13 : 0);
    const py = snow ? (y * height + elapsed * speed * 19) % height : y * height;
    if (snow && py < height * .48 || scene === 'bay' && py > height * .32) continue;
    ctx.fillStyle = `rgba(255,250,225,${.52+.43*Math.sin(elapsed*speed*2+x*90)})`;
    ctx.fillRect(Math.round(px), Math.round(py), speed*2, speed*2);
  }
  if (scene === 'bay') {
    const x = width * (1 - elapsed % 17 / 17);
    const y = height * .17;
    ctx.fillStyle = '#ffedd8';
    ctx.fillRect(x,y,16,3);
    ctx.fillRect(x+6,y-3,4,9);
    ctx.fillRect(x+14,y-3,2,4);
    ctx.fillStyle = '#ffe4db66';
    ctx.fillRect(x+22,y+1,42,1);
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
  const current = links.find(a => a.hash === location.hash) || links[0];
  scene = current.hash.slice(1);
  for (const a of links) {
    if (a === current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  body.className = scene;
  body.classList.toggle('paused', paused);
  motion.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
  motion.querySelector('path').setAttribute('d', paused ? 'M8 6 17 12 8 18Z' : 'M9 6v12m6-12v12');
  last = performance.now();
  resize();
  if (!paused) frame = requestAnimationFrame(animate);
}
motion.onclick = () => {
  paused = !paused;
  update();
};
window.onhashchange = () => {
  elapsed = paused ? 9 : 0;
  update();
};
window.onresize = resize;
update();
