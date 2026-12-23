const body = document.body;
const motion = document.querySelector('#motion');
const flight = document.querySelector('#flight');
const craft = document.querySelector('#craft');
const fall = document.querySelector('#fall');
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit'
});
function tick() {
  document.querySelector('time').textContent = clock.format(new Date());
}
tick();
setInterval(tick, 10000);

let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let falling = false;

function play(video) {
  if (paused) {
    video.pause();
    return;
  }
  const attempt = video.play();
  if (attempt) attempt.catch(() => {});
}

function showOrbit() {
  falling = false;
  flight.loop = true;
  flight.src = 'orbit.mp4';
  flight.currentTime = 0;
  play(flight);
  craft.pause();
}

function showAbout() {
  falling = false;
  flight.pause();
  craft.src = 'endurance.mp4';
  craft.loop = true;
  play(craft);
}

function travel(destination) {
  if (paused || destination === '#orbit') {
    location.hash = destination;
    return;
  }
  if (falling) return;
  falling = true;
  body.classList.add('falling');
  document.querySelector('.entrance').inert = true;
  flight.loop = false;
  flight.src = 'fall.mp4';
  flight.currentTime = 0;
  play(flight);
}

flight.addEventListener('ended', () => {
  if (falling) location.hash = '#about';
});
fall.onclick = () => travel('#about');
document.querySelector('.escape').onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  location.hash = '#orbit';
};

function update() {
  falling = false;
  body.className = 'orbit';
  body.classList.toggle('outside', location.hash !== '#about');
  body.classList.toggle('paused', paused);
  for (const node of document.querySelectorAll('[inert]')) node.inert = false;
  motion.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
  motion.querySelector('path').setAttribute('d', paused ? 'M8 6 17 12 8 18Z' : 'M9 6v12m6-12v12');
  if (location.hash === '#about') showAbout();
  else showOrbit();
}
motion.onclick = () => {
  paused = !paused;
  if (falling) location.hash = '#about';
  else update();
};
window.onhashchange = () => {
  update();
  window.scrollTo(0, 0);
  (location.hash === '#about' ? document.querySelector('h1') : fall).focus({preventScroll: true});
};
update();
