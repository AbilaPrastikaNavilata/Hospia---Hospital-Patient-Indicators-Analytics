import { auth } from "@/auth";
import { db } from "@/lib/db";

// PUT /api/patients/[id] - Update a patient
export const PUT = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing patient ID" }, { status: 400 });
    }

    const body = await req.json();
    const { nama, no_rm, id_bangsal, tanggal_masuk, tanggal_keluar, dokter_dpjp, tipe_kamar, umur, tanggal_lahir, diagnosa, cara_bayar } = body;

    const userId = (req.auth.user as any).id;

    // Check if patient exists
    const existingPatient = await db.patient.findUnique({
      where: { id }
    });

    if (!existingPatient) {
      return Response.json({ message: "Pasien tidak ditemukan" }, { status: 404 });
    }

    // Determine status change
    let status = existingPatient.status;
    if (tanggal_keluar !== undefined) {
      status = tanggal_keluar ? "Keluar" : "Dirawat";
    }

    // Check ward capacity if moving to a different ward or changing status to Dirawat
    const targetWardId = id_bangsal || existingPatient.id_bangsal;
    const targetStatus = status;

    if (
      (targetWardId !== existingPatient.id_bangsal || targetStatus !== existingPatient.status) &&
      targetStatus === "Dirawat"
    ) {
      const ward = await db.ward.findUnique({
        where: { id: targetWardId },
        include: {
          _count: {
            select: {
              patients: {
                where: { status: "Dirawat" }
              }
            }
          }
        }
      });

      if (!ward) {
        return Response.json({ message: "Bangsal tidak ditemukan" }, { status: 404 });
      }

      if (ward._count.patients >= ward.jumlah_tempat_tidur) {
        return Response.json({ message: `Bangsal ${ward.nama_bangsal} sudah penuh! Kapasitas bed: ${ward.jumlah_tempat_tidur}` }, { status: 400 });
      }
    }

    const updatedPatient = await db.patient.update({
      where: { id },
      data: {
        ...(nama && { nama }),
        ...(no_rm && { no_rm }),
        ...(id_bangsal && { id_bangsal }),
        ...(tanggal_masuk && { tanggal_masuk: new Date(tanggal_masuk) }),
        // Allow removing tanggal_keluar by passing null
        tanggal_keluar: tanggal_keluar ? new Date(tanggal_keluar) : null,
        // Set dokter_dpjp directly
        dokter_dpjp: dokter_dpjp !== undefined ? dokter_dpjp : existingPatient.dokter_dpjp,
        tipe_kamar: tipe_kamar || existingPatient.tipe_kamar,
        umur: umur !== undefined ? ((umur !== null && umur !== "") ? parseInt(umur) : null) : existingPatient.umur,
        tanggal_lahir: tanggal_lahir !== undefined ? (tanggal_lahir ? new Date(tanggal_lahir) : null) : existingPatient.tanggal_lahir,
        diagnosa: diagnosa !== undefined ? (diagnosa || null) : existingPatient.diagnosa,
        cara_bayar: cara_bayar !== undefined ? (cara_bayar || null) : existingPatient.cara_bayar,
        status,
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

// DELETE /api/patients/[id] - Delete a patient
export const DELETE = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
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
