# 🏭 OEE Rescue: Factory Tycoon

Nama Anggota:
1.Neysa Cicel Aqila (2610312047)
2. Amala Fianka Kayleen (2610312070)

**Game Simulasi Diagnosis Efektivitas Mesin Berbasis Overall Equipment Effectiveness (Node.js)**

Kamu adalah manajer pabrik. Tiap level berisi data satu shift mesin. Tebak OEE-nya, cari komponen yang paling bermasalah, lalu pilih **satu perbaikan** yang paling berdampak. Aplikasi menghitung OEE sebelum dan sesudah perbaikan, memberi skor, bintang, badge, dan leaderboard. Mentor AI memberi saran dan feedback.

Tugas Besar (pengganti UAS) · Mata Kuliah Logika Pemrograman

## Teknologi
Node.js · Express · EJS (+ express-ejs-layouts) · Sequelize ORM · SQLite · Chart.js · API AI (opsional)

## Cara Instalasi dan Menjalankan

1. Pastikan Node.js (versi 18 ke atas) terpasang: `node -v`
2. Install dependensi:
   ```
   npm install
   ```
3. (Opsional) Aktifkan Mentor AI: salin `.env.example` menjadi `.env`, lalu isi `ANTHROPIC_API_KEY`. Tanpa API key, mentor tetap jalan dengan mode berbasis aturan.
4. Jalankan:
   ```
   npm start
   ```
   (atau `npm run dev` agar server restart otomatis saat kode diubah)
5. Buka browser: **http://localhost:3000**

Database `database.sqlite` dan 10 level dibuat otomatis saat pertama kali dijalankan.

## Cara Bermain
1. Masukkan nama teknisi.
2. Pilih level, lalu baca data shift (waktu tersedia, downtime, output, dst.).
3. Hitung dan tebak OEE (%), lalu pilih satu perbaikan: kurangi downtime, percepat mesin, atau kurangi produk cacat.
4. Lihat hasil: OEE sebelum/sesudah, skor, bintang, simulasi ketiga perbaikan, dan grafik.
5. Klik **Analisis dengan AI** untuk feedback mentor.

## Rumus
- Availability = waktu jalan ÷ waktu tersedia
- Performance = (output × waktu siklus ideal) ÷ waktu jalan (maks. 100%)
- Quality = produk bagus ÷ output total
- **OEE = Availability × Performance × Quality** (kelas dunia ≥ 85%)

Contoh: tersedia 480 menit, downtime 60, output 400, siklus ideal 1 menit, produk bagus 380 → A = 87,5% · P = 95,24% · Q = 95% → **OEE = 79,17%**.

Simulasi perbaikan (masing-masing menutup 50% kerugian komponen terkait):

| Perbaikan | OEE sesudah | Dampak |
|---|---|---|
| Kurangi downtime | 84,8% | +5,7 poin |
| Percepat mesin | 81,1% | +2,0 poin |
| Kurangi cacat | 81,2% | +2,1 poin |

**Skor level** = 30% akurasi tebakan + 70% efisiensi perbaikan
- Akurasi tebakan = 100 − 4 × |tebakan − OEE aktual|
- Efisiensi = dampak pilihan ÷ dampak terbaik × 100
- Bintang: ≥ 85 → 3, ≥ 65 → 2, ≥ 40 → 1


## Fitur Tambahan di Mode Kota (Factory Town)
Fitur ini hanya menambah permainan di tampilan kota (`public/factory-town.html`). **Rumus OEE, simulasi perbaikan, skor 30/70, dan bintang tidak diubah**, jadi penjelasan di bagian Rumus tetap berlaku.

1. **Upgrade mesin bertingkat.** Setelah sebuah mesin didiagnosa, ketuk mesin lalu pilih **⬆️ Upgrade Mesin**. Tersedia tiga jenis upgrade, masing-masing 3 level, dengan biaya dan efek berbeda:

   | Upgrade | Biaya per level | Tambahan OEE per level |
   |---|---|---|
   | 🛠️ Perawatan Preventif | 150 / 250 / 400 🪙 | +4 / +3 / +2 poin |
   | ⚡ Optimasi Kecepatan | 100 / 160 / 260 🪙 | +3 / +2,5 / +2 poin |
   | 🎯 Kontrol Kualitas | 60 / 110 / 200 🪙 | +2 / +1,5 / +1 poin |

   Upgrade yang menyasar **komponen terlemah** mesin itu (hasil diagnosa) efeknya dikali 1,5. OEE mesin = OEE hasil diagnosa + bonus upgrade, maksimal 99%.
2. **Misi baru:** upgrade mesin 3 kali, dan pasang 5 dekorasi. (Fitur mesin rusak mendadak sudah dihapus.)
3. **Kota lebih luas (20×24 petak)** dengan 3 zona lahan yang bisa dibuka bertahap: Lahan Timur (500🪙, Lv 5), Lahan Selatan (900🪙, Lv 8), Lahan Tenggara (1500🪙, Lv 12).
4. **Karakter 3D**: pekerja, operator di tiap mesin, mandor, sopir truk, dan avatar pemain digambar dengan bentuk dan bayangan 3D (bukan emoji).
5. **Dekorasi baru:** lampu taman, jerami, rumah pekerja, kincir angin.

Data upgrade disimpan di `localStorage` browser (bersama progres kota), bukan di database.

## Pemenuhan Rubrik

| Kriteria | Penerapan |
|---|---|
| **OOP (inheritance + polymorphism)** | `Mesin` → `MesinCNC`, `MesinPacking` (override `totalHenti()`, `labelHentiLain()`, `penjelasanKerugian()`); `Perbaikan` → `PerbaikanDowntime`, `PerbaikanKecepatan`, `PerbaikanCacat` (override `terapkan()`); class `GameEngine` dan `MentorAI` |
| **Algoritma matematis (CPMK-1)** | Rumus A/P/Q/OEE, simulasi dampak 3 perbaikan, algoritma argmax `cariPerbaikanTerbaik()`, skor tebakan dan efisiensi, rank, badge |
| **Promise / Async-Await** | (1) query Sequelize di semua route, (2) `fs.promises` untuk ekspor CSV/JSON dan impor level dari `data/levels.json`, (3) `fetch` ke API AI |
| **AI (CPMK-2)** | Tombol "Analisis dengan AI" memanggil API AI; ada cadangan mentor berbasis aturan |
| **Frontend EJS** | 5 halaman utama (home, level, hasil, leaderboard, kelola mesin/shift) dengan `layout.ejs` |
| **Sequelize** | 4 tabel dengan relasi one-to-many; CRUD lengkap pada `Mesin` dan `Shift` |

## ERD
```
Mesin (1) ──< Shift (1) ──< Percobaan >── (1) Pemain
```
- **Mesin**: id, nama, tipe (CNC / Packing)
- **Shift**: id, mesinId, level, judul, deskripsi, waktuTersedia, downtime, hentiLain, outputTotal, waktuSiklusIdeal, produkBagus
- **Pemain**: id, nama
- **Percobaan**: id, pemainId, shiftId, tebakanOEE, perbaikan, perbaikanTerbaik, oeeSebelum, oeeSesudah, skor, bintang

## Diagram Class
```
Mesin ◄── MesinCNC
      ◄── MesinPacking

Perbaikan ◄── PerbaikanDowntime
          ◄── PerbaikanKecepatan
          ◄── PerbaikanCacat

GameEngine  (memakai Mesin dan Perbaikan)
MentorAI    (memanggil API AI)
```

## Struktur Folder
```
oee-rescue/
├─ app.js
├─ package.json
├─ .env.example
├─ config/database.js        koneksi Sequelize (SQLite)
├─ models/index.js           model dan relasi
├─ classes/                  Mesin, Perbaikan, GameEngine, MentorAI
├─ routes/                   game.js, mesin.js, shift.js
├─ utils/                    fileIO.js, seed.js, statistik.js
├─ views/                    layout.ejs dan halaman EJS
├─ public/style.css
└─ data/levels.json          data 10 level
```

## Catatan
- File `.env` (berisi API key) tidak ikut ke GitHub karena sudah ada di `.gitignore`.
- Hasil ekspor tersimpan di `data/export/`.
- Penggunaan AI sebagai alat bantu coding dijelaskan di laporan.
