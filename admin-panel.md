# Blueprint Admin Panel SkyPlay Cloud

Dokumen ini merancang fitur, arsitektur keamanan, kebutuhan database, dan daftar modul untuk **Admin Panel SkyPlay Cloud** (`/admin`). Semua modul disusun berdasarkan skema database (`prisma/schema.prisma`) dan backend yang sudah aktif saat ini (Next.js 16 App Router, Better Auth, Prisma PostgreSQL, Redis, GOREKK ShopeePay QRIS, dan Resend).

> **Cara pakai dokumen ini:** Pilih modul yang dibutuhkan (bisa pilih salah satu paket rekomendasi atau pilih per nomor), lalu kita lanjut ke pemilihan style UI & implementasi.

---

## 1. Arsitektur & Keamanan Dasar (Berlaku untuk Semua Modul)

- **Route terpisah:** `/admin` (dengan layout khusus sidebar + header admin, terpisah dari landing page & `/dashboard` user).
- **API khusus admin:** `/api/admin/*` — semua endpoint wajib melalui guard `requireAdminSession()` yang memverifikasi session server-side **dan** mengecek `user.role === 'ADMIN'` langsung dari DB/session (bukan hanya cek keberadaan cookie di `src/proxy.ts`).
- **Bootstrap Admin Pertama:** Promosi akun pertama menjadi `ADMIN` dilakukan lewat script CLI / `prisma/seed.ts` (via `ADMIN_EMAIL` di `.env.local`), **tidak boleh** lewat endpoint registrasi publik.
- **Proteksi Aksi Sensitif:** Aksi yang menyentuh uang/paket/role (manual settle, extend subscription, ubah harga, ubah role, ban user) wajib validasi Zod, konfirmasi ganda di UI, dan (jika modul Audit Log aktif) dicatat otomatis.
- **Cache Invalidation Otomatis:** Setiap perubahan paket (`plans`) otomatis hapus key Redis `cache:plans`; perubahan subscription otomatis hapus `cache:sub:<userId>`.

---

## 2. Daftar Modul yang Direkomendasikan

### A. Core / Wajib Ada (Langsung Pakai Tabel DB Eksisting)

Modul-modul ini **tidak butuh migrasi tabel baru** (kecuali kolom opsional kecil) karena tabelnya sudah ada di `prisma/schema.prisma`.

| No | Modul | Fitur Utama | Dampak Bisnis |
| :--- | :--- | :--- | :--- |
| **1** | **Overview & KPI Dashboard** | Ringkasan omzet (hari ini, 7 hari, bulan ini, total), jumlah transaksi `PAID` vs `PENDING`/`FAILED`, total user & pendaftar baru, jumlah subscription `ACTIVE`, tiket support `OPEN`, grafik tren omzet & user, plus daftar 5 transaksi & tiket terbaru. | Pantau performa cuan & operasional dalam 1 layar (nyaman dibuka dari HP maupun desktop). |
| **2** | **Manajemen Transaksi & Billing** | Tabel transaksi lengkap (`orderId`, user, paket, nominal, metode, status, `gatewayRef`, waktu bayar), filter status & rentang tanggal, pencarian, **Sync Status ke GOREKK** (cek ulang ke API GOREKK jika webhook telat), **Manual Settle** (pakai `settlePaidTransaction()` idempotent), dan export CSV. | Atasi komplain pembeli "sudah bayar tapi paket belum masuk" dalam hitungan detik tanpa buka DB manual. |
| **3** | **Manajemen Subscription** | Daftar semua langganan (`ACTIVE`, `EXPIRED`, `CANCELED`), lihat sisa masa aktif, **Grant / Extend Manual** (kasih paket gratis / tambah hari kompensasi), dan **Cancel / Revoke** paket aktif. | Memudahkan giveaway, kompensasi gangguan server, atau penanganan refund/chargeback. |
| **4** | **Manajemen User** | Daftar & cari user (nama, email, HP, role, provider Google/Email), detail user (riwayat transaksi, subscription, favorit, recent games, preferensi node), ubah `role` (`USER` ↔ `ADMIN`), dan **Force Logout** (hapus semua `Session` user di DB & Redis). | Kontrol penuh terhadap akun pengguna dan penanganan akun bermasalah. |
| **5** | **Manajemen Paket (`Plans`)** | Lihat, tambah, edit nama, harga (`priceIdr`), durasi (`durationDays`), serta toggle aktif/nonaktif (`isActive`) paket Daily / Weekly / Monthly atau paket promo musiman. | Ganti harga atau bikin paket promo tanpa perlu ubah kode & redeploy. |
| **6** | **Support Ticket Inbox** | Daftar tiket dari `/support`, filter status (`OPEN`, `IN_PROGRESS`, `RESOLVED`), baca detail pesan & data akun pengirim, ubah status tiket, dan tombol **Balas via Email** (terintegrasi dengan Resend yang sudah ada di `src/lib/email.ts`). | Respon pembeli lebih cepat, tidak ada komplain yang kelewat. |

---

### B. Opsional / Lanjutan (Perlu Tambah Tabel / Kolom Baru di Prisma)

| No | Modul | Fitur Utama | Kebutuhan DB Tambahan | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| **7** | **Audit Log Admin** *(Sangat Disarankan)* | Catat setiap aksi admin (siapa, aksi apa, target ID, data sebelum/sesudah, IP, timestamp). | Tabel `admin_audit_logs` | Wajib jika nanti ada lebih dari 1 admin atau untuk melacak manual settle & perubahan harga. |
| **8** | **Suspend / Ban User** | Blokir login/checkout user nakal + alasan ban + tanggal ban (bisa unban). | Kolom `bannedAt`, `banReason` di `users` | Berguna untuk cegah spammer atau penyalahgunaan sistem. |
| **9** | **CMS Katalog Game** | Pindahkan `src/data/games.data.ts` ke database agar admin bisa tambah/edit/hapus game, ubah genre, thumbnail, trailer/HLS preview, dan toggle featured/coming soon dari UI. | Tabel `games` | Cocok jika katalog game sering bertambah atau diupdate. |
| **10** | **Voucher & Kode Promo** | Buat kode diskon (persen atau nominal Rp), batas kuota, masa berlaku, minimal transaksi / khusus paket tertentu, dan tracking pemakaian. | Tabel `vouchers` & `voucher_redemptions` | Efektif untuk kampanye promo, affiliate, atau retensi pembeli. |
| **11** | **Announcement & Maintenance Mode** | Banner pengumuman global di top bar website (misal: info promo / jadwal maintenance) dan saklar Maintenance Mode (blokir checkout sementara). | Tabel `site_settings` (key-value + cache Redis) | Mengurangi tiket komplain saat ada gangguan atau maintenance server. |
| **12** | **System Health & Cache Tools** | Cek status & latency PostgreSQL, Redis, dan GOREKK API; tombol **Flush Cache** (`cache:plans`, dll.) dan pantau rate-limit. | Tidak perlu tabel baru | Mempermudah troubleshooting cepat tanpa SSH ke VPS. |
| **13** | **Server Nodes Monitor (Persiapan Fase 4)** | Kelola status node (`ID-01 Jakarta`, `SG-01 Singapore`, `JP-01 Tokyo`), toggle online/maintenance/full, dan tampilkan info latency/antrean ke modal sesi user. | Tabel `server_nodes` | Baru benar-benar kepakai penuh saat streaming server mulai jalan, tapi bisa disiapkan dari sekarang. |

---

## 3. Paket Rekomendasi Cepat

Kalau tidak mau pilih satu-satu, bisa langsung pilih salah satu paket ini:

1. **Paket A — MVP Operasional (Cepat & Aman)**
   - Modul: **#1 Overview, #2 Transaksi, #3 Subscription, #4 User, #5 Plans, #6 Support Tickets + #7 Audit Log**
   - *Alasan:* Menutup 100% kebutuhan operasional harian bisnis (pantau omzet, bereskan pembayaran nyangkut, urus paket, balas tiket, aman dengan jejak audit) dengan perubahan DB minimal (hanya tambah 1 tabel `admin_audit_logs`).

2. **Paket B — Bisnis & Marketing Lengkap**
   - Semua di **Paket A** + **#8 Ban User, #9 CMS Game, #10 Voucher Promo, #11 Announcement/Maintenance, #12 System Health**
   - *Alasan:* Siap jalan penuh untuk scaling marketing & konten tanpa perlu sering sentuh kode/deploy.

3. **Paket C — Custom**
   - Sebutkan langsung nomor modul yang diinginkan (contoh: `1, 2, 3, 4, 5, 6, 7, 10, 12`).

---

## 4. Rencana Endpoint API (Preview untuk Paket A)

- `GET /api/admin/overview` — metrik KPI, grafik revenue & user (7d / 30d), transaksi & tiket terbaru
- `GET /api/admin/transactions` — list + filter + pagination + export CSV
- `POST /api/admin/transactions/[id]/sync` — cek ulang status ke GOREKK API & settle jika `paid`
- `POST /api/admin/transactions/[id]/settle` — manual settle idempotent + catat audit log
- `GET /api/admin/subscriptions` & `POST /api/admin/subscriptions/grant` & `PATCH /api/admin/subscriptions/[id]`
- `GET /api/admin/users` & `GET /api/admin/users/[id]` & `PATCH /api/admin/users/[id]` & `POST /api/admin/users/[id]/revoke-sessions`
- `GET /api/admin/plans` & `POST /api/admin/plans` & `PATCH /api/admin/plans/[id]`
- `GET /api/admin/tickets` & `PATCH /api/admin/tickets/[id]` & `POST /api/admin/tickets/[id]/reply`
- `GET /api/admin/audit-logs` — riwayat aksi admin

---

## 5. Catatan Risiko & Keputusan Sebelum Eksekusi

1. **Perubahan Uang & Data Pembeli:** Fitur *Manual Settle* dan *Grant Subscription* langsung memengaruhi status pembayaran/hak akses pembeli — sangat disarankan menyertakan **#7 Audit Log** agar semua aksi tercatat jelas.
2. **Akses Admin Pertama:** Perlu menentukan email admin utama (lewat `.env.local` / seed script) agar akun Tuan Maharaja langsung punya role `ADMIN`.
3. **Style UI Admin Panel:** Sebelum mulai ngoding UI, kita akan tentukan style design yang dipakai (misal: selaras dengan tema gelap SkyPlay Cloud saat ini, atau style dashboard khusus seperti Minimal / Sleek / Shadcn / Bento).
