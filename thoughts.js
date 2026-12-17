const form = document.getElementById('thoughtsForm');
const formCard = document.getElementById('thoughtsFormCard');
const successCard = document.getElementById('thoughtsSuccessCard');
const successText = document.getElementById('thoughtsSuccessText');
const submitAnotherBtn = document.getElementById('submitAnotherBtn');
const alertEl = document.getElementById('thoughtsAlert');
const questionsWrap = document.getElementById('dynamicQuestionsWrap');
const submitBtn = document.getElementById('thoughtsSubmitBtn');
const dateInput = document.getElementById('eventDate');

let loadedQuestions = [];

function setDefaultDate() {
  if (!dateInput) return;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  dateInput.value = `${y}-${m}-${d}`;
}

function showAlert(message, type = 'error') {
  alertEl.className = `ws-alert ${type === 'success' ? 'ws-alert-success' : 'ws-alert-error'}`;
  alertEl.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> <span></span>`;
  alertEl.querySelector('span').textContent = message;
  alertEl.classList.remove('ws-hidden');
  alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearAlert() {
  alertEl.classList.add('ws-hidden');
}

function renderQuestions(questions) {
  loadedQuestions = Array.isArray(questions) ? questions : [];
  questionsWrap.innerHTML = '';

  if (loadedQuestions.length === 0) {
    const info = document.createElement('div');
    info.className = 'ws-form-group ws-form-group--full';
    info.innerHTML = `
      <div class="ws-empty-state">
        <i class="fa-solid fa-clipboard-list"></i>
        No additional questions configured yet. You can still submit your details above.
      </div>
    `;
    questionsWrap.appendChild(info);
    return;
  }

  loadedQuestions.forEach((q, idx) => {
    const group = document.createElement('div');
    group.className = 'ws-form-group ws-form-group--full';

    const label = document.createElement('label');
    const fieldId = `dyn_q_${q.id}`;
    label.setAttribute('for', fieldId);
    label.textContent = `${idx + 1}. ${q.text}`;
    if (q.required) {
      const req = document.createElement('span');
      req.className = 'ws-req';
      req.textContent = '*';
      label.appendChild(req);
    }

    const textarea = document.createElement('textarea');
    textarea.id = fieldId;
    textarea.name = fieldId;
    textarea.className = 'ws-textarea';
    textarea.dataset.questionId = q.id;
    textarea.placeholder = q.placeholder || 'Write your thoughts here...';
    if (q.required) textarea.required = true;

    group.appendChild(label);
    group.appendChild(textarea);
    questionsWrap.appendChild(group);
  });
}

async function fetchQuestions() {
  try {
    const res = await fetch('/api/thoughts/questions');
    const data = await res.json();
    if (!res.ok || data.status !== 1) {
      throw new Error(data.message || 'Unable to load questions.');
    }
    renderQuestions(data.questions);
  } catch (err) {
    questionsWrap.innerHTML = `
      <div class="ws-form-group ws-form-group--full">
        <div class="ws-alert ws-alert-error">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>Could not load questions. Please refresh the page.</span>
        </div>
      </div>
    `;
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const eventName = document.getElementById('eventName').value.trim();
  const date = dateInput.value.trim();
  const name = document.getElementById('respondentName').value.trim();
  const phone = document.getElementById('respondentPhone').value.trim();
  const email = document.getElementById('respondentEmail').value.trim();

  const answers = loadedQuestions.map((q) => {
    const el = document.getElementById(`dyn_q_${q.id}`);
    return {
      questionId: q.id,
      answer: el ? el.value.trim() : ''
    };
  });

  submitBtn.disabled = true;
  submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Submitting...</span>`;

  try {
    const res = await fetch('/api/thoughts/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventName, date, name, phone, email, answers })
    });
    const data = await res.json();

    if (!res.ok || data.status !== 1) {
      showAlert(data.message || 'Could not submit response. Please check your entries.');
      return;
    }

    successText.textContent = data.message || 'Your thoughts about Wealth Spaze have been recorded.';
    formCard.classList.add('ws-hidden');
    successCard.classList.remove('ws-hidden');
    form.reset();
    setDefaultDate();
  } catch (err) {
    showAlert('Network error while submitting. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> <span>Submit Your Thoughts</span>`;
  }
});

submitAnotherBtn.addEventListener('click', () => {
  successCard.classList.add('ws-hidden');
  formCard.classList.remove('ws-hidden');
  clearAlert();
  setDefaultDate();
});

setDefaultDate();
fetchQuestions();
