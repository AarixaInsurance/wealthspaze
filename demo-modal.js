/**
 * Shared Book a Demo Modal (Calendar + IST Time Slots + Google Meet)
 * Used on both index.html (app.js) and signup.html (signup.js)
 */
export function initDemoBookingModal() {
  const modal = document.getElementById('bookDemoModal');
  if (!modal) return;

  const triggers = document.querySelectorAll('.demo-modal-trigger');
  const closeBtn = document.getElementById('demoModalCloseBtn');
  const calGrid = document.getElementById('demoCalGrid');
  const calMonthLabel = document.getElementById('demoCalMonthLabel');
  const calPrev = document.getElementById('demoCalPrev');
  const calNext = document.getElementById('demoCalNext');
  const timeSection = document.getElementById('demoTimeSection');
  const timeSlotsWrap = document.getElementById('demoTimeSlots');
  const selectedDateLabel = document.getElementById('demoSelectedDateLabel');
  const bookingForm = document.getElementById('demoBookingForm');
  const selectedSlotLabel = document.getElementById('demoSelectedSlotLabel');
  const feedbackEl = document.getElementById('demoBookingFeedback');
  const submitBtn = document.getElementById('demoBookSubmitBtn');

  const today = new Date();
  const todayStr = formatDateYmd(today);
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let selectedDate = null;
  let selectedTime = null;

  function formatDateYmd(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function escapeText(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  }

  function openDemoModal() {
    modal.classList.add('active');
    document.body.classList.add('modal-open');
    renderCalendar();
  }

  function closeDemoModal() {
    modal.classList.remove('active');
    document.body.classList.remove('modal-open');
  }

  function renderCalendar() {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startWeekday = firstDay.getDay();

    calMonthLabel.textContent = firstDay.toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric'
    });

    calPrev.disabled = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    calGrid.innerHTML = '';

    for (let i = 0; i < startWeekday; i++) {
      const empty = document.createElement('div');
      empty.className = 'demo-cal-empty';
      calGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(viewYear, viewMonth, day);
      const dateStr = formatDateYmd(dt);
      const isPast = dateStr < todayStr;
      const isSunday = dt.getDay() === 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'demo-cal-day';
      btn.textContent = String(day);
      if (dateStr === todayStr) btn.classList.add('today');
      if (dateStr === selectedDate) btn.classList.add('selected');
      btn.disabled = isPast || isSunday;

      btn.addEventListener('click', () => handleDateSelect(dateStr, dt));
      calGrid.appendChild(btn);
    }
  }

  async function handleDateSelect(dateStr, dt) {
    selectedDate = dateStr;
    selectedTime = null;
    bookingForm.classList.add('hidden');
    feedbackEl.classList.add('hidden');
    renderCalendar();

    selectedDateLabel.textContent = dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    timeSection.classList.remove('hidden');
    timeSlotsWrap.innerHTML = `<div class="demo-slots-status"><i class="fa-solid fa-spinner fa-spin"></i> Checking available slots...</div>`;

    try {
      const res = await fetch(`/api/demo-slots?date=${encodeURIComponent(dateStr)}`);
      const data = await res.json();

      if (!res.ok || data.status !== 1) {
        timeSlotsWrap.innerHTML = `<div class="demo-slots-status">${escapeText(data.message || 'Unable to load slots.')}</div>`;
        return;
      }

      if (!data.slots || data.slots.length === 0) {
        timeSlotsWrap.innerHTML = `<div class="demo-slots-status">${escapeText(data.message || 'No slots available on this day.')}</div>`;
        return;
      }

      timeSlotsWrap.innerHTML = '';
      data.slots.forEach((slot) => {
        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = 'demo-time-btn';
        slotBtn.textContent = slot.label;
        slotBtn.disabled = !slot.available;

        slotBtn.addEventListener('click', () => {
          selectedTime = slot.time;
          timeSlotsWrap.querySelectorAll('.demo-time-btn').forEach((b) => b.classList.remove('selected'));
          slotBtn.classList.add('selected');
          selectedSlotLabel.textContent = `${selectedDateLabel.textContent} • ${slot.label} IST`;
          feedbackEl.classList.add('hidden');
          bookingForm.classList.remove('hidden');
          bookingForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });

        timeSlotsWrap.appendChild(slotBtn);
      });
    } catch (err) {
      timeSlotsWrap.innerHTML = `<div class="demo-slots-status">Could not reach server. Please ensure the backend is running.</div>`;
    }
  }

  calPrev.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  calNext.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime) return;

    const payload = {
      name: document.getElementById('demoName').value.trim(),
      email: document.getElementById('demoEmail').value.trim(),
      phone: document.getElementById('demoPhone').value.trim(),
      role: document.getElementById('demoRole').value,
      notes: document.getElementById('demoNotes').value.trim(),
      date: selectedDate,
      time: selectedTime
    };

    if (!payload.name || !payload.email || !payload.phone) {
      feedbackEl.className = 'form-feedback error';
      feedbackEl.textContent = 'Please fill in your name, email, and phone number.';
      feedbackEl.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Scheduling &amp; Generating Meet Link...`;
    feedbackEl.classList.add('hidden');

    try {
      const res = await fetch('/api/book-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok || data.status !== 1) {
        feedbackEl.className = 'form-feedback error';
        feedbackEl.textContent = data.message || 'Could not schedule demo. Please try again.';
        feedbackEl.classList.remove('hidden');
      } else {
        feedbackEl.className = 'form-feedback success';
        feedbackEl.innerHTML = `
          <div><i class="fa-solid fa-circle-check"></i> ${escapeText(data.message)}</div>
          ${data.meetLink ? `<a href="${escapeText(data.meetLink)}" target="_blank" rel="noopener noreferrer" class="demo-meet-badge"><i class="fa-solid fa-video"></i> Join Google Meet</a>` : ''}
        `;
        feedbackEl.classList.remove('hidden');
        bookingForm.reset();
      }
    } catch (err) {
      feedbackEl.className = 'form-feedback error';
      feedbackEl.textContent = 'Network error while booking demo. Please try again.';
      feedbackEl.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Confirm Demo &amp; Send Meet Link</span> <i class="fa-solid fa-video"></i>`;
    }
  });

  triggers.forEach((trigger) => trigger.addEventListener('click', openDemoModal));
  if (closeBtn) closeBtn.addEventListener('click', closeDemoModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDemoModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeDemoModal();
  });
}
