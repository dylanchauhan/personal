const plates = {};
// Key the ship and feather the plasma once at load time.
function preparePlate(name,image) {
  if (name==='deepfield') return image;
  const layer=document.createElement('canvas');
  layer.width=image.naturalWidth;
  layer.height=image.naturalHeight;
  const c=layer.getContext('2d');
  c.drawImage(image,0,0);
  if (name==='lens') {
    const edge=c.createLinearGradient(0,0,layer.width,0);
    for(const x of [0,.15,.85,1]) edge.addColorStop(x,x===0||x===1?'transparent':'black');
    c.globalCompositeOperation='destination-in';
    c.fillStyle=edge;
    c.fillRect(0,0,layer.width,layer.height);
  } else {
    const pixels=c.getImageData(0,0,layer.width,layer.height);
    const data=pixels.data;
    for(let i=0;i<data.length;i+=4) {
      const value=Math.max(data[i],data[i+1],data[i+2]);
      data[i+3]=255*smooth(3,22,value);
    }
    c.putImageData(pixels,0,0);
  }
  return layer;
}
for (const name of ['deepfield','lens','endurance']) {
  const image = new Image();
  image.addEventListener('load',()=>plates[name]=preparePlate(name,image));
  image.src = `${name}.jpg`;
  plates[name] = image;
}
const tau = Math.PI*2;
let targetTilt = 0, tilt = 0;
window.addEventListener('pointermove', e => targetTilt = (e.clientY/innerHeight-.5)*.16);
document.addEventListener('pointerleave', () => targetTilt = 0);

function smooth(a,b,v) {
  const x = Math.max(0,Math.min(1,(v-a)/(b-a)));
  return x*x*(3-2*x);
}

function stars(w,h) {
  ctx.save();
  const image = plates.deepfield;
  const width = Math.max(w,h*16/9)*1.08;
  const drift = Math.sin(elapsed*.05);
  if (image.naturalWidth) {
    ctx.globalAlpha=.83;
    ctx.drawImage(image,(w-width)/2+width*.026*drift,(h-width*9/16)/2,width,width*9/16);
  }
  ctx.fillStyle='#fff7e3';
  for (const {x,y,speed} of particles) {
    ctx.globalAlpha=.28+.25*Math.sin(elapsed*speed+x*80);
    ctx.fillRect((w*x+drift*speed*43+w)%w,h*y,speed,speed);
  }
  ctx.restore();
}

function horizon(cx,cy,width,angle) {
  if (!plates.lens.width) return;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(angle);
  ctx.scale(width/1024,width/1024);
  // Keep stars behind the shadow. Fade the diffuse outer ends of the disk.
  ctx.fillStyle='black';
  ctx.beginPath();
  ctx.arc(0,3,136,0,tau);
  ctx.fill();
  ctx.globalCompositeOperation='screen';
  ctx.drawImage(plates.lens,-512,-288,1024,576);
  ctx.globalCompositeOperation='lighter';
  for (const {x,y,speed} of particles) {
    const ring = y<.36;
    const r = ring ? 144+x*68 : 167+x*315;
    const a = y*83+elapsed*(1.15+speed*.55)*(150/r)**1.5;
    const ry = ring ? r : 12+x*30;
    if (!ring && Math.sin(a)<0 && Math.abs(Math.cos(a)*r)<182) continue;
    ctx.globalAlpha=(1-x)*(.18+.14*Math.sin(a*3+x*21));
    ctx.strokeStyle=x<.4?'#fff4dd':'#ffac69';
    ctx.lineWidth=.45+speed*.6;
    ctx.beginPath();
    ctx.ellipse(0,ring?2:43,r,ry,0,a,a+.025+speed*.13);
    ctx.stroke();
  }
  for (let i=0;i<3;i++) {
    const a=elapsed*.84+i*tau/3;
    const x=Math.cos(a)*171, y=Math.sin(a)*171;
    const glow=ctx.createRadialGradient(x,y,0,x,y,80);
    glow.addColorStop(0,'#ffdfa9');
    glow.addColorStop(1,'#ffad6500');
    ctx.globalAlpha=.26+.16*Math.sin(a*3);
    ctx.fillStyle=glow;
    ctx.fillRect(x-80,y-80,160,160);
  }
  ctx.restore();
}

function flight(cx,cy,radius,plunge,angle) {
  // Kepler's equation: the ship lingers near apoapsis and accelerates inward.
  const e=.29;
  const mean=3.48+elapsed*.32+plunge**2*7;
  let anomaly=mean;
  for(let i=0;i<4;i++) {
    anomaly-=(anomaly-e*Math.sin(anomaly)-mean)/(1-e*Math.cos(anomaly));
  }
  const depth=Math.sin(anomaly);
  const x=radius*(Math.cos(anomaly)-e)*(1-plunge);
  const y=radius*depth*.61*(1-plunge);
  const size=Math.max(76,Math.min(172,radius*.47))*(1+.3*depth)*(1-plunge**3);
  return {
    x:cx+x*Math.cos(angle)-y*Math.sin(angle),
    y:cy+x*Math.sin(angle)+y*Math.cos(angle),
    size, depth, spin:elapsed*.63+plunge*5
  };
}

function ship(p) {
  if (!plates.endurance.width || p.size<1) return;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(1-.25*Math.abs(p.depth),1);
  ctx.rotate(p.spin);
  ctx.scale(p.size/512,p.size/512);
  ctx.drawImage(plates.endurance,-256,-256,512,512);
  ctx.globalCompositeOperation='lighter';
  for (const [x,y] of [[-171,-85],[13,-205],[174,-67],[164,79],[13,182],[-174,45]]) {
    const flare=ctx.createRadialGradient(x,y,1,x,y,34);
    flare.addColorStop(0,'#b0ecff');
    flare.addColorStop(.23,'#437df6aa');
    flare.addColorStop(1,'#253baa00');
    ctx.globalAlpha=.68+.22*Math.sin(elapsed*4+y);
    ctx.fillStyle=flare;
    ctx.fillRect(x-34,y-34,68,68);
  }
  ctx.restore();
}

// Curved filaments wrap around a moving vanishing point. Reverse the flow on exit.
function tunnel(w,h,t,reverse) {
  if (t<=0 || t>=1) return;
  const fade=smooth(0,.22,t)*(1-smooth(.65,1,t));
  const span=Math.hypot(w,h);
  const time=reverse?1-t:t;
  ctx.save();
  ctx.fillStyle=`rgba(1,3,8,${fade})`;
  ctx.fillRect(0,0,w,h);
  ctx.translate(w*(.5+.09*Math.sin(time*tau)*fade),h*(.5+.08*Math.sin(time*9)*fade));
  ctx.globalCompositeOperation='lighter';
  // A pocket of rippling light folds across the tunnel during the crossing.
  for (let layer=0;layer<42;layer++) {
    const z=(layer/42+time*1.35)%1;
    const r=span*(.014+.54*z*z);
    ctx.beginPath();
    for (let j=0;j<=96;j++) {
      const a=tau*j/96;
      const wave=Math.sin(3*a+9*z-7*time)+.45*Math.cos(5*a-6*z);
      const d=r*(1+.12*wave);
      ctx.lineTo(d*Math.cos(a),d*Math.sin(a)*.84);
    }
    ctx.strokeStyle='#a5d8ff';
    ctx.globalAlpha=.19*fade*Math.sin(z*Math.PI);
    ctx.lineWidth=1+z*4;
    ctx.stroke();
  }
  for (const {x,y,speed} of particles) {
    const phase=(y+time*(1.8+speed))%1;
    const a=x*tau+time*1.5;
    ctx.globalAlpha=fade*Math.sin(phase*Math.PI)*.8;
    ctx.strokeStyle=y<.42?'#82c6ff':'#ffda9d';
    ctx.lineWidth=.5+phase*speed*2;
    ctx.beginPath();
    for(let i=0;i<=8;i++){
      const z=phase+i*.018*speed;
      const r=span*(.003+z**3*.78);
      const theta=a+z*z*.73+Math.sin(a*5+time*14)*z*.23;
      ctx.lineTo(r*Math.cos(theta),r*Math.sin(theta));
    }
    ctx.stroke();
  }
  const glow=ctx.createRadialGradient(0,0,0,0,0,span*.4);
  glow.addColorStop(0,'#fffbf4');
  glow.addColorStop(.1,'#b7d9ff94');
  glow.addColorStop(1,'#436fff00');
  ctx.globalAlpha=fade;
  ctx.fillStyle=glow;
  ctx.fillRect(-span,-span,2*span,2*span);
  ctx.restore();
}

function drawOrbit(w,h,t) {
  stars(w,h);
  if (!paused) tilt+=(targetTilt-tilt)*.07;
  const mobile=matchMedia('(max-width:800px),(max-aspect-ratio:6/5)').matches;
  const returning=journey?.returning;
  const inside=location.hash==='#about';
  const transition=returning ? smooth(.22,.7,t) : 1-smooth(.67,.95,t);
  const outside=journey ? transition : Number(!inside);
  const profileY=mobile ? (document.querySelector('article').offsetTop ||
    document.querySelector('header').offsetHeight+Math.min(335,Math.max(155,h*.27)))*.55+14 : h*.49;
  const profileSize=mobile ? Math.min(w*1.14,530) : w*.74;
  const cx=w*(mobile ? .5 : .76-.26*outside);
  const cy=profileY*(1-outside)+h*.49*outside;
  const width=profileSize*(1-outside)+Math.min(w*1.4,h*1.12)*outside;
  const zoom=returning ? smooth(0,.34,t)*(1-smooth(.44,.98,t))
                       : smooth(.24,.62,t)*(1-smooth(.64,.98,t));
  const angle=-.22+tilt+.055*Math.sin(elapsed*.46)+zoom*(returning?-1:1);
  const plunge=returning ? 1-smooth(.48,1,t) : smooth(.04,.52,t);
  const craft=flight(cx,cy,Math.min(w*.315,width*.34),plunge,angle);
  const visible=outside>.8 && plunge<1;
  const behind=craft.depth<0 && !journey;
  if (visible && behind) ship(craft);
  horizon(cx,cy,width*(1+zoom**4*9),angle);
  if (visible && !behind) ship(craft);
  tunnel(w,h,returning ? t/.84 : (t-.42)/.58,returning);
}
