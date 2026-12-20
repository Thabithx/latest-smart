// The website itself is static files (dist/). This Worker only adds a schedule:
// every 10 minutes it calls the store server, so Render's free plan never puts it
// to sleep. A sleeping server takes ~20 seconds to wake up, and anything sent in
// that time (shopper requests, Meta server events) is slow or lost.
const SERVER_HEALTH_URL = 'https://latest-smart.onrender.com/api/health';

export default {
   fetch(request, env) {
      return env.ASSETS.fetch(request);
   },

   scheduled(_event, _env, ctx) {
      ctx.waitUntil(
         fetch(SERVER_HEALTH_URL, { headers: { 'User-Agent': 'latest-smart-keep-warm' } }).catch(() => {})
      );
   }
};
