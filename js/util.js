/* Utiliti umum */
const U = {
  HARI: ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'],
  BULAN: ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'],
  BULAN_PENDEK: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogs', 'Sep', 'Okt', 'Nov', 'Dis'],
  TINGKATAN: [1, 2, 3, 4, 5],

  $(s, r = document) { return r.querySelector(s); },
  $$(s, r = document) { return [...r.querySelectorAll(s)]; },

  esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  hari(tarikh) {
    if (!tarikh) return '';
    return this.HARI[new Date(tarikh + 'T00:00:00').getDay()];
  },

  tarikhPanjang(tarikh) {
    if (!tarikh) return '-';
    const d = new Date(tarikh + 'T00:00:00');
    return `${d.getDate()} ${this.BULAN[d.getMonth()]} ${d.getFullYear()}`;
  },

  tarikhPendek(tarikh) {
    if (!tarikh) return '-';
    const d = new Date(tarikh + 'T00:00:00');
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  },

  hariIni() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  toast(msg, jenis = 'ok') {
    const el = document.createElement('div');
    el.className = `toast ${jenis}`;
    el.innerHTML = `<i class="bi ${jenis === 'err' ? 'bi-exclamation-triangle' : 'bi-check-circle'}"></i> ${this.esc(msg)}`;
    this.$('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('hide'), 2800);
    setTimeout(() => el.remove(), 3300);
  },

  /* Dialog modal generik. Pulangkan elemen modal; tutup() untuk menutup. */
  modal({ tajuk, kandungan, lebar = 480 }) {
    const root = this.$('#modalRoot');
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap no-print';
    wrap.innerHTML = `<div class="modal" style="max-width:${lebar}px">
      <div class="modal-head"><h3>${this.esc(tajuk)}</h3><button class="icon-btn" data-tutup aria-label="Tutup"><i class="bi bi-x-lg"></i></button></div>
      <div class="modal-body">${kandungan}</div></div>`;
    root.appendChild(wrap);
    const tutup = () => wrap.remove();
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-tutup]')) tutup(); });
    wrap.tutup = tutup;
    return wrap;
  },

  confirm(mesej, { ya = 'Padam', jenis = 'danger' } = {}) {
    return new Promise(res => {
      const m = this.modal({
        tajuk: 'Pengesahan',
        kandungan: `<p>${this.esc(mesej)}</p>
          <div class="actions"><button class="btn ghost" data-tutup>Batal</button><button class="btn ${jenis}" data-ya>${this.esc(ya)}</button></div>`
      });
      m.addEventListener('click', e => {
        if (e.target.closest('[data-ya]')) { m.tutup(); res(true); }
        else if (e.target === m || e.target.closest('[data-tutup]')) res(false);
      });
    });
  },

  /* Baca fail imej, kecilkan, pulangkan dataURL JPEG */
  imejKeDataUrl(file, maks = 1200, kualiti = 0.8, format = 'image/jpeg') {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = rej;
      fr.onload = () => {
        const img = new Image();
        img.onerror = rej;
        img.onload = () => {
          const skala = Math.min(1, maks / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * skala);
          c.height = Math.round(img.height * skala);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL(format, kualiti));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  },

  /* Kiraan kehadiran pelajar */
  aras(l) { return l.jenisSekolah === 'rendah' ? [1, 2, 3, 4, 5, 6] : U.TINGKATAN; },
  labelAras(l) { return l.jenisSekolah === 'rendah' ? 'Tahun' : 'Tingkatan'; },
  jumlahHadir(l) {
    return U.aras(l).reduce((s, t) => s + (+l.hadir?.[t]?.l || 0) + (+l.hadir?.[t]?.p || 0), 0);
  },
  jumlahJantina(l, j) {
    return U.aras(l).reduce((s, t) => s + (+l.hadir?.[t]?.[j] || 0), 0);
  },
  peratus(l) {
    const ahli = +l.jumlahAhli || 0;
    return ahli ? Math.min(100, Math.round(U.jumlahHadir(l) / ahli * 1000) / 10) : 0;
  }
};
