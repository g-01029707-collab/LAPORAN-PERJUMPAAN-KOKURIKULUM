/* Tetapan dan halaman pengurusan kelab/badan serta guru penasihat */
const Tetapan = {
  async papar() {
    const view = U.$('#view');
    const [pengesah, bilContoh] = await Promise.all([DB.getPengesah(), Contoh.bilangan()]);
    view.innerHTML = `
      <div class="tetapan-grid">
      <section class="card"><h2><i class="bi bi-file-earmark-excel"></i> Export / Import Excel</h2>
        <p class="hint">Export semua laporan dan tetapan ke fail .xlsx tanpa gambar, tandatangan dan logo. Import hanya menerima format export sistem ini dan menggantikan SEMUA data dalam pelayar ini, termasuk data contoh. Gambar dan tandatangan dikosongkan; logo kembali kepada logo asal. Export dahulu sebelum import.</p>
        <div class="actions">
          <button class="btn" id="exportExcel"><i class="bi bi-download"></i> Export</button>
          <button class="btn danger" id="importExcel"><i class="bi bi-upload"></i> Import</button>
        </div>
        <input type="file" id="failExcel" accept=".xlsx" hidden>
      </section>
      <section class="card"><h2><i class="bi bi-building"></i> Maklumat Sekolah</h2>
        <form id="frmSekolah" class="form">
          <label>Nama Sekolah *<input id="namaSekolah" value="${U.esc(Sekolah.data.nama)}" required maxlength="200"></label>
          <label>Jenis Sekolah *<select id="jenisSekolah"><option value="menengah" ${Sekolah.data.jenis !== 'rendah' ? 'selected' : ''}>Menengah</option><option value="rendah" ${Sekolah.data.jenis === 'rendah' ? 'selected' : ''}>Rendah</option></select></label>
          <p class="hint">Rendah: Tahun 1–6. Menengah: Tingkatan 1–5. Perubahan hanya digunakan pada laporan baharu; laporan lama kekal mengikut jenis asal.</p>
          <label>Logo Sekolah<input id="logoSekolah" type="file" accept="image/png,image/jpeg,image/webp"></label>
          <p class="hint">Pilih PNG, JPG atau WebP (maksimum 5 MB). Nama dan logo digunakan pada sistem serta semua cetakan/PDF, termasuk laporan lama. Tetapan disimpan dalam pelayar ini sahaja.</p>
          <div><img id="pratontonLogo" class="logo-pratonton" src="${U.esc(Sekolah.data.logo)}" alt="Pratonton logo sekolah"></div>
          <div><button class="btn" type="submit">Simpan maklumat sekolah</button></div>
        </form>
      </section>
      <section class="card"><h2><i class="bi bi-database"></i> Data Contoh</h2>
        <p class="muted">Muatkan laporan contoh untuk mencuba sistem. Butang kosongkan hanya memadam data contoh; laporan sebenar anda selamat.</p>
        <p>Data contoh dalam sistem: <strong id="bilContoh">${bilContoh}</strong> laporan</p>
        <div class="actions"><button class="btn" id="muat"><i class="bi bi-cloud-download"></i> Muatkan data contoh</button>
        <button class="btn danger" id="kosong"><i class="bi bi-trash3"></i> Kosongkan data contoh</button></div>
      </section>

      <section class="card"><h2><i class="bi bi-patch-check"></i> Pengesah (Disahkan Oleh)</h2>
        <form id="frmPengesah" class="grid g2">
          <label>Nama<input id="pgNama" value="${U.esc(pengesah.nama)}" required></label>
          <label>Jawatan<input id="pgJawatan" value="${U.esc(pengesah.jawatan)}" required></label>
          <div><button class="btn" type="submit">Simpan pengesah</button></div>
        </form>
      </section>
      </div>`;

    Sandaran.pasang();
    let logoSekolah = Sekolah.data.logo;
    let membacaLogo = false;
    U.$('#logoSekolah').onchange = async e => {
      const fail = e.target.files[0];
      if (!fail) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(fail.type) || fail.size > 5 * 1024 * 1024) {
        U.toast('Pilih imej PNG, JPG atau WebP maksimum 5 MB.', 'err');
        e.target.value = '';
        return;
      }
      membacaLogo = true;
      try {
        logoSekolah = await U.imejKeDataUrl(fail, 600, 0.9, 'image/png');
        U.$('#pratontonLogo').src = logoSekolah;
      } catch (err) {
        U.toast('Logo tidak dapat dibaca. Sila pilih imej lain.', 'err');
      } finally { membacaLogo = false; e.target.value = ''; }
    };
    U.$('#frmSekolah').onsubmit = async e => {
      e.preventDefault();
      if (membacaLogo) return U.toast('Tunggu sehingga logo selesai diproses.', 'err');
      const nama = U.$('#namaSekolah').value.trim();
      if (!nama) return U.toast('Sila isi nama sekolah.', 'err');
      const sekolah = { nama, namaLaporan: nama === Sekolah.data.nama ? Sekolah.data.namaLaporan : nama, logo: logoSekolah, jenis: U.$('#jenisSekolah').value };
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await DB.setSekolah(sekolah);
        Sekolah.data = sekolah;
        Sekolah.papar();
        U.toast('Maklumat sekolah disimpan');
      } catch (err) { U.toast('Gagal menyimpan maklumat sekolah.', 'err'); }
      finally { btn.disabled = false; }
    };

    /* Data contoh */
    const kemasBil = async () => { U.$('#bilContoh').textContent = await Contoh.bilangan(); };
    U.$('#muat').onclick = async e => {
      e.target.disabled = true;
      try {
        if (await Contoh.bilangan() && !(await U.confirm('Data contoh sedia ada akan ditambah sekali lagi. Teruskan?', { ya: 'Teruskan', jenis: '' }))) return;
        const n = await Contoh.jana();
        U.toast(`${n} laporan contoh dimuatkan`);
        await kemasBil();
      } finally { e.target.disabled = false; }
    };
    U.$('#kosong').onclick = async () => {
      const n = await Contoh.bilangan();
      if (!n) return U.toast('Tiada data contoh untuk dikosongkan', 'err');
      if (await U.confirm(`Padam ${n} laporan contoh? Laporan sebenar tidak terjejas.`)) {
        await Contoh.kosongkan();
        U.toast('Data contoh dikosongkan');
        await kemasBil();
      }
    };

    /* Pengesah */
    U.$('#frmPengesah').onsubmit = async e => {
      e.preventDefault();
      await DB.setPengesah({ nama: U.$('#pgNama').value.trim(), jawatan: U.$('#pgJawatan').value.trim() });
      U.toast('Maklumat pengesah disimpan');
    };

  },

  async paparKelab() {
    const kelab = await DB.getKelab();
    U.$('#view').innerHTML = `
      <section class="card"><h2><i class="bi bi-diagram-3"></i> Senarai Kelab/Badan <small id="bilKelab"></small></h2>
        <form id="frmKelab" class="toolbar tight">
          <select id="kUnit"><option value="">Semua</option>${UNIT.map(u => `<option>${u}</option>`).join('')}</select>
          <input id="kelabBaru" placeholder="Nama kelab/badan baharu" required>
          <button class="btn" type="submit"><i class="bi bi-plus-lg"></i> Tambah</button>
        </form>
        <ol class="senarai-guru" id="senaraiKelab"></ol>
      </section>`;
    const lukisKelab = () => {
      const u = U.$('#kUnit').value;
      const s = (u ? [u] : UNIT).flatMap(unit => (kelab[unit] || []).map((k, i) => ({ k, i, unit })));
      U.$('#bilKelab').textContent = `(${s.length})`;
      U.$('#senaraiKelab').innerHTML = s.map(({ k, i, unit }, bil) => `<li value="${bil + 1}" data-unit="${U.esc(unit)}"><span>${U.esc(k)}${!u ? ` <small class="muted">(${U.esc(unit)})</small>` : ''}</span><span class="aksi">
          <button class="icon-btn" data-edit="${i}" title="Edit"><i class="bi bi-pencil-square"></i></button>
          <button class="icon-btn danger" data-del="${i}" title="Padam"><i class="bi bi-trash"></i></button></span></li>`).join('');
    };
    U.$('#kUnit').onchange = lukisKelab;
    U.$('#frmKelab').onsubmit = async e => {
      e.preventDefault();
      const u = U.$('#kUnit').value, n = U.$('#kelabBaru').value.trim();
      if (!u) { U.$('#kUnit').focus(); return U.toast('Sila pilih unit dahulu sebelum menambah kelab/badan.', 'err'); }
      if (!n) return;
      const s = kelab[u] = kelab[u] || [];
      if (s.some(k => k.toLowerCase() === n.toLowerCase())) return U.toast('Nama kelab/badan sudah ada', 'err');
      s.push(n); await DB.setKelab(kelab);
      U.$('#kelabBaru').value = ''; lukisKelab(); U.toast('Kelab/badan ditambah');
    };
    U.$('#senaraiKelab').onclick = async e => {
      const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
      if (!ed && !dl) return;
      const u = (ed || dl).closest('[data-unit]').dataset.unit, s = kelab[u] || [];
      if (ed) {
        const i = +ed.dataset.edit;
        const m = U.modal({ tajuk: 'Edit nama kelab/badan', kandungan: `<form><label>Nama<input id="edNama" value="${U.esc(s[i])}" required></label>
          <div class="actions"><button type="button" class="btn ghost" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>` });
        m.querySelector('form').onsubmit = async ev => {
          ev.preventDefault();
          const n = U.$('#edNama', m).value.trim();
          if (!n) return;
          if (s.some((k, j) => j !== i && k.toLowerCase() === n.toLowerCase())) return U.toast('Nama kelab/badan sudah ada', 'err');
          await Murid.tukarKelab(u, s[i], n);
          s[i] = n; await DB.setKelab(kelab); m.tutup(); lukisKelab(); U.toast('Nama dikemas kini');
        };
      }
      if (dl) {
        const i = +dl.dataset.del;
        if (await U.confirm(`Padam "${s[i]}" daripada senarai? Laporan lama tidak terjejas.`)) {
          await Murid.tukarKelab(u, s[i]);
          s.splice(i, 1); await DB.setKelab(kelab); lukisKelab(); U.toast('Kelab/badan dipadam');
        }
      }
    };
    lukisKelab();
  },

  async paparTempat() {
    const senarai = [...await DB.getTempat()];
    U.$('#view').innerHTML = `
      <section class="card"><h2><i class="bi bi-geo-alt"></i> Senarai Tempat <small id="bilTempat"></small></h2>
        <form id="frmTempat" class="toolbar tight">
          <input id="tempatBaru" placeholder="Nama tempat baharu" required>
          <button class="btn" type="submit"><i class="bi bi-plus-lg"></i> Tambah</button>
        </form>
        <p class="hint">Senarai ini digunakan dalam borang laporan. Pilihan Lain-lain sentiasa tersedia. Perubahan tidak menjejaskan laporan lama.</p>
        <ol class="senarai-guru" id="senaraiTempat"></ol>
      </section>`;
    const lukis = () => {
      U.$('#bilTempat').textContent = `(${senarai.length})`;
      U.$('#senaraiTempat').innerHTML = senarai.map((n, i) => `<li><span>${U.esc(n)}</span><span class="aksi">
        <button class="icon-btn" data-edit="${i}" title="Edit"><i class="bi bi-pencil-square"></i></button>
        <button class="icon-btn danger" data-del="${i}" title="Padam"><i class="bi bi-trash"></i></button></span></li>`).join('');
    };
    const sah = (n, index = -1) => {
      if (!n) return false;
      if (n.toLowerCase() === 'lain-lain' || senarai.some((s, i) => i !== index && s.toLowerCase() === n.toLowerCase())) {
        U.toast('Nama tempat sudah ada.', 'err'); return false;
      }
      return true;
    };
    U.$('#frmTempat').onsubmit = async e => {
      e.preventDefault();
      const n = U.$('#tempatBaru').value.trim();
      if (!sah(n)) return;
      senarai.push(n); await DB.setTempat(senarai);
      U.$('#tempatBaru').value = ''; lukis(); U.toast('Tempat ditambah');
    };
    U.$('#senaraiTempat').onclick = async e => {
      const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
      if (ed) {
        const i = +ed.dataset.edit;
        const m = U.modal({ tajuk: 'Edit nama tempat', kandungan: `<form><label>Nama<input id="edTempat" value="${U.esc(senarai[i])}" required></label>
          <div class="actions"><button type="button" class="btn ghost" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>` });
        m.querySelector('form').onsubmit = async ev => {
          ev.preventDefault();
          const n = U.$('#edTempat', m).value.trim();
          if (!sah(n, i)) return;
          senarai[i] = n; await DB.setTempat(senarai); m.tutup(); lukis(); U.toast('Tempat dikemas kini');
        };
      }
      if (dl) {
        const i = +dl.dataset.del;
        if (await U.confirm(`Padam "${senarai[i]}" daripada senarai? Laporan lama tidak terjejas.`)) {
          senarai.splice(i, 1); await DB.setTempat(senarai); lukis(); U.toast('Tempat dipadam');
        }
      }
    };
    lukis();
  },

  async paparGuru() {
    const guru = await DB.getGuru();
    U.$('#view').innerHTML = `
      <section class="card"><h2><i class="bi bi-person-lines-fill"></i> Senarai Guru Penasihat <small id="bilGuru"></small></h2>
        <form id="frmGuru" class="toolbar tight">
          <input id="guruBaru" placeholder="Nama guru baharu" required>
          <button class="btn" type="submit"><i class="bi bi-plus-lg"></i> Tambah</button>
          <span class="spacer"></span>
          <div class="search"><i class="bi bi-search"></i><input id="cariGuru" type="search" placeholder="Cari guru..."></div>
        </form>
        <ol class="senarai-guru" id="senaraiGuru"></ol>
      </section>`;
    let senarai = [...guru];
    const simpan = () => DB.setGuru(senarai);
    const lukis = () => {
      const q = U.$('#cariGuru').value.toLowerCase();
      U.$('#bilGuru').textContent = `(${senarai.length})`;
      U.$('#senaraiGuru').innerHTML = senarai.map((g, i) => ({ g, i })).filter(x => x.g.toLowerCase().includes(q)).map(({ g, i }) =>
        `<li value="${i + 1}"><span>${U.esc(g)}</span><span class="aksi">
          <button class="icon-btn" data-edit="${i}" title="Edit"><i class="bi bi-pencil-square"></i></button>
          <button class="icon-btn danger" data-del="${i}" title="Padam"><i class="bi bi-trash"></i></button></span></li>`).join('');
    };
    U.$('#cariGuru').oninput = lukis;
    U.$('#frmGuru').onsubmit = async e => {
      e.preventDefault();
      if (e.submitter?.type !== 'submit') return;
      const n = U.$('#guruBaru').value.trim().toUpperCase();
      if (!n) return;
      if (senarai.includes(n)) return U.toast('Nama guru sudah ada', 'err');
      senarai.push(n); await simpan();
      U.$('#guruBaru').value = ''; lukis(); U.toast('Guru ditambah');
    };
    U.$('#senaraiGuru').onclick = async e => {
      const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
      if (ed) {
        const i = +ed.dataset.edit;
        const m = U.modal({ tajuk: 'Edit nama guru', kandungan: `<form><label>Nama<input id="edNama" value="${U.esc(senarai[i])}" required></label>
          <div class="actions"><button type="button" class="btn ghost" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>` });
        m.querySelector('form').onsubmit = async ev => {
          ev.preventDefault();
          const n = U.$('#edNama', m).value.trim().toUpperCase();
          if (!n) return;
          if (n !== senarai[i] && senarai.includes(n)) return U.toast('Nama guru sudah ada', 'err');
          senarai[i] = n; await simpan(); m.tutup(); lukis(); U.toast('Nama dikemas kini');
        };
      }
      if (dl) {
        const i = +dl.dataset.del;
        if (await U.confirm(`Padam "${senarai[i]}" daripada senarai? Laporan lama tidak terjejas.`)) {
          senarai.splice(i, 1); await simpan(); lukis(); U.toast('Guru dipadam');
        }
      }
    };
    lukis();
  }
};
