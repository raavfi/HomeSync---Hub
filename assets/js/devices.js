lucide.createIcons();

const el = (id) => document.getElementById(id);

function toggleSidebar(open) {
  el('sidebar').classList.toggle('open', open);
  el('overlay').classList.toggle('hidden', !open);
}

function updateClock() {
  const now = new Date().toLocaleTimeString('id-ID', { hour12: false });
  const t = el('lastSync');
  if (t) t.textContent = now;
}

function openModal() {
  el('deviceModal').classList.remove('hidden');
  el('deviceModal').classList.add('flex');
}

function closeModal() {
  el('deviceModal').classList.add('hidden');
  el('deviceModal').classList.remove('flex');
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

function handleAddDevice(e) {
  e.preventDefault();
  closeModal();
  e.target.reset();
}

document.addEventListener('click', (e) => {
  const modal = el('deviceModal');
  if (!modal.classList.contains('hidden') && e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

updateClock();
setInterval(updateClock, 1000);
