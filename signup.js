/**
 * Wealth Spaze — Partner Sign-Up Form Handler
 * Powered by Aarixa Innovix Private Limited
 */

import { initDemoBookingModal } from './demo-modal.js';

document.addEventListener('DOMContentLoaded', () => {
  initLogoUpload();
  initPasswordToggles();
  initAddArnModal();
  initDraftPersistence();
  initSignupForm();
  initDemoBookingModal();
});

// Configure backend API endpoint with automatic localhost / production detection
function getApiEndpoint() {
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocal && window.location.port && window.location.port !== '5000') {
    return 'http://localhost:5000/api/signup';
  }
  return '/api/signup';
}

/**
 * Logo Upload and Live Preview Handler
 */
function initLogoUpload() {
  const fileInput = document.getElementById('logo');
  const fileNameDisplay = document.getElementById('logoFileName');
  const previewWrap = document.getElementById('logoPreviewWrap');
  const previewImg = document.getElementById('logoPreviewImg');
  const removeBtn = document.getElementById('removeLogoBtn');

  if (!fileInput) return;

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      fileNameDisplay.textContent = 'No file chosen';
      previewWrap.classList.add('hidden');
      return;
    }

    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert('Selected logo file exceeds 5MB limit. Please choose a smaller file.');
      fileInput.value = '';
      fileNameDisplay.textContent = 'No file chosen';
      previewWrap.classList.add('hidden');
      return;
    }

    fileNameDisplay.textContent = file.name;

    const reader = new FileReader();
    reader.onload = (event) => {
      previewImg.src = event.target.result;
      previewWrap.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });

  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      fileInput.value = '';
      fileNameDisplay.textContent = 'No file chosen';
      previewImg.src = '';
      previewWrap.classList.add('hidden');
    });
  }
}

/**
 * Password Visibility Toggles
 */
function initPasswordToggles() {
  document.querySelectorAll('.pwd-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
      } else {
        input.type = 'password';
        btn.innerHTML = '<i class="fa-regular fa-eye"></i>';
      }
    });
  });
}

/**
 * Additional ARNs Dynamic Modal Handler
 */
let additionalArnsList = [];

function initAddArnModal() {
  const modal = document.getElementById('addArnModal');
  const openBtn = document.getElementById('openAddArnModalBtn');
  const closeBtn = document.getElementById('closeAddArnModalBtn');
  const cancelBtn = document.getElementById('cancelAddArnBtn');
  const saveBtn = document.getElementById('saveAddArnBtn');
  const container = document.getElementById('additionalArnsContainer');
  const hiddenJsonInput = document.getElementById('additional_arns_json');

  if (!modal || !openBtn) return;

  function openModal() {
    modal.classList.add('active');
    document.body.classList.add('modal-open');
    // Clear inputs in modal
    modal.querySelectorAll('input').forEach(i => i.value = '');
    document.getElementById('modal_arn_no')?.focus();
  }

  function closeModal() {
    modal.classList.remove('active');
    document.body.classList.remove('modal-open');
  }

  openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
  });

  // Save new ARN
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const arnNo = (document.getElementById('modal_arn_no')?.value || '').trim();
      const euin = (document.getElementById('modal_arn_euin')?.value || '').trim();

      if (!arnNo) {
        alert('Please enter ARN No');
        document.getElementById('modal_arn_no')?.focus();
        return;
      }
      if (!euin) {
        alert('Please enter EUIN');
        document.getElementById('modal_arn_euin')?.focus();
        return;
      }

      const arnData = {
        arn_no: arnNo,
        euin: euin,
        company_name: (document.getElementById('modal_arn_company')?.value || '').trim(),
        from_date: (document.getElementById('modal_arn_from')?.value || '').trim(),
        to_date: (document.getElementById('modal_arn_to')?.value || '').trim(),
        nse_login_user_id: (document.getElementById('modal_nse_user')?.value || '').trim(),
        nse_member_code: (document.getElementById('modal_nse_code')?.value || '').trim(),
        nse_api_secret: (document.getElementById('modal_nse_secret')?.value || '').trim(),
        nse_member_license_key: (document.getElementById('modal_nse_key')?.value || '').trim(),
        bse_mfd_username: (document.getElementById('modal_bse_user')?.value || '').trim(),
        bse_mfd_member_id: (document.getElementById('modal_bse_member')?.value || '').trim(),
        bse_mfd_password: (document.getElementById('modal_bse_pass')?.value || '').trim(),
        fundsnet_login_id: (document.getElementById('modal_fundsnet_id')?.value || '').trim(),
        fundsnet_password: (document.getElementById('modal_fundsnet_pass')?.value || '').trim(),
        edge360_login_id: (document.getElementById('modal_edge_id')?.value || '').trim(),
        edge360_password: (document.getElementById('modal_edge_pass')?.value || '').trim()
      };

      additionalArnsList.push(arnData);
      renderAdditionalArns();
      window.saveCurrentDraft?.();
      closeModal();
    });
  }

  function renderAdditionalArns() {
    if (!container) return;
    container.innerHTML = '';

    if (additionalArnsList.length === 0) {
      if (hiddenJsonInput) hiddenJsonInput.value = '';
      return;
    }

    if (hiddenJsonInput) {
      hiddenJsonInput.value = JSON.stringify(additionalArnsList);
    }

    additionalArnsList.forEach((arn, index) => {
      const card = document.createElement('div');
      card.className = 'arn-card-item';
      card.innerHTML = `
        <div class="arn-card-info">
          <span class="arn-badge">ARN #${index + 2}</span>
          <strong>${arn.arn_no}</strong>
          <span style="color:#64748B;">EUIN: ${arn.euin}</span>
          ${arn.company_name ? `<span style="color:#64748B;">(${arn.company_name})</span>` : ''}
        </div>
        <button type="button" class="remove-arn-btn" data-index="${index}">
          <i class="fa-solid fa-trash-can"></i>
          <span>Remove</span>
        </button>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.remove-arn-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        additionalArnsList.splice(idx, 1);
        renderAdditionalArns();
        window.saveCurrentDraft?.();
      });
    });
  }

  // Expose for draft restore
  window.refreshAdditionalArnsUI = renderAdditionalArns;
}

/**
 * Auto-Save & Auto-Restore Form Draft
 * Ensures user never loses entered details across page reloads, errors, or restarts
 */
function initDraftPersistence() {
  const form = document.getElementById('partnerSignupForm');
  if (!form) return;
  const DRAFT_KEY = 'wealthspaze_signup_draft_data';

  // Restore draft
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY) || localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      Array.from(form.elements).forEach(el => {
        if (el.name && el.type !== 'file' && data[el.name] !== undefined) {
          el.value = data[el.name];
        }
      });
      if (Array.isArray(data._additional_arns) && data._additional_arns.length > 0) {
        additionalArnsList = data._additional_arns;
        if (typeof window.refreshAdditionalArnsUI === 'function') {
          window.refreshAdditionalArnsUI();
        }
      }
    }
  } catch (err) {
    console.warn('Draft restore warning:', err);
  }

  // Save draft
  function saveCurrentDraft() {
    try {
      const draft = {};
      Array.from(form.elements).forEach(el => {
        if (el.name && el.type !== 'file' && el.type !== 'submit' && el.type !== 'button') {
          draft[el.name] = el.value;
        }
      });
      draft._additional_arns = additionalArnsList;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (e) {}
  }

  window.saveCurrentDraft = saveCurrentDraft;
  form.addEventListener('input', saveCurrentDraft);
  form.addEventListener('change', saveCurrentDraft);

  window.clearSignupDraft = function() {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {}
  };
}

/**
 * Main Sign-Up Form Submission Handler
 */
function initSignupForm() {
  const form = document.getElementById('partnerSignupForm');
  const feedback = document.getElementById('signupFeedback');
  const submitBtn = document.getElementById('submitSignupBtn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Required fields: RM Name is optional!
    const requiredInputs = [
      { id: 'name', label: 'Name / Customer Name' },
      { id: 'dob', label: 'Date of Birth' },
      { id: 'mobile_no', label: 'Mobile No' },
      { id: 'email_id', label: 'Email ID' },
      { id: 'pan_no', label: 'PAN No' },
      { id: 'arn_no', label: 'ARN No' },
      { id: 'euin', label: 'EUIN' },
      { id: 'company_name', label: 'Company Name' },
      { id: 'from_date', label: 'From date' },
      { id: 'to_date', label: 'To date' }
    ];

    for (const item of requiredInputs) {
      const el = document.getElementById(item.id);
      if (!el || !el.value.trim()) {
        showFeedback(`Please fill in the required field: ${item.label}`, 'error');
        el && el.focus();
        return;
      }
    }

    // Validate email format
    const emailEl = document.getElementById('email_id');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailEl.value.trim())) {
      showFeedback('Please enter a valid email address.', 'error');
      emailEl.focus();
      return;
    }

    // Validate PAN format (10 alphanumeric chars)
    const panEl = document.getElementById('pan_no');
    if (panEl.value.trim().length !== 10) {
      showFeedback('PAN No must be exactly 10 alphanumeric characters (e.g. ABCDE1234F).', 'error');
      panEl.focus();
      return;
    }

    // Prepare FormData payload (including file)
    const formData = new FormData(form);

    // Set UI loading state
    setLoadingState(true);
    hideFeedback();

    const targetUrl = getApiEndpoint();

    try {
      let response;
      try {
        response = await fetch(targetUrl, {
          method: 'POST',
          body: formData
        });
      } catch (networkErr) {
        if (targetUrl.startsWith('/api')) {
          response = await fetch('http://localhost:5000' + targetUrl, {
            method: 'POST',
            body: formData
          });
        } else {
          throw networkErr;
        }
      }

      const result = await response.json();

      if (response.ok && result.status === 1) {
        showFeedback(
          result.message || 'Thank you! Your sign-up details have been submitted and emailed to the administration team.',
          'success'
        );
        window.clearSignupDraft?.();
        form.reset();
        document.getElementById('logoFileName').textContent = 'No file chosen';
        document.getElementById('logoPreviewWrap').classList.add('hidden');
        document.getElementById('additionalArnsContainer').innerHTML = '';
        additionalArnsList = [];
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showFeedback(result.message || 'Failed to submit registration. Please try again.', 'error');
      }
    } catch (err) {
      console.error('Sign-up submission error:', err);
      showFeedback(
        'Unable to reach server. Please ensure the backend service is running or contact support@wealthspaze.com.',
        'error'
      );
    } finally {
      setLoadingState(false);
    }
  });

  function setLoadingState(isLoading) {
    if (isLoading) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>Submitting Details...</span>
      `;
    } else {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <span class="btn-text">Submit Registration</span>
        <i class="fa-solid fa-paper-plane btn-icon"></i>
      `;
    }
  }

  function showFeedback(message, type) {
    feedback.className = `signup-feedback-banner ${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    feedback.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <span>${message}</span>
    `;
    feedback.classList.remove('hidden');
  }

  function hideFeedback() {
    feedback.classList.add('hidden');
    feedback.innerHTML = '';
  }
}
