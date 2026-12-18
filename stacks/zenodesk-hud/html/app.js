// ================= PUBLIC-SAFE DEFAULTS =================
const CONFIG = {
  githubUser: 'ZenoScriptz',
  defaultCity: { name: 'Manila', lat: 14.5995, lon: 120.9842 },
  waterGoalL: 3.5,
  sleepHour: 23, // 11:00 PM PHT cutoff
  wakeHour: 6,   // 6:00 AM PHT start
  workoutGoal: 4
};

const HABITS = [
  { id: 'protein', label: '🥩 Protein + Vit C',       sub: 'Balanced meal pair' },
  { id: 'coffee',  label: '☕ 90m Coffee Gap',         sub: 'Space from meals' },
  { id: 'order',   label: '🥗 Fiber → Protein → Carbs', sub: 'Meal eat order' },
  { id: 'posture', label: '🧘 Desk Posture Check',     sub: 'Relax & retract shoulders' }
];

let syncedHealth = null;

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ================= CAROUSEL & DOCK =================
const carousel = document.getElementById('carousel');
const dockBtns = document.querySelectorAll('.dock-btn');

function goToPage(idx) {
  const slide = carousel.querySelector(`[data-page="${idx}"]`);
  if (slide) slide.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  setActiveDock(idx);
}

function setActiveDock(idx) {
  dockBtns.forEach(b => b.classList.toggle('active', Number(b.dataset.dock) === idx));
}

let scrollTimer;
carousel.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const idx = Math.round(carousel.scrollLeft / carousel.clientWidth);
    setActiveDock(idx);
  }, 60);
});

// ================= CLOCK & DAY PROGRESS =================
function updateClock() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', hour12: true
  });
  const [hm, ampm] = timeStr.split(' ');
  document.getElementById('clock-time').textContent = hm;
  document.getElementById('clock-ampm').textContent = ampm;
  document.getElementById('clock-date').textContent = now.toLocaleDateString('en-US', {
    timeZone: 'Asia/Manila', weekday: 'long', month: 'long', day: 'numeric'
  });

  const pht = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const minsNow = pht.getHours() * 60 + pht.getMinutes();
  const minsStart = CONFIG.wakeHour * 60;
  const minsEnd = CONFIG.sleepHour * 60;
  const pct = Math.max(0, Math.min(100, Math.round(((minsNow - minsStart) / (minsEnd - minsStart)) * 100)));

  document.getElementById('day-pct').textContent = `${pct}%`;
  document.getElementById('day-bar').style.width = `${pct}%`;

  const minsLeft = minsEnd - minsNow;
  const cdEl = document.getElementById('sleep-countdown');
  if (minsLeft > 0) {
    cdEl.textContent = `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m until 11:00 PM`;
  } else {
    cdEl.textContent = 'Wind down • Past 11:00 PM cutoff';
  }
}

// ================= DAILY LOCAL STATE (PRIVACY-SAFE) =================
function getTodayKey() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
}

function getWeekKey() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const first = d.getDate() - d.getDay();
  return `${d.getFullYear()}-W${Math.ceil(first / 7)}`;
}

function loadDailyState() {
  try { return JSON.parse(localStorage.getItem(`zeno_daily_${getTodayKey()}`)) || { water: 0, habits: {} }; }
  catch { return { water: 0, habits: {} }; }
}

function saveDailyState(state) {
  localStorage.setItem(`zeno_daily_${getTodayKey()}`, JSON.stringify(state));
}

function renderWater() {
  const s = loadDailyState();
  const pct = Math.min(100, Math.round((s.water / CONFIG.waterGoalL) * 100));
  document.getElementById('water-val').textContent = `${s.water.toFixed(2)}L / ${CONFIG.waterGoalL.toFixed(2)}L`;
  document.getElementById('water-bar').style.width = `${pct}%`;
  document.getElementById('home-hydration-mini').textContent = `💧 Water: ${s.water.toFixed(2)}L / ${CONFIG.waterGoalL}L`;
}

function addWater(liters) {
  const s = loadDailyState();
  s.water = Math.round((s.water + liters) * 100) / 100;
  saveDailyState(s);
  renderWater();
}

function resetWater() {
  const s = loadDailyState();
  s.water = 0;
  saveDailyState(s);
  renderWater();
}

function renderHabits() {
  const s = loadDailyState();
  document.getElementById('habits-list').innerHTML = HABITS.map(h => {
    const done = !!s.habits[h.id];
    return `
      <button onclick="toggleHabit('${h.id}')" class="text-left p-3 rounded-xl border transition active:scale-95 flex flex-col justify-between ${
        done
          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          : 'bg-slate-900/70 border-white/10 text-slate-200'
      }">
        <div class="flex justify-between items-center w-full">
          <span class="text-sm font-semibold">${h.label}</span>
          <span class="text-xs">${done ? '✅' : '○'}</span>
        </div>
        <span class="text-[11px] text-slate-400 mt-1">${h.sub}</span>
      </button>`;
  }).join('');
}

function toggleHabit(id) {
  const s = loadDailyState();
  s.habits[id] = !s.habits[id];
  saveDailyState(s);
  renderHabits();
}

function renderWorkout() {
  const count = Number(localStorage.getItem(`zeno_workout_${getWeekKey()}`) || 0);
  const pct = Math.min(100, Math.round((count / CONFIG.workoutGoal) * 100));
  document.getElementById('workout-label').textContent = `${count}/${CONFIG.workoutGoal}`;
  document.getElementById('workout-bar').style.width = `${pct}%`;
}

function incrementWorkout() {
  const wKey = `zeno_workout_${getWeekKey()}`;
  const next = (Number(localStorage.getItem(wKey) || 0) + 1) % (CONFIG.workoutGoal + 1);
  localStorage.setItem(wKey, next);
  renderWorkout();
}

// ================= HEALTH SYNC + LOCAL WATCH METRICS =================
function getCoros() {
  try { return JSON.parse(localStorage.getItem('zeno_coros')) || {}; }
  catch { return {}; }
}

function renderCoros() {
  const c = getCoros();
  const h = syncedHealth || {};

  const rhr = c.rhr || (h.rhr != null ? Math.round(Number(h.rhr)) : '--');
  const steps = h.steps != null ? Math.round(Number(h.steps)).toLocaleString() : '--';
  const sleep = h.sleep != null ? `${Number(h.sleep).toFixed(1)}h` : '--';
  const kcalNum = h.kcal != null ? Math.round(Number(h.kcal)) : null;
  const kcal = kcalNum != null ? `${kcalNum} kcal` : '-- kcal';
  const hrv = c.hrv || (h.hrv != null ? Math.round(Number(h.hrv)) : '--');
  const fit = c.fit || (h.fitness != null ? Math.round(Number(h.fitness)) : '--');
  const vo2fit = (c.vo2 || fit !== '--') ? `${c.vo2 || '--'} / ${fit}` : '--';

  document.getElementById('home-rhr').textContent = rhr;
  document.getElementById('home-steps').textContent = steps;
  document.getElementById('home-sleep').textContent = sleep;
  document.getElementById('home-hrv').textContent = hrv;
  document.getElementById('home-kcal').textContent = kcal;
  document.getElementById('health-sync-badge').textContent = h.syncedAt ? `Synced ${h.syncedAt}` : (c.note || 'Tap to update');

  document.getElementById('c-rhr').textContent = rhr;
  document.getElementById('c-steps').textContent = steps;
  document.getElementById('c-sleep').textContent = sleep;
  document.getElementById('c-kcal').textContent = kcalNum != null ? kcalNum : '--';
  document.getElementById('c-hrv').textContent = hrv;
  document.getElementById('c-vo2fit').textContent = vo2fit;
  document.getElementById('c-note').textContent = c.note || 'Tap Edit to set';
  document.getElementById('health-last-sync').textContent = h.syncedAt
    ? `Health synced ${h.syncedAt} • Watch local`
    : 'Apple Health + Local Watch';
}

function toggleCorosEdit() {
  const form = document.getElementById('coros-form');
  const view = document.getElementById('coros-view');
  const c = getCoros();
  document.getElementById('in-rhr').value = c.rhr || '';
  document.getElementById('in-hrv').value = c.hrv || '';
  document.getElementById('in-vo2').value = c.vo2 || '';
  document.getElementById('in-fit').value = c.fit || '';
  document.getElementById('in-note').value = c.note || '';
  form.classList.toggle('hidden');
  view.classList.toggle('hidden');
}

function saveCoros() {
  localStorage.setItem('zeno_coros', JSON.stringify({
    rhr: document.getElementById('in-rhr').value.trim(),
    hrv: document.getElementById('in-hrv').value.trim(),
    vo2: document.getElementById('in-vo2').value.trim(),
    fit: document.getElementById('in-fit').value.trim(),
    note: document.getElementById('in-note').value.trim(),
  }));
  renderCoros();
  toggleCorosEdit();
}

// ================= LIVE ZENOCORE VITALS (/data/vitals.json) =================
async function loadVitals() {
  try {
    const res = await fetch(`/data/vitals.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const v = await res.json();

    const isDischarging = v.batt_status === 'Discharging';
    const tempColor = v.temp_c >= 80 ? 'text-rose-400' : v.temp_c >= 65 ? 'text-amber-400' : 'text-emerald-400';

    // Header pill
    const pill = document.getElementById('header-node-pill');
    const dot = document.getElementById('header-node-dot');
    const pillTxt = document.getElementById('header-node-text');
    if (isDischarging) {
      pill.className = 'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30';
      dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping';
      pillTxt.textContent = `ON BATT ${v.batt_pct}%`;
    } else {
      pill.className = 'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse';
      pillTxt.textContent = `zenocore • ${v.temp_c}°C`;
    }

    // Home card
    document.getElementById('vital-cpu').textContent = `CPU ${v.cpu_pct}%`;
    const tEl = document.getElementById('vital-temp');
    tEl.textContent = `${v.temp_c}°C`;
    tEl.className = `font-semibold ${tempColor}`;
    document.getElementById('vital-ram').textContent = `${v.ram_pct}%`;
    document.getElementById('vital-ups').textContent = `${v.batt_pct}% • ${isDischarging ? 'BATT' : 'AC'}`;

    // Ops page
    document.getElementById('ops-uptime').textContent = `zenocore • Up ${v.uptime} • ${v.updated_at}`;
    document.getElementById('ops-ram').textContent = `RAM ${v.ram_pct}% (${v.ram_used_gb}/${v.ram_total_gb}G)`;
    document.getElementById('ops-nvme').textContent = `NVMe ${v.nvme_used} / ${v.nvme_total} (${v.nvme_pct}%)`;
    document.getElementById('ops-cpu').textContent = `CPU Load: ${v.cpu_pct}%`;
    document.getElementById('ops-hdd').textContent = `${v.hdd_used} / ${v.hdd_total}`;
    document.getElementById('ops-hdd-sub').textContent = `storage-1tb • ${v.hdd_pct}% used`;
    document.getElementById('ops-batt').textContent = `UPS ${v.batt_pct}% (${v.batt_status})`;
    document.getElementById('ops-temp').textContent = `CPU Temp: ${v.temp_c}°C`;
  } catch {
    document.getElementById('header-node-text').textContent = 'zenocore';
  }
}

// ================= LIVE UPTIME KUMA (/api/kuma/*) =================
async function loadKuma() {
  try {
    const [metaRes, hbRes] = await Promise.all([
      fetch('/api/kuma/status', { cache: 'no-store' }),
      fetch('/api/kuma/hb', { cache: 'no-store' })
    ]);
    if (!metaRes.ok || !hbRes.ok) throw new Error('kuma');
    const meta = await metaRes.json();
    const hb = await hbRes.json();

    const monitors = (meta.publicGroupList || []).flatMap(g => g.monitorList || []);
    if (!monitors.length) throw new Error('empty');

    document.getElementById('kuma-monitors').innerHTML = monitors.slice(0, 6).map(m => {
      const list = (hb.heartbeatList || {})[String(m.id)] || [];
      const latest = list[list.length - 1] || {};
      const upRatio = (hb.uptimeList || {})[`${m.id}_24`];
      const upPct = upRatio != null ? `${(upRatio * 100).toFixed(1)}%` : '--';
      const isUp = latest.status === 1;
      const ping = latest.ping != null ? `${Math.round(latest.ping)}ms` : '--';

      return `
        <div class="bento-card p-3 flex items-center justify-between">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0 ${isUp ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]' : 'bg-rose-500'}"></span>
            <div class="truncate">
              <div class="text-sm font-semibold text-white truncate">${escapeHtml(m.name)}</div>
              <div class="text-[11px] text-slate-400">24h Uptime: ${upPct}</div>
            </div>
          </div>
          <span class="text-xs font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'} shrink-0 ml-2">${ping}</span>
        </div>`;
    }).join('');
  } catch {
    document.getElementById('kuma-monitors').innerHTML =
      `<div class="bento-card p-3 text-xs text-slate-400 col-span-3">Uptime Kuma status unavailable (verify "homelab" status page).</div>`;
  }
}

// ================= PRIVATE CITY SETTINGS & WEATHER =================
function getSavedCity() {
  try { return JSON.parse(localStorage.getItem('zeno_city')) || CONFIG.defaultCity; }
  catch { return CONFIG.defaultCity; }
}

function toggleSettings() {
  const modal = document.getElementById('settings-modal');
  document.getElementById('in-city').value = getSavedCity().name;
  modal.classList.toggle('hidden');
}

async function saveCitySetting() {
  const query = document.getElementById('in-city').value.trim();
  if (!query) return;
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`);
    const data = await res.json();
    if (data.results && data.results.length) {
      const r = data.results[0];
      localStorage.setItem('zeno_city', JSON.stringify({ name: r.name, lat: r.latitude, lon: r.longitude }));
      toggleSettings();
      loadWeather();
    } else {
      alert('City not found — try another spelling.');
    }
  } catch {
    alert('Could not reach weather geocoding.');
  }
}

const WMO_MAP = {
  0: ['☀️', 'Clear Sky'], 1: ['🌤️', 'Mostly Clear'], 2: ['⛅', 'Partly Cloudy'], 3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Foggy'], 51: ['🌦️', 'Light Drizzle'], 61: ['🌧️', 'Rain'], 63: ['🌧️', 'Moderate Rain'],
  65: ['⛈️', 'Heavy Rain'], 80: ['🌦️', 'Rain Showers'], 95: ['⛈️', 'Thunderstorm']
};

async function loadWeather() {
  const city = getSavedCity();
  document.getElementById('weather-city').textContent = city.name;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FManila`;
    const res = await fetch(url);
    const data = await res.json();
    const cur = data.current;
    const [icon, desc] = WMO_MAP[cur.weather_code] || ['⛅', 'Cloudy'];
    document.getElementById('weather-icon').textContent = icon;
    document.getElementById('weather-temp').textContent = `${Math.round(cur.temperature_2m)}°`;
    document.getElementById('weather-desc').textContent = desc;
    document.getElementById('weather-hum').textContent = `${cur.relative_humidity_2m}%`;
    document.getElementById('weather-hl').textContent = `H ${Math.round(data.daily.temperature_2m_max[0])}°  L ${Math.round(data.daily.temperature_2m_min[0])}°`;
  } catch {
    document.getElementById('weather-desc').textContent = 'Offline';
  }
}

// ================= GITHUB HEATMAP =================
// ================= GITHUB HEATMAP =================
async function loadGitHub(force = false) {
  const colors = ['#1E293B', '#064E3B', '#047857', '#10B981', '#34D399'];
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const draw = (days, total) => {
    const weeks = Math.ceil(days.length / 7);
    let lastM = '';
    const monthCells = [];
    for (let w = 0; w < weeks; w++) {
      const mIdx = Number((days[w * 7]?.date || '').slice(5, 7)) - 1;
      const mStr = mIdx >= 0 ? monthNames[mIdx] : '';
      monthCells.push(`<span class="text-[9px] text-slate-400 leading-none">${mStr !== lastM ? mStr : ''}</span>`);
      lastM = mStr;
    }

    // Calculate today's commits & active streak
    const todayCount = days[days.length - 1]?.count || 0;
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].count > 0) streak++;
      else if (i === days.length - 1) continue;
      else break;
    }

    const gridWrap = document.getElementById('gh-grid');
    gridWrap.className = 'flex-1 min-w-0 overflow-hidden flex flex-col justify-center gap-1.5';
    gridWrap.innerHTML = `
      <div class="pl-4" style="display:grid;grid-template-columns:repeat(${weeks},10px);gap:3px;">${monthCells.join('')}</div>
      <div class="flex items-start gap-1">
        <div class="grid grid-rows-7 gap-[3px] text-[8px] text-slate-500 leading-[10px] w-3 shrink-0">
          <span></span><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span>
        </div>
        <div class="gh-grid">
          ${days.map(d => `<div class="gh-cell" style="background:${colors[d.level] || colors[0]}" title="${d.date}: ${d.count} commits"></div>`).join('')}
        </div>
      </div>`;

    document.getElementById('gh-total').innerHTML = `${total.toLocaleString()}<div class="text-[10px] font-normal text-slate-400 mt-0.5">Today: ${todayCount} • ${streak}d streak</div>`;
  };

  let cached = null;
  try { cached = JSON.parse(localStorage.getItem('zeno_gh_cache')); } catch {}
  if (cached && cached.total > 0) draw(cached.days, cached.total);
  if (!force && cached && (Date.now() - cached.ts < 7200000) && cached.total > 0) return;

  try {
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${CONFIG.githubUser}?y=last`);
    const data = await res.json();
    let days = (data.contributions || []).slice(-140);
    let total = data.total?.lastYear ?? 0;

    if (total === 0) {
      const reposRes = await fetch(`https://api.github.com/users/${CONFIG.githubUser}/repos?sort=pushed&per_page=5`);
      if (!reposRes.ok) return;
      const repos = await reposRes.json();
      if (!Array.isArray(repos)) return;

      const counts = {};
      await Promise.all(repos.map(async r => {
        const cRes = await fetch(`https://api.github.com/repos/${CONFIG.githubUser}/${r.name}/commits?per_page=100`);
        if (!cRes.ok) return;
        const commits = await cRes.json();
        if (Array.isArray(commits)) {
          commits.forEach(c => {
            const d = (c.commit?.author?.date || '').slice(0, 10);
            if (d) counts[d] = (counts[d] || 0) + 1;
          });
        }
      }));
      const sum = Object.values(counts).reduce((a, b) => a + b, 0);
      if (sum === 0) return;
      total = sum;
      days = days.map(d => {
        const n = counts[d.date] || 0;
        const lvl = n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4;
        return { date: d.date, count: n, level: lvl };
      });
    }

    localStorage.setItem('zeno_gh_cache', JSON.stringify({ ts: Date.now(), total, days }));
    draw(days, total);
  } catch {
    if (!cached) document.getElementById('gh-total').textContent = 'ERR';
  }
}

// ================= MEMOS + #hud-health PARSER =================
function timeAgo(ts) {
  if (!ts) return '';
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (diff < 60) return `${Math.max(1, diff)}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

async function loadMemos() {
  try {
    const res = await fetch('/api/memos?pageSize=25', { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.memos || []);

    // Extract latest #hud-health sync payload
    const healthMemo = list.find(m => (m.content || '').trim().toLowerCase().startsWith('#hud-health'));
    if (healthMemo) {
      try {
        const jsonPart = healthMemo.content.replace(/^#hud-health\s*/i, '').trim();
        const parsed = JSON.parse(jsonPart);
        syncedHealth = { ...parsed, syncedAt: timeAgo(healthMemo.createTime || healthMemo.displayTime) };
        renderCoros();
      } catch {}
    }

    // Filter out #hud-health from visible Second Brain feed
    const visible = list.filter(m => !(m.content || '').trim().toLowerCase().startsWith('#hud-health'));

    if (!visible.length) {
      document.getElementById('home-memo-text').textContent = 'No memos yet — send one via Quick Memo!';
      document.getElementById('memos-feed').innerHTML = `<div class="bento-card p-4 text-sm text-slate-400">No memos yet.</div>`;
      return;
    }

    const latest = visible[0];
    document.getElementById('home-memo-text').textContent = (latest.content || '').replace(/\n/g, ' ');
    document.getElementById('home-memo-time').textContent = timeAgo(latest.createTime || latest.displayTime);

    document.getElementById('memos-feed').innerHTML = visible.map(m => `
      <div class="bento-card p-4 flex flex-col justify-between gap-2">
        <p class="text-sm text-slate-100 whitespace-pre-line leading-relaxed">${escapeHtml(m.content)}</p>
        <div class="text-[11px] text-slate-500">${timeAgo(m.createTime || m.displayTime)}</div>
      </div>`).join('');
  } catch {
    document.getElementById('home-memo-text').textContent = 'Memos unreachable (check :5230)';
  }
}

// ================= NETWORK PING & OPS LINKS =================
async function measureLatency() {
  const t0 = performance.now();
  try {
    await fetch('https://api.github.com/zen', { mode: 'no-cors', cache: 'no-store' });
    const ms = Math.round(performance.now() - t0);
    document.getElementById('ping-ms').textContent = ms;
    document.getElementById('ping-status').textContent = ms < 150 ? 'Fiber OK' : 'High Latency';
  } catch {
    document.getElementById('ping-ms').textContent = '--';
    document.getElementById('ping-status').textContent = 'Offline';
  }
}

function renderOpsLinks() {
  const host = window.location.hostname;
  const isHttps = window.location.protocol === 'https:';
  const proto = isHttps ? 'https:' : 'http:';
  const n8nPort = isHttps ? '8443' : '5678';

  const services = [
    { name: 'Proxmox', icon: '⚡', url: `https://${host}:8006`, sub: 'Hypervisor' },
    { name: 'Uptime Kuma', icon: '🟢', url: `${proto}//${host}:3001`, sub: 'Monitors' },
    { name: 'Memos', icon: '🧠', url: `${proto}//${host}:5230`, sub: 'Second Brain' },
    { name: 'n8n', icon: '🔁', url: `${proto}//${host}:${n8nPort}`, sub: 'Automations' },
    { name: 'Glance', icon: '📰', url: `${proto}//${host}:8080`, sub: 'Feeds' }
  ];

  document.getElementById('ops-links').innerHTML = services.map(s => `
    <a href="${s.url}" target="_blank" class="bento-card p-4 flex flex-col items-center justify-center gap-1.5 hover:border-emerald-500/40 active:scale-95 transition">
      <span class="text-2xl">${s.icon}</span>
      <span class="text-sm font-bold text-white">${s.name}</span>
      <span class="text-[11px] text-slate-400">${s.sub}</span>
    </a>`).join('');
}

// ================= INIT =================
updateClock();
renderWater();
renderHabits();
renderWorkout();
renderCoros();
renderOpsLinks();
loadVitals();
loadKuma();
loadWeather();
loadGitHub();
loadMemos();
measureLatency();

setInterval(updateClock, 15000);
setInterval(measureLatency, 30000);
setInterval(loadVitals, 60000);
setInterval(loadKuma, 60000);
setInterval(loadMemos, 120000);
setInterval(loadWeather, 600000);
setInterval(loadGitHub, 1800000);