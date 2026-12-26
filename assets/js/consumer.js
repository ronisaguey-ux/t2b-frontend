let currentStep = 1;
const totalSteps = 3;
let selectedIssue = null;
let pendingField = null;

// The server names fields by `missing_element` (consent | phone | phone_format |
// name). Map those to the DOM ids the form actually uses, so a 400 can point at
// the offending input instead of just printing a message.
const FIELD_IDS = {
  consent: 'consent-checkbox',
  phone: 'phone',
  phone_format: 'phone',
  name: 'full-name',
};

function el(id) {
  return document.getElementById(id);
}

function updateView() {
  // Update progress bar
  const progress = (currentStep / totalSteps) * 100;
  el('progress-fill').style.width = `${progress}%`;

  // Hide all steps, show current. The success/already/error panels are also
  // .form-step nodes but carry no data-step, so this leaves them untouched —
  // their visibility is owned by showPanel()/retryForm().
  document.querySelectorAll('.form-step').forEach((step) => {
    if (step.dataset.step == currentStep) {
      step.classList.remove('hidden');
      step.style.opacity = '0';
      setTimeout(() => { step.style.opacity = '1'; step.style.transition = 'opacity 0.3s ease-in'; }, 10);
    } else if (step.dataset.step) {
      step.classList.add('hidden');
    }
  });
}

function selectIssue(issue) {
  selectedIssue = issue;
  currentStep = 2;
  updateView();
}

function nextStep() {
  if (currentStep < totalSteps) {
    currentStep++;
    updateView();
  }
}

function prevStep() {
  if (currentStep > 1) {
    currentStep--;
    updateView();
  }
}

function hideAllSteps() {
  document.querySelectorAll('.form-step').forEach((step) => step.classList.add('hidden'));
  el('progress-bar').classList.add('hidden');
}

function showPanel(id) {
  hideAllSteps();
  el(id).classList.remove('hidden');
}

function flagField(fieldId) {
  const field = el(fieldId);
  if (!field) return;
  field.style.outline = '2px solid #f87171';
  field.style.outlineOffset = '2px';
  if (typeof field.focus === 'function') field.focus();
}

function showError(message, fieldId) {
  pendingField = fieldId || null;
  el('error-message').textContent = message;
  showPanel('error-state');
}

async function submitForm() {
  const name = (el('full-name').value || '').trim();
  const phone = (el('phone').value || '').trim();
  const zip = (el('zip').value || '').trim();
  const roofSize = el('roof-size').value;
  const roofAge = el('roof-age').value;
  const consent = el('consent-checkbox').checked;
  const copy = (el('consent-copy').innerText || '').trim();

  // No <form> element exists, so `required` is decorative — validate here.
  if (!selectedIssue) {
    currentStep = 1;
    updateView();
    return;
  }
  if (!name) return showError('Please enter your full name.', 'full-name');
  if (!phone) return showError('Please enter your phone number.', 'phone');
  if (!consent) return showError('Please tick the consent box to continue.', 'consent-checkbox');

  const btn = el('submit-button');
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sending...';

  let res;
  try {
    res = await fetch('/api/leads/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        name,
        phone,
        zip,
        issue: selectedIssue,
        roof_size: roofSize,
        roof_age: roofAge,
        consent,
        copy,
      }),
    });
  } catch (err) {
    btn.disabled = false;
    btn.textContent = label;
    return showError('Could not reach the server. Please check your connection and try again.');
  }

  let body = {};
  try {
    body = await res.json();
  } catch (_) {
    body = {};
  }

  btn.disabled = false;
  btn.textContent = label;

  // The success panel is reachable ONLY on a 201. Everything else is honest:
  // 409 = already on file (not an error), 400/429 = error, 5xx/other = error.
  if (res.status === 201) {
    el('success-timing').textContent = 'Request received';
    showPanel('success-state');
  } else if (res.status === 409) {
    showPanel('already-state');
  } else if (res.status === 429) {
    showError(body.error || 'Too many requests. Please try again later.');
  } else if (res.status === 400) {
    showError(body.error || 'We could not send your request.', FIELD_IDS[body.missing_element] || null);
  } else {
    showError(body.error || 'We could not send your request. Please try again.');
  }
}

function retryForm() {
  // Return to a usable form, not just hide the error: restore the wizard, jump
  // to the step that holds the offending field, and focus it.
  el('error-state').classList.add('hidden');
  el('progress-bar').classList.remove('hidden');
  currentStep = selectedIssue ? 3 : 1;
  updateView();
  if (pendingField) {
    flagField(pendingField);
    pendingField = null;
  }
}

// Expose to window for the inline onclick handlers in HTML. The page loads this
// as type="module", so module-scoped functions are not global by default.
if (typeof window !== 'undefined') {
  window.selectIssue = selectIssue;
  window.nextStep = nextStep;
  window.prevStep = prevStep;
  window.submitForm = submitForm;
  window.retryForm = retryForm;
}

// The page's Content-Security-Policy is `script-src 'self'` (no unsafe-inline),
// which BLOCKS the inline onclick attributes on the wizard's buttons. Wiring the
// handlers here (from an allowed external script) is what actually makes the
// form driveable — the inline attributes are dead under CSP.
function attachHandlers() {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;

  document.querySelectorAll('button[data-issue]').forEach((btn) => {
    if (typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', () => selectIssue(btn.getAttribute('data-issue')));
  });

  const submit = el('submit-button');
  if (submit && typeof submit.addEventListener === 'function') {
    submit.addEventListener('click', (e) => { e.preventDefault(); submitForm(); });
  }

  // Delegated clicks for the text-labelled controls the HTML has no id for:
  // step-2 "Continue", both "Back" buttons, and the error panel's "Try again".
  document.addEventListener('click', (e) => {
    const b = e.target && typeof e.target.closest === 'function' ? e.target.closest('button') : null;
    if (!b) return;
    const label = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (label === 'continue') nextStep();
    else if (label === 'back') prevStep();
    else if (label === 'try again') retryForm();
  });
}

attachHandlers();
