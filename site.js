const body = document.body;
const fall = document.querySelector('#fall');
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
function travel(destination) {
  if (reduced) {
    location.hash = destination;
    return;
  }
  if (journey) return;
  const returning = destination === '#orbit';
  journey = {destination, returning, start: elapsed, duration: returning ? 3.4 : 4.6};
  body.classList.add(returning ? 'returning' : 'falling');
  document.querySelector(returning ? 'article' : '.entrance').inert = true;
}
function enter() {
  if (location.hash === '#about' || journey) return;
  travel('#about');
}
fall.onclick = enter;
spaceCanvas.addEventListener('click', event => {
  if (!holeTarget) return;
  const dx = event.clientX - holeTarget.x;
  const dy = event.clientY - holeTarget.y;
  if (dx * dx + dy * dy <= holeTarget.r * holeTarget.r) enter();
});
spaceCanvas.addEventListener('pointermove', event => {
  if (!holeTarget || location.hash === '#about' || journey) {
    spaceCanvas.style.cursor = 'default';
    return;
  }
  const dx = event.clientX - holeTarget.x;
  const dy = event.clientY - holeTarget.y;
  spaceCanvas.style.cursor = dx * dx + dy * dy <= holeTarget.r * holeTarget.r ? 'pointer' : 'default';
});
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
  if (t === 1) location.hash = journey.destination;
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
  body.className = 'orbit';
  body.classList.toggle('outside', location.hash !== '#about');
  body.classList.toggle('paused', reduced);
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
update();
