lucide.createIcons();

const DEFAULTS = { endpoint: 'http://127.0.0.1:8000/telemetry', interval: '3' };
let allItems = [];
let activeThreshold = 28.0;
let timer = null;

const el = (id) => document.getElementById(id);

function toggleSidebar(open) {
  el('sidebar').classList.toggle('open', open);
  el('overlay').classList.toggle('hidden', !open);
}

function updateClock() {
  const t = el('lastSync');
  if (t) t.textContent = new Date().toLocaleTimeString('id-ID', { hour12: false });
}

function getSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}'); } catch (_) {}
  return { ...DEFAULTS, ...saved };
}

function apiBase() {
  return String(getSettings().endpoint || DEFAULTS.endpoint).replace(/\/telemetry\/?$/, '');
}

function aksiDariSuhu(temp) {
  return Number(temp) > activeThreshold ? 'NYALAKAN_KIPAS' : 'MATIKAN_KIPAS';
}

function aksiItem(item) {
  const a = item?.action ?? item?.aksi;
  if (typeof a === 'string' && a.trim()) return a.trim();
  return aksiDariSuhu(item?.temperature);
}

function formatWaktu(raw) {
  if (!raw) return '-';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('id-ID');
}

function badgeAksi(aksi) {
  const a = String(aksi || '');
  const on = a === 'NYALAKAN_KIPAS';
  const off = a === 'MATIKAN_KIPAS';
  const cls = on
    ? 'text-rose-300 bg-rose-500/10 border-rose-500/20'
    : off
      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
      : 'text-amber-300 bg-amber-500/10 border-amber-500/20';
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium ${cls}">${a || '-'}</span>`;
}

function getFilters() {
  return {
    q: (el('searchInput')?.value || el('searchInputMobile')?.value || '').trim().toLowerCase(),
    device: el('deviceFilter').value,
    action: el('actionFilter').value
  };
}

function filteredItems() {
  const { q, device, action } = getFilters();
  return allItems.filter((item) => {
    const name = item.device_name || '';
    const aksi = aksiItem(item);
    if (device !== 'all' && name !== device) return false;
    if (action !== 'all' && aksi !== action) return false;
    if (q && !name.toLowerCase().includes(q) && !String(item.id ?? '').includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filteredItems();
  el('rowCount').textContent = String(rows.length);
  if (rows.length === 0) {
    el('tableBody').innerHTML = '<tr><td colspan="5" class="py-8 text-center text-zinc-500">Data tidak ditemukan.</td></tr>';
    return;
  }
  el('tableBody').innerHTML = rows.map((item) => {
    const temp = Number(item.temperature);
    const aksi = aksiItem(item);
    const waktu = item.created_at || item.waktu || item.timestamp || null;
    const id = item.id ?? '-';
    return `
      <tr class="border-b border-white/[0.04] hover:bg-white/[0.015] transition-colors">
        <td class="py-3.5 pr-4 text-zinc-500 num text-[13px]">${id}</td>
        <td class="py-3.5 pr-4 text-zinc-300 text-[13px]">${item.device_name ?? '-'}</td>
        <td class="py-3.5 pr-4 text-zinc-200 num text-[13px]">${isNaN(temp) ? '-' : temp.toFixed(2) + ' \u00B0C'}</td>
        <td class="py-3.5 pr-4">${badgeAksi(aksi)}</td>
        <td class="py-3.5 text-zinc-500 num text-[13px]">${formatWaktu(waktu)}</td>
      </tr>`;
  }).join('');
}

function setStatus(online) {
  const dot = el('statusDot');
  const text = el('statusText');
  dot.className = 'w-1.5 h-1.5 rounded-full ' + (online ? 'bg-emerald-400' : 'bg-rose-400');
  text.textContent = online ? 'ONLINE' : 'OFFLINE';
  text.className = 'text-sm num ' + (online ? 'text-emerald-300' : 'text-zinc-300');
  const dotM = el('statusDotMobile');
  if (dotM) dotM.className = 'w-1.5 h-1.5 rounded-full ' + (online ? 'bg-emerald-400' : 'bg-rose-400');
}

async function loadThreshold() {
  try {
    const res = await fetch(apiBase() + '/settings', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const th = Number(data.threshold);
    if (Number.isFinite(th)) {
      activeThreshold = th;
      try {
        const saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}');
        saved.threshold = th;
        localStorage.setItem('homesync_settings', JSON.stringify(saved));
      } catch (_) {}
    }
  } catch (_) {
    const s = getSettings();
    const th = Number(s.threshold);
    activeThreshold = Number.isFinite(th) ? th : 28.0;
  }
}

async function loadData() {
  const s = getSettings();
  try {
    const res = await fetch(s.endpoint, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const payload = await res.json();
    allItems = Array.isArray(payload.data) ? payload.data : [];
    setStatus(true);
    el('lastSync').textContent = new Date().toLocaleTimeString('id-ID', { hour12: false });
    render();
  } catch (err) {
    setStatus(false);
    console.error('Gagal fetch telemetry:', err);
  }
}

function exportCSV() {
  const rows = filteredItems();
  const header = ['id', 'device_name', 'temperature', 'action', 'timestamp'];
  const lines = rows.map((item) => {
    const temp = Number(item.temperature);
    const aksi = aksiItem(item);
    const waktu = item.created_at || item.waktu || item.timestamp || '';
    return [item.id ?? '', item.device_name ?? '', isNaN(temp) ? '' : temp.toFixed(2), aksi, waktu]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
  });
  const csv = [header.join(','), ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'telemetry-logs.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function syncSearch(source) {
  const v = source.value;
  if (el('searchInput') && el('searchInput') !== source) el('searchInput').value = v;
  if (el('searchInputMobile') && el('searchInputMobile') !== source) el('searchInputMobile').value = v;
  render();
}

el('deviceFilter').addEventListener('change', render);
el('actionFilter').addEventListener('change', render);
el('exportBtn').addEventListener('click', exportCSV);
el('searchInput').addEventListener('input', (e) => syncSearch(e.target));
el('searchInputMobile').addEventListener('input', (e) => syncSearch(e.target));

updateClock();
setInterval(updateClock, 1000);
async function boot() {
  await loadThreshold();
  await loadData();
  const s = getSettings();
  timer = setInterval(loadData, Math.max(3, Number(s.interval) || 3) * 1000);
  setInterval(loadThreshold, 15000);
}
boot();