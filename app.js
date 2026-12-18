/* ============================================================
   PENGATUR KEUANGAN — app.js
   Semua logika aplikasi ada di sini, tanpa library lain
   kecuali GSAP (opsional, lewat CDN) untuk animasi.
   Semua data tersimpan di localStorage HP/browser kamu,
   tidak dikirim ke mana-mana.
   Cari "✏️ BISA DIUBAH" untuk baris yang mudah diotak-atik.
   ============================================================ */
'use strict';

/* ---------- 0. ANIMASI: cek GSAP & pengaturan "kurangi gerakan" ---------- */
// Kalau GSAP gagal dimuat (misal offline), aplikasi tetap jalan normal tanpa animasi.
const PUNYA_GSAP = typeof window.gsap !== 'undefined';
const KURANGI_GERAK = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. KONSTANTA YANG MUDAH DIUBAH ---------- */

// ✏️ BISA DIUBAH: kunci penyimpanan di localStorage. Ganti kalau mau reset total data.
const KUNCI_SIMpan = 'pengatur-keuangan-v1';

// ✏️ BISA DIUBAH: kategori bawaan saat pertama kali dibuka.
// Format: { nama, jenis: 'pengeluaran' | 'pemasukan', ikon }
const KATEGORI_BAWAAN = [
  { nama: 'Makanan & Minuman', jenis: 'pengeluaran', ikon: '🍜' },
  { nama: 'Transportasi', jenis: 'pengeluaran', ikon: '🛵' },
  { nama: 'Kesehatan', jenis: 'pengeluaran', ikon: '🏥' },
  { nama: 'Pendidikan', jenis: 'pengeluaran', ikon: '📚' },
  { nama: 'Tagihan & Utilitas', jenis: 'pengeluaran', ikon: '💡' },
  { nama: 'Tak Terduga', jenis: 'pengeluaran', ikon: '🏷️' },
  { nama: 'Tabungan', jenis: 'pengeluaran', ikon: '🐷' },
  { nama: 'Lainnya', jenis: 'pengeluaran', ikon: '📦' },
  { nama: 'Gaji', jenis: 'pemasukan', ikon: '💼' },
  { nama: 'Bonus', jenis: 'pemasukan', ikon: '🎁' },
  { nama: 'Investasi', jenis: 'pemasukan', ikon: '📈' },
  { nama: 'Lainnya', jenis: 'pemasukan', ikon: '📦' },
];

// ✏️ BISA DIUBAH: pilihan warna dompet (dipakai kalau dompet tanpa foto).
const WARNA_DOMPET = ['#ff7ad9', '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#fb7185', '#2dd4bf', '#f472b6'];

// ✏️ BISA DIUBAH: ikon tiap jenis dompet.
const IKON_JENIS_DOMPET = { 'Bank': '🏦', 'E-Wallet': '📱', 'Tunai': '💵', 'PayLater': '💳', 'Investasi': '📈' };

// ✏️ BISA DIUBAH: nama bulan dalam Bahasa Indonesia.
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const NAMA_BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ✏️ BISA DIUBAH: bobot tiap faktor Skor Kesehatan Finansial (harus total 100).
const BOBOT_SKOR = { tabungan: 30, darurat: 30, disiplin: 25, arusKas: 15 };

// ✏️ BISA DIUBAH: target dana darurat yang dianggap ideal (dalam bulan pengeluaran).
const TARGET_DANA_DARURAT_BULAN = 6;

// ✏️ BISA DIUBAH: ukuran foto dompet maksimal (px) & ukuran file maksimal (MB).
const FOTO_MAX_PX = 256;
const FOTO_MAX_MB = 8;

/* ---------- 2. STATE (data aplikasi) ---------- */

// Bentuk data:
// { dompet: [], transaksi: [], anggaran: [], tujuan: [], kategori: [] }
// - dompet: { id, nama, jenis, saldoAwal, warna, foto }
// - transaksi: { id, jenis: 'pemasukan'|'pengeluaran'|'tabung'|'ambil', jumlah, kategoriId, dompetId, tanggal: 'YYYY-MM-DD', catatan, tujuanId }
// - anggaran: { id, bulan: 'YYYY-MM', kategoriId, batas }
// - tujuan: { id, nama, target, tenggat: 'YYYY-MM-DD'|null, ikon, terkumpul }
// - kategori: { id, nama, jenis, ikon }
let state = { dompet: [], transaksi: [], anggaran: [], tujuan: [], kategori: [] };

function muatState() {
  try {
    const mentah = localStorage.getItem(KUNCI_SIMpan);
    if (mentah) {
      const data = JSON.parse(mentah);
      state = {
        dompet: Array.isArray(data.dompet) ? data.dompet : [],
        transaksi: Array.isArray(data.transaksi) ? data.transaksi : [],
        anggaran: Array.isArray(data.anggaran) ? data.anggaran : [],
        tujuan: Array.isArray(data.tujuan) ? data.tujuan : [],
        kategori: Array.isArray(data.kategori) && data.kategori.length ? data.kategori : KATEGORI_BAWAAN.map(buatKategori),
      };
      return;
    }
  } catch (e) { /* kalau data rusak, mulai dari kosong */ }
  // Pertama kali dibuka: data kosong, hanya kategori bawaan yang terisi.
  state = { dompet: [], transaksi: [], anggaran: [], tujuan: [], kategori: KATEGORI_BAWAAN.map(buatKategori) };
  simpanState();
}

function simpanState() {
  try {
    localStorage.setItem(KUNCI_SIMpan, JSON.stringify(state));
  } catch (e) {
    // Penyimpanan browser penuh (biasanya karena banyak foto dompet).
    alert('Penyimpanan aplikasi penuh, data terakhir belum tersimpan. Hapus foto dompet yang tidak dipakai atau reset data, lalu coba lagi.');
  }
}

function buatKategori(k) {
  return { id: uid(), nama: k.nama, jenis: k.jenis, ikon: k.ikon };
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- 3. PEMBANTU UMUM ---------- */

const $ = (id) => document.getElementById(id);

// ✏️ BISA DIUBAH: format Rupiah. Ubah 'id-ID' kalau mau format lain.
function formatRupiah(n) {
  const angka = Math.round(n || 0);
  return (angka < 0 ? '-Rp ' : 'Rp ') + Math.abs(angka).toLocaleString('id-ID');
}

function kunciBulan(tanggal) { return (tanggal || '').slice(0, 7); } // 'YYYY-MM-DD' -> 'YYYY-MM'

function tanggalHariIni() {
  const t = new Date();
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

function formatTanggal(iso) {
  if (!iso) return '-';
  const [th, bl, hr] = iso.split('-').map(Number);
  return hr + ' ' + NAMA_BULAN_SINGKAT[bl - 1] + ' ' + th;
}

function labelTanggalRelatif(iso) {
  const hariIni = tanggalHariIni();
  if (iso === hariIni) return 'Hari ini';
  const kemarin = new Date();
  kemarin.setDate(kemarin.getDate() - 1);
  const isoKemarin = kemarin.getFullYear() + '-' + String(kemarin.getMonth() + 1).padStart(2, '0') + '-' + String(kemarin.getDate()).padStart(2, '0');
  if (iso === isoKemarin) return 'Kemarin';
  return formatTanggal(iso);
}

function cariDompet(id) { return state.dompet.find(d => d.id === id); }
function cariKategori(id) { return state.kategori.find(k => k.id === id); }
function cariTujuan(id) { return state.tujuan.find(t => t.id === id); }

/* ---------- 4. HITUNGAN TURUNAN (saldo, arus kas, skor) ---------- */

// Saldo dompet = saldo awal + pemasukan − pengeluaran − tabung + ambil
function saldoDompet(dompet) {
  let saldo = dompet.saldoAwal || 0;
  for (const trx of state.transaksi) {
    if (trx.dompetId !== dompet.id) continue;
    if (trx.jenis === 'pemasukan' || trx.jenis === 'ambil') saldo += trx.jumlah;
    else saldo -= trx.jumlah;
  }
  return saldo;
}

function totalSaldoDompet() {
  return state.dompet.reduce((s, d) => s + saldoDompet(d), 0);
}

function totalTerkumpulTujuan() {
  return state.tujuan.reduce((s, t) => s + (t.terkumpul || 0), 0);
}

// Kekayaan bersih = semua saldo dompet + semua tabungan tujuan
function kekayaanBersih() {
  return totalSaldoDompet() + totalTerkumpulTujuan();
}

function transaksiBulan(bulanKey, jenis) {
  return state.transaksi.filter(t => kunciBulan(t.tanggal) === bulanKey && (!jenis || t.jenis === jenis));
}

function totalBulan(bulanKey, jenis) {
  return transaksiBulan(bulanKey, jenis).reduce((s, t) => s + t.jumlah, 0);
}

function bulanLaluKey(bulanKey) {
  const [th, bl] = bulanKey.split('-').map(Number);
  const d = new Date(th, bl - 2, 1); // bulan sebelumnya
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

// Pengeluaran bulan ini per kategori (untuk kartu Beranda)
function pengeluaranPerKategori(bulanKey) {
  const peta = {};
  for (const trx of transaksiBulan(bulanKey, 'pengeluaran')) {
    const kat = cariKategori(trx.kategoriId);
    const nama = kat ? kat.nama : 'Tanpa kategori';
    const ikon = kat ? kat.ikon : '📦';
    if (!peta[nama]) peta[nama] = { nama, ikon, total: 0 };
    peta[nama].total += trx.jumlah;
  }
  return Object.values(peta).sort((a, b) => b.total - a.total);
}

// 6 bulan terakhir (berakhir di bulan yang sedang dipilih)
function dataEnamBulan(bulanAkhirKey) {
  const hasil = [];
  const [th, bl] = bulanAkhirKey.split('-').map(Number);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(th, bl - 1 - i, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    hasil.push({
      key,
      label: NAMA_BULAN_SINGKAT[d.getMonth()],
      masuk: totalBulan(key, 'pemasukan'),
      keluar: totalBulan(key, 'pengeluaran'),
    });
  }
  return hasil;
}

/* ---------- 5. SKOR KESEHATAN FINANSIAL (0–100) ---------- */
// Faktor: rasio tabungan, dana darurat, disiplin anggaran, arus kas.
// Masing-masing 0–100, lalu dirata-rata dengan bobot di BOBOT_SKOR.
function hitungSkor() {
  const bulan = kunciBulan(tanggalHariIni());
  const masuk = totalBulan(bulan, 'pemasukan');
  const keluar = totalBulan(bulan, 'pengeluaran');

  // 1) Rasio tabungan: berapa % pemasukan yang tidak dibelanjakan.
  let rasioTabungan;
  if (masuk > 0) rasioTabungan = Math.max(0, Math.min(100, (masuk - keluar) / masuk * 100));
  else rasioTabungan = keluar > 0 ? 0 : 50;

  // 2) Dana darurat: saldo cair (bank + e-wallet + tunai) dibagi pengeluaran bulanan.
  const saldoCair = state.dompet
    .filter(d => ['Bank', 'E-Wallet', 'Tunai'].includes(d.jenis))
    .reduce((s, d) => s + Math.max(0, saldoDompet(d)), 0);
  const rataKeluar = keluar > 0 ? keluar : (totalBulan(bulanLaluKey(bulan), 'pengeluaran') || 0);
  let danaDarurat;
  if (rataKeluar > 0) danaDarurat = Math.min(100, saldoCair / rataKeluar / TARGET_DANA_DARURAT_BULAN * 100);
  else danaDarurat = saldoCair > 0 ? 100 : 50;

  // 3) Disiplin anggaran: berapa % anggaran bulan ini yang tidak jebol.
  const anggaranBulan = state.anggaran.filter(a => a.bulan === bulan);
  let disiplin;
  if (anggaranBulan.length === 0) disiplin = 50; // belum mengatur anggaran = netral
  else {
    const jebol = anggaranBulan.filter(a => {
      const terpakai = transaksiBulan(bulan, 'pengeluaran')
        .filter(t => t.kategoriId === a.kategoriId)
        .reduce((s, t) => s + t.jumlah, 0);
      return terpakai > a.batas;
    }).length;
    disiplin = (anggaranBulan.length - jebol) / anggaranBulan.length * 100;
  }

  // 4) Arus kas: pemasukan menutupi pengeluaran atau tidak.
  let arusKas;
  if (masuk === 0 && keluar === 0) arusKas = 50;
  else if (masuk >= keluar) arusKas = 100;
  else arusKas = Math.max(0, masuk / keluar * 100);

  const total = Math.round(
    (rasioTabungan * BOBOT_SKOR.tabungan +
     danaDarurat * BOBOT_SKOR.darurat +
     disiplin * BOBOT_SKOR.disiplin +
     arusKas * BOBOT_SKOR.arusKas) / 100
  );
  return {
    total,
    faktor: [
      { nama: 'Rasio Tabungan', nilai: Math.round(rasioTabungan) },
      { nama: 'Dana Darurat', nilai: Math.round(danaDarurat) },
      { nama: 'Disiplin Anggaran', nilai: Math.round(disiplin) },
      { nama: 'Arus Kas', nilai: Math.round(arusKas) },
    ],
  };
}

function labelSkor(skor) {
  if (skor >= 80) return 'SANGAT BAGUS 🌟';
  if (skor >= 60) return 'Bagus 🙂';
  if (skor >= 40) return 'Cukup 😐';
  return 'Perlu Perhatian ⚠️';
}

/* ---------- 6. ANIMASI (GSAP) & TOAST ---------- */
// Semua animasi di sini aman: kalau GSAP tidak ada atau pengguna
// mengaktifkan "kurangi gerakan", fungsi-fungsi ini diam saja.

// Animasi masuk satu elemen (naik + fade). Ringan: hanya transform & opacity.
function animMasuk(el, tunda) {
  if (!PUNYA_GSAP || KURANGI_GERAK || !el) return;
  gsap.fromTo(el, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, delay: tunda || 0, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform,opacity' });
}

// Animasi masuk berurutan untuk daftar kartu/barang.
function animMasukBerurutan(els) {
  if (!PUNYA_GSAP || KURANGI_GERAK || !els || !els.length) return;
  gsap.fromTo(els, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform,opacity' });
}

// Animasi angka naik (misal saldo & skor) dari nilai lama ke nilai baru.
function animAngka(el, nilaiAkhir, format) {
  if (!el) return;
  const dari = parseFloat(el.dataset.nilai || '0') || 0;
  el.dataset.nilai = String(nilaiAkhir);
  if (!PUNYA_GSAP || KURANGI_GERAK) { el.textContent = format(nilaiAkhir); return; }
  const obj = { v: dari };
  gsap.to(obj, {
    v: nilaiAkhir, duration: 0.7, ease: 'power2.out', overwrite: 'auto',
    onUpdate: () => { el.textContent = format(Math.round(obj.v)); },
  });
}

// Pesan kecil yang muncul sebentar di atas nav bawah.
let toastTimer = null;
function tampilToast(pesan) {
  const lama = document.querySelector('.toast');
  if (lama) lama.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = pesan;
  document.body.appendChild(el);
  if (PUNYA_GSAP && !KURANGI_GERAK) {
    gsap.fromTo(el, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' });
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (PUNYA_GSAP && !KURANGI_GERAK) {
      gsap.to(el, { y: 10, opacity: 0, duration: 0.3, onComplete: () => el.remove() });
    } else el.remove();
  }, 2200);
}

/* ---------- 7. NAVIGASI & BULAN AKTIF ---------- */

let halamanAktif = 'beranda';
let bulanAktif = kunciBulan(tanggalHariIni()); // 'YYYY-MM'

function pindahHalaman(nama) {
  if (nama === halamanAktif) return;
  halamanAktif = nama;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('aktif'));
  const target = $('page-' + nama);
  target.classList.add('aktif');
  document.querySelectorAll('.nav-bawah button[data-page]').forEach(b => {
    b.classList.toggle('nav-aktif', b.dataset.page === nama);
  });
  // Scroll halus ke atas setiap ganti tab, supaya konten baru langsung terlihat.
  window.scrollTo({ top: 0, behavior: KURANGI_GERAK ? 'auto' : 'smooth' });
  // Animasi masuk halaman baru.
  if (PUNYA_GSAP && !KURANGI_GERAK) {
    const anak = target.querySelectorAll('.card, .barang, .judul-hari');
    if (anak.length) animMasukBerurutan(Array.from(anak).slice(0, 12));
  }
}

function perbaruiLabelBulan() {
  const [th, bl] = bulanAktif.split('-').map(Number);
  $('labelBulan').textContent = NAMA_BULAN[bl - 1] + ' ' + th;
}

function geserBulan(arah) {
  const [th, bl] = bulanAktif.split('-').map(Number);
  const d = new Date(th, bl - 1 + arah, 1);
  bulanAktif = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  perbaruiLabelBulan();
  renderSemua();
}

/* ---------- 8. RENDER: BERANDA ---------- */

function renderBeranda() {
  // Kekayaan bersih (animasi angka naik)
  animAngka($('kekayaanBersih'), kekayaanBersih(), formatRupiah);
  $('infoDompet').textContent = state.dompet.length + ' dompet · ' + state.tujuan.length + ' tujuan · aset bersih = total saldo seluruh akun';

  // Skor kesehatan finansial
  const skor = hitungSkor();
  animAngka($('skorAngka'), skor.total, (n) => String(n));
  $('skorLabel').textContent = labelSkor(skor.total);
  const keliling = 2 * Math.PI * 52; // r=52 di SVG
  const cincin = $('cincinSkor');
  cincin.style.strokeDasharray = keliling;
  // requestAnimationFrame supaya transisi CSS sempat jalan.
  requestAnimationFrame(() => {
    cincin.style.strokeDashoffset = keliling * (1 - skor.total / 100);
  });
  $('daftarFaktor').innerHTML = skor.faktor.map(f =>
    '<li><span>' + f.nama + '</span><b>' + f.nilai + '%</b></li>'
  ).join('');

  // Arus kas bulan ini vs bulan lalu
  const masuk = totalBulan(bulanAktif, 'pemasukan');
  const keluar = totalBulan(bulanAktif, 'pengeluaran');
  const masukLalu = totalBulan(bulanLaluKey(bulanAktif), 'pemasukan');
  const keluarLalu = totalBulan(bulanLaluKey(bulanAktif), 'pengeluaran');
  animAngka($('pemasukanBulan'), masuk, formatRupiah);
  animAngka($('pengeluaranBulan'), keluar, formatRupiah);
  $('pemasukanLalu').textContent = 'Bulan lalu: ' + formatRupiah(masukLalu);
  $('pengeluaranLalu').textContent = 'Bulan lalu: ' + formatRupiah(keluarLalu);
  const sisa = masuk - keluar;
  $('sisaBulan').textContent = sisa >= 0
    ? '✨ Sisa bulan ini: ' + formatRupiah(sisa)
    : '⚠️ Bulan ini minus: ' + formatRupiah(sisa);

  // Grafik 6 bulan
  const data6 = dataEnamBulan(bulanAktif);
  const maks = Math.max(1, ...data6.map(d => Math.max(d.masuk, d.keluar)));
  $('grafik6Bulan').innerHTML = data6.map(d => {
    const tMasuk = Math.max(3, d.masuk / maks * 110);
    const tKeluar = Math.max(3, d.keluar / maks * 110);
    return '<div class="kolom-grafik">' +
      '<div class="pasangan-bar">' +
      '<div class="bar masuk" style="height:' + tMasuk + 'px" title="Pemasukan ' + formatRupiah(d.masuk) + '"></div>' +
      '<div class="bar keluar" style="height:' + tKeluar + 'px" title="Pengeluaran ' + formatRupiah(d.keluar) + '"></div>' +
      '</div><span class="label-grafik">' + d.label + '</span></div>';
  }).join('');

  // Pengeluaran per kategori
  const perKat = pengeluaranPerKategori(bulanAktif);
  $('pengeluaranKategori').innerHTML = perKat.length
    ? perKat.map(k => {
        const persen = keluar > 0 ? Math.round(k.total / keluar * 100) : 0;
        return '<li class="barang" style="cursor:default">' +
          '<span class="ikon-bulat">' + k.ikon + '</span>' +
          '<span class="barang-tengah"><b>' + escapeHtml(k.nama) + '</b><small>' + persen + '% dari pengeluaran</small></span>' +
          '<span class="nominal keluar">' + formatRupiah(k.total) + '</span></li>';
      }).join('')
    : '<li class="kosong">Belum ada pengeluaran di bulan ini.</li>';
}

/* ---------- 9. RENDER: TRANSAKSI ---------- */

let kataCari = '';

function renderTransaksi() {
  const wadah = $('daftarTransaksi');
  let daftar = transaksiBulan(bulanAktif).slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id));
  // Transaksi tabung/ambil juga tampil di daftar (dengan label khusus).
  if (kataCari.trim()) {
    const q = kataCari.trim().toLowerCase();
    daftar = daftar.filter(t => {
      const kat = cariKategori(t.kategoriId);
      const dom = cariDompet(t.dompetId);
      return (t.catatan || '').toLowerCase().includes(q)
        || (kat && kat.nama.toLowerCase().includes(q))
        || (dom && dom.nama.toLowerCase().includes(q));
    });
  }
  $('transaksiKosong').hidden = daftar.length > 0;

  // Kelompokkan per hari (terbaru dulu).
  let html = '';
  let hariTerakhir = null;
  for (const trx of daftar) {
    if (trx.tanggal !== hariTerakhir) {
      hariTerakhir = trx.tanggal;
      html += '<p class="judul-hari">' + labelTanggalRelatif(trx.tanggal) + ' · ' + formatTanggal(trx.tanggal) + '</p>';
    }
    html += barisTransaksiHtml(trx);
  }
  wadah.innerHTML = html;

  // Ketuk baris = ubah; tombol ✏️ dan 🗑️ juga tersedia.
  wadah.querySelectorAll('.barang[data-trx]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-aksi]')) return; // tombol aksi urus sendiri
      bukaFormTransaksi(el.dataset.trx);
    });
  });
  wadah.querySelectorAll('[data-aksi="ubah"]').forEach(b => b.addEventListener('click', () => bukaFormTransaksi(b.dataset.trx)));
  wadah.querySelectorAll('[data-aksi="hapus"]').forEach(b => b.addEventListener('click', () => hapusTransaksi(b.dataset.trx)));
  // Animasi masuk daftar hanya saat bukan sedang mengetik pencarian
  // (supaya tidak berkedip tiap huruf yang diketik).
  if (!kataCari.trim()) {
    animMasukBerurutan(Array.from(wadah.querySelectorAll('.barang')).slice(0, 10));
  }
}

function barisTransaksiHtml(trx) {
  const kat = cariKategori(trx.kategoriId);
  const dom = cariDompet(trx.dompetId);
  const tujuan = trx.tujuanId ? cariTujuan(trx.tujuanId) : null;
  let ikon = kat ? kat.ikon : '📦';
  let judul = trx.catatan || (kat ? kat.nama : 'Transaksi');
  let sub = (kat ? kat.nama : 'Tanpa kategori') + ' · ' + (dom ? dom.nama : '—');
  let kelasNominal = 'keluar';
  let tanda = '−';
  if (trx.jenis === 'pemasukan') { kelasNominal = 'masuk'; tanda = '+'; }
  if (trx.jenis === 'tabung') { ikon = '🐷'; judul = 'Menabung: ' + (tujuan ? tujuan.nama : ''); sub = 'dari ' + (dom ? dom.nama : '—'); }
  if (trx.jenis === 'ambil') { ikon = '🐷'; judul = 'Ambil tabungan: ' + (tujuan ? tujuan.nama : ''); sub = 'ke ' + (dom ? dom.nama : '—'); kelasNominal = 'masuk'; tanda = '+'; }
  return '<div class="barang" data-trx="' + trx.id + '">' +
    '<span class="ikon-bulat">' + ikon + '</span>' +
    '<span class="barang-tengah"><b>' + escapeHtml(judul) + '</b><small>' + escapeHtml(sub) + '</small></span>' +
    '<span class="nominal ' + kelasNominal + '">' + tanda + formatRupiah(trx.jumlah) + '</span>' +
    '<button class="tombol-aksi-kecil" data-aksi="ubah" data-trx="' + trx.id + '">✏️ Ubah</button>' +
    '<button class="tombol-aksi-kecil hapus" data-aksi="hapus" data-trx="' + trx.id + '">🗑️</button>' +
    '</div>';
}

function hapusTransaksi(id) {
  const trx = state.transaksi.find(t => t.id === id);
  if (!trx) return;
  if (!confirm('Hapus transaksi ini?')) return;
  // Kalau ini transaksi tabung/ambil, kembalikan saldo tujuannya.
  if ((trx.jenis === 'tabung' || trx.jenis === 'ambil') && trx.tujuanId) {
    const tujuan = cariTujuan(trx.tujuanId);
    if (tujuan) tujuan.terkumpul = Math.max(0, (tujuan.terkumpul || 0) + (trx.jenis === 'tabung' ? -trx.jumlah : trx.jumlah));
  }
  state.transaksi = state.transaksi.filter(t => t.id !== id);
  simpanState();
  renderSemua();
  tampilToast('Transaksi dihapus 🗑️');
}

/* ---------- 10. RENDER: ANGGARAN ---------- */

function renderAnggaran() {
  const wadah = $('daftarAnggaran');
  const daftar = state.anggaran.filter(a => a.bulan === bulanAktif);
  $('anggaranKosong').hidden = daftar.length > 0;
  wadah.innerHTML = daftar.map(a => {
    const kat = cariKategori(a.kategoriId);
    const terpakai = transaksiBulan(bulanAktif, 'pengeluaran')
      .filter(t => t.kategoriId === a.kategoriId)
      .reduce((s, t) => s + t.jumlah, 0);
    const persen = a.batas > 0 ? Math.min(100, terpakai / a.batas * 100) : 0;
    const lewat = terpakai > a.batas;
    const sisa = a.batas - terpakai;
    return '<div class="barang" data-anggaran="' + a.id + '" style="flex-wrap:wrap; cursor:default">' +
      '<span class="ikon-bulat">' + (kat ? kat.ikon : '📦') + '</span>' +
      '<span class="barang-tengah"><b>' + escapeHtml(kat ? kat.nama : 'Kategori dihapus') + '</b>' +
      '<small>Terpakai ' + formatRupiah(terpakai) + ' / ' + formatRupiah(a.batas) + '</small>' +
      '<span class="bar-latar"><span class="bar-isi' + (lewat ? ' lewat' : '') + '" data-lebar="' + persen + '"></span></span>' +
      (lewat
        ? '<span class="peringatan">⚠️ Lewat batas ' + formatRupiah(terpakai - a.batas) + '</span>'
        : '<span class="info-baris"><span>Sisa ' + formatRupiah(sisa) + '</span><span>' + Math.round(persen) + '%</span></span>') +
      '</span>' +
      '<button class="tombol-aksi-kecil" data-aksi-anggaran="ubah" data-id="' + a.id + '">✏️</button>' +
      '<button class="tombol-aksi-kecil hapus" data-aksi-anggaran="hapus" data-id="' + a.id + '">🗑️</button>' +
      '</div>';
  }).join('');
  // Animasikan lebar progress bar setelah HTML terpasang.
  requestAnimationFrame(() => {
    wadah.querySelectorAll('.bar-isi').forEach(bar => { bar.style.width = bar.dataset.lebar + '%'; });
  });
  wadah.querySelectorAll('[data-aksi-anggaran="ubah"]').forEach(b => b.addEventListener('click', () => bukaFormAnggaran(b.dataset.id)));
  wadah.querySelectorAll('[data-aksi-anggaran="hapus"]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Hapus anggaran ini?')) return;
    state.anggaran = state.anggaran.filter(a => a.id !== b.dataset.id);
    simpanState(); renderSemua(); tampilToast('Anggaran dihapus 🗑️');
  }));
  animMasukBerurutan(Array.from(wadah.querySelectorAll('.barang')).slice(0, 8));
}

/* ---------- 11. RENDER: TUJUAN TABUNGAN ---------- */

function renderTujuan() {
  const wadah = $('daftarTujuan');
  $('tujuanKosong').hidden = state.tujuan.length > 0;
  wadah.innerHTML = state.tujuan.map(t => {
    const persen = t.target > 0 ? Math.min(100, (t.terkumpul || 0) / t.target * 100) : 0;
    const sisa = Math.max(0, t.target - (t.terkumpul || 0));
    let estimasi = '—';
    if (t.tenggat && sisa > 0) {
      const hariIni = new Date(tanggalHariIni() + 'T00:00:00');
      const tenggat = new Date(t.tenggat + 'T00:00:00');
      const bulanSisa = Math.max(1, Math.ceil((tenggat - hariIni) / (1000 * 60 * 60 * 24 * 30)));
      estimasi = formatRupiah(Math.ceil(sisa / bulanSisa)) + ' / bln';
    }
    return '<div class="barang" style="flex-wrap:wrap; cursor:default">' +
      '<span class="ikon-bulat">' + (t.ikon || '🎯') + '</span>' +
      '<span class="barang-tengah"><b>' + escapeHtml(t.nama) + '</b>' +
      '<small>' + formatRupiah(t.terkumpul || 0) + ' dari ' + formatRupiah(t.target) + '</small>' +
      '<span class="bar-latar"><span class="bar-isi" data-lebar="' + persen + '"></span></span>' +
      '<span class="info-baris"><span>' + Math.round(persen) + '% · ' + (t.tenggat ? 'tenggat ' + formatTanggal(t.tenggat) : 'tanpa tenggat') + '</span><span>' + estimasi + '</span></span>' +
      '</span>' +
      '<span style="display:flex; gap:6px; flex-wrap:wrap">' +
      '<button class="tombol-aksi-kecil" data-aksi-tujuan="tabung" data-id="' + t.id + '">+ Tabung</button>' +
      '<button class="tombol-aksi-kecil" data-aksi-tujuan="ambil" data-id="' + t.id + '">− Ambil</button>' +
      '<button class="tombol-aksi-kecil" data-aksi-tujuan="ubah" data-id="' + t.id + '">✏️</button>' +
      '<button class="tombol-aksi-kecil hapus" data-aksi-tujuan="hapus" data-id="' + t.id + '">🗑️</button>' +
      '</span></div>';
  }).join('');
  requestAnimationFrame(() => {
    wadah.querySelectorAll('.bar-isi').forEach(bar => { bar.style.width = bar.dataset.lebar + '%'; });
  });
  wadah.querySelectorAll('[data-aksi-tujuan="tabung"]').forEach(b => b.addEventListener('click', () => bukaFormTabung(b.dataset.id, 'tambah')));
  wadah.querySelectorAll('[data-aksi-tujuan="ambil"]').forEach(b => b.addEventListener('click', () => bukaFormTabung(b.dataset.id, 'ambil')));
  wadah.querySelectorAll('[data-aksi-tujuan="ubah"]').forEach(b => b.addEventListener('click', () => bukaFormTujuan(b.dataset.id)));
  wadah.querySelectorAll('[data-aksi-tujuan="hapus"]').forEach(b => b.addEventListener('click', () => {
    const t = cariTujuan(b.dataset.id);
    if (!t) return;
    if (!confirm('Hapus tujuan "' + t.nama + '"? Tabungan yang sudah terkumpul (' + formatRupiah(t.terkumpul || 0) + ') tidak dikembalikan otomatis ke dompet.')) return;
    state.tujuan = state.tujuan.filter(x => x.id !== b.dataset.id);
    state.transaksi = state.transaksi.filter(x => x.tujuanId !== b.dataset.id);
    simpanState(); renderSemua(); tampilToast('Tujuan dihapus 🗑️');
  }));
  animMasukBerurutan(Array.from(wadah.querySelectorAll('.barang')).slice(0, 8));
}

/* ---------- 12. RENDER: DOMPET ---------- */

function renderDompet() {
  const wadah = $('daftarDompet');
  $('dompetKosong').hidden = state.dompet.length > 0;
  wadah.innerHTML = state.dompet.map(d => {
    const saldo = saldoDompet(d);
    const isiIkon = d.foto
      ? '<img src="' + d.foto + '" alt="foto ' + escapeHtml(d.nama) + '">'
      : (IKON_JENIS_DOMPET[d.jenis] || '👛');
    const gaya = d.foto ? '' : ' style="background:' + (d.warna || '#a78bfa') + '"';
    return '<div class="barang" data-dompet="' + d.id + '">' +
      '<span class="ikon-bulat"' + gaya + '>' + isiIkon + '</span>' +
      '<span class="barang-tengah"><b>' + escapeHtml(d.nama) + '</b><small>' + d.jenis + '</small></span>' +
      '<span class="nominal' + (saldo < 0 ? ' keluar' : '') + '">' + formatRupiah(saldo) + '</span>' +
      '<button class="tombol-aksi-kecil" data-aksi-dompet="ubah" data-id="' + d.id + '">✏️ Ubah</button>' +
      '</div>';
  }).join('');
  wadah.querySelectorAll('.barang[data-dompet]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-aksi-dompet]')) return;
      bukaFormDompet(el.dataset.dompet);
    });
  });
  wadah.querySelectorAll('[data-aksi-dompet="ubah"]').forEach(b => b.addEventListener('click', () => bukaFormDompet(b.dataset.id)));
  animMasukBerurutan(Array.from(wadah.querySelectorAll('.barang')).slice(0, 8));
}

/* ---------- 13. RENDER: KATEGORI (di dalam modal) ---------- */

function renderKategori() {
  const wadah = $('daftarKategori');
  const kelompok = (jenis) => state.kategori.filter(k => k.jenis === jenis);
  let html = '';
  for (const jenis of ['pengeluaran', 'pemasukan']) {
    html += '<li style="font-weight:700; margin:10px 0 6px; list-style:none">' + (jenis === 'pengeluaran' ? 'Pengeluaran' : 'Pemasukan') + '</li>';
    html += kelompok(jenis).map(k =>
      '<li class="barang" style="cursor:default">' +
      '<span class="ikon-bulat">' + k.ikon + '</span>' +
      '<span class="barang-tengah"><b>' + escapeHtml(k.nama) + '</b></span>' +
      '<button class="tombol-aksi-kecil" data-aksi-kat="ubah" data-id="' + k.id + '">✏️ Ubah</button>' +
      '<button class="tombol-aksi-kecil hapus" data-aksi-kat="hapus" data-id="' + k.id + '">Hapus</button>' +
      '</li>'
    ).join('');
  }
  wadah.innerHTML = html;
  wadah.querySelectorAll('[data-aksi-kat="ubah"]').forEach(b => b.addEventListener('click', () => {
    const k = cariKategori(b.dataset.id);
    if (!k) return;
    $('kategoriId').value = k.id;
    $('kategoriNama').value = k.nama;
    $('kategoriJenis').value = k.jenis;
    $('kategoriIkon').value = k.ikon;
    $('kategoriNama').focus();
  }));
  wadah.querySelectorAll('[data-aksi-kat="hapus"]').forEach(b => b.addEventListener('click', () => {
    const k = cariKategori(b.dataset.id);
    if (!k) return;
    const dipakai = state.transaksi.filter(t => t.kategoriId === k.id).length;
    if (!confirm('Hapus kategori "' + k.nama + '"' + (dipakai ? ' (' + dipakai + ' transaksi jadi tanpa kategori)' : '') + '?')) return;
    state.kategori = state.kategori.filter(x => x.id !== k.id);
    state.transaksi.forEach(t => { if (t.kategoriId === k.id) t.kategoriId = null; });
    state.anggaran = state.anggaran.filter(a => a.kategoriId !== k.id);
    simpanState(); renderSemua(); renderKategori(); tampilToast('Kategori dihapus 🗑️');
  }));
}

function renderSemua() {
  renderBeranda();
  renderTransaksi();
  renderAnggaran();
  renderTujuan();
  renderDompet();
}

// Mencegah error kalau teks pengguna mengandung karakter HTML.
function escapeHtml(teks) {
  return String(teks == null ? '' : teks)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- 14. MODAL (buka / tutup) ---------- */

function bukaModal(id) {
  const m = $(id);
  m.hidden = false;
  // Scroll halus ke atas isi modal setiap dibuka.
  const konten = m.querySelector('.modal-konten');
  if (konten) konten.scrollTo({ top: 0, behavior: KURANGI_GERAK ? 'auto' : 'smooth' });
}

function tutupModal(id) {
  $(id).hidden = true;
  // Form dompet selalu dibersihkan saat ditutup, supaya pemakaian
  // berikutnya (mis. tambah foto pakai link lagi) mulai dari nol.
  if (id === 'modalDompet') bersihkanFormDompet();
}

/* ---------- 15. FORM TRANSAKSI (tambah & ubah) ---------- */

let jenisTrx = 'pengeluaran';
let trxLama = null; // transaksi yang sedang diedit (null kalau tambah baru)

function isiPilihanKategori() {
  const select = $('trxKategori');
  select.innerHTML = state.kategori
    .filter(k => k.jenis === jenisTrx)
    .map(k => '<option value="' + k.id + '">' + k.ikon + ' ' + escapeHtml(k.nama) + '</option>')
    .join('');
}

function isiPilihanDompet(selectEl) {
  if (state.dompet.length === 0) {
    selectEl.innerHTML = '<option value="">— buat dompet dulu —</option>';
    return;
  }
  selectEl.innerHTML = state.dompet.map(d =>
    '<option value="' + d.id + '">' + escapeHtml(d.nama) + ' (' + formatRupiah(saldoDompet(d)) + ')</option>'
  ).join('');
}

function aturTombolJenis() {
  $('jenisKeluar').classList.toggle('aktif-keluar', jenisTrx === 'pengeluaran');
  $('jenisMasuk').classList.toggle('aktif-masuk', jenisTrx === 'pemasukan');
  $('jenisKeluar').classList.toggle('aktif', jenisTrx === 'pengeluaran');
  $('jenisMasuk').classList.toggle('aktif', jenisTrx === 'pemasukan');
}

function bukaFormTransaksi(id) {
  trxLama = id ? state.transaksi.find(t => t.id === id) : null;
  const form = $('formTransaksi');
  form.reset();
  // Transaksi tabung/ambil diedit secukupnya (jumlah, dompet, tanggal, catatan);
  // jenis & kategorinya disembunyikan karena sudah terikat ke tujuan.
  const adalahTabung = trxLama && (trxLama.jenis === 'tabung' || trxLama.jenis === 'ambil');
  document.querySelector('.pilihan-jenis').style.display = adalahTabung ? 'none' : 'flex';
  $('trxKategori').closest('label').style.display = adalahTabung ? 'none' : 'block';
  if (trxLama) {
    jenisTrx = (trxLama.jenis === 'pemasukan') ? 'pemasukan' : 'pengeluaran';
    $('judulModalTransaksi').textContent = adalahTabung ? 'Ubah Tabungan' : 'Ubah Transaksi';
    $('trxId').value = trxLama.id;
    $('trxJumlah').value = trxLama.jumlah;
    $('trxTanggal').value = trxLama.tanggal;
    $('trxCatatan').value = trxLama.catatan || '';
  } else {
    jenisTrx = 'pengeluaran';
    $('judulModalTransaksi').textContent = 'Tambah Transaksi';
    $('trxId').value = '';
    $('trxTanggal').value = tanggalHariIni();
  }
  aturTombolJenis();
  isiPilihanKategori();
  if (trxLama && trxLama.kategoriId) $('trxKategori').value = trxLama.kategoriId;
  isiPilihanDompet($('trxDompet'));
  if (trxLama) $('trxDompet').value = trxLama.dompetId;
  bukaModal('modalTransaksi');
  $('trxJumlah').focus();
}

function simpanFormTransaksi(e) {
  e.preventDefault();
  const jumlah = Math.round(parseFloat($('trxJumlah').value) || 0);
  const dompetId = $('trxDompet').value;
  if (jumlah <= 0) { alert('Jumlah harus lebih dari 0.'); return; }
  if (!dompetId) { alert('Buat dompet dulu ya, di halaman Dompet.'); return; }
  const tanggal = $('trxTanggal').value || tanggalHariIni();
  const catatan = $('trxCatatan').value.trim();
  if (trxLama) {
    const adalahTabung = trxLama.jenis === 'tabung' || trxLama.jenis === 'ambil';
    const selisih = jumlah - trxLama.jumlah;
    // Kalau tabungan, sesuaikan saldo tujuan dengan selisihnya.
    if (adalahTabung && trxLama.tujuanId) {
      const tujuan = cariTujuan(trxLama.tujuanId);
      if (tujuan) {
        tujuan.terkumpul = Math.max(0, (tujuan.terkumpul || 0) + (trxLama.jenis === 'tabung' ? selisih : -selisih));
      }
    } else {
      trxLama.jenis = jenisTrx;
      trxLama.kategoriId = $('trxKategori').value || null;
    }
    trxLama.jumlah = jumlah;
    trxLama.dompetId = dompetId;
    trxLama.tanggal = tanggal;
    trxLama.catatan = catatan;
  } else {
    state.transaksi.push({
      id: uid(), jenis: jenisTrx, jumlah,
      kategoriId: $('trxKategori').value || null,
      dompetId, tanggal, catatan, tujuanId: null,
    });
  }
  simpanState();
  tutupModal('modalTransaksi');
  renderSemua();
  tampilToast('Transaksi tersimpan ✨');
}

/* ---------- 16. FORM DOMPET + FOTO (file / link) ---------- */

let fotoDompetSementara = null; // data URL foto yang sedang dipilih di form
let warnaDompetDipilih = WARNA_DOMPET[1];
let dompetLama = null;
let linkFotoTerakhir = ''; // link foto terakhir yang diterapkan di form ini
let generasiFormDompet = 0; // naik tiap form dibuka/dibersihkan; hasil ambil foto lama diabaikan

// Bersihkan SEMUA state form dompet (dipakai setelah simpan / hapus / tutup).
// Tanpa ini, tambah foto pakai link yang kedua bisa diam saja atau
// memakai sisa foto/link dari pemakaian pertama.
function bersihkanFormDompet() {
  generasiFormDompet++;
  fotoDompetSementara = null;
  dompetLama = null;
  linkFotoTerakhir = '';
  const form = $('formDompet');
  if (form) form.reset();
  const link = $('dompetFotoLink');
  if (link) link.value = '';
  const file = $('dompetFotoFile');
  if (file) file.value = '';
  const tombol = $('btnPakaiLinkFoto');
  if (tombol) { tombol.disabled = false; tombol.textContent = 'Pakai Link'; }
  perbaruiPratinjauFoto();
}

function renderPilihanWarna() {
  $('pilihanWarnaDompet').innerHTML = WARNA_DOMPET.map(w =>
    '<button type="button" data-warna="' + w + '" style="background:' + w + '" aria-label="warna ' + w + '"' +
    (w === warnaDompetDipilih ? ' class="pilih"' : '') + '></button>'
  ).join('');
  $('pilihanWarnaDompet').querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      warnaDompetDipilih = b.dataset.warna;
      renderPilihanWarna();
    });
  });
}

function perbaruiPratinjauFoto() {
  const wadah = $('pratinjauFotoDompet');
  if (fotoDompetSementara) {
    wadah.innerHTML = '<img src="' + fotoDompetSementara + '" alt="foto dompet">';
    $('btnHapusFotoDompet').hidden = false;
  } else {
    wadah.textContent = 'Belum ada foto';
    $('btnHapusFotoDompet').hidden = true;
  }
}

function bukaFormDompet(id) {
  generasiFormDompet++;
  linkFotoTerakhir = '';
  dompetLama = id ? cariDompet(id) : null;
  $('formDompet').reset();
  if (dompetLama) {
    $('judulModalDompet').textContent = 'Ubah Dompet';
    $('dompetId').value = dompetLama.id;
    $('dompetNama').value = dompetLama.nama;
    $('dompetJenis').value = dompetLama.jenis;
    $('dompetSaldoAwal').value = dompetLama.saldoAwal || 0;
    warnaDompetDipilih = dompetLama.warna || WARNA_DOMPET[1];
    fotoDompetSementara = dompetLama.foto || null;
    $('btnHapusDompet').hidden = false;
  } else {
    $('judulModalDompet').textContent = 'Tambah Dompet';
    $('dompetId').value = '';
    $('dompetSaldoAwal').value = 0;
    warnaDompetDipilih = WARNA_DOMPET[1];
    fotoDompetSementara = null;
    $('btnHapusDompet').hidden = true;
  }
  $('dompetFotoLink').value = '';
  renderPilihanWarna();
  perbaruiPratinjauFoto();
  bukaModal('modalDompet');
  $('dompetNama').focus();
}

// Perkecil gambar jadi maksimal FOTO_MAX_PX supaya localStorage tidak cepat penuh.
function perkecilGambar(sumber) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Batas waktu: kalau gambar tidak kunjung termuat, gagal dengan
    // pesan panduan — jangan menggantung tanpa kabar.
    const batasWaktu = setTimeout(() => reject(new Error(PANDUAN_LINK_FOTO)), 20000);
    const selesai = (fn, nilai) => { clearTimeout(batasWaktu); fn(nilai); };
    img.onload = () => {
      // SVG kadang tidak punya ukuran alami; pakai ukuran ikon sebagai patokan.
      const lebarAsli = img.naturalWidth || FOTO_MAX_PX;
      const tinggiAsli = img.naturalHeight || FOTO_MAX_PX;
      const skala = Math.min(1, FOTO_MAX_PX / Math.max(lebarAsli, tinggiAsli));
      const w = Math.max(1, Math.round(lebarAsli * skala));
      const h = Math.max(1, Math.round(tinggiAsli * skala));
      const kanvas = document.createElement('canvas');
      kanvas.width = w; kanvas.height = h;
      kanvas.getContext('2d').drawImage(img, 0, 0, w, h);
      try {
        // PNG supaya latar transparan logo tetap awet.
        selesai(resolve, kanvas.toDataURL('image/png'));
      } catch (e) {
        // Kanvas "tercemar" CORS: gambar dari server lain tidak boleh disalin.
        selesai(reject, new Error('CORS'));
      }
    };
    img.onerror = () => selesai(reject, new Error('File bukan gambar.'));
    img.src = sumber;
  });
}

function fileKeDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => perkecilGambar(reader.result).then(resolve, reject);
    reader.onerror = () => reject(new Error('Tidak bisa membaca file.'));
    reader.readAsDataURL(file);
  });
}

// ✏️ BISA DIUBAH: panduan kalau link yang ditempel bukan link gambar langsung.
const PANDUAN_LINK_FOTO =
  'Link itu bukan link gambar langsung, jadi fotonya tidak bisa diambil.\n\n' +
  'Cara dapat link yang benar:\n' +
  '1. Di Google Images, tekan lama gambarnya, lalu pilih "Salin alamat gambar".\n' +
  '2. Atau buka gambarnya di tab baru, lalu salin link di kolom alamat.\n' +
  '3. Atau unduh fotonya, lalu pakai tombol Pilih Foto.\n\n' +
  'Link gambar langsung biasanya dari server gambar (mis. googleusercontent.com) dan tidak harus berakhiran .jpg/.png.';

// Deteksi link halaman web (bukan gambar): link pendek Google, halaman
// pencarian gambar, dan halaman .html sejenisnya. Versi web ini murni
// berjalan di browser (tanpa server), jadi link seperti ini tidak bisa
// dibuka isinya — pengguna diarahkan menyalin alamat gambar langsung.
function linkHalamanWeb(url) {
  let u;
  try { u = new URL(url); } catch (e) { return false; }
  const host = u.hostname.toLowerCase();
  const jalur = u.pathname.toLowerCase();
  if (host === 'share.google') return true;
  if (/(^|\.)google\.[a-z.]+$/.test(host) && jalur.startsWith('/search')) return true;
  if (host.endsWith('bing.com') && jalur.startsWith('/images')) return true;
  if (host.endsWith('duckduckgo.com') && u.searchParams.get('iax') === 'images') return true;
  if (/\.(html?|php|aspx?)$/.test(jalur)) return true;
  return false;
}

// Coba muat URL sebagai gambar langsung (tanpa peduli ekstensi file,
// jadi link googleusercontent.com tanpa .jpg/.png tetap diterima).
// Berhasil -> data URL hasil perkecilan; kanvas tercemar CORS -> URL asli
// (ikon tetap tampil dari link-nya); gagal muat -> error panduan.
function muatGambarDariURL(url) {
  return new Promise((resolve, reject) => {
    const batasWaktu = setTimeout(() => reject(new Error(PANDUAN_LINK_FOTO)), 20000);
    const selesai = (fn, nilai) => { clearTimeout(batasWaktu); fn(nilai); };
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      perkecilGambar(url).then((hasil) => selesai(resolve, hasil), (err) => {
        if (err && err.message === 'CORS') selesai(resolve, url);
        else selesai(reject, new Error(PANDUAN_LINK_FOTO));
      });
    };
    img.onerror = () => {
      // Muat ulang tanpa CORS: kalau tampil, simpan URL-nya saja.
      const img2 = new Image();
      img2.onload = () => selesai(resolve, url);
      img2.onerror = () => selesai(reject, new Error(PANDUAN_LINK_FOTO));
      img2.src = url;
    };
    img.src = url;
  });
}

// Ambil foto dari link, lalu simpan sebagai data URL (salinan) di aplikasi.
// Jadi ikon dompet tetap tampil walau link aslinya nanti hilang.
// Link gambar tanpa ekstensi (mis. googleusercontent.com) diterima;
// SVG/AVIF diterima selama browser mendukungnya.
async function ambilFotoDariLink(url) {
  if (!/^https?:\/\//i.test(url)) throw new Error('Link harus diawali http:// atau https://');
  if (linkHalamanWeb(url)) throw new Error(PANDUAN_LINK_FOTO);
  try {
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith('image/')) {
        if (blob.size > FOTO_MAX_MB * 1024 * 1024) {
          throw new Error('Ukuran foto lebih dari ' + FOTO_MAX_MB + ' MB. Coba foto yang lebih kecil atau unduh lalu pakai Pilih Foto.');
        }
        const dataURL = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Gagal membaca gambar.'));
          reader.readAsDataURL(blob);
        });
        return await perkecilGambar(dataURL);
      }
      // Isinya halaman web, bukan gambar.
      throw new Error(PANDUAN_LINK_FOTO);
    }
  } catch (err) {
    if (err && /bukan link gambar langsung|Ukuran foto/.test(err.message || '')) throw err;
    // fetch gagal (biasanya CORS): lanjut coba muat sebagai gambar.
  }
  return muatGambarDariURL(url);
}

function simpanFormDompet(e) {
  e.preventDefault();
  const nama = $('dompetNama').value.trim();
  if (!nama) { alert('Nama dompet wajib diisi.'); return; }
  const data = {
    nama,
    jenis: $('dompetJenis').value,
    saldoAwal: Math.round(parseFloat($('dompetSaldoAwal').value) || 0),
    warna: warnaDompetDipilih,
    foto: fotoDompetSementara,
  };
  if (dompetLama) Object.assign(dompetLama, data);
  else state.dompet.push(Object.assign({ id: uid() }, data));
  simpanState();
  tutupModal('modalDompet');
  renderSemua();
  tampilToast('Dompet tersimpan ✨');
}

function hapusDompet() {
  if (!dompetLama) return;
  const jumlahTrx = state.transaksi.filter(t => t.dompetId === dompetLama.id).length;
  if (!confirm('Hapus dompet "' + dompetLama.nama + '"' + (jumlahTrx ? ' beserta ' + jumlahTrx + ' transaksinya' : '') + '?')) return;
  state.transaksi = state.transaksi.filter(t => t.dompetId !== dompetLama.id);
  state.dompet = state.dompet.filter(d => d.id !== dompetLama.id);
  simpanState();
  tutupModal('modalDompet');
  renderSemua();
  tampilToast('Dompet dihapus 🗑️');
}

/* ---------- 17. FORM ANGGARAN ---------- */

function bukaFormAnggaran(id) {
  const anggaran = id ? state.anggaran.find(a => a.id === id) : null;
  const select = $('anggaranKategori');
  select.innerHTML = state.kategori
    .filter(k => k.jenis === 'pengeluaran')
    .map(k => '<option value="' + k.id + '">' + k.ikon + ' ' + escapeHtml(k.nama) + '</option>')
    .join('');
  if (anggaran) {
    select.value = anggaran.kategoriId;
    $('anggaranBatas').value = anggaran.batas;
    select.dataset.editId = anggaran.id;
  } else {
    $('anggaranBatas').value = '';
    delete select.dataset.editId;
  }
  bukaModal('modalAnggaran');
}

function simpanFormAnggaran(e) {
  e.preventDefault();
  const kategoriId = $('anggaranKategori').value;
  const batas = Math.round(parseFloat($('anggaranBatas').value) || 0);
  if (!kategoriId || batas <= 0) { alert('Pilih kategori dan isi batas lebih dari 0.'); return; }
  const editId = $('anggaranKategori').dataset.editId;
  if (editId) {
    const a = state.anggaran.find(x => x.id === editId);
    if (a) { a.kategoriId = kategoriId; a.batas = batas; }
  } else {
    const sudahAda = state.anggaran.find(a => a.bulan === bulanAktif && a.kategoriId === kategoriId);
    if (sudahAda) sudahAda.batas = batas; // sudah ada -> perbarui batasnya
    else state.anggaran.push({ id: uid(), bulan: bulanAktif, kategoriId, batas });
  }
  simpanState();
  tutupModal('modalAnggaran');
  renderSemua();
  tampilToast('Anggaran tersimpan ✨');
}

/* ---------- 18. FORM TUJUAN & TABUNG / AMBIL ---------- */

function bukaFormTujuan(id) {
  const tujuan = id ? cariTujuan(id) : null;
  $('formTujuan').reset();
  if (tujuan) {
    $('judulModalTujuan').textContent = 'Ubah Tujuan';
    $('tujuanId').value = tujuan.id;
    $('tujuanNama').value = tujuan.nama;
    $('tujuanTarget').value = tujuan.target;
    $('tujuanTenggat').value = tujuan.tenggat || '';
    $('tujuanIkon').value = tujuan.ikon || '🎯';
    $('btnHapusTujuan').hidden = false;
  } else {
    $('judulModalTujuan').textContent = 'Tambah Tujuan';
    $('tujuanId').value = '';
    $('tujuanIkon').value = '🎯';
    $('btnHapusTujuan').hidden = true;
  }
  bukaModal('modalTujuan');
  $('tujuanNama').focus();
}

function simpanFormTujuan(e) {
  e.preventDefault();
  const nama = $('tujuanNama').value.trim();
  const target = Math.round(parseFloat($('tujuanTarget').value) || 0);
  if (!nama || target <= 0) { alert('Isi nama dan target lebih dari 0.'); return; }
  const id = $('tujuanId').value;
  if (id) {
    const t = cariTujuan(id);
    if (t) {
      t.nama = nama; t.target = target;
      t.tenggat = $('tujuanTenggat').value || null;
      t.ikon = $('tujuanIkon').value.trim() || '🎯';
    }
  } else {
    state.tujuan.push({
      id: uid(), nama, target,
      tenggat: $('tujuanTenggat').value || null,
      ikon: $('tujuanIkon').value.trim() || '🎯',
      terkumpul: 0,
    });
  }
  simpanState();
  tutupModal('modalTujuan');
  renderSemua();
  tampilToast('Tujuan tersimpan ✨');
}

function hapusTujuanForm() {
  const id = $('tujuanId').value;
  const t = id ? cariTujuan(id) : null;
  if (!t) return;
  if (!confirm('Hapus tujuan "' + t.nama + '"? Tabungan yang sudah terkumpul (' + formatRupiah(t.terkumpul || 0) + ') tidak dikembalikan otomatis ke dompet.')) return;
  state.tujuan = state.tujuan.filter(x => x.id !== id);
  state.transaksi = state.transaksi.filter(x => x.tujuanId !== id);
  simpanState();
  tutupModal('modalTujuan');
  renderSemua();
  tampilToast('Tujuan dihapus 🗑️');
}

function bukaFormTabung(tujuanId, arah) {
  const tujuan = cariTujuan(tujuanId);
  if (!tujuan) return;
  $('tabungTujuanId').value = tujuanId;
  $('tabungArah').value = arah;
  $('judulModalTabung').textContent = arah === 'tambah' ? 'Tabung ke ' + tujuan.nama : 'Ambil dari ' + tujuan.nama;
  $('tabungJumlah').value = '';
  isiPilihanDompet($('tabungDompet'));
  $('btnSimpanTabung').textContent = arah === 'tambah' ? 'Simpan Tabungan' : 'Ambil Uang';
  bukaModal('modalTabung');
  $('tabungJumlah').focus();
}

function simpanFormTabung(e) {
  e.preventDefault();
  const tujuan = cariTujuan($('tabungTujuanId').value);
  const arah = $('tabungArah').value;
  const jumlah = Math.round(parseFloat($('tabungJumlah').value) || 0);
  const dompetId = $('tabungDompet').value;
  if (!tujuan) return;
  if (jumlah <= 0) { alert('Jumlah harus lebih dari 0.'); return; }
  if (!dompetId) { alert('Buat dompet dulu ya.'); return; }
  if (arah === 'ambil' && jumlah > (tujuan.terkumpul || 0)) {
    alert('Tabungan hanya ' + formatRupiah(tujuan.terkumpul || 0) + '. Tidak bisa ambil lebih.');
    return;
  }
  state.transaksi.push({
    id: uid(),
    jenis: arah === 'tambah' ? 'tabung' : 'ambil',
    jumlah, kategoriId: kategoriTabunganId(), dompetId,
    tanggal: tanggalHariIni(),
    catatan: (arah === 'tambah' ? 'Tabung: ' : 'Ambil: ') + tujuan.nama,
    tujuanId: tujuan.id,
  });
  tujuan.terkumpul = Math.max(0, (tujuan.terkumpul || 0) + (arah === 'tambah' ? jumlah : -jumlah));
  simpanState();
  tutupModal('modalTabung');
  renderSemua();
  tampilToast(arah === 'tambah' ? 'Tabungan bertambah 🐷' : 'Uang diambil dari tabungan 💸');
}

function kategoriTabunganId() {
  const kat = state.kategori.find(k => k.nama === 'Tabungan');
  return kat ? kat.id : null;
}

/* ---------- 19. FORM KATEGORI ---------- */

function simpanFormKategori(e) {
  e.preventDefault();
  const nama = $('kategoriNama').value.trim();
  const jenis = $('kategoriJenis').value;
  const ikon = $('kategoriIkon').value.trim() || '📦';
  if (!nama) { alert('Nama kategori wajib diisi.'); return; }
  const id = $('kategoriId').value;
  if (id) {
    const k = cariKategori(id);
    if (k) { k.nama = nama; k.jenis = jenis; k.ikon = ikon; }
  } else {
    state.kategori.push({ id: uid(), nama, jenis, ikon });
  }
  simpanState();
  $('kategoriId').value = '';
  $('kategoriNama').value = '';
  $('kategoriIkon').value = '📦';
  renderKategori();
  renderSemua();
  tampilToast('Kategori tersimpan ✨');
}

/* ---------- 20. CATAT CEPAT (parser teks bebas) ---------- */

// ✏️ BISA DIUBAH: kata kunci dompet. Tambahkan nama bank/e-wallet lain di sini.
const KATA_DOMPET = {
  blu: 'Blu', gopay: 'Gopay', 'go-pay': 'Gopay', dana: 'DANA', ovo: 'OVO',
  bca: 'BCA', bri: 'BRI', mandiri: 'Mandiri', bni: 'BNI', permata: 'Permata',
  shopeepay: 'ShopeePay', krom: 'Krom', tunai: 'Tunai', cash: 'Tunai',
  binance: 'Binance', seabank: 'SeaBank', jago: 'Jago', cimb: 'CIMB',
};

// ✏️ BISA DIUBAH: kata kunci kategori. Tambahkan kata lain sesukamu.
const KATA_KATEGORI = [
  { kata: ['makan', 'mie', 'ayam', 'kopi', 'jajan', 'gorengan', 'nasi', 'soto', 'bakso', 'minum', 'pizza', 'burger', 'boba', 'es teh'], kategori: 'Makanan & Minuman' },
  { kata: ['gojek', 'grab', 'bensin', 'parkir', 'ojek', 'bus', 'kereta', 'tol', 'angkot'], kategori: 'Transportasi' },
  { kata: ['listrik', 'air', 'internet', 'wifi', 'pulsa', 'kuota', 'langganan', 'netflix', 'spotify'], kategori: 'Tagihan & Utilitas' },
  { kata: ['obat', 'dokter', 'vitamin', 'apotek', 'klinik', 'rumah sakit'], kategori: 'Kesehatan' },
  { kata: ['buku', 'kursus', 'les', 'sekolah', 'kuliah', 'belajar'], kategori: 'Pendidikan' },
  { kata: ['gaji', 'gajian', 'bonus', 'thr', 'honor'], kategori: 'Gaji' },
];

// ✏️ BISA DIUBAH: kata yang menandakan pemasukan (selain itu dianggap pengeluaran).
const KATA_MASUK = ['gaji', 'gajian', 'bonus', 'thr', 'dapat', 'terima', 'jual', 'masuk', 'refund', 'honor'];

// Baca jumlah dari teks: "35k" -> 35000, "1,5jt" -> 1500000, "50.000" -> 50000, "18rb" -> 18000.
function parseJumlah(teks) {
  const m = teks.match(/(\d{1,3}(?:[.\s]\d{3})+|\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)?/i);
  if (!m) return null;
  const angka = m[1].replace(/\s/g, '');
  const akhiran = (m[2] || '').toLowerCase();
  let nilai;
  if (/^\d{1,3}(\.\d{3})+$/.test(angka)) nilai = parseInt(angka.replace(/\./g, ''), 10);
  else if (angka.includes(',')) nilai = parseFloat(angka.replace(/\./g, '').replace(',', '.'));
  else nilai = parseFloat(angka);
  if (akhiran === 'jt' || akhiran === 'juta') nilai *= 1000000;
  else if (akhiran === 'rb' || akhiran === 'ribu' || akhiran === 'k') nilai *= 1000;
  return Math.round(nilai);
}

// Ubah teks bebas jadi draf transaksi. Kembalikan null kalau tidak ada jumlah.
function parseCatatCepat(teksAsli) {
  const teks = teksAsli.trim();
  if (!teks) return null;
  const jumlah = parseJumlah(teks);
  if (!jumlah) return null;
  const kecil = teks.toLowerCase();
  const jenis = KATA_MASUK.some(k => kecil.includes(k)) ? 'pemasukan' : 'pengeluaran';
  // Cari dompet: nama dompet milik user dulu, baru kata kunci umum.
  let dompetId = null;
  for (const d of state.dompet) {
    if (d.nama && kecil.includes(d.nama.toLowerCase())) { dompetId = d.id; break; }
  }
  if (!dompetId) {
    for (const [kata, nama] of Object.entries(KATA_DOMPET)) {
      if (kecil.includes(kata)) {
        const cocok = state.dompet.find(d => d.nama.toLowerCase().includes(nama.toLowerCase()));
        if (cocok) dompetId = cocok.id;
        break;
      }
    }
  }
  // Cari kategori dari kata kunci, kalau tidak ketemu pakai "Lainnya".
  let kategoriId = null;
  for (const grup of KATA_KATEGORI) {
    if (grup.kata.some(k => kecil.includes(k))) {
      const kat = state.kategori.find(k => k.nama === grup.kategori);
      if (kat) kategoriId = kat.id;
      break;
    }
  }
  if (!kategoriId) {
    const lain = state.kategori.find(k => k.nama === 'Lainnya' && k.jenis === jenis);
    if (lain) kategoriId = lain.id;
  }
  return { jumlah, jenis, kategoriId, dompetId, tanggal: tanggalHariIni(), catatan: teks };
}

let drafCatatCepat = null;

function ubahJadiDraf() {
  const teks = $('inputCatatCepat').value;
  const hasil = parseCatatCepat(teks);
  if (!hasil) {
    tampilToast('Tidak ketemu jumlahnya. Contoh: "kopi 18k gopay"');
    return;
  }
  drafCatatCepat = hasil;
  const opsiKategori = state.kategori.filter(k => k.jenis === hasil.jenis)
    .map(k => '<option value="' + k.id + '"' + (k.id === hasil.kategoriId ? ' selected' : '') + '>' + k.ikon + ' ' + escapeHtml(k.nama) + '</option>').join('');
  const opsiDompet = state.dompet.length
    ? state.dompet.map(d => '<option value="' + d.id + '"' + (d.id === hasil.dompetId ? ' selected' : '') + '>' + escapeHtml(d.nama) + '</option>').join('')
    : '<option value="">— buat dompet dulu —</option>';
  $('isiDraf').innerHTML =
    '<p>Jenis: <b>' + (hasil.jenis === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran') + '</b></p>' +
    '<label>Jumlah (Rp)<input type="number" id="drafJumlah" min="0" value="' + hasil.jumlah + '"></label>' +
    '<label>Kategori<select id="drafKategori">' + opsiKategori + '</select></label>' +
    '<label>Dompet<select id="drafDompet">' + opsiDompet + '</select></label>' +
    '<label>Tanggal<input type="date" id="drafTanggal" value="' + hasil.tanggal + '"></label>' +
    '<label>Catatan<input type="text" id="drafCatatan" value="' + escapeHtml(hasil.catatan) + '" maxlength="100"></label>';
  $('drafCatatCepat').hidden = false;
  if (PUNYA_GSAP && !KURANGI_GERAK) animMasuk($('drafCatatCepat'), 0);
}

function simpanDraf() {
  if (!drafCatatCepat) return;
  const jumlah = Math.round(parseFloat($('drafJumlah').value) || 0);
  const dompetId = $('drafDompet').value;
  if (jumlah <= 0) { alert('Jumlah harus lebih dari 0.'); return; }
  if (!dompetId) { alert('Buat dompet dulu ya, di halaman Dompet.'); return; }
  state.transaksi.push({
    id: uid(),
    jenis: drafCatatCepat.jenis,
    jumlah,
    kategoriId: $('drafKategori').value || null,
    dompetId,
    tanggal: $('drafTanggal').value || tanggalHariIni(),
    catatan: $('drafCatatan').value.trim(),
    tujuanId: null,
  });
  simpanState();
  drafCatatCepat = null;
  $('drafCatatCepat').hidden = true;
  $('inputCatatCepat').value = '';
  tutupModal('modalCatatCepat');
  renderSemua();
  tampilToast('Transaksi tersimpan ✨');
}

/* ---------- 21. RESET DATA ---------- */

// Pilihan reset yang sedang dipilih: 'transaksi' atau 'semua'.
let modeReset = 'transaksi';

// Tampilkan jumlah data yang akan dihapus sesuai pilihan.
function perbaruiInfoReset() {
  $('opsiResetTransaksi').classList.toggle('terpilih', modeReset === 'transaksi');
  $('opsiResetSemua').classList.toggle('terpilih', modeReset === 'semua');
  if (modeReset === 'transaksi') {
    $('infoReset').textContent =
      'Yang dihapus: ' + state.transaksi.length + ' transaksi. ' +
      'Dompet (' + state.dompet.length + '), anggaran (' + state.anggaran.length + '), ' +
      'tujuan (' + state.tujuan.length + '), dan kategori (' + state.kategori.length + ') tetap ada.';
  } else {
    $('infoReset').textContent =
      'Yang dihapus: ' + state.dompet.length + ' dompet, ' + state.transaksi.length + ' transaksi, ' +
      state.anggaran.length + ' anggaran, dan ' + state.tujuan.length + ' tujuan. ' +
      'Kategori (' + state.kategori.length + ') diganti kategori bawaan.';
  }
  // Tombol konfirmasi hanya aktif kalau sudah ketik RESET persis.
  $('btnKonfirmasiReset').disabled = $('inputKonfirmasiReset').value.trim() !== 'RESET';
}

function bukaModalReset() {
  modeReset = 'transaksi';
  $('inputKonfirmasiReset').value = '';
  perbaruiInfoReset();
  bukaModal('modalReset');
}

function jalankanReset() {
  if ($('inputKonfirmasiReset').value.trim() !== 'RESET') return;
  if (modeReset === 'transaksi') {
    // Hapus semua transaksi: saldo dompet otomatis kembali ke saldo awal
    // (saldo dihitung dari saldoAwal + transaksi), tabungan tujuan ke 0.
    state.transaksi = [];
    state.tujuan.forEach(t => { t.terkumpul = 0; });
    simpanState();
    tutupModal('modalReset');
    renderSemua();
    tampilToast('Semua transaksi dihapus 🗑️');
  } else {
    // Reset semua: kembali seperti pertama kali aplikasi dibuka.
    state = { dompet: [], transaksi: [], anggaran: [], tujuan: [], kategori: KATEGORI_BAWAAN.map(buatKategori) };
    simpanState();
    tutupModal('modalReset');
    renderSemua();
    tampilToast('Semua data direset 🗑️');
  }
}

/* ---------- 22. IKAT SEMUA TOMBOL & FORM ---------- */

function ikatEvent() {
  // Navigasi bawah
  document.querySelectorAll('.nav-bawah button[data-page]').forEach(b => {
    b.addEventListener('click', () => pindahHalaman(b.dataset.page));
  });
  $('navTambah').addEventListener('click', () => bukaFormTransaksi());

  // Navigasi bulan
  $('btnBulanPrev').addEventListener('click', () => geserBulan(-1));
  $('btnBulanNext').addEventListener('click', () => geserBulan(1));

  // Pencarian transaksi (langsung tersaring sambil mengetik)
  $('cariTransaksi').addEventListener('input', (e) => {
    kataCari = e.target.value;
    renderTransaksi();
  });

  // Tombol-tombol tambah di tiap halaman
  $('btnTambahDompet').addEventListener('click', () => bukaFormDompet());
  $('btnTambahAnggaran').addEventListener('click', () => bukaFormAnggaran());
  $('btnTambahTujuan').addEventListener('click', () => bukaFormTujuan());
  $('btnKelolaKategori').addEventListener('click', () => {
    $('kategoriId').value = '';
    $('kategoriNama').value = '';
    $('kategoriIkon').value = '📦';
    renderKategori();
    bukaModal('modalKategori');
  });

  // Catat Cepat
  $('btnCatatCepat').addEventListener('click', () => {
    $('inputCatatCepat').value = '';
    $('drafCatatCepat').hidden = true;
    drafCatatCepat = null;
    bukaModal('modalCatatCepat');
    $('inputCatatCepat').focus();
  });
  $('btnUbahJadiTransaksi').addEventListener('click', ubahJadiDraf);
  $('inputCatatCepat').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ubahJadiDraf();
  });
  $('btnSimpanDraf').addEventListener('click', simpanDraf);
  $('btnBuangDraf').addEventListener('click', () => {
    drafCatatCepat = null;
    $('drafCatatCepat').hidden = true;
    $('inputCatatCepat').value = '';
    $('inputCatatCepat').focus();
  });

  // Tutup modal (tombol ✕ dan ketuk latar)
  document.querySelectorAll('[data-tutup]').forEach(b => {
    b.addEventListener('click', () => tutupModal(b.dataset.tutup));
  });
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', (e) => { if (e.target === m) tutupModal(m.id); });
  });

  // Form transaksi + pilihan jenis
  $('jenisKeluar').addEventListener('click', () => { jenisTrx = 'pengeluaran'; aturTombolJenis(); isiPilihanKategori(); });
  $('jenisMasuk').addEventListener('click', () => { jenisTrx = 'pemasukan'; aturTombolJenis(); isiPilihanKategori(); });
  $('formTransaksi').addEventListener('submit', simpanFormTransaksi);

  // Form dompet + foto
  $('formDompet').addEventListener('submit', simpanFormDompet);
  $('btnHapusDompet').addEventListener('click', hapusDompet);
  $('dompetFotoFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      fotoDompetSementara = await fileKeDataURL(file);
      perbaruiPratinjauFoto();
      tampilToast('Foto dipilih 📸');
    } catch (err) {
      alert(err.message || 'Gagal memproses foto.');
    }
    e.target.value = '';
  });
  // Tempel link langsung diterapkan, tanpa harus menekan "Pakai Link".
  async function terapkanLinkFoto() {
    const url = $('dompetFotoLink').value.trim();
    if (!url || url === linkFotoTerakhir) return;
    linkFotoTerakhir = url;
    const generasi = generasiFormDompet;
    const tombol = $('btnPakaiLinkFoto');
    tombol.disabled = true;
    tombol.textContent = 'Mengambil…';
    try {
      const hasil = await ambilFotoDariLink(url);
      if (generasi !== generasiFormDompet) return; // form sudah ditutup/dibuka lagi
      fotoDompetSementara = hasil;
      perbaruiPratinjauFoto();
      tampilToast('Foto dari link tersimpan 📸');
    } catch (err) {
      if (generasi !== generasiFormDompet) return;
      linkFotoTerakhir = '';
      $('pratinjauFotoDompet').textContent = 'Link gagal 😢';
      // Semua kegagalan foto tampil sebagai panduan Bahasa Indonesia,
      // tidak pernah pesan error generik berbahasa Inggris.
      const pesan = (err && err.message) || '';
      alert(/link|foto|gambar|ukuran/i.test(pesan) ? pesan : PANDUAN_LINK_FOTO);
    } finally {
      if (generasi === generasiFormDompet) {
        tombol.disabled = false;
        tombol.textContent = 'Pakai Link';
      }
    }
  }
  $('btnPakaiLinkFoto').addEventListener('click', () => {
    if (!$('dompetFotoLink').value.trim()) { alert('Tempel dulu link fotonya.'); return; }
    linkFotoTerakhir = '';
    terapkanLinkFoto();
  });
  $('dompetFotoLink').addEventListener('paste', () => setTimeout(terapkanLinkFoto, 50));
  $('dompetFotoLink').addEventListener('change', terapkanLinkFoto);
  $('btnHapusFotoDompet').addEventListener('click', () => {
    fotoDompetSementara = null;
    linkFotoTerakhir = '';
    $('dompetFotoLink').value = '';
    perbaruiPratinjauFoto();
  });

  // Reset data
  $('btnResetData').addEventListener('click', bukaModalReset);
  $('opsiResetTransaksi').addEventListener('click', () => { modeReset = 'transaksi'; perbaruiInfoReset(); });
  $('opsiResetSemua').addEventListener('click', () => { modeReset = 'semua'; perbaruiInfoReset(); });
  $('inputKonfirmasiReset').addEventListener('input', perbaruiInfoReset);
  $('btnKonfirmasiReset').addEventListener('click', jalankanReset);

  // Form anggaran, tujuan, tabung, kategori
  $('formAnggaran').addEventListener('submit', simpanFormAnggaran);
  $('formTujuan').addEventListener('submit', simpanFormTujuan);
  $('btnHapusTujuan').addEventListener('click', hapusTujuanForm);
  $('formTabung').addEventListener('submit', simpanFormTabung);
  $('formKategori').addEventListener('submit', simpanFormKategori);
}

/* ---------- 23. MULAI APLIKASI ---------- */

muatState();
perbaruiLabelBulan();
ikatEvent();
renderSemua();

// Animasi pembuka yang lembut (hanya kalau GSAP ada & gerakan tidak dikurangi).
if (PUNYA_GSAP && !KURANGI_GERAK) {
  gsap.from('.header', { y: -14, opacity: 0, duration: 0.5, ease: 'power2.out', clearProps: 'all' });
  animMasukBerurutan(Array.from(document.querySelectorAll('#page-beranda .card')));
}
