/* Susun atur laporan rasmi (paparan skrin + cetak / simpan PDF) */
const Cetak = {
  html(l) {
    const e = U.esc;
    const tempat = l.tempat === 'Lain-lain' ? (l.tempatLain || 'Lain-lain') : l.tempat;
    const hadir = U.jumlahHadir(l);
    const ahli = +l.jumlahAhli || 0;
    const tidak = Math.max(0, ahli - hadir);

    const barisHadir = U.aras(l).map(t => `<tr><td>${U.labelAras(l)} ${t}</td><td>${+l.hadir?.[t]?.l || 0}</td><td>${+l.hadir?.[t]?.p || 0}</td></tr>`).join('');
    const guru = (l.guru || []);
    const guruHtml = guru.length
      ? `<ol class="guru-cetak">${guru.map(g => `<li>${e(g)}</li>`).join('')}</ol>`
      : '<p class="kosong">Tiada rekod kehadiran guru.</p>';
    const aktiviti = (l.aktiviti || []).map((a, i) => `<tr><th>Aktiviti ${i + 1}</th><td>${e(a) || '-'}</td></tr>`).join('');
    const gambar = (l.gambar || []).length
      ? `<div class="gambar-grid">${l.gambar.map((g, i) => `<figure><img src="${g}" alt="Gambar ${i + 1}"><figcaption>Gambar ${i + 1}</figcaption></figure>`).join('')}</div>`
      : '<p class="kosong">Tiada gambar dilampirkan.</p>';

    const tt = (tajuk, o, jawatan) => `<div class="tt-kotak">
        <div class="tt-tajuk">${tajuk}</div>
        <div class="tt-img">${o?.img ? `<img src="${o.img}" alt="Tandatangan">` : ''}</div>
        <div class="tt-nama">${e(o?.nama) || '.............................'}</div>
        <div class="tt-jawatan">${e(jawatan)}</div>
      </div>`;

    return `<article class="kertas">
      <header class="kertas-kepala">
        <img src="${e(Sekolah.data.logo)}" alt="Logo ${e(Sekolah.data.nama)}">
        <div>
          <h2>${e(Sekolah.data.namaLaporan || Sekolah.data.nama)}</h2>
          <h3>BORANG LAPORAN PERJUMPAAN MINGGUAN KOKURIKULUM</h3>
        </div>
      </header>

      <section>
        <h4>1. Maklumat Perjumpaan</h4>
        <table class="kv">
          <tr><th>Tahun</th><td>${e(l.tahun)}</td><th>Perjumpaan Kali Ke</th><td>${e(l.kali)}</td></tr>
          <tr><th>Tarikh</th><td>${U.tarikhPanjang(l.tarikh)}</td><th>Hari</th><td>${e(l.hari)}</td></tr>
          <tr><th>Masa</th><td>${e(l.masa)}</td><th>Tempat</th><td>${e(tempat)}</td></tr>
          <tr><th>Sesi Persekolahan</th><td>${e(l.sesi)}</td><th>Unit Kokurikulum</th><td>${e(l.unit)}</td></tr>
          <tr><th>Nama Kelab/Badan</th><td colspan="3">${e(l.kelab) || '-'}</td></tr>
        </table>
      </section>

      <section>
        <h4>2. Kehadiran Pelajar</h4>
        <p>Jumlah Ahli: <strong>${ahli}</strong> orang</p>
        <div class="hadir-baris">
          <table class="data">
            <thead><tr><th>${U.labelAras(l)}</th><th>Lelaki</th><th>Perempuan</th></tr></thead>
            <tbody>${barisHadir}</tbody>
            <tfoot><tr><th>JUMLAH</th><th>${U.jumlahJantina(l, 'l')}</th><th>${U.jumlahJantina(l, 'p')}</th></tr></tfoot>
          </table>
          <table class="kv ringkas">
            <tr><th>Jumlah Hadir</th><td>${hadir} orang</td></tr>
            <tr><th>Jumlah Tidak Hadir</th><td>${tidak} orang</td></tr>
            <tr><th>Peratusan Kehadiran</th><td>${U.peratus(l)}%</td></tr>
          </table>
        </div>
        ${Array.isArray(l.murid) ? `<h4>Senarai Kehadiran Murid</h4><table class="data"><thead><tr><th>Bil</th><th>Nama</th><th>Kelas</th><th>Jantina</th><th>Status</th></tr></thead><tbody>${l.murid.map((m, i) => `<tr><td>${i + 1}</td><td>${e(m.nama)}</td><td>${e(m.kelas)}</td><td>${m.jantina === 'l' ? 'Lelaki' : 'Perempuan'}</td><td>${m.status === 'hadir' ? 'Hadir' : m.status === 'tidak' ? 'Tidak Hadir' : 'Belum Ditanda'}</td></tr>`).join('')}</tbody></table>` : ''}
      </section>

      <section>
        <h4>3. Kehadiran Guru Penasihat</h4>
        ${guruHtml}
      </section>

      <section>
        <h4>4. Objektif Perjumpaan</h4>
        <p class="teks">${e(l.objektif) || '-'}</p>
      </section>

      <section>
        <h4>5. Aktiviti</h4>
        <table class="kv akt">${aktiviti}</table>
      </section>

      <section>
        <h4>6. Refleksi</h4>
        <p class="teks">${e(l.refleksi) || '-'}</p>
      </section>

      <section class="seksyen-gambar">
        <h4>7. Gambar Aktiviti</h4>
        ${gambar}
      </section>

      <section class="seksyen-tt">
        <h4>8. Tandatangan</h4>
        <div class="tt-baris">
          ${tt('Disediakan Oleh', l.tt?.disedia, l.tt?.disedia?.jawatan || 'Setiausaha')}
          ${tt('Disemak Oleh', l.tt?.disemak, 'Guru Penasihat')}
          ${tt('Disahkan Oleh', l.tt?.disahkan, l.tt?.disahkan?.jawatan || 'PK Kokurikulum')}
        </div>
      </section>
    </article>`;
  },

  /* Halaman pratonton */
  async lihat(id) {
    const l = await DB.getLaporan(id);
    const view = U.$('#view');
    if (!l) { view.innerHTML = '<div class="card"><p>Laporan tidak dijumpai.</p><a class="btn" href="#laporan">Kembali</a></div>'; return; }
    view.innerHTML = `
      <div class="toolbar no-print">
        <a class="btn ghost" href="#laporan"><i class="bi bi-arrow-left"></i> Kembali</a>
        <span class="spacer"></span>
        <a class="btn ghost" href="#borang/${l.id}"><i class="bi bi-pencil-square"></i> Edit</a>
        <button class="btn" id="btnCetak"><i class="bi bi-printer"></i> Cetak / Simpan PDF</button>
      </div>
      <p class="hint no-print">Dalam dialog cetak, pilih <strong>Save as PDF</strong> untuk menyimpan sebagai PDF.</p>
      ${this.html(l)}`;
    U.$('#btnCetak').onclick = () => {
      const tajukAsal = document.title;
      document.title = `Laporan ${l.kelab || l.unit} Kali ${l.kali} - ${l.tarikh}`;
      window.print();
      document.title = tajukAsal;
    };
  }
};
