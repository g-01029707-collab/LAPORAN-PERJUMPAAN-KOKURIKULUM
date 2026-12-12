/* Senarai laporan + borang tambah/edit */
const MASA = ['1.00 Petang - 4.00 Petang', '9.00 Pagi - 12.00 Tengah Hari'];
const TEMPAT = ['Dewan Terbuka', 'Gelanggang Bola Jaring', 'Gelanggang Bola Tampar', 'Gelanggang Bola Keranjang', 'Kantin Sekolah', 'Astaka Padang Sekolah', 'Lain-lain'];
const SESI = ['Sesi Pagi (Tingkatan 4 & 5)', 'Sesi Petang (Tingkatan 1, 2 & 3)'];
const SESI_RENDAH = ['Sesi Pagi', 'Sesi Petang'];
const UNIT = ['Beruniform', 'Sukan dan Permainan', 'Kelab dan Persatuan'];
const MAKS_GAMBAR = 6, MIN_GAMBAR = 2;

/* Pad tandatangan (lukis dengan tetikus / sentuhan) */
class SigPad {
  constructor(canvas, awal) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    canvas.width = canvas.clientWidth || 300;
    canvas.height = canvas.clientHeight || 140;
    this.x.lineWidth = 2.5; this.x.lineCap = 'round'; this.x.lineJoin = 'round'; this.x.strokeStyle = '#0b2a5b';
    this.kosong = true; this.lukis = false;
    if (awal) {
      const img = new Image();
      img.onload = () => { this.x.drawImage(img, 0, 0, canvas.width, canvas.height); this.kosong = false; };
      img.src = awal;
    }
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener('pointerdown', e => {
      this.lukis = true; canvas.setPointerCapture(e.pointerId);
      const [px, py] = pos(e); this.x.beginPath(); this.x.moveTo(px, py); this.x.lineTo(px + .1, py + .1); this.x.stroke();
      this.kosong = false;
    });
    canvas.addEventListener('pointermove', e => { if (!this.lukis) return; const [px, py] = pos(e); this.x.lineTo(px, py); this.x.stroke(); });
    const tamat = () => { this.lukis = false; };
    canvas.addEventListener('pointerup', tamat);
    canvas.addEventListener('pointercancel', tamat);
  }
  padam() { this.x.clearRect(0, 0, this.c.width, this.c.height); this.kosong = true; }
  data() { return this.kosong ? '' : this.c.toDataURL('image/png'); }
}

const Laporan = {
  /* ---------- SENARAI ---------- */
  async senarai() {
    const semua = await DB.semuaLaporan();
    const tahun = [...new Set(semua.map(l => l.tahun))].sort((a, b) => b - a);
    const view = U.$('#view');
    view.innerHTML = `
      <div class="toolbar">
        <div class="search"><i class="bi bi-search"></i><input id="cari" type="search" placeholder="Cari tempat, unit, objektif..."></div>
        <select id="fUnit"><option value="">Semua Unit</option>${UNIT.map(u => `<option>${u}</option>`).join('')}</select>
        <select id="fKelab"><option value="">Semua Kelab/Badan</option>${[...new Set(semua.map(l => l.kelab).filter(Boolean))].sort().map(k => `<option>${U.esc(k)}</option>`).join('')}</select>
        <select id="fTahun"><option value="">Semua Tahun</option>${tahun.map(t => `<option>${t}</option>`).join('')}</select>
        <span class="spacer"></span>
        <a class="btn" href="#borang"><i class="bi bi-plus-lg"></i> Laporan Baharu</a>
      </div>
      <div class="card table-wrap"><table class="tbl">
        <thead><tr><th>Bil</th><th>Tarikh</th><th>Unit</th><th>Kelab/Badan</th><th>Kali</th><th>Tempat</th><th>Kehadiran</th><th class="aksi">Tindakan</th></tr></thead>
        <tbody id="badan"></tbody></table>
        <div id="kosong" class="empty" hidden><i class="bi bi-inbox"></i><p>Tiada laporan. Klik <strong>Laporan Baharu</strong> atau muatkan data contoh di menu Tetapan.</p></div>
      </div>`;

    const lukis = () => {
      const q = U.$('#cari').value.trim().toLowerCase();
      const u = U.$('#fUnit').value, t = U.$('#fTahun').value, k = U.$('#fKelab').value;
      const tapis = semua.filter(l =>
        (!u || l.unit === u) && (!k || l.kelab === k) && (!t || String(l.tahun) === t) &&
        (!q || [l.unit, l.kelab, l.tempat, l.tempatLain, l.objektif, l.hari, l.tarikh].join(' ').toLowerCase().includes(q)));
      U.$('#kosong').hidden = tapis.length > 0;
      U.$('#badan').innerHTML = tapis.map((l, i) => `<tr>
        <td>${i + 1}</td>
        <td><strong>${U.tarikhPendek(l.tarikh)}</strong><small>${U.esc(l.hari)}</small></td>
        <td>${U.esc(l.unit)}${l.contoh ? ' <span class="badge">contoh</span>' : ''}</td>
        <td>${U.esc(l.kelab) || '-'}</td>
        <td>${U.esc(l.kali)}</td>
        <td>${U.esc(l.tempat ==='Lain-lain' ? l.tempatLain || 'Lain-lain' : l.tempat)}</td>
        <td>${U.jumlahHadir(l)}/${l.jumlahAhli} <span class="pill ${U.peratus(l) >= 75 ? 'ok' : U.peratus(l) >= 50 ? 'mid' : 'low'}">${U.peratus(l)}%</span></td>
        <td class="aksi">
          <a class="icon-btn" href="#lihat/${l.id}" title="Lihat / Cetak"><i class="bi bi-eye"></i></a>
          <a class="icon-btn" href="#borang/${l.id}" title="Edit"><i class="bi bi-pencil-square"></i></a>
          <button class="icon-btn danger" data-padam="${l.id}" title="Padam"><i class="bi bi-trash"></i></button>
        </td></tr>`).join('');
    };
    ['input', 'change'].forEach(ev => view.addEventListener(ev, e => { if (e.target.matches('#cari,#fUnit,#fKelab,#fTahun')) lukis(); }));
    view.addEventListener('click', async e => {
      const b = e.target.closest('[data-padam]');
      if (!b) return;
      if (await U.confirm('Padam laporan ini? Tindakan ini tidak boleh dibatalkan.')) {
        await DB.padamLaporan(b.dataset.padam);
        const i = semua.findIndex(l => l.id === +b.dataset.padam);
        if (i > -1) semua.splice(i, 1);
        lukis();
        U.toast('Laporan dipadam');
      }
    });
    lukis();
  },

  /* ---------- BORANG ---------- */
  async borang(id) {
    const guru = await DB.getGuru();
    const pengesah = await DB.getPengesah();
    const kelab = await DB.getKelab();
    const tempat = await DB.getTempat();
    let l = id ? await DB.getLaporan(id) : null;
    if (id && !l) { U.$('#view').innerHTML = '<div class="card"><p>Laporan tidak dijumpai.</p><a class="btn" href="#laporan">Kembali</a></div>'; return; }
    const baru = !l;
    l = l || {
      jenisSekolah: Sekolah.data.jenis === 'rendah' ? 'rendah' : 'menengah',
      tahun: new Date().getFullYear(), tarikh: U.hariIni(), hari: U.hari(U.hariIni()), masa: '', tempat: '', tempatLain: '', sesi: '', unit: '', kelab: '', kali: '',
      jumlahAhli: '', hadir: {}, guru: [], objektif: '', aktiviti: ['', '', ''], refleksi: '', gambar: [],
      tt: { disedia: { nama: '', jawatan: 'Setiausaha', img: '' }, disemak: { nama: '', img: '' }, disahkan: { nama: pengesah.nama, jawatan: pengesah.jawatan, img: '' } }
    };
    const jenisSekolah = l.jenisSekolah === 'rendah' ? 'rendah' : 'menengah';
    const aras = U.aras(l), labelAras = U.labelAras(l);
    const sesiPilihan = SESI_RENDAH;
    const sesiAwal = l.sesi?.startsWith('Sesi Pagi') ? 'Sesi Pagi' : l.sesi?.startsWith('Sesi Petang') ? 'Sesi Petang' : '';
    const ikutNama = baru || Array.isArray(l.murid);
    const [semuaMurid, ahliKelab] = ikutNama ? await Promise.all([DB.getMurid(), DB.getAhli()]) : [[], {}];
    let muridHadir = ikutNama && Array.isArray(l.murid) ? l.murid.map(m => ({ ...m })) : [];
    let gambar = [...(l.gambar || [])];
    const guruPilih = new Set(l.guru || []);
    const opt = (arr, nilai, ph) => `<option value="">${ph}</option>` + arr.map(a => `<option ${a === nilai ? 'selected' : ''}>${U.esc(a)}</option>`).join('');
    const tempatPilihan = [...new Set([...tempat, ...(l.tempat ? [l.tempat] : []), 'Lain-lain'])];

    U.$('#view').innerHTML = `<form id="frm" class="form" novalidate>
      <div class="toolbar"><a class="btn ghost" href="#laporan"><i class="bi bi-arrow-left"></i> Kembali</a><span class="spacer"></span>
        <span class="muted">${baru ? 'Laporan baharu' : 'Edit laporan'}</span></div>

      <section class="card"><h2><span class="no">1</span> Maklumat Perjumpaan</h2>
        <div class="grid g3">
          <label>Tarikh *<input type="date" id="tarikh" value="${U.esc(l.tarikh)}" required></label>
          <label>Hari<input id="hari" value="${U.esc(l.hari)}" readonly></label>
          <label>Tahun<input type="number" id="tahun" value="${U.esc(l.tahun)}" readonly></label>
          <label>Masa *<input id="masa" value="${U.esc(l.masa)}" placeholder="Contoh: 1.00 Petang - 4.00 Petang" required></label>
          <label>Tempat *<select id="tempat">${opt(tempatPilihan, l.tempat, '-- Pilih tempat --')}</select></label>
          <label id="lblLain" ${l.tempat === 'Lain-lain' ? '' : 'hidden'}>Nyatakan tempat *<input id="tempatLain" value="${U.esc(l.tempatLain)}" placeholder="Tulis tempat"></label>
          <label>Sesi Persekolahan *<select id="sesi">${opt(sesiPilihan, sesiAwal, '-- Pilih sesi --')}</select></label>
          <label>Unit Kokurikulum *<select id="unit">${opt(UNIT, l.unit, '-- Pilih unit --')}</select></label>
          <label>Nama Kelab/Badan *<select id="kelab">${opt(kelab[l.unit] || (l.kelab ? [l.kelab] : []), l.kelab, l.unit ? '-- Pilih kelab/badan --' : '-- Pilih unit dahulu --')}</select></label>
          <label>Perjumpaan Kali Ke *<input type="number" id="kali" min="1" step="1" value="${U.esc(l.kali)}" placeholder="Contoh: 13" required></label>
        </div>
      </section>

      <section class="card"><h2><span class="no">2</span> Kehadiran Pelajar</h2>
        ${ikutNama ? `<p class="hint">Pilih unit dan kelab/badan untuk memaparkan semua ahli. Hadir ditanda secara lalai; pilih Tidak Hadir bagi murid yang tidak hadir. Urus ahli di menu <a href="#murid">Murid</a>.</p>
        <div class="toolbar"><input id="cariHadirMurid" type="search" placeholder="Cari nama atau kelas..."><span class="muted" id="bilTandaMurid"></span></div>
        <div class="table-wrap senarai-murid"><table class="tbl"><thead><tr><th>Nama Murid</th><th>Kelas</th><th>Jantina</th><th>Hadir</th><th>Tidak Hadir</th></tr></thead><tbody id="hadirMurid"></tbody></table></div>` : '<p class="hint">Laporan lama: kehadiran dikekalkan dalam bentuk jumlah asal.</p>'}
      </section>

      <section class="card"><h2>Kehadiran Mengikut ${labelAras} dan Jantina</h2>
        <p class="hint">${ikutNama ? 'Jumlah hadir dikira automatik mengikut tanda kehadiran murid.' : 'Isi jumlah hadir mengikut jantina dan ' + labelAras.toLowerCase() + '.'}</p>
        <div class="table-wrap"><table class="tbl tbl-hadir tbl-hadir-horizontal">
          <thead><tr><th>Jantina</th>${aras.map(t => `<th>${labelAras} ${t}</th>`).join('')}<th>Jumlah</th></tr></thead>
          <tbody>${[['l', 'Lelaki'], ['p', 'Perempuan']].map(([j, nama]) => `<tr><th>${nama}</th>${aras.map(t => `<td><input type="number" min="0" data-t="${t}" data-j="${j}" aria-label="${nama} ${labelAras} ${t}" value="${+l.hadir?.[t]?.[j] || 0}"></td>`).join('')}<td id="${j === 'l' ? 'jL' : 'jP'}">0</td></tr>`).join('')}</tbody>
          <tfoot><tr><th>JUMLAH</th>${aras.map(t => `<th id="jT${t}">0</th>`).join('')}<th id="jSemua">0</th></tr></tfoot>
        </table></div>
      </section>

      <section class="card"><h2>Ringkasan Kehadiran</h2>
        ${ikutNama ? '<input type="hidden" id="ahli">' : `<label class="narrow">Jumlah Ahli *<input type="number" id="ahli" min="1" value="${U.esc(l.jumlahAhli)}"></label>`}
        <div class="stats3 stats4">
          <div><span>Jumlah Ahli</span><strong id="sAhli">0 orang</strong></div>
          <div><span>Jumlah Hadir</span><strong id="sHadir">0 orang</strong></div>
          <div><span>Jumlah Tidak Hadir</span><strong id="sTidak">0 orang</strong></div>
          <div><span>Peratusan Kehadiran</span><strong id="sPeratus">0%</strong></div>
        </div>
        <p class="err-teks" id="amaran" hidden></p>
      </section>

      <section class="card"><h2><span class="no">3</span> Kehadiran Guru Penasihat</h2>
        <div class="toolbar tight">
          <div class="search"><i class="bi bi-search"></i><input id="cariGuru" type="search" placeholder="Cari guru..."></div>
          <span class="spacer"></span>
          <span class="muted" id="bilGuru">0 dipilih</span>
          <button type="button" class="btn ghost sm" id="kosongGuru">Kosongkan</button>
        </div>
        <div class="guru-grid" id="guruGrid">${guru.map(g => `<label class="chk"><input type="checkbox" value="${U.esc(g)}" ${guruPilih.has(g) ? 'checked' : ''}> <span>${U.esc(g)}</span></label>`).join('')}</div>
        <p class="hint">Senarai guru boleh ditambah / diedit / dipadam di menu <a href="#guru">Guru Penasihat</a>.</p>
      </section>

      <section class="card"><h2><span class="no">4</span> Objektif Perjumpaan</h2>
        <textarea id="objektif" rows="3" placeholder="Tulis objektif perjumpaan *">${U.esc(l.objektif)}</textarea>
      </section>

      <section class="card"><h2><span class="no">5</span> Aktiviti</h2>
        ${[0, 1, 2].map(i => `<label>Aktiviti ${i + 1}${i === 0 ? ' *' : ''}<textarea class="akt" rows="2" placeholder="Huraian aktiviti ${i + 1}">${U.esc(l.aktiviti?.[i] || '')}</textarea></label>`).join('')}
      </section>

      <section class="card"><h2><span class="no">6</span> Refleksi</h2>
        <textarea id="refleksi" rows="3" placeholder="Tulis refleksi perjumpaan">${U.esc(l.refleksi)}</textarea>
      </section>

      <section class="card"><h2><span class="no">7</span> Gambar Aktiviti <small>(pilihan)</small></h2>
        <p class="hint">Jika dimuat naik: minimum ${MIN_GAMBAR} dan maksimum ${MAKS_GAMBAR} gambar.</p>
        <div class="foto-grid" id="fotoGrid"></div>
        <input type="file" id="fail" accept="image/*" multiple hidden>
        <input type="file" id="failGanti" accept="image/*" hidden>
        <button type="button" class="btn ghost" id="tambahFoto"><i class="bi bi-image"></i> Tambah gambar</button>
      </section>

      <section class="card"><h2><span class="no">8</span> Tandatangan</h2>
        <div class="grid g3 tt-grid">
          <div class="tt-blok"><h3>Disediakan Oleh</h3>
            <label>Nama Lengkap (Murid) *<input id="ttNama1" value="${U.esc(l.tt?.disedia?.nama)}"></label>
            <p class="jawatan">Setiausaha</p>
            <canvas class="sig" id="sig1"></canvas>
            <div class="sig-aksi"><span class="hint">Lukis tandatangan anda di atas</span><button type="button" class="btn ghost sm" data-padam-sig="1">Padam</button></div></div>
          <div class="tt-blok"><h3>Disemak Oleh</h3>
            <label>Guru Penasihat<select id="ttNama2">${opt(guru, l.tt?.disemak?.nama, '-- Pilih guru penasihat --')}</select></label>
            <p class="jawatan">Guru Penasihat</p>
            <canvas class="sig" id="sig2"></canvas>
            <div class="sig-aksi"><span class="hint">Lukis tandatangan anda di atas</span><button type="button" class="btn ghost sm" data-padam-sig="2">Padam</button></div></div>
          <div class="tt-blok"><h3>Disahkan Oleh</h3>
            <label>Nama<input id="ttNama3" value="${U.esc(l.tt?.disahkan?.nama || pengesah.nama)}"></label>
            <p class="jawatan">${U.esc(l.tt?.disahkan?.jawatan || pengesah.jawatan)}</p>
            <canvas class="sig" id="sig3"></canvas>
            <div class="sig-aksi"><span class="hint">Lukis tandatangan anda di atas</span><button type="button" class="btn ghost sm" data-padam-sig="3">Padam</button></div></div>
        </div>
      </section>

      <div class="savebar"><a class="btn ghost" href="#laporan">Batal</a><button class="btn" type="submit"><i class="bi bi-check2-circle"></i> Simpan</button></div>
    </form>`;

    const $ = s => U.$(s);
    const pads = [1, 2, 3].map(n => new SigPad($('#sig' + n), l.tt?.[['disedia', 'disemak', 'disahkan'][n - 1]]?.img));
    U.$$('[data-padam-sig]').forEach(b => b.onclick = () => pads[b.dataset.padamSig - 1].padam());

    /* Tarikh -> hari/tahun auto */
    $('#tarikh').onchange = e => { $('#hari').value = U.hari(e.target.value); $('#tahun').value = e.target.value ? e.target.value.slice(0, 4) : ''; };
    $('#unit').onchange = e => {
      const senarai = kelab[e.target.value] || [];
      $('#kelab').innerHTML = opt(senarai, '', e.target.value ? '-- Pilih kelab/badan --' : '-- Pilih unit dahulu --');
    };
    $('#tempat').onchange = e => { $('#lblLain').hidden = e.target.value !== 'Lain-lain'; };

    /* Kehadiran: semua tahun/tingkatan, tanpa tapisan sesi. */
    const inputs = U.$$('.tbl-hadir input');
    const kira = () => {
      let L = 0, P = 0;
      inputs.forEach(i => { const v = Math.max(0, +i.value || 0); if (i.dataset.j === 'l') L += v; else P += v; });
      const ahli = +$('#ahli').value || 0, hadir = L + P, tidak = Math.max(0, ahli - hadir);
      $('#jL').textContent = L; $('#jP').textContent = P;
      aras.forEach(t => { $('#jT' + t).textContent = inputs.filter(i => +i.dataset.t === t).reduce((s, i) => s + Math.max(0, +i.value || 0), 0); });
      $('#jSemua').textContent = hadir;
      $('#sAhli').textContent = ahli + ' orang';
      $('#sHadir').textContent = hadir + ' orang'; $('#sTidak').textContent = tidak + ' orang';
      $('#sPeratus').textContent = (ahli ? Math.min(100, Math.round(hadir / ahli * 1000) / 10) : 0) + '%';
      const am = $('#amaran');
      am.hidden = !(ahli && hadir > ahli);
      am.textContent = 'Jumlah hadir melebihi jumlah ahli.';
    };
    inputs.forEach(i => i.oninput = kira);
    $('#ahli').oninput = kira;
    $('#sesi').onchange = kira;
    kira();

    if (ikutNama) {
      $('#ahli').readOnly = true;
      inputs.forEach(i => { i.readOnly = true; });
      const kemasKiraan = () => {
        const hadir = Murid.kira(muridHadir, jenisSekolah);
        inputs.forEach(i => { i.value = hadir[i.dataset.t]?.[i.dataset.j] || 0; });
        $('#ahli').value = muridHadir.length;
        const bilHadir = muridHadir.filter(m => m.status === 'hadir').length;
        const bilTidak = muridHadir.filter(m => m.status === 'tidak').length;
        $('#bilTandaMurid').textContent = `${muridHadir.length} ahli • ${bilHadir} hadir • ${bilTidak} tidak hadir`;
        kira();
        $('#sTidak').textContent = muridHadir.filter(m => m.status === 'tidak').length + ' orang';
      };
      const lukisMurid = () => {
        const q = $('#cariHadirMurid').value.trim().toLowerCase();
        $('#hadirMurid').innerHTML = muridHadir.filter(m => `${m.nama} ${m.kelas}`.toLowerCase().includes(q)).map(m => `<tr><td>${U.esc(m.nama)}</td><td>${U.esc(m.kelas)}</td><td>${m.jantina === 'l' ? 'Lelaki' : 'Perempuan'}</td>${['hadir', 'tidak'].map(status => `<td class="hadir-pilihan"><input type="radio" name="status-${U.esc(m.id)}" data-murid="${U.esc(m.id)}" value="${status}" ${m.status === status ? 'checked' : ''} aria-label="${status === 'hadir' ? 'Hadir' : 'Tidak Hadir'}: ${U.esc(m.nama)}"></td>`).join('')}</tr>`).join('') || '<tr><td colspan="5">Tiada murid. Pilih kelab/badan dan semak keahlian serta jenis sekolah.</td></tr>';
        kemasKiraan();
      };
      const muatAhli = () => {
        muridHadir = $('#unit').value && $('#kelab').value ? Murid.snapshot(semuaMurid, ahliKelab[Murid.kunci($('#unit').value, $('#kelab').value)], jenisSekolah).map(m => ({ ...m, status: 'hadir' })) : [];
        lukisMurid();
      };
      let unitAsal = l.unit || '', kelabAsal = l.kelab || '';
      const bolehTukar = async () => !muridHadir.some(m => m.status === 'tidak') || await U.confirm('Menukar unit atau kelab akan menetapkan semula tanda kehadiran dalam borang ini. Teruskan?', { ya: 'Teruskan' });
      $('#unit').onchange = async e => {
        if (!await bolehTukar()) { e.target.value = unitAsal; return; }
        unitAsal = e.target.value; kelabAsal = '';
        $('#kelab').innerHTML = opt(kelab[unitAsal] || [], '', '-- Pilih kelab/badan --'); muatAhli();
      };
      $('#kelab').onchange = async e => {
        if (!await bolehTukar()) { e.target.value = kelabAsal; return; }
        kelabAsal = e.target.value; muatAhli();
      };
      $('#sesi').onchange = kemasKiraan;
      $('#cariHadirMurid').oninput = lukisMurid;
      $('#hadirMurid').onchange = e => {
        const m = muridHadir.find(m => m.id === e.target.dataset.murid);
        if (m && ['hadir', 'tidak'].includes(e.target.value)) { m.status = e.target.value; kemasKiraan(); }
      };
      if (Array.isArray(l.murid)) lukisMurid(); else muatAhli();
    }

    /* Guru */
    const kemasGuru = () => { $('#bilGuru').textContent = guruPilih.size + ' dipilih'; };
    $('#guruGrid').onchange = e => { e.target.checked ? guruPilih.add(e.target.value) : guruPilih.delete(e.target.value); kemasGuru(); };
    $('#cariGuru').oninput = e => {
      const q = e.target.value.toLowerCase();
      U.$$('#guruGrid .chk').forEach(el => { el.hidden = !el.textContent.toLowerCase().includes(q); });
    };
    $('#kosongGuru').onclick = () => { guruPilih.clear(); U.$$('#guruGrid input').forEach(i => i.checked = false); kemasGuru(); };
    kemasGuru();

    /* Gambar */
    let gantiIdx = -1;
    const lukisFoto = () => {
      $('#fotoGrid').innerHTML = gambar.map((g, i) => `<figure><img src="${g}" alt="Gambar ${i + 1}">
        <figcaption>Gambar ${i + 1}
          <span><button type="button" class="icon-btn" data-ganti="${i}" title="Tukar"><i class="bi bi-arrow-repeat"></i></button>
          <button type="button" class="icon-btn danger" data-buang="${i}" title="Buang"><i class="bi bi-trash"></i></button></span></figcaption></figure>`).join('');
      $('#tambahFoto').hidden = gambar.length >= MAKS_GAMBAR;
    };
    $('#tambahFoto').onclick = () => $('#fail').click();
    $('#fail').onchange = async e => {
      const fail = [...e.target.files].filter(f => f.type.startsWith('image/'));
      const ruang = MAKS_GAMBAR - gambar.length;
      if (fail.length > ruang) U.toast(`Maksimum ${MAKS_GAMBAR} gambar. ${fail.length - ruang} gambar diabaikan.`, 'err');
      for (const f of fail.slice(0, ruang)) gambar.push(await U.imejKeDataUrl(f));
      e.target.value = ''; lukisFoto();
    };
    $('#failGanti').onchange = async e => {
      if (e.target.files[0] && gantiIdx > -1) { gambar[gantiIdx] = await U.imejKeDataUrl(e.target.files[0]); lukisFoto(); }
      e.target.value = '';
    };
    $('#fotoGrid').onclick = e => {
      const g = e.target.closest('[data-ganti]'), b = e.target.closest('[data-buang]');
      if (g) { gantiIdx = +g.dataset.ganti; $('#failGanti').click(); }
      if (b) { gambar.splice(+b.dataset.buang, 1); lukisFoto(); }
    };
    lukisFoto();

    /* Simpan */
    $('#frm').onsubmit = async e => {
      e.preventDefault();
      const ralat = [];
      const wajib = (sel, nama) => { if (!$(sel).value.trim()) ralat.push(nama); };
      wajib('#tarikh', 'Tarikh'); wajib('#masa', 'Masa'); wajib('#tempat', 'Tempat'); wajib('#sesi', 'Sesi Persekolahan');
      wajib('#unit', 'Unit Kokurikulum'); wajib('#kelab', 'Nama Kelab/Badan'); wajib('#kali', 'Perjumpaan Kali Ke');
      if ($('#tempat').value === 'Lain-lain') wajib('#tempatLain', 'Tempat (lain-lain)');
      if (!(+$('#ahli').value > 0)) ralat.push('Jumlah Ahli');
      wajib('#objektif', 'Objektif');
      if (!U.$$('.akt')[0].value.trim()) ralat.push('Aktiviti 1');
      wajib('#ttNama1', 'Nama murid (Disediakan Oleh)');
      if (ralat.length) return U.toast('Sila isi: ' + ralat.join(', '), 'err');
      if (!Number.isSafeInteger(+$('#kali').value) || +$('#kali').value < 1) return U.toast('Perjumpaan Kali Ke mesti nombor bulat positif.', 'err');
      if (ikutNama && (!muridHadir.length || muridHadir.some(m => !['hadir', 'tidak'].includes(m.status)))) return U.toast('Sila tetapkan ahli kelab dan tandakan kehadiran semua murid.', 'err');
      const hadirJum = [...inputs].reduce((s, i) => s + (+i.value || 0), 0);
      if (hadirJum > +$('#ahli').value) return U.toast('Jumlah hadir melebihi jumlah ahli.', 'err');
      if (gambar.length === 1) return U.toast(`Gambar minimum ${MIN_GAMBAR}. Tambah satu lagi atau buang gambar.`, 'err');

      const hadir = {};
      aras.forEach(t => hadir[t] = { l: 0, p: 0 });
      inputs.forEach(i => { hadir[i.dataset.t][i.dataset.j] = Math.max(0, +i.value || 0); });
      const rekod = {
        jenisSekolah,
        ...(ikutNama ? { murid: muridHadir.map(m => ({ ...m })) } : {}),
        ...(l.id ? { id: l.id } : {}),
        ...(l.contoh ? { contoh: l.contoh } : {}),
        tahun: +$('#tahun').value, tarikh: $('#tarikh').value, hari: $('#hari').value,
        masa: $('#masa').value.trim(), tempat: $('#tempat').value,
        tempatLain: $('#tempat').value === 'Lain-lain' ? $('#tempatLain').value.trim() : '',
        sesi: $('#sesi').value, unit: $('#unit').value, kelab: $('#kelab').value, kali: +$('#kali').value,
        jumlahAhli: +$('#ahli').value, hadir,
        guru: guru.filter(g => guruPilih.has(g)).concat([...guruPilih].filter(g => !guru.includes(g))),
        objektif: $('#objektif').value.trim(),
        aktiviti: U.$$('.akt').map(a => a.value.trim()),
        refleksi: $('#refleksi').value.trim(),
        gambar,
        tt: {
          disedia: { nama: $('#ttNama1').value.trim(), jawatan: 'Setiausaha', img: pads[0].data() },
          disemak: { nama: $('#ttNama2').value, img: pads[1].data() },
          disahkan: { nama: $('#ttNama3').value.trim(), jawatan: pengesah.jawatan, img: pads[2].data() }
        }
      };
      try {
        const idBaru = await DB.simpanLaporan(rekod);
        U.toast('Laporan disimpan');
        location.hash = '#lihat/' + (rekod.id || idBaru);
      } catch (err) {
        console.error(err);
        U.toast('Gagal menyimpan: ' + err.message, 'err');
      }
    };
  }
};
