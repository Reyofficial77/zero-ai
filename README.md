# Zero AI

Zero AI (Zero Production) adalah workspace chat AI lintas desktop dan mobile dengan dukungan multi-model Gemini (`Gemini 4 Carbon`, `Argon`, `Neon`, `Hydrogen`, serta `Gemini 3.8` & `3.6 Flash`), streaming respons Server-Sent Events (SSE) real-time, rendering kode Shiki, dan pencarian riwayat semantik berbasis `pgvector`.

**Dokumen Rujukan:**
- Spesifikasi Produk (Single Source of Truth): [PRD.md](./PRD.md)
- Sistem Desain & Token Visual: [DESIGN.md](./DESIGN.md)
- Peta Jalan Implementasi: [ROADMAP.md](./ROADMAP.md)
- Desain & Diagram Sumber: [design.figcraft](./design.figcraft)

---

## Fitur Utama (MVP / P0)

Rincian *acceptance criteria* dan aturan bisnis lengkap merujuk ke [PRD.md Bagian 5](./PRD.md#5-spesifikasi-fitur):

- **Autentikasi & Pemulihan Akun (`F-01`, `F-02`):** Login/Sign Up via Email + Password atau OAuth Google & GitHub, `Keep me signed in`, auto-login sesi aktif, dan alur `Forgot Password`.
- **Chat Home & Multi-Model Picker (`F-03`, `F-04`):** Empty state responsif di Desktop & Mobile serta pemilih 6 model Gemini (3 model Free aktif + indikator `Upgrade` pada model Pro & menu `Code`).
- **Multi-Turn SSE Streaming & Aksi Respons (`F-05`, `F-06`, `F-07`):** Streaming token real-time (`POST /api/chat/stream`), Markdown + Shiki code block dengan tombol `Copy`, tombol `Stop` (`AbortSignal`), auto-fallback saat `429`/`503`, `Thumbs Up`/`Down`, `Regenerate`, dan lampiran file via Vercel Blob.
- **Navigasi Sidebar, Customize, Workspace & Share (`F-08`, `F-09`, `F-10`, `F-11`, `F-13`, `F-17`, `F-18`):** Sidebar desktop (`231px`) dan drawer mobile (`308px`), `New Chat` (`Ctrl+Shift+O`), `Search` (`Ctrl+Shift+K`) keyword + semantik `pgvector`, `Customize` (`/customize` untuk MCP servers & Skills), `Workspace` (`/workspace` folder proyek lokal eksklusif aplikasi Desktop/Mobile), manajemen riwayat `Chat and Work`, berbagi thread read-only (`/share/[shareToken]`), kartu `AI Credits` + tombol `Upgrade Plan` -> `/pricing` (Free `$0`, Pro `$7`, Pro Max `$20`) & checkout **NeoPay (SanPay)** di `/pricing/checkout`, serta `Sign Out`.
- **Keamanan, Kuota Harian & Rate Limiting (`F-12`):** Edge Middleware JWT guard, row ownership check per pengguna, kuota kredit AI harian (`150` / `1.000` / `2.500`), sliding-window rate limit berbasis DB Akun (Postgres), dan telemetri model.

---

## Tech Stack & Struktur Folder Awal

- **Frontend & UI:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS, `shadcn/ui`, Lucide Icons, Motion, React Markdown + Shiki.
- **Backend & AI:** Next.js Route Handlers (Node Fluid Compute & Edge Middleware), Vercel AI SDK, `@google/genai`, Auth.js v5, Zod, Resend.
- **Database & Storage:** Neon Serverless Postgres (2 DB terpisah: DB Akun & DB Chat) + Drizzle ORM + `pgvector` (768 dim HNSW), Vercel Blob.
- **Deployment:** Vercel Platform (Preview URL + Neon DB Branching otomatis per PR).

```text
zero-ai/
├── drizzle/
│   ├── auth/                 # Migrasi SQL DB Akun (AUTH_DATABASE_URL)
│   └── chat/                 # Migrasi SQL DB Chat (CHAT_DATABASE_URL)
├── src/
│   ├── app/
│   │   ├── (auth)/           # /login, /signup, /forgot-password, /reset-password
│   │   ├── (workspace)/      # /, /chat/[threadId], /search, /code, /customize, /workspace, /pricing, /pricing/checkout, /settings
│   │   ├── share/[token]/    # Tampilan percakapan publik read-only
│   │   └── api/              # auth, chat/stream, threads, messages, search, uploads, user, payments/neopay
│   ├── components/
│   │   ├── ui/               # Primitif shadcn/ui sesuai token DESIGN.md
│   │   ├── auth/             # Brand Showcase, Login/SignUp Card, OAuth buttons
│   │   ├── chat/             # Greeting, Composer, Model Picker, Message Thread, Code Block
│   │   └── layout/           # Desktop Sidebar (231px) & Mobile Drawer (308px)
│   ├── db/
│   │   ├── auth.ts           # Koneksi & skema DB Akun (users, oauth_accounts, sessions, payment_invoices, rate_limits)
│   │   └── chat.ts           # Koneksi & skema DB Chat (threads, messages + pgvector)
│   └── lib/
│       ├── ai/               # Model registry, Gemini router & fallback handler
│       ├── auth/             # Konfigurasi Auth.js v5 & session helpers
│       └── rate-limit.ts     # Sliding-window rate limiter berbasis DB Akun
├── DESIGN.md
├── PRD.md
├── ROADMAP.md
├── drizzle.auth.config.ts
└── drizzle.chat.config.ts
```

---

## Cara Menjalankan Lokal

### 1. Prasyarat & Instalasi

- Node.js `>= 20.x` dan `npm` (atau `pnpm`)
- Akun/kredensial: 2 database Neon Postgres (DB Akun & DB Chat), Vercel Blob, Google AI Studio (`GEMINI_API_KEY`), Google & GitHub OAuth App, Resend, serta akun mitra NeoPay (SanPay).

```bash
npm install
```

### 2. Konfigurasi `.env.local`

Isi hanya 12 variabel lingkungan berikut di `.env.local` (detail lengkap di [PRD.md Bagian 7.3](./PRD.md#73-daftar-variabel-lingkungan-envlocal--vercel-project-env)):

| Kategori | Variabel Wajib |
| :--- | :--- |
| **Database (2 URL)** | `AUTH_DATABASE_URL`, `CHAT_DATABASE_URL` |
| **Blob Storage** | `BLOB_READ_WRITE_TOKEN` |
| **Gemini API** | `GEMINI_API_KEY` |
| **Default AI Model** | `DEFAULT_AI_MODEL` |
| **Auth & OAuth** | `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` |
| **Email (Resend)** | `RESEND_API_KEY` |
| **Payment Gateway (NeoPay)** | `NEOPAY_API_KEY` |

### 3. Migrasi Database & Menjalankan Server

```bash
# Terapkan skema DB Akun dan DB Chat (+ pgvector) ke Neon Postgres
npx drizzle-kit migrate --config=drizzle.auth.config.ts
npx drizzle-kit migrate --config=drizzle.chat.config.ts

# Jalankan development server
npm run dev

# Verifikasi typecheck, lint, dan production build
npm run lint
npm run build
```

Buka `http://localhost:3000` di browser untuk mengakses Zero AI.

---

## Lisensi

Proyek ini dilisensikan di bawah **MIT License** - Copyright (c) 2026 Zero Production. Lihat berkas [LICENSE](./LICENSE) untuk rincian lengkap.
