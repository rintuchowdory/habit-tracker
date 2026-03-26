const API = '';
const ICONS  = ['🏃','💪','📚','🧘','💧','🥗','😴','✍️','🎯','🎸','🌿','🧠','☕','🚴','🏊','🎨','🏋️','🧹','💼','🌅'];
const COLORS = ['#F5A623','#06D6A0','#EF476F','#118AB2','#A855F7','#F72585','#4CC9F0','#FF6B35','#FFD166','#06A77D'];

const BADGES = [
  { id:'first',    icon:'🌱', name:'First Step',     desc:'Create your first habit',         check: (h,_) => h.length >= 1 },
  { id:'week',     icon:'🔥', name:'Week Warrior',   desc:'7-day streak on any habit',        check: (h,_) => h.some(x => x.streak >= 7) },
  { id:'month',    icon:'🏆', name:'Monthly Master', desc:'30-day streak on any habit',       check: (h,_) => h.some(x => x.streak >= 30) },
  { id:'five',     icon:'⭐', name:'Five Habits',    desc:'Track 5 habits at once',           check: (h,_) => h.length >= 5 },
  { id:'perfect',  icon:'💎', name:'Perfect Day',    desc:'Complete all habits in one day',   check: (h,_) => h.length > 0 && h.every(x => x.today_done) },
  { id:'comeback', icon:'💪', name:'Comeback Kid',   desc:'Check in after missing a day',     check: (h,_) => h.some(x => x.streak === 1 && x.total_done > 1) },
  { id:'scholar',  icon:'📚', name:'Scholar',        desc:'100 total check-ins',              check: (h,_) => h.reduce((a,x) => a + x.total_done, 0) >= 100 },
  { id:'dedicated',icon:'🎯', name:'Dedicated',      desc:'Best streak of 14 days',           check: (h,_) => h.some(x => x.best_streak >= 14) },
];

let habits = [];
let selectedIcon  = ICONS[0];
let selectedColor = COLORS[0];
let editingId     = null;
let activeTab     = 'today';
let reminders     = JSON.parse(localStorage.getItem('reminders') || '{}');
let notifEnabled  = false;

const $ = id => document.getElementById(id);

// --- Toast ---
let _tt;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_tt);
  _tt = setTimeout(() => el.classList.remove('show'), 2800);
}

// --- Date & Greeting ---
function updateDate() {
  const now  = new Date();
  const hour = now.getHours();
  const g    = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  $('hero-title').textContent = `${g}! 👋`;
  $('header-date').textContent = now.toLocaleDateString('en-US',
    { weekday:'long', month:'long', day:'numeric' });
}

// --- Progress Ring ---
function updateRing() {
  const total  = habits.length;
  const done   = habits.filter(h => h.today_done).length;
  const pct    = total ? Math.round((done / total) * 100) : 0;
  const offset = 314 - (pct / 100) * 314;
  $('ring-fill').style.strokeDashoffset = offset;
  $('ring-pct').textContent  = pct + '%';
  $('pending-count').textContent = total - done;
}

// --- Tabs ---
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p =>
    p.classList.toggle('active', p.id === 'tab-' + tab));
  if (tab === 'stats')    renderStats();
  if (tab === 'achieve')  renderAchievements();
  if (tab === 'notif')    renderNotifications();
}

// --- Render TODAY ---
function renderHabits() {
  const grid = $('habits-grid');
  if (!habits.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🌱</div><p>No habits yet. Create your first one!</p></div>`;
    updateRing(); return;
  }
  grid.innerHTML = habits.map(h => {
    const weekDots = h.week.map((d, i) => {
      const label = ['M','T','W','T','F','S','S'][new Date(d.date + 'T00:00:00').getDay() === 0 ? 6 : new Date(d.date + 'T00:00:00').getDay() - 1];
      const isToday = i === 6;
      return `<div class="week-dot ${d.done?'done':''} ${isToday?'today':''}" title="${d.date}">${label}</div>`;
    }).join('');
    return `
    <div class="habit-card ${h.today_done?'done':''}" style="--card-color:${h.color}" id="card-${h.id}">
      <div class="card-top">
        <div class="habit-icon">${h.icon}</div>
        <div class="habit-info">
          <div class="habit-name">${h.name}</div>
          <div class="habit-meta">
            <span class="streak-badge ${h.streak>=3?'hot':''}">🔥 ${h.streak} day streak</span>
            <span class="freq-badge">${h.frequency}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="edit-btn"   onclick="openEdit(${h.id})" title="Edit">✏️</button>
          <button class="delete-btn" onclick="deleteHabit(${h.id})" title="Delete">🗑</button>
          <button class="check-btn ${h.today_done?'checked':''}" onclick="toggleHabit(${h.id})" title="Check in">
            ${h.today_done ? '✓' : '○'}
          </button>
        </div>
      </div>
      <div class="week-row">
        <span class="week-label">Week</span>
        <div class="week-dots">${weekDots}</div>
      </div>
    </div>`;
  }).join('');
  updateRing();
}

// --- Render STATS ---
function renderStats() {
  const totalDone    = habits.reduce((a, h) => a + h.total_done, 0);
  const bestStreak   = habits.reduce((a, h) => Math.max(a, h.best_streak), 0);
  const todayRate    = habits.length ? Math.round((habits.filter(h=>h.today_done).length / habits.length)*100) : 0;
  const activeCount  = habits.filter(h => h.streak > 0).length;

  $('stats-panel').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-value">${totalDone}</div><div class="stat-label">Total Check-ins</div></div>
      <div class="stat-card"><div class="stat-value">${bestStreak}🔥</div><div class="stat-label">Best Streak</div></div>
      <div class="stat-card"><div class="stat-value">${todayRate}%</div><div class="stat-label">Today's Rate</div></div>
      <div class="stat-card"><div class="stat-value">${activeCount}</div><div class="stat-label">Active Streaks</div></div>
    </div>
    <div class="section-header"><h2>Per Habit Stats</h2></div>
    <div class="habit-stats-list">
      ${habits.map(h => {
        const days  = Math.max(1, Math.ceil((Date.now() - new Date(h.created_at)) / 86400000));
        const rate  = Math.round((h.total_done / days) * 100);
        return `
        <div class="habit-stat-row">
          <div class="hsr-icon">${h.icon}</div>
          <div class="hsr-info">
            <div class="hsr-name">${h.name}</div>
            <div class="hsr-bar-wrap"><div class="hsr-bar" style="width:${Math.min(rate,100)}%;background:${h.color}"></div></div>
            <div class="hsr-numbers">
              <div class="hsr-num">Streak <span>${h.streak}🔥</span></div>
              <div class="hsr-num">Best <span>${h.best_streak}</span></div>
              <div class="hsr-num">Total <span>${h.total_done}</span></div>
              <div class="hsr-num">Rate <span>${Math.min(rate,100)}%</span></div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

// --- Render ACHIEVEMENTS ---
function renderAchievements() {
  $('achieve-panel').innerHTML = `
    <div class="achievements-grid">
      ${BADGES.map(b => {
        const unlocked = b.check(habits, null);
        return `
        <div class="badge-card ${unlocked?'unlocked':'locked'}">
          <div class="badge-icon">${b.icon}</div>
          <div class="badge-name">${b.name}</div>
          <div class="badge-desc">${b.desc}</div>
          ${unlocked ? '<div class="badge-unlocked-lbl">✓ Unlocked</div>' : ''}
        </div>`;
      }).join('')}
    </div>`;
}

// --- Render NOTIFICATIONS ---
function renderNotifications() {
  const panel = $('notif-panel');
  const enabled = Notification.permission === 'granted';
  panel.innerHTML = `
    <div class="notif-bar">
      <div class="notif-info">
        <h4>🔔 Browser Notifications</h4>
        <p>${enabled ? 'Notifications are enabled. Set reminder times below.' : 'Enable notifications to get daily habit reminders.'}</p>
      </div>
      <button class="notif-btn ${enabled?'enabled':''}" id="notif-toggle-btn">
        ${enabled ? '✓ Enabled' : 'Enable Notifications'}
      </button>
    </div>
    ${enabled ? `
    <div class="section-header"><h2>Reminder Times</h2></div>
    <div class="reminder-list">
      ${habits.map(h => `
        <div class="reminder-row">
          <div>
            <div class="reminder-info">${h.icon} ${h.name}</div>
            <div class="reminder-time">${reminders[h.id] ? '⏰ Reminder set: ' + reminders[h.id] : 'No reminder set'}</div>
          </div>
          <div class="reminder-actions">
            <input type="time" class="time-input" id="time-${h.id}" value="${reminders[h.id] || '08:00'}"/>
            <button class="set-btn" onclick="setReminder(${h.id}, '${h.name}')">Set</button>
          </div>
        </div>`).join('')}
    </div>` : ''}`;

  $('notif-toggle-btn')?.addEventListener('click', async () => {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      toast('🔔 Notifications enabled!');
      renderNotifications();
      scheduleAllReminders();
    } else {
      toast('❌ Notifications blocked in browser settings');
    }
  });
}

window.setReminder = (id, name) => {
  const time = $(`time-${id}`)?.value;
  if (!time) return;
  reminders[id] = time;
  localStorage.setItem('reminders', JSON.stringify(reminders));
  toast(`⏰ Reminder set for ${name} at ${time}`);
  renderNotifications();
  scheduleAllReminders();
};

function scheduleAllReminders() {
  if (Notification.permission !== 'granted') return;
  Object.entries(reminders).forEach(([id, time]) => {
    const habit = habits.find(h => h.id == id);
    if (!habit || habit.today_done) return;
    const [h, m] = time.split(':').map(Number);
    const now    = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    const diff = target - now;
    if (diff > 0) {
      setTimeout(() => {
        if (!habit.today_done) {
          new Notification(`🔥 ${habit.icon} ${habit.name}`, {
            body: `Don't break your ${habit.streak}-day streak!`,
            icon: '/favicon.ico'
          });
        }
      }, diff);
    }
  });
}

// --- Toggle Check-in ---
window.toggleHabit = async (id) => {
  try {
    const res  = await fetch(`${API}/checkins/${id}`, { method:'POST' });
    const data = await res.json();
    const h    = habits.find(x => x.id === id);
    if (h) {
      h.today_done = data.done;
      h.week[6].done = data.done;
      if (data.done) { h.streak++; h.total_done++; toast(`🔥 ${h.name} checked!`); }
      else { h.streak = Math.max(0, h.streak-1); h.total_done--; toast(`↩️ Unchecked`); }
    }
    renderHabits();
    checkNewBadges();
  } catch(e) { toast('❌ API error'); }
};

// --- Delete ---
window.deleteHabit = async (id) => {
  if (!confirm('Delete this habit?')) return;
  try {
    await fetch(`${API}/habits/${id}`, { method:'DELETE' });
    habits = habits.filter(h => h.id !== id);
    renderHabits();
    toast('🗑 Habit deleted');
  } catch(e) { toast('❌ Error'); }
};

// --- Edit ---
window.openEdit = (id) => {
  const h = habits.find(x => x.id === id);
  if (!h) return;
  editingId     = id;
  selectedIcon  = h.icon;
  selectedColor = h.color;
  $('habit-name').value = h.name;
  $('modal-title').textContent = 'Edit Habit';
  $('save-btn').textContent    = 'Save Changes ✏️';
  buildIconGrid(); buildColorGrid();
  $('modal-overlay').classList.add('open');
};

// --- Modal ---
function openModal() {
  editingId = null;
  selectedIcon  = ICONS[0];
  selectedColor = COLORS[0];
  $('habit-name').value = '';
  $('modal-title').textContent = 'New Habit';
  $('save-btn').textContent    = 'Create Habit 🔥';
  buildIconGrid(); buildColorGrid();
  $('modal-overlay').classList.add('open');
  $('habit-name').focus();
}
function closeModal() {
  $('modal-overlay').classList.remove('open');
}

function buildIconGrid() {
  $('icon-grid').innerHTML = ICONS.map(i =>
    `<div class="icon-opt ${i===selectedIcon?'selected':''}" onclick="selectIcon('${i}')">${i}</div>`
  ).join('');
}
function buildColorGrid() {
  $('color-grid').innerHTML = COLORS.map(c =>
    `<div class="color-opt ${c===selectedColor?'selected':''}" style="background:${c}" onclick="selectColor('${c}')"></div>`
  ).join('');
}
window.selectIcon  = i => { selectedIcon  = i; buildIconGrid();  };
window.selectColor = c => { selectedColor = c; buildColorGrid(); };

async function saveHabit() {
  const name = $('habit-name').value.trim();
  if (!name) { toast('⚠️ Please enter a name'); return; }
  try {
    if (editingId) {
      const res = await fetch(`${API}/habits/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, icon: selectedIcon, color: selectedColor })
      });
      const updated = await res.json();
      const idx = habits.findIndex(h => h.id === editingId);
      if (idx !== -1) { habits[idx] = { ...habits[idx], ...updated }; }
      toast(`✅ "${name}" updated!`);
    } else {
      const res = await fetch(`${API}/habits/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, icon: selectedIcon, color: selectedColor, frequency: 'daily' })
      });
      const h = await res.json();
      habits.push({ ...h, streak:0, best_streak:0, total_done:0, today_done:false,
        week: Array(7).fill(null).map((_,i) => ({ date:'', done:false })) });
      toast(`✅ "${name}" created!`);
      checkNewBadges();
    }
    renderHabits();
    closeModal();
  } catch(e) { toast('❌ Error saving'); }
}

// --- Badge Notifications ---
let unlockedBadges = JSON.parse(localStorage.getItem('unlockedBadges') || '[]');
function checkNewBadges() {
  BADGES.forEach(b => {
    if (!unlockedBadges.includes(b.id) && b.check(habits, null)) {
      unlockedBadges.push(b.id);
      localStorage.setItem('unlockedBadges', JSON.stringify(unlockedBadges));
      setTimeout(() => toast(`🏆 Badge unlocked: ${b.icon} ${b.name}!`), 500);
    }
  });
}

// --- Load ---
async function loadHabits() {
  try {
    const res = await fetch(`${API}/habits/`);
    habits    = await res.json();
    renderHabits();
    checkNewBadges();
    scheduleAllReminders();
  } catch(e) {
    $('habits-grid').innerHTML = '<div class="loading">⚠️ Could not connect to API</div>';
  }
}

// --- Events ---
$('add-btn').addEventListener('click', openModal);
$('modal-close').addEventListener('click', closeModal);
$('cancel-btn').addEventListener('click', closeModal);
$('save-btn').addEventListener('click', saveHabit);
$('modal-overlay').addEventListener('click', e => { if(e.target===$('modal-overlay')) closeModal(); });
$('habit-name').addEventListener('keydown', e => { if(e.key==='Enter') saveHabit(); });
document.querySelectorAll('.tab-btn').forEach(b =>
  b.addEventListener('click', () => switchTab(b.dataset.tab)));

updateDate();
loadHabits();
setInterval(updateDate, 60000);
