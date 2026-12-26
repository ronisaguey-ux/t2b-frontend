/**
 * T2B Engine Shared API Layer
 * Modes: ?mock=1 (default), real (/api/...), fallback-to-mock
 */

const API_CONFIG = {
  mock: true, // static demo: always simulated data
  latency: [300, 900]
};

function showMockBanner({ type, path, error }) {
  return; // demo build: no backend mode banner
  return; // demo build: no backend mode banner
  if (typeof document === 'undefined') return;

  const render = () => {
    if (!document.body) return;
    let banner = document.getElementById('t2b-mock-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 't2b-mock-banner';
      banner.setAttribute('role', 'alert');
      banner.setAttribute('aria-live', 'assertive');
      banner.style.position = 'fixed';
      banner.style.top = '0';
      banner.style.left = '0';
      banner.style.right = '0';
      banner.style.zIndex = '99999';
      banner.style.display = 'flex';
      banner.style.alignItems = 'center';
      banner.style.justifyContent = 'space-between';
      banner.style.padding = '10px 18px';
      banner.style.fontSize = '12px';
      banner.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      banner.style.fontWeight = '600';
      banner.style.letterSpacing = '0.025em';
      banner.style.lineHeight = '1.4';
      banner.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.4)';
      banner.style.transition = 'all 0.2s ease-in-out';

      const contentWrap = document.createElement('div');
      contentWrap.className = 't2b-banner-content';
      contentWrap.style.display = 'flex';
      contentWrap.style.alignItems = 'center';
      contentWrap.style.gap = '10px';
      contentWrap.style.flexWrap = 'wrap';

      const badge = document.createElement('span');
      badge.className = 't2b-banner-badge';
      badge.style.padding = '2px 8px';
      badge.style.borderRadius = '4px';
      badge.style.fontSize = '11px';
      badge.style.fontWeight = '700';
      badge.style.textTransform = 'uppercase';

      const textSpan = document.createElement('span');
      textSpan.className = 't2b-banner-text';

      contentWrap.appendChild(badge);
      contentWrap.appendChild(textSpan);
      banner.appendChild(contentWrap);

      const closeBtn = document.createElement('button');
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Dismiss banner');
      closeBtn.style.background = 'transparent';
      closeBtn.style.border = 'none';
      closeBtn.style.color = 'currentColor';
      closeBtn.style.fontSize = '16px';
      closeBtn.style.fontWeight = 'bold';
      closeBtn.style.cursor = 'pointer';
      closeBtn.style.padding = '2px 6px';
      closeBtn.style.marginLeft = '12px';
      closeBtn.style.lineHeight = '1';
      closeBtn.addEventListener('click', () => {
        banner.remove();
      });
      banner.appendChild(closeBtn);

      document.body.prepend(banner);
    }

    const badge = banner.querySelector('.t2b-banner-badge');
    const textSpan = banner.querySelector('.t2b-banner-text');

    if (type === 'fallback') {
      // Critical Red styling for unexpected backend failure
      banner.style.background = '#7f1d1d';
      banner.style.color = '#fecaca';
      banner.style.borderBottom = '2px solid #ef4444';
      if (badge) {
        badge.textContent = 'BACKEND ERROR (MOCK FALLBACK)';
        badge.style.background = '#ef4444';
        badge.style.color = '#ffffff';
      }
      const errMsg = error ? (error.message || String(error)) : 'Request failed';
      if (textSpan) {
        textSpan.textContent = `API request to "${path}" failed (${errMsg}) — serving fallback demo data. Live database unavailable.`;
      }
      banner.dataset.type = 'fallback';
    } else if (banner.dataset.type !== 'fallback') {
      // Amber styling for explicit ?mock=1 mode
      banner.style.background = '#78350f';
      banner.style.color = '#fde68a';
      banner.style.borderBottom = '2px solid #f59e0b';
      if (badge) {
        badge.textContent = 'DEMO MODE';
        badge.style.background = '#f59e0b';
        badge.style.color = '#000000';
      }
      if (textSpan) {
        textSpan.textContent = `Showing simulated mock data (?mock=1 active). Live backend requests are bypassed.`;
      }
      banner.dataset.type = 'explicit';
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render, { once: true });
  } else {
    render();
  }
}

async function api(path, options = {}) {
  const isMock = API_CONFIG.mock;
  
  if (!isMock) {
    let response;
    try {
      response = await fetch(path, {
        ...options,
        credentials: 'same-origin'
      });
    } catch (err) {
      // CONV-01: a GENUINE transport failure (network down, aborted, CORS) is the
      // only case where mock fallback is acceptable. An HTTP error is NOT a
      // transport failure — it is a real answer, handled below.
      console.warn(`API: transport failure for ${path}`, err);
      showMockBanner({ type: 'fallback', path, error: err });
      // fall through to the mock section (response stays undefined)
    }
    if (response) {
      // CONV-01: a 4xx/5xx is a REAL answer — wrong password, expired session,
      // validation error. Re-throw it so the caller shows the server's actual
      // error instead of demo data pretending everything worked.
      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try {
          const body = await response.json();
          if (body && typeof body.error === 'string' && body.error) detail = body.error;
          else if (body && typeof body.message === 'string' && body.message) detail = body.message;
        } catch { /* non-JSON error body */ }
        throw new Error(detail);
      }
      return await response.json();
    }
  } else {
    showMockBanner({ type: 'explicit', path });
  }

  // Mock Latency
  const delay = Math.floor(Math.random() * (API_CONFIG.latency[1] - API_CONFIG.latency[0])) + API_CONFIG.latency[0];
  await new Promise(r => setTimeout(r, delay));

  const MOCK_DATA = {
    '/api/config': {
      plans: [
        { id: 'starter', name: 'Starter', price: 5, credits: 3, per_lead: 1.67 },
        { id: 'growth', name: 'Growth', price: 15, credits: 10, per_lead: 1.50, popular: true },
        { id: 'pro', name: 'Pro', price: 30, credits: 25, per_lead: 1.20 }
      ],
      trial: { days: 7, credits: 3, card_required: false },
      variant: 'A'
    },
    '/api/billing': {
      in_trial: true,
      days_left: 4,
      credits_left: 3,
      plan: null,
      transactions: [
        { date: '2026-08-28', event: 'Trial started', delta: 3, usd: 0 }
      ]
    },
    '/api/metrics': {
      leads_in: { val: 41, delta: 12 },
      unlocked: { val: 8, delta: 5.4 },
      reply_p50: 272, // 4:32
      cost_per_unlock: 1.02,
      credits: 3,
      funnel: [
        { label: 'Sourcing', n: 100, pct: 100 },
        { label: 'Outreach', n: 92, pct: 92 },
        { label: 'First reply', n: 74, pct: 80 },
        { label: 'Qualified', n: 62, pct: 83 },
        { label: 'TG upgrade', n: 45, pct: 72 },
        { label: 'Buy intent', n: 21, pct: 46 },
        { label: 'Payment', n: 12, pct: 57 },
        { label: 'Unlocked', n: 8, pct: 66 }
      ]
    },
    '/api/leads': [
      { id: 'L-1042', score: 92, band: 'hot', status: 'new', unread: true, recency_min: 10, facts: '2,400 sq ft roof · leak now', facts_chips: [{label: '2,400 sq ft', conf: 92}, {label: 'leak now', conf: 98}] },
      { id: 'L-1041', score: 65, band: 'warm', status: 'new', unread: false, recency_min: 120, facts: 'Roof replacement · 5000 sq ft', facts_chips: [{label: 'Roof replacement', conf: 95}] },
      { id: 'L-1040', score: 32, band: 'nurture', status: 'new', unread: false, recency_min: 1440, facts: 'Just curious about pricing' },
      { id: 'L-1039', score: 88, band: 'hot', status: 'unlocked', unread: false, recency_min: 2880, facts: 'Storm damage · North Austin' },
      { id: 'L-1038', score: 71, band: 'hot', status: 'disputed', unread: false, recency_min: 4320, facts: 'Old shingles · leaking' },
      { id: 'L-1037', score: 45, band: 'warm', status: 'new', needs_review: true, facts: 'Needs human review' }
    ],
    '/api/leads/L-1042': {
        thread: [
            { dir: 'in', body: 'hi my roof is leaking in the back corner', ms: 0 },
            { dir: 'out', body: 'Got it — sorry about the leak. Quick question while I check your area: about how big is the roof (sq ft) and how old is it?', ms: 3000, tier: 'deepseek-flash', conf: 0.92 },
            { dir: 'in', body: 'around 2400 sq ft, built 2014 maybe', ms: 120000 },
            { dir: 'out', body: '2,400 sq ft, ~12 years old, active leak. A licensed roofer can confirm a window this week.', ms: 4000, tier: 'deepseek-flash', conf: 0.95 }
        ],
        score_json: {
            factors: [
                { signal: 'Project size', points: 15, max: 20, evidence: 'around 2400' },
                { signal: 'Urgency', points: 15, max: 15, evidence: 'leaking in the back corner' }
            ],
            computed: 92
        },
        slots: {
            sqft: { value: '2400', conf: 92 },
            roof_age: { value: '12', conf: 85 },
            leak_now: { value: 'true', conf: 98 }
        },
        contact: { locked: true, phone: '+1 ••• ••• ••••', address: '•••• •••••• •••, Austin TX' }
    },
    '/api/steps': [
        { id: 'account', done: true },
        { id: 'verified', done: true },
        { id: 'credits', done: true },
        { id: 'unlock', done: false },
        { id: 'text', done: false },
        { id: 'hot', done: false }
    ],
    '/api/experiments': { key: 'pricing-v2', variant: 'A', enrolled: true }
  };

  // CONV-01: an unmapped path is NOT "ok". Returning {ok:true} for a path the
  // backend does not know fabricates success — the caller must see an error.
  const EXTRA = {
    '/api/auth/login': { success: true, user: { email: 'demo@t2b.example', name: 'Demo Contractor' } },
    '/api/auth/register': { success: true, user: { email: 'demo@t2b.example', name: 'Demo Contractor' } },
    '/api/billing/checkout': { ok: false, error: 'Demo mode — payments are disabled in this preview.' },
    '/api/contact': { ok: true, success: true },
    '/api/leads/intake': { ok: true, id: 'L-DEMO' }
  };
  if (path in EXTRA) { await new Promise(r => setTimeout(r, 250)); return EXTRA[path]; }
  const unlockMatch = /^\/api\/leads\/([^/]+)\/unlock$/.exec(path);
  if (unlockMatch) { await new Promise(r => setTimeout(r, 250)); return { ok: true, id: unlockMatch[1], unlocked: true }; }
  if (!(path in MOCK_DATA)) throw new Error('No mock data for ' + path);
  return MOCK_DATA[path];
}

api.applyExperiment = (key, el) => {
  const variant = new URLSearchParams(window.location.search).get('variant') || 'A';
  if (el) el.setAttribute('data-variant', variant);
  return variant;
};

export default api;