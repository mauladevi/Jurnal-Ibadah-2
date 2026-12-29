JURNAL IBADAH & MENULIS — PAKET CLOUDFLARE PAGES + D1

PENTING: Paket ini untuk CLOUDFLARE PAGES, bukan Workers Builds.
JANGAN mengisi Deploy command atau Preview command pada Workers Builds.
Pages yang terhubung ke GitHub akan melakukan deployment otomatis.

ISI PAKET
- public/       tampilan website
- functions/    API untuk jurnal, login, dan admin
- migrations/   skema database D1
- wrangler.toml konfigurasi Pages dan binding D1
- package.json  kebutuhan Wrangler untuk pengujian lokal

CARA PASANG
1. Unggah isi folder paket ini ke repository GitHub jurnal-ibadah (bukan file ZIP-nya).
   Pastikan public, functions, migrations, wrangler.toml, dan package.json berada
   langsung di root repository.
2. Di Cloudflare buka Workers & Pages > Create application.
3. Pilih Pages / Connect to Git / Import an existing Git repository.
   Jangan pilih Create Worker atau Workers Builds.
4. Pilih repository jurnal-ibadah dan branch main.
5. Build command: exit 0
6. Build output directory: public
7. Root directory: / (kosongkan jika Cloudflare tidak meminta isian).
8. Buat project Pages dengan nama: jurnal-ibadah-menulis.
9. Hubungkan D1 database jurnal-ibadah-db dengan binding bernama DB.
   ID database sudah dicantumkan di wrangler.toml.
10. Tambahkan Pages Secret bernama ADMIN_PIN. Gunakan PIN acak yang kuat,
    minimal 12 karakter. Jangan menulis PIN di file atau mengirimkannya ke chat.
11. Jalankan migrasi SQL satu kali ke database D1 jika tabel belum ada:
    npx wrangler d1 execute jurnal-ibadah-db --remote --file=./migrations/0001_initial_schema.sql

KONFIGURASI DEPLOY PAGES
- Build command: exit 0
- Build output directory: public
- Deploy command: TIDAK DIISI di Pages Git integration.
- Preview command: TIDAK DIISI di Pages Git integration.
- Jangan menaruh CLOUDFLARE_API_TOKEN di source code atau GitHub.
- Tidak perlu custom API token untuk deployment Git integration Pages.

CATATAN PENTING KEAMANAN
Login siswa dalam versi ini masih menggunakan nama saja, mengikuti alur website
referensi. Ini belum membuktikan identitas siswa. Gunakan hanya untuk uji coba
non-sensitif sampai ditambahkan kode akses unik per siswa. Jangan masukkan jurnal
pribadi siswa sungguhan sebelum autentikasi siswa diperkuat.

DATA LAMA
Database baru ini kosong. File migrasi hanya membuat struktur tabel, bukan
mengembalikan isi jurnal Netlify lama.
