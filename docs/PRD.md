# PRD Langkah Kecil

**Versi** 1.0 · **Platform** iOS dan Android · **Bahasa antarmuka** Indonesia

## 1. Ringkasan produk

Langkah Kecil membantu seseorang mengubah tujuan belajar menjadi satu tindakan yang mudah dimulai setiap hari. Pengguna dapat mengimpor buku atau dokumen, membaca halaman demi halaman, melanjutkan dari posisi terakhir, serta menggunakan DeepSeek untuk memahami materi dan merancang langkah belajar berikutnya.

Prinsip dari *Atomic Habits* diterapkan melalui tindakan kecil, pemicu dari rutinitas yang sudah ada, persiapan lingkungan, pencatatan, dan penyesuaian saat ada hambatan. Nama dan materi aplikasi dibuat secara independen.

## 2. Masalah dan hasil yang diharapkan

| Masalah pengguna | Hasil yang diharapkan |
| --- | --- |
| Target terasa besar dan langkah pertamanya tidak jelas | Pengguna punya tindakan singkat dan pemicu harian |
| File belajar tersebar dan posisi baca mudah hilang | Dokumen tertaut ke target dan terbuka kembali di halaman terakhir |
| Sulit mengukur kemajuan tanpa catatan manual | Progres otomatis terlihat di pembaca, Pustaka, dan dokumen yang tertaut |
| Materi berbahasa asing atau sulit diringkas | Bahasa asal terdeteksi dan pengguna dapat membaca terjemahan, rangkuman, serta rekomendasi dengan rujukan halaman |
| Pengguna ingin mencoba AI sebelum membayar | Mode gratis tersedia sejak awal. API berbayar menggunakan kunci milik pengguna |

## 3. Pengguna dan pekerjaan utama

- **Pembelajar mandiri** ingin memecah tujuan seperti belajar fotografi menjadi sesi membaca singkat.
- **Pembaca buku digital** ingin membuka kembali PDF atau Word tanpa mencari halaman terakhir.
- **Pembelajar dengan materi asing** ingin memahami isi dalam Bahasa Indonesia dan membandingkan terjemahan dengan teks sumber.
- **Pengguna berpengalaman** ingin menjalankan AI langsung dari aplikasi menggunakan saldo DeepSeek sendiri.

## 4. Alur inti

1. Pengguna membuat target dan memilih format pengukuran. Aplikasi menawarkan kebiasaan kecil yang dapat disunting.
2. Pengguna menentukan pemicu dan persiapan, lalu menyimpan target.
3. Di Pustaka, pengguna memilih PDF atau DOCX dari perangkat. Aplikasi mengimpor teks dan menampilkan dokumen.
4. Dokumen dapat ditautkan ke target. Layar Hari Ini menampilkan kebiasaan dan akses langsung ke materi yang tertaut.
5. Pengguna membaca dengan menggeser ke kiri atau ke kanan. Tombol halaman tersedia untuk akses alternatif.
6. Setiap pergantian halaman menyimpan posisi terakhir dan memperbarui progres.
7. Pengguna yang membutuhkan bantuan memilih terjemahan, rangkuman halaman, rangkuman buku, atau rekomendasi.
8. Pengguna meninjau frekuensi kebiasaan, memilih hambatan, dan dapat menerapkan saran yang telah ditinjau.

## 5. Spesifikasi fungsional

### 5.1 Target dan kebiasaan

- Buat target dengan nama, satuan, dan jumlah yang ingin dicapai. Template tersedia untuk membaca, belajar, berjalan, dan target bebas.
- Setiap target menyimpan tindakan, pemicu, dan persiapan opsional.
- Hari Ini menampilkan rutinitas untuk target aktif dan aksi untuk menandai selesai atau membatalkannya.
- Kehadiran kebiasaan dihitung berdasarkan tanggal lokal perangkat. Progres hasil target tersimpan sebagai nilai terpisah.
- Tinjauan mingguan menampilkan Senin sampai Minggu, jumlah hari tercatat, dan saran berdasarkan hambatan. Saran melalui layar sunting sebelum mengganti rencana.

### 5.2 Pustaka dan impor

- Impor berkas `.pdf` dengan lapisan teks dan `.docx` yang dapat dibuka, melalui pemilih file sistem.
- PDF mempertahankan jumlah dan urutan halaman sumber pada tampilan teks. DOCX dipaginasi secara stabil berdasarkan teks dan batas halaman eksplisit.
- Impor berlangsung di perangkat. Dokumen baru masuk Pustaka setelah ekstraksi dan penulisan data lokal berhasil.
- Dokumen dapat ditautkan ke satu target. Satu target dapat memiliki beberapa dokumen.
- Pustaka menampilkan jenis berkas, posisi terakhir, persentase, dan tombol Lanjut Baca untuk dokumen terakhir.
- Berkas kosong, rusak, terkunci, atau hasil pindai tanpa teks mendapat pesan yang menjelaskan langkah yang dapat dilakukan. Batas ukuran yang didukung ditampilkan saat memilih materi.

### 5.3 Pembaca dan progres

- Swipe kiri membuka halaman sesudahnya dan swipe kanan kembali ke halaman sebelumnya. Tombol berlabel memberikan hasil yang sama.
- Teks panjang di satu halaman dapat digulir vertikal. Aksi untuk melihat terjemahan, mencatat, dan menggunakan AI tersedia di pembaca.
- Posisi aktif disimpan per dokumen, termasuk ketika pengguna membuka ulang aplikasi di hari berikutnya.
- Progres = halaman terjauh yang sudah dibuka ÷ jumlah halaman × 100. Dokumen baru mulai dari 0%. Halaman 2 dari 4 menunjukkan 50%, dan pembukaan halaman terakhir menunjukkan 100%.
- Maju mengubah posisi dan dapat menaikkan progres. Mundur mengubah posisi tanpa menghapus pencapaian.
- Progres mengukur jangkauan membaca. Catatan “kebiasaan selesai” dan hasil target tetap berdiri sendiri.
- Saat rangkuman menampilkan rujukan, membuka rujukan memindahkan pengguna ke halaman sumber. Membaca rangkuman saja tidak mengubah progres.

### 5.4 Bahasa dan terjemahan

- Pembaca mendeteksi bahasa berdasarkan teks halaman. Bahasa sumber dapat berbeda antarhalaman.
- Bahasa tujuan bawaan adalah Bahasa Indonesia. Halaman berbahasa Indonesia ditampilkan langsung.
- Pada mode API, terjemahan halaman asing berjalan otomatis saat pembaca menampilkan halaman. Hasil yang berhasil disimpan per dokumen dan halaman. Pengguna dapat beralih ke teks asli kapan saja.
- Pada mode gratis, pengguna dapat membuka permintaan terjemahan yang telah disiapkan di DeepSeek Chat. Mode ini memerlukan perpindahan ke layanan DeepSeek untuk mendapatkan jawaban.
- Bila bahasa belum dapat dikenali atau layanan tidak merespons, teks sumber dan navigasi halaman tetap tersedia.

### 5.5 Asisten DeepSeek

| Kemampuan | Masukan | Keluaran |
| --- | --- | --- |
| Ringkas halaman | Teks halaman aktif | Inti materi dan nomor halaman |
| Ringkas buku | Rangkaian halaman dokumen | Sintesis Bahasa Indonesia dan rujukan bagian |
| Rekomendasi | Teks halaman dan target yang dipilih | Satu tindakan praktis yang bisa disunting sebelum diterapkan |
| Terjemahkan | Teks halaman dan bahasa tujuan | Teks hasil terjemahan yang bisa dibandingkan dengan sumber |

- **Gratis, bawaan.** Aplikasi menyiapkan teks yang dapat disalin. Pengguna membuka DeepSeek Chat resmi dan mengirimkannya sendiri.
- **API berbayar.** Pengguna dapat memasukkan, mengganti, atau menghapus API key. Permintaan dikirim langsung ke API resmi. Biaya mengikuti pemakaian akun DeepSeek.
- Mode berbayar memerlukan persetujuan sebelum mengirim teks dokumen untuk pertama kali pada sesi. Permintaan seluruh buku menunjukkan cakupan halamannya sebelum diproses.
- Buku panjang diringkas per bagian, kemudian hasil bagian disatukan. Rujukan menggunakan nomor halaman sumber, dan teks yang diperlukan dibatasi per permintaan.
- Gangguan jaringan, kunci yang ditolak, saldo kurang, dan pembatasan permintaan memiliki status yang berbeda. Pengguna tetap dapat membaca saat DeepSeek tidak tersedia.

## 6. Data, privasi, dan keamanan

- Data inti disimpan lokal. Model data mencakup target, rutinitas, tanggal check-in, dokumen, catatan, posisi baca, halaman terjauh, dan terjemahan yang tersimpan.
- Kunci API masuk ke penyimpanan aman perangkat. Kunci tidak masuk ke Git, penyimpanan preferensi biasa, log, atau permintaan selain autentikasi DeepSeek.
- Isi dokumen tetap lokal sampai pengguna memilih untuk menyalin atau mengirimnya ke DeepSeek. Persetujuan menyebutkan layanan dan jenis teks yang akan dikirim.
- Input file divalidasi berdasarkan tipe, batas ukuran, dan jumlah halaman. Teks hasil ekstraksi dirender sebagai teks, termasuk teks yang terlihat seperti markup atau instruksi.
- Pengguna dapat menghapus konfigurasi API dan menghapus dokumen dari Pustaka. Penghapusan dokumen perlu konfirmasi.
- Penyimpanan gagal harus menampilkan status yang bisa ditindaklanjuti. Kegagalan impor tidak membuat entri dokumen setengah jadi.

## 7. Desain dan aksesibilitas

- Navigasi utama memiliki empat tab: Hari Ini, Target, Pustaka, dan Tinjauan. Pembaca, editor target, dan Asisten berada di layar khusus.
- Pustaka memakai palet kertas krem dan hijau hutan, judul editorial, serta satu aksi utama per layar.
- Kontrol utama memiliki label aksesibilitas dan area sentuh sekurangnya 44 × 44 pt/dp. Swipe selalu memiliki tombol alternatif.
- Progres ditampilkan dengan angka dan bar. Status selesai juga menggunakan teks. Pilihan mode AI dan bahasa asal terlihat sebelum pengguna bertindak.
- Yang diuji pada layar sempit mencakup pembungkusan teks, scroll vertikal pembaca, perpindahan halaman, tombol kembali, dan keyboard formulir.

## 8. Batas versi awal dan sasaran kualitas

- Cakupan v1 adalah penyimpanan lokal, pembaca teks PDF/DOCX, penerjemahan dan AI sesuai mode, dan tinjauan kebiasaan.
- OCR untuk pindaian, reproduksi layout asli, format Word `.doc` lama, akun, sinkronisasi lintas perangkat, notifikasi, dan publikasi ke toko aplikasi berada di luar versi awal.
- PDF atau DOCX maksimum 15 MiB dan 500 halaman hasil ekstraksi. Apabila dokumen melampaui batas, pengguna dapat mengimpor bagian yang lebih kecil.
- Pembaca memuat halaman secara virtual. UI menunjukkan aktivitas saat ekstraksi atau ringkasan berjalan. Ukuran, waktu, dan kestabilan diuji pada perangkat atau simulator sebelum klaim performa dibuat.
- Ekstraksi PDF dilakukan dalam konteks lokal terisolasi. Parser DOCX membatasi besaran entry teks yang diekstrak.
- Tolok ukur uji pilot mencakup waktu menuju sesi baca pertama, keberhasilan impor, keberhasilan membuka kembali posisi terakhir, dan proporsi pengguna yang mencatat kebiasaan pada minggu pertama. Pengukuran dilakukan melalui uji terarah tanpa menambahkan analitik otomatis ke v1.

## 9. Kriteria penerimaan dan uji rilis

| ID | Skenario | Hasil |
| --- | --- | --- |
| LK-01 | Buat target dan tandai tindakan hari ini | Check-in muncul di Hari Ini dan Tinjauan tanpa menaikkan nilai hasil target |
| LK-02 | Impor PDF dengan teks dan DOCX | Teks tampil, halaman dapat digeser, impor bermasalah menampilkan pesan |
| LK-03 | Baca dokumen 4 halaman sampai halaman 2 | Progres 50%. Setelah dibuka ulang, posisi kembali ke halaman 2 |
| LK-04 | Buka halaman 4, mundur ke halaman 2, buka ulang | Progres tetap 100%, Lanjut Baca kembali ke halaman 2 |
| LK-05 | Tautkan materi ke target | Materi tampil di Hari Ini dan membuka posisi terakhir |
| LK-06 | Buka halaman asing di mode API | Terjemahan Indonesia tampil ketika tersedia, dengan kontrol teks asli |
| LK-07 | Coba ringkasan gratis | Permintaan berisi materi yang dipilih dan bisa disalin ke DeepSeek Chat |
| LK-08 | Pilih ringkas halaman dan buku di mode API | Cakupan benar, bagian digabung, dan rujukan bisa dibaca |
| LK-09 | Terapkan rekomendasi pada rencana | Rencana dapat ditinjau dan hanya tersimpan setelah pengguna menekan Simpan |
| LK-10 | Buka aplikasi tanpa koneksi | Pustaka, progres, catatan, dan kebiasaan dapat dibuka |
| LK-11 | Tinjau repository publik | Sumber, lockfile, PRD, panduan lokal, dan pengujian tersedia. Tidak ada API key atau dokumen pribadi |

Sebelum rilis: jalankan typecheck, lint, pengujian aturan progres dan impor, bundel iOS dan Android, dan uji simulator yang tersedia. Laporkan pengujian platform serta koneksi API yang belum dijalankan.

## 10. Referensi

- [DeepSeek Chat](https://chat.deepseek.com/)
- [Tarif DeepSeek API](https://api-docs.deepseek.com/quick_start/pricing/)
- [Expo DocumentPicker](https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/)
- [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)
