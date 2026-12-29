lucide.createIcons();

const el = (id) => document.getElementById(id);
const DEFAULT_ENDPOINT = 'http://127.0.0.1:8000/telemetry';
let devicesCache = [];

function toggleSidebar(open) {
  el('sidebar').classList.toggle('open', open);
  el('overlay').classList.toggle('hidden', !open);
}

function updateClock() {
  const now = new Date().toLocaleTimeString('id-ID', { hour12: false });
  const t = el('lastSync');
  if (t) t.textContent = now;
}

function apiBase() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}'); } catch (_) {}
  const ep = String(saved.endpoint || DEFAULT_ENDPOINT).trim();
  return ep.replace(/\/telemetry\/?$/, '');
}

function showFeedback(msg, ok = true) {
  const box = el('deviceFeedback');
  box.textContent = msg;
  box.className = 'mb-4 px-4 py-3 rounded-xl border text-sm ' + (ok
    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200'
    : 'bg-rose-500/10 border-rose-500/20 text-rose-200');
  clearTimeout(showFeedback._t);
  showFeedback._t = setTimeout(() => box.classList.add('hidden'), 2600);
}

function setModalError(msg) {
  const box = el('modalError');
  if (!msg) { box.classList.add('hidden'); box.textContent = ''; return; }
  box.textContent = msg;
  box.classList.remove('hidden');
}

function openModal(device = null) {
  el('deviceModal').classList.remove('hidden');
  el('deviceModal').classList.add('flex');
  setModalError('');
  const editing = !!device;
  el('modalTitle').textContent = editing ? 'Edit Device' : 'Add New Device';
  el('modalSubtitle').textContent = editing ? 'Perbarui informasi device.' : 'Daftarkan node ESP32 baru ke workspace.';
  el('deviceId').value = device?.id ?? '';
  el('deviceNameInput').value = device?.device_name ?? '';
  el('deviceLocationInput').value = device?.location ?? '';
  el('deviceModeInput').value = device?.mode || 'Auto';
  el('deviceStatusInput').value = (device?.status || 'active').toLowerCase();
}

function closeModal() {
  el('deviceModal').classList.add('hidden');
  el('deviceModal').classList.remove('flex');
  el('deviceForm').reset();
  el('deviceId').value = '';
  setModalError('');
}

async function copyKey(btn, key) {
  const original = btn.dataset.label || btn.textContent;
  try {
    await navigator.clipboard.writeText(key);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = key;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  btn.textContent = 'Copied';
  btn.classList.add('text-emerald-300');
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove('text-emerald-300');
  }, 1200);
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function statusBadge(status) {
  const on = String(status || '').toLowerCase() === 'active' || String(status || '').toLowerCase() === 'online';
  const label = on ? 'Online' : 'Offline';
  const cls = on ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' : 'text-zinc-400 bg-white/[0.04] border-white/[0.08]';
  const dot = on ? 'bg-emerald-400' : 'bg-zinc-500';
  return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${cls}"><span class="w-1.5 h-1.5 rounded-full ${dot}"></span>${label}</span>`;
}

function renderDevices(items) {
  const grid = el('deviceGrid');
  if (!items.length) {
    grid.innerHTML = '<div class="surface rounded-[22px] p-6 text-sm text-zinc-500 md:col-span-2 xl:col-span-3">Belum ada device. Klik <span class="text-zinc-300">Add New Device</span>.</div>';
    return;
  }
  grid.innerHTML = items.map((d) => {
    const name = esc(d.device_name || '-');
    const loc = esc(d.location || 'Belum ada lokasi');
    const mode = esc(d.mode || 'Auto');
    const status = esc(d.status || 'active');
    const key = esc(d.api_key || d.device_name || '');
    const id = esc(d.id ?? '');
    return `
      <article class="surface rounded-[22px] p-5 sm:p-6">
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300 shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/></svg>
            </div>
            <div class="min-w-0">
              <p class="text-[15px] font-medium tracking-tight text-white truncate">${name}</p>
              <p class="text-xs text-zinc-500 mt-1 truncate">${loc}</p>
            </div>
          </div>
          ${statusBadge(status)}
        </div>

        <div class="mt-6 grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-zinc-500">Mode</p>
            <p class="mt-2 text-sm text-zinc-300">${mode}</p>
          </div>
          <div>
            <p class="text-xs text-zinc-500">Device ID</p>
            <p class="mt-2 text-sm text-zinc-400 num truncate">${id || '-'}</p>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-white/[0.06] flex items-center gap-3">
          <button data-action="copy" data-key="${key}" data-label="Copy Key" class="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-zinc-200 hover:bg-white/[0.07] transition">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            Copy Key
          </button>
          <button data-action="edit" data-id="${id}" class="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-zinc-200 hover:bg-white/[0.07] transition">Edit</button>
          <button data-action="delete" data-id="${id}" class="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-200 hover:bg-rose-500/15 transition">Delete</button>
        </div>
      </article>`;
  }).join('');
}

async function loadDevices() {
  try {
    const res = await fetch(apiBase() + '/devices', { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || ('HTTP ' + res.status));
    devicesCache = Array.isArray(data.data) ? data.data : [];
    renderDevices(devicesCache);
  } catch (err) {
    console.error('Gagal load devices:', err);
    el('deviceGrid').innerHTML = '<div class="surface rounded-[22px] p-6 text-sm text-rose-200 md:col-span-2 xl:col-span-3">Gagal memuat devices: ' + esc(err.message || 'error') + '</div>';
  }
}

async function handleSubmit(e) {
  e.preventDefault();
  const id = el('deviceId').value.trim();
  const payload = {
    device_name: el('deviceNameInput').value.trim(),
    location: el('deviceLocationInput').value.trim(),
    mode: el('deviceModeInput').value,
    status: el('deviceStatusInput').value
  };
  if (!payload.device_name) { setModalError('Device name wajib diisi.'); return; }
  const btn = el('deviceSaveBtn');
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const url = id ? apiBase() + '/devices/' + encodeURIComponent(id) : apiBase() + '/devices';
    const method = id ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || ('HTTP ' + res.status));
    closeModal();
    showFeedback(id ? 'Device diperbarui.' : 'Device ditambahkan.', true);
    await loadDevices();
  } catch (err) {
    setModalError(err.message || 'Gagal menyimpan device.');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Device';
  }
}

async function deleteDevice(id) {
  const d = devicesCache.find((x) => String(x.id) === String(id));
  const name = d?.device_name || id;
  if (!confirm('Hapus device "' + name + '"?')) return;
  try {
    const res = await fetch(apiBase() + '/devices/' + encodeURIComponent(id), { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || ('HTTP ' + res.status));
    showFeedback('Device dihapus.', true);
    await loadDevices();
  } catch (err) {
    showFeedback('Gagal hapus: ' + (err.message || 'error'), false);
  }
}

el('deviceForm').addEventListener('submit', handleSubmit);

document.addEventListener('click', (e) => {
  const modal = el('deviceModal');
  if (!modal.classList.contains('hidden') && e.target === modal) closeModal();
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'copy') copyKey(btn, btn.dataset.key || '');
  if (action === 'edit') {
    const d = devicesCache.find((x) => String(x.id) === String(btn.dataset.id));
    if (d) openModal(d);
  }
  if (action === 'delete') deleteDevice(btn.dataset.id);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

updateClock();
setInterval(updateClock, 1000);
loadDevices();