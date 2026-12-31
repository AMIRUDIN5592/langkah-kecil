# Langkah Kecil

[![Download APK](https://img.shields.io/github/v/release/AMIRUDIN5592/langkah-kecil?style=for-the-badge&color=215242&label=Download%20APK)](https://github.com/AMIRUDIN5592/langkah-kecil/releases/latest)
[![Traktir Kopi via Saweria](https://img.shields.io/badge/Traktir%20Kopi-Saweria-FAAD14?style=for-the-badge&logo=buymeacoffee&logoColor=17372B)](https://saweria.co/amirudin5592)
[![MIT License](https://img.shields.io/github/license/AMIRUDIN5592/langkah-kecil?style=for-the-badge&color=17372B)](LICENSE)

Aplikasi mobile berbahasa Indonesia untuk mengubah target belajar menjadi kebiasaan kecil. Impor materi lokal, geser halaman untuk membaca, lanjutkan dari posisi terakhir, lalu gunakan DeepSeek untuk membantu belajar.

[Product Requirements Document](docs/PRD.md)

## 📥 Download APK

Pasang **Langkah Kecil v1.0.3** langsung di perangkat Android Anda (Android 7.0 / API 24 atau lebih baru):

<p>
  <a href="https://github.com/AMIRUDIN5592/langkah-kecil/releases/download/v1.0.3/langkah-kecil-v1.0.3-release.apk">
    <img src="https://img.shields.io/badge/Download%20APK-v1.0.3%20(93%20MB)-215242?style=for-the-badge&logo=android&logoColor=D9EDA8" alt="Download Langkah Kecil v1.0.3 APK" height="40" />
  </a>
</p>

- **Unduhan langsung (.apk):** [langkah-kecil-v1.0.3-release.apk](https://github.com/AMIRUDIN5592/langkah-kecil/releases/download/v1.0.3/langkah-kecil-v1.0.3-release.apk)
- **Semua versi rilis:** [GitHub Releases](https://github.com/AMIRUDIN5592/langkah-kecil/releases/latest)

**Cara instalasi:**
1. Unduh berkas `.apk` dari tautan di atas.
2. Buka berkas hasil unduhan di perangkat Android (aktifkan izin *Install unknown apps* bila diminta).
3. Ketuk **Install**, lalu buka **Langkah Kecil**.

## 📱 Tampilan Aplikasi

<table align="center">
  <tr>
    <td align="center"><img src="docs/screenshots/01-hari-ini.png" width="200" alt="Layar Hari Ini" /><br /><sub><strong>Hari Ini</strong></sub></td>
    <td align="center"><img src="docs/screenshots/02-pustaka.png" width="200" alt="Layar Pustaka" /><br /><sub><strong>Pustaka</strong></sub></td>
    <td align="center"><img src="docs/screenshots/03-pembaca.png" width="200" alt="Layar Pembaca" /><br /><sub><strong>Pembaca</strong></sub></td>
    <td align="center"><img src="docs/screenshots/04-mode-baca.png" width="200" alt="Mode Baca & Zoom" /><br /><sub><strong>Mode Baca &amp; Zoom</strong></sub></td>
  </tr>
</table>

## Menjalankan aplikasi

Gunakan Node.js 24 LTS atau lebih baru dan Expo Go yang sesuai dengan Expo SDK 58. Untuk pengujian native, siapkan Simulator iOS atau Emulator Android.

```sh
npm ci
npm start
```

Pilih iOS atau Android melalui menu Expo, atau jalankan `npm run ios` / `npm run android`. Folder `src/generated` dibuat saat instalasi. Jika skrip instalasi dinonaktifkan, jalankan `npm run build:pdf`.

Pada SSD exFAT, jalankan Metro dari salinan folder proyek di volume APFS bila npm atau watcher mengalami kendala. Kode sumber dan PRD dapat disimpan di SSD tanpa menyimpan `node_modules` di sana.

## Alur pemakaian

1. Buat target dan tentukan tindakan kecil, pemicu, serta persiapan.
2. Buka **Pustaka** dan impor PDF/DOCX atau tambahkan contoh fotografi.
3. Baca dengan swipe horizontal atau tombol halaman. Progres dan posisi terakhir tersimpan per dokumen.
4. Tautkan materi dari pembaca untuk membukanya kembali dari **Hari Ini**.
5. Gunakan **Belajar dengan DeepSeek** untuk merangkum halaman atau buku, meminta rekomendasi, atau menerjemahkan.

## Mode DeepSeek

- **Gratis** menggunakan DeepSeek Chat resmi. Aplikasi menyiapkan permintaan untuk disalin dan ditempel pengguna. Untuk materi panjang, aplikasi menyiapkan instruksi agar berkas asli bisa dilampirkan.
- **API berbayar** menggunakan API key pengguna yang dimasukkan melalui layar pengaturan perangkat. Kunci disimpan dengan SecureStore. Mode ini menjalankan rangkuman dan rekomendasi langsung dari aplikasi. Terjemahan otomatis berjalan setelah izin penggunaan DeepSeek diberikan.
- Dokumen, posisi baca, progres target, dan catatan tersedia secara lokal. Teks dokumen dikirim ke DeepSeek saat pengguna memilih tindakan yang memakai layanan tersebut.

## Batas versi awal

Pembaca menampilkan teks PDF berlapis teks dan DOCX hingga 15 MiB atau 500 halaman. DOCX dipaginasi dari teks. Dokumen hasil pindai memerlukan OCR terlebih dahulu. Aplikasi ini berfokus pada data lokal satu perangkat dan pengujian melalui Expo.

## Verifikasi

```sh
npm test
npm run typecheck
npm run lint
npx expo export --platform ios --platform android
```

## ☕ Dukung Pengembangan

**Langkah Kecil** dikembangkan secara **open-source, gratis, tanpa iklan**, dan mengutamakan privasi lokal di perangkat Anda. Jika aplikasi ini membantu kebiasaan belajar dan membaca Anda, setiap dukungan — sekecil satu cangkir kopi — sangat berarti untuk menjaga pengembangan tetap konsisten.

Dukungan Anda membantu:

- 🚀 Mengembangkan fitur mode baca dan alat belajar baru yang lebih nyaman
- 🛠️ Meningkatkan kompatibilitas pembaca dokumen PDF & DOCX di berbagai perangkat
- 📦 Menyediakan rilis APK siap pakai secara berkala

<p align="center">
  <a href="https://saweria.co/amirudin5592">
    <img src="https://img.shields.io/badge/Traktir%20Kopi%20di-Saweria-FAAD14?style=for-the-badge&logo=buymeacoffee&logoColor=17372B" alt="Traktir Kopi di Saweria" height="40" />
  </a>
</p>

<p align="center">
  <a href="https://saweria.co/amirudin5592"><strong>https://saweria.co/amirudin5592</strong></a>
</p>

> Belum bisa berdonasi? Anda tetap bisa mendukung dengan memberikan **Star ⭐** pada repositori ini, melaporkan bug, atau membagikan saran fitur melalui Issues. Terima kasih telah menjadi bagian dari **Langkah Kecil**!

---

Ilustrasi tanaman pada kartu merupakan aset editorial yang dibuat untuk proyek ini. Ekstraksi PDF menggunakan PDF.js, yang dibundel secara lokal saat instalasi. Lisensi dependensi tetap tersedia di paket masing-masing.
