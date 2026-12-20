---
doc_id: PRD-GIMBOOT-001
version: 1.6.15
status: ready
created: 2026-08-28
flow_compatibility: vibe-coding-v1.7
project_shape: fullstack
---

# Gimboot (Game Portal) — Product Requirements Document

*Catatan: dokumen ini mendokumentasikan Gimboot yang sudah berjalan/dalam pengembangan aktif — bukan proyek baru dari nol. Detail struktur teknis mengacu pada kondisi repository saat ini (lihat §4.2). Versi 1.3.0 mengintegrasikan hasil audit langsung terhadap source code (`game-portal-main.zip`, 2026-08-28). Versi 1.4.0 mengintegrasikan jawaban developer atas keenam [DECISION NEEDED] di §10 Open Questions v1.3.0 (dijawab 2026-08-30). Versi 1.6.0 menambahkan spesifikasi fitur baru **Emulator Browser (EmulatorJS)**, hasil sesi planning 2026-09-12 — 9 pertanyaan diajukan ke developer sebelum penyusunan, dijawab langsung di chat (bukan di §10 file ini seperti ronde sebelumnya); jawaban ditandai "[DIJAWAB 2026-09-12]" di seluruh dokumen. Satu catatan dari sesi planning ini: request awal developer meminta link download ke situs ROM pihak ketiga (romsgames.net, romsfun.com, retrostic.com) — DITOLAK karena ketiganya mendistribusikan ROM komersial berhak cipta tanpa lisensi; scope fitur diarahkan ke "emulator-only, ROM/BIOS 100% diunggah sendiri oleh pengguna", dengan rujukan homebrew legal sebagai gantinya (lihat §5, Feature: Emulator Browser). Versi ini (1.6.1) menyelesaikan satu-satunya item [DECISION NEEDED] yang tersisa dari ronde 1.6.0 (§10 poin 9, sequencing Emulator vs hardening) — developer mengonfirmasi 2026-09-12: Emulator dikerjakan TERAKHIR, setelah seluruh hardening (Task #013–#019) selesai, tanpa paralel. Versi 1.6.2–1.6.4 (2026-10-10/11): scope-change Task #024 (launch = seluruh 35 sistem EmulatorJS), revisi ad-hoc Task #025 (disclaimer emulator ke bahasa Inggris), dan revisi ad-hoc Task #026 (ROM size cap per-sistem: PS1 999 MB, PSP 2 GB). Versi 1.6.9 (2026-10-17, Task #031) mencatat integrasi game first-party ke-6 Moba DOTA dari repo `realm-siege-3d`, termasuk build React/Three.js ke `games/moba/` dan rename game pada game serta katalog portal. Versi 1.6.10 (2026-12-01, Task #039) membalik URL game kanonik menjadi **`/game?id={id}`**; `/play/:id/:slug` dan `/game.html` kini hanya redirect legacy satu hop. Versi 1.6.11 (2026-12-03, Task #040) memperkuat kontrak anti-duplikasi: setiap `/game?id={id}` wajib memiliki konten SSR unik (breadcrumb `Beranda > Kategori > Game`, deskripsi + kontrol/tips per kategori) dan 4–6 link internal sekategori, sementara sitemap hanya memuat URL aktif yang resolve 200.*

## 1. Executive Summary
- **Project Shape:** Fullstack (varian edge/serverless — tidak ada server persisten). [AUDIT KODE — KOREKSI] Backend BUKAN Cloudflare Pages Functions — dikonfirmasi via `wrangler.toml`, backend aktual adalah satu Cloudflare Worker (`src/index.js`) dengan static assets, di-deploy dengan `wrangler deploy`. Lihat §4.1/§4.2.
- **Problem:** Gamer kasual mobile kesulitan menemukan portal mini-game yang ringan, cepat diakses via browser, teroptimasi untuk pencarian Google, dan punya mekanisme berbagi skor yang bisa viral ke media sosial.
- **Solution:** Gimboot menyajikan katalog game HTML5 dalam bentuk PWA, teroptimasi SEO lewat clean URL & meta tag dinamis, dilengkapi modul viral sharing terpusat (`ui-share.js`). Katalog live BUKAN murni "mini-game bertema lokal buatan sendiri" — pembacaan kode `src/index.js` mengonfirmasi katalog adalah gabungan dari enam game first-party dan feed live GameMonetize + GamePix (digabung & di-cache 30 menit di edge), sejalan dengan tagline `manifest.json` ("Hundreds of free browser games"). Enam game lokal tersebut: Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, dan Moba DOTA.
- **Success metric:** Dikonfirmasi developer — kombinasi install PWA + share action (Web Share API). Baseline angka diusulkan: ≥1.000 install/bulan & ≥300 share dalam 3 bulan pertama [ASSUMED — angka spesifik belum dikonfirmasi, bisa disesuaikan].
- **MVP deadline:** Tidak disebutkan secara formal. Roster first-party saat ini terdiri dari Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, dan Moba DOTA. Sinkronisasi `LOCAL_GAMES` client/server untuk game ini telah dilakukan; rujuk catatan historis Task #002 dan Task #031 di `changelog.md`. Katalog yang tampil ke pengguna juga menggabungkan feed GameMonetize/GamePix.

## 2. Users & Context
- **Primary users:** Gamer kasual (khususnya pengguna mobile) yang mencari hiburan cepat via browser, serta pengguna media sosial yang menyukai tantangan skor tinggi dari teman.
- **User goal:** Bermain mini-game tanpa instalasi app store dan tanpa akun, lalu memamerkan/membagikan skor tertinggi ke jejaring sosial.
- **Current pain:** Game HTML5 kasual pada umumnya lambat dimuat, minim optimasi SEO (banyak berbasis SPA/hash-routing sehingga sulit diindeks Google), dan jarang punya mekanisme viral sharing skor yang menarik secara visual.
- **Environment:** Peramban web (mobile & desktop); dapat diinstal sebagai PWA ke home screen.
- **External API consumers:** Tidak ada — seluruh endpoint Gimboot (dilayani `src/index.js`, [AUDIT KODE] bukan `functions/api/`/`functions/share/` yang non-aktif — lihat §4.2) hanya dikonsumsi oleh frontend Gimboot sendiri (dikonfirmasi di brief). [AUDIT KODE — arah sebaliknya, belum tercatat sebelumnya] Gimboot sendiri berperan sebagai CONSUMER dari dua API pihak ketiga (feed katalog GameMonetize & GamePix) — lihat §4.1.

## 3. Scope

### 3.1 In-Scope Features
| Feature | Priority | Description |
|---|---|---|
| Katalog Game (first-party + agregasi) | P0 — MVP | Menyajikan enam game first-party (Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, Moba DOTA) DIGABUNG dengan katalog live dari feed GameMonetize + GamePix |
| Clean URL & Dynamic SEO | P0 — MVP | Routing game via URL kanonik `https://gimboot.com/game?id={id}` (tanpa `.html`, tanpa slug, tanpa parameter metadata); `/play/:id/:slug` dan `/game.html` hanya redirect legacy satu hop; injeksi meta tag & canonical link server-side, ditambah sitemap dinamis (`/sitemap.xml`) |
| Viral Sharing & High Score System | P0 — MVP | Modul `ui-share.js`: animasi confetti saat rekor pecah + Web Share API dengan copywriting dinamis |
| PWA (Progressive Web App) | P0 — MVP | Instalasi ke home screen + offline caching via `manifest.json` & `sw.js` |
| Serverless API Backend | P0 — MVP | [AUDIT KODE] Endpoint edge untuk katalog & pencarian game, serta generator meta-sharing/game dinamis — seluruhnya dilayani satu Cloudflare Worker (`src/index.js`), BUKAN `functions/api/`/`functions/share/` (dikonfirmasi non-aktif pada model deploy saat ini) |
| Emulator Browser (EmulatorJS) | P1 | [DIJAWAB 2026-09-12] Menu baru `/emulator`: emulator berbasis EmulatorJS (self-hosted). **[SCOPE CHANGE 2026-10-10 — Task #024]** launch = SELURUH 35 sistem yang didukung EmulatorJS v4.2.3, disajikan sebagai dropdown ter-group (7 optgroup) — termasuk sistem berbasis BIOS (PS1, Saturn, PC-FX, 3DO, Amiga) dengan BIOS diunggah user sendiri (ditandai required/recommended di UI); sebelumnya (Task #022) launch terbatas 5 sistem tanpa BIOS. ROM & BIOS 100% client-side (`URL.createObjectURL`/`postMessage`, tidak pernah dikirim ke server Gimboot). Termasuk halaman how-to lengkap + rujukan sumber ROM legal (homebrew). Lihat spesifikasi penuh di §5. **Digate [DIKONFIRMASI 2026-09-12]:** dikerjakan TERAKHIR — seluruh hardening Task #013–#019 (§9 Phase 6–7) harus selesai lebih dulu, tanpa paralel. Lihat §9 Development Phases (Phase 9) dan changelog Task #022. |

Catatan prioritas: [AUDIT KODE — KOREKSI] premis "katalog baru berisi 4 judul" pada draf sebelumnya sudah tidak akurat — katalog live saat ini mencakup hingga ~200 judul gabungan (first-party + GameMonetize + GamePix), sehingga fitur pencarian (`search.js`/`handleApiSearch`) justru lebih relevan dipertahankan di P0, bukan kandidat penurunan ke P1.

### 3.2 Out of Scope (explicit)
- Fitur multiplayer online real-time.
- Penyimpanan cloud untuk progres profil pengguna atau sistem login/otentikasi.
- Pembuatan aset 3D baru sebagai tanggung jawab Gimboot/portal; game first-party Moba DOTA (Task #031) adalah pengecualian yang di-host sebagai build Three.js/WebGL dari repo sumber terpisah.
- [DIJAWAB 2026-09-12 — HARD RULE] Gimboot TIDAK PERNAH meng-hosting, mendistribusikan, atau menautkan (link) ke file ROM/BIOS konsol berhak cipta, maupun ke situs pihak ketiga yang melakukannya (mis. romsgames.net, romsfun.com, retrostic.com, atau situs sejenis). Fitur Emulator (§5) hanya menyediakan tool emulator; ROM/BIOS 100% tanggung jawab & unggahan pengguna sendiri. Lihat §8 Constraints untuk alasan (risiko takedown, kebijakan ad network) dan §5 untuk rujukan sumber ROM legal (homebrew) sebagai pengganti.

### 3.3 Future Considerations
*(usulan — belum divalidasi developer, kecuali item audit clean-code yang diminta langsung oleh developer)*
- Leaderboard global read-only berbasis snapshot statis ter-generate berkala via edge function, tanpa perlu akun/login.
- Penambahan game first-party baru di luar enam judul saat ini.
- Dark mode / theming portal.

## 4. Technical Specification

### 4.1 Tech Stack
- **Language & Runtime:** Vanilla JavaScript (ES2022+), HTML5 Canvas API untuk game Canvas lama, dan Moba DOTA sebagai build browser React/Three.js (WebGL) terpisah; CSS3; runtime edge Cloudflare Workers.
- **Framework:** Shell portal tetap Vanilla JS dengan Tailwind CSS (via CDN). Pengecualian pada game lokal: Moba DOTA dibangun di repo `realm-siege-3d` dengan React 19, Three.js 0.128, dan Vite 8 lalu hasil produksi di-host pada `games/moba/`.
- **Database:** none — skor & state pemain disimpan lokal via `localStorage`. [AUDIT KODE] BUKAN satu wrapper tunggal via `js/state.js` — `state.js` hanya menangani favorit & recently-played; skor per-game disimpan mandiri oleh tiap `games/{slug}/game.js`, dan ada pula skor global lintas game di `js/pwa.js`. Detail lengkap di §4.2.
- **ORM / Query builder:** omit (tidak ada database).
- **Cache:** Tidak ada layer cache terpisah (mis. Redis); caching terjadi implisit lewat Cloudflare CDN edge cache untuk aset statis + Service Worker (`sw.js`) untuk offline asset caching. [AUDIT KODE] Tambahan: `src/index.js` juga mengimplementasikan cache edge 30 menit (Cache API) khusus untuk hasil gabungan feed GameMonetize/GamePix.
- **Infrastructure:** [AUDIT KODE — KOREKSI] BUKAN "Cloudflare Pages + Cloudflare Pages Functions". Dikonfirmasi via `wrangler.toml`: satu Cloudflare Worker dengan static assets (`main = "./src/index.js"`, `[assets]`, `run_worker_first = ["/*"]`), di-deploy dengan `npx wrangler deploy` — file `wrangler.toml` itu sendiri secara eksplisit menyatakan `wrangler pages deploy` tidak berlaku untuk konfigurasi ini.
- **Container orchestration:** none (edge/serverless, bukan berbasis container).
- **Key third-party services:** GameMonetize/GamePix — [AUDIT KODE] perannya ganda, sebelumnya hanya tercatat sebagian: (1) jaringan iklan, diverifikasi via `ads.txt`; DAN (2) sumber katalog game LIVE yang di-fetch server-side oleh `src/index.js` (GameMonetize via `feed.php`, GamePix via `feeds.gamepix.com/v2/json`), digabung dengan game first-party, lalu di-cache di edge. Peran (2) sebelumnya tidak tercatat di PRD versi manapun.
- **Key third-party library (baru, [DIJAWAB 2026-09-12]):** [EmulatorJS](https://github.com/emulatorjs/emulatorjs) — lisensi GPL-3.0, self-hosted (bukan CDN resmi `cdn.emulatorjs.org`) di bawah `/vendor/emulatorjs/`, konsisten dengan prinsip zero-external-dependency proyek ini. Aman dipakai apa adanya (include tanpa modifikasi source); modifikasi source core-nya sendiri di masa depan akan kena kewajiban copyleft GPLv3 — dicatat sebagai batasan, bukan blocker untuk scope saat ini.
- **Webhook providers:** none — `ads.txt` adalah file verifikasi statis, bukan penerima webhook.
- **Frontend framework (if applicable):** Shell portal: none (Vanilla JS + utility class Tailwind). Build game MOBA terpisah: React 19 + Three.js, tidak mengubah stack shell.

### 4.2 Architecture
- **Pattern:** Serverless/edge, static-first — logika game berjalan di klien; mayoritas game lokal adalah Canvas, Solitaire adalah DOM/CSS, dan Moba DOTA adalah React/Three.js WebGL. Backend edge hanya untuk SEO meta-injection dan query katalog ringan.
- **Module structure** *(direkonstruksi dari struktur repo existing, diperbarui dengan konfirmasi developer)*:

```
game-portal/
├── css/
│   └── style.css                 # style global shell portal
├── emulator/                     # [DIJAWAB 2026-09-12 — BARU] fitur Emulator Browser, lihat §5
│   ├── index.html                 # shell/chrome: pilih sistem, upload ROM/BIOS, how-to guide, disclaimer, rujukan ROM legal
│   └── runtime.html               # halaman minimal yang di-iframe-kan oleh index.html; boot EmulatorJS setelah menerima File ROM/BIOS via postMessage dari parent (isolasi CSS/DOM dari EmulatorJS, sama pola iframe-nya dengan games/{slug}/)
├── functions/                    # [DIJAWAB 2026-08-30] Konvensi Cloudflare Pages Functions, TIDAK aktif pada model deploy Worker-with-assets saat ini — developer memutuskan folder ini DIHAPUS (clean code); lihat changelog Task #002 untuk status eksekusi.
│   ├── api/
│   │   ├── games.js              # akan dihapus — logika yang jalan ada di src/index.js (handleApiGames)
│   │   └── search.js             # akan dihapus — logika yang jalan ada di src/index.js (handleApiSearch)
│   └── share/
│       └── [id].js               # akan dihapus — logika yang jalan ada di src/index.js (handleShareRoute)
├── games/
│   ├── ayo-kopdes/, kejar-koruptor/, kicau-mania/, mobil-mbg/  # empat game Canvas lokal
│   ├── solitaire/                # game lokal ke-5; Klondike, salinan setia repo sumber + adaptasi Gimboot (Task #027/#028)
│   ├── moba/                     # game lokal ke-6; hasil build React/Three.js, Vite hashed JS/CSS, Draco runtime & thumb.svg (Task #031)
│   └── shared/
│       ├── ui-share.css
│       └── ui-share.js           # modul share/confetti (TIDAK menyimpan skor — lihat catatan state.js di bawah)
├── js/
│   ├── catalog.js                # render & manajemen katalog game
│   ├── config.js                 # konfigurasi/konstanta aplikasi, termasuk LOCAL_GAMES sisi klien (6 game, `source: 'No Ads'` — lihat Task #029/#031)
│   ├── player.js                 # [AUDIT KODE] controller halaman player lengkap: resolve game, favorit, recently-played, fullscreen, native share/clipboard, related-games, lazy iframe load — BUKAN sekadar "loader game & kontrol audio"; tidak ada logika audio di file ini
│   ├── pwa.js                    # [AUDIT KODE] registrasi service worker + tracker skor tertinggi GLOBAL lintas game via window.postMessage (termasuk dari game GamePix ter-embed) — TIDAK ada kode install-prompt (beforeinstallprompt dsb.) di file ini maupun di seluruh repo
│   ├── state.js                  # [AUDIT KODE] wrapper localStorage untuk FAVORIT & RECENTLY-PLAYED saja — TIDAK berisi logika skor sama sekali
│   ├── tailwind-config.js        # konfigurasi Tailwind tanpa build step penuh
│   └── utils.js                  # escapeHtml, debounce, slugify, buildPlayUrl, isAllowedEmbedUrl, readSessionGames/writeSessionGames, fetchGameCatalog
├── src/
│   └── index.js                  # Worker entry point untuk static assets, API, SEO/share routes, sitemap, dan security headers; LOCAL_GAMES mencakup keenam game first-party termasuk local-moba.
├── _headers                      # fallback saja — src/index.js menegakkan CSP nonce-based-nya sendiri di level Worker untuk semua response
├── .assetsignore
├── .avicon.svg                   # [DIJAWAB 2026-08-30] developer memutuskan `favicon.svg` yang dipakai sebagai favicon resmi — file ini jadi kandidat dihapus, lihat changelog Task #002
├── .gitignore                    # [AUDIT KODE] saat ini hanya mengecualikan folder tool AI, BELUM ada pola .env/*.pem/*.key/*.p12/secrets/
├── ads.txt                       # verifikasi GameMonetize/GamePix
├── favicon.svg                   # [DIJAWAB 2026-08-30] dikonfirmasi developer sebagai favicon resmi. Catatan: isi filenya saat ini (742 KB, hasil trace/vektorisasi kompleks) tidak cocok dengan deskripsi ikon pixel-art di README, dan belum direferensikan di `index.html`/`game.html`/`manifest.json` — perlu diverifikasi & dipasang (lihat changelog Task #002).
├── game.html                     # shell noindex untuk renderer /game?id=; permintaan langsung /game.html → 301 satu hop ke /game?id={id} (tanpa id → /)
├── icon-192.png / icon-512.png   # ikon PWA aktif — direferensikan index.html, game.html, manifest.json, sw.js, src/index.js
├── index.html                    # landing page / katalog utama
├── manifest.json                 # PWA manifest — [AUDIT KODE] screenshot "wide"/"narrow" yang dirujuk (screenshot-desktop.png/screenshot-mobile.png) ternyata file identik, lihat di bawah
├── README.md                     # [AUDIT KODE] dokumentasi developer-facing yang cukup mutakhir; salah satu sumber utama audit ini
├── robots.txt                    # mengarah ke /sitemap.xml — mengonfirmasi route sitemap dinamis memang disengaja
├── screenshot-desktop.png / screenshot-mobile.png  # [AUDIT KODE — BARU DITEMUKAN] checksum identik, sama-sama 1254×1254px persegi — bukan dua screenshot desktop/mobile yang berbeda
├── sw.js                         # service worker (offline caching)
├── vendor/
│   └── emulatorjs/                # [DIJAWAB 2026-09-12 — BARU] core EmulatorJS di-self-host (GPL-3.0), bukan CDN cdn.emulatorjs.org — lihat §4.1
└── wrangler.toml                 # [AUDIT KODE] konfigurasi Cloudflare Worker + static assets — BUKAN Cloudflare Pages/Functions
```

- **Key design patterns:** Module pattern per file JS (tanpa bundler wajib); Adapter pattern pada `state.js` sebagai wrapper `localStorage` ([AUDIT KODE] cakupannya favorit & recently-played, bukan skor); isolasi ala-Strategy per game (tiap game mandiri dalam foldernya sendiri, termasuk skor & preferensi suaranya sendiri).
- **Data flow:** [AUDIT KODE — diperbarui Task #039] Browser → `index.html` (`js/catalog.js` memanggil `/api/games` ke `src/index.js`, yang menggabungkan game first-party + hasil fetch GameMonetize & GamePix) → pilih game → `/game?id={id}` (URL kanonik; SSR title/meta/canonical/OG/JSON-LD/konten di `functions/game.js`) → `js/player.js` membaca meta SSR + `?id=` → iframe dimuat setelah "Play Now" ditekan → untuk game first-party: skor ditulis ke `localStorage` per-game (`games/{slug}/game.js`, BUKAN `js/state.js`) dan opsional ke tracker global (`js/pwa.js`) → saat rekor pecah, `ui-share.js` memicu confetti + Web Share API → tautan share (opsional) memanggil `/share/{id}` di `src/index.js` (BUKAN `functions/share/[id].js` yang non-aktif) untuk generate OG meta dinamis.
- **Key architectural decisions:**
  1. Vanilla JS + HTML5 Canvas dibanding game engine (Phaser/PixiJS) untuk game first-party — menjaga ukuran bundel sekecil mungkin demi kecepatan muat di mobile (hard constraint eksplisit).
  2. `localStorage` dibanding database terpusat untuk skor & state pemain — menghilangkan kebutuhan backend stateful/auth untuk data pemain, meski katalog sendiri kini bergantung pada dua feed eksternal (lihat poin 6).
  3. [AUDIT KODE — KOREKSI] Cloudflare Worker dengan static assets (`wrangler deploy`) dibanding Cloudflare Pages tradisional atau server Node/Express — deploy global instan, auto-scaling bawaan, satu titik kontrol untuk security headers di semua response, cocok untuk pengelolaan solo developer.
  4. Meta tag dinamis via Worker (`src/index.js`, [AUDIT KODE] bukan `functions/share/[id].js` yang non-aktif) dibanding halaman HTML statis terpisah per game — menghindari duplikasi N halaman sambil tetap mendapat OG tag/canonical link presisi per game/rute untuk keperluan SEO & viral sharing.
  5. Tailwind CSS utility-first dibanding framework SPA (React/Vue) untuk shell portal — bundel tetap tipis, konsisten dengan constraint "tanpa reactive framework" pada game.
  6. [AUDIT KODE — BARU, sebelumnya tidak tercatat] Agregasi katalog live dari GameMonetize + GamePix dibanding kurasi manual murni — memperbesar jumlah judul yang bisa ditawarkan tanpa menambah beban development per game, dengan trade-off ketergantungan pada uptime dua API eksternal (dimitigasi `Promise.allSettled` per-sumber + cache edge 30 menit, belum diuji beban — lihat §9 Phase 7).
  7. [DIJAWAB 2026-09-12 — BARU] `emulator/index.html` (shell) mengirim objek `File` ROM/BIOS ke `emulator/runtime.html` via `window.postMessage` ke iframe yang sudah dimuat, BUKAN membuat `URL.createObjectURL()` di parent lalu mengoper string blob URL lewat query string — `File`/`Blob` bisa di-structured-clone lewat `postMessage`, dan `runtime.html` yang memanggil `createObjectURL()` sendiri secara lokal. Ini menghindari isu partisi blob URL lintas-frame yang sudah berlaku/berubah di sebagian browser modern (harus diverifikasi lagi saat implementasi, browser support bisa berubah). Sejalan dengan pola isolasi iframe yang sudah dipakai `js/player.js` untuk semua game lain. Versi 1.6.2–1.6.3 (2026-10-10/11): scope-change Task #024 (launch = seluruh 35 sistem EmulatorJS, ditandai "[SCOPE CHANGE 2026-10-10]" di §1/§5) dan revisi ad-hoc teks disclaimer emulator ke bahasa Inggris (Task #025, ditandai "[REVISI AD-HOC 2026-10-11]" di §5).

### 4.3 Code Standards
- **Naming — files:** kebab-case (dikonfirmasi dari struktur asli: `ayo-kopdes`, `kejar-koruptor`, `ui-share.js`).
- **Naming — functions:** camelCase [ASSUMED — konvensi standar JS, belum eksplisit dikonfirmasi].
- **Naming — classes/types:** PascalCase [ASSUMED — proyek ini minim OOP class-based; mayoritas modul berbasis fungsi].
- **Formatter:** Prettier, config default [ASSUMED — standar aman untuk vanilla JS, risiko rendah untuk diubah kapan saja].
- **Linter:** ESLint dengan preset `eslint:recommended` [ASSUMED — cukup sebagai baseline tanpa build step berat].
- **Testing framework:** tahap Task Execution (P04) pada Vibe Coding Flow mewajibkan QA/test gate berupa test command yang terlihat + hasil pass/fail sebelum sebuah task berstatus COMPLETED — jadi proyek ini butuh mekanisme test minimal, bukan sekadar opsional. Usulan: Node.js built-in test runner (`node --test`) atau Vitest untuk modul murni (`js/state.js`, `js/utils.js`) dan untuk `src/index.js` [AUDIT KODE — KOREKSI, bukan `functions/api/*`/`functions/share/*` yang non-aktif; catatan: handler di `src/index.js` belum di-export, kemungkinan perlu penyesuaian kecil atau test runner yang mendukung lingkungan Workers seperti `@cloudflare/vitest-pool-workers`], ditambah smoke-test checklist manual untuk logika Canvas per game (sulit di-unit-test penuh).
- **Test coverage target:** Tidak perlu persentase global — fokus pada modul bernilai tinggi & mudah diuji (`state.js`, `src/index.js` [AUDIT KODE — bukan `functions/`, yang non-aktif]), selaras syarat "visible test command + pass/fail output" per task di P04.
- **Error handling:** [ASSUMED] try-catch di boundary route handler `src/index.js` ([AUDIT KODE] bukan `functions/api/*`/`functions/share/*` yang non-aktif) dengan fallback response terstruktur; sisi klien menggunakan try-catch di sekitar akses `localStorage` (dikonfirmasi ada di tiap `games/{slug}/game.js` dan `js/pwa.js` — mengantisipasi private/incognito mode yang membatasi storage).

### 4.4 API Design
- **API type:** REST-like (edge Worker Cloudflare, [AUDIT KODE] bukan Pages Functions, tanpa framework REST formal).
- **Base URL pattern:** `/api/` untuk katalog & pencarian (mis. `/api/games`, `/api/search?q=`); `/share/:id` untuk endpoint meta dinamis. [AUDIT KODE — diperbarui Task #039] `/game?id={id}` (halaman pemutaran game kanonik, SEO meta di-inject server-side via `functions/game.js`); `/play/:id/*` dan `/game.html` (redirect legacy satu hop ke `/game?id={id}`); `/sitemap.xml` (sitemap dinamis, dirujuk `robots.txt`). Seluruhnya ditangani `src/index.js`.
- **Authentication method:** none — seluruh endpoint publik & read-only (tanpa login, sesuai Out-of-Scope).
- **Response envelope:** `{ data, error }` [ASSUMED — konvensi sederhana; aman diubah kapan saja karena tanpa consumer eksternal].
- **Error format:** `{ code, message }` [ASSUMED — tanpa `request_id`, skala kecil tanpa tracing terdistribusi].
- **Pagination:** none secara eksplisit. [AUDIT KODE — KOREKSI] Klaim sebelumnya ("jumlah game masih sangat kecil, 4 judul") sudah tidak akurat — `/api/games`/`/api/search` membatasi hasil ke default beberapa lusin, maksimum ~200 gabungan game first-party + GameMonetize + GamePix.
- **API versioning strategy:** none — tidak ada consumer eksternal (dikonfirmasi di brief).
- **Backward compatibility policy:** Tidak wajib (internal-only), namun disarankan additive-only agar `js/catalog.js`/`game.html` di frontend tidak break saat endpoint diperbarui.
- **Rate limiting store:** none (tanpa Redis/database) — mengandalkan proteksi bawaan Cloudflare WAF/rate limiting di edge, sesuai hard constraint.
- **Webhook inbound verification:** none — tidak ada webhook masuk dalam scope ini.

### 4.5 Data Model
Diomit sesuai aturan template: §4.1 Database = "none", sehingga Phase 2 (Domain & Data) tidak berlaku untuk proyek ini.

## 5. Feature Specifications

### Feature: Katalog Game (First-Party + Agregasi Live)
- **User story:** Sebagai gamer kasual, saya ingin melihat daftar game yang bisa langsung dimainkan, sehingga saya bisa memilih & memainkan game yang saya minati tanpa instalasi aplikasi.
- **Acceptance criteria:**
  - [ ] Halaman utama (`index.html`) menampilkan keenam game first-party (Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, Moba DOTA) lengkap dengan thumbnail dan judul, DIGABUNG dengan hasil agregasi GameMonetize/GamePix.
  - [ ] Game Canvas lokal berjalan mandiri; Solitaire memakai implementasi DOM/CSS; Moba DOTA dijalankan dari build React/Three.js statis mandiri di `games/moba/`; game hasil agregasi dimuat via iframe embed tervalidasi (`isAllowedEmbedUrl`).
  - [ ] First Contentful Paint katalog < 1.5 detik pada koneksi 4G [ASSUMED — selaras hard constraint ukuran file minimal].
  - [ ] [DIIMPLEMENTASIKAN Task #029 — 2026-10-14] Kartu setiap game first-party memuat badge **"NO ADS"** (dari field `source: 'No Ads'` di LOCAL_GAMES, dirender uppercase) yang menandainya sebagai game tanpa iklan; kartu game feed remote tidak memuat badge ini (feed tidak punya field `source`).
  - [ ] [DIIMPLEMENTASIKAN Task #029 — 2026-10-14; roster diperbarui Task #031] Tab **"No Ads Game"** muncul di `tab-bar` tepat SEBELUM tab "Emulator" dan menampilkan semua 6 game yang di-host di folder `games/` (filter prefix id `local-`); search tetap berlaku di tab ini, Load More tidak ditampilkan, dan game first-party tetap juga tampil di tab "All".
- **Business rules:** Setiap game first-party mandiri di `games/{slug}/`; pola file menyesuaikan teknologinya. Empat game awal memakai `game.js`, `index.html`, `style.css`, `thumb.svg`. [DIIMPLEMENTASIKAN Task #027/#028] Solitaire adalah game ke-5 dengan `game.js`, `index.html`, `style.css`, `thumb.svg`, `sound.js`, dan `win.js`; port Klondike disalin setia dari repo sumber dengan adaptasi minimal. [DIIMPLEMENTASIKAN Task #031] Moba DOTA adalah game first-party ke-6 di `games/moba/`, diambil dari repo sibling `realm-siege-3d` sebagai build produksi Vite dengan React 19 + Three.js 0.128; asset base `/games/moba/`, aset bundle dan Draco decoder lokal serta `thumb.svg` kustom. Identitas `local-moba` dengan metadata MOBA 1280×720 dan No Ads ditambahkan pada dua `LOCAL_GAMES` (client/server) dan dijaga identik. Tes Worker memastikan canonical `/game?id=local-moba`. Build ulang dari repo sumber memakai `npm run build -- --base=/games/moba/ --outDir <path-ke-game-portal>/games/moba --emptyOutDir false`; folder target berisi artefak produksi, bukan source TypeScript.
- **UI notes:** Grid/list katalog responsif, mobile-first. [Task #029] Badge gold "NO ADS" di pojok kiri-atas thumbnail kartu first-party (styling `.game-card__source` yang sudah ada, tanpa CSS baru); tab "No Ads Game" mengikuti styling `tab-btn` standar & ditempatkan antara "Trending" dan "Emulator".
- **Priority:** P0

### Feature: Sistem Clean URL & Dynamic SEO
- **User story:** Sebagai pengguna yang menemukan game via Google, saya ingin mengakses halaman game dengan URL bersih dan info relevan di hasil pencarian, sehingga saya percaya diri untuk klik dan bermain.
- **Acceptance criteria:**
  - [ ] URL game tanpa ekstensi `.html` — [AUDIT KODE — diperbarui Task #039/#041] bentuk kanonik adalah `/game?id={id}`; `/play/{id}/{slug}` dan `/game.html` hanya redirect legacy satu hop ke bentuk kanonik. `/game`, `/game/`, `/play`, dan `/play/` tanpa `id` → 301 `/`.
  - [ ] [Task #040/#041] Setiap halaman `/game?id={id}` memiliki konten SSR yang cukup unik untuk membedakannya dari game lain: breadcrumb `Beranda > {Kategori} > {Judul Game}`, deskripsi game + fokus/kontrol/tips sesuai kategori, fitur kategori, 150–250 kata konten paragraf terlihat (overview, cara bermain/kontrol, kategori), dan 4–6 link internal `<a href="/game?id=...">` yang memprioritaskan game sekategori. Canonical/title/meta description/`og:url`/JSON-LD `url` tetap konsisten dan hanya memuat parameter `id`.
  - [ ] Setiap halaman game punya meta title, meta description, dan canonical link yang diinjeksi dinamis sesuai game yang dimuat.
  - [ ] `robots.txt` mengizinkan indexing seluruh halaman game publik; [AUDIT KODE — BARU] `robots.txt` juga sudah mengarah ke `/sitemap.xml` dinamis yang di-generate `src/index.js`. [Task #040/#041] Sitemap hanya memuat `https://gimboot.com/` + URL `/game?id=` yang aktif dan resolve 200; ID yang sudah pensiun tidak boleh masuk sitemap; XML harus well-formed. `robots.txt` menambahkan `Disallow: /vendor/` tanpa memblokir `/play/` atau `/game`.
  - [ ] [GSC 2026-09-07 — BELUM TERPENUHI] Google Search Console Coverage report menunjukkan 2 masalah indexing aktif dengan validasi Gagal: "Halaman dengan pengalihan" (3 URL — varian `http://`/`/index.html` dari homepage) dan "Di-crawl - saat ini tidak diindeks" (16 URL — varian `/game.html?id=`/`/game?id=` yang seharusnya sudah 301 ke URL kanonik). [GSC 2026-12-01 — Task #039] Kontrak diubah: URL kanonik tunggal adalah `/game?id={id}`; `/play/*` dan `/game.html` hanya 301 satu hop; ID retired `gm-`/`gp-` → 410. Lihat changelog.md Task #020/#021/#032/#033/#039.
- **Business rules:** Meta tag dinamis wajib di-escape/disanitasi sebelum diinjeksi ke response HTML — [AUDIT KODE → diperbarui Task #039] khususnya pada `src/index.js` (rute `/share/:id`, `/game?id={id}`, redirect legacy `/play` & `/game.html` — bukan `functions/share/[id].js` yang non-aktif) yang membaca parameter dari URL — untuk mencegah XSS. Escaping diimplementasikan dan ditutup test otomatis (`src/index.test.js`).
- **UI notes:** Tidak ada UI baru; efek utama pada `<head>` dokumen.
- **Priority:** P0

### Feature: Viral Sharing & High Score System
- **User story:** Sebagai pemain yang memecahkan rekor pribadi, saya ingin merayakan pencapaian tersebut dan membagikannya ke media sosial, sehingga saya bisa menantang teman-teman.
- **Acceptance criteria:**
  - [ ] Saat skor melampaui rekor tersimpan di `localStorage`, animasi confetti dipicu otomatis oleh `ui-share.js`.
  - [ ] Tombol share memicu Web Share API dengan copywriting dinamis (menyebutkan nama game & skor).
  - [ ] Tersedia fallback (copy-to-clipboard/link manual) untuk browser tanpa dukungan Web Share API.
- **Business rules:** [AUDIT KODE — KOREKSI] Rekor tertinggi disimpan PER GAME secara terpisah di `localStorage` oleh masing-masing `games/{slug}/game.js` — BUKAN via `js/state.js`, yang pembacaan kodenya mengonfirmasi hanya mengelola favorit & recently-played. Ada pula rekor GLOBAL lintas game (`arcade-high-score-v1`, dikelola `js/pwa.js` via `window.postMessage`, termasuk dari game GamePix ter-embed) yang sebelumnya tidak tercatat. Tidak ada validasi skor sisi server (trade-off yang disengaja mengingat tidak ada backend stateful) — skor berpotensi dimanipulasi di sisi klien, dan ini diterima sebagai batasan produk saat ini, bukan bug.
- **UI notes:** Modal/toast perayaan rekor + tombol share, styling via `ui-share.css` konsisten lintas game.
- **Priority:** P0

### Feature: PWA (Progressive Web App)
- **User story:** Sebagai pengguna mobile yang sering bermain, saya ingin memasang Gimboot ke home screen dan tetap bisa mengakses game favorit secara offline, sehingga pengalaman terasa seperti aplikasi native.
- **Acceptance criteria:**
  - [ ] `manifest.json` valid dan lolos audit installability (Lighthouse PWA check).
  - [ ] `sw.js` meng-cache aset inti (shell portal + game yang pernah dimainkan) untuk akses offline.
  - [ ] Prompt instalasi (add-to-home-screen) dapat dipicu ulang dari UI (`js/pwa.js`). [AUDIT KODE — TEMUAN] Pembacaan penuh `js/pwa.js` dan pencarian menyeluruh di seluruh repo TIDAK menemukan kode `beforeinstallprompt`/install-prompt kustom apa pun — kriteria ini belum terpenuhi; instalasi PWA saat ini sepenuhnya mengandalkan perilaku bawaan browser dari `manifest.json`.
- **Business rules:** Update service worker wajib pakai strategi cache-busting/versioning agar pengguna tidak terjebak aset game versi lama setelah deploy baru.
- **UI notes:** Tombol "Install App" pada shell portal.
- **Priority:** P0

### Feature: Serverless API Backend
- **User story:** Sebagai bagian sistem, portal membutuhkan endpoint ringan untuk data katalog, pencarian, dan meta tag berbagi/pemutaran dinamis, sehingga fitur SEO dan viral sharing berjalan tanpa database.
- **Acceptance criteria:**
  - [ ] [AUDIT KODE — KOREKSI] `src/index.js` (`handleApiGames`, BUKAN `functions/api/games.js` yang non-aktif) mengembalikan metadata game (id, nama, slug/kategori, thumbnail, url, dimensi) dalam format JSON konsisten, gabungan game first-party + GameMonetize + GamePix.
  - [ ] `src/index.js` (`handleShareRoute`/`handlePlayRoute`, BUKAN `functions/share/[id].js` yang non-aktif) menghasilkan response dengan Open Graph tag sesuai parameter (game & skor) dari URL, tervalidasi lewat social-card debugger (mis. Facebook Sharing Debugger).
- **Business rules:** Seluruh endpoint read-only & stateless (tidak menulis ke storage apa pun); input dari URL/query wajib divalidasi & di-escape sebelum digunakan dalam response HTML untuk mencegah reflected XSS (sudah diimplementasikan). [DIJAWAB 2026-08-30] Response JSON `/api/games`/`/api/search` mengirim header `Access-Control-Allow-Origin: '*'` (wildcard) — developer memutuskan ini DITERIMA sebagai kebijakan yang sah untuk endpoint publik read-only ini; hard rule CORS di §8 sudah direvisi mengikuti keputusan ini, bukan kodenya yang diubah.
- **UI notes:** Tidak ada UI langsung — dikonsumsi oleh `js/catalog.js` dan tautan share/game.
- **Priority:** P0 (mendukung Fitur 2 & 3); [AUDIT KODE — KOREKSI] sub-fitur pencarian TIDAK lagi kandidat penurunan ke P1 — lihat catatan §3.1.

### Feature: Emulator Browser (EmulatorJS) [DIJAWAB 2026-09-12 — BARU]
- **User story:** Sebagai pengguna yang punya koleksi ROM/BIOS legal sendiri (dump cartridge sendiri atau game homebrew), saya ingin memainkannya langsung di browser tanpa install software emulator terpisah, sehingga saya bisa main game retro semudah main game lain di Gimboot.
- **Acceptance criteria:**
  - [ ] Halaman `/emulator` menyediakan pilihan sistem **[SCOPE CHANGE 2026-10-10 — Task #024]: dropdown SELURUH 35 sistem yang didukung EmulatorJS v4.2.3 (7 optgroup — Nintendo/Sony/Sega/Atari/Arcade/Computers/Other consoles), termasuk sistem ber-BIOS (BIOS opsional diunggah user, ditandai required/recommended)**, tombol upload ROM (+ upload BIOS bila relevan), lalu memuat game via EmulatorJS. (Scope awal 2026-09-12: 5 sistem tanpa BIOS — NES, SNES, GB/GBC/GBA, Genesis/Mega Drive.)
  - [ ] ROM & BIOS tidak pernah terkirim/di-upload ke server Gimboot dalam bentuk apa pun — diverifikasi manual (tab Network kosong dari request berisi file game) sebelum rilis.
  - [ ] Halaman berisi panduan cara pakai lengkap dari awal (pilih sistem → upload ROM/BIOS → kontrol & fullscreen → save state) sampai selesai, ditambah daftar sistem yang didukung.
  - [ ] Disclaimer & rujukan sumber ROM/BIOS legal (lihat blok wording di bawah) tampil sebagai teks statis di halaman — [DIJAWAB 2026-09-12] tanpa checkbox/acknowledgment interaktif.
  - [ ] Emulator (EmulatorJS) dirender di `emulator/runtime.html`, dimuat via iframe dari `emulator/index.html` — pola isolasi CSS/DOM sama seperti game lain (lihat `js/player.js`).
  - [ ] Save state EmulatorJS memakai IndexedDB bawaannya — tidak ada write ke server/API Gimboot mana pun.
  - [ ] Tab baru "Emulator" muncul sejajar tab kategori game lain di `tab-bar` (`js/catalog.js`).
- **Business rules:**
  - ROM & BIOS 100% tanggung jawab pengguna, ditangani 100% client-side (`File` → `postMessage` ke iframe → `URL.createObjectURL()` lokal di `emulator/runtime.html`; lihat §4.2 architectural decision #7). Gimboot tidak pernah menyimpan, meng-cache, atau meneruskan file ini ke pihak mana pun.
  - [HARD RULE, lihat §3.2 & §8] Gimboot tidak menautkan ke situs distribusi ROM/BIOS komersial berhak cipta dalam bentuk apa pun.
  - Core EmulatorJS di-self-host di `/vendor/emulatorjs/` (GPL-3.0, dipakai apa adanya tanpa modifikasi source) — bukan CDN resmi mereka, supaya CSP (`connect-src 'self'`) tidak perlu diubah.
  - **[SCOPE CHANGE 2026-10-10 — Task #024]** Sistem berbasis BIOS (PS1, Sega Saturn, PC-FX, 3DO, Amiga) kini MASUK di launch — BIOS diunggah user sendiri juga (sama seperti ROM), bukan disediakan Gimboot; UI menandai required (psx, segaSaturn, pcfx, 3do) / recommended (amiga).
  - **[REVISI AD-HOC 2026-10-11 — Task #026]** ROM size cap (client-side sanity cap, sebelumnya 128 MB tunggal untuk semua sistem) menjadi **per-sistem**: **PS1 (`psx`) = 999 MB, PSP (`psp`) = 2 GB**, 35 sistem lain tetap **128 MB**. Justifikasi: ukuran fisik disc PS1 (~700 MB) dan UMD PSP (~1.8 GB) melampaui cap lama sehingga file valid ditolak; cap tetap dipertahankan (bukan unlimited) sebagai client-side resource guard terhadap OOM browser. Divalidasi dua lapis konsisten — `emulator/emulator-ui.js` (tolak sebelum postMessage, pesan error menampilkan cap sistem aktif) + `emulator/runtime.html` (guard `maxRomSizeFor(core)` — defense-in-depth). Perilaku: ROM di bawah cap sistem diterima, di atas cap ditolak dengan pesan "File too large (max …)" berisi angka cap yang benar.
  - **[REVISI AD-HOC 2026-10-11 — Task #025]** Paragraf disclaimer di halaman `/emulator` (blockquote di `<section class="emu-disclaimer">`) diubah dari Bahasa Indonesia ke **bahasa Inggris** atas permintaan developer — mengaktifkan opsi "revisi bahasa = keputusan developer terpisah" yang sudah dinyatakan lebih dulu di changelog Task #022 (keputusan D7). Teks final yang dikirim di halaman:
    > This emulator only runs ROMs that you legally own. Gimboot does not provide, distribute, or endorse piracy. Make sure the ROMs you use come from copies you own yourself or from sources that legally distribute them. Some examples of legal homebrew ROM sources: itch.io, nesdoug.com, and Hagen's Alley.
    >
    Blok wording Indonesia di bawah TETAP berlaku sebagai panduan substansi (sumber sah, homebrew, public domain) — dokumen PRD sendiri tetap berbahasa Indonesia; yang dipakai ulang di halaman hanyalah paragraf disclaimer, kini dalam bahasa Inggris.
  - **Konten halaman "Cara Mendapatkan ROM & BIOS" (wording final, [DIJAWAB 2026-09-12]; lihat revisi ad-hoc 2026-10-11 di atas):**
    > Gimboot Emulator hanya menyediakan tool emulator (EmulatorJS) — kami tidak menghosting, menjual, atau membagikan file ROM atau BIOS apa pun. Kamu bertanggung jawab penuh atas legalitas file yang kamu unggah sendiri.
    >
    > ROM/BIOS yang sah untuk dipakai di sini:
    > - Dump dari cartridge/disc fisik yang kamu miliki sendiri (mis. pakai alat dumping seperti Retrode untuk cartridge, atau software ripping untuk disc yang kamu punya).
    > - Game homebrew — game orisinal buatan developer independen yang memang sengaja dirilis gratis atau bayar-seikhlasnya:
    >   - **itch.io** — cari tag "NES homebrew", "GBA homebrew", "SNES homebrew", dsb. Ada ratusan game orisinal, sebagian besar gratis/name-your-own-price, dan file ROM-nya legal diunduh langsung dari halaman game masing-masing pembuatnya.
    >   - **nesdoug.com** dan **Hagen's Alley** — blog komunitas berisi daftar & ulasan game homebrew NES yang bagus untuk menemukan judul rekomendasi; link unduhan tetap merujuk ke halaman resmi pembuat game/itch.io, bukan file di-hosting blog itu sendiri.
    > - ROM public domain/freeware yang penciptanya secara eksplisit merilis dengan lisensi terbuka (CC0, GPL, dsb.).
    >
    > Gimboot tidak menautkan ke situs ROM game komersial (Nintendo, Sega, Sony, dll.) dalam bentuk apa pun — mendistribusikan ROM tersebut tanpa izin melanggar hak cipta pemegangnya.
- **UI notes:** Tab nav sejajar kategori game (bukan link terpisah di header — [DIJAWAB 2026-09-12]); satu halaman `/emulator` untuk semua sistem di launch, tanpa landing page SEO per-sistem (`/emulator/nes`, dst. — ditunda, bisa direvisit di §3.3 Future Considerations bila traffic membenarkan).
- **Priority:** P1 — bukan MVP. **Gate implementasi/deploy [DIKONFIRMASI 2026-09-12]:** dikerjakan TERAKHIR, setelah seluruh hardening Task #013–#019 selesai — tidak paralel. Keputusan ini menggantikan tafsir sementara "paralel jika tidak mengganggu #017/#018" di draf 1.6.0 (lihat §10 poin 9 untuk riwayat).

## 6. Non-Functional Requirements

### 6.1 Performance & Scale
- Response time target: P95 < 200ms untuk edge function ([AUDIT KODE] rute `src/index.js` — `/api/games`, `/api/search`, `/share/:id`, `/game?id={id}`, redirect legacy `/play`/`/game.html`) [ASSUMED, wajar untuk beban kerja Cloudflare Workers].
- Concurrent users (initial): puluhan–ratusan pengguna aktif di bulan pertama [ASSUMED — belum ada baseline traffic yang disebutkan].
- Concurrent users (6-month target): 10.000+ (dari brief). **Keputusan (dikonfirmasi developer):** Simple Mode berlaku untuk kondisi saat ini (traffic jauh di bawah 10.000); begitu traffic actual mendekati/melewati 10.000 pengguna serentak, standard scaling rigor wajib diterapkan (load testing formal, review kapasitas Cloudflare Functions, evaluasi ulang strategi caching). Usulan tambahan [ASSUMED]: pasang monitoring/alert early-warning di ~70–80% dari ambang (7.000–8.000 pengguna serentak) via Cloudflare Analytics, agar transisi ke scaling rigor tidak reaktif di detik-detik terakhir.

### 6.2 Security
- Auth standard: none (tanpa login, sesuai Out-of-Scope).
- JWT algorithm / Password hashing: omit (tidak ada akun/otentikasi).
- PII handling: Tidak ada PII yang dikumpulkan — `localStorage` hanya menyimpan skor & preferensi lokal per perangkat.
- Error tracking PII policy: pastikan Cloudflare Workers Logs tidak mencatat parameter URL yang berpotensi memuat data pengguna (mis. teks share kustom, bila ada di masa depan).
- Session: omit (tidak ada sesi login).
- Brute force protection: omit (tidak ada auth untuk dibobol); disarankan tetap ada rate-limiting dasar pada `/api/search` untuk mencegah abuse/scraping berlebihan.
- Secret rotation strategy: Belum relevan saat ini (belum ada secret aktif) [ASSUMED]; begitu ada kredensial pihak ketiga (mis. GameMonetize), rotasi wajib via Cloudflare environment variable ([AUDIT KODE] bukan spesifik "Cloudflare Pages" — proyek ini deploy sebagai Worker), bukan hardcode.

### 6.3 Scalability
- Growth expectation: 10.000+ pengguna serentak dalam 6 bulan pertama (dari brief).
- Scaling strategy: auto-scale penuh via edge Cloudflare untuk kondisi saat ini (Simple Mode); rencana scaling formal disiapkan begitu traffic mendekati ambang 10.000 (lihat §6.1).
- Caching: Cloudflare CDN edge cache untuk seluruh aset statis (games, css, js) + Service Worker untuk offline; tidak ada cache layer terpisah (Redis) karena tidak dibutuhkan.
- DB scaling: tidak berlaku (tanpa database).

### 6.4 Compliance
- Standards: WCAG 2.1 AA disarankan namun bukan prioritas MVP saat ini [ASSUMED, selaras skala proyek solo/indie] — dapat direvisit bila basis pengguna tumbuh signifikan.
- Regulations: none — tidak ada pengumpulan PII/akun sehingga UU PDP Indonesia tidak relevan langsung pada versi saat ini (evaluasi ulang bila di masa depan ditambahkan akun/leaderboard berbasis identitas).

### 6.5 Observability
- **Logging:** Cloudflare Workers Logs (bawaan) — dari brief. [AUDIT KODE] disebut "Pages/Workers Logs" di draf sebelumnya — dikonfirmasi Workers, bukan Pages, untuk proyek ini.
- **Log levels:** [ASSUMED] ERROR & WARN di production; hindari logging verbose demi performa edge function.
- **Error tracking / crash reporting:** Browser Console (sisi klien) + Cloudflare Dashboard (Worker) — dari brief; tidak ada Sentry/pihak ketiga.
- **Metrics:** Cloudflare Analytics bawaan — gratis, tanpa setup tambahan [ASSUMED].
- **Alerting:** Cloudflare standard uptime/error rate alerts, opsional (dari brief).
- **Health endpoints:** [ASSUMED/usulan] `GET /api/health` disarankan. [AUDIT KODE] Karena `functions/` tidak aktif pada model deploy saat ini, endpoint ini seharusnya ditambahkan sebagai route baru di `src/index.js`, bukan file terpisah — untuk memonitor ketersediaan API/share/game secara terpisah dari aset statis (yang selalu tersedia via CDN); non-orchestrated (bukan container).

## 7. Environment & Configuration
- **Environments:** dev (`wrangler dev` lokal) / preview / prod (branch production). [DIJAWAB 2026-08-30] Dikonfirmasi developer: mekanisme CI/CD adalah **Cloudflare Workers Builds** (produk Git-integration Cloudflare khusus Workers, bukan "Cloudflare Pages Preview Deployment" seperti draf sebelumnya) — preview deployment mengikuti mekanisme bawaan Workers Builds tersebut.
- **Required env vars:** Belum ada secret aktif per brief; env var baru (mis. site ID GameMonetize) ditambahkan via Cloudflare dashboard begitu dibutuhkan [ASSUMED/deferred].
- **Feature flags:** none disebutkan.
- **CI/CD:** [DIJAWAB 2026-08-30] **Cloudflare Workers Builds** — dikonfirmasi developer. BUKAN "Cloudflare Pages Git integration" (produk berbeda, khusus Pages) dan bukan CI eksternal (GitHub Actions dsb.).
- **CI secret masking:** Dikelola via Cloudflare environment variables (terenkripsi bawaan platform Workers Builds).
- **Container secret handling:** omit (bukan container-based).
- **Deployment / distribution command:** [AUDIT KODE — KOREKSI] Perintah manual/definitif dikonfirmasi `wrangler.toml`: `npx wrangler deploy`. `wrangler pages deploy` TIDAK berlaku untuk konfigurasi ini (bukan sekadar "jalur darurat" seperti draf sebelumnya — perintah ini secara eksplisit dinyatakan tidak cocok oleh komentar di `wrangler.toml` sendiri). Auto-deploy saat push/merge berjalan lewat Cloudflare Workers Builds.
- **Application versioning strategy:** Semver (MAJOR.MINOR.PATCH) [ASSUMED — selaras tahap Changelog pada Vibe Coding Flow].
- **Version tag/build-number format:** `vX.Y.Z` [ASSUMED].
- **Release trigger:** [DIJAWAB 2026-08-30] Auto-deploy saat push/merge ke branch production via Cloudflare Workers Builds.
- **Backup strategy:** Version control Git (dari brief) — seluruh source code; tidak ada backup database (tidak berlaku).
- **Backup retention:** mengikuti riwayat commit Git.
- **RTO / RPO:** RTO < 5 menit (redeploy otomatis via Git → Worker, atau `wrangler rollback` manual — lihat di bawah); RPO N/A (tanpa database terpusat, dari brief).
- **Rollback / update-channel strategy:** [AUDIT KODE — KOREKSI, diverifikasi ke dokumentasi Cloudflare Workers terkini] BUKAN "via Cloudflare Pages dashboard". Untuk Worker: `wrangler rollback` (CLI, rollback instan ke version sebelumnya) atau via Cloudflare dashboard (Workers & Pages → pilih Worker → tab Deployments → menu titik-tiga pada versi tujuan → Rollback).

## 8. Constraints & Anti-patterns

### Technical Constraints
- Tidak boleh menggunakan library game engine eksternal (Phaser, PixiJS, dll.) — hard constraint eksplisit.
- Harus berjalan sesuai batasan runtime Cloudflare Workers (tanpa akses penuh Node.js API seperti `fs`; gunakan Web API standar).
- Harus patuh kebijakan Autoplay browser modern untuk BGM berbasis Web Audio API (audio context perlu dipicu oleh user-gesture).

### Forbidden Patterns
- Tidak ada dependency ke database/ORM apa pun (sesuai Database: none).
- Tidak boleh menginjeksi parameter URL/query ke HTML/meta tag response tanpa escaping — risiko XSS. [AUDIT KODE — diperbarui Task #039] Rute yang relevan saat ini: `src/index.js` (`/share/:id`, `/game?id={id}`, redirect legacy `/play` & `/game.html`) — bukan `functions/share/[id].js` yang non-aktif; sudah diimplementasikan di kode dan ditutup test otomatis.
- Tidak boleh memutar audio (Web Audio API) tanpa interaksi pengguna eksplisit terlebih dahulu.
- Tidak boleh menambah library/aset yang signifikan menambah ukuran bundel tanpa evaluasi dampak performa. [AUDIT KODE] `favicon.svg` (742 KB, tidak terpakai) berpotensi melanggar prinsip ini jika suatu saat tanpa sengaja ter-link — lihat §4.2 & §10.
- Tidak boleh menyimpan kredensial/API key pihak ketiga (mis. GameMonetize) di source code — gunakan Cloudflare environment variable ([AUDIT KODE] bukan spesifik "Cloudflare Pages").
- Tidak boleh mengandalkan `localStorage` sebagai sumber kebenaran terverifikasi untuk fitur kompetitif publik (leaderboard global) di masa depan — perlu backend bila suatu saat dibutuhkan.
- Hindari CORS wildcard (`*`) pada endpoint yang mengharuskan otentikasi atau mengubah state. [DIJAWAB 2026-08-30 — HARD RULE DIREVISI] `src/index.js` mengirim `Access-Control-Allow-Origin: '*'` pada `/api/games` dan `/api/search`; developer memutuskan ini DITERIMA sebagai kebijakan yang sah, karena keduanya publik, read-only, tanpa data sensitif/otentikasi. Aturan sebelumnya ("hindari wildcard pada `functions/api/`") direvisi menjadi: wildcard boleh untuk endpoint publik read-only seperti ini; wildcard TETAP dilarang untuk endpoint apa pun di masa depan yang butuh otentikasi atau menulis state.
- [DIJAWAB 2026-09-12 — HARD RULE, fitur Emulator] Dilarang menautkan (link) atau menyematkan (embed) ke situs distribusi ROM/BIOS konsol berhak cipta tanpa lisensi, termasuk namun tidak terbatas pada romsgames.net, romsfun.com, retrostic.com. Emulator (EmulatorJS) hanya boleh menerima ROM/BIOS via upload lokal pengguna (`<input type="file">`), tidak pernah lewat URL yang di-hardcode ke situs distribusi ROM. Rujukan yang DIIZINKAN: platform homebrew resmi (itch.io) dan blog kurasi komunitas homebrew (nesdoug.com, Hagen's Alley) — lihat §5 untuk wording final.
- Modifikasi source code EmulatorJS sendiri (bukan sekadar include/self-host apa adanya) tunduk pada copyleft GPL-3.0 — hindari fork/modifikasi kecuali sudah dievaluasi implikasi lisensinya.

### Known Third-Party Limitations
- GameMonetize sempat menolak pengajuan portal ini sebelumnya, yang menjadi alasan ditambahkannya game first-party (termasuk Kicau Mania). Saat menambah game baru atau resubmit ke ad network, pastikan rasio konten orisinal tetap memadai agar tidak ditolak ulang. [DIJAWAB 2026-09-12 — relevan untuk fitur Emulator] Kebijakan program AdSense/Ad Manager (ads.txt Gimboot mencantumkan sertifikasi `pub-xxxx, DIRECT, f08c47fec0942fa0`) secara eksplisit melarang situs yang memfasilitasi unduhan konten berhak cipta tanpa izin — pelanggaran ini berisiko men-suspend seluruh akun iklan, bukan cuma satu halaman. Ini alasan utama hard rule "tanpa link ROM/BIOS pihak ketiga" di atas, di luar risiko hak cipta itu sendiri.
- Rate limit/kebijakan spesifik GameMonetize/GamePix lainnya belum dicantumkan di brief — ini pengingat untuk dicek manual ke dokumentasi resmi sebelum integrasi lanjutan, bukan keputusan yang perlu dijawab di sini.

### Security Hard Rules
- Tidak ada secret di source code (bila ada API key ads di masa depan) — gunakan Cloudflare environment variables. [AUDIT KODE] `.gitignore` saat ini belum punya pola `.env`/`*.pem`/`*.key`/`*.p12`/`secrets/` — aturan ini belum ditegakkan secara teknis, lihat changelog Task #001.
- CORS boleh wildcard (`*`) HANYA pada endpoint publik, read-only, tanpa otentikasi (`/api/games`, `/api/search`) — [DIJAWAB 2026-08-30] direvisi dari larangan total sebelumnya, atas keputusan developer. Wildcard tetap dilarang untuk endpoint apa pun yang butuh otentikasi atau menulis state.
- Seluruh output dinamis (terutama rute `/share/:id`, `/game?id={id}`, redirect legacy `/play` & `/game.html` di `src/index.js` — [AUDIT KODE] bukan `functions/share/[id].js` yang non-aktif) wajib melalui output encoding/sanitasi sebelum dikembalikan sebagai HTML — sudah diimplementasikan di kode dan ditutup test otomatis.

## 9. Development Phases

| Phase | Name | Focus | Applies when | Status saat ini (dari struktur repo) |
|---|---|---|---|---|
| Phase 1 | Foundation | Scaffolding, CI/CD, logging init, health endpoint, env var validation | Always | `wrangler.toml`, `_headers`, `manifest.json`, `sw.js` sudah ada. [DIJAWAB 2026-08-30] CI/CD dikonfirmasi via Cloudflare Workers Builds (bukan "Cloudflare Pages Git integration"). Health endpoint (`/api/health`) belum ada — akan jadi route baru di `src/index.js`, bukan file `functions/`. **Prasyarat tambahan (dikonfirmasi developer):** audit clean-code WAJIB selesai di fase ini sebelum Phase 3+ dilanjutkan — kini mencakup eksekusi penghapusan `functions/api/*`/`functions/share/[id].js` (dikonfirmasi dihapus), pemasangan `favicon.svg` yang benar (dikonfirmasi dipakai, isi & wiring perlu diverifikasi), dan sinkronisasi roster game first-party di `src/index.js` (keempat game dikonfirmasi aktif) — lihat changelog Task #002. |
| Phase 2 | Domain & Data | Models, migrations | §4.5 Database ≠ "none" | Tidak berlaku (Database: none) |
| Phase 3 | Core Features | P0 features + unit test | Always | [DIJAWAB 2026-08-30] Keempat game first-party (Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania) dikonfirmasi developer selesai & aktif; `src/index.js` masih perlu disinkronkan agar mengenali keempatnya (lihat changelog Task #002). Katalog yang tampil ke pengguna sudah lebih besar dari 4 judul berkat agregasi GameMonetize/GamePix. Unit test untuk modul (`js/`, `src/index.js` — bukan `functions/` yang akan dihapus) masih perlu disiapkan (lihat §4.3). |
| Phase 4 | Integration | Third-party API + circuit breaker + webhook signature | §4.1 lists third-party services | `ads.txt` untuk GameMonetize/GamePix sudah ada. [DIJAWAB 2026-08-30] Dikonfirmasi developer: dibutuhkan unit monetisasi terpisah (ad-script) yang memang belum dibangun — bukan sekadar pengujian atas fetch feed katalog yang sudah ada di `src/index.js` (yang sudah punya fallback per-sumber via `Promise.allSettled` + cache edge 30 menit, dan tetap dipertahankan sebagai fitur tersendiri). Lihat changelog Task #011. |
| Phase 5 | UI/UX | Screens/components + XSS/output encoding + SRI | Project Shape has UI | `css/style.css` & `games/shared/ui-share.css` sudah ada. [AUDIT KODE] Output encoding sudah diverifikasi diimplementasikan pada `src/index.js` (bukan `functions/share/[id].js` yang akan dihapus); yang masih perlu adalah test otomatis yang membuktikannya. |
| Phase 6 | Testing & QA | Integration + E2E + coverage check | Always | Belum ada test file terlihat pada struktur — pendekatan di §4.3 (node --test/Vitest) belum diimplementasikan |
| Phase 7 | Deployment | Varian per shape | Always | [DIJAWAB 2026-08-30] CI/CD dikonfirmasi via Cloudflare Workers Builds (bukan "Cloudflare Pages Git integration"). Simple Mode berlaku sampai traffic mendekati 10.000 pengguna serentak; canary/staged-rollout formal (di luar preview deployment bawaan Workers Builds) baru wajib diterapkan begitu ambang itu terlampaui (lihat §6.1). |
| Phase 8 | SEO & Post-Launch Maintenance | Perbaikan indexing/SEO pasca-launch berdasarkan data monitoring nyata (bukan audit kode) | Muncul saat monitoring (mis. GSC) menemukan masalah | Task #020 & #021 (fix GSC "Halaman dengan pengalihan" dan "Di-crawl - saat ini tidak diindeks") — keduanya ✅ selesai 2026-09-09. |
| Phase 9 | New Feature: Emulator | Fitur baru di luar loop katalog/sharing/SEO inti — EmulatorJS, lihat §5 | Ditambahkan 2026-09-12 | [DIKONFIRMASI 2026-09-12] Spesifikasi selesai (§5); implementasi belum dimulai. **Dikerjakan TERAKHIR** — setelah seluruh Task #013–#019 (Phase 6–7) selesai, tanpa paralel. Lihat changelog Task #022. |

## 10. Open Questions

Tidak ada open question yang tersisa. Keenam item [DECISION NEEDED] dari v1.3.0 sudah dijawab developer pada 2026-08-30, langsung di file ini. Dicatat di sini untuk riwayat (detail & konsekuensi masing-masing sudah disebar ke bagian terkait di atas, ditandai "[DIJAWAB 2026-08-30]"):

1. **Roster game first-party** → Dijawab: keempat game (Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania) masih aktif. Tindak lanjut kode: `src/index.js` perlu disinkronkan agar `LOCAL_GAMES`-nya mencakup keempatnya, bukan hanya Kicau Mania — dicatat di changelog Task #002.
2. **Nasib `functions/api/games.js`, `functions/api/search.js`, `functions/share/[id].js`** → Dijawab: dihapus (clean code); dicatat di changelog Task #002.
3. **`favicon.svg` vs `.avicon.svg`** → Dijawab: `favicon.svg` yang dipakai sebagai favicon resmi. Tindak lanjut kode: isi filenya saat ini belum cocok dengan desain ikon yang dimaksud dan belum direferensikan di HTML/manifest manapun — perlu diverifikasi & dipasang; `.avicon.svg` jadi kandidat dihapus. Dicatat di changelog Task #002.
4. **CORS wildcard pada `/api/games` & `/api/search`** → Dijawab: hard rule CORS di §8 yang direvisi (wildcard diterima untuk endpoint publik read-only ini), bukan kodenya yang diubah.
5. **Cakupan Task #011** → Dijawab: yang dimaksud adalah unit monetisasi/ad-script terpisah yang memang belum dibangun. Scope & acceptance criteria Task #011 di changelog diperbarui mengikuti jawaban ini.
6. **Mekanisme CI/CD persis** → Dijawab: Cloudflare Workers Builds.

Tidak ada pertanyaan baru yang muncul dari proses menjawab keenam poin di atas. Bila developer menemukan pertanyaan baru pada revisi berikutnya, tuliskan di bagian ini mengikuti format [DECISION NEEDED] seperti sebelumnya.

**Status:** Dokumen ini mencerminkan roster enam game first-party saat ini, termasuk Moba DOTA (Task #031). Beberapa tindak lanjut historis lain tetap dilacak di `changelog.md`; entri Task #031 memperbarui knowledge dan dokumentasi developer untuk integrasi game.

### Ronde 2026-09-12 — Fitur Emulator Browser (EmulatorJS)

9 pertanyaan diajukan sebelum spesifikasi fitur Emulator disusun (lihat §5); developer menjawab langsung di chat (bukan di file ini seperti ronde 2026-08-30) — jawaban & konsekuensinya sudah disebar ke §3, §4, §5, §8, §9, ditandai "[DIJAWAB 2026-09-12]". Dicatat di sini untuk riwayat:

1. **Hosting core EmulatorJS** → Self-host di `/vendor/emulatorjs/`, bukan CDN resmi mereka. → §4.1.
2. **BIOS untuk sistem yang membutuhkannya (PS1/Saturn/dll.)** → Diunggah user sendiri, sama seperti ROM; sistem ini di-exclude dari launch. → §5.
3. **Wording halaman "cara dapat ROM"** → Wording lengkap + rujukan sumber legal (bukan disclaimer generik saja). → §5.
4. **Disclaimer/acknowledgment sebelum emulator dipakai** → Teks statis, tanpa checkbox interaktif. → §5.
5. **Self-host vs CDN EmulatorJS** → Self-host (menguatkan jawaban #1). → §4.1.
6. **Render emulator: DOM langsung atau iframe?** → Iframe, mengikuti pola isolasi yang sudah dipakai semua game lain. → §4.2 (architectural decision #7), §5.
7. **Nav placement** → Tab baru sejajar kategori game di `tab-bar`, bukan link terpisah di header. → §5.
8. **Programmatic SEO per-sistem** (`/emulator/nes`, dst.) → Belum — satu halaman `/emulator` dulu untuk launch. → §5.
9. **Sequencing vs Task #013–#019 (hardening)** → Jawaban awal developer ambigu: *"tunggu hardening, jika hardening tidak terimpact, kalau terimpact jalankan emulator terlebih dahulu."* Tafsir sementara yang sempat dipakai: paralel jika tidak mengganggu Task #017/#018. **[DIKONFIRMASI 2026-09-12 — FINAL]** Developer memperjelas langsung: *"agar tidak ada ambigu, maka fitur emulator dikerjakan terakhir, setelah hardening."* Jadi: TIDAK ada pengerjaan paralel dalam bentuk apa pun — Emulator (Task #022) dimulai hanya setelah seluruh Task #013–#019 selesai. → §3.1, §5, §9 Phase 9, `changelog.md` Task #022 (Dependencies diperbarui mencakup Task #013–#019 lengkap).

Catatan tambahan (bukan pertanyaan bernomor, dari request awal developer sebelum sesi tanya-jawab): permintaan awal untuk menyertakan link download ROM ke romsgames.net/romsfun.com/retrostic.com DITOLAK — ketiganya mendistribusikan ROM komersial berhak cipta tanpa lisensi. Lihat §3.2 & §8 untuk hard rule yang dihasilkan, dan §5 untuk rujukan homebrew legal sebagai gantinya (disetujui developer sebagai pengganti).

**Status ronde ini:** 9 dari 9 item terjawab final, tidak ada [DECISION NEEDED] yang tersisa untuk fitur Emulator. `knowledge.md` diperbarui paralel ke v1.6.1; `changelog.md` ke v1.0.20 dengan Dependencies Task #022 diperbarui.

## 11. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-08-28 | Banu | Draf awal — PRD retroaktif untuk Gimboot (proyek sudah berjalan), disusun dari brief developer + struktur repo existing |
| 1.1.0 | 2026-08-28 | Banu | Jawaban Open Questions v1.0.0 diintegrasikan: 4 game dikonfirmasi lengkap & live, CI/CD via Cloudflare Pages Git integration, Simple Mode dibatasi berlaku sampai traffic <10.000, `src/index.js` dikonfirmasi aktif, `flow_compatibility` tetap di family tag v1.7. Item [DECISION NEEDED] berisiko rendah lainnya (formatter, linter, response envelope, error format, compliance, metrics, versioning, dll.) diselesaikan sebagai [ASSUMED] dengan default standar. 1 pertanyaan baru diajukan (jadwal audit clean-code). |
| 1.2.0 | 2026-08-28 | Banu | Audit clean-code dikonfirmasi dijalankan di Phase 1 (Foundation), wajib selesai sebelum fitur baru dilanjutkan (lihat §9). Seluruh Open Questions terselesaikan — status dokumen naik ke `ready`, siap dilanjutkan ke Prompt 01 (Knowledge extraction). |
| 1.3.0 | 2026-08-28 | Banu (via audit Claude atas `game-portal-main.zip`) | Audit langsung terhadap source code menemukan beberapa klaim teknis v1.2.0 sudah tidak sesuai kode berjalan: model deploy aktual adalah Cloudflare Worker + static assets (bukan Pages Functions); `functions/api/*`/`functions/share/[id].js` non-aktif; GameMonetize/GamePix juga berperan sebagai sumber katalog live (bukan hanya ad network); rute baru `/play/:id/:slug`, `/game`, `/sitemap.xml` sebelumnya tidak tercatat; CORS wildcard ditemukan di `/api/games`/`/api/search`; roster game first-party tidak konsisten antar `js/config.js` dan `src/index.js`; `js/state.js` tidak menyimpan skor (hanya favorit/recently-played); tidak ditemukan kode install-prompt PWA. Enam item baru ditambahkan ke §10 Open Questions sebagai [DECISION NEEDED]. `knowledge.md` diperbarui paralel ke v1.1.0; `changelog.md` diperbarui ke v1.1.0 dengan koreksi target file pada task-task yang terdampak. |
| 1.4.0 | 2026-08-30 | Banu | Keenam [DECISION NEEDED] dari §10 v1.3.0 dijawab langsung di file PRD: (1) keempat game first-party dikonfirmasi aktif; (2) `functions/api/*`/`functions/share/[id].js` dikonfirmasi dihapus; (3) `favicon.svg` dikonfirmasi sebagai favicon resmi; (4) hard rule CORS di §8 direvisi untuk mengizinkan wildcard pada endpoint publik read-only; (5) Task #011 dikonfirmasi butuh unit monetisasi/ad-script terpisah yang belum dibangun; (6) CI/CD dikonfirmasi Cloudflare Workers Builds. Jawaban disebar ke §1, §4.2, §5, §7, §8, §9; §10 tidak memuat pertanyaan baru. `knowledge.md` diperbarui paralel ke v1.2.0; `changelog.md` diperbarui ke v1.2.0 dengan task-task terkait disesuaikan. |
| 1.5.0 | 2026-09-07 | Banu (dari laporan Google Search Console) | Laporan GSC Coverage (2026-09-07) menemukan 2 masalah Page Indexing aktif dengan validasi Gagal: "Halaman dengan pengalihan" (3 URL homepage) dan "Di-crawl - saat ini tidak diindeks" (16 URL varian `/game.html?id=`/`/game?id=`). Kriteria acceptance fitur "Sistem Clean URL & Dynamic SEO" (§5) ditandai belum sepenuhnya terpenuhi. Temuan kedua berkontradiksi dengan dokumentasi redirect `game.html` → `/game` yang sudah ada — perlu verifikasi kode langsung. `knowledge.md` diperbarui paralel ke v1.5.0; `changelog.md` ke v1.0.9 dengan Task #020 dan #021 ditambahkan ke [NEXT TASKS] (Phase 8 — SEO & Post-Launch Maintenance, fase baru). |
| 1.6.0 | 2026-09-12 | Banu (via sesi planning Claude) | Fitur baru **Emulator Browser (EmulatorJS)** ditambahkan: request awal developer untuk link download ROM ke romsgames.net/romsfun.com/retrostic.com DITOLAK (distribusi ROM komersial tanpa lisensi); scope diarahkan ke emulator-only dengan ROM/BIOS 100% upload klien. 9 pertanyaan diajukan & dijawab developer di chat sebelum spesifikasi disusun (log lengkap di §10 Ronde 2026-09-12) — mencakup self-host EmulatorJS (`/vendor/emulatorjs/`, GPL-3.0), isolasi iframe + transfer `File` via `postMessage`, scope sistem (BIOS-free dulu), wording halaman ROM/BIOS lengkap dengan rujukan homebrew legal (itch.io, nesdoug.com, Hagen's Alley), nav placement, dan sequencing vs hardening Task #013–#019 (1 item masih perlu konfirmasi ulang — lihat §10 poin #9). Perubahan disebar ke §3.1, §3.2, §4.1, §4.2, §5 (feature spec baru), §8, §9 (Phase 9 baru). `knowledge.md` diperbarui paralel ke v1.6.0; `changelog.md` ke v1.0.19 dengan Task #022 ditambahkan ke [NEXT TASKS]. |
| 1.6.1 | 2026-09-12 | Banu | Menyelesaikan satu-satunya [DECISION NEEDED] tersisa dari v1.6.0 (§10 poin 9): developer mengonfirmasi Emulator dikerjakan TERAKHIR, setelah seluruh hardening Task #013–#019 selesai (bukan paralel seperti tafsir sementara sebelumnya). Diperbarui: §3.1 (gating note), §5 (Priority/gate), §9 Phase 9, §10 poin 9 (status final). `knowledge.md` ke v1.6.1; `changelog.md` ke v1.0.20 dengan `Dependencies` Task #022 diperluas mencakup Task #013–#019 penuh. |
| 1.6.2 | 2026-10-10 | Banu | Scope-change Task #024: emulator di-expand dari 5 sistem launch ke SELURUH 35 sistem EmulatorJS v4.2.3 (dropdown ter-group 7 optgroup, BIOS required/recommended, COOP/COEP cross-origin isolation path-scoped, vendor 102 MB). Ditandai "[SCOPE CHANGE 2026-10-10]" di §1/§5. `knowledge.md` ke v1.6.8; `changelog.md` ke v1.0.30. |
| 1.6.3 | 2026-10-11 | Banu | Revisi ad-hoc Task #025: paragraf disclaimer emulator diterjemahkan ke bahasa Inggris (opsi revisi bahasa dari D7 Task #022 diaktifkan). Ditandai "[REVISI AD-HOC 2026-10-11]" di §5. `knowledge.md` ke v1.6.9; `changelog.md` ke v1.0.31. |
| 1.6.4 | 2026-10-11 | Banu | Revisi ad-hoc Task #026: ROM size cap emulator menjadi per-sistem — PS1 (`psx`) 999 MB, PSP (`psp`) 2 GB, 35 sistem lain tetap 128 MB (sebelumnya 128 MB tunggal untuk semua sistem, menolak file PS1/PSP valid berukuran disc penuh). Divalidasi dua lapis (`emulator-ui.js` + `runtime.html`). Ditandai "[REVISI AD-HOC 2026-10-11 — Task #026]" di §5. `knowledge.md` ke v1.6.10; `changelog.md` ke v1.0.32. |
| 1.6.5 | 2026-10-13 | Banu | Pencatatan Task #027 (NEXT — belum diimplementasikan): integrasi game Solitaire hasil porting repo pribadi `github.com/farisi55/solitaire-puter` sebagai game first-party ke-5 di `games/solitaire/`, mengikuti pola folder yang ada (§4.2) dengan adaptasi CSP Gimboot (hapus dependensi CDN sumber; Tailwind CDN/lucide/Google Fonts/Puter runtime diganti inline SVG + system fonts + Web Audio API lokal). Roster first-party akan jadi 5 game; pendaftaran di `js/config.js`, `src/index.js`, `games/shared/ui-share.js`, `eslint.config.js` + penyesuaian E2E. Ditandai "[NEXT — Task #027]" di §4.2. `knowledge.md` ke v1.6.11; `changelog.md` ke v1.0.33. |
| 1.6.6 | 2026-10-13 | Banu | Task #027 DIEKSEKUSI: Solitaire (Klondike) terintegrasi penuh sebagai game first-party ke-5 di `games/solitaire/` — dimainkan via `/play/local-solitaire/solitaire`, tampil di grid katalog (kategori baru `Cards`), masuk `/sitemap.xml` + `/share/:id`. Seluruh dependensi CDN sumber dihapus sesuai rencana; temuan tambahan saat implementasi: Worker CSP non-emulator (`style-src-attr 'none'`) mewajibkan gaya kartu/stock berupa class CSS, bukan atribut `style` inline. Roster first-party kini 5 game (§4.2 diperbarui). `knowledge.md` ke v1.6.12; `changelog.md` ke v1.0.34. |
| 1.6.7 | 2026-10-14 | Banu | Task #028 (ad-hoc, permintaan developer): Rework Solitaire menjadi salinan setia repo sumber `github.com/farisi55/solitaire-puter` — smoke-test Task #027 menunjukkan kartu tidak playable & beda dari sumber; akar masalah: port awal ditulis ulang total (render SVG datar + click-to-select + layout hardcoded) menggantikan arsitektur asli (DOM flip-3D + drag-and-drop + layout dinamis). Instruksi: salin kode dulu, pastikan sama, baru adaptasi. `sound.js` kembali byte-identik sumber; adaptasi tetap: hapus 4 CDN, ikon lucide inline, font system stack, blok integrasi gimboot + stat Best di win modal. **Koreksi temuan CSP Task #027: `style-src-attr 'none'` hanya memblokir atribut `style="..."` markup — manipulasi CSSOM `el.style.*` TIDAK diblokir (0 violation terverifikasi); klausul "tanpa atribut style inline = wajib class CSS" di-revisi (§4.2 & §5 diperbarui).** `package.json` += script `"dev": "wrangler dev"`. `knowledge.md` ke v1.6.13; `changelog.md` ke v1.0.35. |
| 1.6.8 | 2026-10-14 | Banu | Task #029 (ad-hoc, permintaan developer via screenshot UI): (1) Badge kartu game first-party **"BUATAN SENDIRI" → "NO ADS"** — field `source` di LOCAL_GAMES (`js/config.js` + mirror `src/index.js`) diubah ke `'No Ads'`, ditandai `[DIIMPLEMENTASIKAN Task #029]` di §5 acceptance + UI notes Katalog (feed remote tanpa field `source` → badge hanya di game lokal); (2) Tab katalog baru **"No Ads Game"** di `tab-bar`, ditempatkan tepat sebelum tab "Emulator" (§5 acceptance + UI notes) — isinya hanya 5 game folder `games/` (filter prefix id `local-` di `js/catalog.js`, `canLoadMore` dikecualikan, search tetap berlaku), game first-party tetap tampil di tab All. `knowledge.md` ke v1.6.14; `changelog.md` ke v1.0.36. |
| 1.6.9 | 2026-10-17 | Banu | Task #031 (ad-hoc): game keenam Moba DOTA diintegrasikan dari repo `realm-siege-3d` sebagai build Vite/React/Three.js di `games/moba/` dengan Draco decoder dan thumbnail lokal; `local-moba` kategori MOBA (1280×720, No Ads) didaftarkan di kedua `LOCAL_GAMES`, tes canonical `/play/local-moba/moba-dota` ditambahkan. Nama berubah dari Realm Siege 3D ke Moba DOTA pada katalog, metadata/build, thumbnail, menu dan loading game. §1, §3–§5 diperbarui untuk roster enam game, arsitektur Three.js sebagai pengecualian Canvas, serta instruksi build; `knowledge.md` v1.6.16, `changelog.md` v1.0.38. |
| 1.6.10 | 2026-12-01 | Banu | Task #039 (ad-hoc, GSC remediation v3): URL game kanonik dibalik dari `/play/:id/:slug` menjadi **`/game?id={id}`**. `/play/:id/*` dan `/game.html` kini hanya redirect legacy satu hop; `/game` dengan parameter ekstra juga 301 ke bentuk kanonik. `/game?id={id}` dirender SSR penuh (title, description, canonical, robots, OG/Twitter, JSON-LD, konten + related links). ID third-party retired `gm-`/`gp-` → 410 `noindex, follow`; ID tak dikenal lain → 404; feed outage → 503. Sitemap hanya root + `/game?id=`. §3.1, §4.2, §5, §8 diperbarui; `knowledge.md` v1.6.24, `changelog.md` v1.0.46. |
| 1.6.11 | 2026-12-03 | Banu | Task #040 (ad-hoc, GSC duplicate canonical): `gm-92906` masih aktif di feed, jadi halaman 200-nya diperkuat dengan konten SSR unik — delapan profil kategori menghasilkan breadcrumb `Beranda > Kategori > Game`, fokus/kontrol/tips, fitur, dan meta description yang berbeda; blok related dibatasi 4–6 link internal dan memprioritaskan kategori yang sama. Sitemap dinamis memakai window katalog yang sama dengan resolver dan hanya memuat game aktif dengan `id`/`title`/`url` valid. Jalur 410/404/503 tidak berubah. §5 diperbarui; `knowledge.md` v1.6.25, `changelog.md` v1.0.47. |
| 1.6.12 | 2026-12-07 | Banu | Task #041 (ad-hoc, audit crawl/indexing): `/game`, `/game/`, `/play`, dan `/play/` tanpa `id` kini 301 satu hop ke `/` (bukan 404). Konten paragraf SSR `/game?id={id}` dijamin 150–250 kata (overview, cara bermain/kontrol, catatan kategori) dengan `<h1>`/`<h2>` semantik dan JSON-LD `url` = canonical. Sitemap hanya root + URL aktif yang resolve 200, ID retired dikecualikan eksplisit, XML well-formed; `robots.txt` menambah `Disallow: /vendor/` tanpa memblokir `/play/` atau `/game`. Link internal/share diverifikasi hanya memakai `/game?id=` atau `/`. §5 diperbarui; `knowledge.md` v1.6.26, `changelog.md` v1.0.48. |
| 1.6.13 | 2026-12-18 | Banu | Task #042 (ad-hoc, audit keamanan sisi kode): `X-Frame-Options: DENY` default dengan `SAMEORIGIN` hanya dokumen first-party frameable (`/games/*`, `/emulator/runtime(.html)`); `COOP: same-origin-allow-popups` HTML non-emulator; `COOP/COEP` ketat tetap khusus `/emulator*`; `CORP: same-origin` dokumen HTML dan `cross-origin` aset/JSON (ACAO `*` tetap jalan); CSP nonce + `strict-dynamic` dipertahankan dengan `img-src`/`frame-src` exact-host (`img.gamemonetize.com`, `img.gamepix.com`, `html5.gamemonetize.co`, `play.gamepix.com`); feed GameMonetize/GamePix memvalidasi ID + URL embed/thumbnail, ad loader memvalidasi `ALLOWED_AD_SCRIPT_HOSTS`, iframe diberi `sandbox` + `referrerpolicy` tanpa `allow-top-navigation`; jalur sensitif (`.env*`, `.git*`, `/admin`, `/login`, backup/config/test) 404 sebelum rate limiter; `.assetsignore`/`.gitignore` diperketat. HSTS/edge Cloudflare tidak diubah. `knowledge.md` v1.6.27, `changelog.md` v1.0.49, `docs/api.yaml` v1.0.6. |
| 1.6.14 | 2026-12-20 | Banu | Task #043 (ad-hoc, tindak lanjut Temuan #4): `X-Permitted-Cross-Domain-Policies: none` ditambahkan ke `SECURITY_HEADERS` di `src/index.js` (sentra `withSecurityHeaders()`) dan blok global `/*` di `_headers`, sehingga berlaku di HTML, API, aset, 404/error, redirect, dan response cache. Audit COOP: `Cross-Origin-Opener-Policy` berasal dari kode Worker (`same-origin-allow-popups` HTML non-emulator; `same-origin` + COEP `require-corp` khusus `/emulator*`), bukan injeksi edge; perbedaan kapitalisasi header di response live adalah perilaku casing runtime/workerd saat menimpa header asset-layer/cache yang case-insensitive dan tidak mengubah nilai kebijakan. Tanpa COEP global; HSTS/edge tidak diubah. `knowledge.md` v1.6.28, `changelog.md` v1.0.50, `docs/api.yaml` v1.0.7. |
| 1.6.15 | 2026-12-20 | Banu | Task #044 (ad-hoc, peringatan sandbox iframe di `/game?id=local-pawzle-maze`): atribut `sandbox` yang menggabungkan `allow-scripts` + `allow-same-origin` dihapus dari iframe `game.html` dan `emulator/index.html`, dan `sandboxAttributeFor()` di `js/player.js` dihapus — game first-party/emulator adalah aset same-origin terpercaya, sementara embed remote tetap terisolasi oleh SOP, exact-host allowlist, dan CSP `frame-src`; `referrerpolicy` + permission `allow` dipertahankan. `isLocalGamePath()` (`js/utils.js`) dan `isSafeLocalPath()` (`functions/game.js`) kini memvalidasi `%2e/%2f/%5c` hanya pada pathname, sehingga query kanonik Pawzle `parentOrigin=https%3A%2F%2Fgimboot.com` tidak lagi ditolak dan game bisa boot. Tanpa perubahan header keamanan/COOP/COEP/API. Verifikasi: 266 unit test lulus, ESLint 0, smoke Playwright 7 game lokal + GamePix + emulator tanpa peringatan sandbox. `knowledge.md` v1.6.29, `changelog.md` v1.0.51. |
