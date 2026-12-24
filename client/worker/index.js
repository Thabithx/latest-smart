// The website itself is static files (dist/), served before this Worker runs. The Worker
// answers what is left: page addresses get the app (index.html), missing files get a 404.
// Missing scripts must never get index.html: while an update spreads, browsers would keep
// that page as the script for a year and the store would not open for them.
//
// It also runs a schedule: every 10 minutes it calls the store server, so Render's free plan never puts it
// to sleep. A sleeping server takes ~20 seconds to wake up, and anything sent in
// that time (shopper requests, Meta server events) is slow or lost.
const SERVER_HEALTH_URL = 'https://latest-smart.onrender.com/api/health';

const FILE_PATH = /^\/(assets|images|videos|icons)\/|\.(js|css|map|webp|png|jpe?g|svg|ico|woff2?|mp4|json|txt|xml)$/i;

export default {
   fetch(request, env) {
      const url = new URL(request.url);
      if (FILE_PATH.test(url.pathname)) {
         return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' } });
      }
      return env.ASSETS.fetch(new Request(new URL('/', url), request));
   },

   scheduled(_event, _env, ctx) {
      ctx.waitUntil(
         fetch(SERVER_HEALTH_URL, { headers: { 'User-Agent': 'latest-smart-keep-warm' } }).catch(() => {})
      );
   }
};
