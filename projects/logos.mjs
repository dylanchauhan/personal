// Original 64-unit line drawings. Only these local paths can enter the SVG.
// Match the subject first, then illustrate a second concept at the lower right.
const motifs = [
  ['satellite', /satellites?|starlink|lunarlink|telemetry/, 'M25 19L45 39 34 50 14 30Z M20 24L15 19M40 44L45 49M4 20L20 4 26 10 10 26ZM38 54L54 38 60 44 44 60ZM35 12Q34 30 52 29ZM44 20L55 9M52 8L56 12'],
  ['rocket', /rockets?|launches|starship|spacecraft|spacex/, 'M15 36Q28 7 58 6Q57 36 28 49ZM18 30L6 32 17 21 25 20M34 46L32 58 43 47 44 39M14 43L5 57 21 50M44 25a5 5 0 1 1 0-10 5 5 0 1 1 0 10'],
  ['astronomy', /stars?|astronomy|planets?|telescope|exoplanets?|galaxies|cosmos/, 'M12 30L48 8 58 25 20 40ZM9 32L4 35 8 42 15 38M42 12L51 28M31 35V58M31 35L15 58M31 35L47 58'],
  ['moon', /moon|lunar/, 'M40 5A27 27 0 1 0 59 41A24 24 0 0 1 40 5ZM48 8V24M40 16H56'],
  ['flight', /aircraft|aviation|airplanes?|flights?|planes?/, 'M27 26L28 11Q32 -3 36 11L37 26 60 40V45L37 38 36 50 44 56V60L32 57 20 60V56L28 50 27 38 4 45V40Z'],
  ['terrain', /terrain|mountains?|elevation|topography|hiking/, 'M3 51L25 12 38 34 46 21 61 51ZM16 28L23 26 28 31 32 24M11 57H53'],
  ['map', /maps?|mapping|routes?|navigation|gps|geospatial/, 'M5 14L23 6 41 14 59 6V50L41 58 23 50 5 58ZM23 6V50M41 14V58M10 39Q16 21 31 31T53 23'],
  ['weather', /weather|rainfall|climate|temperature|meteorology/, 'M17 44A12 12 0 0 1 16 20A18 18 0 0 1 51 26A9 9 0 0 1 51 44ZM22 50L18 58M34 50L30 58M46 50L42 58'],
  ['audio', /audio|songs?|sound|music|speech|voice|podcasts?|transcri\w+/, 'M5 27V37M11 21V43M17 11V53M23 24V40M29 5V59M35 16V48M41 24V40M47 12V52M53 19V45M59 28V36'],
  ['video', /videos?|films?|movies?|animations?|cinema/, 'M4 12H60V52H4ZM4 20H60M4 44H60M25 25L40 32 25 39ZM15 12V20M32 12V20M49 12V20M15 44V52M32 44V52M49 44V52'],
  ['camera', /photos?|images?|camera|photography|computer vision/, 'M4 18H18L22 10H42L46 18H60V54H4ZM45 35A13 13 0 1 1 19 35A13 13 0 1 1 45 35ZM50 24H54'],
  ['database', /databases?|sql|postgres\w*|sqlite|warehouse/, 'M8 14C8 2 56 2 56 14S8 26 8 14V50C8 62 56 62 56 50V14M8 32C8 44 56 44 56 32'],
  ['papers', /papers?|documents?|pdfs?|books?|notes?|publications?|articles?/, 'M12 4H40L53 17V60H12ZM40 4V17H53M20 26H45M20 34H45M20 42H39M20 50H32'],
  ['mail', /emails?|mail|inbox|newsletters?/, 'M4 12H60V52H4ZM4 12L32 35 60 12M4 52L23 28M60 52L41 28'],
  ['chat', /chat\w*|messag\w*|conversations?|assistant/, 'M6 9H58V45H28L13 57V45H6ZM17 22H47M17 32H37'],
  ['market', /stocks?|financial|finance|trading|market\w*|prices?|portfolio|invest\w*|budget\w*/, 'M5 55H59M13 20V46M8 26H18V38H8ZM32 7V36M27 13H37V30H27ZM51 17V49M46 24H56V41H46Z'],
  ['robot', /robots?|robotics|agents?/, 'M8 17H56V52H8ZM32 17V7M28 7H36M18 26H23V33H18ZM41 26H46V33H41ZM22 42H42M3 28V40M61 28V40'],
  ['game', /games?|gaming|gamepad/, 'M21 14H43Q54 14 59 42T41 44H23Q0 70 5 42T21 14ZM14 29H28M21 22V36M43 25H45M49 32H51'],
  ['science', /chemistry|molecules?|scientific|experiments?|laboratory|biology|proteins?/, 'M21 5H43M25 5V25L7 54Q5 59 11 59H53Q59 59 57 54L39 25V5M18 37Q25 33 32 37T46 37M26 46H28M37 51H39'],
  ['lock', /security|secure|passwords?|privacy|encryption|authentication/, 'M10 26H54V58H10ZM18 26V19A14 14 0 0 1 46 19V26M32 43a4 4 0 1 0 0-8 4 4 0 1 0 0 8V50'],
  ['clock', /time|timer|schedule\w*|calendar|reminders?|stopwatch/, 'M59 32A27 27 0 1 1 5 32A27 27 0 1 1 59 32ZM32 13V32L45 40'],
  ['network', /neural|ai|llms?|machine learning|reinforcement learning|language models?|networks?|deep learning/, 'M10 12L32 32 10 52M54 12L32 32 54 52M10 12H54M10 52H54M5 7H15V17H5ZM49 7H59V17H49ZM5 47H15V57H5ZM49 47H59V57H49ZM26 26H38V38H26Z'],
  ['code', /code|developer|programming|cli|compiler|terminal|api|software|debug\w*/, 'M4 9H60V55H4ZM4 19H60M11 14H13M19 14H21M15 28L25 37 15 46M31 46H47'],
  ['cube', /3d|render\w*|simulation\w*|meshes|ray tracing|blender/, 'M32 4L57 18V46L32 60 7 46V18ZM7 18L32 32 57 18M32 32V60']
];

const actions = [
  ['search', /search\w*|queries|query|retriev\w*|find\w*|lookup/, 'M43 24A19 19 0 1 1 5 24A19 19 0 1 1 43 24ZM38 38L59 59'],
  ['track', /track\w*|monitor\w*|detect\w*|locat\w*/, 'M53 32A21 21 0 1 1 11 32A21 21 0 1 1 53 32ZM32 3V19M32 45V61M3 32H19M45 32H61'],
  ['chart', /visuali[sz]\w*|analy[sz]\w*|analytics|charts?|graphs?|dashboard\w*|predict\w*|forecast\w*/, 'M6 7V57H60M13 42L29 26 38 35 58 11M44 11H58V25'],
  ['generate', /generat\w*|creat\w*|synthesi\w*|automat\w*|design\w*/, 'M26 8Q27 33 49 34Q27 35 26 60Q25 35 3 34Q25 33 26 8ZM51 3V21M42 12H60'],
  ['convert', /convert\w*|translat\w*|sync\w*|exchange\w*|swap\w*/, 'M5 19H59L45 5M59 45H5L19 59'],
  ['edit', /edit\w*|writ\w*|annotat\w*|draw\w*/, 'M6 58L10 42 48 4 60 16 22 54ZM40 12L52 24M10 42L22 54'],
  ['train', /train\w*|learn\w*|educat\w*|tutor\w*/, 'M3 22L32 8 61 22 32 36ZM14 28V45Q32 58 50 45V28M60 23V48']
];

function match(group, sources) {
  return group.map(([name, terms, path]) => {
    const pattern = new RegExp('\\b(?:' + terms.source + ')\\b', 'gi');
    const score = sources.reduce((sum, [text, weight]) =>
      sum + Math.min(2, (text.match(pattern) || []).length) * weight, 0);
    return {name, path, score};
  }).filter(item => item.score).sort((a,b) => b.score - a.score);
}

function paint(icon, repo, title, readme) {
  const summary = readme.replace(/```[\s\S]*?```|<[^>]*>|!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ']').split(/^#+\s+(installation|setup|usage|dependencies|license)\b/im)[0];
  const sources = [[repo.description || '', 6], [summary.slice(0,600), 4],
    [summary.slice(600,3500), 1], [title, 2]];
  const subjects = match(motifs, sources);
  const verbs = match(actions, sources);
  const primary = subjects[0] || verbs[0];
  if (!primary) return;
  const detail = subjects.length ? verbs[0] || subjects[1] : verbs[1];
  function draw(item, transform, width) {
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d', item.path);
    path.setAttribute('transform', transform);
    path.setAttribute('stroke-width', width);
    path.setAttribute('data-motif', item.name);
    return path;
  }
  if (detail) {
    // Clear the underlying strokes so the inset reads at phone sizes.
    const inset = document.createElementNS(icon.namespaceURI, 'circle');
    inset.setAttribute('cx', 60);
    inset.setAttribute('cy', 60);
    inset.setAttribute('r', 19);
    inset.setAttribute('fill', '#030303');
    inset.setAttribute('stroke', 'none');
    icon.replaceChildren(draw(primary, 'translate(2 2) scale(1.04)', 1.5),
      inset, draw(detail, 'translate(44 44) scale(.5)', 3.1));
  } else {
    icon.replaceChildren(draw(primary, 'translate(5 5) scale(1.1)', 1.4));
  }
}

export async function illustrate(icon, repo, title) {
  paint(icon, repo, title, '');
  const key = 'logo-v1:' + repo.name + ':' + repo.pushed_at;
  try {
    const cached = sessionStorage.getItem(key);
    if (cached !== null) return paint(icon, repo, title, cached);
  } catch { /* Storage can be disabled. */ }
  const response = await fetch('https://api.github.com/repos/dylanchauhan/' +
    encodeURIComponent(repo.name) + '/readme', {
      credentials:'omit', headers:{Accept:'application/vnd.github.raw+json'}
    });
  if (!response.ok) return;
  const text = (await response.text()).slice(0,12000);
  paint(icon, repo, title, text);
  try { sessionStorage.setItem(key, text); } catch { /* Optional cache. */ }
}
