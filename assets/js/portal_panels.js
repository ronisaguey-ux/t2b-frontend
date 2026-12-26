// Portal toolbar, settings form and sign-out wiring (kept separate from app_index.js for reviewability)

export function wireToolbar(state, renderLeads) {
    const search = document.getElementById('lead-search');
    if (search) {
        search.addEventListener('input', () => {
            state.query = search.value.trim().toLowerCase();
            renderLeads();
        });
    }
    const sort = document.getElementById('lead-sort');
    if (sort) {
        sort.addEventListener('change', () => {
            state.sort = sort.value;
            renderLeads();
        });
    }
    const filters = document.getElementById('lead-filters');
    if (filters) {
        filters.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.band = btn.dataset.band || 'all';
                filters.querySelectorAll('.filter-btn').forEach(b => {
                    const active = b === btn;
                    b.className = 'filter-btn px-unit-md py-1.5 rounded-full text-caption font-bold whitespace-nowrap ' + (active
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-mid text-on-surface-variant hover:bg-surface-high transition-colors');
                });
                renderLeads();
            });
        });
    }
}

export function wireSettings() {
    const form = document.getElementById('settings-form');
    if (!form) return;

    try {
        const saved = JSON.parse(localStorage.getItem('t2b-settings') || 'null');
        if (saved) {
            const fields = ['company', 'name', 'email', 'phone'];
            fields.forEach((key) => {
                const input = document.getElementById('settings-' + key);
                if (input && typeof saved[key] === 'string') input.value = saved[key];
            });
            const checks = ['notifyLeads', 'notifySms', 'notifyWeekly'];
            checks.forEach((key) => {
                const box = document.getElementById('settings-' + key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
                if (box && typeof saved[key] === 'boolean') box.checked = saved[key];
            });
        }
    } catch (err) {
        console.warn('Settings restore skipped:', err);
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
        const chk = (id) => { const el = document.getElementById(id); return el ? el.checked : false; };
        const data = {
            company: val('settings-company'),
            name: val('settings-name'),
            email: val('settings-email'),
            phone: val('settings-phone'),
            notifyLeads: chk('settings-notify-leads'),
            notifySms: chk('settings-notify-sms'),
            notifyWeekly: chk('settings-notify-weekly'),
        };
        try { localStorage.setItem('t2b-settings', JSON.stringify(data)); } catch (err) { /* storage unavailable */ }
        const status = document.getElementById('settings-status');
        if (status) {
            status.classList.remove('hidden');
            setTimeout(() => status.classList.add('hidden'), 2500);
        }
    });
}

export function wireSignOut() {
    const btn = document.getElementById('sign-out-btn');
    if (btn) btn.addEventListener('click', () => { window.location.href = '../auth/index.html'; });
}
