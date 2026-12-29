    lucide.createIcons();
    const DEFAULTS = {
      endpoint: 'http://127.0.0.1:8000/telemetry',
      interval: 3,
      threshold: 28.0
    };
    let allItems = [];
    let activeThreshold = DEFAULTS.threshold;

    function getSettings() {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem('homesync_settings') || '{}'); } catch (_) {}
      const interval = Math.max(1, Number(saved.interval) || DEFAULTS.interval);
      const threshold = Number(saved.threshold);
      return {
        endpoint: (saved.endpoint || DEFAULTS.endpoint).trim() || DEFAULTS.endpoint,
        intervalMs: interval * 1000,
        threshold: Number.isFinite(threshold) ? threshold : DEFAULTS.threshold
      };
    }

    function apiBase() {
      return getSettings().endpoint.replace(/\/telemetry\/?$/, '');
    }

    const el = (id) => document.getElementById(id);

    function toggleSidebar(open) {
      el('sidebar').classList.toggle('open', open);
      el('overlay').classList.toggle('hidden', !open);
    }

    function setStatus(online) {
      el('statusDot').className = 'w-1.5 h-1.5 rounded-full ' + (online ? 'bg-emerald-400' : 'bg-rose-400');
      el('statusText').textContent = online ? 'ONLINE' : 'OFFLINE';
      el('statusText').className = 'num ' + (online ? 'text-emerald-300' : 'text-zinc-300');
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

    function labelWaktu(raw) {
      if (!raw) return '-';
      const d = new Date(raw);
      if (isNaN(d.getTime())) return String(raw).slice(11, 19) || String(raw);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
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

    function splitTemp(temp) {
      const n = Number(temp);
      if (isNaN(n)) return { int: '--', dec: '.- \u00B0C' };
      const fixed = n.toFixed(2);
      const [i, d] = fixed.split('.');
      return { int: i, dec: '.' + d + ' \u00B0C' };
    }

    function getSearch() {
      const a = el('searchInput') ? el('searchInput').value : '';
      const b = el('searchInputMobile') ? el('searchInputMobile').value : '';
      return (a || b || '').trim().toLowerCase();
    }

    function syncSearchInputs(source) {
      const v = source.value;
      if (el('searchInput') && el('searchInput') !== source) el('searchInput').value = v;
      if (el('searchInputMobile') && el('searchInputMobile') !== source) el('searchInputMobile').value = v;
      renderAll();
    }

    function makeChart(canvasId, stroke, fillTop) {
      const ctx = document.getElementById(canvasId).getContext('2d');
      const gradient = ctx.createLinearGradient(0, 0, 0, 180);
      gradient.addColorStop(0, fillTop);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      return new Chart(ctx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            data: [],
            borderColor: stroke,
            backgroundColor: gradient,
            borderWidth: 1.8,
            tension: 0.42,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 3,
            pointHoverBackgroundColor: stroke
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#18181b',
              borderColor: 'rgba(255,255,255,0.08)',
              borderWidth: 1,
              titleColor: '#d4d4d8',
              bodyColor: '#e4e4e7',
              displayColors: false,
              padding: 8,
              callbacks: { label: (ctx) => Number(ctx.parsed.y).toFixed(2) + ' \u00B0C' }
            }
          },
          scales: {
            x: {
              display: true,
              ticks: { color: '#52525b', maxTicksLimit: 6, font: { size: 10 } },
              grid: { display: false, drawBorder: false },
              border: { display: false }
            },
            y: {
              display: false,
              suggestedMin: 20,
              suggestedMax: 35,
              grid: { display: false, drawBorder: false },
              border: { display: false }
            }
          }
        }
      });
    }

    const chart1 = makeChart('chart1', '#A5B4FC', 'rgba(99,102,241,0.18)');
    const chart2 = makeChart('chart2', '#71717A', 'rgba(113,113,122,0.10)');

    function setCardEmpty(prefix, name, subtitle) {
      el(prefix + 'Name').textContent = name;
      el(prefix + 'Sub').textContent = subtitle;
      el(prefix + 'Int').textContent = '--';
      el(prefix + 'Int').className = 'text-zinc-300';
      el(prefix + 'Dec').textContent = '.- \u00B0C';
      el(prefix + 'Dec').className = 'text-zinc-600';
      el(prefix + 'Badge').className = 'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border text-zinc-400 bg-white/[0.04] border-white/[0.08]';
      el(prefix + 'Badge').textContent = 'MENUNGGU DATA';
      el(prefix + 'Time').textContent = 'Offline';
      el(prefix + 'Meta').textContent = '0 logs';
    }

    function renderCard(prefix, name, items, chart, active) {
      el(prefix + 'Name').textContent = name;
      if (!items || items.length === 0) {
        setCardEmpty(prefix, name, active ? 'Live telemetry node' : 'Secondary node');
        chart.data.labels = [];
        chart.data.datasets[0].data = [];
        chart.update();
        return;
      }
      const latest = items[0];
      const temp = Number(latest.temperature);
      const aksi = aksiItem(latest);
      const on = aksi === 'NYALAKAN_KIPAS';
      const t = splitTemp(temp);

      el(prefix + 'Sub').textContent = active ? 'Live telemetry node' : 'Secondary node';
      el(prefix + 'Int').textContent = t.int;
      el(prefix + 'Int').className = active ? 'text-white' : 'text-zinc-200';
      el(prefix + 'Dec').textContent = t.dec;
      el(prefix + 'Dec').className = 'text-zinc-500';
      el(prefix + 'Badge').className = 'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border ' + (on
        ? 'text-rose-300 bg-rose-500/10 border-rose-500/20'
        : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20');
      el(prefix + 'Badge').textContent = aksi;
      el(prefix + 'Time').textContent = labelWaktu(latest.created_at || latest.waktu || latest.timestamp);
      el(prefix + 'Meta').textContent = items.length + ' logs';

      const series = [...items].reverse();
      chart.data.labels = series.map(it => labelWaktu(it.created_at || it.waktu || it.timestamp));
      chart.data.datasets[0].data = series.map(it => Number(it.temperature));
      chart.update();
    }

    function renderTable(items) {
      const q = getSearch();
      const filtered = q ? items.filter(it => (it.device_name || '').toLowerCase().includes(q)) : items;
      const rows = filtered.slice(0, 10);
      el('tableMeta').textContent = String(rows.length);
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

    function renderAll() {
      const items = Array.isArray(allItems) ? allItems : [];
      const byDevice = new Map();
      for (const item of items) {
        const name = item.device_name || 'unknown';
        if (!byDevice.has(name)) byDevice.set(name, []);
        byDevice.get(name).push(item);
      }

      const kamar = byDevice.get('esp32_kamar') || [];
      const ruang = byDevice.get('esp32_ruang_tamu') || [];

      renderCard('card1', 'esp32_kamar', kamar, chart1, true);
      renderCard('card2', 'esp32_ruang_tamu', ruang, chart2, false);

      const latestKamar = kamar[0] || items[0];
      if (latestKamar) {
        const t = Number(latestKamar.temperature);
        el('tickerTemp').textContent = (isNaN(t) ? '--.-' : t.toFixed(2)) + ' \u00B0C';
      } else {
        el('tickerTemp').textContent = '--.- \u00B0C';
      }

      renderTable(items);
    }

    function renderThreshold() {
      const t = el('tickerThreshold');
      if (t) t.textContent = '> ' + Number(activeThreshold).toFixed(1) + ' \u00B0C';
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
        activeThreshold = getSettings().threshold;
      }
      renderThreshold();
    }

    async function loadData() {
      const { endpoint } = getSettings();
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const payload = await res.json();
        allItems = Array.isArray(payload.data) ? payload.data : [];
        setStatus(true);
        el('lastSync').textContent = new Date().toLocaleTimeString('id-ID', { hour12: false });
        renderAll();
      } catch (err) {
        setStatus(false);
        console.error('Gagal fetch telemetry:', err);
      }
    }

    if (el('searchInput')) el('searchInput').addEventListener('input', (e) => syncSearchInputs(e.target));
    if (el('searchInputMobile')) el('searchInputMobile').addEventListener('input', (e) => syncSearchInputs(e.target));

    async function boot() {
      await loadThreshold();
      await loadData();
      setInterval(loadData, getSettings().intervalMs);
      setInterval(loadThreshold, 15000);
    }
    boot();