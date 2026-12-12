/* Data contoh: setiap rekod ditanda contoh:1 supaya boleh dikosongkan tanpa menjejaskan data sebenar */
const Contoh = {
  _rand: null,
  _seed(n) { let s = n; this._rand = () => (s = (s * 16807) % 2147483647) / 2147483647; },
  _pilih(arr) { return arr[Math.floor(this._rand() * arr.length)]; },
  _int(a, b) { return a + Math.floor(this._rand() * (b - a + 1)); },

  _gambar(teks, warna) {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 420;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 640, 420);
    g.addColorStop(0, warna); g.addColorStop(1, '#c9a227');
    x.fillStyle = g; x.fillRect(0, 0, 640, 420);
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.font = '600 34px sans-serif'; x.textAlign = 'center';
    x.fillText(teks, 320, 220);
    return c.toDataURL('image/jpeg', 0.7);
  },

  _tandatangan() {
    const c = document.createElement('canvas');
    c.width = 400; c.height = 160;
    const x = c.getContext('2d');
    x.strokeStyle = '#0b2a5b'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(30, 100);
    for (let i = 0; i < 6; i++) x.bezierCurveTo(60 + i * 55, 20 + this._int(0, 60), 80 + i * 55, 140, 100 + i * 55, 70 + this._int(0, 30));
    x.stroke();
    return c.toDataURL('image/png');
  },

  async jana() {
    this._seed(2026);
    const guru = await DB.getGuru();
    const pengesah = await DB.getPengesah();
    const murid = ['Nur Aina binti Ahmad', 'Dayang Sarah anak Jimmy', 'Muhammad Irfan bin Roslan', 'Jessica Lim Mei Ling', 'Aiman Hakim bin Jaafar', 'Cynthia Ronald'];
    const tempat = ['Dewan Terbuka', 'Gelanggang Bola Jaring', 'Gelanggang Bola Tampar', 'Gelanggang Bola Keranjang', 'Kantin Sekolah', 'Astaka Padang Sekolah'];
    const kandungan = {
      'Beruniform': {
        obj: 'Melatih ahli dengan kemahiran asas kawad kaki dan disiplin berpasukan.',
        akt: ['Perhimpunan unit dan pemeriksaan pakaian seragam', 'Latihan kawad kaki dan arahan asas', 'Lagu unit dan penerangan kerja kursus'],
        ref: 'Ahli kelihatan bersemangat dan lebih berdisiplin. Masa latihan kawad perlu dipanjangkan pada minggu hadapan.'
      },
      'Sukan dan Permainan': {
        obj: 'Meningkatkan kecergasan fizikal dan kemahiran asas permainan di kalangan ahli.',
        akt: ['Aktiviti memanaskan badan dan regangan', 'Latihan kemahiran asas permainan', 'Perlawanan persahabatan antara kumpulan'],
        ref: 'Penyertaan ahli menggalakkan dan semangat kerjasama jelas kelihatan. Peralatan sukan perlu ditambah.'
      },
      'Kelab dan Persatuan': {
        obj: 'Memupuk minat dan kemahiran ahli melalui aktiviti kelab secara terancang.',
        akt: ['Taklimat dan pembahagian tugas ahli jawatankuasa', 'Aktiviti kumpulan mengikut bidang kelab', 'Pembentangan hasil kerja dan sesi maklum balas'],
        ref: 'Ahli aktif memberi idea. Perancangan program tahunan perlu dimuktamadkan dalam masa terdekat.'
      }
    };
    const unit = Object.keys(kandungan);
    const warna = ['#0b2a5b', '#164a9c', '#1e6bb8', '#0f3a7a'];
    const senaraiKelab = await DB.getKelab();
    const kiraKali = {};
    const rekod = [];

    for (let i = 0; i < 20; i++) {
      const d = new Date(2026, 0, 14 + i * 14);
      const tarikh = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (tarikh > U.hariIni()) break;
      const u = unit[i % 3];
      const pilihanKelab = (senaraiKelab[u] || []).slice(0, 3);
      const kelab = pilihanKelab.length ? pilihanKelab[Math.floor(i / 3) % pilihanKelab.length] : '';
      const kunci = u + '|' + kelab;
      kiraKali[kunci] = (kiraKali[kunci] || 0) + 1;
      const petang = i % 2 === 1;
      const ahli = this._int(30, 60);
      const hadir = {};
      U.TINGKATAN.forEach(t => {
        const sesuai = petang ? t <= 3 : t >= 4;
        const maks = Math.max(1, Math.round(ahli / 3 / 2));
        hadir[t] = sesuai ? { l: this._int(Math.floor(maks / 2), maks), p: this._int(Math.floor(maks / 2), maks) } : { l: 0, p: 0 };
      });
      const k = kandungan[u];
      const bilGambar = i % 4 === 0 ? 0 : this._int(2, 4);
      const gambar = Array.from({ length: bilGambar }, (_, n) => this._gambar(`${u} - Gambar ${n + 1}`, warna[n % warna.length]));
      const guruHadir = [...guru].sort(() => this._rand() - .5).slice(0, this._int(3, 5));
      const lain = i % 6 === 5;
      rekod.push({
        contoh: 1,
        tahun: d.getFullYear(),
        tarikh,
        hari: U.hari(tarikh),
        masa: petang ? '1.00 Petang - 4.00 Petang' : '9.00 Pagi - 12.00 Tengah Hari',
        tempat: lain ? 'Lain-lain' : this._pilih(tempat),
        tempatLain: lain ? 'Bilik Gerakan Unit' : '',
        sesi: petang ? 'Sesi Petang (Tingkatan 1, 2 & 3)' : 'Sesi Pagi (Tingkatan 4 & 5)',
        unit: u,
        kelab,
        kali: kiraKali[kunci],
        jumlahAhli: ahli,
        hadir,
        guru: guruHadir,
        objektif: k.obj,
        aktiviti: k.akt,
        refleksi: k.ref,
        gambar,
        tt: {
          disedia: { nama: this._pilih(murid), jawatan: 'Setiausaha', img: this._tandatangan() },
          disemak: { nama: guruHadir[0], img: this._tandatangan() },
          disahkan: { nama: pengesah.nama, jawatan: pengesah.jawatan, img: this._tandatangan() }
        }
      });
    }
    await db.laporan.bulkAdd(rekod);
    return rekod.length;
  },

  async kosongkan() {
    const ids = await db.laporan.where('contoh').equals(1).primaryKeys();
    await db.laporan.bulkDelete(ids);
    return ids.length;
  },

  bilangan() { return db.laporan.where('contoh').equals(1).count(); }
};
