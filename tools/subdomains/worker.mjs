const domain = 'dylanchauhan.com';
const htmlCache = 'public, max-age=120, s-maxage=45, no-transform';
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const section = url.hostname.split('.')[0];
    // Only one DNS-safe folder name. Never proxy the apex or internal directories.
    if (url.hostname !== section + '.' + domain ||
        !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(section) ||
        ['www','tools','work','outputs'].includes(section) ||
        /%(?:2f|5c|25)/i.test(url.pathname)) {
      return new Response('Unknown page', {status:404});
    }
    if (!['GET','HEAD'].includes(request.method)) {
      return new Response(null, {status: 405, headers: {Allow:'GET, HEAD'}});
    }
    if (url.protocol === 'http:') return Response.redirect('https://' + url.hostname + url.pathname + url.search, 308);
    // Bio and the entrance use the same JS, fonts and large textures at the root.
    const shared = section === 'bio' && /^\/[\w.-]+\.(js|css|webp|jpg|png|svg|ttf|md|txt)$/.test(url.pathname);
    const target = new URL('https://' + domain);
    target.pathname = (shared ? '' : '/' + section) + url.pathname;
    target.search = url.search;
    // Only folders containing a public index.html are subpages.
    if (!shared && url.pathname !== '/' && url.pathname !== '/index.html') {
      const index = await fetch('https://' + domain + '/' + section + '/index.html', {
        method:'HEAD', redirect:'manual'
      });
      if (!index.ok) return new Response('Unknown page', {status:404});
    }
    // Cache only canonical public portfolio documents. Preview URLs, assets,
    // ranges and future folders keep their existing origin behavior.
    const portfolio = ['bio','projects','writings','experiences'].includes(section)
      && url.pathname === '/' && !url.search && !request.headers.has('Range');
    const cacheable = portfolio && !shared && section !== 'bio' && request.method === 'GET';
    if (cacheable) {
      const hit = await caches.default.match(request);
      if (hit) {
        // Cloudflare may apply the zone browser TTL when reading from cache.
        const cached = new Response(hit.body, hit);
        cached.headers.set('Cache-Control',htmlCache);
        return cached;
      }
    }
    const headers = new Headers();
    for (const name of ['If-None-Match','If-Modified-Since','Range']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
    const upstream = await fetch(target, {headers, method:request.method, redirect:'manual'});
    const response = new Response(upstream.body, upstream);
    if (upstream.status === 404) response.headers.set('Cache-Control','no-store');
    response.headers.set('X-Portfolio-Source', 'personal/' + section);
    // Keep HTML, including the contact link, identical to the Pages source.
    if (upstream.ok && upstream.headers.get('Content-Type')?.includes('text/html')) {
      response.headers.set('Cache-Control', 'public, max-age=60, no-transform');
    }
    if (portfolio && upstream.status === 200 &&
        upstream.headers.get('Content-Type')?.includes('text/html') &&
        !upstream.headers.has('Set-Cookie')) {
      // Start the portfolio response's own lifetime, independent of Pages' asset TTL.
      response.headers.delete('Age');
      response.headers.delete('Expires');
      response.headers.set('Cache-Control',htmlCache);
      if (cacheable) ctx.waitUntil(caches.default.put(request, response.clone()));
    }
    return response;
  }
};
