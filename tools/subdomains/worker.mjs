// Each listed hostname reads its folder from the single public Pages origin.
export const sections = ['bio', 'projects', 'writings', 'experiences'];
const domain = 'dylanchauhan.com';
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const section = sections.find(name => url.hostname === name + '.' + domain);
    if (!section) return new Response('Unknown host', {status: 404});
    if (!['GET','HEAD'].includes(request.method)) {
      return new Response(null, {status: 405, headers: {Allow:'GET, HEAD'}});
    }
    if (url.protocol === 'http:') return Response.redirect('https://' + url.hostname + url.pathname + url.search, 308);
    // Bio and the entrance use the same JS, fonts and large textures at the root.
    const shared = section === 'bio' && /^\/[\w.-]+\.(js|css|webp|jpg|png|svg|ttf|md|txt)$/.test(url.pathname);
    const target = new URL('https://' + domain);
    target.pathname = (shared ? '' : '/' + section) + url.pathname;
    target.search = url.search;
    const headers = new Headers();
    for (const name of ['If-None-Match','If-Modified-Since','Range']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
    const upstream = await fetch(target, {headers, method:request.method, redirect:'manual'});
    const response = new Response(upstream.body, upstream);
    response.headers.set('X-Portfolio-Source', 'personal/' + section);
    // Keep HTML, including the contact link, identical to the Pages source.
    if (upstream.headers.get('Content-Type')?.includes('text/html')) {
      response.headers.set('Cache-Control', 'public, max-age=60, no-transform');
    }
    return response;
  }
};
