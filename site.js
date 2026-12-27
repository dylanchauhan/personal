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
  journey = {destination, returning, start: performance.now(), duration: returning ? 2.6 : 4.8, revealing: false};
  body.classList.add(returning ? 'returning' : 'falling');
  if(returning) body.style.setProperty('--return-ui','0');
  document.querySelector(returning ? 'article' : '.entrance').inert = true;
  resize();
  startOrbit();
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
  if (shipContains(event.clientX,event.clientY)) {boostShip();return;}
  if (holeContains(event.clientX, event.clientY)) enter();
});
spaceCanvas.addEventListener('pointermove', event => {
  const over = holeContains(event.clientX, event.clientY) && location.hash !== '#about' && !journey;
  spaceCanvas.style.cursor = over || shipContains(event.clientX,event.clientY) ? 'pointer' : 'default';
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
let quality=1, frameAverage=16.7, sampleCount=0, lastQualityChange=0;
function resizeBuffers(){
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,3840/Math.max(width,height),Math.sqrt(8294400/(width*height)))*quality;
  const bw=Math.round(width*scale),bh=Math.round(height*scale);
  if(spaceCanvas.width!==bw||spaceCanvas.height!==bh){spaceCanvas.width=bw;spaceCanvas.height=bh;}
}

function resize() {
  width = body.clientWidth;
  height = body.clientHeight;
  if (journey || location.hash !== "#about") resizeBuffers();
  draw();
}
function draw() {
  if (!journey && location.hash === '#about') {
    craft.hidden = foreCanvas.hidden = exhaust.hidden = true;
    holeTarget = null;
    return;
  }
  let t = 0;
  let capture = 0;
  if (journey) {
    const sec = (performance.now() - journey.start) / 1000;
    if (journey.returning) t = Math.min(1, sec / journey.duration);
    else {
      // Capture the entire Endurance before the camera falls in.
      const entryTime=sec*(7.2/journey.duration);
      capture = Math.min(1, entryTime / 3);
      t = entryTime <= 3 ? 0 : Math.min(1, (entryTime - 3) / 4.2);
    }
  }
  if(journey?.returning) body.style.setProperty('--return-ui',String(smooth(.70,1,t)));
  drawOrbit(width, height, t, capture);
  if(journey && !journey.returning && !journey.revealing && t<.86){
    const a=4.455*(1-smooth(0,.86,t));
    const q=performance.now()/1000*(7.2/journey.duration);
    body.style.setProperty('--shake-x', (a*(.65*Math.sin(q*41)+.35*Math.sin(q*73)))+'px');
    body.style.setProperty('--shake-y', (a*(.65*Math.cos(q*37)+.35*Math.sin(q*61)))+'px');
    body.style.setProperty('--shake-r', (a*.035*Math.sin(q*29))+'deg');
  } else if(body.style.getPropertyValue('--shake-x')) {
    for(const k of ['--shake-x','--shake-y','--shake-r']) body.style.removeProperty(k);
  }
  if (journey && !journey.returning && t >= .923) finishJourney();
  else if (journey && journey.returning && t === 1) finishJourney();
}
function startOrbit() {
  if (frame || reduced || document.hidden || (!journey && location.hash === '#about')) return;
  last = lastQualityChange = performance.now();
  sampleCount = 0;
  frameAverage = 16.7;
  frame = requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
  } else startOrbit();
});
function animate(now) {
  const dt=Math.max(0,now-last);
  last=now;
  elapsed+=dt/1000;
  if(dt>3&&dt<500&&!document.hidden&&!body.classList.contains("booting")){
    frameAverage=frameAverage*.94+dt*.06;
    sampleCount++;
    if(sampleCount>30&&now-lastQualityChange>1200){
      if(frameAverage>18.5&&quality>.45){
        quality=Math.max(.45,quality-.12);resizeBuffers();lastQualityChange=now;sampleCount=0;
      }else if(frameAverage<16.9&&quality<1&&now-lastQualityChange>8000){
        quality=Math.min(1,quality+.1);resizeBuffers();lastQualityChange=now;sampleCount=0;
      }
    }
  }
  if(!document.hidden)draw();
  frame = requestAnimationFrame(animate);
}
function update() {
  journey = null;
  body.style.removeProperty('--return-ui');
  const veiled = body.classList.contains('veiled');
  const booting=body.classList.contains('booting');
  body.className = 'orbit';
  body.classList.toggle('booting',booting);
  body.classList.toggle('outside', location.hash !== '#about');
  body.classList.toggle('paused', reduced);
  body.classList.toggle('veiled', veiled);
  body.classList.toggle('arriving', reveal && location.hash === '#about');
  for (const node of document.querySelectorAll('[inert]')) node.inert = false;
  resize();
  cancelAnimationFrame(frame);
  frame = 0;
  startOrbit();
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


// Decode the first scene before revealing it; never leave the page hidden on an asset error.
const bootAssets=[...Object.values(plates),craft];
const ready=Promise.allSettled(bootAssets.map(img=>img.decode?img.decode():Promise.resolve()));
Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1800))]).then(()=>{
 requestAnimationFrame(()=>{draw();requestAnimationFrame(()=>{
  body.classList.remove('booting');body.classList.add('boot-reveal');
  setTimeout(()=>body.classList.remove('boot-reveal'),520);
 });});
});

// Bay Area time, independent of the visitor's timezone.
const localClock=document.querySelector('#local-clock');
const localTimeFormat=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true});
function updateLocalClock(){localClock.textContent=localTimeFormat.format(new Date());}
updateLocalClock();setInterval(updateLocalClock,1000);

// Keep the same-origin copy usable while a resolver or certificate is pending.
const projectHost = 'https://projects.dylanchauhan.com/';
fetch(projectHost, {method:'HEAD',credentials:'omit'}).then(response => {
  if (response.ok) document.querySelector('.projects-link').href = projectHost;
}).catch(() => {});
