# PRD - Zero AI

**Referensi desain:** [DESIGN.md](./DESIGN.md) & `design.figcraft` (Page 1 `UI Design`, Page 2 `System Flow`, Page 3 `User Flow`, Page 4 `Tech Stack & Deploy`).

---

## 1. Ringkasan & Tujuan

- **Produk:** **Zero AI** (Zero Production), aplikasi web chat AI responsif lintas Desktop (`1920x1080`) dan Mobile (`390x844`) dengan dukungan multi-model Gemini (`Gemini 4 Carbon`, `Argon`, `Neon`, `Hydrogen`, serta `Gemini 3.8 Flash` dan `3.6 Flash`), streaming SSE real-time, pencarian riwayat semantik, dan manajemen thread tersinkronisasi.
- **Masalah & Solusi:** Pengguna membutuhkan satu workspace terpadu yang tenang dan fokus untuk percakapan, penalaran, analisis, dan penulisan kode lintas perangkat tanpa harus berganti aplikasi atau kehilangan konteks riwayat. Zero AI menyatukan pemilihan model dan tingkat penalaran (*thinking level*), streaming respons Markdown/kode berlatensi rendah, serta pencarian riwayat keyword dan semantik berbasis `pgvector`.
- **Target Metrik Sukses:**
  - TTFT (*Time-to-First-Token*) SSE < `1.5 detik` (P95) untuk model default `Gemini 4 Hydrogen`.
  - Alur autentikasi (OAuth/Email) ke workspace selesai <= `3 langkah`, dengan validasi Edge Middleware JWT < `10 ms`.
  - Pencarian riwayat (keyword + semantik) mengembalikan hasil relevan < `500 ms`.
  - `0` horizontal overflow pada rentang viewport `360px` - `1920px` dan skor aksesibilitas Lighthouse >= `90` (WCAG AA).

---

## 2. Target Pengguna & Peran

| Peran | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Guest (Pengunjung)** | Pengguna belum terautentikasi | Akses `/login`, `/signup`, `/forgot-password`, `/reset-password`, serta tampilan read-only thread publik `/share/[shareToken]`. |
| **Free User (MVP Default)** | Pengguna terdaftar paket `Free` (`$0` / `Rp0`) | Akses penuh Chat multi-turn SSE (`Gemini 4 Hydrogen` default, `Gemini 3.8 Flash`, `Gemini 3.6 Flash`) dengan kuota harian `25.000 token/hari` (`150 AI Credits/hari`, reset harian), lampiran file, manajemen riwayat (`Chat and Work`), pencarian keyword & semantik, share thread, feedback & regenerate, `/pricing`, serta profil & sign out. Melihat badge `Upgrade` pada model Pro dan menu `Code`. |
| **Pro User (Upgrade NeoPay)** | Pengguna paket `Pro` (`$7/bulan` / `~Rp105.000`) | Seluruh hak akses `Free User` dengan kuota `1.000 AI Credits/hari` (`~167.000 token/hari`, reset harian), akses seluruh 6 model Gemini (`Carbon`, `Argon`, `Neon`, `Hydrogen`, `3.8 Flash`, `3.6 Flash`), priority SSE streaming, serta dedicated `Code` workspace (aktivasi otomatis setelah pembayaran NeoPay QRIS/VA/Retail berstatus `PAID`). |
| **Pro Max User (Upgrade NeoPay)** | Pengguna paket `Pro Max` (`$20/bulan` / `~Rp300.000`) | Seluruh hak akses `Pro User` dengan kuota `2.500 AI Credits/hari` (`~417.000 token/hari`, reset harian), prioritas antrean tercepat untuk beban kerja berat `Gemini 4 Carbon`, dan akses awal fitur/model Gemini terbaru (aktivasi otomatis setelah pembayaran NeoPay QRIS/VA/Retail berstatus `PAID`). |

---

## 3. Ruang Lingkup (Scope)

- **In-Scope (MVP / P0):** Seluruh fitur yang tercantum pada `System Flow`, `User Flow`, `Tech Stack & Deploy`, dan 10 screen `UI Design`:
  - Autentikasi lengkap: Login & Sign Up (Email/Password, Google OAuth, GitHub OAuth), `Keep me signed in` (*Remember Me*), auto-login sesi aktif, silent JWT refresh, serta `Forgot password?`.
  - Chat Home (Empty State) di Desktop dan Mobile.
  - Multi-Model Gemini Picker (Desktop Dropdown & Mobile Bottom Sheet): menampilkan 6 model Gemini; 3 model Free (`Gemini 4 Hydrogen`, `3.8 Flash`, `3.6 Flash`) aktif, sedangkan 3 model Pro (`Gemini 4 Carbon`, `Argon`, `Neon`) dan menu `Code` berstatus `Upgrade` tanpa payment gateway.
  - Multi-Turn Chat & SSE Streaming real-time (`POST /api/chat/stream`), rendering Markdown + Shiki code block + tombol `Copy`, tombol `Stop` (`AbortSignal`), persistensi partial response saat koneksi terputus, dan auto-retry / 1-click fallback ke `Gemini 3.8 Flash` saat error `429` / `503`.
  - Kontrol Aksi Respons AI (`Copy`, `Thumbs Up`, `Thumbs Down`, `Regenerate`) dan lampiran file di composer (`Attach File` via Vercel Blob).
  - Navigasi Sidebar Desktop (`231px`) & Mobile Slide-over Drawer (`308px`): `New Chat` (`Ctrl+Shift+O`), `Search` (`Ctrl+Shift+K`), `Code` (badge `Upgrade`), `Customize` (`MCP` & `Skills`), `Workspace` (badge `App`, khusus aplikasi Desktop & Mobile), daftar `Chat and Work` (auto-title, optimistic cache, filter, rename, pin, delete), serta `Account Footer` (`AI Credits Card` + tombol `Upgrade Plan` -> `/pricing`, profil, preferensi, `Sign Out`).
  - Halaman `/customize` untuk menghubungkan server MCP dan mengaktifkan/menonaktifkan *AI Skills* (`SKILL.md`).
  - Halaman `/pricing` yang menampilkan 3 paket (`Free` `$0` / `Rp0` / `150` kredit, `Pro` `$7` / `~Rp105.000` / `1.000` kredit, `Pro Max` `$20` / `~Rp300.000` / `2.500` kredit) lengkap dengan daftar kelebihan dan kekurangan di bawah harga, serta checkout gateway **NeoPay (SanPay)** di `/pricing/checkout` (`create_invoice`, `check_status`, Webhook callback).
  - Pencarian riwayat keyword & semantik (`pgvector` HNSW 768 dimensi), Share Thread read-only (`/share/[shareToken]`), Rate Limiting berbasis DB Akun (Postgres), dan telemetri model (TTFT, P95 latency, token throughput, error rate).
- **Pasca-MVP (P1 / P2):**
  - `P1`: Dedicated `Code` Workspace interaktif untuk pengguna `Pro` & `Pro Max`, serta fitur `Workspace` (AI beroperasi langsung pada folder proyek lokal, tersedia eksklusif di aplikasi Desktop & Mobile App).
  - `P2`: Ekspor percakapan (Markdown/PDF), preset system prompt kustom, serta dashboard Admin monitoring kuota & audit log.
- **Out-of-Scope (Ditunda di Fase MVP):**
  - Auto-recurring debit kartu kredit internasional (pembayaran dilakukan per periode 30 hari via invoice NeoPay `qris`/`va`/`retail`).
  - Sandbox eksekusi kode server-side penuh dan kolaborasi real-time multi-user dalam satu thread.
  - Aplikasi native iOS/Android terpisah (MVP adalah responsive web) serta integrasi provider LLM non-Gemini.

---

## 4. Sitemap, Screen Referensi & Alur Utama

### 4.1 Sitemap & Pemetaan Screen (`UI Design`)

| Rute | Tujuan Halaman | Referensi Screen (`design.figcraft` / `DESIGN.md`) |
| :--- | :--- | :--- |
| `/login` | Masuk via Google/GitHub OAuth atau Email + Password, `Keep me signed in`, tautan `Forgot password?` & `Sign up` | `Desktop - Login (1920x1080)`, `Mobile - Login (390x844)` |
| `/signup` | Pendaftaran akun baru (Full name, Email, Password min 8 karakter, Confirm password, persetujuan Terms & Privacy) atau OAuth | `Desktop - Sign Up (1920x1080)`, `Mobile - Sign Up (390x844)` |
| `/forgot-password`, `/reset-password` | Permintaan email pemulihan kata sandi dan formulir reset password baru (pola kartu Auth dari `DESIGN.md`) | Mengikuti sistem kartu Auth `DESIGN.md` |
| `/` | Chat Home (Empty State) dengan greeting editorial, composer `Ask anything...`, dan Model Picker | `Desktop - Chat (1920x1080)`, `Mobile - Chat (390x844)`, `Mobile - Chat Model Sheet (390x844)`, `Mobile - Chat Sidebar (390x844)` |
| `/chat/[threadId]` | Percakapan multi-turn live streaming, header judul thread + active model pill + `Share`, code block, aksi respons, bottom composer (`Ask a follow-up...`), dan state kuota habis (`0 / 150`) | `Desktop - Chat Conversation (1920x1080)`, `Mobile - Chat Conversation (390x844)`, `Desktop - Chat (Credits Exhausted)`, `Mobile - Chat (Credits Exhausted)` |
| `/search` (atau Modal `Ctrl+Shift+K`) | Pencarian riwayat percakapan gabungan keyword & semantik untuk melompat ke thread atau pesan spesifik | Dipicu dari Sidebar / Mobile Drawer item `Search` |
| `/code` | MVP: halaman informasi gating `Upgrade` Pro; P1: dedicated coding workspace untuk pengguna Pro | Dipicu dari Sidebar / Mobile Drawer item `Code` (`Upgrade`) |
| `/customize` | Pengelolaan koneksi MCP server, toggle *AI Skills* (`SKILL.md`), dan konfigurasi JSON AI | `Desktop - Customize (MCP & Skills, 1920x1080)` |
| `/workspace` | Workspace folder proyek lokal agar AI dapat membaca/mengedit file proyek (eksklusif aplikasi Desktop & Mobile; di Web menampilkan info unduh app) | `Desktop - Workspace (Project Folder, 1920x1080)` |
| `/pricing` | Perbandingan 3 paket (`Free` `$0`, `Pro` `$7`, `Pro Max` `$20`) beserta kuota kredit AI harian serta daftar kelebihan & kekurangan di bawah harga | `Desktop - Pricing (1920x1080)`, `Mobile - Pricing (390x1446)` |
| `/pricing/checkout` | Halaman pembayaran self-hosted NeoPay dengan input wajib `Nama Lengkap`, pilihan metode `QRIS` & `Virtual Account`, harga baca langsung dari DB (`subscription_plans`), tampilan `payment_code`, `mitra_reference` & `sanpay_reference`, serta polling `check_status` | `Desktop - Checkout (NeoPay VA, 1920x1080)`, `Desktop - Checkout (NeoPay QRIS, 1920x1080)`, `Mobile - Checkout (NeoPay, 390x1131)` |
| `/share/[shareToken]` | Tampilan percakapan publik read-only yang dibagikan melalui tombol `Share` | Dipicu dari tautan `Share` pada header percakapan |
| `/settings` (atau Modal Account Footer) | Informasi profil (`Initials`, `Name`, `Plan`), preferensi model default, dan tombol `Sign Out` | Dipicu dari `Account Footer` Sidebar / Mobile Drawer |

### 4.2 Alur Pengguna Utama (`User Flow`)

1. **Stage 01 - Onboarding & Autentikasi:**
   `Buka Zero AI -> Edge Middleware cek JWT / Remember Me -> [Aktif] Auto-Login ke / | [Guest] Tampil /login (bisa switch ke /signup atau /forgot-password) -> Submit Email/Password atau OAuth Google/GitHub -> Auth Service verifikasi -> [Valid] Terbitkan Access + Refresh cookie & masuk / dengan model default Gemini 4 Hydrogen | [Invalid] Tampilkan error inline spesifik kolom atau banner retry OAuth`.
2. **Stage 02 - Core Chat & Pemilihan Model:**
   `Di Chat Home (/) -> [Opsional] Buka Model Picker (Desktop Dropdown / Mobile Bottom Sheet) untuk pilih model -> Ketik prompt + opsional lampirkan file -> Klik Send -> POST /api/chat/stream -> Render User Turn + AI Turn streaming Markdown/kode -> Gunakan kontrol (Stop via AbortSignal, Copy, Thumbs Up/Down, Regenerate) -> Lanjut follow-up atau ganti model mid-chat -> Thread otomatis diberi judul & tersimpan di Sidebar Chat History`.
3. **Stage 03 - Navigasi Workspace, Riwayat & Akun:**
   `Buka Sidebar (Desktop fixed 231px / Mobile drawer 308px) -> Pilih New Chat (Ctrl+Shift+O / ikon +) untuk reset thread tanpa mengubah model aktif | Pilih Search (Ctrl+Shift+K) untuk pencarian keyword/semantik & lompat ke pesan | Pilih item Chat and Work untuk buka ulang, filter, rename, pin, atau hapus thread | Buka Account Footer untuk lihat profil/preferensi atau Sign Out (cabut sesi DB Akun -> redirect /login)`.

---

## 5. Spesifikasi Fitur

| ID | Fitur | Prioritas | Deskripsi Singkat | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `F-01` | Autentikasi & Manajemen Sesi | `P0` | Login & Sign Up via Email/Password dan Google/GitHub OAuth, `Keep me signed in`, auto-login, dan silent JWT refresh. | 1. Pengguna dapat mendaftar (Full name, Email, Password >= 8 karakter, konfirmasi cocok, centang Terms & Privacy) dan masuk via Email/Password atau OAuth Google (dengan logo resmi Google) & GitHub.<br>2. Kesalahan validasi tampil inline di bawah kolom terkait (warna `#F43F5E`); kegagalan OAuth menampilkan banner retry.<br>3. `Keep me signed in` memperpanjang masa berlaku refresh session di DB Akun; sesi aktif langsung diarahkan ke `/` (auto-login).<br>4. Token kadaluarsa (`401`) di-refresh otomatis via HttpOnly refresh cookie sebelum mengulang request. |
| `F-02` | Pemulihan Kata Sandi (`Forgot Password`) | `P0` | Alur lupa kata sandi melalui `/forgot-password` dan `/reset-password`. | 1. Pengajuan email terdaftar menghasilkan token reset sekali pakai berbatas waktu di `password_reset_tokens` (`token_hash`) dan mengirim tautan via email.<br>2. Tautan valid memungkinkan pembaruan password (>= 8 karakter), menandai `used_at`, dan mencabut sesi lama; token kadaluarsa/terpakai ditolak dengan pesan jelas. |
| `F-03` | Chat Home (Empty State) | `P0` | Tampilan awal `/` untuk memulai percakapan baru secara cepat di Desktop dan Mobile. | 1. Menampilkan logo merek, greeting editorial (`What would you like to do right now?`), dan composer `Ask anything...` di Desktop maupun Mobile.<br>2. Tombol Send non-aktif saat input kosong dan tidak ada lampiran. |
| `F-04` | Multi-Model Gemini Picker & Gating Tier | `P0` | Pemilihan 6 model Gemini dengan indikator thinking level (`Low`/`Medium`/`High`), badge, serta tampilan berbeda untuk `Free` vs `Pro`/`Pro Max`. | 1. Desktop Dropdown & Mobile Bottom Sheet menampilkan 6 model: `Gemini 4 Carbon` (`High`, badge `Flagship`), `Gemini 4 Argon` (`High`), `Gemini 4 Neon` (`Medium`), `Gemini 4 Hydrogen` (`Medium`, badge `Best Use`, default Free), `Gemini 3.8 Flash` (`Low`), `Gemini 3.6 Flash` (`Low`).<br>2. Pada paket `Free`: 3 model Pro (`Carbon`, `Argon`, `Neon`) tampil muted dengan pill gembok `Pro` + banner bawah `Unlock Carbon, Argon & Neon -> Upgrade` menuju `/pricing`, sementara 3 model Free aktif.<br>3. Pada paket `Pro` & `Pro Max`: seluruh 6 model tampil terbuka tanpa ikon gembok (`Pro · All 6 Unlocked`), kuota kredit harian diperbarui (`1,000` / `2,500`), dan badge `Upgrade` pada menu `Code` dihilangkan.<br>4. Model aktif tersimpan ke `users.preferred_model` dan `threads.active_model`, serta dapat diganti mid-chat tanpa menghapus riwayat konteks thread. |
| `F-05` | Multi-Turn Chat & Real-Time SSE Streaming | `P0` | Orkestrasi percakapan multi-turn dengan streaming token SSE, rendering Markdown/kode berwarna, pembatalan, dan fallback resilience. | 1. `POST /api/chat/stream` memvalidasi kuota/tier, memuat riwayat thread, dan mengalirkan event SSE terstruktur (`meta`, `chunk`, `tool_status`, `done`).<br>2. Respons AI dirender langsung tanpa AI author row secara progresif dengan kursor stream (`#3E98D7`), Markdown rapi, serta blok kode Shiki berwarna (sesuai palet syntax highlighting `DESIGN.md`) dengan nama file/bahasa dan tombol `Copy`.<br>3. Tombol `Stop` memicu `AbortSignal` hingga upstream Gemini API untuk menghentikan generasi token.<br>4. Kegagalan jaringan mid-stream menyimpan partial response agar dapat dilanjutkan/diulang; error upstream `429`/`503` melakukan backoff dan menawarkan 1-click fallback ke `Gemini 3.8 Flash`. |
| `F-06` | Kontrol Aksi Respons AI | `P0` | Aksi per pesan asisten: `Copy`, `Thumbs Up`, `Thumbs Down`, dan `Regenerate`. | 1. Klik `Copy` menyalin isi respons Markdown ke clipboard dengan konfirmasi visual singkat.<br>2. Klik `Thumbs Up` / `Thumbs Down` menyimpan `feedback` ke tabel `messages` (`PATCH /api/messages/[id]/feedback`) secara toggle.<br>3. Klik `Regenerate` mengirim ulang konteks hingga turn sebelumnya menggunakan model aktif dan mengganti/menghasilkan respons baru. |
| `F-07` | Lampiran File di Composer (`Attach File`) | `P0` | Tombol `+` pada toolbar composer untuk melampirkan file ke dalam prompt. | 1. Pengguna dapat memilih file (gambar/dokumen teks/kode yang diizinkan), melihat validasi tipe MIME & batas ukuran sebelum unggah.<br>2. File diunggah ke Vercel Blob (`POST /api/uploads`), ditampilkan sebagai chip preview yang dapat dihapus sebelum kirim, dan metadata tersimpan pada `messages.attachments`. |
| `F-08` | Sidebar, Mobile Drawer & Manajemen Riwayat | `P0` | Navigasi persisten Desktop (`231px`) dan Mobile Drawer (`308px`) beserta pengelolaan daftar `Chat and Work`. | 1. Menyediakan menu `New Chat` (`Ctrl+Shift+O`, plus tombol `+` di Mobile top bar), `Search` (`Ctrl+Shift+K`), `Code` (badge `Upgrade`), `Customize` (badge `MCP`), `Workspace` (badge `App`), daftar `Chat and Work`, dan `Account Footer`.<br>2. Turn pertama otomatis menghasilkan judul thread di `threads.title` dan memperbarui sidebar dengan optimistic UI cache.<br>3. Pengguna dapat filter, rename, pin (`is_pinned`), dan menghapus thread via `/api/threads` dengan verifikasi kepemilikan. |
| `F-09` | Pencarian Riwayat Keyword & Semantik | `P0` | Pencarian cepat lintas judul dan isi pesan menggunakan Postgres full-text dan `pgvector`. | 1. Pintasan `Ctrl+Shift+K` atau menu `Search` membuka antarmuka pencarian yang memanggil `GET /api/search?q=...`.<br>2. Backend memproses query dengan kombinasi pencocokan keyword dan similarity search `pgvector` HNSW (768 dimensi) pada pesan milik pengguna.<br>3. Hasil menampilkan cuplikan konteks dan klik hasil langsung menavigasi ke `/chat/[threadId]` terkait. |
| `F-10` | Berbagi Percakapan Read-Only (`Share`) | `P0` | Tombol `Share` pada header percakapan untuk membagikan thread melalui tautan publik read-only. | 1. Klik `Share` memanggil `POST /api/threads/[id]/share` untuk menghasilkan `share_token` unik dan menyalin URL `/share/[shareToken]`.<br>2. Pengunjung publik dapat membaca thread secara read-only tanpa akses menulis atau melihat thread lain; pemilik dapat mencabut share link via `DELETE /api/threads/[id]/share`. |
| `F-11` | Account Footer, AI Credits, Pricing & Sign Out | `P0` | Menu akun pada footer sidebar/drawer untuk profil, indikator kuota `AI Credits`, tombol `Upgrade Plan` menuju `/pricing`, preferensi, dan keluar sesi. | 1. Menampilkan avatar/inisial, nama pengguna, label paket (`Free` / `Pro` / `Pro Max`), dan kartu `AI Credits` (`150 / 150`, progress bar, `Resets daily`, tombol `Upgrade Plan` -> `/pricing`) pada Account Footer Sidebar & Mobile Drawer.<br>2. Halaman `/pricing` menampilkan 3 kartu paket (`Free` `$0` / `Rp0` / `150` kredit harian sebagai paket aktif, `Pro` `$7` / `~Rp105.000` / `1.000` kredit harian, `Pro Max` `$20` / `~Rp300.000` / `2.500` kredit harian dengan kurs Rp15.000/USD) lengkap dengan bagian Kelebihan (`ADVANTAGES`) dan Kekurangan (`LIMITATIONS`) di bawah harga masing-masing paket.<br>3. Pengguna dapat memperbarui preferensi (`PATCH /api/user/preferences`), termasuk model default.<br>4. Klik `Sign Out` menandai `revoked_at` pada `sessions` di DB Akun, menghapus cookie sesi, dan mengarahkan kembali ke `/login`. |
| `F-12` | Keamanan API, Kuota Harian, Rate Limiting & Telemetri | `P0` | Proteksi edge, kuota token harian per tier (`150` / `1.000` / `2.500` AI Credits), state UI kuota habis, pembatasan laju request, dan telemetri model. | 1. Edge Middleware memvalidasi JWT & proteksi CSRF; seluruh endpoint data menegakkan pengecekan kepemilikan baris (`user_id = session.user.id`).<br>2. Kuota harian dihitung per tier (`Free`: `25.000` token = `150` kredit; `Pro`: `~167.000` token = `1.000` kredit; `Pro Max`: `~417.000` token = `2.500` kredit), dipotong per turn (`daily_tokens_used`), ditampilkan via `floor((daily_token_limit - daily_tokens_used) / daily_token_limit * daily_credit_limit)`, dan di-reset otomatis setiap hari (`quota_reset_at`).<br>3. Saat kredit habis (`0 / 150`), backend menolak stream (`429`) dan UI menampilkan state warning amber (`#F59E0B`) pada `AI Credits Card` (dan subjudul header Mobile), banner limit berisi countdown waktu reset + tombol CTA `Upgrade Plan ->` menuju `/pricing`, serta menonaktifkan `Chat Input` dan tombol `Send` (`opacity: 0.45`).<br>4. Sliding-window rate limit berbasis tabel `rate_limits` di DB Akun (Postgres) per IP/user, serta pencatatan TTFT, P95 latency, jumlah token, dan error rate per model. |
| `F-13` | Payment Gateway NeoPay (SanPay) & Upgrade Paket `Pro` / `Pro Max` | `P0` | Pembayaran self-hosted upgrade paket `Pro` dan `Pro Max` menggunakan NeoPay API (`create_invoice`, `check_status`, Webhook) dengan harga terverifikasi dari database, biaya admin tetap (`QRIS: Rp0`, `VA: Rp1.500`), batas waktu 25 menit, serta proteksi anti request ganda. | 1. CTA upgrade di `/pricing` membuka `/pricing/checkout` yang membaca harga paket (`price_idr`, `price_usd`, `credits`) langsung dari tabel `subscription_plans` di DB Akun (mencegah manipulasi harga dari sisi klien) dan memulihkan invoice `UNPAID` yang masih aktif.<br>2. Pengguna wajib mengisi `Nama Lengkap` dan memilih metode pembayaran `QRIS` (`qris`/`QRIS`, biaya admin tetap `Rp0`) atau `Virtual Account` (`va`/`BCA` atau `MANDIRI`, biaya admin tetap `Rp1.500`).<br>3. `POST /api/payments/neopay/create-invoice` menolak field harga dari klien (`.strict()`), mencegah request ganda melalui in-flight deduplication + reuse invoice `UNPAID` bermetode sama + rate limiting + lock klik sinkron di UI, serta menetapkan batas kedaluwarsa `25 menit` (`expires_at`) sebelum memanggil `POST https://neopay.id/openapi.php?action=create_invoice`.<br>4. UI menampilkan countdown batas waktu `25 menit`, kode VA / QRIS (`payment_code`), rincian subtotal + biaya admin + `total_amount`, `sanpay_reference`, `mitra_reference`, badge `UNPAID`/`EXPIRED`, serta tombol `Check Payment Status` (`GET /api/payments/neopay/status?reference={mitra_reference}`) dengan cooldown & rate limit.<br>5. Webhook `POST /api/payments/neopay/webhook` memvalidasi ulang status via `GET https://neopay.id/openapi.php?action=check_status&reference={mitra_reference}` secara idempoten (server-to-server), memperbarui `payment_invoices.status = 'PAID'`, `users.plan` (`pro`/`pro_max`), `users.plan_expires_at` (`+30 hari`), dan kuota kredit harian (`1.000`/`2.500`), lalu merespons `HTTP 200 OK`. |
| `F-14` | Dedicated `Code` Workspace | `P1` | Ruang kerja khusus coding (refactor, debug, multi-file snippet) dari menu `Code`. | 1. Hanya dapat diakses oleh pengguna `plan = 'pro'`; pengguna `Free` diarahkan ke alur upgrade.<br>2. Menyediakan panel thread & pratinjau/diff kode terstruktur yang terintegrasi dengan riwayat `threads.mode = 'code'`. |
| `F-15` | Ekspor Thread & Preset System Prompt | `P2` | Ekspor percakapan ke Markdown/PDF dan penyimpanan preset instruksi kustom. | 1. Pengguna dapat mengunduh thread aktif sebagai `.md` atau `.pdf`.<br>2. Pengguna dapat menyimpan dan memilih preset system prompt pada composer. |
| `F-16` | Dashboard Admin Kuota & Audit Log | `P2` | Panel internal pemantauan penggunaan token, kuota model, dan log audit autentikasi. | 1. Admin terotorisasi dapat memfilter metrik konsumsi token per model dan meninjau event keamanan autentikasi. |
| `F-17` | Customize AI (MCP Servers & Skills) | `P0` | Halaman `/customize` untuk mengelola koneksi MCP server, mengaktifkan *AI Skills* (`SKILL.md`), dan menambah integrasi AI. | 1. Pengguna dapat menyalakan/mematikan MCP server (`Connected`/`Disconnected`) serta mengaktifkan/menonaktifkan skill dari daftar `SKILL.md` per akun.<br>2. Menyediakan tab filter (`MCP Servers`, `Skills`, `JSON Config`) dan tombol `+ Add MCP / Skill` dengan validasi konfigurasi sebelum disimpan.<br>3. MCP & skill aktif otomatis disertakan sebagai tool/context saat memulai percakapan. |
| `F-18` | Workspace Folder Proyek (App Exclusive) | `P1` | Fitur `Workspace` di sidebar untuk menjalankan AI langsung di dalam folder proyek lokal (khusus aplikasi Desktop & Mobile App). | 1. Pada aplikasi Desktop & Mobile App, pengguna dapat memilih folder proyek lokal (`Change Folder`), menelusuri pohon file (`PROJECT FOLDER`), dan mengizinkan AI membaca/mengedit file dengan tombol `Apply Changes` & `View Diff`.<br>2. Di browser Web, rute `/workspace` menampilkan status `App-Only Feature` beserta informasi bahwa akses folder lokal hanya tersedia di aplikasi Desktop & Mobile. |

---

## 6. Arsitektur Sistem, Model Data & Integrasi

### 6.1 Arsitektur 5 Lapisan (`System Flow`)

1. **01 · Client Layer:** Aplikasi web Desktop & Mobile (Auth UI, Chat Workspace & Composer, Model Picker Dropdown/Sheet, Sidebar & History Drawer, Live Markdown + Shiki streaming, Stop/Regenerate controls).
2. **02 · Edge & API Gateway:** Auth Middleware & WAF (TLS, CORS, JWT verification < `10 ms`, rate limit), Chat & SSE Stream API (`POST /api/chat/stream`), serta Workspace REST API (`/api/threads`, `/api/search`, `/api/user/preferences`).
3. **03 · Core Services:** Auth & Session Service (hash verify, OAuth2 callback, token issuer), Conversation Engine (memuat konteks thread, system prompt/mode, persistensi turn), dan Thread & Search Service (auto-title, full-text & semantic search, async persistence queue).
4. **04 · AI Router & Integrations:** Social Identity Providers (Google OAuth 2.0/OIDC, GitHub OAuth), Gemini Model Router (routing 6 model, auto-fallback/retry `429`, telemetri token/latensi), Embedding & Code Parser (`pgvector` indexing & ekstraksi kode), dan NeoPay Payment Client (`https://neopay.id/openapi.php`).
5. **05 · Data & External AI:** Neon Serverless Postgres (2 database terpisah: DB Akun & DB Chat + `pgvector`), Vercel Blob (avatar & lampiran), Resend (email reset password), Google Gemini Inference API, dan NeoPay (SanPay) Payment Gateway.

### 6.2 Skema Database (2 Database Neon Serverless Postgres + Drizzle ORM)

Arsitektur data dipisah menjadi **DB Akun (`AUTH_DATABASE_URL`)** dan **DB Chat (`CHAT_DATABASE_URL`)**; referensi `threads.user_id` ke `users.id` merupakan relasi logis yang divalidasi pada layer aplikasi.

#### A. DB Akun (`AUTH_DATABASE_URL`)

| Tabel | Field Kunci | Relasi & Indeks |
| :--- | :--- | :--- |
| `users` | `id` (uuid PK), `email` (unique), `name`, `avatar_url`, `password_hash` (nullable), `provider` (`google\|github\|email`), `preferred_model` (default `gemini-4-hydrogen`), `plan` (`free\|pro\|pro_max`, default `free`), `plan_expires_at` (timestamptz nullable), `daily_tokens_used` (integer, default `0`; batas `25000` / `~167000` / `~417000`), `quota_reset_at` (timestamptz), `created_at`, `updated_at` | Induk `1:N` ke `oauth_accounts`, `sessions`, `password_reset_tokens`, dan `payment_invoices` |
| `oauth_accounts` | `id` (uuid PK), `user_id` (FK -> `users.id`), `provider`, `provider_account_id`, `access_token`, `refresh_token`, `expires_at` | Unique `(provider, provider_account_id)` |
| `sessions` | `id` (uuid PK), `user_id` (FK -> `users.id`), `session_token` (unique), `remember_me` (boolean), `expires_at` (timestamptz), `ip_hash`, `revoked_at` (timestamptz) | Index pada `user_id` dan `session_token` |
| `password_reset_tokens` | `id` (uuid PK), `user_id` (FK -> `users.id`), `token_hash` (unique), `expires_at`, `used_at` | Token sekali pakai berbatas waktu |
| `subscription_plans` | `id` (`free\|pro\|pro_max` PK), `name`, `price_usd` (integer), `price_idr` (integer), `credits` (integer), `daily_tokens` (integer), `tagline`, `is_active` (boolean), `updated_at` | Sumber otoritatif harga paket di DB untuk mencegah eksploitasi harga |
| `payment_invoices` | `id` (uuid PK), `user_id` (FK -> `users.id`), `customer_name` (text), `mitra_reference` (text unique), `sanpay_reference` (text unique nullable), `target_plan` (`pro\|pro_max`), `type` (`qris\|va`), `method` (text), `amount` (integer IDR), `total_amount` (integer IDR), `payment_code` (text), `status` (`UNPAID\|PAID\|EXPIRED`), `paid_at` (timestamptz nullable), `expires_at` (timestamptz nullable, default `+25 menit`), `created_at` (timestamptz) | Index pada `(user_id, created_at DESC)` dan `mitra_reference` |
| `rate_limits` | `key` (text PK, contoh `ip:<hash>` / `user:<id>`), `count` (integer), `window_start` (timestamptz) | Sliding-window rate limiter berbasis Postgres |

#### B. DB Chat (`CHAT_DATABASE_URL` + `pgvector`)

| Tabel | Field Kunci | Relasi & Indeks |
| :--- | :--- | :--- |
| `threads` | `id` (uuid PK), `user_id` (uuid, referensi logis ke DB Akun `users.id`), `title`, `active_model`, `mode` (`chat\|search\|code`), `is_pinned` (boolean), `share_token` (unique nullable), `updated_at` (timestamptz) | Index pada `(user_id, updated_at DESC)` |
| `messages` | `id` (uuid PK), `thread_id` (FK -> `threads.id`), `role` (`user\|assistant\|system`), `content` (markdown), `model_used`, `thinking_level`, `token_count` (integer), `feedback` (`up\|down\|null`), `attachments` (jsonb), `embedding` (`vector(768)`), `created_at` | Relasi `threads 1:N messages`; index `HNSW` pada `embedding` untuk semantic search |

### 6.3 Kontrak Endpoint & Integrasi Eksternal

- **Auth:** `/api/auth/[...nextauth]` (OAuth Google/GitHub & Credentials), `POST /api/auth/signup`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/signout`.
- **Chat Streaming:** `POST /api/chat/stream` (Node.js Fluid Compute, `maxDuration = 60s`, unbuffered SSE events: `meta`, `chunk`, `tool_status`, `done`, error/fallback).
- **Workspace & Search:** `GET/POST /api/threads`, `GET/PATCH/DELETE /api/threads/[id]`, `POST/DELETE /api/threads/[id]/share`, `PATCH /api/messages/[id]/feedback`, `GET /api/search?q=...`, `PATCH /api/user/preferences`, `POST /api/uploads`.
- **Billing & Payment (NeoPay / SanPay):** `POST /api/payments/neopay/create-invoice` (`action=create_invoice`), `GET /api/payments/neopay/status?reference={mitra_reference}` (`action=check_status`), dan `POST /api/payments/neopay/webhook` (menerima JSON `status: "PAID"`, melakukan verifikasi server-to-server `action=check_status`, lalu merespons `200 OK`).
- **Integrasi Eksternal:** Google Gemini API (`@google/genai`), Auth.js v5 (Google & GitHub OAuth 2.0), Neon Serverless Postgres (2 database terpisah: DB Akun & DB Chat + `pgvector`), Vercel Blob, Resend (email transaksional untuk reset password), dan NeoPay (SanPay) OpenAPI (`https://neopay.id/openapi.php`).

---

## 7. Kebutuhan Non-Fungsional, Tech Stack & Deployment

### 7.1 Tech Stack

- **Frontend & UI:** Next.js 15 (App Router, RSC + Client Islands), React 19, TypeScript 5, Tailwind CSS (Dark Theme sesuai token `DESIGN.md`), `shadcn/ui`, Lucide Icons, Motion (`prefers-reduced-motion` aware), React Markdown + Shiki.
- **Backend & AI:** Next.js Route Handlers (Node Fluid Compute & Edge Middleware), Vercel AI SDK (`streamText` & `AbortSignal`), Zod, Server Actions, `@google/genai`, Auth.js v5, Resend.
- **Database & Storage:** Neon Serverless Postgres (2 DB terpisah: DB Akun & DB Chat), Drizzle ORM + `drizzle-kit`, ekstensi `pgvector`, Vercel Blob.

### 7.2 Pipeline Deployment & CI/CD (Vercel + Neon)

1. **Source (`GitHub Push / PR`):** Memicu webhook Vercel serta pemeriksaan lint dan diff skema.
2. **Build & CI (`Vercel Build`):** Menjalankan `next build`, TypeScript strict check, dan `drizzle-kit migrate` terhadap `AUTH_DATABASE_URL` (DB Akun) dan `CHAT_DATABASE_URL` (DB Chat).
3. **Preview Environment:** Setiap PR otomatis membuat Preview URL (`*.vercel.app`) dan Neon ephemeral DB branch terisolasi (dibersihkan otomatis saat PR ditutup/merge).
4. **Production & Observability:** Atomic zero-downtime deploy ke Vercel Global Edge (middleware/static) dan Fluid Compute (SSE streaming), dipantau melalui Vercel Analytics, Speed Insights, dan Logs dengan dukungan 1-click Instant Rollback.

### 7.3 Daftar Variabel Lingkungan (`.env.local` / Vercel Project Env)

Hanya 12 variabel berikut yang digunakan pada proyek ini:

- **Database (2 URL):** `AUTH_DATABASE_URL` (connection string DB Akun), `CHAT_DATABASE_URL` (connection string DB Chat + `pgvector`).
- **Blob Storage:** `BLOB_READ_WRITE_TOKEN` (Vercel Blob token untuk avatar & lampiran).
- **Gemini API & Default Model:** `GEMINI_API_KEY`, `DEFAULT_AI_MODEL` (contoh: `gemini-4-hydrogen`).
- **Auth & OAuth 2.0:** `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`.
- **Email (Resend):** `RESEND_API_KEY` (pengiriman email pemulihan kata sandi).
- **Payment Gateway (NeoPay / SanPay):** `NEOPAY_API_KEY` (header `X-API-KEY` dari menu Developer API Dashboard Mitra NeoPay).

> **Catatan Konfigurasi Kode:** Base URL NeoPay (`https://neopay.id/openapi.php`), model fallback (`gemini-3.8-flash`), batas token output (`8192`), dimensi `pgvector` (`768`), serta deteksi host URL (`trustHost: true` pada Auth.js v5) ditetapkan langsung sebagai konstanta konfigurasi aplikasi di kode sumber tanpa variabel `.env` tambahan.

### 7.4 Standar Kualitas, Keamanan & Aksesibilitas

- **Responsivitas & Layout:** Mobile-first `360px - 1920px` (acuan `390x844` dan `1920x1080`), target sentuh mobile >= `44x44px`, `0` horizontal overflow.
- **Aksesibilitas (WCAG AA) & Anti-AI-Slop:** Seluruh kontras warna, tipografi editorial/sans, HTML semantik (`<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>`), `aria-live="polite"` pada stream AI, `prefers-reduced-motion`, dan aturan bebas em dash (`U+2014`) wajib mengikuti `DESIGN.md`.
- **Keamanan & Privasi:** Enkripsi transit TLS 1.3 dan at-rest AES-256, cookie sesi `HttpOnly` + `Secure` + proteksi CSRF, sanitasi markdown/HTML output LLM, serta isolasi kepemilikan data per pengguna di setiap query.
