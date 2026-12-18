# ✨ Pengatur Keuangan

Aplikasi pengatur keuangan pribadi — gaya anime, warna cerah, efek kaca cair (liquid glass) — untuk mencatat pemasukan, pengeluaran, anggaran, dompet, dan tujuan tabungan. Semua dalam Bahasa Indonesia dan Rupiah.

Dibuat oleh Lucy untuk pangeran ucup alias Adit (lilyxdity).

## Fitur

- **Beranda** — kekayaan bersih (total saldo semua dompet + tabungan tujuan), arus kas bulan ini vs bulan lalu, grafik 6 bulan, pengeluaran per kategori, dan **Skor Kesehatan Finansial 0–100** (rasio tabungan, dana darurat, disiplin anggaran, arus kas).
- **Dompet** — banyak akun sekaligus: Bank, E-Wallet, Tunai, PayLater, Investasi. Saldo bergerak otomatis mengikuti transaksi. Foto dompet bisa dari galeri **atau tempel link foto** — link gambar langsung (termasuk tanpa ekstensi .jpg/.png, mis. googleusercontent.com; SVG/AVIF juga bisa, maksimal 8 MB) langsung diterapkan saat ditempel dan disimpan sebagai salinan di aplikasi. Link halaman pencarian gambar / link pendek Google tidak bisa dipakai; aplikasi menampilkan panduan cara menyalin alamat gambar langsung. Form dompet selalu dibersihkan setelah disimpan/ditutup, jadi tambah foto pakai link berkali-kali dalam satu sesi tetap jalan; kegagalan foto selalu tampil sebagai panduan Bahasa Indonesia. Warna jadi cadangan kalau tanpa foto.
- **Transaksi** — tambah, **ubah**, hapus, cari, dikelompokkan per hari, filter per bulan.
- **Catat Cepat** — ketik bebas seperti `makan mie ayam 35k blu` atau `gaji 5jt bca`, aplikasi menebak jumlah, dompet, dan kategorinya, lalu tampilkan draf untuk diperiksa sebelum disimpan.
- **Anggaran** — batas bulanan per kategori pengeluaran, progress bar, dan peringatan kalau hampir habis atau lewat batas.
- **Tujuan Tabungan** — nama, target, tenggat, progres, estimasi setoran per bulan, tambah/ambil tabungan.
- **Kategori** — pemasukan & pengeluaran dengan ikon emoji, bisa tambah/ubah/hapus.
- **Reset Data** — tombol "Reset Data…" di bagian bawah Beranda. Dua pilihan: hapus transaksi saja (dompet, anggaran, tujuan, kategori tetap ada; saldo kembali ke saldo awal) atau reset semua data (kategori kembali ke bawaan). Harus ketik `RESET` untuk konfirmasi, karena data yang dihapus tidak bisa dikembalikan.
- **Responsif di HP** — tombol Simpan di form lengket di bawah layar (tidak perlu scroll jauh), judul form tetap terlihat di atas, dan konten tidak tenggelam di belakang navigasi bawah.
- **Animasi & scroll halus** — transisi tab, kartu masuk, angka naik, progress bar bergerak (pakai GSAP lewat CDN, tetap ringan di HP), dan scroll yang mulus di seluruh aplikasi.

## Cara menjalankan

**Paling gampang — GitHub Pages:**

1. Buka https://lilyxdity.github.io/pengatur-keuangan/
2. Selesai. Bisa juga ditambah ke home screen HP supaya terasa seperti aplikasi.

**Dari HP / komputer sendiri:**

1. Unduh repo ini (atau buka lewat [github.dev](https://github.dev/lilyxdity/pengatur-keuangan)).
2. Buka file `index.html` di browser.
3. Tidak perlu install apa-apa, tidak ada build step.

> Catatan: animasi GSAP dimuat dari CDN. Kalau sedang offline, aplikasi tetap jalan normal, hanya tanpa animasi GSAP.

## Cara pakai

1. **Buat dompet dulu** di tab Dompet (misal: Blu, Gopay, BCA, Tunai). Isi saldo awal sesuai saldomu sekarang.
2. **Catat pemasukan & pengeluaran** lewat tombol `+` di bawah, atau pakai **Catat Cepat** kalau lagi buru-buru.
3. **Atur anggaran** di tab Anggaran supaya pengeluaran tiap kategori ada batasnya.
4. **Buat tujuan tabungan** di tab Tujuan (misal: Dana Darurat, Kado Ultah Mama), lalu tabung sedikit demi sedikit.
5. Cek **Skor Kesehatan Finansial** di Beranda untuk melihat kondisi keuanganmu bulan ini.

## Datamu aman

Semua data (dompet, transaksi, anggaran, tujuan) tersimpan **hanya di localStorage browser/HP kamu** — tidak dikirim ke server mana pun. Kalau ganti browser atau hapus data browser, datamu ikut hilang, jadi biasakan mencatat secara rutin.

## Cara ubah-ubah (otak-atik)

Proyek ini sengaja dibuat sederhana supaya mudah diotak-atik dari HP lewat github.dev:

| File | Isinya |
| --- | --- |
| `index.html` | Struktur halaman & semua modal/form |
| `style.css` | Semua tampilan: warna, kaca, animasi, responsive |
| `app.js` | Semua logika: hitungan, simpan data, Catat Cepat |
| `README.md` | File ini |

Cari komentar **`✏️ BISA DIUBAH`** di dalam kode — itu penanda baris yang paling mudah diubah, contohnya:

- `style.css` → `:root` — palet warna utama aplikasi.
- `app.js` → `KATEGORI_BAWAAN` — kategori bawaan saat pertama dibuka.
- `app.js` → `WARNA_DOMPET` — pilihan warna dompet.
- `app.js` → `KATA_DOMPET` & `KATA_KATEGORI` — kata kunci yang dikenali Catat Cepat.
- `app.js` → `BOBOT_SKOR` — bobot tiap faktor Skor Kesehatan Finansial.
- `index.html` → gelembung latar & teks header.

Setelah mengubah file di github.dev, tekan `Ctrl+S` (atau ketuk simpan) lalu commit supaya perubahan tersimpan di repo.

## Struktur data

Data tersimpan di localStorage dengan kunci `pengatur-keuangan-v1`:

```json
{
  "dompet": [{ "id": "...", "nama": "Blu", "jenis": "Bank", "saldoAwal": 0, "warna": "#60a5fa", "foto": null }],
  "transaksi": [{ "id": "...", "jenis": "pengeluaran", "jumlah": 35000, "kategoriId": "...", "dompetId": "...", "tanggal": "2026-11-29", "catatan": "makan mie ayam", "tujuanId": null }],
  "anggaran": [{ "id": "...", "bulan": "2026-11", "kategoriId": "...", "batas": 1900000 }],
  "tujuan": [{ "id": "...", "nama": "Dana Darurat", "target": 10000000, "tenggat": "2027-06-01", "ikon": "🛟", "terkumpul": 0 }],
  "kategori": [{ "id": "...", "nama": "Gaji", "jenis": "pemasukan", "ikon": "💼" }]
}
```

## Lisensi

Bebas dipakai dan diubah untuk keperluan pribadi.
