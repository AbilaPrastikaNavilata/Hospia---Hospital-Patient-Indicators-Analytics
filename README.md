# 🏥 Hospia — Hospital Patient Indicators & Analytics Dashboard

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind CSS" />
</p>

**Hospia** adalah aplikasi web manajemen indikator pelayanan rumah sakit modern yang dirancang untuk membantu pihak manajemen rumah sakit dan tenaga medis dalam memantau, mengelola, serta menganalisis efisiensi penggunaan tempat tidur dan sensus harian pasien secara real-time.

Aplikasi ini menghitung indikator standar efisiensi rumah sakit sesuai pedoman Depkes/Kemenkes RI secara otomatis, akurat, dan transparan.

---

## 🌟 Fitur Utama

- 📊 **Dashboard Analitik Interaktif**: Visualisasi grafik tren real-time untuk 4 indikator utama (BOR, ALOS, TOI, BTO) serta Rata-rata Lama Rawat (LOS) per bangsal dan total rumah sakit.
- 🛏️ **Manajemen Bangsal & Ruangan**: Kelola data bangsal, kapasitas Tempat Tidur (TT), kelas perawatan (VVIP, Kelas 1, ICU, NICU, PICU, Isolasi), dan status aktif.
- 🏥 **Manajemen Pasien & Sensus Harian**: Pencatatan komprehensif data pasien rawat inap, termasuk **Tipe Kamar (Suite, Executive, Deluxe)**, **Dokter DPJP**, tanggal masuk/keluar, dan kalkulasi otomatis lama rawat (LOS).
- 🔍 **Pencarian Cerdas**: Pencarian pasien yang cepat dan *case-insensitive* (tidak peka huruf besar/kecil), yang otomatis mereset tampilannya saat tidak digunakan.
- 📄 **Ekspor Laporan PDF & Excel**: Cetak laporan bulanan indikator rumah sakit dan rekap data pasien secara langsung ke format **PDF** dan **Excel (.xlsx)**.
- 🔐 **Autentikasi & Akun Berlapis (RBAC)**: Pembagian hak akses antara **Admin** (Akses Penuh) dan **Perawat** (Pencatatan Pasien & Sensus).
- 🕵️ **Audit Trail & Logging**: Mencatat informasi akun yang menambah (`created_by`) dan mengubah (`updated_by`) setiap data pasien dan bangsal.

---

## 🛠️ Teknologi yang Digunakan

| Kategori | Teknologi |
| :--- | :--- |
| **Framework Utama** | [Next.js 16](https://nextjs.org/) (App Router) |
| **Bahasa Pemrograman** | [TypeScript](https://www.typescriptlang.org/) |
| **Library UI & Styling** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/) |
| **Database & ORM** | [Prisma ORM 6](https://www.prisma.io/), [Supabase PostgreSQL](https://supabase.com/) / MySQL |
| **Autentikasi** | [NextAuth.js v5](https://authjs.dev/) & `bcryptjs` |
| **Visualisasi Data** | [Recharts](https://recharts.org/) |
| **Ekspor Dokumen** | `jsPDF`, `jspdf-autotable`, `xlsx` |

---

## 📐 Rumus Indikator Rumah Sakit (Kemenkes RI)

Aplikasi ini menerapkan perhitungan indikator rawat inap secara otomatis:

1. **BOR (Bed Occupancy Rate)** — *Persentase pemakaian tempat tidur*:
   $$\text{BOR} = \left(\frac{\text{Hari Perawatan (HP)}}{\text{Jumlah Tempat Tidur (TT)} \times \text{Jumlah Hari dalam Bulan}}\right) \times 100\%$$
2. **ALOS (Average Length of Stay)** — *Rata-rata lama dirawat pasien keluar*:
   $$\text{ALOS} = \frac{\text{Total Hari Rawat Pasien Keluar}}{\text{Jumlah Pasien Keluar}}$$
3. **TOI (Turn Over Interval)** — *Rata-rata hari tempat tidur kosong*:
   $$\text{TOI} = \frac{(\text{TT} \times \text{Hari dalam Bulan}) - \text{Hari Perawatan}}{\text{Jumlah Pasien Keluar}}$$
4. **BTO (Bed Turn Over)** — *Frekuensi pemakaian tempat tidur per periode*:
   $$\text{BTO} = \frac{\text{Jumlah Pasien Keluar}}{\text{Jumlah Tempat Tidur}}$$

---

## 🚀 Panduan Instalasi & Cara Menjalankan

### 1. Prasyarat System
- Node.js versi 18.x atau lebih baru
- npm / yarn / pnpm
- Database PostgreSQL (Supabase) atau MySQL

### 2. Clone Repository & Install Dependencies
```bash
git clone <URL_REPOSITORY_ANDA>
cd Web-Hospia
npm install
```

### 3. Konfigurasi Environment Variables (`.env`)
Buat atau sesuaikan file `.env` di direktori utama project:

```env
# Database Connection (Supabase PostgreSQL / MySQL)
DATABASE_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:5432/postgres"

# Auth Secret
NEXTAUTH_SECRET="hospia-secret-key-12345"
NEXTAUTH_URL="http://localhost:3000"
AUTH_SECRET="hospia-secret-key-12345"
```

### 4. Push Schema & Seed Data Awal
Jalankan perintah ini untuk membuat tabel database dan mengisinya dengan data demo:

```bash
# Push struktur tabel ke database
npx prisma db push

# Seed data pengguna (Admin & Perawat) serta bangsal awal
npx prisma db seed
```

### 5. Jalankan Development Server
```bash
npm run dev
```

Buka browser Anda dan akses **[http://localhost:3000](http://localhost:3000)**.

---

## 🔑 Akun Demo Default

Setelah menjalankan `npx prisma db seed`, Anda dapat login menggunakan akun berikut:

| Role | Username | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Akses penuh (Pengaturan Bangsal, Manajemen Pasien, Analitik, User Management) |
| **Perawat** | `perawat` | `perawat123` | Sensus Harian, Tambah/Edit Pasien, Ekspor Laporan |

---

## 📁 Struktur Direktori Project

```text
Web Hospia/
├── prisma/
│   ├── schema.prisma      # Schema database (User, Ward, Patient, Indicator)
│   └── seed.js            # Script data awal (Admin, Perawat, Bangsal)
├── src/
│   ├── app/               # Next.js App Router (Pages & API Routes)
│   ├── components/        # UI Components & Client Interactive Components
│   └── lib/               # Utilities, Prisma Instance, & Rumus Indikator (indicators.ts)
├── .env                   # Environment Variables
├── package.json
└── README.md
```

---

<p align="center">
  Developed with ❤️ for Hospital Management & Healthcare Analytics
</p>
