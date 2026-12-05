# Zero AI - DESIGN.md

Spesifikasi sistem desain resmi untuk aplikasi web dan mobile **Zero AI** (Zero Production), diturunkan langsung dari **Page 1 (`UI Design`)** pada `design.figcraft`.

---

## 1. Ringkasan Produk & Arah Visual

- **Produk:** Zero AI, workspace chat AI lintas desktop dan mobile dengan dukungan multi-model (Gemini 4 Carbon, Argon, Neon, Hydrogen, serta Gemini 3.8 & 3.6 Flash).
- **Kesan Merek (*Brand Tone*):** Editorial gelap, tenang, fokus pada percakapan dan penalaran, bebas dekorasi berlebih.
- **Gaya Desain:** Minimalis dark charcoal dengan kontras tipografi serif editorial (`Times New Roman` / `Georgia`) dan sans-serif bersih (`Inter`), kartu flat berbatas garis tipis (`1px` hairline), serta satu warna aksen solid (`#3E98D7`).
- **Stack Implementasi:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS, `shadcn/ui`, Lucide Icons, Motion (`prefers-reduced-motion` aware).

---

## 2. Sistem Warna (Proporsi 60-30-10)

### 2.1 Token Warna Utama

| Peran | Token CSS | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| Canvas App (60%) | `--bg-app` | `#1E1E1E` | Latar utama workspace chat & panel form auth |
| Canvas Backdrop | `--bg-dimmed` | `#161616` | Latar belakang teredup saat bottom sheet / mobile drawer terbuka |
| Panel Showcase (30%) | `--surface-panel` | `#242424` | Panel Brand Showcase (Desktop Login / Sign Up) |
| Surface Elevated | `--surface-elevated` | `#262626` | Model Dropdown, Mobile Model Bottom Sheet, Mobile Sidebar Drawer |
| Surface Card / Sidebar | `--surface-card` | `#2B2B2B` | Desktop Sidebar (`231px`), Login/Sign Up Card, Chat Input, Feature Card |
| Surface Control | `--surface-control` | `#343434` | Tombol OAuth (Google, GitHub), kontrol sekunder |
| Border Default | `--border-subtle` | `#353535` | Hairline `1px` untuk sidebar, card, input, dan divider utama |
| Border Elevated | `--border-elevated` | `#3B3B3B` | Garis tepi dropdown, bottom sheet, dan garis pemisah auth |
| Border Control | `--border-control` | `#454545` | Garis tepi tombol sosial & kontrol interaktif |
| Teks Primer | `--text-primary` | `#FFFFFF` | Judul editorial, isi pesan, label CTA utama |
| Teks Sekunder | `--text-secondary` | `#9E9E9E` | Subjudul hero, deskripsi fitur |
| Teks Muted | `--text-muted` | `#8A8A8A` | Subjudul kartu auth, teks footer prompt |
| Teks Placeholder | `--text-placeholder` | `#737373` | Placeholder composer (`Ask anything...`), teks divider (`#6D6D6D`) |
| Aksen Primer (10%) | `--accent-primary` | `#3E98D7` | CTA utama (`Sign In`, `Sign Up`, tombol `Send`), tautan aksi, fokus ring, indikator model aktif |
| Aksen Hover | `--accent-hover` | `#3385BE` | State hover tombol CTA primer |
| Status Sukses | `--status-success` | `#10B981` | Indikator sesi aktif, status stream selesai |
| Status Error | `--status-error` | `#F43F5E` | Error validasi input spesifik kolom & gagal OAuth |
| Status Peringatan | `--status-warning` | `#F59E0B` | Rate limit / peringatan fallback model |

### 2.2 Disiplin Warna
- Warna aksen `#3E98D7` **hanya** digunakan pada tombol CTA utama, tombol kirim pesan, status model/navigasi aktif, *focus ring*, dan tautan penting.
- Dilarang memakai gradien neon ungu-biru, *radial glow*, atau *gradient text*.

### 2.3 Palet Syntax Highlighting (Code Block `#161616`)
- **Keyword / `GET` / `export` / `const`:** `#6CB9ED`
- **String / `POST`:** `#6EE7B7`
- **Identifier / `PATCH` (`CreateTaskSchema`, `z`, `Response`):** `#FCD34D`
- **Delete / Destructive (`DELETE`):** `#FB7185`
- **Method / Route Param (`.object`, `.string`, `:id`):** `#C4B5FD`
- **Number (`1`, `120`, `429`):** `#FDBA74`
- **Path & Property (`title`, `/api/v1/tasks`):** `#E5E5E5`
- **Comment (`// ...`):** `#6E7681`
- **Streaming Cursor (`▌`):** `#3E98D7`

---

## 3. Tipografi

- **Display / Editorial Serif:** `'Times New Roman', Georgia, serif`
- **Composer Placeholder Serif:** `Georgia, 'Times New Roman', serif`
- **UI & Body Sans-Serif:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Code / Monospace:** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`

| Level | Font Family | Ukuran | Berat | Line Height | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hero Title | Times New Roman | `48px` (mobile `32px`) | 400 | `1.15` | Headline Brand Showcase (`Think deeper, build faster.`) |
| Greeting Title | Times New Roman | `34px` (mobile `26px`) | 400 | `1.2` | Empty State Chat (`What would you like to do right now?`) |
| Card Title | Times New Roman | `30px` (mobile `24px`) | 400 | `1.2` | Judul kartu Auth (`Welcome back`, `Create account`) |
| Composer Input | Georgia | `24px` (mobile `16px`) | 400 | `1.35` | Input & placeholder Chat Composer (`Ask anything...`) |
| Body Large | Inter | `16px` | 400 | `1.55` | Subjudul hero & isi percakapan AI |
| Body / CTA | Inter | `14px` | 400 / 600 | `1.5` | Teks pesan standar, label tombol CTA, item sidebar |
| Label / Link | Inter | `13px` | 400 / 500 | `1.4` | Prompt switch auth, metadata riwayat chat |
| Caption / Divider | Inter | `12px` | 400 / 600 | `1.4` | Divider auth, deskripsi model, footer hak cipta |

---

## 4. Spacing, Radius & Elevasi

- **Grid Dasar:** Kelipatan `4px` dan `8px` (`4, 8, 12, 16, 20, 24, 32, 40, 48`).
- **Border Radius:**
  - Composer Chat Input: `32px`
  - Mobile Model Bottom Sheet (top corners): `28px 28px 0 0`
  - Send Button (pill/circle): `21px` (bulat penuh)
  - Feature Card / Model Dropdown / Auth Card: `20px`
  - Input Field / Secondary Button / CTA Button: `12px`
  - Nav Item Sidebar / Pill Tag: `8px` - `10px`
- **Elevasi & Bayangan:**
  - Kartu biasa (`Login Card`, `Feature Highlights`, `Sidebar`) bersifat **flat** dengan border `1px solid #353535` tanpa bayangan.
  - Bayangan hanya dipakai untuk elemen melayang: Model Dropdown, Mobile Model Bottom Sheet, dan Mobile Sidebar Drawer (`0 16px 40px rgba(0, 0, 0, 0.45)`).

---

## 5. Struktur Layout, Breakpoint & Inventaris Screen (Page 1)

### 5.1 Breakpoint Responsif

| Breakpoint | Rentang Lebar | Pola Layout |
| :--- | :--- | :--- |
| Mobile | `360px - 767px` (acuan `390x844`) | Single-column, Top App Bar, Bottom Composer Dock, Slide-over Sidebar Drawer (`308px`), Model Picker Bottom Sheet |
| Tablet | `768px - 1023px` | Collapsible sidebar drawer, auth card terpusat (`max-width: 460px`), thread chat terpusat (`max-width: 720px`) |
| Desktop | `>= 1024px` (acuan `1920x1080`) | Auth split-screen (`840px` Brand Showcase + `1080px` Form Panel); Chat fixed Sidebar (`231px`) + Main Content (`max-width: 820px` centered thread) |

### 5.2 Daftar 21 Screen Referensi (Page 1 `UI Design`)

1. **Desktop - Login (`1920x1080`):** Split 2 kolom (Brand Showcase kiri `#242424` + Login Card kanan `#2B2B2B` dengan OAuth Google resmi 4-warna & GitHub, Email, Password, Remember Me, CTA `Sign In`).
2. **Desktop - Sign Up (`1920x1080`):** Split 2 kolom seragam dengan Sign Up Card (Full Name, Email, Password, OAuth Google resmi 4-warna & GitHub, CTA `Create Account`).
3. **Desktop - Chat (`1920x1080`):** Sidebar kiri `231px` (`New Chat`, `Search`, `Code`, `Customize` [`MCP`], `Workspace` [`App`], `Chat History`, `Account Footer` berisi `AI Credits Card` + tombol `Upgrade Plan` -> `/pricing`) + Greeting tengah + Chat Input (`radius 32px`) + Model Dropdown state **Free** (`Free · 3 of 6`, 3 model Pro terkunci dengan pill gembok `Pro`, plus banner `Upgrade ->`).
4. **Desktop - Chat Conversation (`1920x1080`):** Sidebar tetap (`Account Footer` dengan `AI Credits Card` + `Upgrade Plan`) + Top Header (`Share`) + Conversation Area multi-turn (`User Turn 1`, `AI Turn 1` dengan code block syntax-colored, `User Turn 2`, `AI Turn 2 Streaming`) + Bottom Composer.
5. **Mobile - Login (`390x844`):** Brand Block atas + Login Form Card (tombol OAuth Google resmi 4-warna & GitHub) + Auth Switch Footer.
6. **Mobile - Sign Up (`390x844`):** Brand Block atas + Sign Up Form Card (tombol OAuth Google resmi 4-warna & GitHub) + Auth Switch Footer.
7. **Mobile - Chat (`390x844`):** Top App Bar (Menu, Model Pill, New Chat `+`) + Greeting + Bottom Composer Dock.
8. **Mobile - Chat Model Sheet (`390x844`):** Backdrop `#161616` + Bottom Sheet (`radius atas 28px`) state **Free** (`3 of 6 models available`, 3 model Pro terkunci dengan pill `Pro`, indikator aktif pada `Gemini 4 Hydrogen`, dan banner `Upgrade ->`).
9. **Mobile - Chat Sidebar (`390x844`):** Backdrop `#161616` + Slide-over Sidebar Drawer (`308px`, `#262626`) berisi navigasi utama, daftar Chat History, dan `Account Footer` (`AI Credits Card` + tombol `Upgrade Plan`).
10. **Mobile - Chat Conversation (`390x844`):** Top App Bar + Conversation Thread multi-turn streaming + Bottom Composer Dock.
11. **Desktop - Pricing (`1920x1080`):** Top Navigation Bar (`<- Back to Chat`, `Zero AI`, pill paket aktif) + Hero (`Choose the plan that fits your workflow.`) + Grid 3 kolom kartu paket (`Free $0 / 150 Credits`, `Pro $7 / 1,000 Credits` berborder aksen `#3E98D7`, `Pro Max $20 / 2,500 Credits`) lengkap dengan daftar `ADVANTAGES` (`#10B981`) dan `LIMITATIONS` (`#F43F5E`) di bawah harga.
12. **Mobile - Pricing (`390x1446`):** Top App Bar (`<- Back`, `Pricing`, badge `Free`) + Header + 3 kartu paket tersusun vertikal (`Free $0`, `Pro $7`, `Pro Max $20`) lengkap dengan pill kredit harian, tombol CTA, serta daftar `ADVANTAGES` & `LIMITATIONS`.
13. **Desktop - Chat (Pro / Pro Max Model Switcher, `1920x1080`):** Sidebar tanpa badge `Upgrade` pada `Code`, `Account Footer` `Pro · 1,000 / 1,000` + tombol `Manage Plan`, serta Model Dropdown `Pro · All 6 Unlocked` dengan seluruh 6 model terbuka dan `Gemini 4 Carbon` aktif.
14. **Mobile - Chat Model Sheet (Pro / Pro Max, `390x844`):** Bottom Sheet `Pro / Pro Max · All 6 models unlocked` dengan seluruh 6 model aktif tanpa ikon gembok dan `Gemini 4 Carbon` terpilih.
15. **Desktop - Chat (Credits Exhausted, `1920x1080`):** State kuota habis (`0 / 150`) dengan `AI Credits Card` beraksen `#F59E0B` (`Resets in 11h 42m`), tombol `Upgrade Plan` aktif, banner peringatan limit di atas composer, serta `Chat Input` dan tombol `Send` dalam status disabled (`opacity: 0.45`).
16. **Mobile - Chat (Credits Exhausted, `390x844`):** Subjudul header `0 / 150 Credits · Resets in 11h 42m` (`#F59E0B`), banner peringatan `Daily limit reached` dengan CTA `Upgrade Plan ->`, serta composer bawah terkunci (`opacity: 0.45`).
17. **Desktop - Customize (MCP & Skills, `1920x1080`):** Sidebar dengan item `Customize` aktif + tab filter (`MCP Servers`, `Skills`, `JSON Config`), daftar kartu MCP Server (`Connected` / `Disconnected` toggle), grid kartu `AI Skills (SKILL.md)`, dan CTA `+ Add MCP / Skill`.
18. **Desktop - Workspace (Project Folder, `1920x1080`):** Sidebar dengan item `Workspace` (`App`) aktif + Top Workspace Bar (`Desktop / Mobile App`, path `~/projects/zero-ai`, `Change Folder`) + panel `PROJECT FOLDER` (file tree + notice `App-Only Feature`) + area edit AI dengan code diff berwarna, tombol `Apply Changes` & `View Diff`, serta composer terikat folder.
19. **Desktop - Checkout (NeoPay VA, `1920x1080`):** Halaman checkout self-hosted `/pricing/checkout` bertema gelap untuk upgrade paket `Pro` / `Pro Max` via **NeoPay** (`Virtual Account` BCA/Mandiri & `QRIS`), dilengkapi badge `DB Verified Price`, input wajib `Nama Lengkap`, ringkasan nominal IDR dari database (`subscription_plans`), kode pembayaran (`payment_code`) dengan tombol `Copy Code`, `Mitra Reference` & `SanPay Reference`, badge status `UNPAID`/`PAID`, tombol `Check Payment Status`, serta notifikasi aktivasi otomatis via webhook.
20. **Desktop - Checkout (NeoPay QRIS, `1920x1080`):** Variasi state metode pembayaran `QRIS` pada `/pricing/checkout` dengan panel kode QR scan `SCAN QRIS CODE TO PAY`, tombol `Copy QRIS Payload`, input `Nama Lengkap`, serta harga terverifikasi database.
21. **Mobile - Checkout (NeoPay, `390x1131`):** Versi mobile responsif `/pricing/checkout` dengan top bar `<- Back` / `Checkout` / badge `NeoPay`, kartu form `Nama Lengkap` + toggle `QRIS` & `Virtual Account` bertarget sentuh `>= 44px`, serta kartu instruksi pembayaran dan verifikasi status.

---

## 6. Komponen Utama & Status Interaksi

| Komponen | Default | Hover | Active / Selected | Focus Visible | Disabled / Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary CTA** (`Sign In`, `Send`) | Fill `#3E98D7`, text `#FFFFFF` | Fill `#3385BE` | Scale `0.98`, fill `#2C76AA` | Outline `2px solid #6CB9ED`, offset `2px` | Opacity `0.45`, `cursor: not-allowed` |
| **Secondary / OAuth Button** | Fill `#343434`, border `#454545` | Fill `#3D3D3D`, border `#555555` | Fill `#2F2F2F` | Outline `2px solid #3E98D7`, offset `2px` | Opacity `0.45` |
| **Text Input / Composer** | Fill `#2B2B2B`, border `#353535` | Border `#4A4A4A` | Border `#3E98D7` | Ring `2px solid rgba(62,152,215,0.35)` | Error: border `#F43F5E` + pesan spesifik; Kuota habis (`0 / 150`): fill `#242424`, toolbar & Send `opacity: 0.45` + banner limit `#2A241A` / `#F59E0B` |
| **Sidebar Nav Item** | Transparent, text `#9E9E9E` | Fill `#343434`, text `#FFFFFF` | Fill `#343434`, teks `#FFFFFF`, aksen `#3E98D7` | Outline `2px solid #3E98D7` | N/A |
| **Model Option Row** | Fill transparent, text `#E5E5E5` | Fill `#323232` | Fill `#1B3244`, border `#3E98D7`, centang `#3E98D7` | Outline `2px solid #3E98D7` | Locked (Free): teks `#7A7A7A` + pill gembok `Pro`; banner `Upgrade ->` ke `/pricing` |
| **AI Streaming Turn** | Tanpa AI author row; teks `#FFFFFF`, blok kode `#161616` | Muncul tombol Copy / Regenerate | Kursor stream berkedip halus + tombol `Stop` | Tombol aksi fokus jelas | Fallback banner retry jika stream terputus |

---

## 7. Aksesibilitas, Performa & Aturan Anti-AI-Slop

- **Kontras WCAG AA:** Teks utama `#FFFFFF` di `#1E1E1E` (`16.7:1`) dan `#2B2B2B` (`14.2:1`); teks sekunder `#9E9E9E` di `#1E1E1E` (`6.3:1`); tombol `#FFFFFF` di `#3E98D7` (`3.3:1` teks besar / bold 14px+, gunakan teks `#0F172A` atau `#FFFFFF` font-semibold >= `14px` dengan verifikasi kontras ketat).
- **Target Sentuh & Overflow:** Semua tombol, chip, dan item drawer minimal `44x44px` di mobile; `0` horizontal overflow di seluruh viewport.
- **Semantik & Gerak:** Gunakan `<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>`, `aria-live="polite"` untuk respons AI streaming, serta hormati `prefers-reduced-motion: reduce`.
- **Anti-AI-Slop:** Nol karakter em dash (`U+2014`) di UI & dokumentasi, tanpa *ambient blur blob*, tanpa ikon dekoratif acak, tanpa data atau tautan fiktif, dan label CTA spesifik terhadap aksi nyata.
