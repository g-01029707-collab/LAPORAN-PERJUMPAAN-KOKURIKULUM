/* Label nilai setempat: turut dilukis semula semasa carta berubah saiz. */
const LabelCarta = {
  id: 'labelNilai',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea: area } = chart;
    const jenis = chart.config.type;
    ctx.save();
    ctx.font = '600 11px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((dataset, d) => {
      if (!chart.isDatasetVisible(d)) return;
      const meta = chart.getDatasetMeta(d);
      meta.data.forEach((elemen, i) => {
        const nilai = dataset.data[i];
        if (nilai == null || !Number.isFinite(Number(nilai))) return;
        if (jenis === 'doughnut' && (!chart.getDataVisibility(i) || Number(nilai) === 0)) return;
        const label = Number(nilai).toLocaleString('ms-MY') + (jenis === 'line' ? '%' : '');
        const lebar = ctx.measureText(label).width + 8;
        const pos = elemen.tooltipPosition();
        let x = pos.x, y = pos.y;
        if (jenis === 'bar') {
          if (chart.options.indexAxis === 'y') x += lebar / 2 + 4;
          else y -= 12;
        } else if (jenis === 'line') y -= 15;
        x = Math.max(area.left + lebar / 2, Math.min(area.right - lebar / 2, x));
        y = Math.max(area.top + 10, Math.min(area.bottom - 10, y));
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(x - lebar / 2, y - 9, lebar, 18);
        ctx.fillStyle = '#0b2a5b';
        ctx.fillText(label, x, y);
      });
    });
    ctx.restore();
  }
};

/* Dashboard: ringkasan dan carta */
const Dashboard = {
  carta: [],

  async papar() {
    const semua = await DB.semuaLaporan();
    const view = U.$('#view');
    if (!semua.length) {
      view.innerHTML = `<div class="card empty"><i class="bi bi-bar-chart"></i>
        <p>Belum ada laporan untuk dipaparkan.</p>
        <div class="actions center"><a class="btn" href="#borang">Laporan Baharu</a><a class="btn ghost" href="#tetapan">Muatkan data contoh</a></div></div>`;
      return;
    }
    const tahunSemua = [...new Set(semua.map(l => l.tahun))].sort((a, b) => b - a);
    view.innerHTML = `
      <div class="toolbar"><label class="inline">Tahun
        <select id="dTahun">${tahunSemua.map(t => `<option>${t}</option>`).join('')}</select></label></div>
      <div id="dBody"></div>`;
    const lukis = () => this.lukis(semua.filter(l => String(l.tahun) === U.$('#dTahun').value));
    U.$('#dTahun').onchange = lukis;
    lukis();
  },

  lukis(data) {
    this.carta.forEach(c => c.destroy());
    this.carta = [];
    const jumlahHadir = data.reduce((s, l) => s + U.jumlahHadir(l), 0);
    const purata = data.length ? Math.round(data.reduce((s, l) => s + U.peratus(l), 0) / data.length * 10) / 10 : 0;
    const bulanIni = data.filter(l => l.tarikh.slice(0, 7) === U.hariIni().slice(0, 7)).length;
    const terkini = [...data].sort((a, b) => b.tarikh.localeCompare(a.tarikh)).slice(0, 5);

    const kiraGuru = {};
    data.forEach(l => (l.guru || []).forEach(g => kiraGuru[g] = (kiraGuru[g] || 0) + 1));
    const topGuru = Object.entries(kiraGuru).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maksGuru = topGuru[0]?.[1] || 1;

    U.$('#dBody').innerHTML = `
      <div class="kpi-grid">
        <div class="kpi"><i class="bi bi-journal-check"></i><div><span>Jumlah Laporan</span><strong>${data.length}</strong></div></div>
        <div class="kpi"><i class="bi bi-calendar-event"></i><div><span>Perjumpaan Bulan Ini</span><strong>${bulanIni}</strong></div></div>
        <div class="kpi"><i class="bi bi-people"></i><div><span>Jumlah Kehadiran Pelajar</span><strong>${jumlahHadir.toLocaleString('ms-MY')}</strong></div></div>
        <div class="kpi"><i class="bi bi-percent"></i><div><span>Purata Kehadiran</span><strong>${purata}%</strong></div></div>
      </div>
      <div class="chart-grid">
        <div class="card"><h3>Laporan Mengikut Bulan</h3><div class="chart-box"><canvas id="cBulan"></canvas></div></div>
        <div class="card"><h3>Laporan Mengikut Unit</h3><div class="chart-box"><canvas id="cUnit"></canvas></div></div>
        <div class="card wide"><h3>Laporan Mengikut Kelab/Badan</h3><div class="chart-box" id="boxKelab"><canvas id="cKelab"></canvas></div></div>
        <div class="card wide"><h3>Peratusan Kehadiran Setiap Perjumpaan</h3><div class="chart-scroll"><div class="chart-box" id="boxTren"><canvas id="cTren"></canvas></div></div></div>
        <div class="card"><h3>Kehadiran Mengikut Tahun/Tingkatan &amp; Jantina</h3><div class="chart-box"><canvas id="cTing"></canvas></div></div>
        <div class="card"><h3>Guru Paling Kerap Hadir</h3>
          ${topGuru.length ? `<ul class="bar-list">${topGuru.map(([n, k]) => `<li><span>${U.esc(n)}</span><div><i style="width:${k / maksGuru * 100}%"></i></div><b>${k}</b></li>`).join('')}</ul>` : '<p class="muted">Tiada data kehadiran guru.</p>'}
        </div>
      </div>
      <div class="card table-wrap"><h3>Laporan Terkini</h3>
        <table class="tbl"><thead><tr><th>Tarikh</th><th>Unit</th><th>Kelab/Badan</th><th>Kali</th><th>Kehadiran</th><th></th></tr></thead><tbody>
          ${terkini.map(l => `<tr><td>${U.tarikhPendek(l.tarikh)} <small>${U.esc(l.hari)}</small></td><td>${U.esc(l.unit)}</td><td>${U.esc(l.kelab) || '-'}</td><td>${l.kali}</td>
            <td><span class="pill ${U.peratus(l) >= 75 ? 'ok' : U.peratus(l) >= 50 ? 'mid' : 'low'}">${U.peratus(l)}%</span></td>
            <td class="aksi"><a class="icon-btn" href="#lihat/${l.id}"><i class="bi bi-eye"></i></a></td></tr>`).join('')}
        </tbody></table></div>`;

    const biru = '#0b2a5b', biru2 = '#2c5aa8', emas = '#c9a227';
    const teks = getComputedStyle(document.documentElement).getPropertyValue('--teks').trim() || '#1f2a44';
    Chart.defaults.font.family = 'Poppins, sans-serif';
    Chart.defaults.color = teks;
    const pilihan = (extra = {}) => ({ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, ...extra });
    const baru = (id, cfg) => this.carta.push(new Chart(U.$('#' + id), { ...cfg, plugins: [LabelCarta] }));

    const bulan = Array(12).fill(0);
    data.forEach(l => bulan[+l.tarikh.slice(5, 7) - 1]++);
    baru('cBulan', { type: 'bar', data: { labels: U.BULAN_PENDEK, datasets: [{ data: bulan, backgroundColor: biru, borderRadius: 6 }] },
      options: pilihan({ scales: { y: { beginAtZero: true, grace: '15%', ticks: { precision: 0 } } } }) });

    const unit = UNIT.map(u => data.filter(l => l.unit === u).length);
    baru('cUnit', { type: 'doughnut', data: { labels: UNIT, datasets: [{ data: unit, backgroundColor: [biru, biru2, emas], borderWidth: 2 }] },
      options: pilihan({ plugins: { legend: { display: true, position: 'bottom' } } }) });

    const kiraKelab = {};
    data.forEach(l => { if (l.kelab) kiraKelab[l.kelab] = (kiraKelab[l.kelab] || 0) + 1; });
    const kelab = Object.entries(kiraKelab).sort((a, b) => b[1] - a[1]);
    if (kelab.length) {
      U.$('#boxKelab').style.height = Math.max(180, kelab.length * 30 + 40) + 'px';
      baru('cKelab', { type: 'bar', data: { labels: kelab.map(k => k[0]), datasets: [{ data: kelab.map(k => k[1]), backgroundColor: emas, borderRadius: 4 }] },
        options: pilihan({ indexAxis: 'y', scales: { x: { beginAtZero: true, grace: '10%', ticks: { precision: 0 } } } }) });
    } else {
      U.$('#boxKelab').outerHTML = '<p class="muted">Tiada laporan dengan maklumat kelab/badan.</p>';
    }

    const urut =[...data].sort((a, b) => a.tarikh.localeCompare(b.tarikh));
    U.$('#boxTren').style.minWidth = Math.max(320, urut.length * 64) + 'px';
    baru('cTren', { type: 'line', data: { labels: urut.map(l => U.tarikhPendek(l.tarikh).slice(0, 5)), datasets: [{ data: urut.map(U.peratus), borderColor: emas, backgroundColor: 'rgba(201,162,39,.18)', fill: true, tension: .3, pointBackgroundColor: biru }] },
      options: pilihan({ scales: { y: { beginAtZero: true, max: 100, ticks: { callback: v => v + '%' } } } }) });

    const jenis = [...new Set(data.length ? data.map(l => l.jenisSekolah === 'rendah' ? 'rendah' : 'menengah') : [Sekolah.data.jenis])];
    const kategori = jenis.flatMap(jenisSekolah => U.aras({ jenisSekolah }).map(t => ({ jenisSekolah, t })));
    const ting = (j) => kategori.map(k => data.reduce((s, l) => s + ((l.jenisSekolah === 'rendah' ? 'rendah' : 'menengah') === k.jenisSekolah ? (+l.hadir?.[k.t]?.[j] || 0) : 0), 0));
    baru('cTing', { type: 'bar', data: { labels: kategori.map(k => U.labelAras(k) + ' ' + k.t), datasets: [
      { label: 'Lelaki', data: ting('l'), backgroundColor: biru, borderRadius: 4 },
      { label: 'Perempuan', data: ting('p'), backgroundColor: emas, borderRadius: 4 }] },
      options: pilihan({ plugins: { legend: { display: true, position: 'bottom' } }, scales: { y: { beginAtZero: true, grace: '15%', ticks: { precision: 0 } } } }) });
  }
};
