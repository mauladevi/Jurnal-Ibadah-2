# Jurnal Ibadah & Menulis — Cloudflare Pages + D1

Paket migrasi awal berdasarkan frontend dan skema migrasi Netlify yang diberikan.

## Yang sudah disiapkan

- Frontend asli dipertahankan: `public/index.html`, `public/app.js`, `public/style.css`.
- Pages Functions untuk `/api/meta`, `/api/students`, `/api/entries`, dan endpoint admin.
- Skema D1 untuk `students`, `daily_entries`, `prompts`, `settings`, dan `sessions`.
- Admin tetap dapat melihat rekap dan isi tulisan siswa melalui detail siswa.
- Sesi siswa memakai cookie HttpOnly, Secure, SameSite=Lax; API tidak menerima studentId dari browser untuk menentukan pemilik jurnal.
- Header keamanan dasar.

## PENTING: batas keamanan login nama

Sesuai keputusan awal, login siswa masih hanya meminta nama. Cookie sesi melindungi request setelah login dan mencegah penggantian `studentId` di URL/body, tetapi **tidak membuktikan identitas siswa**. Siapa pun yang mengetahui nama siswa dapat meminta sesi atas nama tersebut. Karena jurnal berisi data pribadi anak, jangan gunakan mode nama-saja untuk data nyata/produksi sebelum ditambahkan kode akses pribadi per siswa atau mekanisme verifikasi lain. Admin wajib memakai PIN kuat dan rahasia.

## 1. Buat database D1

```bash
npm install
npx wrangler login
npx wrangler d1 create jurnal-ibadah-db
```

Salin `database_id` dari hasil perintah ke `wrangler.toml`, menggantikan `GANTI_DENGAN_DATABASE_ID`.

## 2. Terapkan skema

```bash
npx wrangler d1 execute jurnal-ibadah-db --remote --file=./migrations/0001_initial_schema.sql
```

Simpan PIN admin sebagai secret (jangan ditulis di kode atau Git):

```bash
npx wrangler pages secret put ADMIN_PIN
```

Masukkan PIN admin minimal 12 digit yang panjang dan unik saat diminta.

## 3. Jalankan lokal

```bash
npm run dev
```

Wrangler Pages Functions akan menggunakan binding D1 dari `wrangler.toml`. Untuk database lokal terpisah, ikuti dokumentasi Pages/D1 dan jangan menjalankan migrasi ke database produksi saat pengujian.

## 4. Deploy

Buat project Pages bernama `jurnal-ibadah-menulis`, lalu:

```bash
npm run deploy -- --project-name=jurnal-ibadah-menulis
```

Pastikan binding `DB` terpasang ke database `jurnal-ibadah-db` di Settings → Bindings, kemudian redeploy. `ADMIN_PIN` harus disetel sebagai Pages secret pada environment Production (dan Preview jika diperlukan).

## 5. Pemulihan data Netlify lama

Jangan hapus proyek Netlify. Paket ZIP awal hanya berisi satu file migrasi skema SQL, bukan isi database, backup, ataupun backend Functions. Data lama belum dimasukkan ke D1.

Jika Netlify menawarkan ekspor/backup resmi setelah pemulihan akses, ekspor tabel `students`, `daily_entries`, `prompts`, dan `settings`. Konversikan data PostgreSQL ke SQLite/D1 dengan mempertahankan ID siswa dan pasangan `(student_id, day)`. Jangan mengimpor ke produksi sebelum jumlah baris, nama siswa, rentang tanggal, dan sampel isi tulisan diverifikasi.

Jika database Netlify tidak dapat diakses dan tidak ada backup yang bisa dipulihkan, file ZIP ini tidak cukup untuk merekonstruksi jawaban lama.

## Catatan implementasi

- Waktu `today` menggunakan zona Asia/Jakarta.
- API siswa membaca identitas dari cookie server-side; query `?student=` lama diabaikan.
- Admin API memerlukan header `x-admin-pin` dan secret `ADMIN_PIN`.
- Isi tulisan dibatasi 20.000 karakter; topik 500 karakter.
- Sebelum penggunaan nyata, tambahkan login siswa dengan kode pribadi unik dan prosedur pemulihan kode melalui admin. Jangan menggunakan PIN admin yang sama untuk siswa.
