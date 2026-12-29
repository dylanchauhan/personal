const body = document.body;
const fall = document.querySelector('#fall');
const veil = document.querySelector('#veil');
const portrait = document.querySelector('#portrait');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let elapsed = 0, last, frame;
let journey = null;
let reveal = false;
function navigate(destination) {
  if (bioHost || location.hostname==='dylanchauhan.com') {
    location.assign(destination==='#about'?'https://bio.dylanchauhan.com/':'https://dylanchauhan.com/');
  } else location.assign(destination==='#about'?'/bio/':'/');
}
function normalizeRoute(){
  if(location.hostname==='dylanchauhan.com' && bioHost)return;
  if(location.hash==='#about'&&!bioHost)location.replace(location.hostname==='dylanchauhan.com'?'https://bio.dylanchauhan.com/':'/bio/');
  else if(location.hash==='#orbit'||location.hash==='#about')history.replaceState(null,'','/');
}
normalizeRoute();
window.addEventListener('pageshow',e=>{if(e.persisted){body.classList.remove('veiled');reveal=false;update()}});
function travel(destination) {
  if (reduced) {
    navigate(destination);
    return;
  }
  if (journey) return;
  const returning = destination === '#orbit';
  journey = {destination, returning, start: performance.now(), duration: returning ? 2.6 : 4.8, revealing: false};
  body.classList.add(returning ? 'returning' : 'falling');
  if(returning) body.style.setProperty('--return-ui','0');
  document.querySelector('.entrance').inert = true;
  resize();
  startOrbit();
}
function enter() {
  if (inBio() || journey) return;
  // Use the flight time to fetch the profile's unique assets before the handoff.
  if (!reduced && !navigator.connection?.saveData && location.hostname === 'dylanchauhan.com') {
    for (const asset of ['endurance.js?v=20261229h', 'endurance-preview.webp']) {
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = 'https://bio.dylanchauhan.com/' + asset;
      document.head.append(hint);
    }
  }
  travel('#about');
}
function finishJourney() {
  if (!journey || journey.revealing) return;
  if (journey.returning) {
    journey = null;
    body.classList.remove('returning');
    body.style.removeProperty('--return-ui');
    document.querySelector('.entrance').inert = false;
    return;
  }
  journey.revealing = true;
  body.classList.add('veiled');
  const show = () => {
    reveal = true;
    navigate('#about');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      body.classList.remove('veiled');
      setTimeout(() => {
        reveal = false;
        body.classList.remove('arriving');
      }, 420);
    }));
  };

  setTimeout(show, 80);
}
fall.onclick = enter;
spaceCanvas.addEventListener('click', event => {
  if (shipContains(event.clientX,event.clientY)) {boostShip();return;}
  if (holeContains(event.clientX, event.clientY)) enter();
});
spaceCanvas.addEventListener('pointermove', event => {
  const over = holeContains(event.clientX, event.clientY) && !inBio() && !journey;
  spaceCanvas.style.cursor = over || shipContains(event.clientX,event.clientY) ? 'pointer' : 'default';
  body.classList.toggle('hole-hover', over);
});
spaceCanvas.addEventListener('pointerleave', () => body.classList.remove('hole-hover'));
let width, height;
let quality=1, frameAverage=16.7, sampleCount=0, lastQualityChange=0;
let targetInterval=1000/60, fixedCadence=0;
function resizeBuffers(){
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,3840/Math.max(width,height),Math.sqrt(8294400/(width*height)))*quality;
  const bw=Math.round(width*scale),bh=Math.round(height*scale);
  if(spaceCanvas.width!==bw||spaceCanvas.height!==bh){spaceCanvas.width=bw;spaceCanvas.height=bh;}
}

function resize() {
  width = body.clientWidth;
  height = body.clientHeight;
  if (journey || !inBio()) resizeBuffers();
  draw();
}
function draw() {
  if (!journey && inBio()) {
    craft.hidden = exhaust.hidden = true;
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
    const a=5.12325*(1-smooth(0,.86,t));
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
  if (frame || reduced || document.hidden || (!journey && inBio())) return;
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
    // A stable 30 Hz browser clock also happens on an empty page on battery.
    // Keep native detail in this case. Resume the 60 Hz budget immediately
    // when the browser begins requesting faster frames.
    fixedCadence=Math.abs(dt-1000/30)<1 ? fixedCadence+1 : 0;
    if(fixedCadence>=25) targetInterval=1000/30;
    if(dt<22) targetInterval=1000/60;
    frameAverage=frameAverage*.94+dt*.06;
    sampleCount++;
    if(sampleCount>30&&now-lastQualityChange>1200){
      if(frameAverage>targetInterval*1.11&&quality>.45){
        quality=Math.max(.45,quality-.12);resizeBuffers();lastQualityChange=now;sampleCount=0;
      }else if(frameAverage<targetInterval*1.02&&quality<1&&now-lastQualityChange>8000){
        quality=Math.min(1,quality+.1);resizeBuffers();lastQualityChange=now;sampleCount=0;
      }
    }
  }
  if(!document.hidden)draw();
  frame = requestAnimationFrame(animate);
}
const inspection=document.querySelector('#inspection');
const opener=document.querySelector('.ship-view');
if (inspection && opener) {
  opener.onclick=()=>{
    inspection.append(portrait);
    inspection.showModal();
    refreshPortrait();
  };
  inspection.onclick=()=>inspection.close();
  inspection.onclose=()=>{
    opener.append(portrait);
    refreshPortrait();
    opener.focus({preventScroll:true});
  };
}
let portraitFrame, profileRenderer, portraitStart;
let preparingPortrait = Boolean(window.enduranceReady);
window.enduranceReady?.then(() => {
  preparingPortrait = false;
  refreshPortrait();
});
function spinPortrait(now) {
  if (!inBio() || document.hidden || preparingPortrait) return;
  // Pinch zoom changes visualViewport.scale without resizing the CSS box.
  const zoom=window.visualViewport?.scale || 1;
  const density=2*Math.max(1,devicePixelRatio || 1)*zoom;
  const side=inspection?.open ? 4096 : Math.min(4096,Math.ceil(portrait.clientWidth*density/64)*64);
  if (side && side!==portrait.width) portrait.width=portrait.height=side;
  if (profileRenderer===undefined) profileRenderer=window.createEndurance?.(portrait) || null;
  if (!profileRenderer) {
    portrait.style.background='url(endurance-flat.webp?v=6) center/contain no-repeat';
    return;
  }
  portrait.style.backgroundImage = 'none';
  portraitStart ??= now;
  const t = reduced ? 0 : (now - portraitStart) / 1000;
  profileRenderer({heading:-2.96+.13*Math.sin(.17*t),roll:t*.224-2.65,tilt:.65+.10*Math.sin(t*.24),lightAngle:-2.22});
  if (!reduced) portraitFrame=requestAnimationFrame(spinPortrait);
}
function refreshPortrait(){
  cancelAnimationFrame(portraitFrame);
  if(inBio()&&!document.hidden)portraitFrame=requestAnimationFrame(spinPortrait);
}
portrait?.addEventListener('webglcontextlost',event=>event.preventDefault());
portrait?.addEventListener('webglcontextrestored',()=>{profileRenderer=undefined;refreshPortrait()});
document.addEventListener('visibilitychange',refreshPortrait);
if(reduced){
  window.addEventListener('resize',refreshPortrait);
  window.visualViewport?.addEventListener('resize',refreshPortrait);
}
function update() {
  // Paint navigation and text before compiling the portrait shaders.
  if (inBio() && profileRenderer===undefined) requestAnimationFrame(refreshPortrait);
  else refreshPortrait();
  journey = null;
  body.style.removeProperty('--return-ui');
  const veiled = body.classList.contains('veiled');
  const booting=body.classList.contains('booting');
  body.className = 'orbit';
  body.classList.toggle('booting',booting);
  body.classList.toggle('outside', !inBio());
  body.classList.toggle('paused', reduced);
  body.classList.toggle('veiled', veiled);
  body.classList.toggle('arriving', reveal && inBio());
  for (const node of document.querySelectorAll('[inert]')) node.inert = false;
  resize();
  cancelAnimationFrame(frame);
  frame = 0;
  startOrbit();
}
window.onhashchange = () => {
  normalizeRoute();
  update();
  window.scrollTo(0, 0);
  (inBio() ? document.querySelector('h1') : fall).focus({preventScroll: true});
};
window.onresize = resize;

update();


// Decode the first scene before revealing it; never leave the page hidden on an asset error.
// The return flight belongs to the destination so its final frame keeps running.
const returnFlight = !bioHost && !reduced &&
  document.referrer.startsWith('https://bio.dylanchauhan.com/') &&
  performance.getEntriesByType('navigation')[0]?.type === 'navigate';
const bootAssets=bioHost ? [] : [craft,shipMask,...Object.values(plates)];
const ready=Promise.allSettled(bootAssets.map(async image => {
  if (image.decode) await image.decode();
  else if (!image.complete) {
    await new Promise(resolve => { image.onload = image.onerror = resolve; });
  }
  await prepareTexture(image);
})).then(()=>{
  platesReady=true;
  draw();
});
Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1800))]).then(()=>{
 requestAnimationFrame(()=>{draw();requestAnimationFrame(()=>{
  body.classList.remove('booting');
  if (returnFlight) {
    travel('#orbit');
    return;
  }
  body.classList.add('boot-reveal');
  setTimeout(()=>body.classList.remove('boot-reveal'),520);
 });});
});

// Bay Area time, independent of the visitor's timezone.
const localClock=document.querySelector('#local-clock');
const localTimeFormat=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true});
function updateLocalClock(){localClock.textContent=localTimeFormat.format(new Date());}
updateLocalClock();setInterval(updateLocalClock,1000);
