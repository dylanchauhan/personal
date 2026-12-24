const body = document.body;
const fall = document.querySelector('#fall');
const veil = document.querySelector('#veil');
const portrait = document.querySelector('#portrait');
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
  journey = {destination, returning, start: performance.now(), duration: returning ? 3.4 : 7.2, revealing: false};
  body.classList.add(returning ? 'returning' : 'falling');
  document.querySelector(returning ? 'article' : '.entrance').inert = true;
  draw();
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
  // The portrait is predecoded on startup; never block the reveal on it.
  setTimeout(show, 80);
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
const escapeLink = document.querySelector('.escape');
escapeLink.onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  travel('#orbit');
};
let width, height;

function resize() {
  width = body.clientWidth;
  height = body.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 3840 / Math.max(width, height), Math.sqrt(8294400 / (width * height)));
  const bufferWidth = Math.round(width * scale);
  const bufferHeight = Math.round(height * scale);
  if (spaceCanvas.width !== bufferWidth || spaceCanvas.height !== bufferHeight) {
    spaceCanvas.width = bufferWidth;
    spaceCanvas.height = bufferHeight;
    foreCanvas.width = bufferWidth;
    foreCanvas.height = bufferHeight;
  }
  draw();
}
function draw() {
  let t = 0;
  let capture = 0;
  if (journey) {
    const sec = (performance.now() - journey.start) / 1000;
    if (journey.returning) t = Math.min(1, sec / journey.duration);
    else {
      // Capture the entire Endurance before the camera falls in.
      capture = Math.min(1, sec / 3);
      t = sec <= 3 ? 0 : Math.min(1, (sec - 3) / 4.2);
    }
  }
  drawOrbit(width, height, t, capture);
  if(journey && !journey.returning && !journey.revealing && t<.78){
    const a=(.7+4.8*capture)*(1-smooth(0,.78,t));
    const q=performance.now()/1000;
    body.style.setProperty('--shake-x', (a*(.65*Math.sin(q*41)+.35*Math.sin(q*73)))+'px');
    body.style.setProperty('--shake-y', (a*(.65*Math.cos(q*37)+.35*Math.sin(q*61)))+'px');
    body.style.setProperty('--shake-r', (a*.035*Math.sin(q*29))+'deg');
  } else {
    for(const k of ['--shake-x','--shake-y','--shake-r']) body.style.removeProperty(k);
  }
  if (journey && !journey.returning && t >= .86) finishJourney();
  else if (journey && journey.returning && t === 1) finishJourney();
}
function animate(now) {
  elapsed += Math.max(0, now - last) / 1000;
  last = now;
  animateTars(now);
  draw();
  frame = requestAnimationFrame(animate);
}
function update() {
  journey = null;
  const veiled = body.classList.contains('veiled');
  body.className = 'orbit';
  body.classList.toggle('outside', location.hash !== '#about');
  body.classList.toggle('paused', reduced);
  body.classList.toggle('veiled', veiled);
  body.classList.toggle('arriving', reveal && location.hash === '#about');
  for (const node of document.querySelectorAll('[inert]')) node.inert = false;
  resize();
  if (reduced) {
    cancelAnimationFrame(frame);
    frame = 0;
  } else if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }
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

// Three reference motions: paired walk, split walk, and spin.
// Each segment begins and ends in the same neutral pose for continuous blending.
const tarsRig=document.querySelector('.tars-rig');
const tarsSlabs=Array.from(tarsRig.querySelectorAll('.slab'));
const tarsBob=document.querySelector('.tars-bob');
function animateTars(now){
  if(reduced || location.hash!=='#about')return;
  const time=(now/1000)%15;
  const mode=Math.floor(time/5);
  const p=(time%5)/5;
  const envelope=smooth(0,.12,p)*(1-smooth(.88,1,p));
  const phase=p*6*Math.PI;
  const swing=Math.sin(phase)*envelope;
  const spin=mode===2 ? 360*smooth(.12,.88,p) : 0;
  const amplitudes=mode===0?[32,32,-32,-32]:mode===1?[38,-22,-22,38]:[0,0,0,0];
  tarsSlabs.forEach((slab,i)=>{
    const a=amplitudes[i]*swing;
    const spread=mode===2?Math.sin(Math.PI*p)*envelope*(i-1.5)*3:0;
    const tilt=mode===2?Math.sin(2*Math.PI*p)*envelope*(i-1.5)*12:0;
    const lift=Math.abs(a)/32*3;
    slab.style.transform='translate3d('+spread+'px,'+(-lift)+'px,0) rotateX('+a+'deg) rotateZ('+tilt+'deg)';
  });
  tarsRig.style.transform='rotateX(8deg) rotateY('+(18+spin+envelope*(mode===1?-28:mode===0?12:0))+'deg)';
  tarsBob.style.transform='translateY('+(-2*Math.abs(swing))+'px)';
}
