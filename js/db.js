/* Pangkalan data (IndexedDB melalui Dexie) */
const db = new Dexie('laporan_kokurikulum_entilibon');
db.version(1).stores({
  laporan: '++id, tarikh, unit, tahun, contoh',
  tetapan: 'kunci'
});

const GURU_ASAL = [
  'ALLION JASTIN', 'ASMAWATI BINTI JASRI', 'ASRI BIN KADIR', 'AVELINE SYLVIE SAUKING', 'BIRTHILDA BINTI SAMI',
  'CHELSIE ANNE RAYMOND', 'CRISPINA SUBOL', 'CRYSTAL JOAN PETER', 'ELKANA RAKMIN', 'ERLINAH ROBERT',
  'FAIZ BIN MOHAMED SANI', 'FERANNIE MAT LUNAD', 'HARITH AZHAR BIN YAHADIN', 'HEZIANTI DANNY', 'IQBAL SYAHMI BIN SABIN',
  'JEDWINDRIE MATHEWS', 'JOSSIE BIN LANGKAT', 'JUSLIN KASMIN', 'LANA ABON', 'LEMORIN JANIN',
  'LIA ANAK ENTERING', 'LIAN AK NANANG', 'LILY DIKUL', 'LOZLY @ PUTTING LAMBUN', 'MOHAMMED FAHMI BIN KASSIM',
  'MOHD SYAWAL BIN MAAROF', 'MOULANA WILFRED', 'MUHAMMAD HAZIQ BIN SHAHARUDDIN', 'NAHIZA BINTI SUHIMIN', 'NEUMEY SUNSING',
  'NOOR ATMA BINTI NASIMAN', 'NOR AISHAH BINTI SAIDI', 'NOR AIZA BINTI BAHARUDDIN', 'NORLIRHAN BTE NANING', 'NOULY JUNI',
  'NUR EZZATI BINTI KARIM', 'NURAISA BINTI SAWANG', 'RADYNUS YUSTIN', 'RICHEAL LAZURUS', 'ROMEL MAXMILLAN JONIUS',
  'ROSE MICHAEL', 'SARIFUDDIN BIN SAIMIN', 'SHARIFAH NUR SHAERA BINTI SHARIF IDRUS', 'SHARIZAN BINTI AL RAHIM',
  'SHYDATUL NAJIHAN BINTI MUSTHA', 'SITI AISYAH BINTI BUHARI', 'STONEY MAKIM', 'SUZIAH @ TITEY BINTI RASLI', 'SUZIE JUBLY',
  'SYAHIDAH RASYIAH BINTI ABD RASHID', 'SYAIRAH ANIS BINTI AMIN', 'VALENCIA ELINO VALINTINE', 'VIVIAN MESANIS',
  'VYELLYNDA PAULUS', 'WELSON KUTORO', 'YASINTAH YOHANES'
];
const KELAB_ASAL = {
  'Beruniform': ['Bomba', 'KAPA', 'KRS', 'PBSM', 'Pengakap', 'Polis', 'PPIM'],
  'Kelab dan Persatuan': ['Agama Islam', 'Alam Sekitar', 'Bahasa Inggeris', 'Bahasa Melayu', 'Kebudayaan dan Kesenian', 'Keceriaan dan Landskap',
    'Kerjaya', 'Keusahawanan (PPKI)', 'Pencegah Jenayah', 'Pengguna dan Koperasi', 'Rukun Negara', 'Sains dan Matematik', 'SPBT'],
  'Sukan dan Permainan': ['Badminton', 'Bola Baling', 'Bola Jaring', 'Bola Sepak', 'Bola Tampar', 'Catur', 'Karate', 'Memanah', 'Olahraga', 'Sepak Takraw']
};
const PENGESAH_ASAL ={ nama: 'Encik Robin Chee @ Robin James', jawatan: 'PK Kokurikulum' };
const TEMPAT_ASAL = ['Dewan Terbuka', 'Gelanggang Bola Jaring', 'Gelanggang Bola Tampar', 'Gelanggang Bola Keranjang', 'Kantin Sekolah', 'Astaka Padang Sekolah'];

const DB = {
  async getTetapan(kunci, asal) {
    const r = await db.tetapan.get(kunci);
    if (r) return r.nilai;
    await db.tetapan.put({ kunci, nilai: asal });
    return asal;
  },
  setTetapan(kunci, nilai) { return db.tetapan.put({ kunci, nilai }); },

  getGuru() { return this.getTetapan('guru', GURU_ASAL); },
  setGuru(senarai) { return this.setTetapan('guru', senarai); },
  getKelab() { return this.getTetapan('kelab', KELAB_ASAL); },
  setKelab(k) { return this.setTetapan('kelab', k); },
  getTempat() { return this.getTetapan('tempat', TEMPAT_ASAL); },
  setTempat(senarai) { return this.setTetapan('tempat', senarai); },
  getMurid() { return this.getTetapan('murid', MURID_ASAL.map(m => ({ ...m, jenisSekolah: 'rendah' }))); },
  setMurid(senarai) { return this.setTetapan('murid', senarai); },
  async getAhli() {
    const penanda = 'ahliDummyVersi1';
    if (await db.tetapan.get(penanda)) return this.getTetapan('ahli', {});
    const [murid, kelab] = await Promise.all([this.getMurid(), this.getKelab()]);
    const ahli = this.binaAhliDummy(murid, kelab);
    return db.transaction('rw', db.tetapan, async () => {
      if (await db.tetapan.get(penanda)) return this.getTetapan('ahli', {});
      await this.setAhli(ahli);
      await db.tetapan.put({ kunci: penanda, nilai: true });
      return ahli;
    });
  },
  binaAhliDummy(murid, kelab) {
    const unit = ['Beruniform', 'Sukan dan Permainan', 'Kelab dan Persatuan'];
    if (unit.some(u => !kelab[u]?.length)) throw new Error('Agihan dummy memerlukan sekurang-kurangnya satu kelab/badan dalam setiap unit. Sila lengkapkan menu Kelab/Badan.');
    const ahli = {};
    unit.forEach(u => {
      kelab[u].forEach(k => { ahli[JSON.stringify([u, k])] = []; });
      murid.forEach((m, i) => { ahli[JSON.stringify([u, kelab[u][i % kelab[u].length]])].push(m.id); });
    });
    return ahli;
  },
  setAhli(ahli) { return this.setTetapan('ahli', ahli); },
  simpanMuridDanAhli(murid, ahli) {
    return db.transaction('rw', db.tetapan, async () => {
      await this.setMurid(murid);
      await this.setAhli(ahli);
    });
  },
  getPengesah() { return this.getTetapan('pengesah', PENGESAH_ASAL); },
  setPengesah(p) { return this.setTetapan('pengesah', p); },
  getSekolah() { return this.getTetapan('sekolah', SEKOLAH_ASAL); },
  setSekolah(s) { return this.setTetapan('sekolah', s); },

  semuaLaporan() { return db.laporan.orderBy('tarikh').reverse().toArray(); },
  getLaporan(id) { return db.laporan.get(+id); },
  simpanLaporan(l) { return l.id ? db.laporan.put(l).then(() => l.id) : db.laporan.add(l); },
  padamLaporan(id) { return db.laporan.delete(+id); }
};

const SEKOLAH_ASAL = { nama: 'SMK Entilibon', namaLaporan: 'SEKOLAH MENENGAH KEBANGSAAN ENTILIBON', logo: 'logo.png', jenis: 'menengah' };
const Sekolah = {
  data: SEKOLAH_ASAL,
  async muat() { this.data = { ...SEKOLAH_ASAL, ...await DB.getSekolah() }; },
  papar() {
    const img = U.$('.brand img');
    img.src = this.data.logo;
    img.alt = 'Logo ' + this.data.nama;
    U.$('.brand strong').textContent = this.data.nama;
    U.$('link[rel="icon"]').href = this.data.logo;
    this.tajuk();
  },
  tajuk() { document.title = `${U.$('#pageTitle').textContent} - ${this.data.nama}`; }
};
