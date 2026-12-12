/* Murid dan keahlian disimpan setempat. Laporan menyimpan snapshot sendiri. */
const Murid = {
  kunci(unit, kelab) { return JSON.stringify([unit, kelab]); },
  jenis(m) { return m.jenisSekolah === 'menengah' ? 'menengah' : 'rendah'; },
  snapshot(senarai, ids, jenis) {
    const pilih = new Set(ids || []);
    return senarai.filter(m => pilih.has(m.id) && this.jenis(m) === jenis).map(m => ({
      id: m.id, nama: m.nama, tahun: m.tahun, kelas: m.kelas, jantina: m.jantina, status: ''
    }));
  },
  kira(senarai, jenis) {
    const hadir = Object.fromEntries(U.aras({ jenisSekolah: jenis }).map(t => [t, { l: 0, p: 0 }]));
    senarai.forEach(m => { if (m.status === 'hadir' && hadir[m.tahun] && ['l', 'p'].includes(m.jantina)) hadir[m.tahun][m.jantina]++; });
    return hadir;
  },
  async tukarKelab(unit, lama, baharu) {
    if (lama === baharu) return;
    const ahli = await DB.getAhli(), asal = this.kunci(unit, lama);
    if (!Object.hasOwn(ahli, asal)) return;
    if (baharu) ahli[this.kunci(unit, baharu)] = ahli[asal];
    delete ahli[asal];
    await DB.setAhli(ahli);
  },
  keahlian(ahli, id) {
    return Object.entries(ahli).filter(([, ids]) => ids.includes(id)).map(([key]) => {
      const [unit, kelab] = JSON.parse(key);
      return { key, unit, kelab };
    });
  },
  ubahAhli(ahli, id, pilihan) {
    const baharu = Object.fromEntries(Object.entries(ahli).map(([key, ids]) => [key, ids.filter(i => i !== id)]));
    new Set(pilihan).forEach(key => { baharu[key] = [...(baharu[key] || []), id]; });
    return baharu;
  },
  tapis(senarai, ahli, { cari = '', kelas = '', unit = '', kelab = '' } = {}) {
    const q = cari.trim().toLowerCase();
    return senarai.filter(m => (!kelas || m.kelas === kelas) && m.nama.toLowerCase().includes(q) &&
      (!(unit || kelab) || this.keahlian(ahli, m.id).some(a => (!unit || a.unit === unit) && (!kelab || a.key === kelab))));
  },
  async papar() {
    let [senarai, kelab, ahli] = await Promise.all([DB.getMurid(), DB.getKelab(), DB.getAhli()]);
    const jenisLalai = Sekolah.data.jenis === 'rendah' ? 'rendah' : 'menengah';
    U.$('#view').innerHTML = `
      <section class="card"><h2><i class="bi bi-people"></i> Senarai Murid <small id="jumlahMurid"></small></h2>
        <p class="hint">Data awal: SK Chuping 2026, 221 murid. Nombor KP tidak disimpan. Keahlian diisi dengan agihan dummy awal (bukan keahlian sebenar). Klik Edit untuk mengurus maklumat dan beberapa keahlian kelab. Perubahan tidak menjejaskan laporan lama.</p>
        <div class="toolbar">
          <div class="search"><i class="bi bi-search"></i><input id="cariMurid" type="search" placeholder="Cari nama murid..."></div>
          <select id="kelasMurid" aria-label="Filter kelas"></select>
          <select id="unitMurid" aria-label="Filter unit"><option value="">Semua unit</option>${UNIT.map(u => `<option>${U.esc(u)}</option>`).join('')}</select>
          <select id="kelabMurid" aria-label="Filter kelab/badan"></select>
          <button class="btn" id="tambahMurid" type="button"><i class="bi bi-plus-lg"></i> Tambah Murid</button>
          <button class="btn ghost" id="exportMurid" type="button"><i class="bi bi-download"></i> Export</button>
          <button class="btn ghost" id="importMurid" type="button"><i class="bi bi-upload"></i> Import</button>
          <input id="failMurid" type="file" accept=".xlsx" hidden>
          <span id="bilMurid" class="muted"></span>
        </div>
        <div class="table-wrap senarai-murid"><table class="tbl tbl-murid"><thead><tr><th>Nama</th><th>Tahun/Tingkatan</th><th>Kelas</th><th>Jantina</th><th>Unit</th><th>Kelab/Badan</th><th class="aksi">Tindakan</th></tr></thead><tbody id="barisMurid"></tbody></table></div>
      </section>`;
    const pilihanKelab = () => {
      const u = U.$('#unitMurid').value;
      U.$('#kelabMurid').innerHTML = '<option value="">Semua kelab/badan</option>' + (u ? [u] : UNIT).flatMap(unit => (kelab[unit] || []).map(k => `<option value="${U.esc(this.kunci(unit, k))}">${U.esc(k)}${!u ? ` (${U.esc(unit)})` : ''}</option>`)).join('');
    };
    const pilihanKelas = () => {
      const asal = U.$('#kelasMurid').value;
      const kelas = [...new Set(senarai.map(m => m.kelas).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      U.$('#kelasMurid').innerHTML = '<option value="">Semua kelas</option>' + kelas.map(k => `<option>${U.esc(k)}</option>`).join('');
      U.$('#kelasMurid').value = kelas.includes(asal) ? asal : '';
    };
    const lukis = () => {
      const tapis = this.tapis(senarai, ahli, { cari: U.$('#cariMurid').value, kelas: U.$('#kelasMurid').value, unit: U.$('#unitMurid').value, kelab: U.$('#kelabMurid').value });
      U.$('#jumlahMurid').textContent = `(${senarai.length})`;
      U.$('#bilMurid').textContent = `${tapis.length} murid`;
      U.$('#barisMurid').innerHTML = tapis.map(m => {
        const senaraiAhli = this.keahlian(ahli, m.id);
        return `<tr><td>${U.esc(m.nama)}</td><td>${m.tahun ? `${this.jenis(m) === 'rendah' ? 'Tahun' : 'Tingkatan'} ${m.tahun}` : '—'}</td><td>${U.esc(m.kelas) || '—'}</td><td>${m.jantina === 'l' ? 'Lelaki' : m.jantina === 'p' ? 'Perempuan' : '—'}</td>
          <td>${senaraiAhli.map(a => `<div class="keahlian-baris">${U.esc(a.unit)}</div>`).join('') || '—'}</td>
          <td>${senaraiAhli.map(a => `<div class="keahlian-baris">${U.esc(a.kelab)}</div>`).join('') || '—'}</td>
          <td class="aksi"><button class="icon-btn" data-edit-murid="${U.esc(m.id)}" title="Edit murid" aria-label="Edit ${U.esc(m.nama)}"><i class="bi bi-pencil-square"></i></button>
          <button class="icon-btn danger" data-padam-murid="${U.esc(m.id)}" title="Padam murid" aria-label="Padam ${U.esc(m.nama)}"><i class="bi bi-trash"></i></button></td></tr>`;
      }).join('') || '<tr><td colspan="7" class="muted">Tiada murid sepadan dengan filter.</td></tr>';
    };
    const bukaBorang = murid => {
      const jenis = murid ? this.jenis(murid) : jenisLalai;
      const pilih = new Set(murid ? this.keahlian(ahli, murid.id).map(a => a.key) : []);
      const modal = U.modal({ tajuk: murid ? 'Edit Murid' : 'Tambah Murid', lebar: 800, kandungan: `
        <form id="frmMurid" class="form">
          <div class="grid g2">
            <label>Nama *<input id="mNama" value="${U.esc(murid?.nama || '')}" required maxlength="200"></label>
            <label>Jenis Sekolah *<select id="mJenis"><option value="rendah" ${jenis === 'rendah' ? 'selected' : ''}>Rendah</option><option value="menengah" ${jenis === 'menengah' ? 'selected' : ''}>Menengah</option></select></label>
            <label>Tahun/Tingkatan${murid ? '' : ' *'}<input id="mTahun" type="number" min="1" max="${jenis === 'rendah' ? 6 : 5}" step="1" value="${U.esc(murid?.tahun || '')}" ${murid ? '' : 'required'}></label>
            <label>Kelas${murid ? '' : ' *'}<input id="mKelas" value="${U.esc(murid?.kelas || '')}" maxlength="100" ${murid ? '' : 'required'}></label>
            <label>Jantina${murid ? '' : ' *'}<select id="mJantina">${murid ? '<option value="">Belum diisi</option>' : ''}<option value="l" ${murid?.jantina === 'l' ? 'selected' : ''}>Lelaki</option><option value="p" ${murid?.jantina === 'p' ? 'selected' : ''}>Perempuan</option></select></label>
          </div>
          <h3>Keahlian Unit dan Kelab/Badan</h3>
          <p class="hint">Boleh pilih lebih daripada satu kelab, termasuk merentasi unit. Kosongkan semua pilihan jika murid belum mempunyai keahlian.</p>
          ${UNIT.map(unit => `<fieldset class="keahlian-unit"><legend>${U.esc(unit)}</legend><div class="keahlian-pilihan">${(kelab[unit] || []).map(k => {
            const key = this.kunci(unit, k);
            return `<label class="chk"><input type="checkbox" data-keahlian value="${U.esc(key)}" ${pilih.has(key) ? 'checked' : ''}><span>${U.esc(k)}</span></label>`;
          }).join('') || '<p class="muted">Tiada kelab/badan dalam unit ini.</p>'}</div></fieldset>`).join('')}
          <div class="actions"><button type="button" class="btn ghost" data-tutup>Batal</button><button class="btn" id="simpanMurid" type="submit">Simpan</button></div>
        </form>` });
      const $ = s => U.$(s, modal);
      $('#mNama').focus();
      $('#mJenis').onchange = () => { $('#mTahun').max = $('#mJenis').value === 'rendah' ? 6 : 5; };
      $('#frmMurid').onsubmit = async e => {
        e.preventDefault();
        const nama = $('#mNama').value.trim().toUpperCase(), kelas = $('#mKelas').value.trim().toUpperCase();
        const tahun = $('#mTahun').value === '' ? '' : +$('#mTahun').value;
        const jenisSekolah = $('#mJenis').value, jantina = $('#mJantina').value;
        if (!nama || (!murid && !kelas)) return U.toast('Sila isi maklumat murid yang sah.', 'err');
        const sepadan = m => m.nama.toUpperCase() === nama && m.kelas.toUpperCase() === kelas && this.jenis(m) === jenisSekolah;
        if (!(murid && sepadan(murid)) && senarai.some(m => m.id !== murid?.id && sepadan(m))) return U.toast('Murid sudah ada dalam kelas ini.', 'err');
        const id = murid?.id || crypto.randomUUID();
        const rekod = { id, nama, kelas, tahun, jenisSekolah, jantina };
        const baharu = murid ? senarai.map(m => m.id === id ? rekod : m) : [...senarai, rekod];
        const kunci = U.$$('[data-keahlian]:checked', modal).map(input => input.value);
        const ahliBaharu = this.ubahAhli(ahli, id, kunci);
        $('#simpanMurid').disabled = true;
        try {
          await DB.simpanMuridDanAhli(baharu, ahliBaharu);
          senarai = baharu; ahli = ahliBaharu; modal.tutup(); pilihanKelas(); lukis();
          U.toast(murid ? 'Murid dan keahlian dikemas kini' : 'Murid dan keahlian ditambah');
        } catch (err) { U.toast('Gagal menyimpan murid. Sila cuba lagi.', 'err'); }
        finally { $('#simpanMurid').disabled = false; }
      };
    };
    U.$('#tambahMurid').onclick = () => bukaBorang();
    const failMurid = U.$('#failMurid'), importMurid = U.$('#importMurid');
    U.$('#exportMurid').onclick = () => {
      try {
        XLSX.writeFile(MuridExcel.bina(senarai, ahli), `Senarai-Murid-${U.hariIni()}.xlsx`, { compression: true });
      } catch (err) { U.toast('Gagal mengeksport senarai murid.', 'err'); }
    };
    importMurid.onclick = () => failMurid.click();
    failMurid.onchange = async () => {
      const [fail] = failMurid.files;
      failMurid.value = '';
      if (!fail) return;
      importMurid.disabled = true;
      try {
        if (!/\.xlsx$/i.test(fail.name) || fail.size > 20 * 1024 * 1024) throw new Error('Pilih fail .xlsx maksimum 20 MB.');
        const wb = XLSX.read(await fail.arrayBuffer());
        const importData = MuridExcel.baca(wb, jenisLalai, kelab);
        if (!failMurid.isConnected || !await U.confirm(`Gantikan semua ${senarai.length} rekod murid dan keahlian semasa dengan ${importData.senarai.length} rekod daripada fail ini? Laporan dan tetapan lain tidak terjejas.`)) return;
        await DB.simpanMuridDanAhli(importData.senarai, importData.ahli);
        senarai = importData.senarai; ahli = importData.ahli;
        if (failMurid.isConnected) {
          for (const id of ['cariMurid', 'kelasMurid', 'unitMurid', 'kelabMurid']) U.$(`#${id}`).value = '';
          pilihanKelas(); pilihanKelab(); lukis();
        }
        U.toast(`${senarai.length} rekod murid diimport`);
      } catch (err) { U.toast(`Gagal import: ${err.message}`, 'err'); }
      finally { importMurid.disabled = false; }
    };
    U.$('#barisMurid').onclick = async e => {
      const edit = e.target.closest('[data-edit-murid]'), padam = e.target.closest('[data-padam-murid]');
      if (!edit && !padam) return;
      const id = edit ? edit.dataset.editMurid : padam.dataset.padamMurid;
      const murid = senarai.find(m => m.id === id);
      if (!murid) return;
      if (edit) return bukaBorang(murid);
      if (!await U.confirm(`Padam "${murid.nama}" dan semua keahlian semasanya? Rekod kehadiran dalam laporan lama tidak terjejas.`)) return;
      padam.disabled = true;
      try {
        const baharu = senarai.filter(m => m.id !== id), ahliBaharu = this.ubahAhli(ahli, id, []);
        await DB.simpanMuridDanAhli(baharu, ahliBaharu);
        senarai = baharu; ahli = ahliBaharu; pilihanKelas(); lukis(); U.toast('Murid dipadam');
      } catch (err) { U.toast('Gagal memadam murid. Sila cuba lagi.', 'err'); }
      finally { padam.disabled = false; }
    };
    U.$('#cariMurid').oninput = lukis;
    U.$('#kelasMurid').onchange = lukis;
    U.$('#unitMurid').onchange = () => { pilihanKelab(); lukis(); };
    U.$('#kelabMurid').onchange = lukis;
    pilihanKelas(); pilihanKelab(); lukis();
  }
};
