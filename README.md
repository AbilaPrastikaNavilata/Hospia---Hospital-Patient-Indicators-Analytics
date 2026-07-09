# 🏥 Hospia — Hospital Patient Indicators & Analytics Dashboard

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2.10-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.2.4-blue?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6.19.3-2D3748?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind CSS" />
</p>

**Hospia** adalah aplikasi web manajemen indikator pelayanan rumah sakit modern yang dirancang untuk membantu pihak manajemen rumah sakit dan tenaga medis dalam memantau, mengelola, serta menganalisis efisiensi penggunaan tempat tidur dan sensus harian pasien secara real-time.

Aplikasi ini menghitung indikator standar efisiensi rumah sakit sesuai pedoman Depkes/Kemenkes RI secara otomatis, akurat, dan transparan.

---

## 🌟 Fitur Utama

- 📊 **Dashboard Analitik Interaktif**: Visualisasi grafik tren (Recharts) untuk 5 indikator utama (BOR, ALOS, LOS, TOI, BTO) per bangsal dan total rumah sakit.
- 🛏️ **Manajemen Bangsal & Ruangan**: Kelola data bangsal, kapasitas Tempat Tidur (TT), kelas perawatan (VVIP, Kelas 1, ICU, NICU, PICU, Isolasi), dan status aktif. Khusus role **Admin**.
- 🏥 **Manajemen Pasien & Sensus Harian**: Pencatatan komprehensif data pasien rawat inap — **Tipe Kamar (Suite, Executive, Deluxe)**, **Dokter DPJP**, diagnosa, cara bayar, tanggal masuk/keluar, dan kalkulasi otomatis lama rawat (LOS).
- 📜 **Riwayat Pasien**: Halaman khusus untuk melihat data pasien yang sudah keluar (`status = Keluar`).
- 🔔 **Notifikasi**: Feed notifikasi real-time melalui endpoint `/api/notifications`.
- 📄 **Ekspor Laporan PDF & Excel**: Cetak laporan bulanan indikator rumah sakit dan rekap data pasien ke format **PDF** (jsPDF) dan **Excel (.xlsx)**.
- 🔐 **Autentikasi & RBAC**: Session berbasis JWT (NextAuth.js v5). Dua role: **Admin** (akses penuh) dan **Perawat** (pencatatan pasien & sensus).
- 🕵️ **Audit Trail**: Mencatat `createdById` dan `updatedById` pada setiap perubahan data pasien dan bangsal.

---

## 🛠️ Teknologi yang Digunakan

| Kategori | Teknologi | Versi |
| :--- | :--- | :--- |
| **Framework** | [Next.js](https://nextjs.org/) (App Router) | `16.2.10` |
| **Bahasa** | [TypeScript](https://www.typescriptlang.org/) | `^5` |
| **UI Library** | [React](https://react.dev/) | `19.2.4` |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `^4` |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.23.0` |
| **Database & ORM** | [Prisma ORM](https://www.prisma.io/) + [Supabase PostgreSQL](https://supabase.com/) | `^6.19.3` |
| **Autentikasi** | [NextAuth.js v5](https://authjs.dev/) + `bcryptjs` | `^5.0.0-beta.31` |
| **Visualisasi Data** | [Recharts](https://recharts.org/) | `^3.9.2` |
| **Ekspor Dokumen** | `jsPDF` + `jspdf-autotable` + `xlsx` | `^4.2.1` / `^5.0.8` / `^0.18.5` |
| **Date Utility** | `date-fns` | `^4.4.0` |

---

## 📐 Rumus Indikator Rumah Sakit (Kemenkes RI)

Kalkulasi dilakukan secara otomatis di `src/lib/indicators.ts` setiap kali data diperbarui:

1. **BOR (Bed Occupancy Rate)** — *Persentase pemakaian tempat tidur*:
   $$\text{BOR} = \left(\frac{\text{Hari Perawatan (HP)}}{\text{Jumlah TT} \times \text{Hari dalam Bulan}}\right) \times 100\%$$

2. **ALOS (Average Length of Stay)** — *Rata-rata lama dirawat pasien keluar*:
   $$\text{ALOS} = \frac{\text{Total Hari Rawat Pasien Keluar}}{\text{Jumlah Pasien Keluar}}$$

3. **LOS (Length of Stay)** — *Rata-rata lama rawat seluruh pasien (termasuk yang masih dirawat)*:
   $$\text{LOS} = \frac{\text{Total Hari Rawat Semua Pasien}}{\text{Jumlah Semua Pasien}}$$

4. **TOI (Turn Over Interval)** — *Rata-rata hari tempat tidur tidak terpakai*:
   $$\text{TOI} = \frac{(\text{TT} \times \text{Hari dalam Bulan}) - \text{Hari Perawatan}}{\text{Jumlah Pasien Keluar}}$$

5. **BTO (Bed Turn Over)** — *Frekuensi pemakaian tempat tidur per periode*:
   $$\text{BTO} = \frac{\text{Jumlah Pasien Keluar}}{\text{Jumlah TT}}$$

> Hari Perawatan (HP) dihitung menggunakan **metode Sensus Harian/Partisi** — memperhitungkan proporsi hari rawat pasien yang melintasi batas bulan.

---

## 🚀 Panduan Instalasi & Cara Menjalankan

### 1. Prasyarat System

- Node.js `v18.x` atau lebih baru
- npm / yarn / pnpm
- Database PostgreSQL (disarankan: [Supabase](https://supabase.com/))

### 2. Clone Repository & Install Dependencies

```bash
git clone <URL_REPOSITORY_ANDA>
cd "Web Hospia"
npm install
```

### 3. Konfigurasi Environment Variables (`.env`)

Buat file `.env` di root project:

```env
# Database — Supabase PostgreSQL (Transaction Pooler + Direct URL)
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# NextAuth
AUTH_SECRET="ganti-dengan-secret-acak-yang-kuat"
NEXTAUTH_URL="http://localhost:3000"
```

> `DATABASE_URL` menggunakan connection pooler (port `6543`) untuk runtime. `DIRECT_URL` digunakan oleh Prisma CLI untuk migrasi (port `5432`).

### 4. Push Schema & Seed Data Awal

```bash
# Buat tabel di database sesuai schema.prisma
npx prisma db push

# Isi data awal: 2 user default + 6 bangsal
npx prisma db seed
```

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka **[http://localhost:3000](http://localhost:3000)** di browser.

---

## 🔑 Akun Demo Default

Setelah `npx prisma db seed`, gunakan akun berikut untuk login:

| Role | Username | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Akses penuh: Dashboard, Manajemen Pasien, Bangsal (CRUD), Riwayat, Ekspor |
| **Perawat** | `perawat` | `perawat123` | Dashboard, Tambah/Edit Pasien, Riwayat, Ekspor Laporan |

---

## 🏥 Data Bangsal Awal (Seed)

| Nama Bangsal | Tempat Tidur | Kelas |
| :--- | :---: | :--- |
| Padma | 22 | VVIP |
| Kamala | 40 | Kelas 1 |
| Isolasi | 20 | Isolasi |
| ICU | 10 | ICU |
| NICU | 8 | NICU |
| PICU | 8 | PICU |

---

## 📁 Struktur Direktori Project

```text
Web Hospia/
├── prisma/
│   ├── schema.prisma        # Model: User, Ward, Patient, Indicator
│   └── seed.js              # Seed: 2 user + 6 bangsal default
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/  # NextAuth handler
│   │   │   ├── patients/            # GET, POST, PUT, DELETE /api/patients
│   │   │   ├── wards/               # GET, POST, PUT, DELETE /api/wards
│   │   │   ├── indicators/          # GET, POST /api/indicators
│   │   │   ├── notifications/       # GET /api/notifications
│   │   │   └── export/
│   │   │       ├── excel/           # GET /api/export/excel
│   │   │       └── pdf/             # GET /api/export/pdf
│   │   ├── dashboard/
│   │   │   ├── page.tsx             # /dashboard — Overview & grafik indikator
│   │   │   ├── layout.tsx           # Layout dengan Sidebar
│   │   │   ├── patients/page.tsx    # /dashboard/patients — Manajemen pasien aktif
│   │   │   ├── history/page.tsx     # /dashboard/history — Riwayat pasien keluar
│   │   │   └── wards/
│   │   │       ├── page.tsx         # /dashboard/wards — Daftar bangsal
│   │   │       └── [id]/page.tsx    # /dashboard/wards/[id] — Detail bangsal
│   │   ├── login/page.tsx           # Halaman login
│   │   ├── page.tsx                 # Redirect ke /dashboard
│   │   └── globals.css
│   ├── components/
│   │   ├── DashboardClient.tsx      # Grafik & kartu indikator
│   │   ├── PatientFormModal.tsx     # Form tambah/edit pasien
│   │   ├── PatientsManagementClient.tsx  # Tabel pasien aktif + CRUD
│   │   ├── PatientsHistoryClient.tsx     # Tabel riwayat pasien keluar
│   │   ├── WardsManagementClient.tsx     # Daftar bangsal + CRUD (Admin)
│   │   ├── WardDetailClient.tsx     # Detail bangsal + indikator per bangsal
│   │   ├── HeaderActions.tsx        # Tombol ekspor, notifikasi, logout
│   │   ├── HeaderSearch.tsx         # Input pencarian pasien
│   │   ├── Sidebar.tsx              # Navigasi utama
│   │   ├── Toast.tsx                # Komponen notifikasi toast
│   │   ├── DeleteConfirmModal.tsx   # Dialog konfirmasi hapus
│   │   └── Providers.tsx            # SessionProvider wrapper
│   ├── lib/
│   │   ├── db.ts                    # Singleton PrismaClient
│   │   └── indicators.ts            # Engine kalkulasi BOR/ALOS/LOS/TOI/BTO
│   ├── auth.ts                      # NextAuth Credentials provider + bcrypt
│   ├── auth.config.ts               # Callbacks JWT/session + route protection
│   └── proxy.ts                     # Middleware auth (matcher: /dashboard/*)
├── .env                             # Environment variables (tidak di-commit)
├── next.config.ts
├── package.json
└── README.md
```

---

<p align="center">
  Developed with ❤️ for Hospital Management & Healthcare Analytics
</p>
