const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const perawatPassword = await bcrypt.hash('perawat123', 10);

  // Upsert users
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: adminPassword,
      role: 'admin',
    },
  });

  const perawat = await prisma.user.upsert({
    where: { username: 'perawat' },
    update: {},
    create: {
      username: 'perawat',
      password: perawatPassword,
      role: 'perawat',
    },
  });

  console.log('Seed completed successfully:');
  console.log(`Admin user: ${admin.username} (ID: ${admin.id})`);
  console.log(`Perawat user: ${perawat.username} (ID: ${perawat.id})`);

  // Create initial wards
  const initialWards = [
    { nama_bangsal: 'Padma', jumlah_tempat_tidur: 22, kelas: 'VVIP', status_aktif: true },
    { nama_bangsal: 'Kamala', jumlah_tempat_tidur: 40, kelas: 'Kelas 1', status_aktif: true },
    { nama_bangsal: 'Isolasi', jumlah_tempat_tidur: 20, kelas: 'Isolasi', status_aktif: true },
    { nama_bangsal: 'ICU', jumlah_tempat_tidur: 10, kelas: 'ICU', status_aktif: true },
    { nama_bangsal: 'NICU', jumlah_tempat_tidur: 8, kelas: 'NICU', status_aktif: true },
    { nama_bangsal: 'PICU', jumlah_tempat_tidur: 8, kelas: 'PICU', status_aktif: true },
  ];

  for (const w of initialWards) {
    await prisma.ward.upsert({
      where: { nama_bangsal: w.nama_bangsal },
      update: {
        jumlah_tempat_tidur: w.jumlah_tempat_tidur,
        kelas: w.kelas,
        status_aktif: w.status_aktif,
      },
      create: {
        nama_bangsal: w.nama_bangsal,
        jumlah_tempat_tidur: w.jumlah_tempat_tidur,
        kelas: w.kelas,
        status_aktif: w.status_aktif,
        createdById: admin.id,
        updatedById: admin.id,
      },
    });
  }
  console.log('Wards seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
