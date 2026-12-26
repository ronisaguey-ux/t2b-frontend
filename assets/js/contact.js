import api from '../api.js';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (!form) return;

  const statusMsg = document.createElement('div');
  statusMsg.className = 'font-label-mono text-caption text-center mt-2 hidden';
  form.appendChild(statusMsg);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusMsg.classList.add('hidden');
    statusMsg.textContent = '';

    const inputs = form.querySelectorAll('input, textarea');
    const data = {
      name: inputs[0]?.value || '',
      company: inputs[1]?.value || '',
      email: inputs[2]?.value || '',
      phone: inputs[3]?.value || '',
      message: inputs[4]?.value || ''
    };

    try {
      const res = await api('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      statusMsg.className = 'font-label-mono text-caption text-center mt-2 text-secondary';
      statusMsg.textContent = 'Thank you! Your message has been sent to the T2B team.';
      statusMsg.classList.remove('hidden');
      form.reset();
    } catch (err) {
      statusMsg.className = 'font-label-mono text-caption text-center mt-2 text-error';
      statusMsg.textContent = err.message || 'Unable to send message right now. Please try again later.';
      statusMsg.classList.remove('hidden');
    }
  });
});
