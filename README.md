# 🏥 Hospia — Hospital Patient Indicators & Analytics Dashboard

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2.10-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.2.4-61DAFB?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6.19.3-2D3748?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind CSS" />
</p>

<p align="center">
  <strong>Hospia</strong> adalah sistem informasi manajemen kapasitas rumah sakit berbasis web yang membantu manajemen dan tenaga medis memantau hunian tempat tidur, mengelola data pasien rawat inap, dan menghitung indikator efisiensi pelayanan rumah sakit secara otomatis sesuai standar <strong>Kemenkes RI</strong>.
</p>

---

## 📋 Daftar Isi

1. [Tentang Aplikasi](#-tentang-aplikasi)
2. [Fitur Utama](#-fitur-utama)
3. [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
4. [Instalasi](#-instalasi)
5. [Cara Menjalankan](#-cara-menjalankan)
6. [Akun Demo](#-akun-demo)
7. [Alur Aplikasi](#-alur-aplikasi)
8. [Struktur Database](#-struktur-database)
9. [Rumus Indikator (Kemenkes RI)](#-rumus-indikator-kemenkes-ri)
10. [Struktur Direktori](#-struktur-direktori)

---

## 🏥 Tentang Aplikasi

Hospia dirancang untuk rumah sakit yang membutuhkan sistem pencatatan dan analitik kapasitas secara digital. Aplikasi ini mencakup:

- **Pencatatan pasien rawat inap** lengkap dengan penempatan kamar dan bed secara visual
- **Manajemen bangsal dan kamar** termasuk sub-bagian (contoh: ICU Ventilator / Non Ventilator dalam 1 kamar fisik)
- **Kalkulasi otomatis** 5 indikator standar efisiensi rumah sakit (BOR, ALOS, LOS, TOI, BTO)
- **Kontrol akses berbasis peran** (Admin vs. Perawat) dengan keamanan URL-level via middleware
- **Ekspor laporan** ke PDF dan Excel

---

## 🌟 Fitur Utama

### Dashboard Utama
- Kartu ringkasan: total pasien aktif, total TT, BOR, rata-rata LOS
- Grafik tren hunian: pilih periode **Minggu** (7 hari), **Bulan** (12 bulan), atau **Tahun** (5 tahun)
- Hunian per bangsal dengan filter **Gedung** dan sort terbanyak/tersedikit
- Indikator BOR, ALOS, TOI, BTO per bulan/tahun yang bisa dipilih

### Manajemen Bangsal *(Admin only)*
- CRUD bangsal per gedung (Gedung 1, Gedung 2, dst.)
- Filter status: Semua / Aktif / Non Aktif
- Setiap bangsal memiliki kamar, setiap kamar bisa punya **sub-bagian** (opsional)
  - Contoh: Bangsal ICU → Kamar 01 → Sub: *Ventilator (10 TT)* + *Non Ventilator (3 TT)*
- Edit jumlah TT per sub-bagian, tambah/hapus sub

### Detail Bangsal
- Visualisasi layout kamar dan bed secara real-time
- Bed terisi tampilkan nama pasien, No. RM, diagnosa, cara bayar, DPJP
- Tambah kamar baru (dengan/tanpa sub-bagian) langsung dari halaman detail

### Manajemen Pasien *(Admin only)*
- CRUD data pasien: nama, No. RM, tanggal lahir, umur, jenis kelamin
- Pilih bangsal → kamar → bed (dropdown menampilkan label sub-bagian jika ada)
- Auto-assign bed jika tidak dipilih manual
- Filter by bangsal, cara bayar, status

### Pasien Aktif *(Admin & Perawat)*
- Daftar seluruh pasien dengan status **Dirawat**
- Perawat dapat menandai pasien keluar dengan mengisi tanggal keluar

### Riwayat Pasien
- Data pasien yang sudah keluar (`status = Keluar`)
- Tampilkan No. Kamar terakhir + nomor bed
- Admin: edit semua field | Perawat: edit tanggal keluar saja
- Ekspor ke Excel

### Ekspor Laporan
- **PDF**: laporan indikator bulanan per bangsal + total RS
- **Excel**: rekap data pasien dengan semua field

### Autentikasi & Keamanan
- Login via username + password (bcrypt hash)
- JWT session (NextAuth.js v5)
- Middleware URL-level: perawat di-redirect jika akses `/dashboard/patients` atau `/dashboard/wards`
- API-level: endpoint POST/DELETE/PUT terbatas per role

---

## 🛠️ Teknologi yang Digunakan

| Kategori | Teknologi | Versi |
| :--- | :--- | :--- |
| **Framework** | [Next.js](https://nextjs.org/) App Router | `16.2.10` |
| **Bahasa** | [TypeScript](https://www.typescriptlang.org/) | `^5` |
| **UI Library** | [React](https://react.dev/) | `19.2.4` |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `^4` |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.23.0` |
| **ORM** | [Prisma](https://www.prisma.io/) | `^6.19.3` |
| **Database** | [Supabase PostgreSQL](https://supabase.com/) | — |
| **Autentikasi** | [NextAuth.js v5](https://authjs.dev/) + `bcryptjs` | `^5.0.0-beta.31` |
| **Visualisasi Data** | [Recharts](https://recharts.org/) | `^3.9.2` |
| **Ekspor Dokumen** | `jsPDF` + `jspdf-autotable` + `xlsx` | — |
| **Date Utility** | `date-fns` | `^4.4.0` |

---

## 🚀 Instalasi

### Prasyarat

- Node.js `v18.x` atau lebih baru
- npm / yarn / pnpm
- Akun [Supabase](https://supabase.com/) (gratis) atau PostgreSQL lainnya

### Langkah Instalasi

**1. Clone repository**

```bash
git clone https://github.com/AbilaPrastikaNavilata/Hospital-Patient-Indicators-Analytics.git
cd Hospital-Patient-Indicators-Analytics
```

**2. Install dependencies**

```bash
npm install
```

**3. Buat file `.env` di root project**

```env
# Database — Supabase PostgreSQL
# Transaction Pooler (port 6543) untuk runtime
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct URL (port 5432) untuk Prisma CLI / migrasi
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# NextAuth
AUTH_SECRET="isi-dengan-string-acak-minimal-32-karakter"
NEXTAUTH_URL="http://localhost:3000"
```

> Nilai `DATABASE_URL` dan `DIRECT_URL` didapat dari Supabase Dashboard → Project Settings → Database → Connection String.

**4. Buat tabel di database**

```bash
npx prisma db push
```

**5. Isi data awal (bangsal + akun default)**

```bash
npx prisma db seed
```

---

## ▶️ Cara Menjalankan

**Development:**

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

**Production build:**

```bash
npm run build
npm start
```

---

## 🔑 Akun Demo

Tersedia setelah `npx prisma db seed`:

| Role | Username | Password | Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Semua fitur — CRUD pasien, bangsal, kamar, ekspor, dashboard |
| **Perawat** | `perawat` | `perawat123` | Dashboard, Pasien Aktif (tandai keluar), Riwayat Pasien, Detail Bangsal (read), Ekspor |

---

## 🔄 Alur Aplikasi

```
Login
  └─→ Dashboard (semua role)
        ├─→ [Admin] Kelola Bangsal
        │     └─→ Detail Bangsal → Tambah/Edit Kamar & Sub-bagian
        ├─→ [Admin] Kelola Pasien → Tambah/Edit/Hapus Pasien
        ├─→ [Perawat] Pasien Aktif → Tandai Pasien Keluar
        ├─→ [Semua] Detail Bangsal → Lihat Layout Bed
        └─→ [Semua] Riwayat Pasien → Ekspor Excel
              [Admin juga bisa edit semua field riwayat]
```

**Alur pasien masuk → keluar:**

1. Admin tambah pasien → pilih bangsal → kamar → bed (atau auto-assign)
2. Pasien tampil di Detail Bangsal, bed berubah jadi "terisi"
3. Perawat / Admin tandai keluar → isi tanggal keluar
4. Status berubah `Keluar` → bed kosong kembali → pasien masuk Riwayat

---

## 🗄️ Struktur Database

### Entity Relationship

```
User ──────────────────────────────────────────────┐
  │ createdBy/updatedBy                             │
  ▼                                                 ▼
Ward (Bangsal)                                   Patient (Pasien)
  │ has many                                        │ belongs to Ward
  ▼                                                 │ belongs to Room (opsional)
Room (Kamar)  ◄──────────────────────────────────┘
  │ has many (opsional)
  ▼
SubRoom (Sub-bagian: Ventilator, Non Ventilator, dll)

Ward ──→ Indicator (BOR/ALOS/TOI/BTO/LOS per bulan)
```

### Tabel & Field Utama

**`User`**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID | Primary key |
| `username` | String | Unique |
| `password` | String | Bcrypt hash |
| `role` | Enum | `admin` \| `perawat` |

**`Ward` (Bangsal)**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID | Primary key |
| `nama_bangsal` | String | Nama bangsal |
| `gedung` | String | `"Gedung 1"`, `"Gedung 2"`, dst. |
| `jumlah_tempat_tidur` | Int | Auto-update dari total kamar |
| `kelas` | String | Suite / ICU / NICU / dll. |
| `status_aktif` | Boolean | Aktif/non-aktif |

**`Room` (Kamar)**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID | Primary key |
| `id_bangsal` | UUID | FK → Ward |
| `nama_kamar` | String | `"Kamar 01"`, `"ICU Ventilator"`, dll. |
| `kapasitas_bed` | Int | Total TT (sum dari sub jika ada) |

**`SubRoom` (Sub-bagian Kamar)**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID | Primary key |
| `id_kamar` | UUID | FK → Room |
| `nama_sub` | String | `"Ventilator"`, `"Non Ventilator"`, `"Incubator"`, dll. |
| `kapasitas_bed` | Int | Jumlah TT sub-bagian ini |

**`Patient` (Pasien)**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID | Primary key |
| `no_rm` | String | Nomor rekam medis, unique |
| `nama` | String | Nama pasien |
| `jenis_kelamin` | String? | `"Laki-laki"` \| `"Perempuan"` |
| `umur` | Int? | Umur (auto dari tanggal lahir) |
| `tanggal_lahir` | DateTime? | — |
| `id_bangsal` | UUID? | FK → Ward |
| `id_kamar` | UUID? | FK → Room |
| `no_bed` | Int? | Nomor bed dalam kamar |
| `tanggal_masuk` | DateTime | — |
| `tanggal_keluar` | DateTime? | Null = masih dirawat |
| `status` | String | `"Dirawat"` \| `"Keluar"` |
| `diagnosa` | String? | — |
| `dokter_dpjp` | String? | — |
| `cara_bayar` | String? | `"BPJS"` \| `"Asuransi"` \| `"Umum"` |

**`Indicator`**
| Field | Tipe | Keterangan |
| :--- | :--- | :--- |
| `bulan` | Int | 1–12 |
| `tahun` | Int | — |
| `id_bangsal` | UUID? | Null = total RS |
| `BOR` | Float | — |
| `ALOS` | Float | — |
| `LOS` | Float | — |
| `TOI` | Float | — |
| `BTO` | Float | — |

---

## 📐 Rumus Indikator (Kemenkes RI)

Dihitung otomatis di `src/lib/indicators.ts` setiap dashboard dibuka (bulan berjalan) atau diminta ulang:

### 1. BOR — Bed Occupancy Rate
> Persentase pemakaian tempat tidur dalam periode

$$\text{BOR} = \frac{\text{Hari Perawatan (HP)}}{\text{Jumlah TT} \times \text{Jumlah Hari dalam Bulan}} \times 100\%$$

**Nilai ideal:** 60%–85%

### 2. ALOS — Average Length of Stay
> Rata-rata lama rawat pasien yang sudah keluar

$$\text{ALOS} = \frac{\text{Total Hari Rawat Pasien Keluar}}{\text{Jumlah Pasien Keluar (PK)}}$$

**Nilai ideal:** 6–9 hari

### 3. LOS — Length of Stay
> Rata-rata lama rawat semua pasien (termasuk yang masih dirawat)

$$\text{LOS} = \frac{\text{Total Hari Rawat Semua Pasien}}{\text{Jumlah Semua Pasien}}$$

### 4. TOI — Turn Over Interval
> Rata-rata hari tempat tidur tidak dipakai antara dua pasien

$$\text{TOI} = \frac{(\text{Jumlah TT} \times \text{Hari dalam Bulan}) - \text{HP}}{\text{PK}}$$

**Nilai ideal:** 1–3 hari

### 5. BTO — Bed Turn Over
> Frekuensi pemakaian tempat tidur dalam satu periode

$$\text{BTO} = \frac{\text{Jumlah Pasien Keluar (PK)}}{\text{Jumlah TT}}$$

**Nilai ideal:** 40–50 kali/tahun

> **Hari Perawatan (HP)** dihitung dengan **metode Sensus Harian/Partisi** — pasien yang masuk/keluar di tengah bulan dihitung proporsional sesuai hari rawat dalam bulan tersebut.

---

## 📁 Struktur Direktori

```text
├── prisma/
│   ├── schema.prisma          # Model: User, Ward, Room, SubRoom, Patient, Indicator
│   ├── seed.js                # Seed: user, bangsal Gedung 1 & 2, dummy patients
│   └── prisma.config.ts
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/    # NextAuth handler
│   │   │   ├── patients/              # GET, POST /api/patients
│   │   │   ├── patients/[id]/         # PUT, DELETE /api/patients/[id]
│   │   │   ├── wards/                 # GET, POST /api/wards
│   │   │   ├── wards/[id]/            # PUT, DELETE /api/wards/[id]
│   │   │   ├── wards/[id]/rooms/      # GET, POST rooms
│   │   │   ├── wards/[id]/rooms/[roomId]/  # PUT, DELETE room + sub_rooms
│   │   │   ├── indicators/            # GET (kalkulasi + trend)
│   │   │   ├── notifications/         # GET notifikasi
│   │   │   └── export/
│   │   │       ├── excel/             # GET laporan Excel
│   │   │       └── pdf/               # GET laporan PDF
│   │   ├── dashboard/
│   │   │   ├── page.tsx               # /dashboard — Overview & indikator
│   │   │   ├── layout.tsx             # Layout + Sidebar
│   │   │   ├── patients/page.tsx      # /dashboard/patients — Kelola pasien (Admin)
│   │   │   ├── active-patients/page.tsx  # /dashboard/active-patients — Pasien aktif (Perawat)
│   │   │   ├── history/page.tsx       # /dashboard/history — Riwayat pasien
│   │   │   └── wards/
│   │   │       ├── page.tsx           # /dashboard/wards — Daftar bangsal (Admin)
│   │   │       └── [id]/page.tsx      # /dashboard/wards/[id] — Detail bangsal
│   │   ├── login/page.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ActivePatientsClient.tsx   # Daftar pasien aktif (perawat)
│   │   ├── DashboardClient.tsx        # Grafik & kartu indikator
│   │   ├── PatientFormModal.tsx       # Form tambah/edit pasien (shared)
│   │   ├── PatientsManagementClient.tsx   # Tabel pasien aktif + CRUD (Admin)
│   │   ├── PatientsHistoryClient.tsx      # Tabel riwayat pasien keluar
│   │   ├── WardsManagementClient.tsx      # Daftar bangsal + CRUD (Admin)
│   │   ├── WardDetailClient.tsx           # Detail bangsal + layout bed
│   │   ├── Sidebar.tsx                # Navigasi (menu beda per role)
│   │   ├── HeaderActions.tsx          # Ekspor, notifikasi, logout
│   │   ├── HeaderSearch.tsx           # Search pasien
│   │   ├── Toast.tsx                  # Notifikasi toast
│   │   ├── DeleteConfirmModal.tsx     # Dialog konfirmasi hapus
│   │   └── Providers.tsx              # SessionProvider wrapper
│   ├── lib/
│   │   ├── db.ts                      # Singleton PrismaClient
│   │   └── indicators.ts              # Engine kalkulasi BOR/ALOS/LOS/TOI/BTO
│   ├── auth.ts                        # NextAuth Credentials provider
│   ├── auth.config.ts                 # JWT/session callbacks + role-based URL guard
│   └── proxy.ts                       # Auth middleware (matcher: /dashboard/*)
├── .env                               # Environment variables (tidak di-commit)
├── next.config.ts
└── package.json
```

---

<p align="center">
  Developed with ❤️ for Hospital Management & Healthcare Analytics Indonesia
</p>
