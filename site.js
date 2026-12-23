const body = document.body;
const fall = document.querySelector('#fall');
const veil = document.querySelector('#veil');
const portrait = document.querySelector('#portrait');
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit'
});
function tick() {
  document.querySelector('time').textContent = clock.format(new Date());
}
tick();
setInterval(tick, 10000);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let elapsed = 0, last, frame;
let journey = null;
let reveal = false;
function travel(destination) {
  if (reduced) {
    location.hash = destination;
    return;
  }
  if (journey) return;
  const returning = destination === '#orbit';
  journey = {destination, returning, start: elapsed, duration: returning ? 3.4 : 4.6, revealing: false};
  body.classList.add(returning ? 'returning' : 'falling');
  document.querySelector(returning ? 'article' : '.entrance').inert = true;
}
function enter() {
  if (location.hash === '#about' || journey) return;
  travel('#about');
}
function finishJourney() {
  if (!journey || journey.revealing) return;
  const destination = journey.destination;
  if (destination !== '#about') {
    location.hash = destination;
    return;
  }
  journey.revealing = true;
  body.classList.add('veiled');
  const show = () => {
    reveal = true;
    location.hash = '#about';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      body.classList.remove('veiled');
      setTimeout(() => {
        reveal = false;
        body.classList.remove('arriving');
      }, 420);
    }));
  };
  const ready = portrait.decode ? portrait.decode().catch(() => {}) : Promise.resolve();
  setTimeout(() => ready.then(show), 320);
}
fall.onclick = enter;
spaceCanvas.addEventListener('click', event => {
  if (holeContains(event.clientX, event.clientY)) enter();
});
spaceCanvas.addEventListener('pointermove', event => {
  const over = holeContains(event.clientX, event.clientY) && location.hash !== '#about' && !journey;
  spaceCanvas.style.cursor = over ? 'pointer' : 'default';
  body.classList.toggle('hole-hover', over);
});
spaceCanvas.addEventListener('pointerleave', () => body.classList.remove('hole-hover'));
document.querySelector('.escape').onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  travel('#orbit');
};
let width, height;

function resize() {
  width = body.clientWidth;
  height = body.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 3840 / Math.max(width, height), Math.sqrt(8294400 / (width * height)));
  spaceCanvas.width = Math.round(width * scale);
  spaceCanvas.height = Math.round(height * scale);
  draw();
}
function draw() {
  const t = journey ? Math.min(1, (elapsed - journey.start) / journey.duration) : 0;
  drawOrbit(width, height, t);
  if (journey && !journey.returning && t > .9) body.classList.add('veiled');
  if (journey && t === 1) finishJourney();
}
function animate(now) {
  elapsed += Math.max(0, Math.min(100, now - last)) / 1000;
  last = now;
  draw();
  frame = requestAnimationFrame(animate);
}
function update() {
  cancelAnimationFrame(frame);
  journey = null;
  const veiled = body.classList.contains('veiled');
  body.className = 'orbit';
  body.classList.toggle('outside', location.hash !== '#about');
  body.classList.toggle('paused', reduced);
  body.classList.toggle('veiled', veiled);
  body.classList.toggle('arriving', reveal && location.hash === '#about');
  for (const node of document.querySelectorAll('[inert]')) node.inert = false;
  last = performance.now();
  resize();
  if (!reduced) frame = requestAnimationFrame(animate);
}
window.onhashchange = () => {
  update();
  window.scrollTo(0, 0);
  (location.hash === '#about' ? document.querySelector('h1') : fall).focus({preventScroll: true});
};
window.onresize = resize;
for (const image of Object.values(plates)) image.onload = draw;
craft.onload = draw;
if (portrait.decode) portrait.decode().catch(() => {});
update();
