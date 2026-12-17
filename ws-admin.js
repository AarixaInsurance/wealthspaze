const TOKEN_KEY = 'ws_admin_token';
const USER_KEY = 'ws_admin_user';

const loginSection = document.getElementById('adminLoginSection');
const dashboardSection = document.getElementById('adminDashboardSection');
const loginForm = document.getElementById('adminLoginForm');
const loginAlert = document.getElementById('loginAlert');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const togglePasswordBtn = document.getElementById('togglePasswordBtn');
const passwordInput = document.getElementById('adminPassword');

const adminUserLabel = document.getElementById('adminUserLabel');
const dashAlert = document.getElementById('dashAlert');
const refreshDashBtn = document.getElementById('refreshDashBtn');
const downloadAdminQrBtn = document.getElementById('downloadAdminQrBtn');
const logoutBtn = document.getElementById('logoutBtn');

const statTotalResponses = document.getElementById('statTotalResponses');
const statUniqueEvents = document.getElementById('statUniqueEvents');
const statActiveQuestions = document.getElementById('statActiveQuestions');
const statLatestDate = document.getElementById('statLatestDate');

const tabButtons = document.querySelectorAll('.ws-tab-btn');
const responsesTab = document.getElementById('responsesTab');
const questionsTab = document.getElementById('questionsTab');

const searchInput = document.getElementById('responseSearchInput');
const eventFilterSelect = document.getElementById('eventFilterSelect');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const responsesEmpty = document.getElementById('responsesEmpty');
const responsesTableWrap = document.getElementById('responsesTableWrap');
const responsesTableBody = document.getElementById('responsesTableBody');

const addQuestionForm = document.getElementById('addQuestionForm');
const addQuestionBtn = document.getElementById('addQuestionBtn');
const questionsListWrap = document.getElementById('questionsListWrap');

const detailModal = document.getElementById('responseDetailModal');
const detailModalCloseBtn = document.getElementById('detailModalCloseBtn');
const detailModalTitle = document.getElementById('detailModalTitle');
const detailModalSubtitle = document.getElementById('detailModalSubtitle');
const detailModalBody = document.getElementById('detailModalBody');

let allResponses = [];
let allQuestions = [];

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function setSession(token, username) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, username);
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function showLoginError(msg) {
  loginAlert.textContent = msg;
  loginAlert.classList.remove('ws-hidden');
}

function showDashAlert(msg, type = 'error') {
  dashAlert.className = `ws-alert ${type === 'success' ? 'ws-alert-success' : 'ws-alert-error'}`;
  dashAlert.textContent = msg;
  dashAlert.classList.remove('ws-hidden');
  setTimeout(() => dashAlert.classList.add('ws-hidden'), 4000);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function apiFetch(url, options = {}) {
  const token = getToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  if (res.status === 401) {
    clearSession();
    showLoginView();
    throw new Error('Session expired. Please sign in again.');
  }
  return res;
}

function showLoginView() {
  dashboardSection.classList.add('ws-hidden');
  loginSection.classList.remove('ws-hidden');
}

function showDashboardView() {
  loginSection.classList.add('ws-hidden');
  dashboardSection.classList.remove('ws-hidden');
  adminUserLabel.textContent = localStorage.getItem(USER_KEY) || 'Admin';
}

function populateEventFilter() {
  const current = eventFilterSelect.value;
  const events = Array.from(new Set(allResponses.map((r) => r.eventName).filter(Boolean))).sort();
  eventFilterSelect.innerHTML = '<option value="">All Events</option>';
  events.forEach((ev) => {
    const opt = document.createElement('option');
    opt.value = ev;
    opt.textContent = ev;
    eventFilterSelect.appendChild(opt);
  });
  if (events.includes(current)) {
    eventFilterSelect.value = current;
  }
}

function getFilteredResponses() {
  const q = searchInput.value.trim().toLowerCase();
  const selectedEvent = eventFilterSelect.value;
  return allResponses.filter((r) => {
    if (selectedEvent && r.eventName !== selectedEvent) return false;
    if (!q) return true;
    const haystack = [r.eventName, r.date, r.name, r.phone, r.email].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

function renderResponses() {
  const list = getFilteredResponses();
  responsesTableBody.innerHTML = '';

  if (list.length === 0) {
    responsesEmpty.classList.remove('ws-hidden');
    responsesTableWrap.classList.add('ws-hidden');
    return;
  }

  responsesEmpty.classList.add('ws-hidden');
  responsesTableWrap.classList.remove('ws-hidden');

  list.forEach((r, idx) => {
    const tr = document.createElement('tr');
    const answeredCount = Array.isArray(r.answers) ? r.answers.filter((a) => a.answer).length : 0;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${escapeHtml(r.date)}</td>
      <td><span class="ws-pill">${escapeHtml(r.eventName)}</span></td>
      <td><strong>${escapeHtml(r.name)}</strong></td>
      <td>${escapeHtml(r.phone)}</td>
      <td>${escapeHtml(r.email)}</td>
      <td>${answeredCount} / ${Array.isArray(r.answers) ? r.answers.length : 0}</td>
      <td>
        <button type="button" class="ws-btn ws-btn-navy" style="padding: 6px 12px; font-size: 0.8rem;" data-view-id="${escapeHtml(r.id)}">
          <i class="fa-regular fa-eye"></i> View
        </button>
      </td>
    `;
    responsesTableBody.appendChild(tr);
  });

  responsesTableBody.querySelectorAll('[data-view-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = allResponses.find((r) => r.id === btn.dataset.viewId);
      if (item) openDetailModal(item);
    });
  });
}

function openDetailModal(item) {
  detailModalTitle.textContent = item.name;
  detailModalSubtitle.textContent = `${item.eventName} • ${item.date} (Submitted ${formatDateTime(item.submittedAt)})`;

  const answersHtml =
    Array.isArray(item.answers) && item.answers.length > 0
      ? item.answers
          .map(
            (a, idx) => `
          <div class="ws-answer-block">
            <div class="ws-answer-q">${idx + 1}. ${escapeHtml(a.questionText)}</div>
            <div class="ws-answer-a">${a.answer ? escapeHtml(a.answer) : '<span style="color:#94a3b8;">No response written</span>'}</div>
          </div>
        `
          )
          .join('')
      : '<div class="ws-empty-state">No dynamic questions were active at the time of submission.</div>';

  detailModalBody.innerHTML = `
    <div class="ws-form-grid" style="margin-bottom: 20px;">
      <div class="ws-answer-block" style="margin:0;">
        <div class="ws-answer-q">Event Name</div>
        <div class="ws-answer-a">${escapeHtml(item.eventName)}</div>
      </div>
      <div class="ws-answer-block" style="margin:0;">
        <div class="ws-answer-q">Event Date</div>
        <div class="ws-answer-a">${escapeHtml(item.date)}</div>
      </div>
      <div class="ws-answer-block" style="margin:0;">
        <div class="ws-answer-q">Phone Number</div>
        <div class="ws-answer-a">${escapeHtml(item.phone)}</div>
      </div>
      <div class="ws-answer-block" style="margin:0;">
        <div class="ws-answer-q">Email Address</div>
        <div class="ws-answer-a">${escapeHtml(item.email)}</div>
      </div>
    </div>
    <div class="ws-section-label">
      <i class="fa-solid fa-comments"></i>
      <span>Written Responses</span>
    </div>
    ${answersHtml}
  `;

  detailModal.classList.add('active');
  document.body.classList.add('modal-open');
}

function closeDetailModal() {
  detailModal.classList.remove('active');
  document.body.classList.remove('modal-open');
}

function renderQuestions() {
  questionsListWrap.innerHTML = '';

  if (allQuestions.length === 0) {
    questionsListWrap.innerHTML = `
      <div class="ws-empty-state">
        <i class="fa-solid fa-circle-question"></i>
        No custom questions added yet. Add your first question above.
      </div>
    `;
    return;
  }

  allQuestions.forEach((q, idx) => {
    const row = document.createElement('div');
    row.className = 'ws-question-item';
    row.innerHTML = `
      <div>
        <div style="font-weight: 700; color: var(--color-navy-dark);">
          ${idx + 1}. ${escapeHtml(q.text)}
        </div>
        <div class="ws-question-meta">
          <span class="ws-pill" style="margin-right: 8px;">${q.required ? 'Required' : 'Optional'}</span>
          ${q.placeholder ? `Hint: "${escapeHtml(q.placeholder)}"` : 'Text response'}
        </div>
      </div>
      <button type="button" class="ws-btn ws-btn-danger" data-del-id="${escapeHtml(q.id)}">
        <i class="fa-solid fa-trash"></i> Remove
      </button>
    `;
    questionsListWrap.appendChild(row);
  });

  questionsListWrap.querySelectorAll('[data-del-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.delId;
      if (!confirm('Remove this question from the form? Previous responses will still be kept.')) return;
      try {
        const res = await apiFetch(`/api/ws-admin/questions/${encodeURIComponent(id)}`, {
          method: 'DELETE'
        });
        const data = await res.json();
        if (!res.ok || data.status !== 1) {
          showDashAlert(data.message || 'Could not remove question.');
          return;
        }
        showDashAlert('Question removed.', 'success');
        await loadOverview();
      } catch (err) {
        showDashAlert(err.message);
      }
    });
  });
}

async function loadOverview() {
  try {
    const res = await apiFetch('/api/ws-admin/overview');
    const data = await res.json();
    if (!res.ok || data.status !== 1) {
      showDashAlert(data.message || 'Failed to load dashboard.');
      return;
    }

    allQuestions = data.questions || [];
    allResponses = data.responses || [];

    statTotalResponses.textContent = String(data.stats?.totalResponses ?? allResponses.length);
    statUniqueEvents.textContent = String(data.stats?.uniqueEvents ?? 0);
    statActiveQuestions.textContent = String(data.stats?.activeQuestions ?? allQuestions.length);
    statLatestDate.textContent = formatDateTime(data.stats?.latestSubmittedAt);

    populateEventFilter();
    renderResponses();
    renderQuestions();
  } catch (err) {
    showDashAlert(err.message);
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginAlert.classList.add('ws-hidden');

  const username = document.getElementById('adminUsername').value.trim();
  const password = passwordInput.value;

  loginSubmitBtn.disabled = true;
  loginSubmitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Signing In...</span>`;

  try {
    const res = await fetch('/api/ws-admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok || data.status !== 1) {
      showLoginError(data.message || 'Invalid credentials.');
      return;
    }

    setSession(data.token, data.username);
    showDashboardView();
    await loadOverview();
  } catch {
    showLoginError('Network error while signing in.');
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> <span>Sign In</span>`;
  }
});

togglePasswordBtn.addEventListener('click', () => {
  const isPwd = passwordInput.type === 'password';
  passwordInput.type = isPwd ? 'text' : 'password';
  togglePasswordBtn.innerHTML = `<i class="fa-regular ${isPwd ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
});

logoutBtn.addEventListener('click', () => {
  clearSession();
  showLoginView();
});

refreshDashBtn.addEventListener('click', loadOverview);

downloadAdminQrBtn.addEventListener('click', async () => {
  downloadAdminQrBtn.disabled = true;
  try {
    const res = await fetch('/api/thoughts/qr');
    const data = await res.json();
    if (!res.ok || data.status !== 1 || !data.qrDataUrl) {
      throw new Error(data.message || 'Unable to generate QR code.');
    }
    const a = document.createElement('a');
    a.href = data.qrDataUrl;
    a.download = 'wealthspaze-thoughts-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (err) {
    showDashAlert(err.message || 'Failed to download QR code.');
  } finally {
    downloadAdminQrBtn.disabled = false;
  }
});
searchInput.addEventListener('input', renderResponses);
eventFilterSelect.addEventListener('change', renderResponses);

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    responsesTab.classList.toggle('ws-hidden', target !== 'responsesTab');
    questionsTab.classList.toggle('ws-hidden', target !== 'questionsTab');
  });
});

addQuestionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = document.getElementById('newQuestionText').value.trim();
  const placeholder = document.getElementById('newQuestionPlaceholder').value.trim();
  const required = document.getElementById('newQuestionRequired').checked;
  if (!text) return;

  addQuestionBtn.disabled = true;
  try {
    const res = await apiFetch('/api/ws-admin/questions', {
      method: 'POST',
      body: JSON.stringify({ text, placeholder, required })
    });
    const data = await res.json();
    if (!res.ok || data.status !== 1) {
      showDashAlert(data.message || 'Could not add question.');
      return;
    }
    addQuestionForm.reset();
    document.getElementById('newQuestionRequired').checked = true;
    showDashAlert('Question added to the form.', 'success');
    await loadOverview();
  } catch (err) {
    showDashAlert(err.message);
  } finally {
    addQuestionBtn.disabled = false;
  }
});

exportCsvBtn.addEventListener('click', () => {
  const list = getFilteredResponses();
  if (list.length === 0) {
    showDashAlert('No responses to export.');
    return;
  }

  const questionHeaders = Array.from(
    new Set(list.flatMap((r) => (r.answers || []).map((a) => a.questionText)))
  );
  const headers = ['Submitted At', 'Event Name', 'Date', 'Name', 'Phone', 'Email', ...questionHeaders];

  const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = list.map((r) => {
    const ansMap = new Map((r.answers || []).map((a) => [a.questionText, a.answer]));
    return [
      r.submittedAt,
      r.eventName,
      r.date,
      r.name,
      r.phone,
      r.email,
      ...questionHeaders.map((qh) => ansMap.get(qh) || '')
    ]
      .map(csvCell)
      .join(',');
  });

  const csv = [headers.map(csvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wealthspaze-thoughts-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

detailModalCloseBtn.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && detailModal.classList.contains('active')) closeDetailModal();
});

if (getToken()) {
  showDashboardView();
  loadOverview();
} else {
  showLoginView();
}
