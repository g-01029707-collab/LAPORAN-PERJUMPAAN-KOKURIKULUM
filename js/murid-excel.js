const MuridExcel = {
  skema: {
    Murid: ['Nama', 'Jenis Sekolah', 'Tahun/Tingkatan', 'Kelas', 'Jantina', 'ID Murid'],
    Keahlian: ['ID Murid', 'Unit', 'Kelab/Badan']
  },
  bina(senarai, ahli) {
    const wb = XLSX.utils.book_new();
    const isi = {
      Murid: senarai.map(m => [m.nama, Murid.jenis(m), m.tahun, m.kelas, m.jantina, m.id]),
      Keahlian: Object.entries(ahli).flatMap(([key, ids]) => {
        const [unit, kelab] = JSON.parse(key);
        return ids.map(id => [id, unit, kelab]);
      })
    };
    Object.entries(this.skema).forEach(([nama, header]) => {
      const ws = XLSX.utils.aoa_to_sheet([header, ...isi[nama]]);
      ws['!cols'] = header.map(h => ({ wch: /Nama|ID|Kelab/.test(h) ? 40 : 20 }));
      XLSX.utils.book_append_sheet(wb, ws, nama);
    });
    const panduan = XLSX.utils.aoa_to_sheet([
      ['Panduan Import Murid'],
      ['Kekalkan tajuk lajur. Hanya Nama wajib; medan lain boleh dikosongkan.'],
      ['Jenis Sekolah yang kosong mengikut tetapan sekolah semasa. Jantina: L atau P.'],
      ['Kekalkan ID Murid jika ingin mengimport keahlian yang disenaraikan dalam helaian Keahlian.'],
      ['Untuk senarai baharu dengan nama sahaja, kosongkan baris data dalam helaian Keahlian.'],
      ['Contoh nama: NUR AISYAH BINTI AHMAD'],
      ['Import menggantikan semua rekod murid dan keahlian semasa.']
    ]);
    panduan['!cols'] = [{ wch: 92 }];
    XLSX.utils.book_append_sheet(wb, panduan, 'Panduan');
    return wb;
  },
  baca(wb, jenisLalai, kelab) {
    const bacaHelaian = nama => {
      const ws = wb.Sheets[nama], header = this.skema[nama];
      if (!ws?.['!ref']) throw new Error(`Helaian ${nama} tiada.`);
      const range = XLSX.utils.decode_range(ws['!ref']);
      if (range.s.r !== 0 || range.s.c !== 0 || range.e.r > 100000 || range.e.c >= header.length) {
        throw new Error(`Saiz helaian ${nama} tidak sah.`);
      }
      if (Object.entries(ws).some(([key, cell]) => !key.startsWith('!') && (cell.f || cell.t === 'e'))) {
        throw new Error(`Formula dan sel ralat tidak dibenarkan dalam helaian ${nama}.`);
      }
      const [tajuk, ...rows] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
      if (!tajuk || !tajuk.length || !tajuk.every((h, i) => h === header[i])) {
        throw new Error(`Tajuk lajur ${nama} tidak sepadan dengan format export.`);
      }
      return rows.map((row, index) => ({ row, no: index + 2 }))
        .filter(({ row }) => row.some(v => String(v).trim() !== ''));
    };
    const ids = new Set(), ahli = {};
    const senarai = bacaHelaian('Murid').map(({ row, no }) => {
      const [nama, jenis, aras, kelas, jantinaAsal, idAsal] = this.skema.Murid.map((_, i) => String(row[i] ?? '').trim());
      const jenisSekolah = jenis.toLowerCase() || jenisLalai;
      const tahun = aras === '' ? '' : Number(aras);
      const jantina = jantinaAsal.toLowerCase();
      if (!nama || nama.length > 200 || kelas.length > 100 || !['rendah', 'menengah'].includes(jenisSekolah) ||
        (tahun !== '' && (!Number.isInteger(tahun) || tahun < 1 || tahun > (jenisSekolah === 'rendah' ? 6 : 5))) ||
        !['', 'l', 'p'].includes(jantina)) throw new Error(`Maklumat tidak sah pada baris ${no} helaian Murid.`);
      const id = idAsal || crypto.randomUUID();
      if (ids.has(id)) throw new Error(`ID murid berulang pada baris ${no}.`);
      ids.add(id);
      return { id, nama, jenisSekolah, tahun, kelas, jantina };
    });
    if (!senarai.length) throw new Error('Fail mesti mempunyai sekurang-kurangnya satu nama murid.');
    if (wb.Sheets.Keahlian) bacaHelaian('Keahlian').forEach(({ row: [id, unit, namaKelab], no }) => {
      if (!ids.has(String(id).trim()) || !UNIT.includes(unit) || !kelab[unit]?.includes(namaKelab)) {
        throw new Error(`ID murid, unit atau kelab tidak sah pada baris ${no} helaian Keahlian.`);
      }
      const key = Murid.kunci(unit, namaKelab);
      ahli[key] ??= [];
      ahli[key].push(String(id).trim());
    });
    Object.keys(ahli).forEach(key => { ahli[key] = [...new Set(ahli[key])]; });
    return { senarai, ahli };
  }
};
