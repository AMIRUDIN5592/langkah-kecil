# Langkah Kecil

Aplikasi mobile berbahasa Indonesia untuk mengubah target belajar menjadi kebiasaan kecil. Impor materi lokal, geser halaman untuk membaca, lanjutkan dari posisi terakhir, lalu gunakan DeepSeek untuk membantu belajar.

[Product Requirements Document](docs/PRD.md)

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

Ilustrasi tanaman pada kartu merupakan aset editorial yang dibuat untuk proyek ini. Ekstraksi PDF menggunakan PDF.js, yang dibundel secara lokal saat instalasi. Lisensi dependensi tetap tersedia di paket masing-masing.
