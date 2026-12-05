# ROADMAP - Zero AI

Peta jalan implementasi bertahap untuk **Zero AI**, mengacu penuh pada spesifikasi di [PRD.md](./PRD.md) dan sistem desain di [DESIGN.md](./DESIGN.md).

---

## Fase 1 - Setup & Fondasi

- [x] Inisialisasi proyek Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS, dan `shadcn/ui`.
- [x] Konfigurasi seluruh design token warna (60-30-10), tipografi (Times New Roman / Georgia / Inter / JetBrains Mono), spacing, radius, dan elevasi dari [DESIGN.md](./DESIGN.md).
- [x] Setup 2 database Neon Serverless Postgres (`AUTH_DATABASE_URL` untuk DB Akun & `CHAT_DATABASE_URL` untuk DB Chat dengan ekstensi `pgvector` 768 dimensi + index HNSW) dan Drizzle ORM (`drizzle.auth.config.ts` & `drizzle.chat.config.ts`).
- [x] Implementasikan skema & migrasi awal pada DB Akun (`users`, `oauth_accounts`, `sessions`, `password_reset_tokens`, `payment_invoices`, `rate_limits`) dan DB Chat (`threads`, `messages`) sesuai [PRD.md](./PRD.md).
- [x] Setup Vercel Blob (`BLOB_READ_WRITE_TOKEN`) untuk upload lampiran/avatar, Resend (`RESEND_API_KEY`) untuk email pemulihan kata sandi, dan NeoPay (`NEOPAY_API_KEY`) untuk checkout `Pro` / `Pro Max`.
- [x] Konfigurasi Auth.js v5 (Google OAuth, GitHub OAuth, Credentials) dan Edge Middleware JWT guard.
- [x] Bangun layout shell responsif: Desktop Split Auth, Desktop Fixed Sidebar (`231px`), dan Mobile Chrome + Slide-over Drawer (`308px`).

---

## Fase 2 - Fitur Inti (MVP / P0)

Detail *acceptance criteria* setiap item merujuk ke [PRD.md Bagian 5](./PRD.md#5-spesifikasi-fitur):

- [x] **`F-01` Autentikasi & Manajemen Sesi:** Halaman `/login` & `/signup` (Desktop & Mobile), validasi inline, `Keep me signed in`, auto-login, dan silent JWT refresh (`401`).
- [x] **`F-02` Pemulihan Kata Sandi:** Alur `/forgot-password` dan `/reset-password` dengan token sekali pakai berbatas waktu.
- [x] **`F-03` Chat Home (Empty State):** Empty state `/` dengan greeting editorial dan composer `Ask anything...` di Desktop dan Mobile.
- [x] **`F-04` Multi-Model Gemini Picker & Gating Tier:** Desktop Dropdown & Mobile Bottom Sheet untuk 6 model Gemini (3 model Free aktif; badge `Upgrade` pada `Carbon`, `Argon`, `Neon` dan menu `Code`), serta persistensi & switch model mid-chat.
- [x] **`F-05` Multi-Turn Chat & Real-Time SSE Streaming:** Endpoint `POST /api/chat/stream` (Fluid Compute `maxDuration = 60s`), Markdown + Shiki code block berwarna (palet syntax highlighting `DESIGN.md`) + tombol `Copy`, tombol `Stop` (`AbortSignal`), persistensi partial response, dan backoff/fallback ke `Gemini 3.8 Flash` saat `429`/`503`.
- [x] **`F-06` Kontrol Aksi Respons AI:** Tombol `Copy`, `Thumbs Up`, `Thumbs Down`, dan `Regenerate` pada setiap respons asisten.
- [x] **`F-07` Lampiran File di Composer:** Upload file ke Vercel Blob (`POST /api/uploads`) dengan validasi MIME/ukuran dan chip preview di composer.
- [x] **`F-08` Sidebar, Mobile Drawer & Manajemen Riwayat:** `New Chat` (`Ctrl+Shift+O` & tombol `+`), item `Customize` (`MCP`) & `Workspace` (`App`), `Chat and Work` auto-title, optimistic cache, filter, rename, pin, dan delete via `/api/threads`.
- [x] **`F-17` Customize AI (MCP Servers & Skills):** Halaman `/customize` dengan tab `MCP Servers`, `Skills`, `JSON Config`, toggle status MCP/Skill, dan modal `+ Add MCP / Skill`.
- [x] **`F-09` Pencarian Riwayat Keyword & Semantik:** Pintasan `Ctrl+Shift+K` / `/search` memanggil `GET /api/search?q=...` (full-text + `pgvector` HNSW) dan melompat ke thread/pesan terkait.
- [x] **`F-10` Berbagi Percakapan Read-Only:** Tombol `Share` menghasilkan/menyalin tautan publik `/share/[shareToken]` serta opsi cabut akses.
- [x] **`F-11` Account Footer, AI Credits, Pricing & Sign Out:** Kartu `AI Credits` + tombol `Upgrade Plan` -> `/pricing` (3 paket: `Free` `$0`, `Pro` `$7`, `Pro Max` `$20` + kelebihan & kekurangan), update preferensi (`PATCH /api/user/preferences`), dan `Sign Out` (cabut sesi di DB Akun & hapus cookie -> `/login`).
- [x] **`F-12` Keamanan API, Kuota Harian, Rate Limiting & Telemetri:** Row ownership checks di seluruh endpoint, kuota kredit harian per tier (`150` / `1.000` / `2.500` AI Credits, reset harian), sliding-window rate limiting berbasis DB Akun (`rate_limits`), dan logging metrik TTFT/latensi/token/error rate per model.
- [x] **`F-13` Payment Gateway NeoPay (SanPay) & Upgrade Paket `Pro` / `Pro Max`:** Checkout `/pricing/checkout` via `https://neopay.id/openapi.php?action=create_invoice` (`qris`/`va`/`retail`), polling `action=check_status`, serta endpoint webhook yang memvalidasi status server-to-server sebelum memperbarui `users.plan` (`pro`/`pro_max`), kuota harian (`1.000`/`2.500`), dan akses 6 model Gemini.

---

## Fase 3 - Polish, QA & Deployment

- [ ] Verifikasi kesesuaian visual dan interaksi terhadap seluruh 19 screen referensi di [DESIGN.md](./DESIGN.md) (`1920x1080` Desktop & `390x844`+ Mobile, termasuk `/pricing`, `/pricing/checkout`, `/customize`, `/workspace`, dan state kredit habis).
- [ ] Audit aksesibilitas WCAG AA: kontras teks/tombol, navigasi keyboard, `aria-live="polite"` pada stream AI, `prefers-reduced-motion`, target sentuh mobile >= `44x44px`, dan `0` horizontal overflow.
- [ ] Uji ketahanan (*resilience*): simulasi pembatalan `AbortSignal`, pemutusan jaringan mid-stream, fallback `429`/`503`, token reset kadaluarsa, dan batas rate limit.
- [ ] Konfigurasi SEO dasar (metadata halaman publik `/login`, `/signup`, `/share/[shareToken]`) dan validasi keamanan input/CSP.
- [ ] Hubungkan repository GitHub ke Vercel + integrasi Neon Storage (Preview URL + Neon DB branch per PR) dan lakukan deploy Production.
- [ ] Verifikasi observability pasca-deploy (Vercel Analytics, Speed Insights, Logs) dan uji prosedur 1-click Instant Rollback.

---

## Fase 4 - Pasca-MVP (P1 / P2)

- [ ] **`F-14` (`P1`) Dedicated `Code` Workspace:** Mode kerja coding terstruktur (`threads.mode = 'code'`) khusus pengguna Pro.
- [ ] **`F-18` (`P1`) Workspace Folder Proyek (App Exclusive):** Implementasi pemilihan folder proyek lokal (`Change Folder`), pohon file `PROJECT FOLDER`, eksekusi edit file AI (`Apply Changes` / `View Diff`) di aplikasi Desktop & Mobile, serta notice `App-Only Feature` pada versi Web.
- [ ] **`F-15` (`P2`) Ekspor Thread & Preset System Prompt:** Ekspor percakapan ke Markdown/PDF dan manajemen preset system prompt pengguna.
- [ ] **`F-16` (`P2`) Dashboard Admin Kuota & Audit Log:** Panel pemantauan penggunaan token per model dan log audit keamanan autentikasi.
