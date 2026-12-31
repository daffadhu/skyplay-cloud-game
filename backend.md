# Blueprint Backend SkyPlay Cloud

Dokumen ini merangkum arsitektur backend, panduan setup **Login Google (OAuth 2.0)**, skema database, daftar endpoint API, dan urutan pengerjaan untuk mengubah **SkyPlay Cloud** dari *frontend preview* (`localStorage`) menjadi aplikasi fullstack siap produksi.

---

## 1. Rekomendasi Tech Stack

Karena frontend sudah memakai **Next.js 16 (App Router) + React 19 + TypeScript**, cara tercepat, termurah, dan paling minim maintenance adalah memakai **Next.js Route Handlers (`src/app/api/*`)** untuk web backend, lalu memisahkan **Streaming Orchestrator** di fase akhir.

| Layer | Rekomendasi Utama | Alternatif Cepat | Alasan |
| :--- | :--- | :--- | :--- |
| **Auth + Google OAuth** | **Better Auth** (`better-auth`) | Auth.js v5 / Supabase Auth | Stabil di Next.js 16 + React 19, TypeScript-first, mendukung Google, Facebook, Email/Password, Phone OTP, dan punya fitur bawaan `secondaryStorage` untuk Redis. |
| **Database Utama** | **PostgreSQL** (Neon / VPS / Docker) | Supabase Postgres | Sumber kebenaran utama (*source of truth*) untuk user, subscription, transaksi, favorites, recent, dan support ticket. |
| **Cache, Session & Rate Limit** | **Redis** (`ioredis` di VPS/Docker atau **Upstash Redis**) | Valkey (Redis-compatible) | Simpan cache session (`secondaryStorage` Better Auth), rate limiting login/OTP/support, TTL kode OTP, cache daftar paket/katalog, dan nanti antrean sesi cloud gaming. |
| **ORM** | **Prisma** atau **Drizzle ORM** | — | Type-safe query + migrasi skema PostgreSQL otomatis. |
| **Email (Reset Password / Notif)** | **Resend** | Brevo / Mailgun | Setup 5 menit, gratis 3.000 email/bulan. |
| **Payment Gateway (ID)** | **GOREKK ShopeePay** (`gorekk.web.id/docs/shopeepay`) | Xendit / Tripay | Pembayaran QRIS dinamis resmi Shopee (`POST /api/v1/shorekk/invoices` & `GET /api/v1/shorekk/invoices/{id}`) dengan matching `provider_order_sn`, tanpa butuh `static_qr` wajib. |
| **SMS / WA OTP (Opsional)** | **Fonnte (WhatsApp)** / **Twilio** | Nonaktifkan tab Phone dulu | SMS OTP mahal (~Rp 500–800/OTP); WA OTP atau fokus Google + Email jauh lebih hemat di awal. |

> **Catatan Risiko:** Saat ini sesi akun masih disimpan di `localStorage` (`src/context/account.context.tsx`). Saat backend aktif, **wajib pindah ke `HttpOnly` Secure Cookie** agar sesi tidak bisa dicuri via XSS dan status paket Premium tidak bisa dimanipulasi dari DevTools.

---

## 2. Panduan Setup Login Google (OAuth 2.0)

Ini langkah wajib supaya tombol **Google** di `src/views/auth.page.tsx` benar-benar login pakai akun Google asli.

### Langkah A — Setup di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan buat project baru (misal: `skyplay-cloud`).
2. Masuk ke **APIs & Services → OAuth consent screen** (atau **Google Auth Platform → Branding & Audience**):
   - User Type: **External**.
   - App name: `SkyPlay Cloud`.
   - User support email & Developer contact email: isi email aktif kamu.
   - Scopes yang dibutuhkan: `openid`, `email`, `profile` (non-sensitive, tidak perlu verifikasi panjang dari Google).
   - Saat masih mode *Testing*, tambahkan email Google kamu di **Test users** (atau langsung klik **Publish App** agar semua akun Google bisa login).
3. Masuk ke **Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Name: `SkyPlay Cloud Web`.
   - **Authorized JavaScript origins**:
     - Local: `http://localhost:3000`
     - Production: `https://domain-kamu.com`
   - **Authorized redirect URIs** (jika pakai Better Auth):
     - Local: `http://localhost:3000/api/auth/callback/google`
     - Production: `https://domain-kamu.com/api/auth/callback/google`
     *(Catatan: Jika pakai Auth.js v5, path callback-nya sama: `/api/auth/callback/google`. Jika pakai Supabase Auth, gunakan URL callback dari dashboard Supabase.)*
4. Klik **Create**, lalu salin **Client ID** dan **Client Secret**.

### Langkah B — Konfigurasi Environment Variable
Buat file `.env.local` di root project (pastikan `.env*` sudah masuk `.gitignore`, **jangan pernah di-commit**):

```env
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database (PostgreSQL)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/skyplay_cloud"

# Redis (Cache, Session Secondary Storage, Rate Limit, Queue)
REDIS_URL="redis://localhost:6379"

# Better Auth
BETTER_AUTH_SECRET="generate-string-acak-minimal-32-karakter"
BETTER_AUTH_URL="http://localhost:3000"

# Google OAuth 2.0
GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-xxxx"

# Email (Fase berikutnya)
RESEND_API_KEY="re_xxxx"

# Payment Gateway - GOREKK ShopeePay
GOREKK_BASE_URL="https://www.gorekk.web.id"
GOREKK_API_KEY="grk_xxxx"
GOREKK_SHOPEEPAY_SESSION_ID=""
GOREKK_WEBHOOK_SECRET=""
GOREKK_INVOICE_EXPIRES_SECONDS="900"
```

### Langkah C — Struktur File Auth & Redis di Next.js
1. Install dependensi:
   ```bash
   npm install better-auth prisma @prisma/client ioredis
   ```
   *(Catatan: Jika nanti deploy serverless di Vercel/Netlify, gunakan `@upstash/redis` agar koneksi lewat HTTP tanpa kehabisan connection pool.)*
2. Buat singleton client Redis di `src/lib/redis.ts` memakai `REDIS_URL`.
3. Buat konfigurasi server auth di `src/lib/auth.ts`:
   - Daftarkan adapter database PostgreSQL (Prisma / Drizzle).
   - Sambungkan `secondaryStorage` ke Redis (`get`, `set` dengan TTL, `delete`) supaya pengecekan session tidak terus-terusan query ke PostgreSQL.
   - Aktifkan `emailAndPassword: { enabled: true }`.
   - Aktifkan `socialProviders.google` dengan `clientId` & `clientSecret` dari `process.env`.
4. Buat catch-all route handler di `src/app/api/auth/[...all]/route.ts` untuk menangani semua endpoint `/api/auth/*` termasuk `/api/auth/callback/google`.
5. Buat auth client helper di `src/lib/auth-client.ts` memakai `createAuthClient()`.
6. Update frontend:
   - `src/views/auth.page.tsx`: ganti `handleSocialPreview('Google')` menjadi `authClient.signIn.social({ provider: 'google', callbackURL: '/dashboard' })`.
   - `src/context/account.context.tsx`: ganti `readStoredUser()` dari `localStorage` menjadi baca sesi asli via `authClient.useSession()` + fetch data user (`/api/me`).
   - `src/views/dashboard.page.tsx`: tampilkan avatar Google (`user.image`), nama, email, dan status paket aktif dari DB.

---

## 3. Peta Fitur Frontend → Kebutuhan Backend

Berdasarkan analisis kode di `src/`, berikut semua fitur yang saat ini masih mock/lokal dan harus disambungkan ke backend:

| File Frontend | Kondisi Saat Ini | Yang Harus Dibuat di Backend | Prioritas |
| :--- | :--- | :--- | :--- |
| `src/views/auth.page.tsx` | Preview login Google, Facebook, Email, Phone OTP (`482910`), Forgot Password | Google OAuth 2.0, Email/Password + hashing (`argon2`/`scrypt`), Reset Password email token, (opsional) Facebook OAuth & Phone OTP | **P0 (Wajib Pertama)** |
| `src/context/account.context.tsx` | Simpan `user`, `favoriteSlugs`, `recentSlugs` di `localStorage` | Session cookie (`HttpOnly`), tabel `user_favorites` & `user_recent_games`, migrasi data lokal saat user pertama kali login | **P1** |
| `src/views/dashboard.page.tsx` | Baca profil & plan dari `localStorage` | Endpoint `GET /api/me` (profil, avatar, status subscription aktif, sisa masa aktif, favorites, recent) | **P1** |
| `src/components/ui/session.modal.tsx` | Simpan preferensi device, server node (`ID-01`/`SG-01`/`JP-01`), input, resolusi di state sementara | Tabel `user_session_preferences` + endpoint `GET/PUT /api/preferences/session` | **P1** |
| `src/views/pricing.page.tsx` | Pilih paket (Daily Rp 30.000, Weekly Rp 150.000, Monthly Rp 250.000) cuma ubah label lokal | Integrasi GOREKK ShopeePay QRIS checkout, tabel `plans`, `transactions`, `subscriptions`, status check, dan webhook verifier | **P2** |
| `src/views/support.page.tsx` | Submit form hanya ubah state `submitted = true` | Endpoint `POST /api/support/tickets`, simpan ke DB, kirim notifikasi email/Discord ke admin | **P2** |
| `src/data/games.data.ts` | Katalog game hardcoded di file TS | (Opsional) Pindah ke tabel `games` jika katalog sering di-update admin tanpa redeploy | **P3** |
| Cloud Streaming Live | Belum ada (Coming Soon) | Service terpisah: GPU VM orchestrator, WebRTC/Moonlight signaling, queue manager, quota enforcement | **P4 (Fase Terpisah)** |

---

## 4. Rancangan Skema Database (PostgreSQL)

### A. Tabel Auth (Otomatis digenerate oleh Better Auth)
- `users`: `id`, `name`, `email` (unique), `email_verified`, `image`, `phone` (nullable), `role` (`USER` | `ADMIN`), `created_at`, `updated_at`
- `sessions`: `id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`
- `accounts`: `id`, `user_id`, `provider_id` (`google`, `facebook`, `credential`), `account_id`, `access_token`, `refresh_token`, `expires_at`, `password` (untuk email/password)
- `verifications`: `id`, `identifier`, `value`, `expires_at` (untuk reset password / OTP / verifikasi email)

### B. Tabel Domain SkyPlay Cloud
- `user_favorites`: `id`, `user_id` (FK), `game_slug`, `created_at` — *unique `(user_id, game_slug)`*
- `user_recent_games`: `id`, `user_id` (FK), `game_slug`, `viewed_at` — *unique `(user_id, game_slug)`*
- `user_session_preferences`: `id`, `user_id` (FK, unique), `target_device` (`desktop`|`laptop`|`mobile`|`tv`), `server_node` (`jkt`|`sgp`|`tyo`), `input_mode`, `resolution`, `updated_at`
- `plans`: `id` (`daily`|`weekly`|`monthly`), `name`, `price_idr` (`30000`|`150000`|`250000`), `duration_days` (`1`|`7`|`30`), `is_active`
- `subscriptions`: `id`, `user_id` (FK), `plan_id` (FK), `status` (`ACTIVE`|`EXPIRED`|`CANCELED`), `starts_at`, `ends_at`, `created_at`
- `transactions`: `id`, `order_id` (unique), `user_id` (FK), `plan_id` (FK), `amount_idr`, `payment_method`, `status` (`PENDING`|`PAID`|`FAILED`|`EXPIRED`), `gateway_ref`, `paid_at`, `created_at`
- `support_tickets`: `id`, `user_id` (FK nullable), `name`, `email`, `message`, `status` (`OPEN`|`IN_PROGRESS`|`RESOLVED`), `created_at`

### C. Desain Key & Peran Redis (Pendamping PostgreSQL)
PostgreSQL menyimpan data permanen, sedangkan **Redis** menangani data cepat & sementara:

| Kegunaan | Pola Key Redis | TTL / Masa Berlaku | Manfaat |
| :--- | :--- | :--- | :--- |
| **Session Cache (`secondaryStorage`)** | `auth:session:<token>` | Sesuai expiry session (misal 7 hari) | Cek login di setiap request < 2ms tanpa membebani PostgreSQL. |
| **Rate Limiting** | `rl:<route>:<ip_or_user>` | 60 detik – 15 menit | Blokir brute-force login, spam forgot password, dan spam form `/support`. |
| **Cache Paket & Profil Aktif** | `cache:plans`, `cache:sub:<userId>` | 5–10 menit (invalidate saat checkout/webhook) | Halaman `/pricing` & cek status Premium cepat dan hemat query DB. |
| **OTP & Idempotency Lock** | `otp:<phone>`, `lock:webhook:<orderId>` | 5 menit (OTP), 24 jam (webhook lock) | Mencegah race condition jika webhook payment masuk 2x bersamaan. |
| **Cloud Gaming Queue (Fase 4)** | `queue:node:<jkt\|sgp\|tyo>`, `node:heartbeat:<id>` | Real-time (heartbeat 30 detik) | Antrean pemain ke GPU server & deteksi node online/penuh. |

### D. Setup Cepat Lokal (Docker Compose)
Untuk development lokal di Windows tanpa ribet install manual, cukup jalankan PostgreSQL + Redis lewat `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: skyplay_cloud
    ports:
      - "5432:5432"
    volumes:
      - pg_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

volumes:
  pg_data:
  redis_data:
```

---

## 5. Daftar Endpoint API (`src/app/api/...`)

### Auth (Ditangani Better Auth)
- `GET/POST /api/auth/[...all]`
  - `POST /api/auth/sign-in/social` → redirect ke Google OAuth
  - `GET /api/auth/callback/google` → terima kode OAuth, buat/link user, set session cookie
  - `POST /api/auth/sign-up/email` & `POST /api/auth/sign-in/email`
  - `POST /api/auth/sign-out`
  - `GET /api/auth/get-session`

### Profil & Library User (Wajib Login)
- `GET /api/me` → profil user + paket subscription aktif + daftar `favoriteSlugs` & `recentSlugs`
- `POST /api/favorites` `{ slug }` → tambah game ke favorit
- `DELETE /api/favorites/[slug]` → hapus game dari favorit
- `POST /api/recent` `{ slug }` → catat game terakhir dilihat (maks 8 terbaru)
- `GET /api/preferences/session` & `PUT /api/preferences/session` → simpan preferensi device, server node, input, resolusi

### Billing & Pembayaran
- `GET /api/plans` → daftar paket aktif dari DB
- `POST /api/checkout` `{ planId }` → buat record `transactions` (`PENDING`) + generate invoice QRIS dinamis (`paymentUrl`, `imageUrl`, `providerOrderSn`) dari GOREKK ShopeePay
- `GET /api/checkout/status?orderId=...` → cek status invoice langsung ke `/api/v1/shorekk/invoices/{id}` (server-to-server) & aktifkan paket secara idempotent (berguna di localhost / fallback webhook)
- `POST /api/webhooks/payment` → verifikasi `X-Signature` (HMAC-SHA256 opsional) + verifikasi ulang status ke `/api/v1/shorekk/invoices/{id}`, ubah transaksi jadi `PAID`, aktifkan/perpanjang `subscriptions`

### Support
- `POST /api/support/tickets` `{ name, email, message }` → validasi input (Zod), simpan ke DB, kirim notif ke tim

---

## 6. Checklist Keamanan Wajib

- [ ] **Jangan simpan session/JWT di `localStorage`** — pakai `HttpOnly`, `SameSite=Lax`, `Secure` (di HTTPS) cookie.
- [ ] **Validasi semua request body di server** pakai `zod` (jangan percaya validasi frontend saja).
- [ ] **Cek status Premium di server** — frontend hanya menampilkan UI; hak akses streaming wajib dicek dari tabel `subscriptions` (`status = 'ACTIVE' AND ends_at > NOW()`).
- [ ] **Verifikasi webhook payment** (HMAC-SHA256 `X-Signature` bila diaktifkan + **wajib cek ulang server-to-server** ke `/api/v1/shorekk/invoices/{id}`) dan pastikan **idempotent** (webhook masuk 2x tidak memperpanjang paket 2x).
- [ ] **Rate limiting via Redis** (`rl:<route>:<ip>`) pada endpoint login, forgot password, OTP, dan support form untuk mencegah spam/brute-force.
- [ ] **Proteksi halaman `/dashboard`** via `src/proxy.ts` (Next.js 16) atau pengecekan session di Server Component.
- [ ] **Secret hygiene** — `.env.local` tidak boleh masuk Git; rotasi secret jika pernah bocor.

---

## 7. Urutan Eksekusi (Action Plan)

Ikuti urutan ini supaya cepat kelihatan hasilnya tanpa over-engineering:

1. **Siapkan PostgreSQL + Redis** (lokal pakai `docker-compose.yml` di atas, atau cloud pakai Neon/VPS + Upstash Redis), lalu isi `DATABASE_URL` & `REDIS_URL` di `.env.local`.
2. **Setup Google Cloud Console** (buat OAuth Client ID & Secret, set redirect URI `http://localhost:3000/api/auth/callback/google`).
3. **Install & konfigurasi Better Auth + Prisma + Redis (`ioredis`)** di repo `skyplay-cloud`, aktifkan `secondaryStorage` ke Redis, jalankan migrasi tabel PostgreSQL.
4. **Sambungkan Login Google** di `src/views/auth.page.tsx` dan ganti `AccountProvider` agar pakai session asli dari server.
5. **Test alur Login Google End-to-End**: klik tombol Google → pilih akun → masuk `/dashboard` dengan nama, email, dan avatar asli → refresh browser tetap login → klik Sign Out berhasil logout.
6. **Sambungkan Email/Password + Forgot Password** (pakai Resend) dan rapikan tab Phone (sembunyikan dulu jika belum mau bayar SMS/WA OTP).
7. **Pindahkan Favorites, Recent, & Session Preferences** dari `localStorage` ke PostgreSQL.
8. **Integrasikan GOREKK ShopeePay QRIS** untuk flow beli paket Daily / Weekly / Monthly + status check + webhook.
9. **Sambungkan Form Support** ke database + notifikasi admin.
10. **Deploy & update Redirect URI Google OAuth** ke domain produksi (HTTPS).
