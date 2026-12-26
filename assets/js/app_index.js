import api from '../api.js';
import { wireToolbar, wireSettings, wireSignOut } from './portal_panels.js';

// Tab Navigation Logic
const tabs = document.querySelectorAll('.tab-btn');
const contents = document.querySelectorAll('.tab-content');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => {
            t.classList.remove('text-secondary', 'border-b-2', 'border-secondary');
            t.classList.add('text-on-surface-variant');
        });
        tab.classList.add('text-secondary', 'border-b-2', 'border-secondary');
        tab.classList.remove('text-on-surface-variant');

        contents.forEach(c => c.classList.remove('active'));
        const target = document.getElementById(tab.dataset.target);
        if (target) target.classList.add('active');
    });
});

const state = {
    leads: [],
    credits: null,
    band: 'all',
    query: '',
    sort: 'recent',
};

function setCredits(n) {
    state.credits = Math.max(0, Number(n) || 0);
    const navEl = document.getElementById('nav-credits');
    if (navEl) navEl.textContent = `${state.credits} ${state.credits === 1 ? 'credit' : 'credits'}`;
    const creditsEl = document.getElementById('credits-val');
    if (creditsEl) creditsEl.textContent = String(state.credits);
    const bannerText = document.getElementById('trial-banner-text');
    if (bannerText) {
        bannerText.textContent = state.credits > 0
            ? `You have ${state.credits} ${state.credits === 1 ? 'credit' : 'credits'} remaining in your trial. Upgrade to keep unlocking leads.`
            : 'You are out of trial credits. Upgrade to keep unlocking leads.';
    }
}

function setStepDone(id, done) {
    const chip = document.querySelector(`[data-step="${id}"]`);
    if (!chip) return;
    const num = chip.querySelector('.step-num');
    const label = chip.querySelector('.step-label');
    if (done) {
        if (num) num.className = 'step-num text-[10px] px-1.5 py-0.5 rounded bg-secondary text-on-secondary font-bold';
        if (label) label.className = 'step-label text-[11px] text-on-surface font-label-mono uppercase';
    } else {
        if (num) num.className = 'step-num text-[10px] px-1.5 py-0.5 rounded bg-outline-variant text-on-surface-variant font-bold';
        if (label) label.className = 'step-label text-[11px] text-on-surface-variant font-label-mono uppercase';
    }
}

function renderSteps(steps) {
    if (!Array.isArray(steps)) return;
    steps.forEach(step => setStepDone(step.id, Boolean(step.done)));
}

function leadMatches(lead) {
    if (state.band === 'hot' && lead.band !== 'hot') return false;
    if (state.band === 'warm' && lead.band !== 'warm') return false;
    if (state.band === 'nurture' && lead.band !== 'nurture') return false;
    if (state.band === 'review' && !lead.needs_review) return false;
    if (state.query) {
        const chips = (lead.facts_chips || []).map(c => c.label).join(' ');
        const hay = `${lead.id} ${lead.facts || ''} ${chips}`.toLowerCase();
        if (!hay.includes(state.query)) return false;
    }
    return true;
}

function sortLeads(list) {
    const copy = list.slice();
    if (state.sort === 'score') copy.sort((a, b) => (b.score || 0) - (a.score || 0));
    else if (state.sort === 'review') copy.sort((a, b) => Number(Boolean(b.needs_review)) - Number(Boolean(a.needs_review)));
    else copy.sort((a, b) => (a.recency_min ?? Infinity) - (b.recency_min ?? Infinity));
    return copy;
}

function createSvgIcon(type) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'w-4 h-4 inline-block');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    if (type === 'arrow_right') {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', 'm9 18 6-6-6-6');
        svg.appendChild(p);
    } else if (type === 'person') {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2');
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', '12');
        c.setAttribute('cy', '7');
        c.setAttribute('r', '4');
        svg.appendChild(p);
        svg.appendChild(c);
    }
    return svg;
}

function buildLeadCard(lead) {
    const card = document.createElement('div');
    card.className = 'bg-surface-low rounded-xl flex flex-col relative group cursor-pointer hover:-translate-y-1 transition-transform duration-300 shadow-md';

    if (lead.band === 'hot') {
        const accent = document.createElement('div');
        accent.className = 'absolute top-0 left-0 bottom-0 w-[3px] bg-secondary rounded-l-xl';
        card.appendChild(accent);
    }

    const body = document.createElement('div');
    body.className = 'p-unit-md flex flex-col gap-unit-md';

    const topRow = document.createElement('div');
    topRow.className = 'flex items-start justify-between';

    const idCol = document.createElement('div');
    idCol.className = 'flex flex-col gap-1';

    const idWrap = document.createElement('div');
    idWrap.className = 'flex items-center gap-2';

    const idSpan = document.createElement('span');
    idSpan.className = 'font-headline-h3 text-on-surface';
    idSpan.textContent = lead.id;
    idWrap.appendChild(idSpan);

    if (lead.band === 'hot') {
        const hotBadge = document.createElement('span');
        hotBadge.className = 'px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[10px] font-bold uppercase tracking-wider';
        hotBadge.textContent = 'HOT';
        idWrap.appendChild(hotBadge);
    }
    idCol.appendChild(idWrap);

    const recency = document.createElement('span');
    recency.className = 'text-caption text-on-surface-variant font-label-mono';
    recency.textContent = lead.recency_min != null ? `${lead.recency_min} mins ago` : 'just now';
    idCol.appendChild(recency);

    const scoreCol = document.createElement('div');
    scoreCol.className = 'flex items-center gap-1';
    const scoreSpan = document.createElement('span');
    scoreSpan.className = `text-caption font-bold ${lead.band === 'hot' ? 'text-secondary' : 'text-on-surface'}`;
    scoreSpan.textContent = String(lead.score || 0);
    scoreCol.appendChild(scoreSpan);

    topRow.appendChild(idCol);
    topRow.appendChild(scoreCol);
    body.appendChild(topRow);

    if (Array.isArray(lead.facts_chips) && lead.facts_chips.length > 0) {
        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'flex flex-wrap gap-unit-xs';
        lead.facts_chips.forEach(chip => {
            const chipSpan = document.createElement('span');
            chipSpan.className = 'px-2 py-1 rounded bg-surface-mid text-on-surface text-caption font-label-mono';
            chipSpan.textContent = chip.label;
            chipsWrap.appendChild(chipSpan);
        });
        body.appendChild(chipsWrap);
    }

    const factsP = document.createElement('p');
    factsP.className = 'text-body-sm text-on-surface-variant line-clamp-2';
    factsP.textContent = `"${lead.facts || ''}"`;
    body.appendChild(factsP);
    card.appendChild(body);

    const footer = document.createElement('div');
    footer.className = 'border-t border-outline-variant/50 p-unit-md flex items-center justify-between bg-surface-lowest/50 rounded-b-xl';

    const clientInfo = document.createElement('div');
    clientInfo.className = 'flex items-center gap-2';
    const avatarIcon = document.createElement('div');
    avatarIcon.className = 'w-6 h-6 rounded-full bg-surface-highest flex items-center justify-center text-on-surface-variant';
    avatarIcon.appendChild(createSvgIcon('person'));
    const clientBlur = document.createElement('span');
    clientBlur.className = 'text-caption text-on-surface-variant blur-[4px] select-none';
    clientBlur.textContent = 'Client';

    clientInfo.appendChild(avatarIcon);
    clientInfo.appendChild(clientBlur);
    footer.appendChild(clientInfo);

    if (lead.status === 'unlocked') {
        const unlockedSpan = document.createElement('span');
        unlockedSpan.className = 'text-secondary font-bold text-caption';
        unlockedSpan.textContent = 'Unlocked ✓';
        footer.appendChild(unlockedSpan);
    } else {
        const unlockBtn = document.createElement('button');
        unlockBtn.dataset.unlock = lead.id;
        if (state.credits !== null && state.credits <= 0) {
            unlockBtn.className = 'bg-surface-high text-on-surface-variant px-unit-md py-1.5 rounded font-bold text-caption';
            unlockBtn.textContent = 'No credits';
            unlockBtn.disabled = true;
        } else {
            unlockBtn.className = 'bg-primary hover:bg-primary-fixed transition-colors text-on-primary px-unit-md py-1.5 rounded font-bold text-caption flex items-center gap-1 group-hover:shadow-[0_0_15px_rgba(209,229,244,0.3)]';
            unlockBtn.appendChild(document.createTextNode('Unlock '));
            unlockBtn.appendChild(createSvgIcon('arrow_right'));
            unlockBtn.appendChild(document.createTextNode(' 1 credit'));
            unlockBtn.addEventListener('click', () => {
                unlockBtn.disabled = true;
                unlockBtn.textContent = 'Checking…';
                api('/api/leads/' + lead.id + '/unlock', { method: 'POST' })
                    .then(() => {
                        lead.status = 'unlocked';
                        setCredits((state.credits ?? 1) - 1);
                        setStepDone('unlock', true);
                        renderLeads();
                    })
                    .catch(() => {
                        unlockBtn.disabled = false;
                        unlockBtn.textContent = 'Unlock 1 credit';
                    });
            });
        }
        footer.appendChild(unlockBtn);
    }

    card.appendChild(footer);
    return card;
}

function renderLeads() {
    const leadsContainer = document.getElementById('leads-container');
    if (!leadsContainer) return;
    while (leadsContainer.firstChild) leadsContainer.removeChild(leadsContainer.firstChild);

    const visible = sortLeads(state.leads.filter(leadMatches));
    if (visible.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'text-body-sm text-on-surface-variant col-span-full';
        empty.textContent = 'No leads match this filter.';
        leadsContainer.appendChild(empty);
        return;
    }
    visible.forEach(lead => leadsContainer.appendChild(buildLeadCard(lead)));
}

// Data Binding via DOM methods (ZERO innerHTML)
async function loadData() {
    try {
        const [metrics, leads, billing, steps, exp] = await Promise.all([
            api('/api/metrics'),
            api('/api/leads'),
            api('/api/billing'),
            api('/api/steps'),
            api('/api/experiments')
        ]);

        if (exp && exp.variant) {
            api.applyExperiment(exp.key, document.documentElement);
        }

        if (Array.isArray(steps)) renderSteps(steps);

        if (metrics) {
            const leadsInEl = document.querySelector('[data-metric="leads_in"]');
            if (leadsInEl && metrics.leads_in) leadsInEl.textContent = String(metrics.leads_in.val);
            const leadsInDeltaEl = document.getElementById('leads-in-delta');
            if (leadsInDeltaEl && metrics.leads_in) leadsInDeltaEl.textContent = String(metrics.leads_in.delta);

            const unlockedEl = document.querySelector('[data-metric="unlocked"]');
            if (unlockedEl && metrics.unlocked) unlockedEl.textContent = String(metrics.unlocked.val);
            const unlockedDeltaEl = document.getElementById('unlocked-delta');
            if (unlockedDeltaEl && metrics.unlocked) unlockedDeltaEl.textContent = String(metrics.unlocked.delta);

            if (typeof metrics.credits === 'number') setCredits(metrics.credits);

            const funnelContainer = document.getElementById('funnel-container');
            if (funnelContainer && Array.isArray(metrics.funnel)) {
                while (funnelContainer.firstChild) funnelContainer.removeChild(funnelContainer.firstChild);

                metrics.funnel.forEach(f => {
                    const row = document.createElement('div');
                    row.className = 'flex items-center gap-unit-md w-full';

                    const label = document.createElement('div');
                    label.className = 'w-24 text-right font-label-mono text-caption text-on-surface-variant shrink-0';
                    label.textContent = f.label;

                    const barWrap = document.createElement('div');
                    barWrap.className = 'flex-grow h-8 bg-surface-highest relative overflow-hidden rounded';

                    const barFill = document.createElement('div');
                    barFill.className = 'absolute top-0 left-0 h-full bg-secondary';
                    barFill.style.width = `${f.pct}%`;
                    barFill.style.opacity = '0.8';

                    barWrap.appendChild(barFill);

                    const count = document.createElement('div');
                    count.className = 'w-16 text-right font-label-mono text-body-sm text-on-surface shrink-0';
                    count.textContent = String(f.n);

                    row.appendChild(label);
                    row.appendChild(barWrap);
                    row.appendChild(count);
                    funnelContainer.appendChild(row);
                });
            }
        }

        if (billing) {
            const creditsEl = document.getElementById('credits-val');
            if (creditsEl && state.credits === null && typeof billing.credits_left === 'number') setCredits(billing.credits_left);
        }

        state.leads = Array.isArray(leads) ? leads : [];
        renderLeads();
    } catch (err) {
        console.warn('Dashboard data load warning:', err);
    }
}


// ── Upgrade / checkout ───────────────────────────────────────────────────────
// The UPGRADE NOW control used to be inert: no handler, and no endpoint for it to
// call. POST /api/billing/checkout now exists, so wire the two together and let
// the button report what actually happened rather than silently doing nothing.
async function startCheckout(button) {
    const original = button.textContent;
    button.disabled = true;
    button.textContent = 'OPENING…';
    try {
        const res = await api('/api/billing/checkout', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ plan_id: 'growth' }),
        });
        if (res && res.url) {
            window.location.href = res.url;
            return;
        }
        button.textContent = (res && res.error) ? 'PAYMENT UNAVAILABLE' : 'TRY AGAIN';
        setTimeout(() => { button.textContent = original; button.disabled = false; }, 4000);
    } catch (err) {
        console.warn('Checkout failed:', err);
        button.textContent = 'UNREACHABLE';
        setTimeout(() => { button.textContent = original; button.disabled = false; }, 4000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    wireToolbar(state, renderLeads);
    wireSettings();
    wireSignOut();
    loadData();
    const btn = document.getElementById('upgrade-now');
    if (btn) btn.addEventListener('click', () => startCheckout(btn));
});