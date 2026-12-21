// ================= PUBLIC-SAFE DEFAULTS =================
const CONFIG = {
  githubUser: 'ZenoScriptz',
  defaultCity: { name: 'Manila', lat: 14.5995, lon: 120.9842 },
  waterGoalL: 3.5,
  sleepHour: 23,
  wakeHour: 6,
  workoutGoal: 4
};

let syncedHealth = null;
let cachedMemos = [];
let activeBrainTag = 'all';
let eriAudio = null;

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
  cdEl.textContent = minsLeft > 0
    ? `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m until 11:00 PM`
    : 'Wind down • Past 11:00 PM cutoff';
}

// ================= DAILY LOCAL STATE =================
function getTodayKey() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
}

function getWeekKey() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const first = d.getDate() - d.getDay();
  return `${d.getFullYear()}-W${Math.ceil(first / 7)}`;
}

function loadDailyState() {
  try { return JSON.parse(localStorage.getItem(`zeno_daily_${getTodayKey()}`)) || { water: 0, pomo: 0 }; }
  catch { return { water: 0, pomo: 0 }; }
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

// ================= DESK POMODORO TIMER =================
let pomo = { total: 25 * 60, left: 25 * 60, mode: 'FOCUS', running: false, timer: null };

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.52);
    });
  } catch {}
}

function renderPomodoro() {
  const m = String(Math.floor(pomo.left / 60)).padStart(2, '0');
  const s = String(pomo.left % 60).padStart(2, '0');
  document.getElementById('pomo-time').textContent = `${m}:${s}`;

  const donePct = pomo.total > 0 ? Math.round(((pomo.total - pomo.left) / pomo.total) * 100) : 0;
  document.getElementById('pomo-bar').style.width = `${donePct}%`;

  const modeEl = document.getElementById('pomo-mode');
  modeEl.textContent = pomo.running ? pomo.mode : (pomo.left === 0 ? 'DONE!' : 'READY');
  modeEl.className = pomo.mode === 'BREAK'
    ? 'text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-icecyan'
    : 'text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400';

  document.getElementById('pomo-toggle').textContent = pomo.running ? 'Pause' : 'Start';
  const sessions = loadDailyState().pomo || 0;
  document.getElementById('pomo-sessions').textContent = `${sessions} session${sessions === 1 ? '' : 's'} today`;
}

function setPomodoro(mins, mode) {
  clearInterval(pomo.timer);
  pomo = { total: mins * 60, left: mins * 60, mode, running: false, timer: null };
  document.getElementById('pomo-note').textContent = mode === 'BREAK'
    ? 'Break sprint — hydrate & relax your shoulders.'
    : 'Focus sprint ready — hit Start to lock in.';
  renderPomodoro();
}

function togglePomodoro() {
  if (pomo.running) {
    clearInterval(pomo.timer);
    pomo.running = false;
    renderPomodoro();
    return;
  }
  if (pomo.left <= 0) pomo.left = pomo.total;
  pomo.running = true;
  renderPomodoro();

  pomo.timer = setInterval(() => {
    pomo.left--;
    if (pomo.left <= 0) {
      pomo.left = 0;
      pomo.running = false;
      clearInterval(pomo.timer);
      playChime();
      if (pomo.mode !== 'BREAK') {
        const st = loadDailyState();
        st.pomo = (st.pomo || 0) + 1;
        saveDailyState(st);
        document.getElementById('pomo-note').textContent = '✅ Sprint complete! Sip water & take a 5m break.';
      } else {
        document.getElementById('pomo-note').textContent = '⚡ Break over — ready for your next sprint!';
      }
    }
    renderPomodoro();
  }, 1000);
}

function resetPomodoro() {
  clearInterval(pomo.timer);
  pomo.running = false;
  pomo.left = pomo.total;
  renderPomodoro();
}

// ================= HEALTH SYNC + 7-DAY TREND CHART =================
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
  document.getElementById('home-kcal').textContent = kcalNum != null ? kcal : (fit !== '--' ? `Fitness ${fit}` : '--');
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
    : 'COROS + Intervals.icu';
}

function renderHealthChart(healthEntries) {
  const el = document.getElementById('health-chart');
  if (!el) return;
  const days = healthEntries.slice(-7);
  if (!days.length) {
    el.textContent = 'Collecting daily syncs...';
    return;
  }

  const W = 280, H = 96, padX = 28, padT = 18, padB = 18;
  const plotH = H - padT - padB;
  const stepX = days.length > 1 ? (W - padX * 2) / (days.length - 1) : 0;

  const hrvs = days.map(d => Number(d.hrv)).filter(n => !Number.isNaN(n) && n > 0);
  const minHrv = hrvs.length ? Math.min(...hrvs) - 10 : 30;
  const maxHrv = hrvs.length ? Math.max(...hrvs) + 10 : 110;
  const hrvSpan = Math.max(10, maxHrv - minHrv);

  const bars = days.map((d, i) => {
    const cx = days.length === 1 ? W / 2 : padX + i * stepX;
    const sleepH = d.sleep ? Math.min(1, Number(d.sleep) / 9) * plotH : 0;
    const y = padT + plotH - sleepH;
    const sTxt = d.sleep ? `${Number(d.sleep).toFixed(1)}h` : '';
    return `
      <rect x="${(cx - 10).toFixed(1)}" y="${y.toFixed(1)}" width="20" height="${Math.max(3, sleepH).toFixed(1)}" rx="4" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" stroke-width="1" />
      <text x="${cx.toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-weight="600">${sTxt}</text>
      <text x="${cx.toFixed(1)}" y="${H - 4}" text-anchor="middle" fill="#94A3B8" font-size="9">${d.label}</text>`;
  }).join('');

  const pts = [];
  const dots = [];
  days.forEach((d, i) => {
    if (!d.hrv) return;
    const cx = days.length === 1 ? W / 2 : padX + i * stepX;
    const cy = padT + plotH - ((Number(d.hrv) - minHrv) / hrvSpan) * plotH;
    pts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
    dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="#10B981" stroke="#0B0F14" stroke-width="1.2" />`);
  });

  const line = pts.length > 1
    ? `<polyline fill="none" stroke="#10B981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />`
    : '';

  el.innerHTML = `<svg class="w-full h-full max-h-28" viewBox="0 0 ${W} ${H}">${bars}${line}${dots.join('')}</svg>`;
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

// ================= LIVE ZENOCORE VITALS, GAUGES & SPARKLINES =================
function setGauge(id, pct, color) {
  const el = document.getElementById(id);
  if (!el) return;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  el.style.strokeDashoffset = (251.2 - (clamped / 100) * 251.2).toFixed(1);
  if (color) el.setAttribute('stroke', color);
}

function renderVitalsSpark(id, arr, color) {
  const el = document.getElementById(id);
  if (!el || arr.length < 2) return;
  const W = 120, H = 20;
  const min = Math.max(0, Math.min(...arr) - 5);
  const max = Math.min(100, Math.max(...arr) + 5);
  const span = Math.max(5, max - min);
  const pts = arr.map((v, i) => {
    const x = ((i / (arr.length - 1)) * W).toFixed(1);
    const y = (H - 2 - ((v - min) / span) * (H - 4)).toFixed(1);
    return `${x},${y}`;
  }).join(' ');
  el.innerHTML = `<svg class="w-full h-5" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="${pts}" /></svg>`;
}

async function loadVitals() {
  try {
    const res = await fetch(`/data/vitals.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const v = await res.json();

    let hist = [];
    try { hist = JSON.parse(localStorage.getItem('zeno_vitals_hist')) || []; } catch {}
    hist.push({ cpu: Number(v.cpu_pct) || 0, ram: Number(v.ram_pct) || 0 });
    hist = hist.slice(-20);
    localStorage.setItem('zeno_vitals_hist', JSON.stringify(hist));

    const isDischarging = v.batt_status === 'Discharging';
    const tempColor = v.temp_c >= 80 ? 'text-rose-400' : v.temp_c >= 65 ? 'text-amber-400' : 'text-emerald-400';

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

    document.getElementById('vital-cpu').textContent = `CPU ${v.cpu_pct}%`;
    const tEl = document.getElementById('vital-temp');
    tEl.textContent = `${v.temp_c}°C`;
    tEl.className = `font-semibold ${tempColor}`;
    document.getElementById('vital-ram').textContent = `${v.ram_pct}%`;
    document.getElementById('vital-ups').textContent = `${v.batt_pct}% • ${isDischarging ? 'BATT' : 'AC'}`;

    document.getElementById('ops-uptime').textContent = `zenocore • Up ${v.uptime} • ${v.updated_at}`;
    const tBadge = document.getElementById('ops-temp-badge');
    tBadge.textContent = `${v.temp_c}°C`;
    tBadge.className = tempColor;
    document.getElementById('ops-cpu-pct').textContent = `${v.cpu_pct}%`;
    setGauge('gauge-cpu', Math.max(v.cpu_pct, 3), v.cpu_pct >= 85 ? '#FB7185' : '#38BDF8');
    renderVitalsSpark('cpu-spark', hist.map(h => h.cpu), '#38BDF8');

    document.getElementById('ops-ram-pct').textContent = `${v.ram_pct}%`;
    document.getElementById('ops-ram-sub').textContent = `${v.ram_used_gb}/${v.ram_total_gb}G`;
    setGauge('gauge-ram', v.ram_pct, v.ram_pct >= 85 ? '#FBBF24' : '#10B981');
    renderVitalsSpark('ram-spark', hist.map(h => h.ram), '#10B981');

    document.getElementById('ops-nvme-pct').textContent = `${v.nvme_pct}%`;
    document.getElementById('ops-nvme-sub').textContent = `${v.nvme_used} / ${v.nvme_total}`;
    setGauge('gauge-nvme', v.nvme_pct, v.nvme_pct >= 85 ? '#FB7185' : '#A78BFA');
    document.getElementById('ops-hdd-sub').textContent = `${v.hdd_used} / ${v.hdd_total} (${v.hdd_pct}%)`;
    document.getElementById('ops-hdd-bar').style.width = `${Math.max(v.hdd_pct, 2)}%`;

    document.getElementById('ops-ups-pct').textContent = `${v.batt_pct}%`;
    document.getElementById('ops-ups-sub').textContent = `${v.batt_status} • ≤15% cut`;
    setGauge('gauge-ups', v.batt_pct, isDischarging ? '#FBBF24' : '#10B981');
  } catch {
    document.getElementById('header-node-text').textContent = 'zenocore';
  }
}

// ================= LIVE UPTIME KUMA + PING SPARKLINES =================
function buildSparkline(list, isUp) {
  const pings = list.slice(-16).map(h => Number(h.ping)).filter(n => !Number.isNaN(n) && n > 0);
  if (pings.length < 2) return '';
  const min = Math.min(...pings), max = Math.max(...pings);
  const span = Math.max(1, max - min);
  const pts = pings.map((p, i) => {
    const x = Math.round((i / (pings.length - 1)) * 68);
    const y = Math.round(18 - ((p - min) / span) * 14);
    return `${x},${y}`;
  }).join(' ');
  const stroke = isUp ? '#10B981' : '#FB7185';
  return `<svg class="w-16 h-5 shrink-0" viewBox="0 0 68 20"><polyline fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}" /></svg>`;
}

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
        <div class="bento-card p-2.5 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full shrink-0 ${isUp ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]' : 'bg-rose-500'}"></span>
            <div class="truncate">
              <div class="text-xs font-semibold text-white truncate">${escapeHtml(m.name)}</div>
              <div class="text-[10px] text-slate-400">24h: ${upPct}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${buildSparkline(list, isUp)}
            <span class="text-xs font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'}">${ping}</span>
          </div>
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

// ================= SECOND BRAIN RENDERER + ERI FROSTED OVERLAY =================
function timeAgo(ts) {
  if (!ts) return '';
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (diff < 60) return `${Math.max(1, diff)}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

function formatMemoHtml(text) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/(^|\s)(#[a-zA-Z0-9_-]+)/g, '$1<span class="px-1.5 py-0.5 rounded bg-sky-500/15 text-icecyan text-[11px] font-medium">$2</span>')
    .replace(/(^|\n)(Next:.*)/g, '$1<span class="text-emerald-400 font-medium">$2</span>');
}

function renderGoalsHtml(text) {
  return String(text || '').split('\n').map(line => {
    const t = line.trim();
    if (!t) return '';
    if (t.startsWith('## ')) return `<div class="text-xs font-bold text-emerald-400 uppercase tracking-wider pt-2">${escapeHtml(t.slice(3))}</div>`;
    if (t.startsWith('# ')) return `<div class="text-sm font-bold text-white">${escapeHtml(t.slice(2))}</div>`;
    if (t.startsWith('- ') || /^\d+\.\s/.test(t)) {
      return `<div class="flex items-start gap-1.5 pl-1"><span class="text-icecyan">•</span><span>${formatMemoHtml(t.replace(/^-\s*/, ''))}</span></div>`;
    }
    return `<div class="text-slate-300">${formatMemoHtml(t)}</div>`;
  }).join('');
}

function setBrainFilter(tag) {
  activeBrainTag = tag;
  document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tag === tag);
  });
  renderBrain();
}

function renderBrain() {
  const goalsMemo = cachedMemos.find(m => /#(goals|roadmap)\b/i.test(m.content || ''));
  document.getElementById('goals-spotlight').innerHTML = goalsMemo
    ? renderGoalsHtml(goalsMemo.content)
    : `<div class="text-slate-400">No #goals note yet — send one to Eri!</div>`;

  const feedList = cachedMemos.filter(m => {
    if (goalsMemo && m.name === goalsMemo.name) return false;
    if (activeBrainTag === 'all') return true;
    return (m.content || '').toLowerCase().includes(activeBrainTag);
  });

  document.getElementById('memos-feed').innerHTML = feedList.length
    ? feedList.map(m => `
      <div class="bento-card p-3.5 flex flex-col gap-1.5">
        <p class="text-sm text-slate-100 whitespace-pre-line leading-snug">${formatMemoHtml(m.content)}</p>
        <div class="text-[11px] text-slate-500">${timeAgo(m.createTime || m.displayTime)}</div>
      </div>`).join('')
    : `<div class="bento-card p-4 text-sm text-slate-400">No memos match ${escapeHtml(activeBrainTag)}.</div>`;
}

async function loadMemos() {
  try {
    const res = await fetch('/api/memos?pageSize=100', { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.memos || []);

    const byDate = {};
    list.forEach(m => {
      if (!(m.content || '').trim().toLowerCase().startsWith('#hud-health')) return;
      try {
        const parsed = JSON.parse(m.content.replace(/^#hud-health\s*/i, '').trim());
        const dt = new Date(m.createTime || m.displayTime);
        const dayKey = dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
        const label = dt.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', weekday: 'short' });
        if (!byDate[dayKey] && (parsed.sleep != null || parsed.hrv != null)) {
          byDate[dayKey] = { dayKey, label, ...parsed };
        }
        if (!syncedHealth) syncedHealth = { ...parsed, syncedAt: timeAgo(m.createTime || m.displayTime) };
      } catch {}
    });

    renderCoros();
    renderHealthChart(Object.values(byDate).sort((a, b) => a.dayKey.localeCompare(b.dayKey)));

    cachedMemos = list.filter(m => {
      const txt = (m.content || '').trim();
      if (!txt || txt.toLowerCase().startsWith('#hud-health')) return false;
      const bodyWithoutTags = txt.replace(/#[a-zA-Z0-9_-]+/g, '').trim();
      return bodyWithoutTags.length > 0;
    });

    const latest = cachedMemos.find(m => !/#(goals|roadmap)\b/i.test(m.content)) || cachedMemos[0];
    if (latest) {
      document.getElementById('home-memo-text').textContent = latest.content.replace(/#{1,3}\s/g, '').replace(/\n/g, ' ');
      document.getElementById('home-memo-time').textContent = timeAgo(latest.createTime || latest.displayTime);
    } else {
      document.getElementById('home-memo-text').textContent = 'No memos yet — ask Eri or use Quick Memo!';
    }

    renderBrain();
  } catch {
    document.getElementById('home-memo-text').textContent = 'Memos unreachable (check :5230)';
  }
}

function isAutoSpeak() {
  return localStorage.getItem('zeno_eri_autospeak') === '1';
}

function renderAutoSpeakBtn() {
  const btn = document.getElementById('eri-autospeak-btn');
  if (!btn) return;
  const on = isAutoSpeak();
  btn.textContent = `Auto-Speak: ${on ? 'ON' : 'OFF'}`;
  btn.className = on
    ? 'px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold active:scale-95'
    : 'px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 text-xs font-semibold active:scale-95';
}

function toggleAutoSpeak() {
  localStorage.setItem('zeno_eri_autospeak', isAutoSpeak() ? '0' : '1');
  renderAutoSpeakBtn();
}

function openEriOverlay(initialText = '') {
  const overlay = document.getElementById('eri-overlay');
  const wrap = document.getElementById('eri-overlay-reply-wrap');
  const input = document.getElementById('eri-overlay-input');
  document.getElementById('eri-overlay-status').textContent = 'Eri Ready';
  document.getElementById('eri-ring-outer').className = 'eri-ring absolute inset-0 rounded-full border-2 border-emerald-400/35 shadow-[0_0_40px_rgba(16,185,129,0.25)]';
  wrap.classList.add('hidden');
  renderAutoSpeakBtn();
  overlay.classList.remove('hidden');
  if (initialText) {
    input.value = initialText;
    askEri(initialText);
  } else {
    setTimeout(() => input.focus(), 50);
  }
}

function closeEriOverlay() {
  if (eriAudio) { eriAudio.pause(); eriAudio = null; }
  document.getElementById('eri-overlay').classList.add('hidden');
}

async function speakEriReply() {
  const text = document.getElementById('eri-overlay-reply').textContent.trim();
  if (!text) return;
  if (eriAudio) { eriAudio.pause(); eriAudio = null; }
  const status = document.getElementById('eri-overlay-status');
  const prev = status.textContent;
  status.textContent = '🔊 Speaking...';
  try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) throw new Error(res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    eriAudio = new Audio(url);
    eriAudio.onended = () => { URL.revokeObjectURL(url); status.textContent = prev; };
    await eriAudio.play();
  } catch {
    status.textContent = '⚠️ Audio failed';
  }
}

async function speakRoom() {
  const text = document.getElementById('eri-overlay-reply').textContent.trim();
  if (!text) return;
  const status = document.getElementById('eri-overlay-status');
  status.textContent = '📢 Playing on TS13...';
  try {
    const res = await fetch('/api/room-speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) throw new Error(res.status);
    setTimeout(() => { status.textContent = '✨ Eri Answer'; }, 2000);
  } catch {
    status.textContent = '⚠️ Room speaker offline';
  }
}

function startEriMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const status = document.getElementById('eri-overlay-status');
  const ring = document.getElementById('eri-ring-outer');
  if (!SR) {
    status.textContent = 'Mic needs HTTPS (:8444) / Chrome';
    return;
  }
  const rec = new SR();
  rec.lang = 'en-US';
  rec.interimResults = false;
  status.textContent = '🎙️ Listening...';
  ring.className = 'eri-ring-fast absolute inset-0 rounded-full border-2 border-sky-400 shadow-[0_0_50px_rgba(56,189,248,0.5)]';
  rec.onresult = (ev) => {
    const said = ev.results[0][0].transcript;
    document.getElementById('eri-overlay-input').value = said;
    askEri(said);
  };
  rec.onerror = () => { status.textContent = 'Mic cancelled — type or try again'; };
  rec.start();
}

async function askEri(text) {
  const status = document.getElementById('eri-overlay-status');
  const ring = document.getElementById('eri-ring-outer');
  const wrap = document.getElementById('eri-overlay-reply-wrap');
  const replyEl = document.getElementById('eri-overlay-reply');
  const input = document.getElementById('eri-overlay-input');

  status.textContent = 'Eri Thinking...';
  ring.className = 'eri-ring-fast absolute inset-0 rounded-full border-2 border-sky-400 shadow-[0_0_50px_rgba(56,189,248,0.45)]';
  wrap.classList.add('hidden');

  try {
    const res = await fetch('/api/eri', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea: text })
    });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();

    ring.className = 'eri-ring absolute inset-0 rounded-full border-2 border-emerald-400/60 shadow-[0_0_45px_rgba(16,185,129,0.35)]';
    if (data.type === 'answer') {
      status.textContent = '✨ Eri Answer';
      replyEl.textContent = data.reply || 'No reply.';
    } else if (data.type === 'reminder') {
      status.textContent = '⏰ Reminder Armed';
      replyEl.textContent = `Scheduled "${data.task}" in ${data.delay_minutes} minute(s) (pings Discord #reminders).`;
    } else {
      status.textContent = '💡 Saved to Memos';
      replyEl.textContent = `${data.title || 'Note'} saved to your Second Brain & #ideas.`;
      loadMemos();
    }
    wrap.classList.remove('hidden');
    if (data.type === 'answer' && isAutoSpeak()) speakEriReply();
    input.value = '';
  } catch {
    status.textContent = '⚠️ Offline';
    replyEl.textContent = 'Could not reach Eri Core v2 (check n8n).';
    wrap.classList.remove('hidden');
  }
}

function sendToEri(e) {
  e.preventDefault();
  const input = document.getElementById('eri-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  openEriOverlay(text);
}

function submitEriOverlay(e) {
  e.preventDefault();
  const text = document.getElementById('eri-overlay-input').value.trim();
  if (text) askEri(text);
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

  const services = [
    { name: 'Proxmox', icon: '⚡', url: `https://${host}:8006`, sub: 'Hypervisor' },
    { name: 'Uptime Kuma', icon: '🟢', url: `${proto}//${host}:${isHttps ? 8446 : 3001}`, sub: 'Monitors' },
    { name: 'Memos', icon: '🧠', url: `${proto}//${host}:${isHttps ? 8445 : 5230}`, sub: 'Second Brain' },
    { name: 'n8n', icon: '🔁', url: `${proto}//${host}:${isHttps ? 8443 : 5678}`, sub: 'Automations' },
    { name: 'Home Assistant', icon: '🏡', url: `http://${host}:8123`, sub: 'Smart Room' }
  ];

  document.getElementById('ops-links').innerHTML = services.map(s => `
    <a href="${s.url}" target="_blank" class="bento-card p-3 flex flex-col items-center justify-center gap-1 hover:border-emerald-500/40 active:scale-95 transition">
      <span class="text-xl">${s.icon}</span>
      <span class="text-xs font-bold text-white">${s.name}</span>
      <span class="text-[10px] text-slate-400">${s.sub}</span>
    </a>`).join('');
}

// ================= INIT =================
updateClock();
renderWater();
renderPomodoro();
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