// === Config ===
const PERSON_COLORS = {
  Leon: '#4A90D9',
  Anni: '#E88DAE',
  Ruben: '#F5A623',
  Falcao: '#7B61FF',
  Heike: '#50C878',
  Victor: '#CD853F',
  Maria: '#DC4C64'
};

const WEEKDAYS_DE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS_DE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];

const DUE_DATE = '2026-05-07';

// === State ===
let entries = [];
let currentDate = new Date();

// === DOM Elements ===
const calendarDays = document.getElementById('calendarDays');
const currentMonthEl = document.getElementById('currentMonth');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const todayBtn = document.getElementById('todayBtn');
const entryForm = document.getElementById('entryForm');
const activitySelect = document.getElementById('activity');
const activityCustom = document.getElementById('activityCustom');
const modalOverlay = document.getElementById('modalOverlay');
const modalDate = document.getElementById('modalDate');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');
const upcomingEntries = document.getElementById('upcomingEntries');

// === API ===
async function fetchEntries() {
  const res = await fetch('/api/entries');
  entries = await res.json();
  renderCalendar();
  renderUpcoming();
}

async function createEntry(data) {
  const res = await fetch('/api/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (res.ok) {
    await fetchEntries();
    showToast('Eintrag erstellt! Danke dir! 🎉');
  }
}

async function deleteEntry(id) {
  await fetch(`/api/entries/${id}`, { method: 'DELETE' });
  await fetchEntries();
  showToast('Eintrag gelöscht.');
}

// === Calendar Rendering ===
function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  currentMonthEl.textContent = `${MONTHS_DE[month]} ${year}`;

  // First day of month (adjusted for Monday start)
  const firstDay = new Date(year, month, 1);
  let startDay = firstDay.getDay() - 1;
  if (startDay < 0) startDay = 6;

  // Last day of month
  const lastDay = new Date(year, month + 1, 0).getDate();

  // Previous month days
  const prevMonthLastDay = new Date(year, month, 0).getDate();

  let html = '';

  // Previous month filler days
  for (let i = startDay - 1; i >= 0; i--) {
    const day = prevMonthLastDay - i;
    const date = formatDate(new Date(year, month - 1, day));
    const dayEntries = getEntriesForDate(date);
    html += renderDayCell(day, date, dayEntries, true);
  }

  // Current month days
  for (let d = 1; d <= lastDay; d++) {
    const date = formatDate(new Date(year, month, d));
    const dayEntries = getEntriesForDate(date);
    const isToday = date === formatDate(new Date());
    const isDueDate = date === DUE_DATE;
    html += renderDayCell(d, date, dayEntries, false, isToday, isDueDate);
  }

  // Next month filler days
  const totalCells = startDay + lastDay;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let d = 1; d <= remaining; d++) {
    const date = formatDate(new Date(year, month + 1, d));
    const dayEntries = getEntriesForDate(date);
    html += renderDayCell(d, date, dayEntries, true);
  }

  calendarDays.innerHTML = html;

  // Attach click events to days
  document.querySelectorAll('.calendar-day').forEach(el => {
    el.addEventListener('click', () => openDayModal(el.dataset.date));
  });
}

function renderDayCell(day, date, dayEntries, otherMonth, isToday = false, isDueDate = false) {
  let classes = 'calendar-day';
  if (otherMonth) classes += ' other-month';
  if (isToday) classes += ' today';
  if (isDueDate) classes += ' due-date';

  let entriesHtml = '';
  const maxShow = 3;
  dayEntries.slice(0, maxShow).forEach(e => {
    const color = PERSON_COLORS[e.person] || '#999';
    entriesHtml += `<div class="day-entry" style="background:${color}">${e.person}</div>`;
  });
  if (dayEntries.length > maxShow) {
    entriesHtml += `<div class="day-entry-more">+${dayEntries.length - maxShow} weitere</div>`;
  }
  if (isDueDate) {
    entriesHtml += `<div class="due-date-label">🍼 ET Mila</div>`;
  }

  return `
    <div class="${classes}" data-date="${date}">
      <div class="day-number">${day}</div>
      <div class="day-entries">${entriesHtml}</div>
    </div>
  `;
}

// === Upcoming Entries ===
function renderUpcoming() {
  const today = formatDate(new Date());
  const upcoming = entries
    .filter(e => e.date >= today)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.timeStart || '').localeCompare(b.timeStart || '');
    })
    .slice(0, 8);

  if (upcoming.length === 0) {
    upcomingEntries.innerHTML = `
      <div class="upcoming-empty">
        Noch keine Einträge vorhanden.<br>
        Trag dich ein und hilf Juri eine tolle Zeit zu haben! 🌟
      </div>
    `;
    return;
  }

  upcomingEntries.innerHTML = upcoming.map(e => {
    const color = PERSON_COLORS[e.person] || '#999';
    const dateObj = new Date(e.date + 'T12:00:00');
    const dayName = WEEKDAYS_DE[dateObj.getDay()];
    const dayNum = dateObj.getDate();
    const monthName = MONTHS_DE[dateObj.getMonth()];
    const timeStr = e.timeStart ? `${e.timeStart}${e.timeEnd ? ' – ' + e.timeEnd : ''} Uhr` : '';

    return `
      <div class="upcoming-card">
        <div class="upcoming-color-bar" style="background:${color}"></div>
        <div class="upcoming-info">
          <div class="upcoming-person">${e.person}</div>
          <div class="upcoming-activity">${e.activity}</div>
          <div class="upcoming-date">${dayName}, ${dayNum}. ${monthName}${timeStr ? ' | ' + timeStr : ''}</div>
          ${e.notes ? `<div class="upcoming-notes">${escapeHtml(e.notes)}</div>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

// === Day Modal ===
function openDayModal(date) {
  const dateObj = new Date(date + 'T12:00:00');
  const dayName = WEEKDAYS_DE[dateObj.getDay()];
  const dayNum = dateObj.getDate();
  const monthName = MONTHS_DE[dateObj.getMonth()];
  modalDate.textContent = `${dayName}, ${dayNum}. ${monthName} ${dateObj.getFullYear()}`;

  const dayEntries = getEntriesForDate(date);

  if (dayEntries.length === 0) {
    modalBody.innerHTML = `
      <div class="modal-empty">
        Noch niemand eingetragen für diesen Tag.<br>
        Hast du Zeit? Trag dich ein! 😊
      </div>
    `;
  } else {
    modalBody.innerHTML = dayEntries.map(e => {
      const color = PERSON_COLORS[e.person] || '#999';
      const timeStr = e.timeStart ? `${e.timeStart}${e.timeEnd ? ' – ' + e.timeEnd : ''} Uhr` : '';
      return `
        <div class="modal-entry">
          <div class="modal-entry-color" style="background:${color}"></div>
          <div class="modal-entry-info">
            <div class="modal-entry-person">${e.person}</div>
            <div class="modal-entry-activity">${e.activity}</div>
            ${timeStr ? `<div class="modal-entry-time">${timeStr}</div>` : ''}
            ${e.notes ? `<div class="modal-entry-notes">${escapeHtml(e.notes)}</div>` : ''}
          </div>
          <button class="modal-entry-delete" onclick="handleDelete('${e.id}')" title="Eintrag löschen">🗑️</button>
        </div>
      `;
    }).join('');
  }

  modalOverlay.classList.remove('hidden');
}

function closeDayModal() {
  modalOverlay.classList.add('hidden');
}

async function handleDelete(id) {
  if (confirm('Eintrag wirklich löschen?')) {
    await deleteEntry(id);
    closeDayModal();
  }
}

// === Form Handling ===
entryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const person = document.getElementById('person').value;
  const date = document.getElementById('date').value;
  const timeStart = document.getElementById('timeStart').value;
  const timeEnd = document.getElementById('timeEnd').value;
  let activity = activitySelect.value;
  const notes = document.getElementById('notes').value;

  if (activity === 'other') {
    activity = activityCustom.value;
    if (!activity) {
      activityCustom.focus();
      return;
    }
  }

  await createEntry({ person, date, timeStart, timeEnd, activity, notes });
  entryForm.reset();
  activityCustom.classList.add('hidden');

  // Set default date to today
  document.getElementById('date').value = formatDate(new Date());
});

activitySelect.addEventListener('change', () => {
  if (activitySelect.value === 'other') {
    activityCustom.classList.remove('hidden');
    activityCustom.focus();
  } else {
    activityCustom.classList.add('hidden');
  }
});

// === Navigation ===
prevMonthBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

todayBtn.addEventListener('click', () => {
  currentDate = new Date();
  renderCalendar();
});

modalClose.addEventListener('click', closeDayModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeDayModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDayModal();
});

// === Helpers ===
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getEntriesForDate(date) {
  return entries.filter(e => e.date === date);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// === Init ===
document.getElementById('date').value = formatDate(new Date());
fetchEntries();
