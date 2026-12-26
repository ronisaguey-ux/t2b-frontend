import api from '../api.js';

function getCsrfToken() {
  const match = document.cookie.match(new RegExp('(^|;\\s*)t2b_csrf=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : '';
}

document.addEventListener('DOMContentLoaded', () => {
    const toggleSignIn = document.getElementById('toggle-signin');
    const toggleSignUp = document.getElementById('toggle-signup');
    const btnText = document.getElementById('btn-text');
    const formIdentify = document.getElementById('form-identify');
    const viewIdentify = document.getElementById('view-identify');
    const viewOtp = document.getElementById('view-otp');
    const btnBack = document.getElementById('btn-back');
    const otpInputs = document.querySelectorAll('#otp-inputs input');
    const countdownEl = document.getElementById('countdown');
    const resendText = document.getElementById('resend-text');
    const btnResend = document.getElementById('btn-resend');
    const toastSuccess = document.getElementById('toast-success');
    const formOtp = document.getElementById('form-otp');
    
    // Add error container if absent
    let errorBox = document.getElementById('auth-error-msg');
    if (!errorBox) {
        errorBox = document.createElement('div');
        errorBox.id = 'auth-error-msg';
        errorBox.className = 'text-error text-caption font-label-mono text-center mb-unit-sm hidden';
        formIdentify.prepend(errorBox);
    }

    let isSignUp = false;
    let timerInterval;
    let verified = false;
    const DEMO_CODE = '123456';

    const showError = (msg) => {
        errorBox.textContent = msg;
        errorBox.classList.remove('hidden');
    };

    const clearError = () => {
        errorBox.textContent = '';
        errorBox.classList.add('hidden');
    };

    // Toggle Modes
    const setMode = (signup) => {
      clearError();
      isSignUp = signup;
      if (signup) {
        toggleSignUp.className = "flex-1 py-2 text-center rounded-md bg-surface-high text-on-surface font-body-sm font-[500] transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-secondary";
        toggleSignIn.className = "flex-1 py-2 text-center rounded-md text-on-surface-variant font-body-sm transition-colors hover:text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary";
        btnText.textContent = "Start your 1-week free trial";
      } else {
        toggleSignIn.className = "flex-1 py-2 text-center rounded-md bg-surface-high text-on-surface font-body-sm font-[500] transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-secondary";
        toggleSignUp.className = "flex-1 py-2 text-center rounded-md text-on-surface-variant font-body-sm transition-colors hover:text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary";
        btnText.textContent = "Sign in";
      }
    };

    if (toggleSignIn) toggleSignIn.addEventListener('click', () => setMode(false));
    if (toggleSignUp) toggleSignUp.addEventListener('click', () => setMode(true));

    // Handle Identify Submit
    if (formIdentify) {
      formIdentify.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearError();

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const email = emailInput ? emailInput.value.trim() : '';
        const password = passwordInput ? passwordInput.value : '';

        const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';

        try {
          const res = await api(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': getCsrfToken()
            },
            body: JSON.stringify({ email, password })
          });

          // CONV-01: require an EXPLICIT success signal. 'Not res.error' is not
          // success — a 401 used to fall through to mock data and advance the flow.
          if (!res || res.success !== true) {
            showError((res && res.error) || 'Authentication failed');
            return;
          }

          // Transition to OTP verification or direct dashboard redirect
          if (viewIdentify && viewOtp) {
            viewIdentify.style.opacity = '0';
            setTimeout(() => {
              viewIdentify.style.display = 'none';
              viewOtp.classList.remove('hidden');
              viewOtp.classList.add('flex');
              fillOtp(DEMO_CODE);
              if (otpInputs && otpInputs.length > 0) {
                setTimeout(() => otpInputs[0].focus(), 50);
              }
              startTimer();
            }, 300);
          } else {
            window.location.href = '../app/index.html';
          }
        } catch (err) {
          showError(err.message || 'Authentication request failed');
        }
      });
    }

    // Handle Back
    if (btnBack) {
      btnBack.addEventListener('click', () => {
        clearInterval(timerInterval);
        if (viewOtp) {
          viewOtp.classList.add('hidden');
          viewOtp.classList.remove('flex');
        }
        verified = false;
        if (viewIdentify) {
          viewIdentify.style.display = 'flex';
          setTimeout(() => {
            viewIdentify.style.opacity = '1';
          }, 50);
        }
      });
    }

    // OTP Input Logic
    function fillOtp(code) {
      otpInputs.forEach((input, i) => { input.value = code[i] || ''; });
    }

    function verifyOtp() {
      if (verified) return;
      const code = Array.from(otpInputs).map(i => i.value.trim()).join('');
      if (code === DEMO_CODE) {
        verified = true;
        clearError();
        showSuccess();
      } else {
        showError('Incorrect code — the demo code is 123456');
      }
    }

    if (formOtp) {
      formOtp.addEventListener('submit', (e) => {
        e.preventDefault();
        verifyOtp();
      });
    }

    otpInputs.forEach((input, index) => {
      input.addEventListener('input', (e) => {
        if (e.target.value.length === 1) {
          if (index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
          } else {
            input.blur();
            verifyOtp();
          }
        }
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
          otpInputs[index - 1].focus();
        }
      });
      
      input.addEventListener('keypress', (e) => {
        if (!/[0-9]/.test(e.key)) {
          e.preventDefault();
        }
      });
    });

    // Timer Logic
    function startTimer() {
      let timeLeft = 30;
      if (resendText) resendText.classList.remove('hidden');
      if (btnResend) btnResend.classList.add('hidden');
      
      clearInterval(timerInterval);
      
      timerInterval = setInterval(() => {
        timeLeft--;
        if (countdownEl) {
          countdownEl.textContent = `00:${timeLeft < 10 ? '0' : ''}${timeLeft}`;
        }
        
        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          if (resendText) resendText.classList.add('hidden');
          if (btnResend) btnResend.classList.remove('hidden');
        }
      }, 1000);
    }

    if (btnResend) {
      btnResend.addEventListener('click', () => {
        fillOtp(DEMO_CODE);
        if (otpInputs.length > 0) otpInputs[0].focus();
        startTimer();
      });
    }

    // Success State
    function showSuccess() {
      setTimeout(() => {
        if (toastSuccess) {
          toastSuccess.style.transform = 'translate(-50%, 0)';
        }
        setTimeout(() => {
          window.location.href = '../app/index.html';
        }, 1500);
      }, 500);
    }
});
