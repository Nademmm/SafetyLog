# Dokumentasi Proyek SafetyLog

> **Platform closed-loop untuk keselamatan kerja (K3) dan keandalan mesin di industri manufaktur — _Capture → Resolve → Learn → Prevent_.**

Dokumen ini disusun menggunakan pendekatan **Diátaxis** (*Tutorial*, *How-to Guide*, *Explanation*, dan *Reference*) untuk membantu **developer internal maupun anggota tim baru** memahami arsitektur, alur kerja produk, integrasi AI, sistem bilingual Indonesia/Inggris (ID/EN), CI/CD, hingga riwayat perubahan terbaru pada repositori **SafetyLog**.

---

## Daftar Isi

1. [Gambaran Umum & Sembilan Aturan Produk](#1-gambaran-umum--sembilan-aturan-produk)
2. [Tutorial: Menjalankan SafetyLog secara Lokal](#2-tutorial-menjalankan-safetylog-secara-lokal)
3. [Panduan Praktis (How-to Guides)](#3-panduan-praktis-how-to-guides)
4. [Penjelasan Arsitektur & Konsep Inti (Explanation)](#4-penjelasan-arsitektur--konsep-inti-explanation)
5. [Referensi Teknis (Reference)](#5-referensi-teknis-reference)
6. [Riwayat Perubahan, Pembahasan & Hasil Verifikasi](#6-riwayat-perubahan-pembahasan--hasil-verifikasi)

---

## 1. Gambaran Umum & Sembilan Aturan Produk

SafetyLog menghubungkan pelaporan kondisi tidak aman (K3) dan gangguan mesin dengan proses tindak lanjut terukur (**CAPA**), verifikasi independen, serta penyimpanan pembelajaran untuk mencegah masalah berulang.

### Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| **Frontend (`web/`)** | React 19, Vite 8, Tailwind CSS, TanStack Query, React Hook Form + Zod, PWA mobile-first (Mode Siang & Mode Malam), Vitest, Oxlint |
| **Backend (`api/`)** | Laravel 12 REST API, Laravel Sanctum (Bearer Token dengan kedaluwarsa terkonfigurasi), Laravel Pint, PHPUnit |
| **Database** | PostgreSQL (staging/CI dengan full-text search & `pg_trgm` untuk pencarian toleran typo) & SQLite (pengembangan dan tes lokal) |
| **Lampiran Foto** | Penyimpanan privat Laravel melalui endpoint berotorisasi (`/api/attachments/{attachment}`) |
| **Integrasi AI** | `NexusRouterClient` (kompatibel OpenAI/Groq gateway) via `AiRecommendationService` (rekomendasi, tidak pernah otomatis menyimpan) |
| **CI/CD & Hosting** | GitHub Actions (`.github/workflows/ci.yml`) & konfigurasi shared hosting cPanel (`.cpanel.yml` + endpoint `/api/system/setup`) |

### Sembilan Aturan Produk (Wajib Dipatuhi)

Diambil dari `AGENTS.md`:

1. **Bukan sekadar aplikasi lapor**: Nilai utama terletak pada tindak lanjut sampai tuntas (CAPA) dan pencegahan masalah berulang.
2. **MVP tanpa AI/IoT untuk pencarian dasar**: Fitur "kasus mirip" di database menggunakan kemiripan teks PostgreSQL (`pg_trgm`), bukan AI. Fitur AI hanya bersifat asisten rekomendasi yang wajib ditinjau manusia.
3. **Verifikator tidak boleh sama dengan PIC**: Kasus tidak dapat ditutup oleh orang yang mengerjakan tindakannya (berlaku untuk semua peran, termasuk Admin).
4. **Kasus Sedang/Tinggi wajib tindakan Preventif**: Kasus berlevel risiko Sedang atau Tinggi tidak dapat ditutup sebelum memiliki minimal 1 tindakan berjenis `preventive` yang selesai.
5. **Angka kerugian berlabel "perkiraan"**: Setiap estimasi biaya atau kerugian wajib mencantumkan label "perkiraan".
6. **Multi-tenant (`organization_id`)**: Setiap tabel utama memiliki `organization_id`; seluruh query dan endpoint wajib membatasi akses berdasarkan organisasi pengguna yang login.
7. **Kasus Selesai terkunci & Audit Log append-only**: Kasus berstatus `Selesai` tidak bisa diubah lagi (kecuali lewat alur resmi buka ulang kasus), dan `case_status_histories` hanya boleh ditambah.
8. **Bukan pengganti prosedur darurat resmi**: Untuk laporan berjenis Insiden dengan pekerja terdampak, tampilkan pengingat untuk mengikuti prosedur darurat perusahaan terlebih dahulu.
9. **Kejujuran produk**: Versi MVP (`0.1.0`) menggunakan data demo; jangan mengklaim fitur yang belum ada atau data yang belum tervalidasi.

---

## 2. Tutorial: Menjalankan SafetyLog secara Lokal

Bagian ini memandu developer baru dari kloning repositori hingga berhasil login di browser lokal.

### Prasyarat

- **PHP 8.4** dengan ekstensi `pdo_sqlite`, `pdo_pgsql`, `pgsql`, `gd`, `mbstring`, `xml`, `bcmath`
- **Composer**
- **Node.js 24** dan **npm**

### Langkah 1 — Siapkan & Jalankan Backend (`api/`)

```bash
cd api
composer install
cp .env.example .env
php artisan key:generate
```

Buat file SQLite lokal (jangan di-commit ke Git), jalankan migrasi & seeder demo, lalu jalankan server API:

```bash
touch database/database.sqlite
php artisan migrate:fresh --seed
php artisan serve --host=0.0.0.0 --port=8000
```

> Pada Windows PowerShell, gunakan `New-Item -ItemType File -Path database/database.sqlite -Force` sebagai pengganti `touch`.

### Langkah 2 — Siapkan & Jalankan Frontend (`web/`)

Di terminal baru:

```bash
cd web
npm install
npm run dev
```

Untuk menguji pemindaian kamera QR langsung dari HP pada jaringan lokal (HTTPS):

```bash
npm run dev:https
```

### Langkah 3 — Login dengan Akun Demo Seeder

> **Hanya untuk lingkungan lokal / non-produksi.** Semua akun demo menggunakan kata sandi `password123`.

| Peran | Kode Role | Email Demo | Halaman Utama |
| --- | --- | --- | --- |
| **Pelapor** | `reporter` | `pelapor@safetylog.test` | `/report`, `/my-cases`, `/my-actions` |
| **Supervisor** | `supervisor` | `supervisor@safetylog.test` | `/cases`, `/dashboard`, `/audit-logs`, `/my-actions` |
| **K3 / Verifikator** | `hse` | `k3@safetylog.test` | `/cases`, `/dashboard`, `/audit-logs`, `/my-actions` |
| **Manajer / Admin** | `admin` | `admin@safetylog.test` | `/admin/machines`, `/admin/users`, `/admin/config`, `/dashboard`, `/audit-logs` |

### Langkah 4 — Verifikasi Kesehatan Layanan

Buka `http://localhost:8000/api/health`. Respons normal:

```json
{
  "status": "ok",
  "service": "safetylog-api",
  "version": "0.1.0"
}
```

---

## 3. Panduan Praktis (How-to Guides)

### 3.1 Alur Kerja Kasus End-to-End

1. **Capture (Pelapor — `ReportCasePage.tsx`)**: Pindai QR mesin (atau pilih manual), tandai apakah mesin berhenti / ada pekerja terdampak, tulis kronologi, lampirkan foto (maksimal 5 foto, dikompresi otomatis lewat `image-compress.ts`), opsional minta saran triase AI, lalu kirim laporan.
2. **Triage (Supervisor — `CaseTriagePanel.tsx`)**: Buka kasus dari `/cases`, pilih keputusan (`assess`, `reject`, atau `duplicate`). Untuk `assess`, tetapkan skor **Keparahan (1–5)**, **Kemungkinan (1–5)**, **Kategori**, dan **PIC Kasus**.
3. **Resolve (Supervisor & PIC — `CaseCapaSection.tsx` & `MyActionsPage.tsx`)**: Supervisor menambah/mengedit tindakan CAPA (`temporary`, `corrective`, `preventive`). PIC menyelesaikan tindakan beserta catatan hasil & foto bukti lewat `CompleteActionModal.tsx`, serta mengisi analisis akar penyebab (5 Why / 6M).
4. **Verify & Close (K3 / Verifikator — `CaseVerificationPanel.tsx`)**: Verifikator independen (bukan PIC) meninjau seluruh tindakan. Jika risiko Sedang/Tinggi, minimal 1 tindakan `preventive` wajib selesai. Verifikator menyetujui (`approve`) untuk mengunci kasus atau menolak (`reject`) agar diperbaiki.
5. **Reopen (K3 / Admin — `ReopenActionSelector.tsx`)**: Jika masalah muncul kembali atau bukti belum memadai, kasus atau tindakan tertentu dapat dibuka ulang dengan alasan wajib yang tercatat di audit log.

> **Catatan peran Admin**: Sesuai pembaruan hak akses (`59c0afd`), Admin dibatasi dari tindakan operasional triase (`POST /cases/{case}/triage`) dan manajemen CAPA (`POST /cases/{case}/actions`, `PATCH /actions/{action}`), yang dikhususkan bagi peran `supervisor`.

### 3.2 Menggunakan & Menguji Toggle Bahasa (ID / EN)

1. Klik tombol **`LanguageToggle`** (ikon bendera **Indonesia** / **United Kingdom**) yang terletak tepat di sebelah tombol **Mode Siang/Malam (`ThemeToggle`)** pada header desktop maupun mobile.
2. Pada **mobile** (`390px`), kedua tombol dirancang kompak dalam satu baris dengan target sentuh minimal `44×44px` (`h-11 min-w-[44px]`) dan teks label `ID`/`EN` disembunyikan agar tidak memenuhi ruang header (`hidden sm:inline`).
3. Preferensi bahasa disimpan di `localStorage` dan langsung diterapkan ke:
   - Seluruh teks UI statis (`translateKey` / `pick`).
   - Data konten dinamis, nama mesin/area/kategori/peran, pesan validasi, dan error login (`localizeContentText`).
   - Seluruh output AI (`localizeAiText` + header HTTP `Accept-Language: en|id`).

### 3.3 Menjalankan Pengujian Otomatis & Linter

**Backend (`api/`):**

> Jalankan dari dalam direktori `api/` agar path `vendor/phpunit/phpunit/phpunit` terbaca benar.

```bash
cd api
php artisan test
./vendor/bin/pint --test
```

**Frontend (`web/`):**

```bash
npm --prefix web test        # Vitest unit test
npm --prefix web run lint    # Oxlint
npm --prefix web run build   # TypeScript check (tsc -b) + Vite production build
```

**PowerShell Windows (chaining yang valid):**

PowerShell 5.1 tidak mendukung `&&`. Gunakan `; if ($?) { ... }`:

```powershell
cd api; php artisan test; if ($?) { php vendor/bin/pint --test }
```

### 3.4 Troubleshooting Masalah Umum

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `Could not open input file: vendor/phpunit/phpunit/phpunit` | Menjalankan `php api/artisan test` dari root repo | Masuk dulu ke folder `api/`: `cd api; php artisan test`. |
| Build CI Linux gagal import `Button.tsx` | Ketidaksesuaian huruf besar/kecil nama file antara Windows dan Linux | Sudah diperbaiki pada commit `670b2b4` (rename index Git menjadi `button.tsx`). Pastikan nama file import selalu sesuai casing sebenarnya. |
| Output AI tetap berbahasa Indonesia saat mode English | Cache ringkasan dashboard atau header `Accept-Language` tidak terkirim | Pastikan request memakai `apiFetch`/`apiFetchBlob` (otomatis menyetel `Accept-Language`), dan backend memisahkan cache key per bahasa (`:{$lang}`). |
| Error `404` / gateway pada Groq/NexusRouter | `base_url` Groq belum mengandung `/openai` atau format key salah | `NexusRouterClient` otomatis menambahkan `/openai` untuk `base_url` Groq (`b0f5a81`) dan menyertakan header otorisasi ganda (`715873b`). Uji dengan `GET /api/system/setup?key=...&test_ai=1`. |

---

## 4. Penjelasan Arsitektur & Konsep Inti (Explanation)

### 4.1 Pemisahan Multi-Tenant & Konfigurasi Berbasis Data

Seluruh model operasional utama (`SafetyCase`, `CaseAction`, `Machine`, `Area`, `Site`, `AppNotification`, dll.) terikat pada `organization_id`. Otorisasi diperketat melalui **Laravel Policies** (`Gate::authorize(...)`) dan middleware `role`.

Selain itu, SafetyLog menghindari *hardcoding* aturan bisnis:
- Jenis kasus disimpan di `case_types`
- Kategori masalah di `categories`
- Ambang skor & level risiko di `risk_configs`
- Target waktu (SLA) & parameter aturan di `configurations`

Admin dapat memperbarui konfigurasi tersebut melalui halaman `/admin/config` (`ConfigurationController`).

### 4.2 Arsitektur Integrasi AI (Asisten, Bukan Pengambil Keputusan)

Backend mengelola AI melalui tiga kelas inti di `api/app/Services/Ai/`:

1. **`NexusRouterClient.php`**: Klien HTTP menuju LLM gateway (mendukung timeout terkonfigurasi, dual authorization header, penanganan error gateway deskriptif, dan penyesuaian otomatis path `/openai` untuk Groq).
2. **`AiResponseParser.php`**: Memvalidasi dan mengekstrak objek JSON terstruktur dari respons LLM agar selalu aman dipakai frontend.
3. **`AiRecommendationService.php`**: Menyediakan 4 kapabilitas utama:
   - **`suggestTriage(...)`** (*AI-01*): Menyarankan kategori, skor keparahan, kemungkinan, alasan, serta informasi yang masih kurang.
   - **`analyzeSimilarCases(...)`** (*AI-02*): Mengambil kandidat dari `CaseSearchService` (berbasis `pg_trgm` / database) lalu meminta AI membandingkan kemiripan, perbedaan, dan potensi duplikat. **AI tidak pernah mengarang nomor kasus baru.**
   - **`suggestActions(...)`** (*AI-04*): Menyusun 3–6 draf tindakan (`temporary`, `corrective`, `preventive`) untuk ditinjau Supervisor. Tidak pernah menyimpan otomatis ke database.
   - **`summarizeDashboard(...)`** (*AI-06*): Membuat narasi eksekutif berdasarkan agregat statistik yang **sudah dihitung oleh `DashboardService`**. AI dilarang menghitung atau menambah angka baru.

Setiap endpoint AI dilindungi middleware `throttle:ai` dan mengembalikan `meta: { generated_by: 'nexusrouter_ai', requires_review: true }`.

### 4.3 Arsitektur Lokalisasi Bilingual Penuh (ID / EN)

Agar tidak ada teks Bahasa Indonesia yang bocor saat mode English aktif (*zero Indonesian leakage*), lokalisasi diterapkan pada **empat lapisan sekaligus**:

```
User (LanguageToggle: ID/EN)
        │
        ▼
localStorage ('safetylog_lang')
        │
        ├──► 1. Frontend UI Statis: translateKey() / pick()
        ├──► 2. Frontend Konten & Error: localizeContentText() / localizeAiText()
        │       (exact dictionary + regex dinamis + heuristic fallback)
        ├──► 3. HTTP Client (api.ts): Header `Accept-Language: en | id`
        │       pada setiap call `apiFetch()` & `apiFetchBlob()`
        ▼
4. Backend AI (AiController::resolveLanguage -> AiRecommendationService)
   - Prompt sistem LLM berganti ke instruksi bahasa Inggris (`Write in English...`)
   - Pesan fallback & exception disesuaikan bahasa aktif
   - Cache key dashboard dipisahkan per bahasa:
     `ai.dashboard_summary.org_{id}.{site}.{lang}.{md5(stats)}`
```

Contoh kasus yang telah ditutup secara penuh:
- **Pesan autentikasi & error API**: `"Email atau password salah."` → `"Incorrect email or password."`, termasuk pesan rate-limit dinamis (`"Too many login attempts. Please try again in $1 seconds."`).
- **Teks kasus & alasan kemiripan**: Deskripsi kasus, nama mesin (`MCH-CONV-01 — Packaging Conveyor Machine 01`), nama area, kategori, jabatan, serta alasan kecocokan (`"Same machine · Symptom/cause text similarity"`).
- **Output AI di seluruh halaman**: `DashboardPage.tsx`, `ReportCasePage.tsx`, `CaseTriagePanel.tsx`, `CaseSimilarSidebar.tsx`, dan `CaseCapaSection.tsx`.

### 4.4 Pipeline CI/CD (GitHub Actions)

File `.github/workflows/ci.yml` berjalan otomatis pada `push` (`main`, `feature/**`, `fix/**`) dan `pull_request` ke `main` dengan dua job paralel:

1. **`backend` (Laravel API — Tests & Pint)**:
   - Service container `postgres:16-alpine` (`safetylog_test`).
   - Setup PHP 8.4 + ekstensi PostgreSQL/SQLite.
   - `composer install`, `cp .env.example .env`, `php artisan key:generate`.
   - `./vendor/bin/pint --test`.
   - `php artisan test` pada **SQLite in-memory**.
   - `php artisan test` pada **PostgreSQL + `pg_trgm`**.
2. **`frontend` (React PWA — Lint & Build)**:
   - Setup Node.js 24 dengan cache `web/package-lock.json`.
   - `npm install --no-audit --no-fund`.
   - `npm test` (Vitest).
   - `npm run lint` (Oxlint).
   - `npm run build` (`tsc -b && vite build`).

---

## 5. Referensi Teknis (Reference)

### 5.1 Peta Struktur Direktori

```text
SafetyLog/
├── .github/workflows/ci.yml       # Pipeline CI backend & frontend
├── .cpanel.yml                    # Konfigurasi deployment cPanel
├── AGENTS.md                      # 9 aturan produk & konvensi tim
├── README.md                      # Ringkasan cepat proyek
├── documentation.md               # Dokumentasi lengkap (file ini)
├── docs/                          # Kontrak API, OpenAPI, desain sistem & AI
│   ├── api-contract.md
│   ├── openapi.yaml
│   ├── backend-tasks.md
│   ├── design-system.md
│   ├── SafetyLog_AI_Integration_Technical_Design.md
│   ├── safetylog_alur_produk_dan_aturan_agent.md
│   └── SafetyLog_Panduan_Sprint_MVP.md
├── api/                           # Backend Laravel 12
│   ├── routes/api.php             # Definisi seluruh route REST API
│   ├── app/Enums/                 # ActionStatus, ActionType, CaseStatus, RiskLevel, UserRole
│   ├── app/Models/                # 16 Eloquent model multi-tenant
│   ├── app/Http/Controllers/Api/  # 13 API controller
│   └── app/Services/              # Logika bisnis & Ai/ (NexusRouterClient, Parser, Recommendation)
└── web/                           # Frontend React 19 + Vite 8
    └── src/
        ├── pages/                 # Halaman utama & halaman per peran
        ├── features/              # Modul kasus (triage, CAPA, verify, similar), notifikasi, QR
        ├── components/            # Auth, layout AppShell, safety widgets (LanguageToggle, ThemeToggle), UI
        ├── lib/                   # api.ts, auth.tsx, i18n.tsx, i18n-helpers.ts, theme.tsx, format.ts
        └── __tests__/             # Vitest unit tests (i18n, access-policy, case-rules, normalizers)
```

### 5.2 Daftar Halaman Frontend (`web/src/pages/`)

| File | Fungsi |
| --- | --- |
| `LoginPage.tsx` | Halaman login dengan desain `SignIn6` + `DitheringShader`, mendukung toggle ID/EN & lokalisasi error. |
| `ReportCasePage.tsx` | Formulir pelaporan kasus berbasis QR kamera/galeri, indikator darurat, dan saran triase AI. |
| `MyCasesPage.tsx` | Daftar laporan milik Pelapor yang sedang login. |
| `MyActionsPage.tsx` | Daftar tindakan CAPA yang ditugaskan ke pengguna sebagai PIC. |
| `CasesQueuePage.tsx` | Antrean, filter, dan pencarian kasus untuk Supervisor, K3, dan Admin. |
| `CaseDetailPage.tsx` | Pusat alur kasus: kronologi, pipeline status, triase AI, CAPA, verifikasi, buka ulang, dan kasus mirip. |
| `MachineHistoryPage.tsx` | Riwayat seluruh kasus pada satu mesin tertentu. |
| `DashboardPage.tsx` | KPI keandalan & K3, grafik mesin/kategori, daftar tindakan terlambat, dan **Ringkasan Eksekutif AI**. |
| `AuditLogsPage.tsx` | Riwayat audit append-only seluruh perubahan status & aktivitas penting. |
| `AdminMachinesPage.tsx` | CRUD Site, Area, PIC Area, Mesin, dan generator stiker QR (`QrStickerModal.tsx`). |
| `AdminUsersPage.tsx` | CRUD pengguna dan manajemen peran (RBAC). |
| `AdminConfigPage.tsx` | Konfigurasi dinamis matriks risiko, ambang SLA, dan aturan umum. |
| `roles/` | Beranda khusus per peran (mobile-first). |

### 5.3 Ringkasan Endpoint REST API (`api/routes/api.php`)

**Publik & Sistem**
- `GET /api/health` — Cek status layanan (`0.1.0`).
- `GET /api/system/setup?key=...` — Helper migrasi, seeding, storage link, dan diagnostik AI (`test_ai=1`) untuk hosting tanpa terminal. Dilindungi `APP_SETUP_KEY`.

**Autentikasi (`/api/auth`)**
- `POST /api/auth/login`
- `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/auth/me`, `POST /api/auth/change-password` (`auth:sanctum`)

**Operasional & Kasus (`auth:sanctum`, `role`)**
- `GET /api/reference-data`, `GET /api/users/assignable`
- `GET /api/machines`, `GET /api/machines/qr/{qrToken}`, `GET /api/machines/{machine}/open-cases`, `GET /api/machines/{machine}/cases`
- `GET /api/my-cases`, `GET /api/cases`, `POST /api/cases`, `GET /api/cases/{case}`, `GET /api/cases/{case}/summary`, `GET /api/cases/{case}/similar`, `GET /api/cases/{case}/histories`
- `POST /api/cases/{case}/attachments`, `POST /api/cases/{case}/root-cause`
- `POST /api/cases/{case}/triage` (`supervisor`)
- `POST /api/cases/{case}/actions` (`supervisor`)
- `POST /api/cases/{case}/verify`, `POST /api/cases/{case}/reopen` (`hse`, `admin`)
- `GET /api/my-actions`, `PATCH /api/actions/{action}` (`supervisor`), `POST /api/actions/{action}/complete`, `POST /api/actions/{action}/reopen` (`hse`, `admin`), `POST /api/actions/{action}/attachments`
- `GET /api/attachments/{attachment}`, `DELETE /api/attachments/{attachment}`

**Asisten AI (`throttle:ai`, mendukung header `Accept-Language: id|en` & param `lang`)**
- `POST /api/ai/triage-suggestion`
- `POST /api/ai/similar-analysis`
- `POST /api/cases/{case}/similar-analysis`
- `POST /api/cases/{case}/action-suggestions` (`supervisor`)
- `POST /api/ai/dashboard-summary` (`supervisor`, `hse`, `admin`)

**Dashboard, Audit, Notifikasi & Admin**
- `GET /api/dashboard`, `GET /api/audit-logs` (`supervisor`, `hse`, `admin`)
- `GET /api/notifications`, `POST /api/notifications/read-all`, `POST /api/notifications/{notification}/read`
- Admin (`role:admin`): CRUD `/api/sites`, `/api/areas`, `/api/machines` (+ `regenerate-qr`), `/api/users`, `PATCH /api/risk-configs/{riskConfig}`, `PUT /api/configurations/{key}`.

---

## 6. Riwayat Perubahan, Pembahasan & Hasil Verifikasi

### 6.1 Commit Terbaru pada Branch `main`

| Commit | Ringkasan Perubahan |
| --- | --- |
| `2a2297d` | **`feat(ai,i18n)`**: Dukungan penuh bahasa Inggris untuk seluruh output AI (`AiController`, `AiRecommendationService`, pemisahan cache dashboard per bahasa, header `Accept-Language` di `api.ts`), wrapping `localizeAiText` di `DashboardPage` & `ReportCasePage`, perluasan kamus & regex `i18n-helpers.ts`, serta lokalisasi error login (*"Email atau password salah."* → *"Incorrect email or password."*). |
| `2c935ba` | **`b ing`**: Audit lintas komponen untuk lokalisasi teks kasus, mesin, area, kategori, alasan kemiripan, dan CAPA agar bebas kebocoran bahasa Indonesia pada mode English. |
| `29ecaa0` | **`feat(web)`**: Penambahan fitur tombol toggle bahasa ID/EN menggunakan ikon bendera Indonesia & United Kingdom (`LanguageToggle.tsx`), ditempatkan sejajar di samping toggle dark/day mode pada desktop dan mobile. |
| `670b2b4` | **`fix(web)`**: Perbaikan case-sensitivity Git index (`Button.tsx` → `button.tsx`) agar build Linux CI berhasil. |
| `86c51b5` | **`fix(ci)`**: Pembaruan GitHub Actions ke Node.js 24, `npm install --no-audit --no-fund`, dan penambahan eksekusi unit test Vitest di CI. |
| `5e5eb24` | **`refactor(web)`**: Modularisasi arsitektur frontend, penambahan test suite Vitest, dan redesain halaman login (`SignIn6` + `DitheringShader`). |
| `59c0afd` | **`feat(auth,web)`**: Pembatasan Admin dari aksi triase & manajemen CAPA, serta redesain minimalis daftar kasus & beranda peran. |
| `b0f5a81` | **`fix(ai)`**: Auto-append `/openai` untuk `base_url` Groq dan pesan error provider 404 yang lebih jelas. |
| `715873b` | **`fix(ai)`**: Dual authorization header, pesan error gateway deskriptif, dan uji diagnostik AI. |

### 6.2 Hasil Verifikasi Terakhir (Commit `2a2297d`)

Seluruh pemeriksaan otomatis telah dijalankan setelah perubahan terakhir dan berstatus **hijau**:

- **PHPUnit (Backend `api/`)**: `95 passed` (95 tests, 743 assertions)
- **Laravel Pint (Backend `api/`)**: `passed` (0 pelanggaran gaya kode)
- **Vitest (Frontend `web/`)**: `4 test files passed, 20 tests passed` (termasuk 7 test i18n)
- **Oxlint (Frontend `web/`)**: `0 warnings and 0 errors` (74 files)
- **Vite Production Build (`web/`)**: `tsc -b && vite build` berhasil tanpa error

---

*Dokumentasi ini terakhir diperbarui pada 19 Desember 2026 berdasarkan kondisi branch `main` (`2a2297d`).*
