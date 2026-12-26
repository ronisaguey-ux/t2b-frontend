// Demo-only fetch shim: every /api/* call returns simulated data.
// No backend, no cookies, no network requests leave the page.
(function () {
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const json = (data, status) =>
    new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' }
    });

  const ROUTES = [
    { method: 'POST', re: /^\/api\/leads\/intake\/?$/, status: 201, data: { ok: true, id: 'L-DEMO', message: 'Request received' } },
    { method: 'POST', re: /^\/api\/contact\/?$/, data: { ok: true, success: true, message: 'Message received' } },
    { method: 'POST', re: /^\/api\/auth\/(login|register)\/?$/, data: { success: true, user: { email: 'demo@t2b.example', name: 'Demo Contractor' } } },
    { method: 'POST', re: /^\/api\/billing\/checkout\/?$/, data: { ok: false, error: 'Demo mode — payments are disabled in this preview.' } },
    { method: 'POST', re: /^\/api\/leads\/[^/]+\/unlock\/?$/, data: { ok: true, unlocked: true } },
    { method: 'POST', re: /^\/api\/leads\/[^/]+\/dispute\/?$/, data: { ok: true, disputed: true } },
    { method: 'GET', re: /^\/api\/.*$/, data: { ok: true } }
  ];

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = ((init && init.method) || 'GET').toUpperCase();
    let path = url;
    try { path = new URL(url, window.location.href).pathname; } catch (_) {}
    if (!path.startsWith('/api/')) return realFetch ? realFetch(input, init) : Promise.reject(new Error('no fetch'));
    await wait(250 + Math.random() * 350);
    const route = ROUTES.find((r) => r.method === method && r.re.test(path));
    if (route) return json(route.data, route.status || 200);
    return json({ ok: true });
  };
})();
