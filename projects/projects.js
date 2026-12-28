'use strict';

const owner = 'dylanchauhan';
const featured = ['starship', 'articulate', 'oahu'];
const known = [...featured, 'animator', 'demulaswap', 'personal'];
const listing = document.getElementById('projects');

// Immediate first paint and fallback for offline or rate-limited GitHub requests.
const initial = [
  ['starship', "SpaceX's Starship Flight 15 rendered in 4k with Blender Cycles and custom ray-tracing engine using Metal/C++.", 'https://dylanchauhan.github.io/starship/'],
  ['articulate', 'Speak like the people who inspire you. Powered by Python, ElevenLabs Scribe v3, and Databricks Streamlit.'],
  ['oahu', "A 57-second 3D flight through O'ahu, Waikīkī, and North Shore; built with GPT-6.3 Astra."],
  ['animator', 'Animator Project for CS 61A at Berkeley. Voted Outstanding Extension by classmates.', 'https://dylanchauhan.github.io/animator/'],
  ['DemulaSwap', 'Personal decentralized exchange.'],
  ['personal', 'Interstellar-inspired personal site', 'dylanchauhan.com']
].map(([name,description,homepage]) => ({name,description,homepage}));

function website(repo) {
  const raw = repo.homepage?.trim() || (repo.has_pages ? 'https://' + owner + '.github.io/' + repo.name + '/' : '');
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z]+:/i.test(raw) ? raw : 'https://' + raw);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Individual malformed URLs should not hide the project. */ }
  return null;
}

function row(repo) {
  const id = repo.name.toLowerCase();
  const title = known.includes(id) ? repo.name[0].toUpperCase() + repo.name.slice(1) : repo.name;
  const li = document.createElement('li');
  const project = document.createElement('a');
  project.className = 'project';
  project.href = 'https://github.com/' + owner + '/' + encodeURIComponent(repo.name);
  project.setAttribute('aria-label', title + ' on GitHub');
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 80 80');
  icon.setAttribute('aria-hidden','true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#' + (known.includes(id) ? id : 'repo'));
  icon.append(use);
  const copy = document.createElement('div');
  const name = document.createElement('h2');
  name.textContent = title;
  const arrow = document.createElement('span');
  arrow.textContent = '↗';
  arrow.setAttribute('aria-hidden','true');
  name.append(arrow);
  const desc = document.createElement('p');
  desc.textContent = repo.description?.trim() || (repo.language ? repo.language + ' project' : 'Public GitHub repository');
  copy.append(name, desc);
  project.append(icon, copy);
  li.append(project);
  const homepage = website(repo);
  if (homepage) {
    const visit = document.createElement('a');
    visit.className = 'visit';
    visit.href = homepage;
    visit.textContent = 'Visit site';
    visit.setAttribute('aria-label','Visit site for ' + title);
    visit.append(arrow.cloneNode(true));
    li.append(visit);
  }
  return li;
}

function render(repos) {
  const rank = name => featured.includes(name.toLowerCase()) ? featured.indexOf(name.toLowerCase()) : featured.length;
  repos.sort((a,b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  const rows = repos.map(row);
  if (rows.length === listing.children.length && rows.every((node,i) => node.isEqualNode(listing.children[i]))) return;
  listing.replaceChildren(...rows);
}

async function sync() {
  const projects = [];
  for (let page = 1; ; page++) {
    const response = await fetch('https://api.github.com/users/' + owner + '/repos?type=owner&per_page=100&page=' + page, {credentials:'omit'});
    if (!response.ok) return;
    const data = await response.json();
    if (!Array.isArray(data)) return;
    for (const repo of data) {
      if (repo.private === false && repo.owner?.login === owner && ![owner, 'projects-site', 'experiences-site', 'writings-site', 'bio-site'].includes(repo.name)) projects.push(repo);
    }
    if (data.length < 100) break;
  }
  render(projects);
}

render(initial);
sync().catch(() => {}); // Keep the built-in list when GitHub is unreachable.

// Static, high-DPI star field with a warm atmospheric rim at the top of the page.
const sky = document.getElementById('sky');
function drawSky() {
  const w = sky.clientWidth, h = sky.clientHeight, scale = Math.min(devicePixelRatio, 3);
  if (w < 64 || !h) return; // Skip collapsed canvases during navigation.
  sky.width = w * scale;
  sky.height = h * scale;
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale,scale);
  let seed = 42;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<w*h/390; i++) {
    const x=random()*w, y=random()*h;
    ctx.fillStyle='rgba(255,246,228,'+(.15+.82*random())*(1-y/h)+')';
    ctx.beginPath();
    ctx.arc(x,y,.24+.82*random()**4,0,2*Math.PI);
    ctx.fill();
  }
  const radius=w*.72, x=w*1.15, y=h*.35+radius;
  const limb=ctx.createRadialGradient(x,y,0,x,y,radius+90);
  for (const [dist,color] of [[-radius,'#030303'],[-45,'#030303'],[-7,'#271a1088'],[-1,'#e3a36a'],[0,'#fff0cb'],[2,'#d1854faa'],[7,'#d1854f52'],[28,'#ffb35c1a'],[90,'#eb7e2300']]) {
    limb.addColorStop((radius+dist)/(radius+90),color);
  }
  ctx.fillStyle=limb;
  ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='destination-in';
  const fade=ctx.createLinearGradient(0,0,0,h);
  fade.addColorStop(.32,'black');
  fade.addColorStop(.78,'transparent');
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,w,h);
}
drawSky();
window.addEventListener('resize',drawSky);
