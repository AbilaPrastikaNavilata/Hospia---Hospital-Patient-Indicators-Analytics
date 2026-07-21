import { auth } from "@/auth";
import { db } from "@/lib/db";

// Helper: Find first available bed in a ward
async function findAvailableBed(wardId: string, excludePatientId?: string) {
  const rooms = await db.room.findMany({
    where: { id_bangsal: wardId },
    include: {
      patients: {
        where: {
          status: "Dirawat",
          ...(excludePatientId ? { id: { not: excludePatientId } } : {}),
        },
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
  return null;
}

// PUT /api/patients/[id] - Update a patient
// Admin: update semua field
// Perawat: hanya boleh update tanggal_keluar
export const PUT = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const role = (req.auth.user as any).role;

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing patient ID" }, { status: 400 });
    }

    const body = await req.json();
    const { nama, no_rm, id_bangsal, tanggal_masuk, tanggal_keluar, dokter_dpjp, umur, tanggal_lahir, diagnosa, cara_bayar, id_kamar, no_bed, jenis_kelamin, asal_pasien, limit_asuransi, hak_kelas, rencana_pulang, catatan } = body;

    const userId = (req.auth.user as any).id;

    const existingPatient = await db.patient.findUnique({
      where: { id }
    });

    if (!existingPatient) {
      return Response.json({ message: "Pasien tidak ditemukan" }, { status: 404 });
    }

    // Perawat hanya boleh update tanggal_keluar
    if (role === "perawat") {
      if (tanggal_keluar === undefined) {
        return Response.json({ message: "Perawat hanya dapat mengubah tanggal keluar pasien." }, { status: 403 });
      }
      const newStatus = tanggal_keluar ? "Keluar" : "Dirawat";
      const updatedPatient = await db.patient.update({
        where: { id },
        data: {
          tanggal_keluar: tanggal_keluar ? new Date(tanggal_keluar) : null,
          status: newStatus,
          ...(newStatus === "Keluar" ? { id_kamar: existingPatient.id_kamar, no_bed: existingPatient.no_bed } : {}),
          updatedById: userId,
        },
      });
      return Response.json(updatedPatient);
    }

    // Admin: update semua field
    let status = existingPatient.status;
    if (tanggal_keluar !== undefined) {
      status = tanggal_keluar ? "Keluar" : "Dirawat";
    }

    const targetWardId = id_bangsal || existingPatient.id_bangsal;
    let assignedRoom = id_kamar !== undefined ? id_kamar : existingPatient.id_kamar;
    let assignedBed = no_bed !== undefined ? (no_bed ? parseInt(no_bed) : null) : existingPatient.no_bed;

    // If patient is being discharged, clear room assignment
    if (status === "Keluar") {
      assignedRoom = null;
      assignedBed = null;
    }

    // If changing ward, auto-assign new bed in target ward
    if (status === "Dirawat" && id_bangsal && id_bangsal !== existingPatient.id_bangsal && !id_kamar) {
      const available = await findAvailableBed(id_bangsal, id);
      if (!available) {
        const ward = await db.ward.findUnique({ where: { id: id_bangsal } });
        return Response.json({ message: `Bangsal ${ward?.nama_bangsal || ''} sudah penuh!` }, { status: 400 });
      }
      assignedRoom = available.id_kamar;
      assignedBed = available.no_bed;
    }

    // Validate specific bed assignment
    if (status === "Dirawat" && assignedRoom && assignedBed) {
      const room = await db.room.findUnique({ where: { id: assignedRoom } });
      if (room) {
        if (assignedBed > room.kapasitas_bed || assignedBed < 1) {
          return Response.json({ message: `Nomor bed tidak valid. Kamar ini memiliki ${room.kapasitas_bed} bed.` }, { status: 400 });
        }
        const conflict = await db.patient.findFirst({
          where: { id_kamar: assignedRoom, no_bed: assignedBed, status: "Dirawat", id: { not: id } },
        });
        if (conflict) {
          return Response.json({ message: `Bed ${assignedBed} di ${room.nama_kamar} sudah terisi oleh ${conflict.nama}` }, { status: 400 });
        }
      }
    }

    const updatedPatient = await db.patient.update({
      where: { id },
      data: {
        ...(nama && { nama }),
        ...(no_rm && { no_rm }),
        ...(id_bangsal && { id_bangsal }),
        ...(tanggal_masuk && { tanggal_masuk: new Date(tanggal_masuk) }),
        tanggal_keluar: tanggal_keluar ? new Date(tanggal_keluar) : null,
        id_kamar: assignedRoom,
        no_bed: assignedBed,
        status,
        dokter_dpjp: dokter_dpjp !== undefined ? dokter_dpjp : existingPatient.dokter_dpjp,
        umur: umur !== undefined ? ((umur !== null && umur !== "") ? parseInt(umur) : null) : existingPatient.umur,
        tanggal_lahir: tanggal_lahir !== undefined ? (tanggal_lahir ? new Date(tanggal_lahir) : null) : existingPatient.tanggal_lahir,
        diagnosa: diagnosa !== undefined ? (diagnosa || null) : existingPatient.diagnosa,
        cara_bayar: cara_bayar !== undefined ? (cara_bayar || null) : existingPatient.cara_bayar,
        jenis_kelamin: jenis_kelamin !== undefined ? (jenis_kelamin || null) : existingPatient.jenis_kelamin,
        asal_pasien: asal_pasien !== undefined ? (asal_pasien || null) : existingPatient.asal_pasien,
        limit_asuransi: limit_asuransi !== undefined ? (limit_asuransi || null) : existingPatient.limit_asuransi,
        hak_kelas: hak_kelas !== undefined ? (hak_kelas || null) : existingPatient.hak_kelas,
        rencana_pulang: rencana_pulang !== undefined ? (rencana_pulang || null) : existingPatient.rencana_pulang,
        catatan: catatan !== undefined ? (catatan || null) : existingPatient.catatan,
        updatedById: userId,
      },
    });

    return Response.json(updatedPatient);
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nomor Rekam Medis (No RM) sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to update patient" }, { status: 500 });
  }
}) as any;

// DELETE /api/patients/[id] - Delete a patient (admin only)
export const DELETE = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const role = (req.auth.user as any).role;
  if (role !== "admin") {
    return Response.json({ message: "Akses ditolak. Hanya admin yang dapat menghapus pasien." }, { status: 403 });
  }

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing patient ID" }, { status: 400 });
    }

    await db.patient.delete({
      where: { id },
    });

    return Response.json({ message: "Patient deleted successfully" });
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to delete patient" }, { status: 500 });
  }
}) as any;
