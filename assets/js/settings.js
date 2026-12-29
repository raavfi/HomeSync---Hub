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

function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}'); } catch (_) {}
  const s = { ...DEFAULTS, ...saved };
  el('thresholdInput').value = Number(s.threshold).toFixed(1);
  el('autoFanToggle').checked = !!s.autoFan;
  el('endpointInput').value = s.endpoint;
  el('intervalSelect').value = String(s.interval);
  el('notifyToggle').checked = !!s.notify;
}

function showToast(msg) {
  const toast = el('toast');
  toast.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
  }, 1800);
}

function saveSettings(e) {
  e.preventDefault();
  const s = {
    threshold: parseFloat(el('thresholdInput').value || '28'),
    autoFan: el('autoFanToggle').checked,
    endpoint: el('endpointInput').value.trim(),
    interval: el('intervalSelect').value,
    notify: el('notifyToggle').checked
  };
  localStorage.setItem('homesync_settings', JSON.stringify(s));
  showToast('Saved');
}

el('settingsForm').addEventListener('submit', saveSettings);
updateClock();
setInterval(updateClock, 1000);
loadSettings();
