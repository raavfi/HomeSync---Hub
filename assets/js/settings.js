lucide.createIcons();

const el = (id) => document.getElementById(id);

function toggleSidebar(open) {
  el('sidebar').classList.toggle('open', open);
  el('overlay').classList.toggle('hidden', !open);
}

function updateClock() {
  const t = el('lastSync');
  if (t) t.textContent = new Date().toLocaleTimeString('id-ID', { hour12: false });
}

const DEFAULTS = {
  threshold: 28.0,
  autoFan: true,
  endpoint: 'http://127.0.0.1:8000/telemetry',
  interval: '3',
  notify: true
};

function getLocal() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}'); } catch (_) {}
  return { ...DEFAULTS, ...saved };
}

function setLocal(patch) {
  const next = { ...getLocal(), ...patch };
  localStorage.setItem('homesync_settings', JSON.stringify(next));
  return next;
}

function apiBase() {
  const ep = String(getLocal().endpoint || DEFAULTS.endpoint).trim();
  return ep.replace(/\/telemetry\/?$/, '');
}

function loadSettings() {
  const s = getLocal();
  el('thresholdInput').value = Number(s.threshold).toFixed(1);
  el('autoFanToggle').checked = !!s.autoFan;
  el('endpointInput').value = s.endpoint;
  el('intervalSelect').value = String(s.interval);
  el('notifyToggle').checked = !!s.notify;
}

async function loadThresholdFromBackend() {
  try {
    const res = await fetch(apiBase() + '/settings', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const th = Number(data.threshold);
    if (Number.isFinite(th)) {
      setLocal({ threshold: th });
      el('thresholdInput').value = th.toFixed(1);
    }
  } catch (err) {
    console.warn('Gagal load threshold backend, pakai localStorage:', err);
  }
}

function showToast(msg, ok = true) {
  const toast = el('toast');
  toast.textContent = msg;
  toast.className = 'fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl border text-sm shadow-lg transition-all ' +
    (ok ? 'bg-[#18181b] border-white/[0.08] text-zinc-200' : 'bg-rose-500/10 border-rose-500/20 text-rose-200');
  toast.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
  }, 2000);
}

async function saveSettings(e) {
  e.preventDefault();
  const btn = el('saveBtn');
  const s = {
    threshold: parseFloat(el('thresholdInput').value || '28'),
    autoFan: el('autoFanToggle').checked,
    endpoint: el('endpointInput').value.trim() || DEFAULTS.endpoint,
    interval: el('intervalSelect').value,
    notify: el('notifyToggle').checked
  };
  if (!Number.isFinite(s.threshold)) {
    showToast('Threshold tidak valid', false);
    return;
  }
  setLocal(s);
  if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
  try {
    const res = await fetch(apiBase() + '/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threshold: s.threshold })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || ('HTTP ' + res.status));
    const th = Number(data.threshold);
    if (Number.isFinite(th)) {
      setLocal({ threshold: th });
      el('thresholdInput').value = th.toFixed(1);
    }
    showToast('Saved');
  } catch (err) {
    console.error('Gagal simpan settings backend:', err);
    showToast('Tersimpan lokal, backend gagal: ' + (err.message || 'error'), false);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Save Changes'; }
  }
}

el('settingsForm').addEventListener('submit', saveSettings);
updateClock();
setInterval(updateClock, 1000);
loadSettings();
loadThresholdFromBackend();