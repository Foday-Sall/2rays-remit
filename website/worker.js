// The landing page is served by Cloudflare. The web app lives on our own server, at WEB_SERVER.
const WEB_APP = /^\/(?:login|app)(?:\/|$)|^\/(?:legal|welcome)$/;

export default {
  fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    if (!WEB_APP.test(pathname)) return env.ASSETS.fetch(request);
    const passed = new Request(new URL(pathname + search, env.WEB_SERVER), request);
    passed.headers.delete('cookie'); // the web app is plain files and needs none
    return fetch(passed, { redirect: 'manual' });
  },
};
