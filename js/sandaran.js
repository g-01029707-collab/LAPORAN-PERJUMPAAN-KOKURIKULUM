/* Sandaran Excel versi 4; import versi 1–3 masih disokong. Media tidak dieksport. */
const Sandaran = {
  lajur: ['ID', 'Tahun', 'Tarikh', 'Hari', 'Masa', 'Tempat', 'Tempat Lain', 'Sesi', 'Unit', 'Kelab', 'Kali', 'Jumlah Ahli',
    ...[1, 2, 3, 4, 5].flatMap(t => [`T${t} Lelaki`, `T${t} Perempuan`]),
    'Guru Hadir (JSON)', 'Objektif', 'Aktiviti 1', 'Aktiviti 2', 'Aktiviti 3', 'Refleksi',
    'Disediakan Nama', 'Disediakan Jawatan', 'Disemak Nama', 'Disahkan Nama', 'Disahkan Jawatan', 'Data Contoh'],
  skema(versi = 4) {
    return { Format: ['Format', 'Versi', 'Nota'], Laporan: versi === 1 ? this.lajur : [...this.lajur, 'Jenis Sekolah', 'T6 Lelaki', 'T6 Perempuan', ...(versi >= 4 ? ['Kehadiran Nama'] : [])], Sekolah: versi === 1 ? ['Nama', 'Nama Laporan'] : ['Nama', 'Nama Laporan', 'Jenis Sekolah'],
      Guru: ['Nama'], Kelab: ['Unit', 'Nama'], Pengesah: ['Nama', 'Jawatan'], ...(versi >= 3 ? { Tempat: ['Nama'] } : {}),
      ...(versi >= 4 ? { Murid: ['ID', 'Nama', 'Jenis Sekolah', 'Tahun/Tingkatan', 'Kelas', 'Jantina'], Ahli: ['Unit', 'Kelab', 'ID Murid'], Kehadiran: ['ID Laporan', 'ID Murid', 'Nama', 'Tahun/Tingkatan', 'Kelas', 'Jantina', 'Status'] } : {}) };
  },
  teks(v) {
    if (typeof v !== 'string' || v.length > 32767) throw new Error('Teks tidak sah atau melebihi 32,767 aksara.');
    return v;
  },
  wajib(v) { const s = this.teks(v); if (!s.trim()) throw new Error('Ruangan wajib kosong.'); return s; },
  nombor(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min || v > max) throw new Error('Nilai nombor tidak sah.');
    return v;
  },
  bina(data) {
    const baris = data.laporan.map(l => [l.id, l.tahun, l.tarikh, l.hari, l.masa, l.tempat, l.tempatLain || '', l.sesi,
      l.unit, l.kelab, +l.kali, +l.jumlahAhli,
      ...[1, 2, 3, 4, 5].flatMap(t => [+l.hadir?.[t]?.l || 0, +l.hadir?.[t]?.p || 0]),
      JSON.stringify(l.guru || []), l.objektif, ...[0, 1, 2].map(i => l.aktiviti?.[i] || ''), l.refleksi || '',
      l.tt?.disedia?.nama || '', l.tt?.disedia?.jawatan || 'Setiausaha', l.tt?.disemak?.nama || '',
      l.tt?.disahkan?.nama || '', l.tt?.disahkan?.jawatan || '', l.contoh ? 1 : 0,
      l.jenisSekolah === 'rendah' ? 'rendah' : 'menengah', +l.hadir?.[6]?.l || 0, +l.hadir?.[6]?.p || 0, Array.isArray(l.murid) ? 1 : 0]);
    const isi = {
      Format: [['laporan-kokurikulum', 4, 'Jangan ubah nama helaian atau tajuk lajur. Import menggantikan SEMUA data. Gambar dan tandatangan dikosongkan; logo kembali kepada logo asal. Guru Hadir menggunakan senarai JSON. Tarikh menggunakan YYYY-MM-DD.']],
      Laporan: baris, Sekolah: [[data.sekolah.nama, data.sekolah.namaLaporan || data.sekolah.nama, data.sekolah.jenis === 'rendah' ? 'rendah' : 'menengah']],
      Guru: data.guru.map(n => [n]), Kelab: Object.entries(data.kelab).flatMap(([unit, nama]) => nama.map(n => [unit, n])),
      Pengesah: [[data.pengesah.nama, data.pengesah.jawatan]],
      Tempat: (data.tempat || TEMPAT_ASAL).map(n => [n]),
      Murid: (data.murid || []).map(m => [m.id, m.nama, Murid.jenis(m), m.tahun, m.kelas, m.jantina]),
      Ahli: Object.entries(data.ahli || {}).flatMap(([kunci, ids]) => { const [u, k] = JSON.parse(kunci); return ids.map(id => [u, k, id]); }),
      Kehadiran: data.laporan.flatMap(l => (l.murid || []).map(m => [l.id, m.id, m.nama, m.tahun, m.kelas, m.jantina, m.status]))
    };
    const wb = XLSX.utils.book_new();
    Object.entries(this.skema()).forEach(([nama, header]) => {
      const rows = [header, ...isi[nama]];
      rows.forEach(row => row.forEach(v => { if (typeof v === 'string') this.teks(v); }));
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = header.map(h => ({ wch: Math.min(36, Math.max(18, h.length + 3)) }));
      if (nama !== 'Format') ws['!autofilter'] = { ref: ws['!ref'] };
      XLSX.utils.book_append_sheet(wb, ws, nama);
    });
    return wb;
  },
  baca(wb) {
    const format = wb.Sheets.Format && XLSX.utils.sheet_to_json(wb.Sheets.Format, { header: 1, raw: true });
    const versi = format?.[1]?.[1];
    if (![1, 2, 3, 4].includes(versi)) throw new Error('Format atau versi fail tidak disokong.');
    const skema = this.skema(versi), sheets = {};
    if (wb.SheetNames.length !== Object.keys(skema).length) throw new Error('Bilangan helaian tidak sepadan dengan format export.');
    for (const [nama, header] of Object.entries(skema)) {
      const ws = wb.Sheets[nama];
      if (!ws || !ws['!ref']) throw new Error(`Helaian ${nama} tiada.`);
      const range = XLSX.utils.decode_range(ws['!ref']);
      if (range.e.r > 100000 || range.e.c !== header.length - 1 || range.s.r !== 0 || range.s.c !== 0) throw new Error(`Saiz helaian ${nama} tidak sah.`);
      for (const [key, cell] of Object.entries(ws)) {
        if (!key.startsWith('!') && (cell.f || cell.t === 'e')) throw new Error('Formula dan sel ralat tidak dibenarkan dalam fail import.');
      }
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true, blankrows: false });
      if (JSON.stringify(rows[0]) !== JSON.stringify(header)) throw new Error(`Tajuk lajur ${nama} tidak sepadan.`);
      sheets[nama] = rows.slice(1);
    }
    if (sheets.Format.length !== 1 || sheets.Format[0][0] !== 'laporan-kokurikulum' || sheets.Format[0][1] !== versi) throw new Error('Format atau versi fail tidak disokong.');
    if (sheets.Sekolah.length !== 1 || sheets.Pengesah.length !== 1) throw new Error('Maklumat sekolah atau pengesah tidak lengkap.');
    const sekolah = { nama: this.wajib(sheets.Sekolah[0][0]), namaLaporan: this.wajib(sheets.Sekolah[0][1]), logo: SEKOLAH_ASAL.logo };
    sekolah.jenis = versi === 1 ? 'menengah' : sheets.Sekolah[0][2];
    if (!['rendah', 'menengah'].includes(sekolah.jenis)) throw new Error('Jenis sekolah tidak sah.');
    const guru = sheets.Guru.map(r => this.wajib(r[0]));
    const tempat = versi >= 3 ? sheets.Tempat.map(r => this.wajib(r[0]).trim()) : [...TEMPAT_ASAL];
    if (new Set(tempat.map(n => n.toLowerCase())).size !== tempat.length || tempat.some(n => n.toLowerCase() === 'lain-lain')) throw new Error('Nama tempat berulang atau menggunakan nama Lain-lain.');
    if (new Set(guru).size !== guru.length) throw new Error('Nama guru berulang.');
    const kelab = Object.fromEntries(UNIT.map(u => [u, []]));
    sheets.Kelab.forEach(([u, n]) => {
      if (!UNIT.includes(u)) throw new Error('Unit kelab tidak sah.');
      n = this.wajib(n);
      if (kelab[u].includes(n)) throw new Error('Nama kelab berulang dalam unit sama.');
      kelab[u].push(n);
    });
    const pengesah = { nama: this.wajib(sheets.Pengesah[0][0]), jawatan: this.wajib(sheets.Pengesah[0][1]) };
    const ids = new Set();
    const laporan = sheets.Laporan.map((r, index) => {
      try {
        const id = this.nombor(r[0], 1), tahun = this.nombor(r[1], 1000, 9999);
        if (ids.has(id)) throw new Error('ID laporan berulang.');
        ids.add(id);
        const tarikh = this.wajib(r[2]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh) || !Number.isFinite(Date.parse(tarikh)) || new Date(tarikh).toISOString().slice(0, 10) !== tarikh || +tarikh.slice(0, 4) !== tahun) throw new Error('Tarikh atau tahun tidak sah.');
        const hari = this.wajib(r[3]), masa = this.wajib(r[4]), tempat = this.wajib(r[5]), tempatLain = this.teks(r[6]);
        const sesi = this.wajib(r[7]), unit = this.wajib(r[8]), namaKelab = this.wajib(r[9]);
        const jenisSekolah = versi === 1 ? 'menengah' : r[34];
        if (!['rendah', 'menengah'].includes(jenisSekolah)) throw new Error('Jenis sekolah laporan tidak sah.');
        if (hari !== U.hari(tarikh) || ![...SESI_RENDAH, ...SESI].includes(sesi) || !UNIT.includes(unit)) throw new Error('Maklumat perjumpaan tidak sah.');
        if (tempat === 'Lain-lain') this.wajib(tempatLain);
        const kali = this.nombor(r[10], 1), jumlahAhli = this.nombor(r[11], 1), hadir = {};
        let jumlah = 0;
        for (let t = 1; t <= 5; t++) {
          hadir[t] = { l: this.nombor(r[12 + (t - 1) * 2]), p: this.nombor(r[13 + (t - 1) * 2]) };
          const bil = hadir[t].l + hadir[t].p;
          jumlah += bil;
        }
        if (versi >= 2) {
          const l = this.nombor(r[35]), p = this.nombor(r[36]);
          if (jenisSekolah === 'menengah' && l + p) throw new Error('Menengah tidak mempunyai Tahun 6.');
          if (jenisSekolah === 'rendah') { hadir[6] = { l, p }; jumlah += l + p; }
        }
        if (jumlah > jumlahAhli) throw new Error('Jumlah hadir melebihi jumlah ahli.');
        const guruHadir = JSON.parse(this.teks(r[22]));
        if (!Array.isArray(guruHadir)) throw new Error('Guru hadir mesti senarai JSON.');
        guruHadir.forEach(n => this.wajib(n));
        const objektif = this.wajib(r[23]), aktiviti = [this.wajib(r[24]), this.teks(r[25]), this.teks(r[26])], refleksi = this.teks(r[27]);
        const tt = { disedia: { nama: this.wajib(r[28]), jawatan: this.teks(r[29]), img: '' },
          disemak: { nama: this.teks(r[30]), img: '' }, disahkan: { nama: this.teks(r[31]), jawatan: this.teks(r[32]), img: '' } };
        const contoh = this.nombor(r[33], 0, 1);
        const ikutNama = versi >= 4 ? this.nombor(r[37], 0, 1) : 0;
        return { id, jenisSekolah, tahun, tarikh, hari, masa, tempat, tempatLain, sesi, unit, kelab: namaKelab, kali, jumlahAhli, hadir, ...(ikutNama ? { murid: [] } : {}),
          guru: guruHadir, objektif, aktiviti, refleksi, tt, gambar: [], ...(contoh ? { contoh: 1 } : {}) };
      } catch (err) { throw new Error(`Laporan baris ${index + 2}: ${err.message}`); }
    });
    const murid = versi >= 4 ? sheets.Murid.map(r => ({ id: this.wajib(r[0]), nama: this.wajib(r[1]), jenisSekolah: this.wajib(r[2]), tahun: r[3] === '' ? '' : this.nombor(r[3], 1, r[2] === 'rendah' ? 6 : 5), kelas: this.teks(r[4]), jantina: this.teks(r[5]) })) : MURID_ASAL.map(m => ({ ...m, jenisSekolah: 'rendah' }));
    const muridIds = new Set();
    murid.forEach(m => {
      if (!['rendah', 'menengah'].includes(m.jenisSekolah) || !['', 'l', 'p'].includes(m.jantina) || muridIds.has(m.id)) throw new Error('Maklumat murid tidak sah atau ID berulang.');
      muridIds.add(m.id);
    });
    const ahli = {};
    if (versi >= 4) {
      sheets.Ahli.forEach(([u, k, id]) => {
        if (!UNIT.includes(u) || !kelab[u].includes(k) || !muridIds.has(id)) throw new Error('Keahlian merujuk unit, kelab atau murid yang tiada.');
        const key = Murid.kunci(u, k);
        ahli[key] = ahli[key] || [];
        if (ahli[key].includes(id)) throw new Error('Ahli kelab berulang.');
        ahli[key].push(id);
      });
      const peta = new Map(laporan.map(l => [l.id, l]));
      const dilihat = new Set();
      sheets.Kehadiran.forEach(r => {
        const l = peta.get(this.nombor(r[0], 1));
        if (!l || !Array.isArray(l.murid)) throw new Error('Kehadiran merujuk laporan yang tidak sah.');
        const m = { id: this.wajib(r[1]), nama: this.wajib(r[2]), tahun: r[3] === '' ? '' : this.nombor(r[3], 1, l.jenisSekolah === 'rendah' ? 6 : 5), kelas: this.teks(r[4]), jantina: this.teks(r[5]), status: this.wajib(r[6]) };
        const key = JSON.stringify([l.id, m.id]);
        if (dilihat.has(key) || !['', 'l', 'p'].includes(m.jantina) || !['hadir', 'tidak'].includes(m.status)) throw new Error('Status kehadiran tidak sah atau murid berulang.');
        dilihat.add(key); l.murid.push(m);
      });
      laporan.filter(l => Array.isArray(l.murid)).forEach(l => {
        const kira = Murid.kira(l.murid, l.jenisSekolah);
        if (l.murid.length !== l.jumlahAhli || U.aras(l).some(t => ['l', 'p'].some(j => kira[t][j] !== l.hadir[t][j]))) throw new Error('Jumlah kehadiran mengikut nama tidak sepadan dengan ringkasan.');
      });
    }
    return { laporan, sekolah, guru, kelab, pengesah, tempat, murid, ahli };
  },
  async ambil() {
    await Promise.all([DB.getSekolah(), DB.getGuru(), DB.getKelab(), DB.getPengesah(), DB.getTempat(), DB.getMurid(), DB.getAhli()]);
    return db.transaction('r', db.laporan, db.tetapan, async () => ({
      laporan: await db.laporan.toArray(), sekolah: await DB.getSekolah(), guru: await DB.getGuru(),
      kelab: await DB.getKelab(), pengesah: await DB.getPengesah(), tempat: await DB.getTempat(), murid: await DB.getMurid(), ahli: await DB.getAhli()
    }));
  },
  async ganti(data) {
    await db.transaction('rw', db.laporan, db.tetapan, async () => {
      await db.laporan.clear();
      await db.tetapan.clear();
      await db.laporan.bulkAdd(data.laporan);
      await db.tetapan.bulkPut(['sekolah', 'guru', 'kelab', 'pengesah', 'tempat', 'murid', 'ahli'].map(kunci => ({ kunci, nilai: data[kunci] })));
      // Import memulihkan keahlian fail; jangan timpa semula dengan agihan dummy.
      await db.tetapan.put({ kunci: 'ahliDummyVersi1', nilai: true });
    });
  },
  pasang() {
    const keluar = U.$('#exportExcel'), masuk = U.$('#importExcel'), fail = U.$('#failExcel');
    const sibuk = nilai => { keluar.disabled = nilai; masuk.disabled = nilai; };
    keluar.onclick = async () => {
      sibuk(true);
      try {
        const wb = this.bina(await this.ambil());
        this.baca(wb); // Pastikan fail export boleh diimport sebelum dimuat turun.
        XLSX.writeFile(wb, `Sandaran-Kokurikulum-${U.hariIni()}.xlsx`, { compression: true });
        U.toast('Fail Excel dieksport tanpa gambar, tandatangan dan logo.');
      } catch (err) { U.toast('Export gagal: ' + err.message, 'err'); }
      finally { sibuk(false); }
    };
    masuk.onclick = () => fail.click();
    fail.onchange = async () => {
      const file = fail.files[0];
      if (!file) return;
      sibuk(true);
      try {
        if (!/\.xlsx$/i.test(file.name) || file.size > 20 * 1024 * 1024) throw new Error('Pilih fail .xlsx maksimum 20 MB.');
        const data = this.baca(XLSX.read(await file.arrayBuffer(), { type: 'array' }));
        if (!await U.confirm(`Import ${data.laporan.length} laporan untuk ${data.sekolah.nama}? SEMUA laporan dan tetapan sedia ada akan diganti. Gambar dan tandatangan lama dipadam, logo kembali kepada logo asal. Tindakan ini tidak boleh dibatalkan. Export dahulu jika perlu.`, { ya: 'Ganti semua data' })) return;
        await this.ganti(data);
        await Sekolah.muat();
        Sekolah.papar();
        if (location.hash === '#tetapan') await Tetapan.papar();
        U.toast('Import berjaya. Semua data telah diganti.');
      } catch (err) { U.toast('Import gagal: ' + err.message, 'err'); }
      finally { fail.value = ''; sibuk(false); }
    };
  }
};
