# Blueprint Fitur Admin Panel: CMS Katalog Game (`/admin/games`)

Dokumen spesifikasi untuk menambahkan modul **CRUD Katalog Game + Custom Slug** di Admin Panel SkyPlay Cloud. Tujuannya memindahkan data katalog yang saat ini hardcoded di `src/data/games.data.ts` ke PostgreSQL agar admin bisa tambah, ubah, atur penempatan section, sembunyikan/hapus game, dan menyesuaikan slug URL langsung dari UI tanpa ubah kode atau redeploy.

---

## 1. Ruang Lingkup Fitur

- **CRUD Penuh di `/admin/games`**: Tambah game baru, lihat daftar + pencarian/filter, edit detail & media, toggle status tayang (`Published` / `Draft`), atur urutan (`sortOrder`), dan hapus game.
- **Custom Slug Fleksibel & Aman**:
  - Auto-generate dari judul game saat buat baru, namun bisa diedit bebas oleh admin.
  - Preview URL langsung (`skyplay.cloud/games/<slug>`).
  - Sinkronisasi otomatis ke data user (`user_favorites`, `user_recent_games`) saat slug diubah agar data pembeli tidak hilang.
  - Redirect otomatis dari slug lama ke slug baru (`308 Permanent Redirect`) agar link yang sudah dibagikan/terindeks SEO tidak 404.
- **Helper Asset Steam CDN**: Input `steamAppId` opsional untuk auto-fill gambar (`hero`, `header`, `cover`, `gameplay`), tetap bisa di-override pakai URL custom (termasuk untuk game non-Steam).
- **Sinkronisasi Real-Time ke Frontend Publik**: Terintegrasi dengan Redis cache (`cache:games:active`) dan Next.js `revalidatePath` mengikuti pola `src/lib/plans.ts`.
- **Audit Log Otomatis**: Setiap aksi create, update, ubah slug, toggle status, dan delete tercatat di `admin_audit_logs`.

---

## 2. Skema Database (`prisma/schema.prisma`)

Tambah model `Game` berikut di `prisma/schema.prisma`:

```prisma
model Game {
    id            String   @id @default(cuid())
    slug          String   @unique
    previousSlugs String[] @default([]) @map("previous_slugs")
    steamAppId    Int?     @map("steam_app_id")
    title         String
    genres        String[] @default([])
    releaseYear   Int      @map("release_year")
    developer     String
    tier          String   @default("Premium")
    summary       String
    heroImage     String   @map("hero_image")
    headerImage   String   @map("header_image")
    coverImage    String   @map("cover_image")
    gameplayImage String   @map("gameplay_image")
    trailerUrl    String?  @map("trailer_url")
    sections      String[] @default([])
    isPublished   Boolean  @default(true) @map("is_published")
    sortOrder     Int      @default(0) @map("sort_order")
    createdAt     DateTime @default(now()) @map("created_at")
    updatedAt     DateTime @updatedAt @map("updated_at")

    @@index([isPublished, sortOrder])
    @@index([steamAppId])
    @@map("games")
}
```

### Migrasi Data Awal (`prisma/seed.ts`)
- Tambahkan seeding idempotent (`upsert` berdasarkan `slug`) untuk memindahkan 24 game eksisting dari `src/data/games.data.ts` ke tabel `games` beserta `sortOrder` berurutan (`1..24`).
- Konstanta non-game di `src/data/games.data.ts` (`ALL_GENRES`, `GENRE_SHOWCASE`, `DEVICE_SHOWCASE`, tipe `GameItem`, `GameGenre`) tetap dipertahankan sebagai fallback/referensi tipe.

---

## 3. Aturan Custom Slug & Integritas Data

Ini bagian paling krusial karena `slug` dipakai sebagai URL publik (`/games/[slug]`) sekaligus referensi di tabel `user_favorites` dan `user_recent_games`.

1. **Format Validasi (Zod)**:
   - Hanya huruf kecil, angka, dan tanda hubung: `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`
   - Panjang 2–80 karakter.
   - Tidak boleh memakai reserved slug: `new`, `edit`, `create`, `admin`, `api`, `search`, `categories`.
   - Wajib unik di kolom `games.slug`.
2. **Perilaku Saat Edit Slug** (dijalankan dalam `prisma.$transaction`):
   - Jika `newSlug !== oldSlug`:
     - Cek `newSlug` belum dipakai game lain.
     - Update `games.slug = newSlug`.
     - Tambahkan `oldSlug` ke `games.previousSlugs` (tanpa duplikat, dan hapus `newSlug` jika sebelumnya ada di `previousSlugs` game ini atau game lain).
     - Update massal `user_favorites` (`where: { gameSlug: oldSlug }` -> `data: { gameSlug: newSlug }`).
     - Update massal `user_recent_games` (`where: { gameSlug: oldSlug }` -> `data: { gameSlug: newSlug }`).
   - Catat audit log khusus `GAME_SLUG_CHANGE` dengan metadata `{ beforeSlug: oldSlug, afterSlug: newSlug }`.
3. **Redirect Slug Lama**:
   - Di halaman publik `/games/[slug]`, jika tidak ketemu di `games.slug`, cek apakah `slug` ada di `games.previousSlugs` (`has: slug`, `isPublished: true`).
   - Jika ketemu -> panggil `permanentRedirect('/games/' + game.slug)`.
   - Jika tidak ketemu -> `notFound()`.

---

## 4. Rencana Endpoint API

Semua endpoint `/api/admin/games*` wajib melewati `requireAdminApi()`, validasi Zod, invalidasi cache, dan `recordAdminAuditLog()`.

### Admin API
| Method | Endpoint | Fungsi | Audit Action |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/games` | List semua game (published & draft), support query `q`, `status`, `section`, `genre`, `page`, `limit`, serta jumlah `favoritesCount` & `recentViewsCount`. | — |
| `GET` | `/api/admin/games/check-slug?slug=...&excludeId=...` | Cek ketersediaan & validitas slug secara real-time saat admin mengetik di form. | — |
| `POST` | `/api/admin/games` | Buat game baru + invalidate cache & `revalidatePath`. | `GAME_CREATE` |
| `GET` | `/api/admin/games/[id]` | Ambil detail 1 game untuk form edit. | — |
| `PATCH` | `/api/admin/games/[id]` | Update metadata, media, sections, status publish, `sortOrder`, dan/atau ganti `slug` (dengan transaction cascade). | `GAME_UPDATE` / `GAME_SLUG_CHANGE` |
| `DELETE` | `/api/admin/games/[id]` | Hard delete game + opsional bersihkan entri `user_favorites` & `user_recent_games` terkait (default: bersihkan agar tidak jadi orphan). | `GAME_DELETE` |

### Public API & Server Helper
- **`src/lib/games.ts`** (pola sama dengan `src/lib/plans.ts`):
  - `getPublishedGames()` — baca dari Redis key `cache:games:active` (TTL 300 detik), fallback ke PostgreSQL (`where: { isPublished: true }`, `orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]`).
  - `getGameBySlugOrRedirect(slug)` — cari di `slug` dulu, jika tidak ada cek `previousSlugs` untuk redirect.
  - `invalidateGameCaches(slugs?: string[])` — hapus `cache:games:active` + panggil `revalidatePath('/')`, `revalidatePath('/games')`, `revalidatePath('/dashboard')`, dan `revalidatePath('/games/' + slug)` untuk slug lama & baru.
- **`GET /api/games`**: Endpoint publik read-only (memakai `getPublishedGames()`) untuk kebutuhan client component seperti `QuickSearchModal`.

---

## 5. Daftar Integrasi Frontend Publik yang Perlu Disesuaikan

Agar perubahan dari Admin Panel langsung tampil di website publik tanpa rebuild:

1. **`src/app/games/[slug]/page.tsx`**:
   - Hapus ketergantungan `generateStaticParams()` dari array statis `GAMES_CATALOG` (ubah ke dynamic lookup via `getGameBySlugOrRedirect(slug)` agar game baru & slug baru langsung aktif tanpa rebuild).
   - Kirim `game` & `relatedGames` sebagai props ke `GameDetailPage`.
2. **`src/app/games/page.tsx` & `src/views/games.page.tsx`**:
   - Ambil `initialGames` dari `getPublishedGames()` di Server Component, lalu kirim ke `GamesPage`.
3. **`src/app/page.tsx` & `src/views/home.page.tsx`** (+ `hero.section.tsx`, `game.galaxy.section.tsx`, `spotlight.slider.section.tsx`):
   - Terima daftar game dari `getPublishedGames()` (filter berdasarkan `sections`: `hero`, `featured`, `popular`, `recent`).
4. **`src/views/dashboard.page.tsx` & `src/views/auth.page.tsx`**:
   - Gunakan data katalog dari server/API untuk mencocokkan `favorites` & `recentGames` user serta backdrop slide.
5. **`src/components/ui/quick.search.modal.tsx`**:
   - Fetch dari `GET /api/games` (atau terima lewat props/context) agar pencarian cepat selalu up-to-date dengan katalog DB.

---

## 6. Rancangan UI Admin Panel (`/admin/games`)

Mengikuti komponen & gaya visual admin panel yang sudah ada (`src/components/admin/admin.primitives.tsx`, `status.badge.tsx`, ikon `@phosphor-icons/react`):

- **Navigasi Sidebar (`src/components/admin/admin.shell.tsx`)**:
  - Tambah menu **Katalog Game** (`/admin/games`) dengan ikon `GameController` di grup `Pengguna & Paket` (atau grup baru `Konten`).
- **Halaman Utama `/admin/games`**:
  - **KPI Ringkas**: Total Game, Published, Draft, Total di Hero/Featured.
  - **Filter & Search Bar**: Cari judul/slug/developer, filter status (`Semua`, `Published`, `Draft`), filter section (`Hero`, `Featured`, `Popular`, `Recent`), tombol **Tambah Game**.
  - **Tabel Katalog**:
    - Thumbnail cover + Judul + Developer & Tahun
    - Kolom Slug (`/games/<slug>`) dengan tombol copy URL & tombol buka halaman publik di tab baru
    - Badge Genre & Badge Section (`hero`, `featured`, `popular`, `recent`)
    - Urutan (`sortOrder`) & Toggle cepat `Published` / `Draft`
    - Aksi: **Edit** & **Hapus**
- **Modal / Drawer Form Tambah & Edit Game**:
  1. **Identitas & Custom Slug**:
     - `Title` (wajib)
     - `Slug` (wajib) — tombol lock/unlock "Auto dari judul" vs "Custom manual", indikator status ketersediaan (`Tersedia` / `Sudah dipakai`), preview URL `skyplay.cloud/games/<slug>`, dan tampilan daftar `previousSlugs` (jika ada) saat mode edit.
     - `Developer`, `Release Year`, `Tier` (`Premium`), `Sort Order`, toggle `Published`.
  2. **Kategori & Penempatan**:
     - Multi-select `Genres` (`Action`, `RPG`, `Open World`, `Adventure`, `Racing`, `Horror`, `FPS`, `Sports`).
     - Multi-select `Sections` (`hero`, `featured`, `popular`, `recent`).
     - `Summary` (deskripsi singkat).
  3. **Media & Steam CDN Helper**:
     - `Steam App ID` (opsional) + tombol **Auto-fill URL Steam** (mengisi `heroImage`, `headerImage`, `coverImage`, `gameplayImage` otomatis).
     - Input manual URL untuk `coverImage`, `headerImage`, `heroImage`, `gameplayImage`, `trailerUrl` (HLS `.m3u8`, opsional) lengkap dengan thumbnail preview live.
- **Proteksi Aksi**:
  - Peringatan khusus di form saat admin mengubah slug game yang sudah tayang (menjelaskan bahwa favorit user otomatis di-sync dan URL lama akan redirect ke slug baru).
  - Modal konfirmasi ganda (ketik slug/judul game) sebelum **Hard Delete**.

---

## 7. Urutan Implementasi & Verifikasi

1. **Database & Seed**: Tambah model `Game` di `prisma/schema.prisma` -> `npm run db:push` -> update & jalankan `npm run db:seed`.
2. **Core Helper & Cache**: Buat `src/lib/games.ts` + `GET /api/games`.
3. **Admin API**: Buat `/api/admin/games`, `/api/admin/games/check-slug`, dan `/api/admin/games/[id]` (termasuk `$transaction` cascade slug + audit log).
4. **Admin UI**: Tambah link sidebar di `admin.shell.tsx` + buat halaman `src/app/admin/games/page.tsx`.
5. **Integrasi Publik**: Sambungkan `/`, `/games`, `/games/[slug]`, `/dashboard`, `/login`, dan `QuickSearchModal` ke data DB.
6. **Verifikasi**:
   - `npm run lint` & `npm run build` lolos tanpa error.
   - Tes CRUD lengkap di browser: tambah game baru -> muncul di `/games` -> ubah slug -> cek URL lama redirect 308 ke URL baru & favorit user tetap utuh -> toggle Draft -> hilang dari publik -> hapus game -> cek Audit Log tercatat.

---

## 8. Keputusan Cepat Sebelum Eksekusi (Jika Ada yang Mau Diubah)

1. **Redirect Slug Lama (`previousSlugs`)**: Default **aktif** agar link lama tidak 404. Kalau tidak butuh redirect, bisa disederhanakan (langsung ganti slug saja).
2. **Upload Gambar Lokal vs URL**: Default pakai **URL / Steam CDN Auto-fill** (paling ringan & tidak butuh storage tambahan). Jika ke depan mau upload file langsung ke VPS/S3/R2, bisa ditambah belakangan tanpa ubah skema kolom.
3. **Gaya UI `/admin/games`**: Default langsung mengikuti **design system Admin Panel yang sudah ada** di `src/components/admin/*` agar seragam.
