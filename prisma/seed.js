const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // ─── Hapus data lama agar bisa di-rerun tanpa error ───────────────────────
  await prisma.indicator.deleteMany({});
  await prisma.patient.deleteMany({});
  await prisma.subRoom.deleteMany({});
  await prisma.room.deleteMany({});
  await prisma.ward.deleteMany({});
  console.log('🗑️  Data lama dihapus');

  // ─── Users ────────────────────────────────────────────────────────────────
  const hashedAdmin   = await bcrypt.hash('admin123', 10);
  const hashedPerawat = await bcrypt.hash('perawat123', 10);

  const admin = await prisma.user.upsert({
    where:  { username: 'admin' },
    update: {},
    create: { username: 'admin', password: hashedAdmin, role: 'admin' },
  });
  await prisma.user.upsert({
    where:  { username: 'perawat' },
    update: {},
    create: { username: 'perawat', password: hashedPerawat, role: 'perawat' },
  });
  console.log('✅ Users created (admin, perawat)');

  // ═══════════════════════════════════════════════════════════════════════════
  // GEDUNG 1
  // Catatan struktur rooms:
  //   - rooms biasa: { nama, beds }
  //   - rooms dengan sub-bagian: { nama, subs: [{ nama, beds }] }
  //     → kapasitas_bed kamar = total dari semua sub
  // ═══════════════════════════════════════════════════════════════════════════
  const gedung1Wards = [

    // ── Rawat Inap Reguler ──────────────────────────────────────────────────
    {
      nama_bangsal: 'Suite Room',
      kelas: 'Suite',
      rooms: [{ nama: 'Kamar 01', beds: 1 }],
    },
    {
      nama_bangsal: 'Executive',
      kelas: 'Executive',
      rooms: [
        { nama: 'Kamar 01', beds: 1 },
        { nama: 'Kamar 02', beds: 1 },
        { nama: 'Kamar 03', beds: 1 },
      ],
    },
    {
      nama_bangsal: 'Deluxe/VIP',
      kelas: 'VIP',
      rooms: Array.from({ length: 10 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 1,
      })),
    },
    {
      nama_bangsal: 'Kelas 1',
      kelas: 'Kelas 1',
      rooms: Array.from({ length: 22 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 2,
      })),
    },
    {
      nama_bangsal: 'Kelas 2',
      kelas: 'Kelas 2',
      rooms: Array.from({ length: 4 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 2,
      })),
    },
    {
      nama_bangsal: 'Kelas 3',
      kelas: 'Kelas 3',
      rooms: Array.from({ length: 12 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: i < 9 ? 3 : 4,
      })),
    },

    // ── Isolasi Infeksius Tekanan Negatif ───────────────────────────────────
    {
      nama_bangsal: 'Isolasi Infeksius Tekanan Negatif Kelas 1',
      kelas: 'Kelas 1',
      rooms: Array.from({ length: 3 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 1,
      })),
    },
    {
      nama_bangsal: 'Isolasi Infeksius Tekanan Negatif Kelas 2',
      kelas: 'Kelas 2',
      rooms: Array.from({ length: 2 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 2,
      })),
    },
    {
      nama_bangsal: 'Isolasi Infeksius Tekanan Negatif Kelas 3',
      kelas: 'Kelas 3',
      rooms: [{ nama: 'Kamar 01', beds: 2 }],
    },

    // ── ICU ─────────────────────────────────────────────────────────────────
    // 1 kamar fisik dengan 2 sub-bagian: Ventilator & Non Ventilator
    {
      nama_bangsal: 'ICU',
      kelas: 'ICU',
      rooms: [
        {
          nama: 'Kamar 01',
          subs: [
            { nama: 'Ventilator',     beds: 10 },
            { nama: 'Non Ventilator', beds: 3  },
          ],
        },
      ],
    },
    {
      nama_bangsal: 'ICU Isolasi Infeksius Tekanan Negatif Dengan Ventilator Kelas 3',
      kelas: 'ICU',
      rooms: [{ nama: 'Kamar 01', beds: 1 }],
    },
    {
      nama_bangsal: 'ICU Isolasi Infeksius Tekanan Negatif Tanpa Ventilator',
      kelas: 'ICU',
      rooms: [{ nama: 'Kamar 01', beds: 1 }],
    },

    // ── NICU ────────────────────────────────────────────────────────────────
    // 1 kamar fisik dengan 2 sub-bagian
    {
      nama_bangsal: 'NICU',
      kelas: 'NICU',
      rooms: [
        {
          nama: 'Kamar 01',
          subs: [
            { nama: 'Ventilator',     beds: 3 },
            { nama: 'Non Ventilator', beds: 2 },
          ],
        },
      ],
    },

    // ── PICU ────────────────────────────────────────────────────────────────
    // 1 kamar fisik dengan 2 sub-bagian
    {
      nama_bangsal: 'PICU',
      kelas: 'PICU',
      rooms: [
        {
          nama: 'Kamar 01',
          subs: [
            { nama: 'Ventilator',     beds: 1 },
            { nama: 'Non Ventilator', beds: 2 },
          ],
        },
      ],
    },

    // ── HICU ────────────────────────────────────────────────────────────────
    // 3 kamar biasa: Kamar 01 = 3 TT, Kamar 02 = 2 TT, Kamar 03 = 2 TT
    {
      nama_bangsal: 'HICU',
      kelas: 'HICU',
      rooms: [
        { nama: 'Kamar 01', beds: 3 },
        { nama: 'Kamar 02', beds: 2 },
        { nama: 'Kamar 03', beds: 2 },
      ],
    },

    // ── Permina ─────────────────────────────────────────────────────────────
    // 1 kamar fisik dengan 2 sub-bagian
    {
      nama_bangsal: 'Permina',
      kelas: 'Permina',
      rooms: [
        {
          nama: 'Kamar 01',
          subs: [
            { nama: 'Incubator', beds: 4 },
            { nama: 'BOX',       beds: 2 },
          ],
        },
      ],
    },

    // ── Observasi ───────────────────────────────────────────────────────────
    {
      nama_bangsal: 'OBS IGD',
      kelas: 'OBS',
      rooms: [{ nama: 'Kamar 01', beds: 5 }],
    },
    {
      nama_bangsal: 'OBS VK',
      kelas: 'OBS',
      rooms: [{ nama: 'Kamar 01', beds: 2 }],
    },
    {
      nama_bangsal: 'OBS IGD Isolasi Tekanan Negatif Kelas 3',
      kelas: 'OBS',
      rooms: [{ nama: 'Kamar 01', beds: 2 }],
    },
  ];

  // ─── Buat bangsal & kamar Gedung 1 ────────────────────────────────────────
  for (const wardDef of gedung1Wards) {
    // Hitung total TT (dari beds langsung atau dari subs)
    const totalBeds = wardDef.rooms.reduce((sum, r) => {
      if (r.subs) return sum + r.subs.reduce((s, sub) => s + sub.beds, 0);
      return sum + (r.beds || 0);
    }, 0);

    const ward = await prisma.ward.create({
      data: {
        nama_bangsal:        wardDef.nama_bangsal,
        jumlah_tempat_tidur: totalBeds,
        kelas:               wardDef.kelas,
        gedung:              'Gedung 1',
        status_aktif:        true,
        createdById:         admin.id,
        updatedById:         admin.id,
      },
    });

    // Buat rooms & sub_rooms
    for (const roomDef of wardDef.rooms) {
      const roomBeds = roomDef.subs
        ? roomDef.subs.reduce((s, sub) => s + sub.beds, 0)
        : (roomDef.beds || 0);

      const room = await prisma.room.create({
        data: {
          id_bangsal:    ward.id,
          nama_kamar:    roomDef.nama,
          kapasitas_bed: roomBeds,
        },
      });

      // Buat sub_rooms jika ada
      if (roomDef.subs) {
        for (const sub of roomDef.subs) {
          await prisma.subRoom.create({
            data: {
              id_kamar:      room.id,
              nama_sub:      sub.nama,
              kapasitas_bed: sub.beds,
            },
          });
        }
      }
    }

    const roomCount = wardDef.rooms.length;
    console.log(`  ✅ ${wardDef.nama_bangsal} — ${roomCount} kamar, ${totalBeds} TT`);
  }

  const totalTT = gedung1Wards.reduce((s, w) => s + w.rooms.reduce((a, r) => {
    if (r.subs) return a + r.subs.reduce((x, sub) => x + sub.beds, 0);
    return a + (r.beds || 0);
  }, 0), 0);

  console.log('');
  console.log(`   Gedung 1: ${gedung1Wards.length} bangsal, Total TT: ${totalTT}`);

  // ═══════════════════════════════════════════════════════════════════════════
  // GEDUNG 2
  // ═══════════════════════════════════════════════════════════════════════════
  const gedung2Wards = [
    {
      nama_bangsal: 'Suite Room',
      kelas: 'Suite',
      rooms: [{ nama: 'Kamar 01', beds: 1 }],
    },
    {
      nama_bangsal: 'Executive',
      kelas: 'Executive',
      rooms: [
        { nama: 'Kamar 01', beds: 1 },
        { nama: 'Kamar 02', beds: 1 },
      ],
    },
    {
      nama_bangsal: 'Deluxe',
      kelas: 'VIP',
      rooms: Array.from({ length: 16 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 1,
      })),
    },
    {
      nama_bangsal: 'VIP',
      kelas: 'VIP',
      rooms: Array.from({ length: 7 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 1,
      })),
    },
    {
      // Kelas 1 belum ada kamar — bangsal dibuat tapi 0 TT
      nama_bangsal: 'Kelas 1',
      kelas: 'Kelas 1',
      rooms: [],
    },
    {
      nama_bangsal: 'Kelas 2',
      kelas: 'Kelas 2',
      rooms: Array.from({ length: 6 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 2,
      })),
    },
    {
      nama_bangsal: 'Kelas 3',
      kelas: 'Kelas 3',
      rooms: [{ nama: 'Kamar 01', beds: 3 }],
    },
    {
      nama_bangsal: 'Isolasi Infeksius Tekanan Negatif',
      kelas: 'Kelas 1',
      rooms: Array.from({ length: 3 }, (_, i) => ({
        nama: `Kamar ${String(i + 1).padStart(2, '0')}`,
        beds: 1,
      })),
    },
  ];

  // ─── Buat bangsal & kamar Gedung 2 ────────────────────────────────────────
  for (const wardDef of gedung2Wards) {
    const totalBeds = wardDef.rooms.reduce((sum, r) => {
      if (r.subs) return sum + r.subs.reduce((s, sub) => s + sub.beds, 0);
      return sum + (r.beds || 0);
    }, 0);

    const ward = await prisma.ward.create({
      data: {
        nama_bangsal:        wardDef.nama_bangsal,
        jumlah_tempat_tidur: totalBeds,
        kelas:               wardDef.kelas,
        gedung:              'Gedung 2',
        status_aktif:        true,
        createdById:         admin.id,
        updatedById:         admin.id,
      },
    });

    for (const roomDef of wardDef.rooms) {
      const roomBeds = roomDef.subs
        ? roomDef.subs.reduce((s, sub) => s + sub.beds, 0)
        : (roomDef.beds || 0);

      const room = await prisma.room.create({
        data: {
          id_bangsal:    ward.id,
          nama_kamar:    roomDef.nama,
          kapasitas_bed: roomBeds,
        },
      });

      if (roomDef.subs) {
        for (const sub of roomDef.subs) {
          await prisma.subRoom.create({
            data: {
              id_kamar:      room.id,
              nama_sub:      sub.nama,
              kapasitas_bed: sub.beds,
            },
          });
        }
      }
    }

    console.log(`  ✅ [Gedung 2] ${wardDef.nama_bangsal} — ${wardDef.rooms.length} kamar, ${totalBeds} TT`);
  }

  const totalTT2 = gedung2Wards.reduce((s, w) => s + w.rooms.reduce((a, r) => {
    if (r.subs) return a + r.subs.reduce((x, sub) => x + sub.beds, 0);
    return a + (r.beds || 0);
  }, 0), 0);

  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log(`   Gedung 1: ${gedung1Wards.length} bangsal, Total TT: ${totalTT}`);
  console.log(`   Gedung 2: ${gedung2Wards.length} bangsal, Total TT: ${totalTT2}`);

  // ═══════════════════════════════════════════════════════════════════════════
  // DUMMY PATIENTS
  // 50 pasien aktif (Dirawat) + 20 pasien non-aktif (Keluar)
  // Disebar di berbagai bangsal, data lengkap semua field
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n🏥 Membuat dummy patients...');

  // Ambil semua ward + rooms yang ada
  const allWards = await prisma.ward.findMany({
    include: { rooms: true },
    where: { status_aktif: true },
  });

  // Helper: random item dari array
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Helper: tanggal random antara startDaysAgo dan endDaysAgo hari yang lalu
  const randomDate = (startDaysAgo, endDaysAgo = 0) => {
    const now = new Date('2026-07-09');
    const start = new Date(now); start.setDate(now.getDate() - startDaysAgo);
    const end   = new Date(now); end.setDate(now.getDate() - endDaysAgo);
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  };

  const namaList = [
    'Budi Santoso', 'Siti Rahayu', 'Ahmad Fauzi', 'Dewi Lestari', 'Eko Prasetyo',
    'Fitria Handayani', 'Gunawan Wibowo', 'Heni Susanti', 'Irwan Setiawan', 'Juliana Putri',
    'Kurniawan Adi', 'Lina Marlina', 'Mochammad Rizal', 'Nadia Permata', 'Oki Firmansyah',
    'Putri Andriani', 'Qori Ramadhan', 'Rina Kusuma', 'Surya Hidayat', 'Tika Wulandari',
    'Umar Hakim', 'Vera Octavia', 'Wahyu Nugroho', 'Xenia Puspita', 'Yudi Kristanto',
    'Zahra Mutiara', 'Agus Salim', 'Bella Sari', 'Cahyo Nugroho', 'Dian Pertiwi',
    'Efendi Lubis', 'Farida Hanum', 'Gigih Prabowo', 'Hasna Azura', 'Ilham Maulana',
    'Jasmine Larasati', 'Khoirul Anam', 'Laila Nuraini', 'Muhtar Affandi', 'Nurul Hidayah',
    'Oscar Tanjung', 'Prita Sulistyo', 'Qodir Mansur', 'Ratna Dewi', 'Sigit Purnomo',
    'Taufik Hidayat', 'Ummi Kalsum', 'Vira Safitri', 'Wendi Saputra', 'Yanti Rahayu',
    'Zulkifli Ahmad', 'Anisa Pertiwi', 'Bambang Sutrisno', 'Citra Adelina', 'Dodi Kurniawan',
    'Endang Suryani', 'Fahmi Kurniawan', 'Gita Maharani', 'Hendra Wijaya', 'Indri Kartika',
    'Joko Purnomo', 'Kartika Sari', 'Lukman Hakim', 'Maya Anggraini', 'Nanda Prasetya',
    'Oktavia Sari', 'Panji Kusuma', 'Qistina Amira', 'Rendi Pratama', 'Sari Melati',
  ];

  const dokterList = [
    'dr. Ahmad Yani, Sp.PD', 'dr. Budi Hartono, Sp.JP', 'dr. Citra Dewi, Sp.A',
    'dr. Denny Setiawan, Sp.OG', 'dr. Eka Putri, Sp.An', 'dr. Fajar Nugroho, Sp.B',
    'dr. Gita Lestari, Sp.N', 'dr. Heru Santoso, Sp.U', 'dr. Indra Kusuma, Sp.M',
    'dr. Jeni Rahardjo, Sp.P',
  ];

  const diagnosaList = [
    'Demam Tifoid', 'Dyspepsia', 'Gastroenteritis Akut', 'Hipertensi Grade II',
    'Diabetes Mellitus Tipe 2', 'Pneumonia', 'PPOK Eksaserbasi', 'Stroke Iskemik',
    'Infark Miokard Akut', 'Gagal Jantung Kongestif', 'Sepsis', 'Dengue Hemorrhagic Fever',
    'Appendisitis Akut', 'Fraktur Femur', 'Hernia Inguinalis', 'Kolesistitis',
    'Pankreatitis Akut', 'Gagal Ginjal Kronik', 'Sindrom Nefrotik', 'Leukemia',
    'Kanker Paru', 'Tuberkulosis Paru', 'Malaria', 'Leptospirosis',
  ];

  const caraBayarList = ['BPJS', 'BPJS', 'BPJS', 'Asuransi', 'Umum']; // BPJS lebih banyak
  const jenisKelaminList = ['Laki-laki', 'Perempuan'];

  // Buat tracker bed yang terisi per kamar (untuk 50 aktif)
  const bedTracker = {}; // roomId -> Set of occupied beds

  const getAvailableBed = (room) => {
    if (!bedTracker[room.id]) bedTracker[room.id] = new Set();
    for (let b = 1; b <= room.kapasitas_bed; b++) {
      if (!bedTracker[room.id].has(b)) {
        bedTracker[room.id].add(b);
        return b;
      }
    }
    return null; // kamar penuh
  };

  // Ward yang punya kamar dengan kapasitas
  const wardsWithRooms = allWards.filter(w => w.rooms.length > 0 && w.rooms.some(r => r.kapasitas_bed > 0));

  let rmCounter = 1000;
  let createdActive = 0;
  let createdInactive = 0;

  // ── 50 Pasien Aktif (Dirawat) ──────────────────────────────────────────────
  const usedNames = new Set();
  let nameIdx = 0;

  for (let i = 0; i < 50; i++) {
    // Pilih ward acak yang punya kamar
    const ward = pick(wardsWithRooms);
    const roomsWithSpace = ward.rooms.filter(r => {
      if (!bedTracker[r.id]) bedTracker[r.id] = new Set();
      return bedTracker[r.id].size < r.kapasitas_bed;
    });

    if (roomsWithSpace.length === 0) continue; // skip kalau penuh

    const room = pick(roomsWithSpace);
    const noBed = getAvailableBed(room);
    if (!noBed) continue;

    const nama = namaList[nameIdx % namaList.length];
    nameIdx++;
    rmCounter++;

    const tanggalLahir = randomDate(365 * 60, 365 * 20); // umur 20-60 tahun
    const umur = Math.floor((new Date('2026-07-09') - tanggalLahir) / (365.25 * 24 * 60 * 60 * 1000));
    const tanggalMasuk = randomDate(730, 1); // 2 tahun terakhir, min 1 hari lalu

    await prisma.patient.create({
      data: {
        nama,
        no_rm:         `RM-${String(rmCounter).padStart(6, '0')}`,
        id_bangsal:    ward.id,
        id_kamar:      room.id,
        no_bed:        noBed,
        tanggal_masuk: tanggalMasuk,
        tanggal_keluar: null,
        status:        'Dirawat',
        dokter_dpjp:   pick(dokterList),
        cara_bayar:    pick(caraBayarList),
        diagnosa:      pick(diagnosaList),
        tanggal_lahir: tanggalLahir,
        umur,
        jenis_kelamin: pick(jenisKelaminList),
        asal_pasien:   pick(['IGD', 'KB-PADMA', 'RAJAL', 'DARURAT', 'POLIKLINIK']),
        limit_asuransi: pick(['PLAN 1.5 JT', 'PLAN 2.0 JT', 'COVER FULL', 'LIMIT 5 JT']),
        hak_kelas:     pick(['KELAS 1', 'KELAS 2', 'VIP', 'EXECUTIVE']),
        createdById:   admin.id,
        updatedById:   admin.id,
      },
    });
    createdActive++;
  }

  console.log(`  ✅ ${createdActive} pasien aktif (Dirawat) dibuat`);

  // ── 20 Pasien Non-Aktif (Keluar) ──────────────────────────────────────────
  // 10 pasien keluar di bulan Juli 2026 (bulan ini) agar ALOS/TOI/BTO terisi
  // 10 pasien keluar di bulan-bulan sebelumnya (historis)
  for (let i = 0; i < 20; i++) {
    const ward = pick(wardsWithRooms);
    const room = pick(ward.rooms);

    rmCounter++;
    const tanggalLahir = randomDate(365 * 65, 365 * 18);
    const umur = Math.floor((new Date('2026-07-09') - tanggalLahir) / (365.25 * 24 * 60 * 60 * 1000));
    const losHari = Math.floor(Math.random() * 10) + 2; // LOS 2-11 hari

    let tanggalMasuk, tanggalKeluar;

    if (i < 10) {
      // Keluar di Juli 2026 — masuk beberapa hari sebelum keluar
      // tanggal keluar antara 1 Juli - 8 Juli 2026
      const keluarDate = new Date('2026-07-01');
      keluarDate.setDate(1 + Math.floor(Math.random() * 8)); // 1-8 Juli
      tanggalKeluar = keluarDate;
      tanggalMasuk = new Date(keluarDate);
      tanggalMasuk.setDate(keluarDate.getDate() - losHari);
    } else {
      // Keluar di bulan-bulan sebelumnya (historis)
      tanggalMasuk = randomDate(730, 45); // masuk 2 tahun - 45 hari lalu
      tanggalKeluar = new Date(tanggalMasuk);
      tanggalKeluar.setDate(tanggalKeluar.getDate() + losHari);
    }

    await prisma.patient.create({
      data: {
        nama:          namaList[(nameIdx + i) % namaList.length],
        no_rm:         `RM-${String(rmCounter).padStart(6, '0')}`,
        id_bangsal:    ward.id,
        id_kamar:      room.id,  // simpan referensi kamar untuk riwayat
        no_bed:        Math.floor(Math.random() * Math.max(1, room.kapasitas_bed)) + 1,
        tanggal_masuk: tanggalMasuk,
        tanggal_keluar: tanggalKeluar,
        status:        'Keluar',
        dokter_dpjp:   pick(dokterList),
        cara_bayar:    pick(caraBayarList),
        diagnosa:      pick(diagnosaList),
        tanggal_lahir: tanggalLahir,
        umur,
        jenis_kelamin: pick(jenisKelaminList),
        asal_pasien:   pick(['IGD', 'KB-PADMA', 'RAJAL', 'DARURAT', 'POLIKLINIK']),
        limit_asuransi: pick(['PLAN 1.5 JT', 'PLAN 2.0 JT', 'COVER FULL', 'LIMIT 5 JT']),
        hak_kelas:     pick(['KELAS 1', 'KELAS 2', 'VIP', 'EXECUTIVE']),
        createdById:   admin.id,
        updatedById:   admin.id,
      },
    });
    createdInactive++;
  }

  console.log(`  ✅ ${createdInactive} pasien non-aktif (Keluar) dibuat`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
