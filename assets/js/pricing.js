document.addEventListener('DOMContentLoaded', () => {
    const planSelect = document.getElementById('roi-plan');
    const conversionInput = document.getElementById('roi-conversion');
    const valueInput = document.getElementById('roi-value');
    
    const costDisplay = document.getElementById('calc-cost');
    const revenueDisplay = document.getElementById('calc-revenue');
    const warningDisplay = document.getElementById('calc-warning');
    
    function calculateROI() {
      const planCost = parseFloat(planSelect.value);
      const credits = parseInt(planSelect.options[planSelect.selectedIndex].getAttribute('data-credits'));
      const conversionRate = parseFloat(conversionInput.value) / 100;
      const jobValue = parseFloat(valueInput.value);
      
      const wonJobs = credits * conversionRate;
      const revenue = wonJobs * jobValue;
      
      costDisplay.textContent = `$${planCost}`;
      revenueDisplay.textContent = `$${revenue.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
      
      // Example conditional warning logic (could be expanded based on hypothetical external volume input)
      if (credits < 5) {
        warningDisplay.classList.remove('hidden');
      } else {
        warningDisplay.classList.add('hidden');
      }
    }
    
    planSelect.addEventListener('change', calculateROI);
    conversionInput.addEventListener('input', calculateROI);
    valueInput.addEventListener('input', calculateROI);
    
    // Initial calculate
    calculateROI();
  });
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.plan-select').forEach((btn) => {
        btn.addEventListener('click', () => {
            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Opening…';
            window.location.href = 'auth/index.html?plan=' + encodeURIComponent(btn.dataset.plan || 'growth');
            setTimeout(() => { btn.disabled = false; btn.textContent = original; }, 2000);
        });
    });
});
