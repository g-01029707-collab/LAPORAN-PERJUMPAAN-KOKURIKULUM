/* Penghala (hash) dan permulaan aplikasi */
const TAJUK = {
  tempat: 'Tempat',
  murid: 'Murid',
  dashboard: 'Dashboard', laporan: 'Senarai Laporan', borang: 'Laporan Baharu', lihat: 'Pratonton Laporan', kelab: 'Kelab/Badan', guru: 'Guru Penasihat', tetapan: 'Tetapan'
};

async function laluan() {
  const [bahagian, param] = (location.hash.slice(1) || 'dashboard').split('/');
  const nama = TAJUK[bahagian] ? bahagian : 'dashboard';
  const tajuk = nama === 'borang' && param ? 'Edit Laporan' : TAJUK[nama];
  U.$('#pageTitle').textContent = `${tajuk} - Sistem Laporan Kokurikulum`;
  const navAktif = nama === 'lihat' ? 'laporan' : nama;
  U.$$('[data-nav]').forEach(a => a.classList.toggle('aktif', a.dataset.nav === navAktif));
  closeMenu();
  window.scrollTo(0, 0);
  try {
    await Sekolah.muat();
    Sekolah.papar();
    if (nama === 'dashboard') await Dashboard.papar();
    else if (nama === 'laporan') await Laporan.senarai();
    else if (nama === 'borang') await Laporan.borang(param);
    else if (nama === 'lihat') await Cetak.lihat(param);
    else if (nama === 'tetapan') await Tetapan.papar();
    else if (nama === 'kelab') await Tetapan.paparKelab();
    else if (nama === 'guru') await Tetapan.paparGuru();
    else if (nama === 'tempat') await Tetapan.paparTempat();
    else if (nama === 'murid') await Murid.papar();
  } catch (err) {
    console.error(err);
    U.$('#view').innerHTML = `<div class="card"><p class="err-teks">Ralat: ${U.esc(err.message)}</p></div>`;
  }
}

function closeMenu() { U.$('#app').classList.remove('menu-buka'); }

U.$('#menuBtn').onclick = () => U.$('#app').classList.toggle('menu-buka');
U.$('#scrim').onclick = closeMenu;
window.addEventListener('hashchange', laluan);
laluan();
