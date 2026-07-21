import { auth } from "@/auth";
import { db } from "@/lib/db";

// Helper: Find first available bed in a ward
async function findAvailableBed(wardId: string) {
  const rooms = await db.room.findMany({
    where: { id_bangsal: wardId },
    include: {
      patients: {
        where: { status: "Dirawat" },
        select: { no_bed: true },
      },
    },
    orderBy: { nama_kamar: "asc" },
  });

  for (const room of rooms) {
    const occupiedBeds = new Set(room.patients.map(p => p.no_bed));
    for (let bed = 1; bed <= room.kapasitas_bed; bed++) {
      if (!occupiedBeds.has(bed)) {
        return { id_kamar: room.id, no_bed: bed };
      }
    }
  }
  return null; // No available bed
}

// GET /api/patients - Get/search patients
export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const wardId = searchParams.get("wardId") || "";
    const status = searchParams.get("status") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { nama: { contains: search, mode: "insensitive" } },
        { no_rm: { contains: search, mode: "insensitive" } }
      ];
    }

    if (wardId) {
      where.id_bangsal = wardId;
    }

    if (status) {
      where.status = status;
    }

    const patients = await db.patient.findMany({
      where,
      orderBy: { tanggal_masuk: "desc" },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } },
        room: { select: { nama_kamar: true, kapasitas_bed: true } },
        createdBy: { select: { username: true } },
        updatedBy: { select: { username: true } }
      }
    });

    return Response.json(patients);
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to fetch patients" }, { status: 500 });
  }
}) as any;

// POST /api/patients - Create a new patient (admin only)
export const POST = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const role = (req.auth.user as any).role;
  if (role !== "admin") {
    return Response.json({ message: "Akses ditolak. Hanya admin yang dapat menambah pasien." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { nama, no_rm, id_bangsal, tanggal_masuk, tanggal_keluar, dokter_dpjp, umur, tanggal_lahir, diagnosa, cara_bayar, id_kamar, no_bed, jenis_kelamin, asal_pasien, limit_asuransi, hak_kelas, rencana_pulang, catatan } = body;

    if (!nama || !no_rm || !id_bangsal || !tanggal_masuk) {
      return Response.json({ message: "Missing required fields" }, { status: 400 });
    }

    const userId = (req.auth.user as any).id;
    const isNewPatientActive = !tanggal_keluar;

    let assignedRoom = id_kamar || null;
    let assignedBed = no_bed ? parseInt(no_bed) : null;

    // Auto-assign bed if patient is active and no specific room/bed provided
    if (isNewPatientActive && !assignedRoom) {
      const available = await findAvailableBed(id_bangsal);
      if (!available) {
        const ward = await db.ward.findUnique({ where: { id: id_bangsal } });
        return Response.json({ message: `Bangsal ${ward?.nama_bangsal || ''} sudah penuh! Tidak ada bed kosong.` }, { status: 400 });
      }
      assignedRoom = available.id_kamar;
      assignedBed = available.no_bed;
    }

    // Validate specific bed assignment if provided
    if (isNewPatientActive && assignedRoom && assignedBed) {
      const room = await db.room.findUnique({ where: { id: assignedRoom } });
      if (!room) {
        return Response.json({ message: "Kamar tidak ditemukan" }, { status: 404 });
      }
      if (assignedBed > room.kapasitas_bed || assignedBed < 1) {
        return Response.json({ message: `Nomor bed tidak valid. Kamar ini hanya memiliki ${room.kapasitas_bed} bed.` }, { status: 400 });
      }
      // Check if bed is already occupied
      const existing = await db.patient.findFirst({
        where: { id_kamar: assignedRoom, no_bed: assignedBed, status: "Dirawat" },
      });
      if (existing) {
        return Response.json({ message: `Bed ${assignedBed} di ${room.nama_kamar} sudah terisi oleh ${existing.nama}` }, { status: 400 });
      }
    }

    const patientStatus = tanggal_keluar ? "Keluar" : "Dirawat";

    const newPatient = await db.patient.create({
      data: {
        nama,
        no_rm,
        id_bangsal,
        id_kamar: patientStatus === "Dirawat" ? assignedRoom : null,
        no_bed: patientStatus === "Dirawat" ? assignedBed : null,
        tanggal_masuk: new Date(tanggal_masuk),
        tanggal_keluar: tanggal_keluar ? new Date(tanggal_keluar) : null,
        status: patientStatus,
        dokter_dpjp: dokter_dpjp || null,
        umur: (umur !== undefined && umur !== null && umur !== "") ? parseInt(umur) : null,
        tanggal_lahir: tanggal_lahir ? new Date(tanggal_lahir) : null,
        diagnosa: diagnosa || null,
        cara_bayar: cara_bayar || null,
        jenis_kelamin: jenis_kelamin || null,
        asal_pasien: asal_pasien || null,
        limit_asuransi: limit_asuransi || null,
        hak_kelas: hak_kelas || null,
        rencana_pulang: rencana_pulang || null,
        catatan: catatan || null,
        createdById: userId,
        updatedById: userId,
      },
    });

    return Response.json(newPatient, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nomor Rekam Medis (No RM) sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to create patient" }, { status: 500 });
  }
}) as any;
